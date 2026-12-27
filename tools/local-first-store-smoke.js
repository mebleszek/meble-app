'use strict';
// Existing Preflight runs this isolated real-IDB suite; no Firebase SDK or app startup.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
async function main(){
 const {startLocalFirstServer,openBrowserDevice}=await import('./helpers/local-first-browser.mjs');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'meble-lf-idb-')),server=await startLocalFirstServer();let browser;
 const binding={name:'meble-lf-test-durable',ownerUid:'synthetic-owner',deviceId:'phone',instanceId:'installation-one',initialize:true};
 try{
  browser=await openBrowserDevice(server,path.join(directory,'phone'));let store=await browser.open(binding);
  const first=await store.commit({scope:'globals',operationId:'one',value:{exact:7.125,unknownAllowed:{keep:true}},expectedVersion:0,protectedRows:{historicalRaw:'SYNTHETIC-KEEP-EXACT'}});
  assert.equal(first.localConfirmed,true);assert.equal(first.cloudConfirmed,false);
  let snapshot=await store.snapshot('globals');assert.equal(snapshot.replica.version,1);assert.equal(snapshot.operations.length,1);
  assert.equal((await store.commit({scope:'globals',operationId:'one',value:{exact:7.125,unknownAllowed:{keep:true}},expectedVersion:0})).duplicate,true);
  await assert.rejects(store.commit({scope:'globals',operationId:'one',value:{exact:8},expectedVersion:1}),/LF_OPERATION_REUSED/);
  await assert.rejects(store.commit({scope:'globals',operationId:'old',value:{exact:8},expectedVersion:0}),/LF_LOCAL_CONFLICT/);
  console.log('PASS real IndexedDB: atomic model+outbox, exact values, durable ID and local CAS');
  const previousEndpoint=new URL(browser.endpoint);await browser.close();
  // Deterministically retain an actual previous process announcement. Reopen
  // must wait for the new process while preserving the same business profile.
  fs.writeFileSync(path.join(directory,'phone','DevToolsActivePort'),previousEndpoint.port+'\n'+previousEndpoint.pathname+'\n');
  browser=await openBrowserDevice(server,path.join(directory,'phone'));assert.notEqual(browser.endpoint,previousEndpoint.href);
  store=await browser.open({...binding,initialize:false});
  snapshot=await store.snapshot('globals');assert.equal(snapshot.operations[0].key,'one');assert.equal(snapshot.replica.dirty,true);
  await store.transition('one','queued','inflight',{expected:{generation:1,revisionId:'synthetic'}});
  await browser.close();browser=await openBrowserDevice(server,path.join(directory,'phone'));store=await browser.open({...binding,initialize:false});
  snapshot=await store.snapshot('globals');assert.equal(snapshot.operations[0].phase,'inflight');assert.equal(snapshot.operations[0].expected.revisionId,'synthetic');
  await assert.rejects(store.transition('one','inflight','queued'),/LF_TRANSITION_INVALID/);
  await assert.rejects(store.apply({scope:'globals',value:{remote:true},head:{generation:1},expectedVersion:1}),/LF_LOCAL_CONFLICT/);
  const pin={ownerUid:binding.ownerUid,generation:1,revisionId:'historical-catalog',directoryHash:'a'.repeat(64)};
  await store.apply({scope:'historical-project',value:{globals:{head:pin,model:{exact:7.125}}},head:{generation:1},expectedVersion:0});
  await browser.close();
  browser=await openBrowserDevice(server,path.join(directory,'phone'));store=await browser.open({...binding,initialize:false});
  assert.deepEqual(await browser.evaluate('window.lf.readCatalogReplica('+JSON.stringify(pin)+').then(v=>v.catalog)'),{head:pin,model:{exact:7.125}});
  assert.equal(await browser.evaluate('window.lf.readCatalogReplica('+JSON.stringify({...pin,directoryHash:'b'.repeat(64)})+')'),null);
  console.log('PASS real Chromium restart: queued/inflight state persists, no blind replay or remote overwrite');
  // Fault injection at a real IDB write: force quota error AFTER transaction abort.
  await browser.evaluate('window.__oldPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==="replicas"){this.transaction.abort();throw new DOMException("synthetic quota","QuotaExceededError");}return window.__oldPut.apply(this,args);};true');
  await assert.rejects(store.commit({scope:'globals',operationId:'quota',value:{exact:9},expectedVersion:1}),/QuotaExceededError|quota|LF_IDB/);
  await browser.evaluate('IDBObjectStore.prototype.put=window.__oldPut;true');
  snapshot=await store.snapshot('globals');assert.equal(snapshot.replica.version,1);assert.equal(snapshot.operations.length,1);
  console.log('PASS real IDB aborted transaction: quota cannot confirm or leave a partial model/outbox');
  // Hold a genuine readwrite transaction open after its model put, then kill
  // the browser process before commit. Both model and obligation must roll back.
  await browser.evaluate(`window.__oldPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){
    const q=window.__oldPut.apply(this,args);if(this.name==='replicas'){
      q.addEventListener('success',()=>{window.__crashReady=true;const control=this.transaction.objectStore('control');
        const pump=()=>{control.get('binding').onsuccess=pump;};pump();});}return q;};true`);
  const interrupted=store.commit({scope:'globals',operationId:'interrupted',value:{exact:123},expectedVersion:1}).then(()=>({confirmed:true}),()=>({confirmed:false}));
  for(let i=0;i<100;i++){if(await browser.evaluate('window.__crashReady===true'))break;if(i===99)throw Error('Crash fixture did not reach IDB write');await new Promise(resolve=>setTimeout(resolve,10));}
  await browser.crash();assert.equal((await interrupted).confirmed,false);
  browser=await openBrowserDevice(server,path.join(directory,'phone'));store=await browser.open({...binding,initialize:false});
  snapshot=await store.snapshot('globals');assert.equal(snapshot.replica.version,1);assert.equal(snapshot.operations.length,1);assert.equal(JSON.parse(snapshot.replica.json).exact,7.125);
  console.log('PASS real browser crash during IDB transaction: no partial record or false local ACK');
  assert.deepEqual((await store.snapshot('globals')).protected.map(row=>row.key),['one']);
  assert.deepEqual((await store.snapshot('other-room')).protected,[]);
  const timing=await browser.evaluate("(async()=>{const t={};await window.lf.snapshot('other-room',t);return t;})()");
  assert.equal(timing.queueRows,0,'Known unrelated entries are skipped');assert.equal(timing.matchingRows,0);assert.equal(timing.archives,0);
  for(const field of ['transactionMs','verifyMs','queueReadyMs','archivesReadyMs'])assert.ok(timing[field]>=0,field);
  await store.commit({scope:'globals',operationId:'later',value:{exact:9},expectedVersion:1});
  const fresh=await browser.evaluate("(async()=>{const t={};await window.lf.snapshot('other-room',t);return t;})()");
  assert.equal(fresh.queueRows,1,'Unknown keys are checked even on a different scope');
  assert.equal(fresh.matchingRows,0);
  snapshot=await store.snapshot('globals');assert.equal(snapshot.protected.length,2);
  assert.deepEqual(snapshot.operations.map(op=>op.key),['later','one']);
  await store.transition('later','queued','inflight',{expected:{generation:2,revisionId:'second'}});
  assert.equal((await store.snapshot('globals')).operations.find(op=>op.key==='later').phase,'inflight');
  assert.equal(JSON.parse(snapshot.protected.find(row=>row.key==='one').json).historicalRaw,'SYNTHETIC-KEEP-EXACT');
  console.log('PASS protected RAW versions: later work never erases the prior retained copy');
  await store.close();
  await browser.evaluate('new Promise((resolve,reject)=>{const q=indexedDB.deleteDatabase("'+binding.name+'");q.onsuccess=()=>resolve(true);q.onerror=q.onblocked=()=>reject(Error("Fixture deletion failed"));})');
  await assert.rejects(browser.open({...binding,initialize:false}),/LF_IDB_MISSING/);
  assert.equal(await browser.evaluate('indexedDB.databases().then(names=>names.some(db=>db.name==='+JSON.stringify(binding.name)+'))'),false);
  const {openLocalFirstStore}=await import('../sync/local-first-idb.mjs');
  await assert.rejects(openLocalFirstStore({...binding,initialize:false,locks:{request(){}},indexedDB:{open(){
   throw new DOMException('Private path', 'SecurityError');
  }}}),error=>error.code==='LF_IDB_OPEN_FAILED'&&error.nativeCode==='SecurityError'&&!String(error).includes('Private path'));
  console.log('PASS real IDB loss: reopening refuses and never silently creates an empty replacement');
  const recovered=await browser.evaluate(`(async binding=>{
   const {openLocalFirstStore}=await import('/sync/local-first-idb.mjs');
   const {verifyApplicationRelease,prepareApplicationMigration}=await import('/sync/application-release.mjs');
   const {canonical}=await import('/sync/local-first-values.mjs');
   const keys=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
   const bytes=new Uint8Array(await crypto.subtle.exportKey('spki',keys.publicKey));
   const decision={domain:'MEBLE_APPLICATION_DEPLOYMENT_V1',protocol:3,projectId:'demo-meble-app',
    database:'(default)',profile:'business-room-v1',registry:'p0b-rooms-v1',legacyDataPolicy:'preserve-outside-registry',
    ownerUid:binding.ownerUid,activationId:'restore-test',globalDomains:14,origin:location.origin+'/',
    migrationApproved:true,sourcePreserved:true,rulesApproved:true,rulesSha256:'a'.repeat(64)};
   const signature=new Uint8Array(await crypto.subtle.sign('Ed25519',keys.privateKey,new TextEncoder().encode(canonical(decision))));
   const trustedKeySha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   const release=await verifyApplicationRelease({envelope:{decision,publicKeySpki:bytes,signature},trustedKeySha256,origin:decision.origin});
   const worker={scriptURL:location.origin+'/offline-worker.js',postMessage({nonce},[port]){port.postMessage({nonce,protocol:2,owned:true});}};
   const fixture={document,MessageChannel,__FC_MAIN_ACCESS__:{assert(){}},navigator:{serviceWorker:{controller:worker,ready:Promise.resolve({active:worker})}},location};
   const source={fc_projects_v1:'LEGACY-RAW'},rows={fc_projects_v1:'[]',material:'verified'};
   const migration=await prepareApplicationMigration({release,window:fixture,name:binding.name,source,readNative:k=>source[k]});
   const remote={head:{ownerUid:binding.ownerUid,generation:2,revisionId:'verified'},value:{material:1.75}};
   const opts={...binding,initialize:false,indexedDB,locks:navigator.locks,migration};
   const code=promise=>promise.then(()=>null,e=>e.code||e.message);
   const cancelled=await code(openLocalFirstStore({...opts,cloudRestore:{source,rows,remote,assertCurrent(){throw Error('LF_AUTH_CHANGED');}}}));
   const absentAfterAbort=!(await indexedDB.databases()).some(db=>db.name===binding.name);
   const cloudRestore={source,rows,remote,assertCurrent(){}};
   const store=await openLocalFirstStore({...opts,cloudRestore});
   const repeated=await code(openLocalFirstStore({...opts,cloudRestore}));
   const result={cancelled,absentAfterAbort,repeated,image:await store.readApplication(),source:await store.readPreservedSource(),global:await store.snapshot('globals')};
   store.close();
   return result;
  })(${JSON.stringify(binding)})`);
  assert.equal(recovered.cancelled,'LF_AUTH_CHANGED');
  assert.equal(recovered.absentAfterAbort,true);
  assert.equal(recovered.repeated,'LF_CLOUD_RESTORE_REFUSED');
  assert.equal(recovered.image.rows.material,'verified');
  assert.equal(recovered.source.rows.fc_projects_v1,'LEGACY-RAW');
  assert.equal(recovered.global.replica.base.revisionId,'verified');
  assert.equal(recovered.global.replica.dirty,false);
  assert.deepEqual(recovered.global.operations,[]);
  console.log('PASS real IDB cloud restore: aborted creation leaves no DB, verified image and unchanged raw source commit together');
 }finally{await browser?.close();await server.close();fs.rmSync(directory,{recursive:true,force:true,maxRetries:3});}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};
