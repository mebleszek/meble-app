'use strict';
// Genuine business manifest, boot, runtime, authority, forms and native IndexedDB.
// Synthetic owner enrollment only; no Firebase SDK/backend or production data.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {androidGlobalsFixture}=require('./helpers/android-globals-browser-fixture');
const crypto=require('node:crypto').webcrypto;
const {documentNavigation,waitForGesturePoint}=require('./helpers/browser-test-readiness');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),root=path.resolve(__dirname,'..');
async function main(){
 const {openBrowserDevice}=await import('./helpers/local-first-browser.mjs');
 let networkAvailable=true;const server=await androidGlobalsFixture({deployment:()=>root,unavailable:()=>!networkAvailable}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'meble-local-start-'));let browser,phase='setup';const external=[];
 try{
  browser=await openBrowserDevice({base:server.base+'/fixture-host.html'},path.join(dir,'profile'));
  let navigation=documentNavigation(browser.send);let dialog,offline=false,offlineError=null;
  const onEvent=event=>{navigation.event(event);if(event.method==='Debugger.paused')void(async()=>{try{if(offline)await browser.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});}catch(error){offlineError=error;}finally{await browser.send('Debugger.resume');}})();if(event.method==='Page.javascriptDialogOpening')dialog=event.params;
   if(event.method==='Network.requestWillBeSent'&&!event.params.request.url.startsWith(server.base)&&!event.params.request.url.startsWith('data:'))external.push('EXTERNAL_REQUEST');};browser.onEvent(onEvent);
  await browser.send('Network.enable');await browser.send('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:true});
  async function until(expression,ms=25000){const end=Date.now()+ms;while(Date.now()<end){if(await browser.evaluate(expression))return;if(expression.includes('RESET_COMPLETE')&&await browser.evaluate('document.querySelector("[data-rescue-status]")?.dataset.rescueStatus==="BLOCKED"'))break;await pause(40);}throw Error('LOCAL_START_TIMEOUT '+expression+' '+JSON.stringify(await browser.evaluate('({auth:document.body?.dataset.authState,business:document.body?.dataset.businessState,error:document.getElementById("auth-error")?.textContent?.slice(0,220),info:document.querySelector(".info-box")?.textContent,confirm:document.querySelector(".confirm-box")?.textContent,writeCode:window.FC.applicationStartup?.inspect().writeCode,rescue:document.querySelector("[data-rescue-status]")?.textContent,diag:window.FC.applicationStartup?.diagnostics()?.firstError})')));}
  async function tap(selector){let p;try{p=await waitForGesturePoint(browser.evaluate,selector,{stable:true});}catch(error){throw Error(error.message+' '+JSON.stringify(await browser.evaluate('({auth:document.body?.dataset.authState,info:document.querySelector(".info-box")?.textContent,confirm:document.querySelector(".confirm-box")?.textContent,writeCode:window.FC.applicationStartup?.inspect().writeCode})')));}await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});}
  async function confirmReset(accept){const clicking=tap('[data-local-first-rescue] button:last-child');const end=Date.now()+5000;while(!dialog&&Date.now()<end)await pause(20);assert.ok(dialog,'Conscious native confirmation required');await browser.send('Page.handleJavaScriptDialog',{accept});dialog=null;await clicking;}
  async function fill(selector,value){await browser.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));})()`);}
  async function script(file){await browser.evaluate(`new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=${JSON.stringify('/'+file)};s.onload=()=>resolve(true);s.onerror=reject;document.head.append(s);})`);}
  await browser.evaluate('navigator.serviceWorker.register("/offline-worker.js").then(()=>navigator.serviceWorker.ready).then(()=>true)');
  const data=server.data,{digest,json,canonical}=await import('../sync/local-first-values.mjs');
  const keys=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']),publicKeySpki=new Uint8Array(await crypto.subtle.exportKey('spki',keys.publicKey));
  const decision={activationId:'synthetic-activation',database:'(default)',domain:'MEBLE_APPLICATION_DEPLOYMENT_V1',globalDomains:14,migrationApproved:true,origin:server.base+'/',ownerUid:server.uid,profile:'business-project-v1',projectId:'demo-meble-app',protocol:2,rulesApproved:true,rulesSha256:'a'.repeat(64),sourcePreserved:true};
  const signature=new Uint8Array(await crypto.subtle.sign('Ed25519',keys.privateKey,new TextEncoder().encode(canonical(decision))));
  const release={name:server.name,localOnly:true,trustedKeySha256:Buffer.from(await crypto.subtle.digest('SHA-256',publicKeySpki)).toString('hex'),envelope:{decision,publicKeySpki:[...publicKeySpki],signature:[...signature]}};
  data.identity.receipt.activationId=decision.activationId;
  // The rescue fixture deliberately carries opaque non-project records; use
  // valid empty project stores so this test isolates the reported globals fault.
  const source=data.databases.authority.control.find(r=>r.key==='source'),image=data.databases.authority.control.find(r=>r.key==='application');
  for(const key of ['fc_projects_v1','fc_investors_v1','fc_quote_offer_drafts_v1']){source.rows[key]='[]';const row=data.local.rows.find(r=>r.key===key);if(row)row.raw='[]';else data.local.rows.push({key,raw:'[]'});}
  image.rows=structuredClone(source.rows);source.hash=await digest(source.rows);image.hash=await digest(json(image.rows));data.identity.receipt.sourceHash=source.hash;data.local.rows.find(r=>r.key==='meble_application_authority_v1').raw=JSON.stringify(data.identity.receipt);
  await browser.evaluate(`(async()=>{
   const data=${JSON.stringify(data)};for(const r of data.local.rows)localStorage.setItem(r.key,r.raw);
   localStorage.setItem('meble_access_profile_v1',JSON.stringify({version:3,uid:${JSON.stringify(server.uid)},attemptId:'12345678-1234-4123-8123-123456789abc'}));
   const create=(name,stores,write)=>new Promise((resolve,reject)=>{const q=indexedDB.open(name,1);q.onupgradeneeded=()=>{for(const [n,k]of stores)q.result.createObjectStore(n,k?{keyPath:k}:undefined);};q.onerror=reject;q.onsuccess=()=>{const db=q.result,tx=db.transaction(stores.map(s=>s[0]),'readwrite');write(tx);tx.oncomplete=()=>{db.close();resolve();};tx.onabort=reject;};});
   await create(${JSON.stringify(server.name)},['control','replicas','protected','outbox'].map(n=>[n,'key']),tx=>{for(const [name,rows]of Object.entries(data.databases.authority))for(const r of rows)tx.objectStore(name).put(r);});
   await new Promise((resolve,reject)=>{const q=indexedDB.open('meble-foreign-synthetic-v1',7);q.onupgradeneeded=()=>{const records=q.result.createObjectStore('unrelated',{keyPath:'id'});records.createIndex('byKind','kind',{unique:false});q.result.createObjectStore('opaque');};q.onerror=reject;q.onsuccess=()=>{const db=q.result,tx=db.transaction(['unrelated','opaque'],'readwrite');tx.objectStore('unrelated').put({id:'synthetic-foreign',kind:'unrelated',unknown:{price:12.125,raw:' untouched '}});tx.objectStore('opaque').put('FOREIGN_BYTES','foreign-key');tx.oncomplete=()=>{db.close();resolve();};tx.onabort=reject;};});
   await create('meble-access-profile-v1',[['ownership',null]],tx=>tx.objectStore('ownership').put({version:1,state:'active',uid:${JSON.stringify(server.uid)},attemptId:'12345678-1234-4123-8123-123456789abc'},'owner'));
   sessionStorage.setItem('fc_reload_restore_v1','SYNTHETIC_OLD_SESSION');return true;
  })()`);
  await script('js/app/cloud/local-device-access.js');await browser.evaluate(`FC.localDeviceAccess.createTrust().enroll({uid:${JSON.stringify(server.uid)},profileAttemptId:'12345678-1234-4123-8123-123456789abc',consent:true,check(){}}).then(()=>true)`);
  await browser.send('Debugger.enable');
  const preload=`debugger;window.__LOCAL_BOOT_ONLINE__=navigator.onLine;(()=>{
   const fc=window.FC=window.FC||{};let startup;Object.defineProperty(fc,'applicationStartup',{configurable:true,get:()=>startup,set:value=>{startup=value;const release=${JSON.stringify(release)};release.envelope.publicKeySpki=new Uint8Array(release.envelope.publicKeySpki);release.envelope.signature=new Uint8Array(release.envelope.signature);void value.configureReleaseEmulator(release);}});
   const open=IDBFactory.prototype.open;window.foreignOpens=[];IDBFactory.prototype.open=function(name,...args){if(name==='meble-foreign-synthetic-v1')window.foreignOpens.push(name);return open.call(this,name,...args);};
   window.foreignProof=async()=>{const db=await new Promise((resolve,reject)=>{const q=open.call(indexedDB,'meble-foreign-synthetic-v1',7);q.onupgradeneeded=()=>q.transaction.abort();q.onerror=reject;q.onsuccess=()=>resolve(q.result);});try{return await new Promise((resolve,reject)=>{const stores={},tx=db.transaction([...db.objectStoreNames],'readonly');for(const name of db.objectStoreNames){const store=tx.objectStore(name);const value=stores[name]={keyPath:store.keyPath,autoIncrement:store.autoIncrement,indexes:[...store.indexNames].map(n=>{const i=store.index(n);return {name:n,keyPath:i.keyPath,unique:i.unique,multiEntry:i.multiEntry};})};const rows=store.getAll(),keys=store.getAllKeys();rows.onsuccess=()=>value.rows=rows.result;keys.onsuccess=()=>value.keys=keys.result;}tx.oncomplete=()=>resolve({name:db.name,version:db.version,stores});tx.onabort=reject;});}finally{db.close();}};
   const get=Storage.prototype.getItem;window.localProof=async()=>{const raw=Object.keys(localStorage).sort().map(k=>[k,get.call(localStorage,k)]);const db=await new Promise((resolve,reject)=>{const q=indexedDB.open(${JSON.stringify(server.name)},1);q.onupgradeneeded=()=>q.transaction.abort();q.onerror=reject;q.onsuccess=()=>resolve(q.result);});try{return await new Promise(resolve=>{const tables={},tx=db.transaction(['control','replicas','protected','outbox'],'readonly');for(const n of ['control','replicas','protected','outbox']){const q=tx.objectStore(n).getAll();q.onsuccess=()=>tables[n]=q.result;}tx.oncomplete=()=>resolve({raw,tables});});}finally{db.close();}};
  })();`;await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:preload});
  await navigation.navigate(server.base+'/index.html');
  await until('document.body?.dataset.authState==="error"&&!document.getElementById("auth-recovery").hidden');
  phase='fatal/recovery';const before=await browser.evaluate('localProof()'),foreignBefore=await browser.evaluate('foreignProof()');
  async function assertForeign(){assert.deepEqual(await browser.evaluate('foreignProof()'),foreignBefore,'Unrelated database schema, records and keys must remain exact');assert.deepEqual(await browser.evaluate('foreignOpens'),[],'Application must not open unrelated databases');}
  await assertForeign();await tap('#auth-recovery');
  await until('!!document.querySelector("[data-local-first-rescue]")');
  phase='refuse reset';await confirmReset(false);
  await until('document.querySelector("[data-rescue-status]").dataset.rescueStatus==="RESET_CANCELLED"');assert.deepEqual(await browser.evaluate('localProof()'),before);await assertForeign();
  console.log('PASS genuine Android globals failure → rescue; refused reset preserves every native RAW and all four stores');
  phase='second client';const second=await browser.send('Target.createTarget',{url:server.base+'/fixture-host.html'});await pause(100);await browser.send('Page.bringToFront');await confirmReset(true);
  await until('document.querySelector("[data-rescue-status]").dataset.rescueStatus==="BLOCKED"&&!document.querySelector("[data-local-first-rescue] button:last-child").disabled');assert.deepEqual(await browser.evaluate('localProof()'),before);await assertForeign();assert.equal(await browser.evaluate('localStorage.getItem("meble_local_reset_v1")'),null);await browser.send('Target.closeTarget',{targetId:second.targetId});await pause(100);
  console.log('PASS second application client refuses reset before a journal or data mutation');
  phase='interrupt reset';await browser.evaluate(`(()=>{const original=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(stores,mode,...rest){const tx=original.call(this,stores,mode,...rest);if(mode==='readwrite'&&Array.from(stores).includes('outbox')){IDBDatabase.prototype.transaction=original;window.resetAbortObserved=true;queueMicrotask(()=>tx.abort());}return tx;};return true;})()`);await confirmReset(true);
  await until('document.querySelector("[data-rescue-status]").dataset.rescueStatus==="BLOCKED"&&!document.querySelector("[data-local-first-rescue] button:last-child").disabled');
  assert.equal(await browser.evaluate('window.resetAbortObserved===true'),true,await browser.evaluate('document.querySelector("[data-rescue-status]").textContent'));assert.equal(await browser.evaluate('JSON.parse(localStorage.getItem("meble_local_reset_v1")).state'),'pending');
  const interrupted=await browser.evaluate('localProof()');await assertForeign();assert.deepEqual(interrupted.tables,before.tables);assert.deepEqual(interrupted.raw.filter(([k])=>k!=='meble_local_reset_v1'),before.raw);
  await navigation.navigate(server.base+'/index.html');await until('document.body?.dataset.authState==="error"&&!document.getElementById("auth-recovery").hidden');
  assert.equal(await browser.evaluate('window.FC.applicationStartup.diagnostics().firstError.code'),'LF_LOCAL_RESET_INTERRUPTED');assert.deepEqual((await browser.evaluate('localProof()')).tables,before.tables);
  await tap('#auth-recovery');await until('!!document.querySelector("[data-local-first-rescue]")');
  console.log('PASS interrupted native transaction aborts; restart refuses normal startup and preserves original uncertain queue until another conscious confirmation');
  phase='accept reset';await confirmReset(true);
  await until('document.querySelector("[data-rescue-status]").dataset.rescueStatus==="RESET_COMPLETE"');
  await assertForeign();const cleared=await browser.evaluate('localProof()');for(const n of ['replicas','protected','outbox'])assert.deepEqual(cleared.tables[n],[]);assert.equal(cleared.tables.control.length,1);
  assert.equal(cleared.raw.some(([k])=>k.startsWith('fc_')||k.startsWith('hardware')),false);
  console.log('PASS confirmed reset ignores foreign database without opening it; exact version/schema/indexes/keys/records preserved');
  phase='restart after reset';await tap('[data-local-first-rescue] button:nth-of-type(2)');
  await until('document.body?.dataset.businessState==="ready"');assert.equal(await browser.evaluate('window.FC.applicationStartup.inspect().state'),'local-only');
  phase='native update authorization';
  assert.equal(await browser.evaluate('window.FC.applicationStartup.prepareClientUpdate(check=>{check();return true;})'),true);
  const alterQueue=put=>browser.evaluate(`new Promise((resolve,reject)=>{
   const q=indexedDB.open(${JSON.stringify(server.name)},1);
   q.onerror=reject;q.onsuccess=()=>{const db=q.result,tx=db.transaction('outbox','readwrite'),s=tx.objectStore('outbox');
    if(${put})s.put({key:'update-witness-pending',phase:'uncertain'});else s.delete('update-witness-pending');
    tx.oncomplete=()=>{db.close();resolve(true);};tx.onabort=reject;};
  })`);
  const settledImage=await browser.evaluate('localProof()');
  const alterHandover=epoch=>browser.evaluate(`new Promise((resolve,reject)=>{
   const q=indexedDB.open(${JSON.stringify(server.name)},1);
   q.onerror=reject;q.onsuccess=()=>{const db=q.result,tx=db.transaction(['control','replicas'],'readwrite');
    const control=tx.objectStore('control'),replicas=tx.objectStore('replicas');
    const scope='update-room',key='handover:'+scope,binding=JSON.parse(localStorage.getItem('meble_application_authority_v1'));
    if(${epoch}){
     control.put({key,deviceId:binding.deviceId,epoch:${epoch}});
     replicas.put({key:scope,dirty:false,base:{ownerUid:binding.ownerUid,projectId:scope},
      editor:{active:true,deviceId:binding.deviceId,epoch:3}});
    }else{control.delete(key);replicas.delete(scope);}
    tx.oncomplete=()=>{db.close();resolve(true);};tx.onabort=reject;};
  })`);
  await alterHandover(3);
  const localExit=await browser.evaluate('localProof()');
  assert.equal(await browser.evaluate('window.FC.applicationStartup.prepareClientUpdate(check=>{check();return true;})'),true);
  assert.deepEqual(await browser.evaluate('localProof()'),localExit,'Update readiness must retain the deferred release byte-for-byte');
  await alterHandover(2);
  await assert.rejects(browser.evaluate('window.FC.applicationStartup.prepareClientUpdate(()=>{throw Error("UNSAFE_RELOAD")})'),/UPDATE_SAVE_PENDING/);
  await alterHandover(3);
  await alterQueue(true);
  try{await assert.rejects(browser.evaluate('window.FC.applicationStartup.prepareClientUpdate(()=>{throw Error("UNSAFE_RELOAD")})'),/UPDATE_SAVE_PENDING/);}
  finally{await alterQueue(false);await alterHandover(0);}
  assert.deepEqual(await browser.evaluate('localProof()'),settledImage);
  console.log('PASS signed startup: a deferred local release survives update readiness; stale release and uncertain outbox refuse without changing storage');
  const model=await browser.evaluate('window.FC.globalDataContract.capture(localStorage,Object.keys(window.FC.globalDataContract.schemas)).model');
  const factory=server.candidate;assert.deepEqual(model,factory.model);
  if(process.argv.includes('--cabinet-variants-only')){
   phase='global cabinet appearance settings';
   await tap('#openDataSettingsBtn');
   await tap('[data-settings-section="cabinetAppearance"]');
   const pattern='select[aria-label="Szafki stojące · Standardowa · 2 drzwi"]';
   await fill(pattern,'contrast');
   assert.equal(await browser.evaluate('document.querySelector(".cabinet-pattern-row:nth-of-type(2) [data-cabinet-appearance]").dataset.cabinetAppearance'),'contrast');
   await browser.evaluate('document.querySelector("select[aria-label=\\"Lodówka wolnostojąca\\"]").closest("details").open=true');
   await fill('select[aria-label="Lodówka wolnostojąca"]','contrast');
   const sketches=await browser.evaluate(`(() => {
    const A=window.FC.cabinetAppearance,S=window.FC.cabinetAppearanceSvg;
    return Object.keys(A.appliances).map(kind=>{
     const preview=S.appliancePreview(kind);
     return preview.querySelector('[data-appliance-sketch]')?.children.length>2 ? kind : null;
    });
   })()`);
   assert.equal(sketches.length,17);
   assert.ok(sketches.every(Boolean));
   const beforeModel=await browser.evaluate('localProof()');
   const applianceNames=await browser.evaluate('Object.values(window.FC.cabinetAppearance.appliances).map(row=>row.label)');
   for(const name of applianceNames){
    const inspector='.cabinet-pattern-inspector[open]';
    await tap(`button[aria-label="${name} · podgląd 2D / 3D"]`);
    await until(`document.querySelector(${JSON.stringify(inspector+' h3')})?.textContent===${JSON.stringify(name)}`);
    if(await browser.evaluate(`!!document.querySelector('${inspector} canvas')`)){
     await tap(inspector+' [aria-label="Powiększ 3D"]');
     assert.ok(await browser.evaluate(`document.querySelector('${inspector} canvas').width>0`));
    }else{
     assert.match(await browser.evaluate(`document.querySelector('${inspector} .drawing-3d-message').textContent`),/WebGL/);
    }
    await tap(inspector+' .cabinet-pattern-inspector-controls button:first-of-type');
    assert.ok(await browser.evaluate(`!!document.querySelector('${inspector} [data-appliance-sketch]')&&!document.querySelector('${inspector} canvas')`));
    await tap(inspector+' .cabinet-pattern-inspector-controls button:nth-of-type(2)');
    await tap(inspector+' .cabinet-pattern-inspector-controls button:last-of-type');
    await until('!document.querySelector(".cabinet-pattern-inspector")');
   }
   await tap('details:has([data-cabinet-set-preview]) > summary');
   await tap('[data-cabinet-set-preview="A"]');
   await until('document.querySelector(".cabinet-pattern-inspector[open] h3")?.textContent==="Zestaw A"');
   await tap('.cabinet-pattern-inspector-controls button:first-of-type');
   assert.ok(await browser.evaluate('!!document.querySelector(".cabinet-pattern-inspector img")'));
   await tap('.cabinet-pattern-inspector-controls button:last-of-type');
   await until('!document.querySelector(".cabinet-pattern-inspector")');
   assert.deepEqual(await browser.evaluate('localProof()'),beforeModel,'3D inspection must not change profile or project data');
   await tap('.data-settings-actions .btn-success');
   await tap('.info-box button');
   assert.equal(await browser.evaluate(`window.FC.cabinetAppearanceSvg.preview({type:'stojąca',subType:'lodowkowa',
    details:{fridgeOption:'wolnostojaca'},width:60,height:200,frontCount:2})
    .querySelector('[data-appliance-sketch="free-fridge"]').dataset.applianceStyle`),'contrast');
   await tap('.panel-box__close');
   await until('!document.querySelector(".panel-box-backdrop")');
  }
  phase='offline reload';networkAvailable=false;offline=true;await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await browser.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await navigation.navigate(server.base+'/index.html');await until('document.body?.dataset.businessState==="ready"');if(offlineError)throw offlineError;assert.equal(await browser.evaluate('__LOCAL_BOOT_ONLINE__'),false);await browser.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});assert.equal(await browser.evaluate('navigator.onLine'),false);
  phase='offline investor/project';await until('window.FC.applicationWrite?.localOnly===true&&!window.FC.applicationStartup.inspect().transactionPending');await tap('#openFurnitureProjectsBtn');await until('uiState.entry==="modeHub"&&!window.FC.applicationStartup.inspect().transactionPending');await tap('#modeHubRoot [data-action="new-investor"]');await until('!!document.getElementById("invName")&&!window.FC.applicationStartup.inspect().transactionPending');
  for(const [id,value]of Object.entries({invName:'Synthetic Local Owner',invPhone:'123456789',invCity:'Test City',invEmail:'local@example.invalid',invAddress:'Synthetic address',invNotes:'Synthetic offline',invTransportDistanceKm:'12',invTransportDurationMin:'30',invCarryingFloorNumber:'0'}))await fill('#'+id,value);
  await browser.evaluate(`(()=>{const el=document.getElementById('invSource');el.value=[...el.options].find(o=>o.value)?.value;el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await tap('#investorActionBar [data-investor-action="save"]');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-success');
  await until('window.FC.investors.readAll().length===1&&window.FC.projectStore.readAll().length===1&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.equal(await browser.evaluate('window.FC.investors.readAll()[0].transport?.durationMin'), '30', 'Persisted synthetic investor must have manual travel time');
  await tap('[data-investor-action="add-room"]');await until('!!document.querySelector(".panel-box input[placeholder]")');await fill('.panel-box input[placeholder]','Synthetic Kitchen');await tap('.panel-box .btn-success');
  await until('window.FC.investors.readAll()[0].rooms.length===1&&!window.FC.applicationStartup.inspect().transactionPending');await tap('[data-action="open-room"][data-room^="room_"]');await until('window.FC.session.active&&window.FC.session.durable&&!window.FC.applicationStartup.inspect().transactionPending');
  await browser.evaluate('document.getElementById("roomParametersAccordion").open=true');await fill('#roomSettingInline_roomHeight','275');await tap('#roomSettingsSummary .wywiad-room-inline-form__save');await until('projectData[uiState.roomType].settings.roomHeight===275');await until('!window.FC.applicationStartup.inspect().transactionPending');assert.equal(await browser.evaluate('window.FC.projectStore.getCurrentRecord().projectData[uiState.roomType].settings.roomHeight'),275);assert.equal(await browser.evaluate('!!document.querySelector(".confirm-box")'),false);
  phase='three cabinets through the real form';if(await browser.evaluate('!!document.querySelector(".info-box button")'))await tap('.info-box button');
  for(const [index,width]of [60,70,80].entries()){
   phase='real cabinet form '+(index+1);
   await until('!window.FC.actions.isLocked("add-cabinet")');await tap('#floatingAdd');await until('document.getElementById("cabinetModal").style.display==="flex"');
   if(index===0){
    await tap('#cabinetTypeChoices .choice-tile:nth-child(2)');
    for(const id of ['cmBodyColor','cmFrontColor'])assert.match(await browser.evaluate(`document.getElementById(${JSON.stringify(id)}).value`),/W1100/);
   }
   await tap('#cabinetTypeChoices .choice-tile:first-child');
   if(index===0)for(const id of ['cmBodyColor','cmFrontColor'])assert.match(await browser.evaluate(`document.getElementById(${JSON.stringify(id)}).value`),/W1100/);
   await fill('#cmWidth',String(width));await fill('#cmHeight','82');await fill('#cmDepth','50');
   if(index===0&&process.argv.includes('--drawing-only')){
    await fill('#cmFrontCount','2');await fill('#cmOpeningSystem','krawędziowy HEXA GTV');
   }
   await tap('#cabinetModalSave');await until('document.getElementById("cabinetModal").style.display==="none"&&!window.FC.applicationStartup.inspect().transactionPending');
   assert.equal(await browser.evaluate('projectData[uiState.roomType].cabinets.length'),index+1);
   if(index===0&&process.argv.includes('--cabinet-variants-only')){
    assert.equal(await browser.evaluate('document.querySelector("#cabinetsList [data-cabinet-pattern]").dataset.cabinetAppearance'),'contrast');
    assert.equal(await browser.evaluate('document.querySelectorAll("#cabinetsList [data-cabinet-leg]").length'),2);
   }
   assert.equal(await browser.evaluate('window.FC.session.active&&window.FC.session.durable'),true);
  }
  const cabinetIds=await browser.evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)');assert.equal(new Set(cabinetIds).size,3);
  async function editFirstCabinet(width){await tap('#cab-'+cabinetIds[0]+' [data-act="edit"]');await until('document.getElementById("cabinetModal").style.display==="flex"');await fill('#cmWidth',String(width));await tap('#cabinetModalSave');await until('document.getElementById("cabinetModal").style.display==="none"&&!window.FC.applicationStartup.inspect().transactionPending');}

  const activeUpdateImage=await browser.evaluate('localProof()');
  await assert.rejects(browser.evaluate('window.FC.applicationStartup.prepareClientUpdate(()=>{throw Error("UNSAFE_RELOAD")})'),/UPDATE_APP_BUSY|LF_ACTIVE_RAM_PROTECTED/);
  assert.deepEqual(await browser.evaluate('localProof()'),activeUpdateImage,'Update refusal must preserve the active cabinet session');
  console.log('PASS three cabinets entered through actual modal controls in one durable local session, with distinct preserved IDs');
  phase='aborted cabinet commit';await until('!window.FC.actions.isLocked("add-cabinet")');await tap('#floatingAdd');await until('document.getElementById("cabinetModal").style.display==="flex"');await fill('#cmWidth','90');
  const beforeCabinetFailure=await browser.evaluate('localProof()');
  await browser.evaluate(`(()=>{const original=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(stores,mode,...rest){const tx=original.call(this,stores,mode,...rest);if(this.name===${JSON.stringify(server.name)}&&mode==='readwrite'){IDBDatabase.prototype.transaction=original;window.cabinetAbortObserved=true;queueMicrotask(()=>tx.abort());}return tx;};return true;})()`);
  await tap('#cabinetModalSave');await until('!!document.querySelector(".info-box")&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.equal(await browser.evaluate('cabinetAbortObserved===true'),true);assert.equal(await browser.evaluate('document.getElementById("cabinetModal").style.display'),'flex');assert.equal(await browser.evaluate('document.getElementById("cmWidth").value'),'90');
  assert.deepEqual(await browser.evaluate('localProof()'),beforeCabinetFailure);assert.deepEqual(await browser.evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)'),cabinetIds);
  await tap('.info-box button');await tap('#cabinetModalCancel');await until('document.getElementById("cabinetModal").style.display==="none"');
  console.log('PASS aborted cabinet transaction preserves form, RAM, native RAW and all four IDB stores; no premature close or success');
  await browser.evaluate('window.unsavedLocalRam=JSON.stringify(projectData);window.unsavedLocalDocument=crypto.randomUUID();true');
  const documentToken=await browser.evaluate('unsavedLocalDocument');
  await browser.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await browser.send('Network.overrideNetworkState',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await pause(100);
  await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await browser.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  assert.equal(await browser.evaluate('unsavedLocalDocument'),documentToken);assert.equal(await browser.evaluate('JSON.stringify(projectData)===unsavedLocalRam&&window.FC.session.active'),true);
  phase='local save';await pause(220);await until('!window.FC.applicationStartup.inspect().transactionPending');await editFirstCabinet(61);await tap('#sessionSave');await until('!window.FC.session.active&&!window.FC.applicationStartup.inspect().transactionPending');assert.equal(await browser.evaluate('window.FC.projectStore.getCurrentRecord().projectData[uiState.roomType].settings.roomHeight'),275);
  assert.equal(await browser.evaluate('window.FC.investorProjectRuntime.hasProjectDivergence(projectData)'),false,'Confirmed Save must leave RAM consistent with its durable project');
  if(process.argv.includes('--drawing-only')){
   phase='native drawing: plan, elevations, drag, IndexedDB refusal and offline reopen';
   const value='projectData[uiState.roomType].drawing2d', action=(name,value)=>'[data-drawing-action="'+name+'"]'+(value===undefined?'':'[data-value="'+value+'"]');
   const ready=()=>until('!document.querySelector(".drawing2d[aria-busy]")&&!window.FC.applicationStartup.inspect().transactionPending');
   const wallForm='[data-drawing-form="wall"]',position='[data-drawing-form="position"]';
   const stage='.drawing2d-stage',panel='.drawing2d-panel',zoom='.drawing2d-zoom';
   const rect=async selector=>browser.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom};})()`);
   async function reviewShot(name,clip){
    const directory=process.env.MEBLE_DRAWING_REVIEW_DIR;
    if(!directory)return;
    fs.mkdirSync(directory,{recursive:true});
    const shot=await browser.send('Page.captureScreenshot',{format:'png',...(clip?{clip}: {})});
    fs.writeFileSync(path.join(directory,name+'.png'),Buffer.from(shot.data,'base64'));
   }
   if(await browser.evaluate('!!document.querySelector(".info-box button")'))await tap('.info-box button');
   await browser.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
   await tap('.tab-btn[data-tab="rysunek"]');await until('!!document.querySelector(".drawing2d")');await ready();
   const headerState=()=>browser.evaluate(`(()=>{
    const menu=document.getElementById('drawingNavigation'), title=document.getElementById('drawingRoomName');
    return {compact:document.body.classList.contains('drawing2d-compact-header'),mobile:document.body.classList.contains('drawing2d-mobile'),
      menu:menu.getClientRects().length>0,open:menu.open,title:title.getClientRects().length>0,
      tabs:document.getElementById('topTabs').getClientRects().length>0,account:document.getElementById('main-auth-bar').getClientRects().length>0};
   })()`);
   assert.deepEqual(await headerState(),{compact:true,mobile:false,menu:true,open:false,title:true,tabs:false,account:false});
   assert.ok((await rect('header')).height<=60,'Desktop uses a single drawing header row');
   await tap('#drawingNavigation summary');
   assert.deepEqual(await headerState(),{compact:true,mobile:false,menu:true,open:true,title:true,tabs:true,account:true});
   assert.equal(await browser.evaluate('document.querySelectorAll("#drawingNavigation #topTabs button").length'),8);
   assert.ok((await rect('#main-signout')).height>=36);
   assert.ok((await rect('#drawingNavigationContents')).width<500,'Open menu stays near its button on a wide screen');
   await reviewShot('desktop-menu');
   await tap('#drawingNavigation .tab-btn[data-tab="wywiad"]');
   await until('uiState.activeTab==="wywiad"&&!document.body.classList.contains("drawing2d-compact-header")');
   assert.equal(await browser.evaluate('!document.getElementById("drawingNavigation").open&&document.getElementById("main-auth-bar").parentElement===document.body&&document.getElementById("topTabs").parentElement.id==="topBar"&&document.getElementById("sessionCancel").parentElement.id==="sessionButtons"'),true);
   await tap('.tab-btn[data-tab="rysunek"]');await until('!!document.querySelector(".drawing2d")');await ready();
   assert.equal(await browser.evaluate('('+value+')===undefined'),true,'Reading the tab must not invent or save a drawing');
   await tap('.drawing2d-empty button');await fill(wallForm+' [name=length]','3200');await tap(wallForm+' button[type=submit]');await ready();
   assert.equal(await browser.evaluate('(!document.getElementById("drawingNavigation").contains(document.getElementById("sessionSave")))&&document.getElementById("sessionSave").getClientRects().length>0&&document.getElementById("drawingSessionStatus").textContent==="Niezapisane zmiany"'),true,'Desktop Save remains next to the compact menu while the drawing is edited');
   await reviewShot('desktop-save');
   await tap(action('undo'));await ready();
   assert.equal(await browser.evaluate('('+value+')===undefined'),true,'Undoing the first wall restores a project without a drawing');
   await tap('.drawing2d-empty button');await fill(wallForm+' [name=length]','3200');await tap(wallForm+' button[type=submit]');await ready();
   await tap('.drawing2d-menu summary[aria-label="Ściany"]');await tap(action('wall-form','right'));
   assert.equal(await browser.evaluate('!!document.querySelector(".drawing2d-join")'),true,'The connected endpoint must be marked before adding a wall');
   await fill(wallForm+' [name=length]','2400');await tap(wallForm+' button[type=submit]');await ready();
   assert.deepEqual(await browser.evaluate('window.FC.drawingGeometry.walls('+value+').map(({x,y,dx,dy})=>[x,y,dx,dy])'),[[0,0,1,0],[3200,0,0,1]]);
   await require('./helpers/local-design-tools-cases')({browser,tap,fill,until,ready,reviewShot,action,value});
   await tap(action('view',1));await tap(action('panel','cabinet-list'));
   const listedCabinets='[...document.querySelectorAll("[data-drawing-action=cabinet]")].map(e=>e.dataset.value)';
   assert.deepEqual(await browser.evaluate(listedCabinets),cabinetIds,'Unplaced cabinets are available on the first wall');
   await tap(action('view',2));await tap(action('cabinet',cabinetIds[0]));await ready();
   assert.equal(await browser.evaluate('('+value+').placements[0].wallId'),2,'Clicking places the cabinet on the current wall');
   await tap(action('view',1));await tap(action('panel','cabinet-list'));
   assert.deepEqual(await browser.evaluate(listedCabinets),cabinetIds.slice(1),'Keep cabinets placed on other walls out of the list');
   await tap(action('undo'));await ready();
   await tap(action('panel','cabinet-list'));await tap(action('cabinet',cabinetIds[0]));await ready();
   await tap(action('view',1));await tap(action('panel','cabinet-list'));await tap(action('cabinet',cabinetIds[0]));
   await fill(position+' [name=along]','650');await tap(action('view',0));await tap(action('view',1));
   assert.equal(await browser.evaluate(`document.querySelector(${JSON.stringify(position+' [name=along]')}).value`),'650','Widok zachowuje wpisaną wartość');
   await tap(action('view','3d'));
   assert.equal(await browser.evaluate('window.FC.drawingEditor.hasPendingForm()'),true,'Podgląd 3D nadal chroni otwarty formularz');
   await tap(action('view',1));
   assert.equal(await browser.evaluate(`document.querySelector(${JSON.stringify(position+' [name=along]')}).value`),'650','Powrót z 3D przywraca ten sam formularz');
   await tap(position+' button[type=submit]');await ready();
   await tap(action('view',2));await tap(action('view',0));await tap(action('panel','cabinet-list'));await tap(action('cabinet',cabinetIds[1]));await ready();
   await tap('.drawing2d-menu summary[aria-label="Obrót"]');await tap(action('rotate',1));await ready();
   const second='('+value+').placements[1]';
   assert.equal(await browser.evaluate(second+'.rotation'),1);
   await tap('.drawing2d-menu summary[aria-label="Obrót"]');await tap(action('rotate','mirror'));await ready();
   assert.equal(await browser.evaluate(second+'.mirrored'),true);
   assert.equal(await browser.evaluate(second+'.rotation'),1,'Odbicie nie obraca szafki');
   await tap(action('view',0));
   const target='[data-cabinet="'+cabinetIds[1]+'"] rect', start=await waitForGesturePoint(browser.evaluate,target,{stable:true});
   const step=await browser.evaluate('document.querySelector(".drawing2d-canvas").getScreenCTM().a');
   await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...start});
   await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:start.x,y:start.y+Math.round(step*700)});
   await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x:start.x,y:start.y+Math.round(step*700),clickCount:1});
   await ready();assert.ok(Math.abs(await browser.evaluate(second+'.along')-700)<15,'Drag uses coordinates of the second wall');
   await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(action('mode','color'));
   assert.equal(await browser.evaluate('!!document.querySelector(".drawing2d-canvas.drawing2d-color")'),true);
   await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(action('mode','outline'));
   await tap('.drawing2d-menu summary[aria-label="Przyciąganie"]');await tap(action('snap','corner'));
   const point=await waitForGesturePoint(browser.evaluate,target,{stable:true});
   const shift=await browser.evaluate(second+'.along*document.querySelector(".drawing2d-canvas").getScreenCTM().a');
   await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
   await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:point.x,y:point.y-Math.round(shift)+6});
   await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x:point.x,y:point.y-Math.round(shift)+6,clickCount:1});
   await ready();assert.equal(await browser.evaluate(second+'.along'),0,'Corner snap removes the last few millimeters');
   if(process.env.MEBLE_DRAWING_PREVIEW){
    await browser.evaluate('document.querySelector(".drawing2d").scrollIntoView({block:"start"});true');
    const screenshot=await browser.send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(process.env.MEBLE_DRAWING_PREVIEW,Buffer.from(screenshot.data,'base64'));
   }
   const proof=await browser.evaluate('localProof()'),savedDrawing=await browser.evaluate(value);
   await abortNextProjectWrite();await fill(position+' [name=along]','999');await tap(position+' button[type=submit]');
   await expectAbortedAction(proof);assert.deepEqual(await browser.evaluate(value),savedDrawing);
   phase='mobile drawing chrome, selection and touch';
   await browser.send('Emulation.setDeviceMetricsOverride',{width:360,height:780,deviceScaleFactor:1,mobile:true});
   await until('document.body.classList.contains("drawing2d-mobile")');
   assert.deepEqual(await headerState(),{compact:true,mobile:true,menu:true,open:false,title:true,tabs:false,account:false});
   assert.equal(await browser.evaluate('document.getElementById("topTabs").getClientRects().length'),0,'Main navigation is collapsed');
   assert.equal(await browser.evaluate('document.getElementById("main-auth-bar").getClientRects().length'),0,'Account controls are collapsed');
   assert.match(await browser.evaluate('document.getElementById("drawingRoomName").textContent'),/Synthetic Kitchen/);
   assert.ok((await rect('header')).height<=60);
   await tap('#drawingNavigation summary');
   assert.equal(await browser.evaluate('document.querySelectorAll("#drawingNavigation #topTabs button").length'),8);
   assert.ok((await rect('#main-signout')).height>=36);
   await tap('#drawingNavigation .tab-btn[data-tab="wywiad"]');
   await until('uiState.activeTab==="wywiad"&&!document.body.classList.contains("drawing2d-mobile")');
   assert.equal(await browser.evaluate('document.getElementById("main-auth-bar").parentElement===document.body'),true);
   await tap('.tab-btn[data-tab="rysunek"]');
   await until('document.body.classList.contains("drawing2d-mobile")');
   await tap(action('panel','properties'));
   assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".drawing2d-panel")).position'), 'static');
   await tap(action('panel-close'));
   const fullHeight=(await rect(stage)).height, zoomPosition=await rect(zoom), floatingPosition=await rect('#floatingAdd');
   await browser.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
   const touch=(type,touchPoints)=>browser.send('Input.dispatchTouchEvent',{type,touchPoints});
   async function swipe(points,deltas){
    await touch('touchStart',points);
    for(let step=1;step<=8;step++){
     await pause(22);
     await touch('touchMove',points.map((p,i)=>({...p,x:Math.round(p.x+deltas[i].x*step/8),y:Math.round(p.y+deltas[i].y*step/8)})));
    }
    await touch('touchEnd',[]);
   }
   for(const [view,field] of [[0,'along'],[2,'elevation']]){
    await tap(action('view',view));
    await tap(action('fit'));
    const previous=await browser.evaluate(second);
    const start=await waitForGesturePoint(browser.evaluate,target,{stable:true});
    if(view===0){
     await swipe([{...start,id:1}],[{x:12,y:20}]);
     assert.deepEqual(await browser.evaluate(second),previous,'Moving a finger on an unselected cabinet only pans');
     await tap(action('fit'));
    }
    await tap(target);
    assert.deepEqual(await rect(zoom),zoomPosition,'Selection must not move zoom controls');
    assert.deepEqual(await rect('#floatingAdd'),floatingPosition,'Selection must not move the existing floating action');
    const dragStart=await waitForGesturePoint(browser.evaluate,target,{stable:true});
    await swipe([{...dragStart,id:1}],[{x:0,y:dragStart.y>260?-60:60}]);
    await ready();
    const moved=await browser.evaluate(second);
    assert.ok(Math.abs(moved[field]-previous[field])>100,`Finger drag in view ${view} must persist ${field}`);
    assert.equal(moved.wallId,previous.wallId);
    await tap(action('undo'));await ready();
    assert.deepEqual(await browser.evaluate(second),previous,'Undo returns to the previous confirmed drawing layout');
   }
   const movedDrawing=await browser.evaluate(value);
   assert.ok((await rect(stage)).height<fullHeight,'Properties occupy part of the editor, not a canvas overlay');
   const collapsedPanel=await rect(panel);
   const handle=await waitForGesturePoint(browser.evaluate,'.drawing2d-panel-handle',{stable:true});
   await swipe([{...handle,id:1}],[{x:0,y:-110}]);
   assert.ok((await rect(panel)).height>collapsedPanel.height+60,'Dragging the handle expands the panel');
   assert.ok(await waitForGesturePoint(browser.evaluate,target,{stable:true}),'Selected cabinet stays visible after expansion');
   await reviewShot('03-wlasciwosci-rozwiniete');
   const fields='.drawing2d-form-fields';
   const beforeFieldsScroll=await browser.evaluate('document.querySelector(".drawing2d-form-fields").scrollTop');
   const beforeFormGesture=await browser.evaluate('document.querySelector(".drawing2d-canvas").getAttribute("viewBox")');
   const fieldsRect=await rect(fields);
   await swipe([{x:18,y:Math.round(fieldsRect.bottom-14),id:1}],[{x:0,y:-80}]);
   await until('document.querySelector(".drawing2d-form-fields").scrollTop>'+beforeFieldsScroll);
   assert.equal(await browser.evaluate('document.querySelector(".drawing2d-canvas").getAttribute("viewBox")'),beforeFormGesture);
   await tap(action('panel-size'));await tap(action('panel-close'));
   for(let i=0;i<2;i++)await tap(action('zoom',25));
   const blank=async()=>browser.evaluate(`(()=>{
    const canvas=document.querySelector('.drawing2d-canvas'),r=document.querySelector('.drawing2d-stage').getBoundingClientRect();
    for(const fy of [.55,.65,.45])for(const fx of [.5,.65,.35]){
     const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy);
     if(y<155||y>innerHeight-70)continue;
     if([-35,0,35].every(dx=>{const el=document.elementFromPoint(x+dx,y);return el&&canvas.contains(el)&&!el.closest('[data-cabinet]');}))return {x,y};
    }
    throw Error('No visible blank canvas for native gestures');
   })()`);
   const box='document.querySelector(".drawing2d-canvas").getAttribute("viewBox")';
   const beforePan=await browser.evaluate(box);
   await swipe([{...await blank(),id:1}],[{x:0,y:-72}]);
   assert.notEqual(await browser.evaluate(box),beforePan);
   assert.deepEqual(await browser.evaluate(value),movedDrawing,'A gesture on empty canvas only pans');
   const center=await blank();
   await swipe([{x:center.x-25,y:center.y,id:1},{x:center.x+25,y:center.y,id:2}],[{x:-75,y:0},{x:75,y:0}]);
   await until('parseInt(document.querySelector(".drawing2d-zoom").textContent)>150');
   assert.equal(await browser.evaluate('visualViewport.scale'),1);
   assert.deepEqual(await browser.evaluate(value),movedDrawing,'Pinch zoom must not move a cabinet');
   await tap(action('fit'));
   assert.equal(await browser.evaluate('document.querySelector(".drawing2d-zoom").textContent'),'100%');
   await tap(action('view',0));
   await reviewShot('01-rzut-mobilny');
   await tap('#drawingNavigation summary');await reviewShot('02-menu-i-konto');await tap('#drawingNavigation summary');
   assert.equal(await browser.evaluate('document.querySelector("meta[name=viewport]").content.includes("user-scalable")'),false);
   await swipe([{x:42,y:26,id:1},{x:105,y:26,id:2}],[{x:-27,y:0},{x:70,y:0}]);
   await until('visualViewport.scale>1.1');
   await browser.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
   await browser.send('Emulation.setTouchEmulationEnabled',{enabled:false});
   phase='drawing obstacles: create, flag collision, edit on mobile and reopen';
   await browser.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
   const obstacleForm='[data-drawing-form="obstacle"]';
   const openObstacles=()=>tap('.drawing2d-menu summary[aria-label="Przeszkody"]');
   async function addObstacle(kind,fields){
    await openObstacles();await tap(action('add-obstacle',kind));
    for(const [name,value] of Object.entries(fields))await fill(obstacleForm+' [name='+name+']',String(value));
    await tap(obstacleForm+' button[type=submit]');await ready();
    const result=await browser.evaluate(value+'.obstacles.find(row=>row.kind==='+JSON.stringify(kind)+')');
    assert.ok(result?.id,'Confirmed obstacle must have an identity');
    return result.id;
   }
   await tap(action('view',0));
   const windowId=await addObstacle('window',{wallId:1,along:800,width:700,height:650,elevation:450});
   const doorId=await addObstacle('door',{wallId:2,along:1600,width:650,height:2000});
   await addObstacle('radiator',{wallId:2,along:140,width:500,height:450,elevation:200,depth:180});
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-obstacle]").length'),3);
   assert.equal(await browser.evaluate(`document.querySelector('[data-obstacle="${windowId}"]').classList.contains('has-warning')`),true,'Window overlap must be visible');
   assert.equal(await browser.evaluate(value+'.obstacles.find(row=>row.kind==="door").elevation'),0);
   for(let i=0;i<2;i++)await tap(action('zoom',-25));
   await tap(action('view',2));
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-obstacle]").length'),2);
   await browser.send('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:true});
   if(await browser.evaluate('!!document.querySelector(".drawing2d-panel.is-open")'))await tap(action('panel-close'));
   await browser.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
   const doorPoint=await waitForGesturePoint(browser.evaluate,'[data-obstacle="'+doorId+'"] rect',{stable:true});
   await touch('touchStart',[{...doorPoint,id:1}]);await touch('touchEnd',[]);
   await until('!!document.querySelector('+JSON.stringify('.drawing2d-panel.is-open '+obstacleForm)+')');
   await fill(obstacleForm+' [name=width]','700');await tap(obstacleForm+' button[type=submit]');await ready();
   assert.equal(await browser.evaluate(value+'.obstacles.find(row=>row.kind==="door").width'),700);
   phase='mobile wall preview and keyboard-resized forms';
   const keyboardHeight=355;
   async function touchButton(selector){
    const point=await waitForGesturePoint(browser.evaluate,selector,{stable:true});
    await touch('touchStart',[{...point,id:1}]);await touch('touchEnd',[]);
   }
   const visibleWithKeyboard=selector=>until(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.y>=0&&r.bottom<=${keyboardHeight}&&el.contains(hit);})()`);
   async function keyboard(field,submit){
    await browser.evaluate(`document.querySelector(${JSON.stringify(field)}).focus();Object.defineProperty(visualViewport,'height',{configurable:true,value:${keyboardHeight}});visualViewport.dispatchEvent(new Event('resize'));true`);
    await until('document.body.classList.contains("drawing2d-keyboard")');
    await visibleWithKeyboard(field);
    if(submit) await visibleWithKeyboard(submit);
   }
   async function restoreKeyboard(){
    await browser.evaluate('delete visualViewport.height;document.activeElement.blur();visualViewport.dispatchEvent(new Event("resize"));true');
    await until('!document.body.classList.contains("drawing2d-keyboard")');
   }
   const wallsMenu='.drawing2d-menu summary[aria-label="Ściany"]';
   for(const [side,length,id] of [['left',1900,3],['right',1600,4]]){
    await tap(wallsMenu);await tap(action('wall-form',side));
    assert.equal(await browser.evaluate('document.querySelector(".drawing2d-views [aria-pressed=true]").dataset.value'),'0');
    assert.match(await browser.evaluate('document.querySelector(".drawing2d-form-note").textContent'),side==='left'?/początku ściany A/:/końca ściany B/);
    await fill(wallForm+' [name=length]',String(length));
    assert.match(await browser.evaluate('document.querySelector(".drawing2d-wall-preview").textContent'),new RegExp(length+' mm'));
    assert.equal(await browser.evaluate('!!document.querySelector(".drawing2d-preview-arrow")'),true);
    if(side==='left'){
     await reviewShot('04-podglad-sciany');
     await keyboard(wallForm+' [name=length]',wallForm+' button[type=submit]');
     await reviewShot('05-sciana-z-klawiatura-emulacja',{x:0,y:0,width:393,height:keyboardHeight,scale:1});
    }
    await touchButton(wallForm+' button[type=submit]');await ready();await restoreKeyboard();
    assert.equal(await browser.evaluate('document.querySelector(".drawing2d-views [aria-pressed=true]").dataset.value'),'0');
    assert.equal(await browser.evaluate(value+`.walls.find(w=>w.id===${id})?.length`),length,'The wall action must commit the preview, including with the keyboard open');
   }
   await tap(action('view',1));
   assert.equal(await browser.evaluate('!!document.querySelector(".drawing2d-elevation-wall")'),true);
   await tap(action('view',0));
   await tap(action('panel','cabinet-list'));await tap(action('cabinet',cabinetIds[0]));
   await keyboard(position+' [name=along]',position+' button[type=submit]');
   await fill(position+' [name=along]','920');
   await reviewShot('06-polozenie-z-klawiatura-emulacja',{x:0,y:0,width:393,height:keyboardHeight,scale:1});
   await touchButton(position+' button[type=submit]');await ready();await restoreKeyboard();
   assert.equal(await browser.evaluate(value+'.placements[0].along'),920);
   phase='cabinet dimensions in drawing configurator';
   await tap('.drawing2d-menu summary[aria-label="Więcej"]');await tap('.drawing2d-more '+action('edit'));
   await until('document.getElementById("cabinetModal").style.display==="flex"');
   assert.deepEqual(await browser.evaluate('["cmWidth","cmHeight","cmDepth"].map(id=>document.getElementById(id).value)'),['610','820','500']);
   assert.match(await browser.evaluate('document.querySelector("[for=cmWidth]").textContent'),/mm/);
   await reviewShot('07-konfigurator-mm');
   await keyboard('#cmWidth');await fill('#cmWidth','612');await visibleWithKeyboard('#cabinetModalSave');
   await reviewShot('08-konfigurator-z-klawiatura-emulacja',{x:0,y:0,width:393,height:keyboardHeight,scale:1});
   await touchButton('#cabinetModalSave');await restoreKeyboard();
   await until('document.getElementById("cabinetModal").style.display==="none"&&!window.FC.applicationStartup.inspect().transactionPending');
   assert.deepEqual(await browser.evaluate('projectData[uiState.roomType].cabinets.map(c=>[c.width,c.height,c.depth])'),[[61.2,82,50],[70,82,50],[80,82,50]]);
   await tap('#floatingAdd');
   await until('document.getElementById("cabinetModal").style.display==="flex"');
   assert.equal(await browser.evaluate('!!document.querySelector("#cabinetTypeChoices .choice-tile")'),true);
   await tap('#cabinetModalCancel');
   assert.equal(await browser.evaluate('document.getElementById("drawingSessionStatus").textContent'),'Niezapisane zmiany');
   phase='drawing surfaces in an L kitchen';
   await browser.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
   await until('!document.body.classList.contains("drawing2d-mobile")');
   assert.deepEqual(await headerState(),{compact:true,mobile:false,menu:true,open:false,title:true,tabs:false,account:false});
   async function selectCabinet(id){
    await tap(action('panel','cabinet-list'));await tap(action('cabinet',id));await ready();
   }
   async function cabinetPosition(along){
    for(const [name,number] of Object.entries({along,inset:0,elevation:100}))await fill(position+' [name='+name+']',String(number));
    await tap(position+' button[type=submit]');await ready();
   }
   await tap(action('view',1));await selectCabinet(cabinetIds[0]);await cabinetPosition(1788);
   await tap(action('view',0));await selectCabinet(cabinetIds[2]);await cabinetPosition(2400);
   await tap(action('view',2));await selectCabinet(cabinetIds[1]);await cabinetPosition(0);
   await tap('.drawing2d-menu summary[aria-label="Obrót"]');await tap(action('rotate',-1));await ready();
   await tap(action('view',0));
   const surfaceForm='[data-drawing-form="surface"]';
   async function openSurface(kind){
    if(await browser.evaluate('document.body.classList.contains("drawing2d-mobile")')){
     await tap('.drawing2d-menu summary[aria-label="Więcej"]');
    }
    await tap(action('surface-list'));await tap(action('add-surface',kind));
   }
   for(const [kind,supports] of [['countertop',cabinetIds],['led',[cabinetIds[0],cabinetIds[2]]],['wall',[]],['led',[]]]){
    await openSurface(kind);
    for(const id of supports)await tap(surfaceForm+' [name="support"][value="'+id+'"]');
    if(kind==='countertop'){
     assert.match(await browser.evaluate(`document.querySelector('${surfaceForm} [name=surfaceMaterial] option:checked').textContent`),/Z USTAWIEŃ PROGRAMU.*Dąb Artisan/);
     await fill(surfaceForm+' [name=depth0]','520');
     await fill(surfaceForm+' [name=cut0end]','50');
    }
    if(kind==='wall'){
     await fill(surfaceForm+' [name=wallId]','3');
     await fill(surfaceForm+' [name=length0]','1250');
    }
    if(kind==='led' && !supports.length){
     await fill(surfaceForm+' [name=source]','wall');
     await fill(surfaceForm+' [name=plane]','vertical');
     await fill(surfaceForm+' [name=wallId]','4');
    }
    assert.equal(await browser.evaluate('!!document.querySelector(".drawing2d-surface.is-preview")'),true);
    await tap(surfaceForm+' button.drawing2d-primary');await ready();
   }
   const withSurfaces=await browser.evaluate(value);
   const [counter,led,wallPanel,wallLed]=withSurfaces.surfaces;
   assert.deepEqual(counter.sections.map(({wallId,along,length,depth})=>[wallId,along,length,depth]),[[1,1788,1412,520],[2,520,180,600]]);
   assert.deepEqual(counter.sections[0].cutAllowance,{end:50});
   // The plan uses installed dimensions. The allowance belongs to properties and production.
   const counterTitle=await browser.evaluate(`[...document.querySelectorAll('[data-surface="${counter.id}"] title')].map(e=>e.textContent).join(' ')`);
   assert.match(counterTitle,/1412 × 520 mm/);assert.doesNotMatch(counterTitle,/Koniec odcinka|1462/);
   assert.equal(await browser.evaluate(`window.FC.drawingCutParts.parts(projectData,[uiState.roomType]).find(p=>p.drawingSource.surfaceId==='${counter.id}'&&p.cutAllowance).w`),1462);
   phase='countertop fit, geometry and cabinet filtering';
   const formValue=name=>browser.evaluate(`document.querySelector('[data-drawing-form=surface] [name=${name}]').value`);
   await tap(action('surface-list'));await tap(action('edit-surface',counter.id));
   assert.equal(await formValue('cut0end'),'50');
   await fill(surfaceForm+' [name=right0]','300');assert.equal(await formValue('along0'),'1488');
   await fill(surfaceForm+' [name=right0]','9999');assert.equal(await formValue('right0'),'300');
   await fill(surfaceForm+' [name=depth0]','386 mm + 0,8 cm + 3 cm');assert.equal(await formValue('depth0'),'424');
   await tap(surfaceForm+' [data-counter-resize]');assert.ok(await browser.evaluate('document.querySelectorAll("[data-counter-handle]").length>=3'));
   {
    await tap('.drawing2d-menu summary[aria-label="Przyciąganie"]');await tap(action('snap','off'));
    await browser.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    const selector='[data-counter-handle="right"]',origin=await waitForGesturePoint(browser.evaluate,selector,{stable:true});
    const scale=await browser.evaluate('document.querySelector(".drawing2d-canvas").getScreenCTM().a');
    const beforeLength=Number(await formValue('length0')),anchor=await formValue('along0');
    await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...origin});
    const end={x:origin.x+Math.round(scale*50),y:origin.y};
    await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,...end});
    assert.match(await browser.evaluate('document.querySelector(".drawing2d-counter-guide")?.textContent||""'),/mm/);
    await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...end});
    assert.equal(await formValue('along0'),anchor);
    assert.ok(Math.abs(Number(await formValue('length0'))-beforeLength-50)<7,'Dragging the right handle preserves the left edge');
   }
   await tap(action('counter-pcv',0));
   await until('document.querySelector(".drawing2d-counter-pcv")?.open');
   await tap('.drawing2d-counter-pcv fieldset label:first-of-type input');
   assert.match(await browser.evaluate('document.querySelector(".drawing2d-counter-pcv output").textContent'),/mb/);
   await tap('.drawing2d-counter-pcv button[value=save]');
   await until('!document.querySelector(".drawing2d-counter-pcv")&&JSON.parse(document.querySelector("[data-drawing-form=surface] [name=pcv0]").value).rear===true');
   assert.match(await formValue('pcv0'),/"rear":true/);
   await tap(action('cancel-form'));
   await tap(action('view',1));await tap(action('panel','cabinet-list'));
   assert.deepEqual(await browser.evaluate('[...document.querySelectorAll("[data-drawing-action=cabinet]")].map(e=>e.dataset.value)'),[cabinetIds[0],cabinetIds[2]]);
   await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(action('layer','numbers'));
   assert.deepEqual(await browser.evaluate('[...document.querySelectorAll("[data-drawing-layer=numbers]")].map(e=>e.textContent)'),['#1','#3']);
   await tap(action('layer','lower'));
   assert.equal(await browser.evaluate('document.querySelectorAll("[data-drawing-action=cabinet]").length'),0);
   await tap(action('layer','lower'));
   await tap('.drawing2d-menu summary[aria-label="Widok"]');
   await tap(action('view',0));
   const dimensionFilter=action('layer','dimensions');
   await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(dimensionFilter);
   const dimensionsHidden=`(()=>{const nodes=[...document.querySelectorAll('[data-drawing-layer="dimensions"]')];return nodes.length>0&&nodes.every(node=>node.style.display==='none');})()`;
   assert.equal(await browser.evaluate(dimensionsHidden),true);
   assert.equal(await browser.evaluate('document.querySelector(".drawing2d-surface").style.display'), '');
   await tap('.drawing2d-menu summary[aria-label="Widok"]');
   await tap(action('view',1));assert.equal(await browser.evaluate(dimensionsHidden),true);
   await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(dimensionFilter);
   assert.equal(await browser.evaluate(dimensionsHidden),false);
   await tap('.drawing2d-menu summary[aria-label="Widok"]');
   await tap(action('view',0));
   assert.deepEqual(led.sections[0].cabinetIds,[cabinetIds[0],cabinetIds[2]]);
   assert.deepEqual(led.sections[0].cutAllowance,{near:18});
   assert.equal(wallLed.sections[0].cutAllowance,undefined);
   assert.equal(await browser.evaluate(`(()=>{
    const F=window.FC,room=projectData[uiState.roomType],controls=F.drawingSurfaceControls;
    const saved=controls.edit(room.drawing2d.surfaces.find(s=>s.id==='${led.id}'));
    const data=new FormData();data.set('plane','vertical');data.set('source','wall');
    return [saved,{...saved,id:undefined,allowanceEdited:true}].every(d=>{
      try{controls.setSupports(d,room,data);return false;}
      catch(error){return error.message.includes('Wyzeruj naddatek')&&d.sections[0].cutAllowance.near===18;}
    });
   })()`),true);
   assert.equal(wallPanel.sections[0].wallId,3);
   assert.equal(wallPanel.sections[0].length,1250);
   assert.equal(wallLed.plane,'vertical');assert.equal(wallLed.sections[0].wallId,4);
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-surface-seam").length'),1);
   await reviewShot('09-blaty-i-panele-rzut');
   await tap(action('view',3));
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-surface]").length'),1);
   await tap(action('view',0));
   await browser.send('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:true});
   await until('document.body.classList.contains("drawing2d-mobile")');
   await tap(action('fit'));
   const firstCab='[data-cabinet="'+cabinetIds[0]+'"] rect';
   await tap(firstCab);
   const drag=await waitForGesturePoint(browser.evaluate,firstCab,{stable:true});
   await swipe([{...drag,id:1}],[{x:-45,y:0}]);
   await until('document.querySelector(".confirm-title")?.textContent==="Dostosować blaty i panele?"');
   assert.deepEqual(await browser.evaluate(value),withSurfaces,'No drawing change is committed before choosing');
   await reviewShot('10-dopasowanie-blatu-i-panelu');
   await tap('.confirm-box .is-neutral');await ready();
   assert.deepEqual(await browser.evaluate(value+'.surfaces'),withSurfaces.surfaces,'No retains dimensions and links');
   assert.notEqual(await browser.evaluate(value+'.placements[0].along'),withSurfaces.placements[0].along);
   await tap(action('undo'));await ready();assert.deepEqual(await browser.evaluate(value),withSurfaces);
   await selectCabinet(cabinetIds[0]);
   const beforeFitWrite=await browser.evaluate('localProof()');
   await abortNextProjectWrite();
   await fill(position+' [name=along]','1600');await tap(position+' button[type=submit]');
   await until('document.querySelector(".confirm-title")?.textContent==="Dostosować blaty i panele?"');
   await tap('.confirm-box .is-success');await expectAbortedAction(beforeFitWrite);
   assert.deepEqual(await browser.evaluate(value),withSurfaces,'A refused write retains both the cabinet and its surfaces');
   await fill(position+' [name=along]','1600');await tap(position+' button[type=submit]');
   await until('document.querySelector(".confirm-title")?.textContent==="Dostosować blaty i panele?"');
   await tap('.confirm-box .is-success');await ready();
   assert.equal(await browser.evaluate(value+'.surfaces[0].sections[0].length'),1600);
   assert.deepEqual(await browser.evaluate(value+'.surfaces[1].sections.map(row=>[row.along,row.length,row.cabinetIds])'),
     [[1600,612,[cabinetIds[0]]],[2400,800,[cabinetIds[2]]]],'Odcinki LED są rozdzielone po powstaniu przerwy między szafkami');
   assert.deepEqual(await browser.evaluate(value+'.surfaces[1].sections.map(r=>r.cutAllowance)'),[{near:18},{near:18}]);
   await tap(action('undo'));await ready();assert.deepEqual(await browser.evaluate(value),withSurfaces);
   await tap(action('view',2));await selectCabinet(cabinetIds[1]);
   await tap('.drawing2d-menu summary[aria-label="Więcej"]');await tap('.drawing2d-more '+action('edit'));
   await until('document.getElementById("cabinetModal").style.display==="flex"');
   await fill('#cmWidth','750');await tap('#cabinetModalSave');
   await until('document.querySelector(".confirm-title")?.textContent==="Dostosować blaty i panele?"');
   await tap('.confirm-box .is-success');
   await until('document.getElementById("cabinetModal").style.display==="none"&&!window.FC.applicationStartup.inspect().transactionPending');
   assert.equal(await browser.evaluate(value+'.surfaces[0].sections[1].length'),230);
   assert.equal(await browser.evaluate('projectData[uiState.roomType].cabinets[1].width'),75);
   phase='HEXA corrections through the real drawing form';
   await browser.send('Emulation.setTouchEmulationEnabled',{enabled:false});
   await browser.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
   await tap(action('view',1));await selectCabinet(cabinetIds[0]);
   await require('./helpers/local-drawing-handles-cases')({browser,tap,fill,until,ready,reviewShot});
   await browser.send('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:true});
   await until('document.body.classList.contains("drawing2d-mobile")');
   const finalDrawing=await browser.evaluate(value);
   if(await browser.evaluate('!!document.querySelector(".drawing2d-panel.is-open")'))await tap(action('panel-close'));
   await browser.send('Emulation.setTouchEmulationEnabled',{enabled:false});
   await tap('#sessionSave');await until('!window.FC.session.active&&!window.FC.applicationStartup.inspect().transactionPending');
   assert.equal(await browser.evaluate('document.getElementById("drawingSessionStatus").textContent'),'Zapisano');
   await reopenOffline(61.2);
   assert.deepEqual(await browser.evaluate('window.FC.projectStore.readAll()[0].projectData[window.FC.investors.readAll()[0].rooms[0].id].drawing2d'),finalDrawing);
   assert.ok(finalDrawing.handleLayouts[cabinetIds[0]].overrides['door-1'].center>0,'Correction must survive the offline restart');
   await tap('[data-action="open-room"][data-room^="room_"]');
   await until('window.FC.session.active&&window.FC.session.durable&&!window.FC.applicationStartup.inspect().transactionPending');
   await tap('.tab-btn[data-tab="rysunek"]');await until('!!document.querySelector(".drawing2d-canvas")');
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-cabinet]").length'),3);
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-obstacle]").length'),3);
   assert.equal(await browser.evaluate('document.querySelectorAll(".drawing2d-canvas [data-surface]").length'),5);
   phase='read-only 3D navigation';
   const before3d=await browser.evaluate('localProof()');
   await tap(action('view','3d'));
   assert.equal(await browser.evaluate('document.querySelector(".drawing2d-views [aria-pressed=true]").dataset.value'),'3d');
   assert.equal(await browser.evaluate('document.querySelector(".drawing2d-work").getClientRects().length'),0);
   if(await browser.evaluate('!!document.querySelector(".drawing-3d-canvas")')){
    await browser.evaluate(`(()=>{
      const gl=document.querySelector('.drawing-3d-canvas').getContext('webgl'), write=gl.uniform3fv, draw=gl.drawArrays;
      window.cameraWitness={vectors:[],triangles:0};
      gl.uniform3fv=function(location,vector){cameraWitness.vectors.push([...vector]);return write.call(this,location,vector);};
      gl.drawArrays=function(mode,start,count){cameraWitness.triangles+=count/3;return draw.call(this,mode,start,count);};
      return true;
    })()`);
    const camera=()=>browser.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(cameraWitness.vectors.splice(0).slice(-5,-1)))))');
    await tap('[aria-label="Dopasuj widok 3D"]');
    const initial=await camera();
    assert.equal(initial.length,4);
    assert.ok(await browser.evaluate('cameraWitness.triangles>12'),'WebGL drew actual triangles for the room');
    await tap('[aria-label="Powiększ 3D"]');
    const enlarged=await camera();
    assert.notDeepEqual(enlarged[0],initial[0],'Zoom moves the camera');
    await browser.evaluate('document.querySelector(".drawing-3d-canvas").focus();true');
    await browser.send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
    await browser.send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
    const rotated=await camera();
    assert.notDeepEqual(rotated[1],enlarged[1],'Rotation changes the right vector');
    await browser.send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40,modifiers:8});
    await browser.send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40,modifiers:8});
    const panned=await camera();
    assert.notDeepEqual(panned[0],rotated[0],'Pan moves the camera');
    assert.deepEqual(panned[1],rotated[1],'Pan keeps the angle');
    await tap('[aria-label="Dopasuj widok 3D"]');
    assert.deepEqual(await camera(),initial,'Fit restores the original camera');
    await reviewShot('10-podglad-3d');
    console.log('PASS 3D renders the project and responds to zoom, orbit, pan and fit');
   }else{
    assert.match(await browser.evaluate('document.querySelector(".drawing-3d-message").textContent'),/WebGL/);
   }
   await tap(action('view',0));
   assert.equal(await browser.evaluate('!!document.querySelector(".drawing-3d")'),false);
   assert.deepEqual(await browser.evaluate('localProof()'),before3d,'Navigation must not change the durable state');
   assert.deepEqual(await browser.evaluate(value),finalDrawing);
   assert.deepEqual(external,[]);console.log('PASS Rysunek 2D: mobilne gesty i formularze, przeszkody, blat w L, panele, Tak/Nie, odmowa zapisu, Cofnij i restart offline.');return;
  }
  if(process.argv.includes('--cabinet-variants-only')||process.argv.includes('--cabinet-base-probe')){
   phase='native cabinet variants';await require('./helpers/local-cabinet-native-cases')({getBrowser:()=>browser,tap,fill,until,reopen:()=>reopenOffline(61,false,null),baseProbe:process.argv.includes('--cabinet-base-probe')});
   await assertForeign();assert.deepEqual(external,[]);return;
  }
  if(process.argv.includes('--quote-final-only')){
   phase='quote final material modes';await require('./helpers/quote-final-material-browser')({browser,tap,fill,until});await assertForeign();assert.deepEqual(external,[]);return;
  }
  phase='basic WYCENA';const quote=await browser.evaluate(`(async()=>{const room=window.FC.investors.readAll()[0].rooms[0].id;const labor=window.FC.wycenaCore.collectCabinetLabor([room]);const quote=await window.FC.wycenaCore.collectQuoteData({selection:{selectedRooms:[room]}});return {labor:!!labor[0]?.details?.some(r=>r.total>0),totals:quote.totals};})()`);assert.equal(quote.labor,true);assert.ok(Object.values(quote.totals).some(n=>typeof n==='number'&&Number.isFinite(n)&&n>0));
  phase='quote deletion';await require('./helpers/quote-delete-browser')({browser,tap,until,abortNextProjectWrite,reopenOffline:async()=>{await reopenOffline();return browser;}});
  if(process.argv.includes('--quote-delete-only')){await assertForeign();assert.deepEqual(external,[]);return;}
  phase='material catalog';browser=await require('./helpers/material-catalog-browser')({browser,tap,until,fill,abortNextProjectWrite,reopenOffline:async()=>{await reopenOffline();return browser;}});
  if(process.argv.includes('--material-catalog-only')){await assertForeign();assert.deepEqual(external,[]);return;}
  const saved=await browser.evaluate('localProof()');assert.deepEqual(saved.tables.outbox,[]);assert.deepEqual(saved.tables.replicas,[]);assert.equal(await browser.evaluate('window.FC.applicationStartup.inspect().cloudConfirmed'),false);
  async function reopenOffline(expectedWidth=61,staleJournal=false,expectedIds=cabinetIds){assert.equal(await browser.evaluate('JSON.parse(localStorage.getItem("meble_local_reset_v1")).state'),'used','Ready runtime must consume the reset before closing');await browser.gracefulClose();browser=null;networkAvailable=true;
  browser=await openBrowserDevice({base:server.base+'/fixture-host.html'},path.join(dir,'profile'));const targets=await browser.send('Target.getTargets');for(const t of targets.targetInfos)if(t.type==='page'&&t.targetId!==browser.targetId){assert.ok(t.url==='about:blank'||t.url.startsWith(server.base));await browser.send('Target.closeTarget',{targetId:t.targetId});}assert.equal(await browser.evaluate('JSON.parse(localStorage.getItem("meble_local_reset_v1")).state'),'used','A new renderer must see the completed journal before app startup');navigation=documentNavigation(browser.send);browser.onEvent(onEvent);await browser.send('Network.enable');await browser.send('Debugger.enable');await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:preload});
  if(staleJournal)await browser.evaluate('(()=>{const key="meble_local_reset_v1",value=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...value,state:"pending"}));})()');networkAvailable=false;await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await browser.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await navigation.navigate(server.base+'/index.html');await until('document.body?.dataset.businessState==="ready"');assert.equal(await browser.evaluate('__LOCAL_BOOT_ONLINE__'),false);await assertForeign();
  if(expectedIds===null)return;
  assert.equal(await browser.evaluate('window.FC.projectStore.readAll()[0].projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets[0].width'),expectedWidth);assert.deepEqual(await browser.evaluate('window.FC.projectStore.readAll()[0].projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets.map(c=>c.id)'),expectedIds);
  }
  phase='close and offline reopen';await reopenOffline(61,true);assert.equal(await browser.evaluate('JSON.parse(localStorage.getItem("meble_local_reset_v1")).state'),'used');console.log('PASS stale pending journal reconciles only verified receipt/binding/source/image; existing saved local data are preserved');
  assert.equal(await browser.evaluate('window.FC.investors.readAll().length'),1);assert.equal(await browser.evaluate('window.FC.projectStore.readAll().length'),1);
  phase='durable local draft';await tap('[data-action="open-room"][data-room^="room_"]');await until('window.FC.session.active&&window.FC.session.durable');
  await editFirstCabinet(62);await browser.evaluate('window.FC.projectAutosave.scheduleProjectAutosave();true');
  await until(`(async()=>{const p=await localProof(),a=p.tables.control.find(r=>r.key==='application');return JSON.parse(a.rows.fc_projects_v1)[0].projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets[0].width===62&&!window.FC.applicationStartup.inspect().transactionPending;})()`);
  assert.equal(await browser.evaluate('window.FC.session.active'),true);await reopenOffline(62);
  assert.equal(await browser.evaluate('window.FC.session.active&&window.FC.session.durable'),true);assert.equal(await browser.evaluate('projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets[0].width'),62);
  phase='local rollback';await tap('#sessionCancel');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-danger');await until('projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets[0].width===61');
  const finalProof=await browser.evaluate('localProof()');assert.deepEqual(finalProof.tables.outbox,[]);const finalRows=finalProof.tables.control.find(r=>r.key==='application').rows;for(const keys of Object.values(factory.context.FC.globalDataContract.sources))for(const alias of keys.slice(1))assert.equal(finalRows[alias]??null,saved.tables.control.find(row=>row.key==='application').rows[alias]??null,'Cancel must preserve exact existing or missing historical aliases');
  console.log('PASS unsaved local edit is journaled by existing autosave/IDB, survives a second offline Chromium restart, and Cancel restores the saved baseline without cloud ACK');
  async function abortNextProjectWrite(){
    await browser.evaluate(`(()=>{const original=IDBDatabase.prototype.transaction;window.actionAbortObserved=false;IDBDatabase.prototype.transaction=function(stores,mode,...rest){const tx=original.call(this,stores,mode,...rest);if(this.name===${JSON.stringify(server.name)}&&mode==='readwrite'){IDBDatabase.prototype.transaction=original;window.actionAbortObserved=true;queueMicrotask(()=>tx.abort());}return tx;};return true;})()`);
  }
  async function expectAbortedAction(before){
    await until('window.actionAbortObserved&&!!document.querySelector(".info-box")&&!window.FC.applicationStartup.inspect().transactionPending');
    assert.deepEqual(await browser.evaluate('localProof()'),before);
    await tap('.info-box button');
  }
  phase='cabinet delete';const retained=cabinetIds.slice(0,2),deleteButton='#cab-'+cabinetIds[2]+' [data-act="del"]';
  if(!await browser.evaluate('uiState.roomType'))await tap('[data-action="open-room"][data-room^="room_"]');
  await until('uiState.activeTab==="wywiad"&&!window.FC.applicationStartup.inspect().transactionPending');
  const beforeDelete=await browser.evaluate('localProof()');
  const cabinetBeforeDelete=await browser.evaluate('JSON.stringify(projectData[uiState.roomType])');
  await tap(deleteButton);await until('!!document.querySelector(".confirm-box")');
  await abortNextProjectWrite();await tap('.confirm-box .is-danger');await expectAbortedAction(beforeDelete);
  assert.equal(await browser.evaluate('JSON.stringify(projectData[uiState.roomType])'),cabinetBeforeDelete);
  await tap(deleteButton);await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-danger');
  await until(`!document.getElementById(${JSON.stringify('cab-'+cabinetIds[2])})&&!window.FC.applicationStartup.inspect().transactionPending`);
  assert.deepEqual(await browser.evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)'),retained);
  assert.equal(await browser.evaluate(`projectData[uiState.roomType].fronts.some(f=>f.cabId===${JSON.stringify(cabinetIds[2])})`),false);
  const deleteState=await browser.evaluate('({active:window.FC.session.active,dirty:window.FC.session.isDirty(),button:getComputedStyle(document.querySelector("#sessionSave")).display,toolbar:getComputedStyle(document.querySelector("#sessionButtons")).display,tab:uiState.activeTab,entry:uiState.entry})');
  assert.equal(deleteState.dirty,true,JSON.stringify(deleteState));
  assert.notEqual(deleteState.button,"none",JSON.stringify(deleteState));
  assert.notEqual(deleteState.toolbar,"none",JSON.stringify(deleteState));
  await tap('#sessionSave');await until('!window.FC.session.active&&!window.FC.applicationStartup.inspect().transactionPending');
  await until('!!document.querySelector(".info-box")');await tap('.info-box button');
  console.log('PASS cabinet delete waits for IDB commit and preserves the cabinet and room on abort');
  phase='second quoteable room';await tap('[data-action="tab"][data-tab="inwestor"]');await until('!window.FC.applicationStartup.inspect().transactionPending');
  await tap('[data-investor-action="add-room"]');await until('!!document.querySelector(".panel-box input[placeholder]")');
  await fill('.panel-box input[placeholder]','Synthetic J');await tap('.panel-box .btn-success');
  await until('window.FC.investors.readAll()[0].rooms.length===2&&!window.FC.applicationStartup.inspect().transactionPending');
  const roomIds=await browser.evaluate('window.FC.investors.readAll()[0].rooms.map(room=>room.id)');
  await tap(`[data-action="open-room"][data-room="${roomIds[1]}"]`);await until('window.FC.session.durable&&!window.FC.applicationStartup.inspect().transactionPending');
  await tap('#floatingAdd');await until('document.getElementById("cabinetModal").style.display==="flex"');
  await tap('#cabinetTypeChoices .choice-tile:first-child');await fill('#cmWidth','91');await fill('#cmHeight','82');await fill('#cmDepth','50');
  await tap('#cabinetModalSave');await until('document.getElementById("cabinetModal").style.display==="none"&&!window.FC.applicationStartup.inspect().transactionPending');
  await tap('#sessionSave');await until('!window.FC.session.active&&!window.FC.applicationStartup.inspect().transactionPending');
  await until('!!document.querySelector(".info-box")');await tap('.info-box button');
  phase='quote room picker';await tap('[data-action="tab"][data-tab="wycena"]');
  await until('!!document.querySelector(".quote-selection-launch--rooms")&&!window.FC.applicationStartup.inspect().transactionPending');
  const roomPicker='.panel-box .rozrys-scope-chip--room-option';
  await tap('.quote-selection-launch--rooms');
  await until(`document.querySelectorAll('${roomPicker} input:checked').length===2`);
  await tap(roomPicker+':nth-child(2) .rozrys-room-chip__label');
  const beforeSelection=await browser.evaluate('localProof()');
  await abortNextProjectWrite();await tap('.panel-box .rozrys-picker-footer .btn-success');await expectAbortedAction(beforeSelection);
  assert.deepEqual(await browser.evaluate(`[...document.querySelectorAll('${roomPicker} input')].map(input=>input.checked)`),[true,false]);
  await tap('.panel-box .rozrys-picker-footer .btn-success');
  await until('!document.querySelector(".panel-box-backdrop")&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.deepEqual(await browser.evaluate('window.FC.quoteOfferStore.getCurrentDraft().selection.selectedRooms'),[roomIds[0]]);
  assert.doesNotMatch(await browser.evaluate('document.querySelector(".quote-selection-launch--rooms").textContent'),/Synthetic J/);
  await tap('[data-action="wycena-generate"]');
  await until('window.FC.quoteSnapshotStore.listForProject(window.FC.projectStore.getCurrentProjectId()).length===1&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.deepEqual(await browser.evaluate('window.FC.quoteSnapshotStore.listForProject(window.FC.projectStore.getCurrentProjectId())[0].scope.selectedRooms'),[roomIds[0]]);
  phase='offline reopen with delete and room selection';await reopenOffline(61,false,retained);
  assert.deepEqual(await browser.evaluate('window.FC.quoteOfferStore.getCurrentDraft().selection.selectedRooms'),[roomIds[0]]);
  assert.equal(await browser.evaluate(`window.FC.projectStore.getCurrentRecord().projectData[${JSON.stringify(roomIds[1])}].cabinets.length`),1);
  console.log('PASS a rejected room selection retains the picker and checkboxes; retry prices only Kitchen and survives offline reopen');
  phase='route through real investor panel';
  await browser.evaluate(`(()=>{const api=window.FC.openRouteServiceTransport;api.validateRouteInput=()=>({ok:true});api.calculateRoute=async()=>({distanceKm:0.3,durationMin:0,routeDistanceMeters:300,routeDurationSeconds:20,status:'success',source:'openrouteservice',destinationGeocode:{label:'Synthetic route'}});return true;})()`);
  const beforeRoute=await browser.evaluate('localProof()');
  await tap('[data-investor-transport-action="calculate-ors"]');await until('!!document.querySelector(".info-box")&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.match(await browser.evaluate('document.querySelector(".info-box").textContent'),/Trasa przeliczona/);
  await tap('.info-box button');
  const afterRoute=await browser.evaluate('localProof()'),routeRows=afterRoute.tables.control.find(r=>r.key==='application').rows;
  assert.equal(JSON.parse(routeRows.fc_investors_v1)[0].transport.routeDurationSeconds,'20');assert.deepEqual(afterRoute.raw,beforeRoute.raw);
  assert.equal(routeRows.fc_quote_snapshots_v1,beforeRoute.tables.control.find(r=>r.key==='application').rows.fc_quote_snapshots_v1);
  const routedQuote=await browser.evaluate(`window.FC.wycenaCore.collectQuoteData({selection:{selectedRooms:[${JSON.stringify(roomIds[0])}]}}).then(q=>({schedule:q.schedule,lines:q.quoteRateLines}))`);
  assert.equal(routedQuote.schedule.status,'READY');assert.equal(routedQuote.schedule.assembly.travelMinutes,10);
  assert.equal(routedQuote.lines.find(l=>l.sourceRole==='transport-distance').qty,4);
  assert.ok(Math.abs(routedQuote.lines.find(l=>l.sourceRole==='transport-distance').unitPrice-1.4)<1e-10);
  console.log('PASS full production runtime/panel persists synthetic ORS result, fills table and prices the next WYCENA with identical reserved commute time; saved offer and physical originals unchanged');
  phase='catalog rule authority through actual UI';
  await require('./helpers/catalog-pricing-browser')({browser,tap,until,fill,roomId:roomIds[0]});
  const beforeSecondInvestor=(await browser.evaluate('localProof()')).tables.control.find(row=>row.key==='application').rows;
  phase='second investor through actual form';
  const retainedInvestor=await browser.evaluate('window.FC.investors.getCurrentId()');
  await browser.evaluate('window.FC.actions.dispatch("open-investors-list",{})');await until('uiState.entry==="investorsList"&&!window.FC.applicationStartup.inspect().transactionPending');
  await tap('[data-action="create-investor"]');await until('!!document.getElementById("invName")&&!window.FC.applicationStartup.inspect().transactionPending');
  for(const [id,value]of Object.entries({invName:'Synthetic deleted owner',invPhone:'987654321',invCity:'Second Test City',invEmail:'second@example.invalid',invAddress:'Second synthetic address',invNotes:'Synthetic second owner'}))await fill('#'+id,value);
  await browser.evaluate(`(()=>{const el=document.getElementById('invSource');el.value=[...el.options].find(o=>o.value)?.value;el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await tap('#investorActionBar [data-investor-action="save"]');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-success');
  await until('window.FC.investors.readAll().length===2&&window.FC.projectStore.readAll().length===2&&!window.FC.applicationStartup.inspect().transactionPending');
  const removedInvestor=await browser.evaluate('window.FC.investors.getCurrentId()');assert.notEqual(removedInvestor,retainedInvestor);
  phase='delete through actual list and confirmation';await browser.evaluate('window.FC.actions.dispatch("open-investors-list",{})');
  await until('uiState.entry==="investorsList"&&!window.FC.applicationStartup.inspect().transactionPending');
  await tap('[data-action="remove-investor-from-list"]');await until('!!document.querySelector("[data-investor-delete-id]")');
  await tap(`[data-investor-delete-id="${removedInvestor}"]`);await tap('[data-action="remove-investor-from-list"]');await until('!!document.querySelector(".confirm-box")');
  const beforeCancel=await browser.evaluate('localProof()');await tap('.confirm-box .is-neutral');await until('!document.querySelector(".confirm-box")');assert.deepEqual(await browser.evaluate('localProof()'),beforeCancel);
  await tap('[data-action="remove-investor-from-list"]');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-danger');
  await until('window.FC.investors.readAll().length===1&&!window.FC.applicationStartup.inspect().transactionPending');
  await until('!!document.querySelector(".info-box")');await tap('.info-box button');
  const afterFirst=await browser.evaluate('localProof()'),afterFirstRows=afterFirst.tables.control.find(r=>r.key==='application').rows;
  for(const key of ['fc_investors_v1','fc_projects_v1','fc_quote_snapshots_v1','fc_quote_offer_drafts_v1'])assert.equal(afterFirstRows[key]??null,beforeSecondInvestor[key]??null,'Remaining original data must stay exact: '+key);
  assert.equal(afterFirstRows.fc_current_project_id_v1,null);assert.equal(afterFirstRows.fc_current_investor_v1,null);
  assert.equal(await browser.evaluate('window.FC.investors.canRemoveFromList()'),true);
  await browser.evaluate(`window.FC.investorDeletion.prepare([${JSON.stringify(retainedInvestor)}]).then(()=>true)`);assert.deepEqual(await browser.evaluate('localProof()'),afterFirst,'Preparing another delete must remain read-only');
  await tap(`[data-action="open-investor"][data-inv-id="${retainedInvestor}"]`);
  await until(`window.FC.investors.getCurrentId()===${JSON.stringify(retainedInvestor)}&&uiState.entry==='rooms'&&!window.FC.applicationStartup.inspect().transactionPending`);
  assert.equal(await browser.evaluate('window.FC.investorOpenDiagnostics.state.outcome'),'approved');
  assert.equal(await browser.evaluate('window.FC.investorProjectRuntime.hasProjectDivergence(projectData)'),false);
  assert.deepEqual(await browser.evaluate('projectData[window.FC.investors.readAll()[0].rooms[0].id].cabinets.map(c=>c.id)'),retained);
  assert.deepEqual(afterFirst.raw,afterRoute.raw);for(const name of ['outbox','replicas'])assert.deepEqual(afterFirst.tables[name],afterRoute.tables[name]);
  console.log('PASS two real investors: deleting the selected owner leaves exact retained project/offers; immediate Open and delete preparation work in the SAME document, without session begin or restart');
  await browser.evaluate('window.FC.actions.dispatch("open-investors-list",{})');await until('uiState.entry==="investorsList"&&!window.FC.applicationStartup.inspect().transactionPending');
  await tap('[data-action="remove-investor-from-list"]');await until('!!document.querySelector("[data-investor-delete-id]")');
  await tap(`[data-investor-delete-id="${retainedInvestor}"]`);await tap('[data-action="remove-investor-from-list"]');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-danger');
  await until('window.FC.investors.readAll().length===0&&!window.FC.applicationStartup.inspect().transactionPending');
  assert.equal(await browser.evaluate('window.FC.projectStore.readAll().length'),0);await until('!!document.querySelector(".info-box")');await tap('.info-box button');
  const erased=await browser.evaluate('localProof()');assert.deepEqual(erased.raw,afterRoute.raw);assert.deepEqual(erased.tables.outbox,afterRoute.tables.outbox);assert.deepEqual(erased.tables.replicas,afterRoute.tables.replicas);assert.equal(erased.tables.protected.filter(r=>r.scope==='investor-deletions').length,2);
  phase='offline restart after actual list deletion';await reopenOffline(61,false,null);assert.equal(await browser.evaluate('window.FC.investors.readAll().length'),0);assert.equal(await browser.evaluate('window.FC.projectStore.readAll().length'),0);
  const erasedRestart=await browser.evaluate('localProof()');assert.deepEqual(erasedRestart.raw,erased.raw);assert.deepEqual(erasedRestart.tables.protected,erased.tables.protected);assert.deepEqual(erasedRestart.tables.outbox,erased.tables.outbox);
  console.log('PASS full runtime/list/confirm: cancel changes nothing, conscious local investor+project+offer deletion survives offline Chromium restart; unrelated database, originals, globals, backups and queue preserved');
  await assertForeign();assert.deepEqual(external,[]);console.log('PASS confirmed reset → code catalogs / 14 domains → full offline startup → first investor/project/room → durable save → offline reopen; zero cloud requests and no fabricated ACK');
 }catch(error){console.error('FAIL local browser '+phase+': '+error.message);throw Error(phase+': '+error.message);}finally{try{await browser?.close();}finally{networkAvailable=true;await server.close();fs.rmSync(dir,{recursive:true,force:true});}}
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={main};
