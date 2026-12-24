'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto,createHash}=require('node:crypto');
async function main(){
 // An obsolete schema may stop startup before the authenticated update module
 // loads. Prepare the upgrade from the public shell without forcing activation.
 const shell=fs.readFileSync('js/app/cloud/offline-shell.js','utf8');
 for(const scenario of ['normal','offline','uncontrolled','foreign','scope','installing','waiting','changed','network-error']){
  const base='https://synthetic.invalid/meble-app/',active={scriptURL:base+'offline-worker.js',state:'activated'};
  const calls=[],registration={scope:base,active,async update(){
   calls.push('update');if(scenario==='network-error')throw Error('offline');
  }};
  const service={controller:active,async getRegistration(scope){
   assert.equal(scope,base);calls.push('lookup');
   if(scenario==='changed')service.controller=null;
   return registration;
  }};
  if(scenario==='foreign')active.scriptURL=base+'other.js';
  if(scenario==='scope')registration.scope=base+'other/';
  if(scenario==='uncontrolled')service.controller=null;
  if(['installing','waiting'].includes(scenario))registration[scenario]={postMessage(){assert.fail('No startup activation');}};
  const w={isSecureContext:true},nav={serviceWorker:service,onLine:scenario!=='offline'};
  const doc={baseURI:base+'index.html'};
  new Function('window','navigator','document',shell)(w,nav,doc);
  assert.equal(typeof w.FC.offlineShell.prepare,'function');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(calls,['normal','network-error'].includes(scenario)?['lookup','update']:
   ['offline','uncontrolled','foreign'].includes(scenario)?[]:['lookup'],scenario);
 }
 console.log('PASS login shell: scoped background upgrade before catalog sync, no activation or reload');
 require('./helpers/offline-git-manifest-checks').run();
 assert.equal(fs.readFileSync('offline-assets.js','utf8'),require('./offline-assets').source(),'Static manifest must match every real byte');
 const source=fs.readFileSync('offline-worker.js','utf8'),handlers={},root='https://synthetic.invalid/meble-app/';
 const files=[{path:'index.html',body:'SYNTHETIC-SHELL'},{path:'js/main.js',body:'SYNTHETIC-CODE'}].map(f=>({...f,bytes:Buffer.byteLength(f.body),sha256:createHash('sha256').update(f.body).digest('hex')}));
 const stores=new Map();let fetches=0;
 const cache=name=>{if(!stores.has(name))stores.set(name,new Map());const rows=stores.get(name);return {match:async url=>rows.get(String(url))?.clone(),put:async(url,response)=>rows.set(String(url),response.clone())};};
 const self={location:{href:root+'offline-worker.js'},MEBLE_OFFLINE_ASSETS:{version:'synthetic',files},addEventListener:(name,fn)=>handlers[name]=fn,
   skipWaiting(){throw Error('Forbidden open-page replacement');},clients:{claim(){throw Error('Forbidden takeover');}}};
 const context={self,URL,crypto:webcrypto,Uint8Array,importScripts(){},caches:{keys:async()=>[...stores.keys()],open:async name=>cache(name),delete:async name=>stores.delete(name)},
   fetch:async url=>{fetches++;const file=files.find(f=>new URL(f.path,root).href===String(url));assert.ok(file);return new Response(file.body,{status:200});}};
 vm.runInNewContext(source,context);
 let work;handlers.install({waitUntil:p=>{work=p;}});await work;assert.equal(fetches,2);
 // A complete version must survive a later failed network/install attempt.
 context.fetch=async()=>{throw Error('Offline');};handlers.install({waitUntil:p=>{work=p;}});await work;assert.equal(fetches,2);
 let response;handlers.fetch({request:new Request(root+'?version=ignored'),respondWith:p=>{response=p;}});assert.equal(await (await response).text(),'SYNTHETIC-SHELL');
 for(const url of ['https://firestore.googleapis.com/private',root+'appAccess/owner',root+'private.json']){
   let intercepted=false;handlers.fetch({request:new Request(url),respondWith(){intercepted=true;}});assert.equal(intercepted,false);
 }
 const cacheRows=stores.get('meble-static-synthetic');cacheRows.set(root+'js/main.js',new Response('CORRUPT',{status:200}));
 handlers.fetch({request:new Request(root+'js/main.js'),respondWith:p=>{response=p;}});await assert.rejects(response,/RESOURCE_CHANGED/);
 let message;handlers.message({data:{type:'VERIFY_STATIC_SHELL'},ports:[{postMessage:m=>message=m}],waitUntil:p=>{work=p;}});await work;assert.equal(message.complete,false);
 self.registration={active:{state:'activated'}};
 const checkEntry=async()=>{
  handlers.message({data:{type:'CHECK_ACTIVE_STATIC_SHELL'},ports:[{postMessage:m=>message=m,close(){}}],waitUntil:p=>{work=p;}});
  await work;return message;
 };
 assert.equal((await checkEntry()).ready,true,'Startup checks its entry point; service-worker fetch still refuses corrupt scripts');
 const originalEntry=cacheRows.get(root+'index.html');cacheRows.delete(root+'index.html');
 assert.equal((await checkEntry()).ready,false);
 cacheRows.set(root+'index.html',originalEntry);
 console.log('PASS offline shell: exact current manifest, full install, coherent offline read, protected active cache, corrupt/missing resource refusal, no Firebase/private-response interception or page takeover');
 const win={FC:{},isSecureContext:true},worker={scriptURL:root+'offline-worker.js',postMessage(_message,ports){ports[0].postMessage({complete:true,version:'a'.repeat(64)});ports[0].close();}},registration={scope:root,active:worker};
 const navigator={serviceWorker:{register:async(url,options)=>{assert.equal(String(url),root+'offline-worker.js');assert.equal(options.updateViaCache,'none');},ready:Promise.resolve(registration)}};
 new Function('window','navigator','document','MessageChannel',fs.readFileSync('js/app/cloud/offline-shell.js','utf8'))(win,navigator,{baseURI:root+'index.html'},MessageChannel);
 assert.equal((await win.FC.offlineShell.prepare()).complete,true);
 worker.scriptURL=root+'foreign-worker.js';await assert.rejects(win.FC.offlineShell.prepare(),/UNCONFIRMED/);worker.scriptURL=root+'offline-worker.js';
 registration.scope=root+'foreign/';await assert.rejects(win.FC.offlineShell.prepare(),/UNCONFIRMED/);registration.scope=root;
 worker.postMessage=(_message,ports)=>{ports[0].postMessage({complete:false});ports[0].close();};await assert.rejects(win.FC.offlineShell.prepare(),/INCOMPLETE/);
 console.log('PASS offline enrollment: exact worker/script/scope identity and explicit complete-version acknowledgement required');
 navigator.onLine=false;let registrations=0;navigator.serviceWorker.register=async()=>{registrations++;throw Error('No offline registration request');};navigator.serviceWorker.getRegistration=async()=>registration;
 worker.postMessage=(_message,ports)=>{ports[0].postMessage({complete:true,version:'b'.repeat(64)});ports[0].close();};
 assert.equal((await win.FC.offlineShell.prepare()).complete,true);assert.equal(registrations,0);
 worker.scriptURL=root+'foreign-worker.js';await assert.rejects(win.FC.offlineShell.prepare(),/UNCONFIRMED/);worker.scriptURL=root+'offline-worker.js';
 registration.scope=root+'foreign/';await assert.rejects(win.FC.offlineShell.prepare(),/UNCONFIRMED/);registration.scope=root;
 navigator.serviceWorker.getRegistration=async()=>undefined;await assert.rejects(win.FC.offlineShell.prepare(),/UNCONFIRMED/);navigator.serviceWorker.getRegistration=async()=>registration;
 worker.postMessage=(_message,ports)=>{ports[0].postMessage({complete:false});ports[0].close();};await assert.rejects(win.FC.offlineShell.prepare(),/INCOMPLETE/);assert.equal(registrations,0);
 console.log('PASS cold offline shell: existing registration without network, exact script/scope, absent registration and incomplete ACK still refuse');
 navigator.onLine=true;
 worker.state='activated';navigator.serviceWorker.controller=worker;
 worker.postMessage=({type},ports)=>{
  assert.equal(type,'CHECK_ACTIVE_STATIC_SHELL');
  ports[0].postMessage({ready:true,version:'d'.repeat(64)});ports[0].close();
 };
 assert.equal((await win.FC.offlineShell.prepare({startup:true})).ready,true);
 assert.equal(registrations,0,'A normal controlled startup uses its existing scoped worker');
 navigator.serviceWorker.controller=null;navigator.serviceWorker.getRegistration=async()=>null;
 for(const failed of [false,true]){
   const firstWorker=Object.assign(new EventTarget(),worker,{state:'installing'});
   let verified=0;
   firstWorker.postMessage=(_message,ports)=>{verified++;ports[0].postMessage({complete:true,version:'c'.repeat(64)});ports[0].close();};
   const first=Object.assign(new EventTarget(),{scope:root,installing:firstWorker,active:null});
   navigator.serviceWorker.register=async()=>first;
   const attempt=win.FC.offlineShell.prepare();
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(verified,0);
   first.installing=null;
   firstWorker.state=failed?'redundant':'activated';
   if(!failed)first.active=firstWorker;
   firstWorker.dispatchEvent(new Event('statechange'));
   if(failed){await assert.rejects(attempt,/OFFLINE_SHELL_INSTALL_FAILED/);assert.equal(verified,0);}
   else{assert.equal((await attempt).complete,true);assert.equal(verified,1);}
 }
 console.log('PASS first installation: activated worker must verify; redundant worker refuses without waiting for ready');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};
