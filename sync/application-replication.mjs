// Application projection around the existing LOCAL-FIRST channels. Import is inert.
import {copy,equal,fail,safeError,assertEmulator} from './local-first-values.mjs';
import {assertApplicationConnection} from './firebase-activation.mjs';
import {createDurableSynchronizer} from './local-first-sync.mjs';
import {validateProjectDependencies,createProjectChannel,unresolvedProjectKeys} from './local-first-project.mjs';

// Only verified owned records enter the image. Technical stores/RAW are retained.
export function projectApplicationRows(rows,channel,remote,globalContract,projectContract,{preserveInvestor=false,noAutoSelect=false,preserveOffers=false}={}){
 const next=copy(rows);
 if(channel.scope==='globals'){
  globalContract.validateBundle(remote.value);
  for(const [domain,value]of Object.entries(remote.value)){
   const existing=globalContract.sources[domain].map(k=>rows[k]).filter(v=>v!==null&&v!==undefined).map(v=>JSON.parse(v));
   if(existing.length>1&&existing.some(v=>!equal(v,existing[0])))fail('LF_GLOBAL_ALIAS_CONFLICT');
   let local=copy(value);
   if(domain==='company'){
    const old=JSON.parse(rows[globalContract.sources.company[0]]||'null');
    if(old?.transport&&Object.hasOwn(old.transport,'apiKey'))local.transport.apiKey=old.transport.apiKey;
   }
   const raw=JSON.stringify(domain==='stock'?{sheets:local}:local);
   for(const key of globalContract.sources[domain])next[key]=raw;
  }
 }else{
  const p=remote.value.document.payload;projectContract.validate(p);
  if(p.project.id!==channel.scope)fail('LF_PROJECT_OWNER_CHANGED');
  // Another project of this investor can replace the mirror needed to recover the journal.
  if(JSON.parse(rows.fc_projects_v1||'[]').some(row=>row.meta?.pendingDomainOperation&&(row.id===channel.scope||row.investorId===p.investor.id)))fail('LF_PROJECT_OPERATION_PENDING');
  if(JSON.parse(rows.fc_investor_removed_ids_v1||'[]').includes(p.investor.id))fail('LF_LOCAL_DELETION_SYNC_REQUIRED');
  for(const [key,row]of (preserveInvestor?[['fc_projects_v1',p.project]]:[['fc_projects_v1',p.project],['fc_investors_v1',p.investor]])){
   const all=JSON.parse(next[key]||'[]'),matches=all.filter(x=>x.id===row.id);
   if(matches.length>1||key==='fc_projects_v1'&&matches.length&&matches[0].investorId!==p.investor.id)fail('LF_PROJECT_OWNER_CHANGED');
   const index=all.findIndex(x=>x.id===row.id);if(index<0)all.push(row);else all[index]=row;next[key]=JSON.stringify(all);
  }
  const history=JSON.parse(next.fc_quote_snapshots_v1||'[]');
  if(!Array.isArray(history)||history.some(o=>!o.project?.id||!o.investor?.id))fail('LF_HISTORY_OWNER_REQUIRED');
  if(!preserveOffers)next.fc_quote_snapshots_v1=JSON.stringify([...history.filter(o=>o.project.id!==channel.scope),...p.offers]);
  // First verified owner may become the technical context, but receiving
  // remote data must not replace a user-selected view (including the mode hub).
  if(!noAutoSelect&&!next.fc_current_project_id_v1){
   next.fc_current_project_id_v1=p.project.id;
   next.fc_current_investor_v1=p.investor.id;
  }
 }
 return next;
}

export function createApplicationReplication({store,channels,globalContract,projectContract,eventTarget,online,onState,quota,ownsChannels,
 incoming,refresh,assertIdle,discovery,summarizeLocal,projectRows,deferInitialScan=false,getPriority,onProjectChecked,onStartupWork}={}){
 const globals=channels.find(c=>c.scope==='globals');if(!globals||typeof incoming!=='function'||typeof refresh!=='function'||typeof assertIdle!=='function')fail('LF_APPLICATION_DEPENDENCIES_REQUIRED');
 let closed=false,listing=null,full=false,discoveryFailure=null,discoveryConfirmed=false;
 const changed=new Set();
 const sync=createDurableSynchronizer({store,channels,eventTarget,online,deferInitialScan,getPriority,onProjectChecked,onStartupWork,onState:value=>onState?.(value.ok&&discoveryFailure?copy(discoveryFailure):value),quota,ownsChannels,
  async projectRemote(channel,remote){const image=await store.readApplication();
   if(!image)fail('LF_APPLICATION_NOT_INITIALIZED');
   return incoming(await (projectRows?projectRows(image.rows,channel,remote):projectApplicationRows(image.rows,channel,remote,globalContract,projectContract)));},
  onApplied:refresh});
 function scheduleDiscovery(ids){
  if(closed||!discovery||online&&!online())return;
  if(!ids)full=true;
  else for(const id of ids)changed.add(id);
  if(listing)return listing;
  // Notifications arriving during a query are processed afterwards; multiple
  // notifications for the same investor share the next observation.
  let step='list';
  listing=Promise.resolve().then(async()=>{
   while(!closed&&(full||changed.size)){
    step='list';
    const scopes=full||!discoveryConfirmed?undefined:[...changed];
    full=false;changed.clear();
    const began=Date.now();
    const candidates=await Promise.resolve(discovery.list(scope=>!!sync.channel(scope),scopes,value=>{step=value;})).finally(()=>{
      try{onStartupWork?.('registry',Math.max(0,Date.now()-began));}catch(_){/* Diagnostic only. */}
    });
    step='register';
    for(const channel of candidates){if(closed)return;if(!sync.channel(channel.scope))sync.register(channel);}
    discoveryConfirmed=true;discoveryFailure=null;
   }
  }).catch(e=>{
   full=false;changed.clear();discoveryConfirmed=false;
   if(closed)return;
   const provider=['permission-denied','unauthenticated','failed-precondition','unavailable','aborted','deadline-exceeded'].includes(e?.code)?e.code:null;
   const error=['DataCloneError','QuotaExceededError','TypeError','SyntaxError','ConstraintError'].includes(e?.name)?e.name:null;
   const reason=safeError(e).code;
   discoveryFailure={ok:false,code:'LF_PROJECT_DISCOVERY_UNCONFIRMED',reason,step,
    detail:reason==='LF_REMOTE_UNCONFIRMED'?(provider||error||reason):reason};
   try{onState?.(copy(discoveryFailure));}catch(_){}
  })
   .finally(()=>{listing=null;if(!closed&&(full||changed.size))scheduleDiscovery(full?undefined:[]);});
  return listing;
 }
 const discover=()=>listing||scheduleDiscovery();
 const onOnline=()=>scheduleDiscovery();
 const stopDiscovery=discovery?.watch(change=>scheduleDiscovery(change?.ids))||(()=>{});
 eventTarget.addEventListener('online',onOnline);discover();
 return Object.freeze({...sync,
  notify(scope){sync.notify(scope);},
  // Discovery is a required receive boundary. A failed query cannot certify
  // a complete flush merely because already-known channels were processed.
  async flush(options){
   if(!closed&&(!online||online())){
    if(options?.refreshRegistry)await scheduleDiscovery();
    else if(listing)await listing;
    else if(!discoveryConfirmed||discoveryFailure)await discover();
   }
   const result=await sync.flush(options);
   if(result.ok&&!closed&&discoveryFailure&&(!online||online()))return copy(discoveryFailure);
   return result;
  },
  discover,
  close(){closed=true;stopDiscovery();eventTarget.removeEventListener('online',onOnline);return Promise.all([sync.close(),listing]);},
  async acquireEditor(scope){await assertIdle();return sync.acquireEditor(scope);},
  async releaseEditor(scope){await assertIdle();return sync.releaseEditor(scope);},
  releaseRequestedEditor(scope,request){return sync.releaseEditor(scope,{request});},
  ...createApplicationCommitter({store,globalContract,projectContract,summarizeLocal,channel:scope=>sync.channel(scope)})
 });
}

// Only a durable, generation-specific request can release the server editor.
export function createApplicationHandover({store,getSync,online,onError}){
 const releasing=new Map(),starting=new Map();
 const acknowledged=({replica,operations})=>!!replica?.base&&!replica.dirty&&operations.every(op=>op.phase==='verified');
 async function release(scope){
  const sync=getSync();
  if(!sync||!online())return;
  const request=await store.pendingHandover(scope);
  if(!request||!online())return;
  if(!acknowledged(await store.snapshot(scope))||!online())return;
  await sync.releaseRequestedEditor(scope,request);
 }
 async function resume(scopes){
  for(const scope of scopes){
   let pending=releasing.get(scope);
   if(!pending){
    pending=release(scope).catch(onError).finally(()=>releasing.delete(scope));
    releasing.set(scope,pending);
   }
   await pending;
  }
 }
 function start(scope){
  if(!scope)return Promise.resolve();
  let pending=starting.get(scope);
  if(!pending){
   // Reopening must observe the ACK wait as well as the final release. The
   // request is already durable; this never creates an implicit handover.
   pending=(async()=>{
    const sync=getSync();
    if(!sync||!online()||!await store.pendingHandover(scope))return;
    if(!acknowledged(await store.snapshot(scope))&&online()){
     sync.notify(scope);
     await sync.flush();
    }
    await resume([scope]);
   })().finally(()=>starting.delete(scope));
   starting.set(scope,pending);
  }
  return pending;
 }
 return {start,resume,pending:scope=>starting.get(scope)||releasing.get(scope)};
}

// Same atomic business/image/outbox boundary for online and already-approved offline editors.
export function createApplicationCommitter({store,globalContract,projectContract,channel,localOnly=false,summarizeLocal}){
 function validateLocalProject(rows,projectId){
  const projects=JSON.parse(rows.fc_projects_v1||'[]').filter(p=>p.id===projectId);if(projects.length!==1)fail('LF_PROJECT_CHANNEL_REQUIRED');
  const investors=JSON.parse(rows.fc_investors_v1||'[]').filter(i=>i.id===projects[0].investorId);if(investors.length!==1)fail('LF_APPLICATION_OWNER_CHANGED');
  const investor=projects[0].meta?.roomProject?.version===1?{...investors[0],rooms:[projects[0].projectData.meta.roomDefs[projectId]]}:investors[0];
  const payload={project:projects[0],investor,offers:JSON.parse(rows.fc_quote_snapshots_v1||'[]').filter(o=>o.project?.id===projectId)};projectContract.validate(payload,{local:true});
  return payload;
 }
 return Object.freeze({
  async commit(kind,application,projectId){
   const source={getItem:key=>application.rows[key]??null},old=await store.readApplication();
   if(!old||old.version!==application.expectedVersion)fail('LF_APPLICATION_CONFLICT');
   const globalKeys=new Set([...Object.values(globalContract.sources).flat(),'fc_materials_v1']);
   const technical=new Set(['fc_edit_session_v1','fc_ui_v1','fc_current_project_id_v1','fc_current_investor_v1','fc_project_backup_v1','fc_project_backup_meta_v1']);
   for(const key of new Set([...Object.keys(old.rows),...Object.keys(application.rows)])){
    if(old.rows[key]===application.rows[key]||technical.has(key))continue;
    if(kind==='globals'&&globalKeys.has(key))continue;
    if(kind==='project'&&key==='fc_quote_offer_drafts_v1'&&!localOnly){
     projectContract.validateOfferDraftChange(old.rows,application.rows,projectId);
     continue;
    }
    if(kind==='project'&&(['fc_projects_v1','fc_investors_v1','fc_quote_snapshots_v1'].includes(key)||localOnly&&unresolvedProjectKeys.includes(key)))continue;
    fail('LF_APPLICATION_SCOPE_REFUSED');
   }
   if(localOnly){
    const model=globalContract.capture({getItem:k=>k==='fc_edit_session_v1'?null:source.getItem(k)},Object.keys(globalContract.schemas)).model;globalContract.validateBundle(model);
    if(kind==='project'){
     const payload=validateLocalProject(application.rows,projectId);
     // Native selections (e.g. HDF) are resolved by the pricing runtime. Exact
     // transport reference binding is a later sync requirement, never a fake ACK.
     for(const [key,id]of [['fc_projects_v1',projectId],['fc_investors_v1',payload.investor.id]])if(!equal(JSON.parse(old.rows[key]||'[]').filter(r=>r.id!==id),JSON.parse(application.rows[key]||'[]').filter(r=>r.id!==id)))fail('LF_APPLICATION_SCOPE_REFUSED');
     if(!equal(JSON.parse(old.rows.fc_quote_snapshots_v1||'[]').filter(o=>o.project.id!==projectId),JSON.parse(application.rows.fc_quote_snapshots_v1||'[]').filter(o=>o.project.id!==projectId)))fail('LF_APPLICATION_SCOPE_REFUSED');
    }else if(kind!=='globals')fail('LF_APPLICATION_SCOPE_REFUSED');
    await store.checkpointApplication(application);return {localConfirmed:true,cloudConfirmed:false};
   }
   let scope,value,editor=null;
   if(kind==='globals'){
    if(old.rows.fc_materials_v1!==application.rows.fc_materials_v1&&!equal(JSON.parse(application.rows.fc_materials_v1),JSON.parse(application.rows[globalContract.sources.materials[0]])))fail('LF_LEGACY_MATERIAL_COPY_CONFLICT');
    scope='globals';const captured=globalContract.capture(source,Object.keys(globalContract.schemas));globalContract.validateBundle(captured.model);captured.assertUnchanged();value=captured.model;
   }else if(kind==='project'){
    scope=projectId;if(channel(scope)?.kind!=='project')fail('LF_PROJECT_CHANNEL_REQUIRED');
    const local=await store.snapshot(scope),pinned=local.replica?JSON.parse(local.replica.json).globals:null,g=await store.snapshot('globals');
    if(!pinned&&(!g.replica?.base||g.replica.dirty))fail('LF_GLOBAL_DEPENDENCIES_UNCONFIRMED');
    const built=await projectContract.build(source,projectId);
    for(const [key,owned]of [['fc_projects_v1',projectId],['fc_investors_v1',built.document.payload.investor.id]]){
     const before=JSON.parse(old.rows[key]||'[]').filter(r=>r.id!==owned),after=JSON.parse(application.rows[key]||'[]').filter(r=>r.id!==owned);
     if(!equal(before,after))fail('LF_APPLICATION_SCOPE_REFUSED');
    }
    const others=rows=>JSON.parse(rows.fc_quote_snapshots_v1||'[]').filter(o=>o.project?.id!==projectId);
    if(!equal(others(old.rows),others(application.rows)))fail('LF_APPLICATION_SCOPE_REFUSED');
    // Only this explicit new Save may pin a newer fully confirmed catalog.
    // Uncertain/offline global changes cannot silently rebase a saved revision.
    const confirmed=g.replica?.base&&!g.replica.dirty&&g.operations.every(op=>op.phase==='verified');
    const catalogs=confirmed?{head:g.replica.base,model:JSON.parse(g.replica.json)}:pinned;
    if(!catalogs)fail('LF_GLOBAL_DEPENDENCIES_UNCONFIRMED');
    const requirements=validateProjectDependencies(projectContract,globalContract,built.document,catalogs.model);
    value={document:built.document,globals:catalogs,requirements};editor=(await store.snapshot(scope)).replica?.editor;
   }else fail('LF_APPLICATION_SCOPE_REFUSED');
   const before=await store.snapshot(scope);
   const previous=before.replica?.base&&!before.replica.dirty?JSON.parse(before.replica.json):null;
   const unchanged=previous&&(kind==='globals'?equal(previous,value):
    equal(previous.document?.payload,value.document.payload)&&equal(previous.globals,value.globals));
   if(unchanged){
    await store.checkpointApplication(application);
    return {localConfirmed:true,cloudConfirmed:!!before.replica.base,unchanged:true};
   }
   const result=await store.commit({scope,operationId:crypto.randomUUID(),value,expectedVersion:before.replica?.version||0,editor,application,
    // Preserve the exact source image alongside each approved business revision.
    protectedRows:application.rows});
   if(!result.localConfirmed)fail('LF_LOCAL_ACK_UNCONFIRMED');return {...result,scope};
  },
  async checkpoint(application,kind,exitScope){
   if(kind==='offer-draft'||kind==='quote-draft'){
    const before=await store.readApplication(),rows=application.rows;
    for(const key of new Set([...Object.keys(before.rows),...Object.keys(rows)])){
     if(key!=='fc_quote_offer_drafts_v1'&&!(kind==='quote-draft'&&key==='fc_ui_v1')&&before.rows[key]!==rows[key])fail('LF_APPLICATION_SCOPE_REFUSED');
    }
    if(kind==='offer-draft'||before.rows.fc_quote_offer_drafts_v1!==rows.fc_quote_offer_drafts_v1)projectContract.validateOfferDraftChange(before.rows,rows,before.rows.fc_current_project_id_v1);
   }
   if(kind==='cabinet-draft'){
    const before=await store.readApplication(),rows=application.rows,scope=before.rows.fc_current_project_id_v1;
    const draft=JSON.parse(rows.fc_edit_session_v1||'null');
    const previous=JSON.parse(before.rows.fc_edit_session_v1||'null');
    if(!scope||draft?.schemaVersion!==4||draft.active!==true||draft.projectId!==scope||draft.expectedOwnerKnown!==true)fail('LF_DRAFT_SESSION_REQUIRED');
    if(previous&&(previous.projectId!==scope||previous.roomId!==draft.roomId||!equal(previous.snapshot,draft.snapshot)))fail('LF_APPLICATION_SCOPE_REFUSED');
    const allowed=new Set(['fc_projects_v1','fc_edit_session_v1','fc_ui_v1','fc_project_backup_v1','fc_project_backup_meta_v1']);
    for(const k of Object.keys(before.rows))if(!allowed.has(k)&&before.rows[k]!==rows[k])fail('LF_APPLICATION_SCOPE_REFUSED');
    const others=image=>JSON.parse(image.fc_projects_v1||'[]').filter(p=>p.id!==scope);
    if(!equal(others(before.rows),others(rows)))fail('LF_APPLICATION_SCOPE_REFUSED');
    validateLocalProject(rows,scope);
   }
   if(kind==='rollback'){
    const before=await store.readApplication(),scope=application.rows.fc_current_project_id_v1;
    const draft=JSON.parse(before.rows.fc_edit_session_v1||'null');if(draft?.schemaVersion!==4||draft.active!==true||draft.projectId!==scope||draft.expectedOwnerKnown!==true)fail('LF_ROLLBACK_BASE_UNCONFIRMED');const baseline=JSON.parse(draft.snapshot?.fc_projects_v1||'[]').find(p=>p.id===scope),current=JSON.parse(before.rows.fc_projects_v1||'[]').find(p=>p.id===scope);if(!baseline||!current||baseline.investorId!==current.investorId)fail('LF_ROLLBACK_BASE_UNCONFIRMED');let approved=copy(baseline);
     if(draft.roomId){if(typeof summarizeLocal!=='function')fail('LF_ROLLBACK_BASE_UNCONFIRMED');approved=copy(current);const room=draft.roomId,original=baseline.projectData;
      if(Object.hasOwn(original,room))approved.projectData[room]=copy(original[room]);else delete approved.projectData[room];
      const defs=original.meta?.roomDefs||{},nextDefs=approved.projectData.meta.roomDefs;if(Object.hasOwn(defs,room))nextDefs[room]=copy(defs[room]);else delete nextDefs[room];
      Object.assign(approved,summarizeLocal(approved.projectData));
     }
    const rows=JSON.parse(application.rows.fc_projects_v1||'[]');
    if(!equal(rows.find(r=>r.id===scope),approved))fail('LF_ROLLBACK_BASE_UNCONFIRMED');
    if(!equal(rows.filter(r=>r.id!==scope),JSON.parse(before.rows.fc_projects_v1||'[]').filter(r=>r.id!==scope)))fail('LF_APPLICATION_SCOPE_REFUSED');
    const technical=new Set(['fc_projects_v1','fc_edit_session_v1','fc_ui_v1','fc_current_project_id_v1','fc_current_investor_v1']);
    for(const k of Object.keys(before.rows))if(!technical.has(k)&&before.rows[k]!==application.rows[k])fail('LF_APPLICATION_SCOPE_REFUSED');
   }
   return store.checkpointApplication(application,{exitScope});
  }
 });
}

// Head queries only discover candidates. Each candidate still passes the same
// independent chunk/Rules/dependency read before registration or local apply.
export function createEmulatorProjectDiscovery(options){
 const {writer,reader,ownerUid}=options,a=assertApplicationConnection(writer),b=assertApplicationConnection(reader);
 if(a.uid!==ownerUid||b.uid!==ownerUid||writer.db.app===reader.db.app)fail('LF_INDEPENDENT_OWNER_REQUIRED');
 const f=reader.firestore,ref=f.collection(reader.db,'users',ownerUid,'localFirstProjects');
 const guard=()=>{writer.assertAccess?.();reader.assertAccess?.();if(!equal(assertApplicationConnection(writer),a)||!equal(assertApplicationConnection(reader),b))fail('LF_AUTH_CHANGED');};
 return Object.freeze({
  watch(notify){guard();return f.onSnapshot(f.query(ref,f.orderBy('updatedAt','desc'),f.limit(100)),notify,notify);},
  async list(known){guard();const found=[];let last=null;
   for(;;){const q=f.query(ref,f.orderBy(f.documentId()),f.limit(100),...(last?[f.startAfter(last)]:[])),rows=await f.getDocsFromServer(q);guard();
    if(rows.metadata.fromCache||rows.metadata.hasPendingWrites)fail('LF_SERVER_UNCONFIRMED');
    for(const row of rows.docs)if(!known(row.id))found.push(createProjectChannel({...options,projectId:row.id,investorId:row.data().investorId}));
    if(rows.size<100)break;last=rows.docs.at(-1);
   }return found;
  }
 });
}
