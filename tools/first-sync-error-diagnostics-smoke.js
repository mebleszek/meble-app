'use strict';
// Only the observation boundary is exercised here; no SDK, network or persistent test data.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {world}=require('./trusted-main-login-smoke');
const {fixture}=require('./project-navigation-blockers-smoke');
const collect=require('../js/app/ui/session-diagnostics-readonly');
const read=p=>fs.readFileSync(p,'utf8'),clone=x=>JSON.parse(JSON.stringify(x));
const tests=[],test=(name,run)=>tests.push({name,run});
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setImmediate(r));}assert.fail('Diagnostic condition not reached');}
function bootstrap(w,modules={}){
 w.FC||={};w.location||={hostname:'localhost'};w.document||={baseURI:'http://localhost/'};
 w.addEventListener||=()=>{};w.document.addEventListener||=()=>{};
 const imports=[];
 modules={'../cabinet/studio-furniture.js':{},...modules};
 // Replace ESM loading only, preserving the real bootstrap and all error handlers.
 const source=read('js/app/cloud/application-bootstrap.js').replace(/\bimport\(/g,'loadModule(');
 new Function('window','document','localStorage','location','loadModule',source)(w,w.document,w.localStorage,w.location,async path=>{
  imports.push(path);if(!(path in modules))throw Error('Unexpected module: '+path);return modules[path];
 });
 return {api:w.FC.applicationStartup,imports};
}
function normalStart(startApplicationRuntime,w={navigator:{onLine:true},localStorage:{getItem:()=>null}}){
 w.location||={};w.location.hostname='localhost';
 const f=bootstrap(w,{'./global-data-contract.js':{},'./cloud-pilot-contract.js':{},'./firebase-global-transport.js':{},
  '../../../sync/application-boot.mjs':{prepareApplicationBoot:async()=>({})},
  '../../../sync/application-runtime.mjs':{startApplicationRuntime}});
 f.api.configureEmulator({name:'meble-lf-test-diagnostic',connections:async()=>({})});return {...f,w};
}
function catalogConflict(domain){
 const {runtime,model}=require('./cloud-global-data-smoke'),r=runtime(),contract=r.FC.globalDataContract;
 const keys=[...contract.sources[domain]],value=model()[domain],alias=clone(value);alias[0].price+=12.125;
 r.rows.set(keys[0],JSON.stringify(value));r.rows.set(keys[1],JSON.stringify(alias));
 const before=[...r.rows],reads=[],get=r.storage.getItem;r.storage.getItem=key=>{reads.push(key);return get(key);};
 let error;try{contract.capture(r.storage,[domain]);}catch(e){error=e;}
 assert.equal(error?.code,'GLOBAL_ALIAS_CONFLICT');assert.equal(error.path,domain);
 assert.deepEqual(reads,['fc_edit_session_v1',...keys]);assert.deepEqual([...r.rows],before);assert.deepEqual(r.calls,[]);
 return {contract,error,keys,checkUntouched(){assert.deepEqual(reads,['fc_edit_session_v1',...keys]);assert.deepEqual([...r.rows],before);assert.deepEqual(r.calls,[]);}};
}
test('only a genuine missing database offers explicit same-account cloud restore',async()=>{
 for(const code of ['LF_IDB_OPEN_FAILED','LF_IDB_MISSING']){
  const attempts=[];
  const d=world({},null,{beforeMain(w){
   w.FC.applicationStartup={
    canRestoreCloudCopy:()=>true,
    async beforeBusiness(context){
     attempts.push({owner:context.ownerUid,restore:context.restoreCloudCopy});
     if(!context.restoreCloudCopy)throw Object.assign(Error(code),{code});
     context.lease.assert();
    },
    async start(){}
   };
  }});
  try{
   await until(()=>d.nodes['auth-google']?.disabled===false);
   d.input('click','auth-google');
   await until(()=>d.nodes['auth-error']?.hidden===false);
   assert.equal(d.nodes['auth-cloud-restore'].hidden,code!=='LF_IDB_MISSING');
   assert.deepEqual(attempts,[{owner:'owner',restore:false}]);
   if(code==='LF_IDB_MISSING'){
    d.input('click','auth-cloud-restore',{isTrusted:false});
    assert.equal(attempts.length,1);
    d.input('click','auth-cloud-restore');
    await until(()=>d.ready());
    assert.deepEqual(attempts,[{owner:'owner',restore:false},{owner:'owner',restore:true}]);
    assert.equal(d.logins,1);
   }
  }finally{d.close();}
 }
});
test('a new authorized lease rebinds an already-active runtime before returning it',async()=>{
 let resumes=0;const w={navigator:{onLine:true},localStorage:{getItem:()=>null},__FC_MAIN_ACCESS__:{assert(){}}};
 const runtime={status:()=>({state:'active'}),async resume(){resumes++;}};
 const f=normalStart(async()=>runtime,w);
 // Replace only the injected connection factory; production bootstrap owns lifecycle.
 const first={ownerUid:'synthetic',lease:{uid:'synthetic'}};
 await f.api.beforeBusiness(first);await f.api.start(first);await f.api.start(first);assert.equal(resumes,0);
 const next={...first,lease:{uid:'synthetic'}};await f.api.beforeBusiness(next);await f.api.start(next);
 assert.equal(resumes,1,'Fresh authorization cannot keep old revoked connections');
});
test('real materials/labor alias refusal supplies only the first trusted domain/keys to main-login and survives fatal reload refusal',async()=>{
 for(const domain of ['materials','labor']){
  const {contract,error,keys,checkUntouched}=catalogConflict(domain);let api,calls=0;
  const d=world({},null,{beforeMain(w){w.FC.globalDataContract=contract;
   api=normalStart(async({onStage})=>{calls++;onStage('initial-global-revision');throw error;},w).api;
  }});
  try{
   await until(()=>d.nodes['auth-google']?.disabled===false);d.input('click','auth-google');
   await until(()=>d.nodes['auth-error']?.textContent?.includes('GLOBAL_ALIAS_CONFLICT'));
   assert.deepEqual(api.diagnostics().aliasConflict,{stage:'initial-global-revision',code:'GLOBAL_ALIAS_CONFLICT',domain,keys});
   assert.match(d.nodes['auth-error'].textContent,/initial-global-revision \/ GLOBAL_ALIAS_CONFLICT/);
   assert.ok(d.nodes['auth-error'].textContent.includes('domena konfliktu: '+domain));for(const key of keys)assert.ok(d.nodes['auth-error'].textContent.includes(key));
   const first=clone(api.diagnostics());d.input('click','auth-google');await until(()=>d.nodes['auth-error']?.textContent?.includes('AUTH_RELOAD_REQUIRED'));
   assert.equal(d.ready(),false);assert.equal(calls,1);assert.deepEqual(api.diagnostics().aliasConflict,first.aliasConflict);
   api.recordFailure({code:'GLOBAL_ALIAS_CONFLICT',path:domain==='materials'?'labor':'materials'},'reconnect-runtime');
   assert.deepEqual(api.diagnostics().aliasConflict,first.aliasConflict);assert.deepEqual(api.diagnostics().firstError,first.firstError);
   const returned=api.diagnostics();returned.aliasConflict.keys[0]='PRIVATE_UID';assert.deepEqual(api.diagnostics().aliasConflict.keys,keys);
   checkUntouched();
  }finally{d.close();}
 }
});
test('foreign, missing and ambiguous alias paths stay UNKNOWN; no raw path, exception, UID, stack or forged key escapes',async()=>{
 const {contract}=catalogConflict('materials'),secret='PRIVATE_UID_TOKEN_PRICE_RAW_STACK';
 assert.ok(Object.isFrozen(contract.sources));assert.ok(Object.isFrozen(contract.sources.materials));
 assert.throws(()=>contract.sources.materials.push(secret),error=>error.name==='TypeError');
 for(const path of [secret,'materials.'+secret,'__proto__','hardware',null,['labor'],{toString(){throw Error(secret);}}]){
  const w={FC:{globalDataContract:contract}},api=bootstrap(w).api;
  api.recordFailure({code:'GLOBAL_ALIAS_CONFLICT',path,message:secret,stack:secret,uid:secret,keys:[secret],raw:{price:secret}},'initial-global-revision');
  const diagnostic=api.diagnostics();assert.deepEqual(diagnostic.aliasConflict,{stage:'initial-global-revision',code:'GLOBAL_ALIAS_CONFLICT',domain:'UNKNOWN',keys:[]});
  assert.equal(JSON.stringify(diagnostic).includes(secret),false);
 }
 assert.deepEqual(clone(contract.aliasConflictMetadata({code:'OTHER',path:'materials'})),{domain:'UNKNOWN',keys:[]});
 let api;
 const bad=Object.assign(Error(secret),{code:'GLOBAL_ALIAS_CONFLICT',path:secret,stack:secret,uid:secret,raw:secret});
 const d=world({},null,{beforeMain(w){w.FC.globalDataContract=contract;api=normalStart(async({onStage})=>{onStage('initial-global-revision');throw bad;},w).api;}});
 try{
  await until(()=>d.nodes['auth-google']?.disabled===false);d.input('click','auth-google');await until(()=>d.nodes['auth-error']?.textContent?.includes('GLOBAL_ALIAS_CONFLICT'));
  assert.match(d.nodes['auth-error'].textContent,/domena konfliktu: UNKNOWN; klucze: UNKNOWN/);assert.equal(d.nodes['auth-error'].textContent.includes(secret),false);
  const r=fixture(undefined,{timers:{setTimeout:()=>0,clearTimeout:()=>{}}});assert.equal(await r.open(),true);
  r.s.location={origin:'https://mebleszek.github.io',pathname:'/meble-app/index.html'};
  Object.defineProperty(r.s,'__FC_MAIN_ACCESS__',{value:Object.freeze({isValid:()=>true}),writable:false,configurable:false});
  r.s.FC.applicationStartup=api;const before=r.seed(),report=collect(r.s);
  assert.equal(report.status,'READ_ONLY');assert.equal(report.localFirst.aliasConflict.domain,'UNKNOWN');assert.deepEqual(report.localFirst.aliasConflict.keys,[]);
  assert.equal(JSON.stringify(report).includes(secret),false);assert.deepEqual(r.seed(),before);
 }finally{d.close();}
});
test('first transfer failure survives runtime disposal, later errors, reload requirement and returned-snapshot mutation',async()=>{
 let starts=0;
 const {api}=normalStart(async({onStage,onDiagnostic})=>{
  starts++;onStage('initial-project-revisions');
  onDiagnostic({ok:false,code:'LF_PROJECT_OWNERSHIP_PENDING',projectTransferBlocked:true});
  for(let i=0;i<20;i++)onDiagnostic({ok:true});
  onStage('reconnect-runtime');throw Object.assign(Error('PRIVATE_MESSAGE'),{code:'LF_PROJECT_DEPENDENCY_MISSING'});
 });
 await api.beforeBusiness({ownerUid:'PRIVATE_UID'});
 await assert.rejects(api.start({ownerUid:'PRIVATE_UID'}),/PRIVATE_MESSAGE/);
 api.recordFailure({code:'AUTH_RELOAD_REQUIRED'},'login-startup');
 let d=api.diagnostics();assert.deepEqual(d.firstError,{stage:'initial-project-revisions',code:'LF_PROJECT_OWNERSHIP_PENDING'});
 assert.deepEqual(d.projectTransferBlocked,d.firstError);assert.equal(d.transferStatus,'blocked');
 assert.equal(d.code,'LF_PROJECT_DEPENDENCY_MISSING');assert.equal(starts,1,'Observation must not retry startup or a WRITE');
 d.firstError.code='PRIVATE_MUTATION';assert.equal(api.diagnostics().firstError.code,'LF_PROJECT_OWNERSHIP_PENDING');
 assert.equal(JSON.stringify(api.diagnostics()).includes('PRIVATE'),false);
});
test('early Start can request a mode, never a project, write, stale or revoked operation',async()=>{
 const {continueStart}=await import('../sync/application-local-start.mjs');
 const calls=[],session={active:false};
 const w={document:{createElement:()=>({})},FC:{session,applicationLifecycle:{},actions:{dispatch(action){calls.push(action);return true;}}}};
 const hub={action:'open-furniture-hub'};
 for(const action of ['session-save','open-room','open-investor'])assert.equal(await continueStart(w,{action},()=>{}),false);
 session.active=true;await continueStart(w,hub,()=>{});session.active=false;
 await assert.rejects(continueStart(w,hub,()=>{throw Error('denied');}),/denied/);
 assert.equal(calls.length,0);
 assert.equal(await continueStart(w,hub,()=>{}),true);
 assert.deepEqual(calls,['open-furniture-hub']);
});
test('startup timing separates reads and exports only anonymous counters',async()=>{
 let emit;
 const {api}=normalStart(async({onStartupWork})=>{
  emit=onStartupWork;
  emit('begin');emit('unique',1);emit('repeat','flushRunning');emit('repeat','PRIVATE_PROJECT');
  emit('snapshot',{step:'before',channel:'project',ms:14,transactionMs:8,verifyMs:6,queueRows:17,owner:'PRIVATE_UID'});
  emit('snapshot',{step:'after',channel:'globals',ms:11,transactionMs:10,verifyMs:1});
  emit('end');return {status:()=>({state:'active'})};
 });
 await api.beforeBusiness({ownerUid:'PRIVATE_UID'});await api.start({ownerUid:'PRIVATE_UID'});
 api.recordStartDuration(99);
 emit('repeat','watch');
 const data=api.startupMetrics();
 assert.equal(data.loadBusinessMs,99);assert.equal(data.uniqueProjects,1);
 assert.equal(data.repeats.flushRunning,1);assert.equal(data.repeats.other,1);assert.equal(data.repeats.watch,0);
 assert.equal(data.snapshots.before.queueRows,17);assert.equal(data.snapshots.after.verifyMs,1);
 assert.equal(data.localByChannelMs.project,14);assert.equal(data.localByChannelMs.globals,11);
 assert.ok(!JSON.stringify(data).includes('PRIVATE'));
 data.snapshots.before.reads=42;
 assert.equal(api.startupMetrics().snapshots.before.reads,1);
});
test('expected offline scheduler wake is not a first failure; successful empty cycle is not a claimed project upload',async()=>{
 const {api}=normalStart(async({onStage,onDiagnostic})=>{
  onStage('initial-global-revision');onDiagnostic({ok:false,code:'LF_OFFLINE'});
  onStage('initial-project-revisions');onDiagnostic({ok:true});return {status:()=>({state:'active'})};
 });
 await api.beforeBusiness({ownerUid:'PRIVATE_UID'});await api.start({ownerUid:'PRIVATE_UID'});
 const d=api.diagnostics();assert.equal(d.firstError,null);assert.equal(d.projectTransferBlocked,null);
 assert.equal(d.transferStatus,'cycle-confirmed');assert.equal(d.stage,'ready');
 assert.equal('projectCount' in d,false);assert.equal('uploaded' in d,false);
});
test('completed scan reports after ready, ignores unrelated wakes and preserves the first refusal',async()=>{
 let event;
 const {api}=normalStart(async({onStage,onDiagnostic})=>{
  event=onDiagnostic;onStage('initial-project-revisions');return {status:()=>({state:'active'})};
 });
 await api.beforeBusiness({ownerUid:'PRIVATE_UID'});await api.start({ownerUid:'PRIVATE_UID'});
 assert.equal(api.diagnostics().stage,'ready');assert.equal(api.diagnostics().transferStatus,'checking');
 event({ok:true});assert.equal(api.diagnostics().transferStatus,'checking');
 event({cycleComplete:true,ok:true});assert.equal(api.diagnostics().transferStatus,'cycle-confirmed');
 event({cycleComplete:true,ok:false});assert.equal(api.diagnostics().transferStatus,'unconfirmed');
 assert.equal(api.diagnostics().firstError,null);
 event({projectTransferBlocked:true,ok:false,code:'LF_PROJECT_SCHEMA_BLOCKED'});
 event({cycleComplete:true,ok:true});assert.equal(api.diagnostics().transferStatus,'blocked');
 assert.equal(api.diagnostics().firstError.code,'LF_PROJECT_SCHEMA_BLOCKED');
});
test('only a closed vocabulary leaves the diagnostic, including SDK error codes but no exception payloads',()=>{
 const privateText='LF_PRIVATE_UID_TOKEN_PRICE_DOCUMENT',w={};const {api}=bootstrap(w);
 api.recordFailure({code:privateText,message:privateText,stack:privateText,uid:privateText,projectId:privateText},privateText);
 assert.deepEqual(api.diagnostics().firstError,{stage:'unknown',code:'UNRECOGNIZED_ERROR'});
 assert.equal(JSON.stringify(api.diagnostics()).includes(privateText),false);
 for(const code of ['permission-denied','unavailable','LF_PROJECT_SCHEMA_BLOCKED','LF_PROJECT_OPERATION_PENDING','LF_PROJECT_OPERATION_CONFLICT','CLOUD_PERMISSION_DENIED','GLOBAL_SOURCE_UNCONFIRMED'])assert.equal(api.errorCode(code),code);
 assert.equal(api.errorCode({get code(){throw Error(privateText);}}),'UNRECOGNIZED_ERROR');
 const fresh=bootstrap({}).api;fresh.recordFailure({code:'AUTH_RELOAD_REQUIRED'},'login-startup');assert.equal(fresh.diagnostics().firstError,null);
});
test('real main-login keeps fatal refusal and shows first stage/code on the second Google login without re-running startup',async()=>{
 let calls=0;let api;
 const d=world({},null,{beforeMain(w){
  api=bootstrap(w).api;
  // A fault at the real source-preparation boundary; no change to Auth/fatal logic.
  api.beforeBusiness=async()=>{calls++;throw Object.assign(Error('PRIVATE_ERROR'),{code:'LF_INITIAL_GLOBAL_CONFLICT'});};
 }});
 try{
  const rows=[...d.shared.rows];d.w.projectData={unsaved:'PRIVATE_RAM'};
  await until(()=>d.nodes['auth-google']?.disabled===false);
  d.input('click','auth-google');await until(()=>d.nodes['auth-error']?.textContent?.includes('LF_INITIAL_GLOBAL_CONFLICT'));
  assert.equal(d.ready(),false);assert.equal(calls,1);
  d.input('click','auth-google');await until(()=>d.nodes['auth-error']?.textContent?.includes('AUTH_RELOAD_REQUIRED'));
  assert.match(d.nodes['auth-error'].textContent,/Pierwszy błąd: preparing-source \/ LF_INITIAL_GLOBAL_CONFLICT/);
  assert.equal(calls,1,'fatal must still refuse a new business startup');assert.equal(d.ready(),false);
  assert.deepEqual(d.w.projectData,{unsaved:'PRIVATE_RAM'});
  assert.equal(d.shared.rows.get('fc_projects_v1'),new Map(rows).get('fc_projects_v1'));
  assert.equal(d.nodes['auth-error'].textContent.includes('PRIVATE'),false);
 }finally{d.close();}
});
test('existing session collector and copy/format UI expose safe transfer metadata without writing or weakening access',async()=>{
 const r=fixture(undefined,{timers:{setTimeout:()=>0,clearTimeout:()=>{}}});assert.equal(await r.open(),true);
 const w=r.s;w.location={hostname:'localhost',origin:'https://mebleszek.github.io',pathname:'/meble-app/index.html'};
 let valid=true;Object.defineProperty(w,'__FC_MAIN_ACCESS__',{value:Object.freeze({isValid:()=>valid}),writable:false,configurable:false});
 const {api,w:diagnosticWindow}=normalStart(async({onStage,onDiagnostic})=>{
  onStage('initial-project-revisions');onDiagnostic({ok:false,code:'LF_PROJECT_SCHEMA_BLOCKED',projectTransferBlocked:true});
  onDiagnostic({ok:false,code:'LF_REMOTE_UNCONFIRMED',receiveFailure:{channel:'PRIVATE_ROOM',phase:'read-head',providerCode:'PRIVATE_MESSAGE'}});
  onDiagnostic({ok:false,code:'LF_REMOTE_UNCONFIRMED',receiveFailure:{channel:'quote',phase:'read-body',providerCode:'unavailable',scope:'PRIVATE_ROOM'}});
  onDiagnostic({ok:false,code:'LF_REMOTE_UNCONFIRMED',receiveFailure:{channel:'project',phase:'read-head',providerCode:'permission-denied'}});
  return {status:()=>({state:'active'})};
 });
 await api.beforeBusiness({ownerUid:'PRIVATE_UID'});await api.start({ownerUid:'PRIVATE_UID'});w.FC.applicationStartup=api;
 const conflict=catalogConflict('labor');diagnosticWindow.FC.globalDataContract=conflict.contract;api.recordFailure(conflict.error,'initial-global-revision');
 // The existing primary project refusal still takes precedence over a later alias error.
 assert.equal(api.diagnostics().firstError.code,'LF_PROJECT_SCHEMA_BLOCKED');
 const before=r.seed(),ram=JSON.stringify(r.FC.session),writes=[];
 for(const key of ['setItem','removeItem','clear'])r.storage[key]=()=>{writes.push(key);throw Error('Forbidden write');};
 w.fetch=()=>{throw Error('Forbidden network');};w.indexedDB={open(){throw Error('Forbidden IDB open');}};
 const out=collect(w);assert.equal(out.status,'READ_ONLY');assert.deepEqual(out.localFirst,api.diagnostics());
 assert.deepEqual(Object.keys(out.localFirst).sort(),['aliasConflict','code','firstError','firstReceiveFailure','projectTransferBlocked','stage','status','transferStatus']);
 assert.deepEqual(out.localFirst.firstReceiveFailure,{stage:'initial-project-revisions',code:'LF_REMOTE_UNCONFIRMED',channel:'quote',phase:'read-body',providerCode:'unavailable'});
 assert.doesNotMatch(JSON.stringify(out),/PRIVATE_ROOM|PRIVATE_MESSAGE/);
 let modal,copied;w.FC.infoBox={open:options=>{modal=options;}};
 new Function('window','navigator',read('js/app/ui/session-diagnostics.js'))(w,{clipboard:{writeText:async text=>{copied=text;}}});
 await w.FC.sessionDiagnostics.open();assert.match(modal.message,/LOCAL-FIRST:/);
 assert.match(modal.message,/project-transfer-blocked: initial-project-revisions \/ LF_PROJECT_SCHEMA_BLOCKED/);
 assert.match(modal.message,/Konflikt aliasów: labor \| klucze: fc_quote_rates_v1 \/ fc_services_v1/);
 await modal.secondaryAction.run({button:{},body:{}});assert.deepEqual(JSON.parse(copied).localFirst,clone(api.diagnostics()));
 assert.deepEqual(r.seed(),before);assert.equal(JSON.stringify(r.FC.session),ram);assert.deepEqual(writes,[]);
 const diagnostic=api.diagnostics;api.diagnostics=()=>{throw Error('PRIVATE_DIAGNOSTIC_FAILURE');};
 assert.deepEqual(collect(w).localFirst,{status:'UNAVAILABLE'});await w.FC.sessionDiagnostics.open();assert.match(modal.message,/LOCAL-FIRST: UNAVAILABLE/);
 api.diagnostics=diagnostic;
 valid=false;assert.deepEqual(collect(w),{v:1,status:'AUTH_DENIED'});
});
test('real runtime emits raw refusal code only for observation; same writes, reads, return and cleanup with throwing observer',async()=>{
 const source=read('sync/application-runtime.mjs').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
 const {createApplicationHandover}=await import('../sync/application-replication.mjs');
 const {createLocalDeviceLabel}=await import('../sync/local-device-label.mjs');
 const {applicationP0BMode}=await import('../sync/application-release.mjs');
 const {installManualSync}=await import('../sync/application-manual-sync.mjs');
 const {installApplicationHistory}=await import('../sync/application-history.mjs');
 async function run(observer){
  const trace=[],rows={fc_projects_v1:JSON.stringify([{id:'private-project',investorId:'private-investor'}])};
  const store={p0bRegistry:async()=>null,deviceId:'private-device',pendingHandover:async()=>null,readApplication:async()=>({rows}),snapshot:async scope=>{trace.push('read:'+scope);return scope==='globals'?{replica:{base:{},dirty:false}}:{};},exclusive:fn=>fn(),close(){trace.push('store-close');}};
  const sync={channel:()=>({}),flush:async()=>{trace.push('flush');return {ok:true};},notify(){trace.push('notify');},close(){trace.push('sync-close');}};
  const authority={rows:()=>rows,assertIdle(){},ensureFactoryCatalogs:async()=>({applied:false}),status:()=>({}),close(){trace.push('authority-close');}};
  const globals={},deps={applicationP0BMode,installManualSync,installApplicationHistory,completeMissingApplicationGlobals(){assert.fail('Unexpected catalog write');},emptyInstallationRows:x=>x,
   openLocalFirstStore:async()=>store,createGlobalChannel:()=>globals,createProjectChannel:()=>({}),createApplicationReplication:()=>sync,
   createEmulatorProjectDiscovery:()=>({}),createApplicationCommitter:()=>({}),projectApplicationRows(){assert.fail('Unexpected apply');},
   installEmulatorApplicationAuthority:async()=>authority,installOfflineEmulatorApplicationAuthority:async()=>authority,installAuthorizedApplicationAuthority:async()=>authority,
   createLocalDeviceLabel,createApplicationHandover,createApplicationActionBinding:()=>({}),applicationKeys:()=>[],installApplicationWriteBoundary:()=>({busy:()=>false}),
   applicationInstallation:async()=>({binding:{},rows,confirm(){trace.push('confirm');},release(){trace.push('release');}}),
   verifyExclusiveClient(){},assertApplicationConnection:()=>({uid:'private-owner'}),copy:structuredClone,equal:(a,b)=>JSON.stringify(a)===JSON.stringify(b),
   assertEmulator(){},fail:code=>{throw Object.assign(Error(code),{code});},safeError:()=>({ok:false,code:'LF_REMOTE_UNCONFIRMED'})};
  const start=new Function(...Object.keys(deps),source+'\nreturn startApplicationRuntime;')(...Object.values(deps));
  const w={document:{getElementById:()=>null},FC:{session:{active:true},globalDataContract:{},businessProjectContract:{build:async()=>{trace.push('build');throw Object.assign(Error('PRIVATE_EXCEPTION'),{code:'permission-denied',uid:'private-owner'});}},applicationSyncActions:{install(){trace.push('bind');}}},
   __FC_MAIN_ACCESS__:{assert(){}},navigator:{onLine:true},addEventListener(){},removeEventListener(){},localStorage:{getItem:()=>null}};
  const result=await start({window:w,writer:{db:{app:{}}},reader:{db:{app:{}}},ownerUid:'private-owner',onDiagnostic:observer});
  return {trace,status:result.status()};
 }
 const events=[],plain=await run(),observed=await run(value=>events.push(clone(value))),throwing=await run(()=>{throw Error('Observer failure');});
 assert.deepEqual(observed,plain);assert.deepEqual(throwing,plain);
 const blocked=events.find(x=>x.projectTransferBlocked);assert.deepEqual(blocked,{ok:false,code:'permission-denied',projectTransferBlocked:true});
 assert.equal(JSON.stringify(events).includes('PRIVATE'),false);assert.equal(JSON.stringify(events).includes('private-owner'),false);
 assert.equal(plain.status.states.find(x=>x.scope==='project-transfer-blocked').code,'LF_REMOTE_UNCONFIRMED','Existing synchronizer state/decisions remain unchanged');
});
test('new smoke belongs to exactly one mandatory current CI shard and every changed public script is versioned',()=>{
 const plan=require('./ci-smoke-shards'),historical=require('./cloud-ci-context').historicalSmoke;
 assert.equal(plan.plan(plan.inventory('tools',historical)).flat().filter(x=>x==='first-sync-error-diagnostics-smoke.js').length,1);
 assert.match(read('.github/workflows/preflight-js.yml'),/node tools\/preflight\.js --current-only --smoke-shard=/);
 const {authVersions,assertVersions,assertHtmlVersions}=require('./script-versions'),index=read('index.html'),dev=read('dev_tests.html');
 assertVersions(process.cwd());
 for(const file of ['js/main-login.js','js/app/cloud/application-bootstrap.js']){
  assert.ok(Object.hasOwn(authVersions,file),'Required diagnostic entry must have a canonical version');
  const src=file+'?v='+authVersions[file],sources=Array.from(index.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi),m=>m[1]);
  assert.deepEqual(sources.filter(value=>value.split('?')[0]===file),[src],'Exactly one current diagnostic entry');
  assert.throws(()=>assertHtmlVersions(index.replace(src,file+'?v=20261102_global_diagnostics_v1'),dev),{code:'ERR_ASSERTION'});
  assert.throws(()=>assertHtmlVersions(index+'<script src="'+src+'"></script>',dev),{code:'ERR_ASSERTION'});
 }
});
(async()=>{for(const {name,run}of tests){await run();console.log('PASS '+name);}console.log(`First-sync diagnostics: ${tests.length}/${tests.length} PASS`);})().catch(error=>{console.error(error.stack);process.exitCode=1;});
