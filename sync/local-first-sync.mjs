import {copy, digest, fail, equal, safeError} from './local-first-values.mjs';
import {protectProjectRows,validateProjectDependencies} from './local-first-project.mjs';
import {assertGlobalConnection} from './firebase-activation.mjs';
import {projectBatchDelay,PROJECT_SYNC_MAX_MS} from './local-first-project-batching.mjs';
const retryableReceiveCodes=new Set(['aborted','unavailable','deadline-exceeded']);
const receiveProviderCodes=new Set([...retryableReceiveCodes,'cancelled','failed-precondition','internal','not-found',
  'permission-denied','resource-exhausted','unauthenticated','unknown']);
export function createGlobalChannel({writer,reader,ownerUid,contract,factory,store}) {
  const a=assertGlobalConnection(writer),b=assertGlobalConnection(reader);
  if(a.uid!==ownerUid||b.uid!==ownerUid||writer.db.app===reader.db.app)fail('LF_INDEPENDENT_OWNER_REQUIRED');
  const guard=()=>{if(!equal(assertGlobalConnection(writer),a)||!equal(assertGlobalConnection(reader),b))fail('LF_AUTH_CHANGED');};
  const createGlobalStagingConnection=writer.createGlobalStagingConnection?async()=>{
    guard();const connection=await writer.createGlobalStagingConnection();guard();
    if(assertGlobalConnection(connection).uid!==ownerUid)fail('LF_AUTH_CHANGED');
    return {...connection,assertAccess(){guard();assertGlobalConnection(connection);connection.assertAccess();}};
  }:undefined;
  const outbound=factory.fromConnection({...writer,createGlobalStagingConnection,assertAccess(){guard();writer.assertAccess();}}),inbound=factory.fromConnection({...reader,assertAccess(){guard();reader.assertAccess();}});
  const revisions=new Map();
  const key=pin=>pin.revisionId+':'+pin.directoryHash;
  async function reusableRecords(){
    const snapshot=await store?.snapshot?.('globals'),replica=snapshot?.replica;
    if(!replica?.base||replica.dirty||snapshot.operations.some(op=>op.phase!=='verified'))return [];
    if(await digest(replica.json)!==replica.hash)return [];
    const packed=await contract.pack(ownerUid,JSON.parse(replica.json));
    return packed.directoryHash===replica.base.directoryHash&&packed.records.length===replica.base.recordCount?packed.records:[];
  }
  function remember(pin,request){
    const id=key(pin);
    const pending=Promise.resolve().then(request).catch(error=>{if(revisions.get(id)===pending)revisions.delete(id);throw error;});
    revisions.set(id,pending);
    if(revisions.size>8)revisions.delete(revisions.keys().next().value);
    return pending;
  }
  async function prepare(model,base){guard();contract.validateBundle(model);const packed=await contract.pack(ownerUid,model);
    const p=await outbound.prepare({model,expectedHead:base,idempotentPublication:true});if(!p.ok)fail(p.code);guard();
    return {expected:p.unchanged?p.head:{ownerUid,version:1,generation:(base?.generation||0)+1,
      revisionId:p.handle.revisionId,directoryHash:packed.directoryHash,recordCount:packed.records.length},
      async publish(){if(!p.unchanged){const r=await outbound.publish(p.handle);if(!r.ok)fail(r.code);}guard();}};
  }
  return Object.freeze({kind:'globals',scope:'globals',contract,guard,
    async readPinned(pin,load){
      guard();
      const cached=await (revisions.get(key(pin))||remember(pin,async()=>{
        const stored=await store?.readCatalogReplica?.(pin);
        if(stored&&await digest(stored.replica.json)===stored.replica.hash){
          const {head,model:value}=stored.catalog;
          const packed=await contract.pack(ownerUid,value);
          if(packed.directoryHash===pin.directoryHash&&packed.records.length===head.recordCount)return {head,value};
        }
        return load(await reusableRecords());
      }));
      guard();
      return copy(cached);
    },
    prepare,
    async resume(model,base,expected){
      const prepared=await prepare(model,base);guard();
      // Reconstruct only the very same deterministic revision. Never rebase
      // an uncertain operation or change its durable expected receipt.
      if(!equal(prepared.expected,expected))fail('LF_ACK_UNRESOLVED');
      return prepared;
    },
    async readHead(){guard();const r=await inbound.readHead();if(!r.ok)fail(r.code);guard();return r.head;},
    async read(){guard();const records=await reusableRecords();guard();const r=await inbound.read({reusableRecords:records});if(!r.ok)fail(r.code);
      const packed=await contract.pack(ownerUid,r.model);guard();
      if(packed.directoryHash!==r.head.directoryHash||packed.records.length!==r.head.recordCount)fail('LF_REMOTE_INTEGRITY');
      if(!revisions.has(key(r.head)))remember(r.head,()=>copy({head:r.head,value:r.model}));
      return {head:r.head,value:r.model,parent:r.parent};},
    watch(notify){guard();return reader.firestore.onSnapshot(reader.firestore.doc(reader.db,'users',ownerUid,'globalData','current'),
      ()=>notify(),()=>notify());},
    async close(){await Promise.all([outbound.close(),inbound.close()]);}
  });
}

export function createDurableSynchronizer({store,channels,eventTarget,online=()=>true,onState=()=>{},deferInitialScan=false,getPriority,onProjectChecked,onStartupWork,projectRemote=async()=>null,onApplied=async()=>{},quota,ownsChannels=false,clock={now:()=>Date.now(),setTimeout:(...args)=>setTimeout(...args),clearTimeout:id=>clearTimeout(id)}}) {
  channels=[...channels];
  const byScope=new Map(channels.map(c=>[c.scope,c]));
  if(byScope.size!==channels.length||!eventTarget?.addEventListener||!store?.exclusive)fail('LF_DEPENDENCY_REQUIRED');
  let closed=false,scheduled=false,running=null,retryAt=0,retryDelay=0,retryTimer,batchTimer,forceProjects=false;
  const deferred=new Map();
  function armBatchTimer(){
    clock.clearTimeout(batchTimer);
    if(closed||!deferred.size)return;
    const deadline=Math.min(...deferred.values()),started=clock.now();
    batchTimer=clock.setTimeout(()=>{
      const now=clock.now();
      for(const [scope,due]of deferred)if(due<=now||now<started){enqueue(scope,'timer');deferred.delete(scope);}
      void drain();
    },Math.max(1,Math.min(PROJECT_SYNC_MAX_MS,deadline-started)));
  }
  // During boot, discovery registers channels and may wake listeners before
  // flush starts. Keep these signals queued for the first complete scan.
  let awaitingFirstFlush=deferInitialScan;
  const pending=new Set(byScope.keys()),blockedReceives=new Set();
  // Remember only the first signal that queued each scope. An event received
  // during a read belongs to the next round, even if the scope is still busy.
  const seenProjects=new Set();
  let causes=new Map();
  const observing=()=>!!onStartupWork&&onStartupWork.active!==false;
  function enqueue(scope,cause){
    if(observing()&&!pending.has(scope))causes.set(scope,cause);
    pending.add(scope);
  }
  const receiveResult=()=>blockedReceives.size
    ? {ok:false,code:'LF_PROJECT_OPERATION_PENDING',blockedScopes:[...blockedReceives]}
    : {ok:true};
  let closing;
  const assertOpen=()=>{if(closed)fail('LF_CLOSED');};
  const state=value=>{try{onState(copy(value));}catch(_){}};
  async function readForReceive(channel,method){
    try{return await channel[method]();}
    catch(error){
      if(closed||!online()||!retryableReceiveCodes.has(error?.code))throw error;
      // These reads acquire no editor and have no publication side effects.
      return channel[method]();
    }
  }
  async function resolve(channel,op) {
    const remote=await channel.read();
    if(!equal(remote.head,op.expected))fail('LF_ACK_UNRESOLVED');
    // Channel reader fully validates values/hashes and dependency closure.
    if(!equal(remote.value,JSON.parse(op.json)))fail('LF_REMOTE_CONTENT_MISMATCH');
    await store.transition(op.key,op.phase,'verified',{receipt:remote.head});
  }
  async function publicationBase(op){
    let base=op.base;
    if(op.previousOperation){const previous=(await store.snapshot(op.scope)).operations.find(p=>p.key===op.previousOperation);
      if(previous?.phase!=='verified')fail('LF_PREDECESSOR_PENDING');
      const receipt=previous.receipt;
      if(!receipt||!Number.isSafeInteger(receipt.generation)||receipt.generation<1
        ||base&&(!Number.isSafeInteger(base.generation)||base.generation<1
          ||base.generation===receipt.generation&&!equal(base,receipt)))fail('LF_PREDECESSOR_BASE_CONFLICT');
      if(!base||receipt.generation>base.generation)base=receipt;
    }
    return base;
  }
  // Timings are local totals. Never pass a scope, payload or provider error to UI.
  function observe(kind,elapsed){
    try{onStartupWork?.(kind,elapsed);}catch(_){/* Optional observation. */}
  }
  async function measured(kind,operation){
    if(!onStartupWork)return operation();
    const start=Date.now();
    try{return await operation();}finally{observe(kind,Math.max(0,Date.now()-start));}
  }
  async function localRead(channel,step){
    if(!observing())return store.snapshot(channel.scope);
    const timing={},start=Date.now();
    try{return await store.snapshot(channel.scope,timing);}
    finally{
      const ms=Math.max(0,Date.now()-start);
      observe('local',ms);
      observe('snapshot',{step,channel:channel.kind,ms,...timing});
    }
  }
  async function cycle(scopes,force,roundCauses) {
    if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
    // A verified, clean startup can yield the store between complete channels.
    // The full read / publish / independent ACK / local CAS remains indivisible.
    const interactive=getPriority?.interactive===true;
    const run=async()=>{
      let processed=0;
      const total=scopes.filter(scope=>byScope.get(scope).kind==='project').length;
      if(total)observe('batch',total);
      // Status participants publish before their dependent quote acceptance.
      const order=[...scopes].sort((a,b)=>Number(byScope.get(a).kind==='quote')-Number(byScope.get(b).kind==='quote'));
      observe('items',order.length);
      for(let index=0;index<order.length;index++){
        if(index)observe('itemDone',1);
        // Never preempt an operation or move a room ahead of its contact.
        // Quotes remain behind every participant. Preserve stable recency order.
        const request=getPriority?.();
        const selection=interactive||typeof request==='string'?request:null;
        const target=typeof selection==='string'?selection:selection?.roomId;
        const owner=byScope.get(target)?.investorId||selection?.investorId;
        if((target||owner||selection?.contacts)&&['project','contact'].includes(byScope.get(order[index]).kind)){
          const rank=scope=>{
            const ch=byScope.get(scope);
            if(ch.kind==='contact'&&(selection?.contacts||owner&&ch.investorId===owner))return 0;
            if(ch.kind==='project'&&scope===target)return 1;
            return ch.kind==='project'&&owner&&ch.investorId===owner?2:3;
          };
          let next=index;
          for(let i=index+1;i<order.length&&rank(order[next])>0;i++)if(rank(order[i])<rank(order[next]))next=i;
          if(next!==index)order.splice(index,0,order.splice(next,1)[0]);
        }
        const scope=order[index];
        const channel=byScope.get(scope);
        observe('itemKind',channel.kind);
        const visit=async()=>{
        let checked=false,applied=false;
        const catalogStart=channel.kind==='globals'&&onStartupWork?Date.now():null;
        if(catalogStart!==null)observe('catalogStart');
        try{
        if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
        if(channel.kind==='project'&&(await store.pendingProjectRecovery?.(scope)||await store.pendingQuoteRelease?.(scope))){blockedReceives.add(scope);return;}
        if(await store.retired?.(scope))return;
        if(channel.kind==='project'&&observing()){
          if(seenProjects.has(scope))observe('repeat',roundCauses.get(scope)||'other');
          else{seenProjects.add(scope);observe('unique',1);}
        }
        let snap=await localRead(channel,'before');
        const ordered=snap.operations.filter(op=>op.phase!=='verified').sort((a,b)=>a.localVersion-b.localVersion);
        deferred.delete(scope);
        const urgent=force||channel.kind!=='project'||ordered.some(op=>!op.batch)
          ||(ordered.length>0&&await store.pendingHandover?.(scope));
        for(let op of ordered){
          if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
          if(['blocked','conflict'].includes(op.phase))return {ok:false,code:op.code||op.blockers[0]||'LF_CONFLICT',blockedScopes:[scope]};
          if(['inflight','uncertain'].includes(op.phase)){
            if(op.phase==='inflight')op=await store.transition(op.key,'inflight','uncertain');
            try{await resolve(channel,op);}catch(e){
              // Resume only channels proving the exact staged immutable revision.
              // Never replay on arbitrary read/integrity/Auth errors or invent a new ID.
              const absent=channel.kind==='quote'?'LF_QUOTE_NOT_FOUND':channel.kind==='globals'?'GLOBAL_NOT_FOUND':null;
              if(!absent||!channel.resume||![absent,'LF_ACK_UNRESOLVED'].includes(e.code))return safeError(e);
              try{
                const prepared=await channel.resume(JSON.parse(op.json),await publicationBase(op),op.expected,op.reservations);
                if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
                await prepared.publish();
                if(closed)return {ok:false,code:'LF_CLOSED_RESULT_UNCONFIRMED'};
                await resolve(channel,op);
              }catch(error){
                if(['LF_QUOTE_CAS_CONFLICT','LF_QUOTE_STAGED_INTEGRITY','LF_QUOTE_HISTORY_IMMUTABLE','LF_P0B_INVESTOR_DELETED',
                  ...(channel.kind==='globals'?['GLOBAL_WRITE_CONFLICT','GLOBAL_RECORD_CONFLICT','GLOBAL_REVISION_CONFLICT']:[])].includes(error.code))
                  await store.transition(op.key,'uncertain','conflict',{code:error.code});
                return {...safeError(error),blockedScopes:[scope]};
              }
            }continue;
          }
          const delay=urgent?0:projectBatchDelay(op,clock.now());
          if(delay){
            // Batching delays publication, never discovery of a lost editor.
            // Read the same authoritative lease used by prepare(), without packing or WRITE.
            if(op.editor&&channel.editor){
              const editor=await channel.editor();
              if(!editor?.active||!equal(editor,op.editor)){
                await store.transition(op.key,'queued','conflict',{code:'LF_EDITOR_CONFLICT'});
                return {ok:false,code:'LF_EDITOR_CONFLICT',blockedScopes:[scope]};
              }
            }
            deferred.set(scope,clock.now()+delay);break;
          }
          if(op.dependencies){
            if(channel.kind!=='quote'||!Array.isArray(op.dependencies)||!op.dependencies.length)fail('LF_QUOTE_STATUS_DEPENDENCY_INVALID');
            for(const dependency of op.dependencies){
              const participant=(await store.snapshot(dependency.scope)).operations.find(row=>row.key===dependency.key);
              if(!participant||participant.hash!==dependency.hash)fail('LF_QUOTE_STATUS_DEPENDENCY_INVALID');
              if(participant.phase!=='verified')return {ok:false,code:participant.code||'LF_QUOTE_STATUS_PENDING',blockedScopes:[dependency.scope]};
            }
          }
          const base=await publicationBase(op);
          let prepared;
          try{prepared=await channel.prepare(JSON.parse(op.json),base,op.editor,op.reservations);}
          catch(e){if(/CONFLICT|STALE|DEPENDENCY|EDITOR/.test(e.code||''))await store.transition(op.key,'queued','conflict',{code:e.code});return {...safeError(e),blockedScopes:[scope]};}
          if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
          try{op=await store.transition(op.key,'queued','inflight',{expected:prepared.expected});}
          catch(error){
            // prepare() has only read/packed the project; publish() has not run.
            // Only an exact durable archive + RAW proves this benign replacement.
            if(channel.kind!=='project'||error.code!=='LF_QUEUE_CONFLICT'||!op.batch||!await store.wasProjectCoalesced?.(op))throw error;
            enqueue(scope,'coalesced');if(force)forceProjects=true;break;
          }
          try{await prepared.publish();if(closed)return {ok:false,code:'LF_CLOSED_RESULT_UNCONFIRMED'};await resolve(channel,op);}
          catch(e){const now=(await store.snapshot(op.scope)).operations.find(p=>p.key===op.key);
            if(now.phase==='inflight')await store.transition(op.key,'inflight','uncertain',{code:safeError(e).code});
            return safeError(e);}
        }
        // Only queue processing can change the local image here. With no
        // pending work we go straight to the remote read under the same lock.
        // apply still checks the version, dirty bit and queue atomically.
        if(ordered.length||snap.replica?.dirty)snap=await localRead(channel,'after');
        if(!snap.replica?.dirty && !snap.operations.some(op=>op.phase!=='verified')){
          let phase='read-head';
          try{
            if(channel.readHead&&snap.replica?.base&&equal(snap.replica.base,await measured('cloud',()=>readForReceive(channel,'readHead')))){
              checked=true;blockedReceives.delete(scope);return;
            }
            if(closed||!online())return {ok:false,code:'LF_OFFLINE'};
            phase='read-body';
            const remote=await measured('cloud',()=>readForReceive(channel,'read'));
            if(!closed&&!equal(snap.replica?.base,remote.head)){
              phase='project-image';const application=await projectRemote(channel,remote,snap);
              if(closed)return {ok:false,code:'LF_CLOSED'};
              phase='apply';await store.apply({scope:channel.scope,value:remote.value,head:remote.head,application,expectedVersion:snap.replica?.version||0,editor:snap.replica?.editor||null});
              applied=true;phase='refresh';await onApplied(channel,remote);
            }
            if(!closed){checked=true;blockedReceives.delete(scope);}
          }catch(e){
            if(e.code==='LF_PROJECT_OPERATION_PENDING'){blockedReceives.add(scope);return;}
            if(!['GLOBAL_NOT_FOUND','CLOUD_PROJECT_NOT_FOUND',...(channel.kind==='contact'?['LF_P0B_CONTACT_NOT_FOUND']:[]),...(channel.kind==='quote'?['LF_QUOTE_NOT_FOUND']:[])].includes(e.code)){
              const providerCode=receiveProviderCodes.has(e.code)?e.code:null;
              return {...safeError(e),receiveFailure:{channel:channel.kind,phase,providerCode}};
            }
          }
        }
        }finally{
          if(checked&&channel.kind==='project')onProjectChecked?.(scope);
          if(catalogStart!==null)observe('catalogEnd',Math.max(0,Date.now()-catalogStart));
          if(channel.kind==='project'){
            if(checked)observe(applied?'changed':'confirmed',1);
            observe('processed',++processed);
          }
        }
        };
        const failed=await (interactive?store.exclusive(visit):visit());
        if(failed)return failed;
      }
      if(order.length)observe('itemDone',1);
      return {ok:true};
    };
    return interactive?run():store.exclusive(run);
  }
  function schedule(scope,cause='notify'){
    if(closed)return;
    if(typeof scope==='string')enqueue(scope,cause);
    else{
      if(scope?.type==='online'||scope?.type==='pageshow')cause=scope.type;
      for(const key of byScope.keys())enqueue(key,cause);
    }
    if(awaitingFirstFlush||running||scheduled||Date.now()<retryAt)return;
    scheduled=true;queueMicrotask(()=>{scheduled=false;void drain();});
  }
  async function flush({forceProjects:force=true,pendingOnly=false,catalogOnly=false,refreshRegistry=false}={}){
    // Leave all project signals queued until the runtime and write fences are installed.
    if(catalogOnly&&awaitingFirstFlush&&!running&&pending.has('globals')){
      pending.delete('globals');
      const result=await cycle(['globals'],false,new Map()).catch(safeError);
      if(!result.ok)enqueue('globals','retry');
      return result;
    }
    awaitingFirstFlush=false;
    if(force){forceProjects=true;for(const key of deferred.keys())enqueue(key,'forced');}
    if(!pendingOnly&&running&&online())for(const key of byScope.keys())enqueue(key,'flushRunning');
    if(!pendingOnly&&!running&&(refreshRegistry||!pending.size))for(const key of byScope.keys())enqueue(key,'flushIdle');
    // Explicit observation retries refused receives, without a self-scheduling loop.
    for(const scope of blockedReceives)enqueue(scope,'blocked');
    return drain();
  }
  async function drain(){if(closed)return {ok:false,code:'LF_CLOSED'};if(running)return running;
    if(Date.now()<retryAt)return {ok:false,code:'resource-exhausted'};
    running=(async()=>{let result={ok:true};while(pending.size&&!closed){
      const scopes=[...byScope.keys()].filter(scope=>pending.has(scope));pending.clear();
      const force=forceProjects;forceProjects=false;
      const roundCauses=causes;
      causes=new Map();
      if(!observing())seenProjects.clear();
      result=await cycle(scopes,force,roundCauses).catch(safeError);
      if(closed)return result;
      state(result.ok?receiveResult():result);
      if(result.code==='resource-exhausted'&&!closed){
        retryDelay=Math.min(300000,retryDelay?retryDelay*2:30000);
        const delay=result.cooldown?Math.max(1,(quota?.deadline()||Date.now())-Date.now()):retryDelay+Math.floor(Math.random()*5000);
        retryAt=Date.now()+delay;
        quota?.record(result,delay);
        for(const key of scopes)enqueue(key,'retry');
        clearTimeout(retryTimer);retryTimer=setTimeout(()=>void drain(),delay);
        break;
      }
      if(result.ok){retryAt=0;retryDelay=0;clearTimeout(retryTimer);}
      else{
        const reconnected=result.code==='LF_OFFLINE'&&pending.size>0&&online();
        for(const key of scopes)enqueue(key,'retry');
        if(!reconnected)break;
      }
    }return result.ok?receiveResult():result;})()
      .finally(()=>{running=null;armBatchTimer();});return running;}
  // Listeners are wake-up signals only; every receive still uses a fresh,
  // independently validated server read and local CAS, never the cache payload.
  const unsubscribe=[];
  try{for(const channel of channels)if(typeof channel.watch==='function')unsubscribe.push(channel.watch(()=>schedule(channel.scope,'watch')));}
  catch(e){closed=true;for(const stop of unsubscribe)stop();throw e;}
  eventTarget.addEventListener('online',schedule);schedule();
  eventTarget.addEventListener('pageshow',schedule);
  const onVisible=()=>{if(!eventTarget.document.hidden)schedule(undefined,'visible');};
  eventTarget.document?.addEventListener('visibilitychange',onVisible);
  return Object.freeze({notify:schedule,flush,channel:scope=>byScope.get(scope),
    register(channel){assertOpen();if(!channel||byScope.has(channel.scope)||!['project','contact','quote'].includes(channel.kind))fail('LF_CHANNEL_CONFLICT');channel.guard();
      const stop=typeof channel.watch==='function'?channel.watch(()=>schedule(channel.scope,'watch')):()=>{};
      byScope.set(channel.scope,channel);unsubscribe.push(stop);schedule(channel.scope,'registered');},
    async submitGlobals({source,operationId,expectedVersion}){
      assertOpen();
      const c=byScope.get('globals')?.contract;if(!c)fail('LF_GLOBAL_CHANNEL_REQUIRED');
      const captured=c.capture(source,Object.keys(c.schemas));c.validateBundle(captured.model);captured.assertUnchanged();
      const snap=await store.snapshot('globals');captured.assertUnchanged();
      const out=await store.commit({scope:'globals',operationId,value:copy(captured.model),expectedVersion,base:snap.replica?.base||null});schedule();return out;
    },
    async submitProject({projectId,operationId,document,source,expectedVersion,projectContract,globalContract}){
      assertOpen();
      const channel=byScope.get(projectId);if(channel?.kind!=='project')fail('LF_PROJECT_CHANNEL_REQUIRED');
      const local=await store.snapshot(projectId),global=await store.snapshot('globals');
      const pinned=local.replica?JSON.parse(local.replica.json).globals:null;
      if(!pinned&&(!global.replica?.base||global.replica.dirty))fail('LF_GLOBAL_DEPENDENCIES_UNCONFIRMED');
      const globals=pinned||{head:global.replica.base,model:JSON.parse(global.replica.json)};
      const requirements=validateProjectDependencies(projectContract,globalContract,document,globals.model);
      const protection=protectProjectRows(source);
      const out=await store.commit({scope:projectId,operationId,value:{document:copy(document),globals,requirements},expectedVersion,
        base:local.replica?.base||null,editor:local.replica?.editor||null,...protection});schedule();return {...out,blockers:protection.blockers};
    },
    async acquireEditor(projectId){return store.exclusive(async()=>{
      assertOpen();
      const channel=byScope.get(projectId),snap=await store.snapshot(projectId);
      if(!snap.replica||snap.replica.dirty||snap.replica.editor?.active)fail('LF_LOCAL_PROJECT_NOT_READY');
      const e=await channel.acquire(snap.replica.base);
      // Uncertain local/remote acquire is a refusal; no timeout takeover.
      return store.setEditor(projectId,snap.replica.version,snap.replica.editor,e);
    });},
    async releaseEditor(projectId,{request}={}){return store.exclusive(async()=>{
      assertOpen();
      if(await store.pendingQuoteGrant?.(projectId))fail('LF_QUOTE_ROOM_RESERVED');
      if(await store.pendingProjectRecovery?.(projectId))fail('LF_PROJECT_RECOVERY_PENDING');
      const channel=byScope.get(projectId),snap=await store.snapshot(projectId),r=snap.replica;
      if(!channel)fail('LF_PROJECT_CHANNEL_REQUIRED');
      if(!r?.base||r.dirty||snap.operations.some(op=>op.phase!=='verified'))fail('LF_HANDOVER_PENDING_LOCAL_WORK');
      let current;
      if(request){
        if(request.deviceId!==store.deviceId||!equal(request,await store.pendingHandover(projectId)))fail('LF_HANDOVER_CONFLICT');
        current=await channel.editor();
        if(typeof current?.investorId==='string'&&current.epoch>request.epoch){
          return store.retireSupersededHandover(projectId,{request,replica:r,witness:current});
        }
        if(r.editor?.deviceId!==request.deviceId||r.editor?.epoch!==request.epoch)fail('LF_HANDOVER_CONFLICT');
      }
      if(!(r.editor?.active||r.editor?.handoverPending))fail('LF_HANDOVER_PENDING_LOCAL_WORK');
      const remote=await channel.read();if(!equal(remote.head,r.base)||!equal(remote.value,JSON.parse(r.json)))fail('LF_HANDOVER_CONTENT_MISMATCH');
      // Block local edits durably BEFORE the remote release can commit.
      const blocked=r.editor.handoverPending?r:await store.setEditor(projectId,r.version,r.editor,{...r.editor,active:false,handoverPending:true});
      const {handoverPending,...proof}=blocked.editor;
      if(!request)current=await channel.editor();
      const released={...proof,headRevision:r.base.currentRevisionId};
      if(!equal(current,released)){
        const active={...proof,active:true};
        if(!equal(current,active))fail('LF_HANDOVER_CONFLICT');
        const confirmed=await channel.release(active,r.base);
        if(!equal(confirmed,released))fail('LF_HANDOVER_CONFLICT');
      }
      return store.setEditor(projectId,blocked.version,blocked.editor,released,{completeHandover:true,handoverRequest:request});
    });},
    async recoverEditor(projectId){return store.exclusive(async()=>{
      assertOpen();
      const channel=byScope.get(projectId),snap=await store.snapshot(projectId),r=snap.replica;
      if(!r||!channel)fail('LF_EDITOR_RECOVERY_BLOCKED');
      const e=await channel.editor();
      if(!e?.active||e.deviceId!==store.deviceId)fail('LF_EDITOR_RECOVERY_BLOCKED');
      if(r.editor?.handoverPending)fail('LF_HANDOVER_UNCERTAIN');
      if(r.editor?.active){
        if(!equal(r.editor,e))fail('LF_EDITOR_RECOVERY_BLOCKED');
        // The same editor still owns the dirty replica. The outbox verifies each
        // expected head independently without resetting pending work.
        return r;
      }
      if(r.dirty||snap.operations.some(op=>op.phase!=='verified'))fail('LF_EDITOR_RECOVERY_BLOCKED');
      if(r.base){const remote=await channel.read();if(!equal(remote.head,r.base)||!equal(remote.value,JSON.parse(r.json)))fail('LF_EDITOR_RECOVERY_BLOCKED');}
      else if(e.headRevision!=='')fail('LF_EDITOR_RECOVERY_BLOCKED');
      return store.setEditor(projectId,r.version,r.editor,e);
    });},
    // Listener removal is not completion of an in-flight SDK/IDB cycle.
    close(){
      if(closing)return closing;
      closed=true;clearTimeout(retryTimer);clock.clearTimeout(batchTimer);eventTarget.removeEventListener('online',schedule);
      eventTarget.removeEventListener('pageshow',schedule);eventTarget.document?.removeEventListener('visibilitychange',onVisible);
      for(const stop of unsubscribe)stop();
      closing=Promise.resolve(running).then(()=>{
        if(ownsChannels)return Promise.all([...byScope.values()].map(channel=>channel.close?.()));
      });
      return closing;
    }
  });
}
