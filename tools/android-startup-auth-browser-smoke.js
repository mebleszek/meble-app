'use strict';
// Real Chromium timers, Auth/gate/main and existing business IDB. Synthetic SDK
// replies and runtime isolate authorization from Firebase and business writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {androidGlobalsFixture}=require('./helpers/android-globals-browser-fixture'),{connectionSdk}=require('./android-startup-auth-smoke');
const {injection}=require('./trusted-session-browser-smoke'),{waitForGesturePoint}=require('./helpers/browser-test-readiness');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const {openBrowserDevice}=await import('./helpers/local-first-browser.mjs'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'meble-startup-auth-'));
 const server=await androidGlobalsFixture();let device;
 const baseMain=execFileSync('git',['show','653d72d0d344fa3e87407ee5ebbee1a867022957:js/main-login.js'],{encoding:'utf8'});
 async function until(expression){for(let i=0;i<300;i++){if(await device.evaluate(expression))return;await pause(20);}throw Error('NATIVE_STARTUP_AUTH_TIMEOUT');}
 async function click(selector){const point=await waitForGesturePoint(device.evaluate,selector,{stable:true});await device.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await device.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});}
 async function configure(main,seed,mode='ok'){
  await device.evaluate(`(async()=>{
   const data=${JSON.stringify(server.data)},owner=${JSON.stringify(server.uid)},attempt='12345678-1234-4123-8123-123456789abc';
   if(${seed}){
    for(const row of data.local.rows)localStorage.setItem(row.key,row.raw);
    localStorage.setItem('meble_access_profile_v1',JSON.stringify({version:3,uid:owner,attemptId:attempt}));
    const create=(name,stores,write)=>new Promise((resolve,reject)=>{const q=indexedDB.open(name,1);q.onupgradeneeded=()=>{for(const [name,keyPath]of stores)q.result.createObjectStore(name,keyPath?{keyPath}:undefined);};q.onerror=reject;q.onsuccess=()=>{const db=q.result,tx=db.transaction(stores.map(s=>s[0]),'readwrite',{durability:'strict'});write(tx);tx.oncomplete=()=>{db.close();resolve();};tx.onabort=reject;};});
    await create(${JSON.stringify(server.name)},['control','replicas','protected','outbox'].map(name=>[name,'key']),tx=>{for(const [name,rows]of Object.entries(data.databases.authority))for(const row of rows)tx.objectStore(name).put(row);});
    await create('meble-access-profile-v1',[['ownership',null]],tx=>tx.objectStore('ownership').put({version:1,state:'active',uid:owner,attemptId:attempt},'owner'));
   }
   const get=Storage.prototype.getItem;window.startupSnapshot=async()=>{
    const db=await new Promise(resolve=>{const q=indexedDB.open(${JSON.stringify(server.name)},1);q.onsuccess=()=>resolve(q.result);});
    try{const tables=await new Promise((resolve,reject)=>{const data={},names=['control','replicas','protected','outbox'],tx=db.transaction(names,'readonly');for(const name of names){const q=tx.objectStore(name).getAll();q.onsuccess=()=>{data[name]=q.result;};}tx.oncomplete=()=>resolve(data);tx.onabort=reject;});const {digest}=await import('/sync/local-first-values.mjs');
     return {tablesHash:await digest(tables),rawHash:await digest(Object.keys(localStorage).filter(k=>k.startsWith('fc_')||k.startsWith('hardware')||k==='meble_application_authority_v1').sort().map(k=>[k,get.call(localStorage,k)])),phases:tables.outbox.map(row=>row.phase)};
    }finally{db.close();}
   };
   window.projectData={unsaved:'SYNTHETIC_NATIVE_RAM',price:12.125};window.uiState={entry:'investorsList'};
   const input=document.createElement('input');input.id='startup-unsaved';input.value='SYNTHETIC_NATIVE_FORM';document.getElementById('main-login').append(input);
   window.startupCalls={connections:0,runtime:0,aborts:0,context:null};window.startupMode=${JSON.stringify(mode)};window.startupVerifyAttempts=0;return true;
  })()`);
  if(mode==='local-start'){
   const page=fs.readFileSync('index.html','utf8');
   const css=[page.match(/<style>([\s\S]*?)<\/style>/)[1],...['base-ui','app-runtime','drawing-home-confirm','data-settings'].map(file=>fs.readFileSync('css/'+file+'.css','utf8'))].join('\n');
   const bar='<div id="main-auth-bar"'+page.split('<div id="main-auth-bar"')[1].split('<small id="main-trust-note">')[0];
   const home=page.split('<div id="homeView">')[1].split('<div id="modeHubView"')[0];
   await device.evaluate(`(()=>{
    const box=document.getElementById('main-login'),card=document.createElement('main');
    card.className='auth-card';card.append(...box.childNodes);box.append(card);
    document.getElementById('auth-theme').hidden=true;
    document.querySelector('style').textContent=${JSON.stringify(css)};
    document.getElementById('main-auth-bar').outerHTML=${JSON.stringify(bar+'<span id="main-trust-status"></span>')};
    document.getElementById('business-template').innerHTML=${JSON.stringify('<header><div class="left"></div><div></div></header><div class="container"><div id="homeView">'+home+'</div>')};
    ${fs.readFileSync("js/app/ui/work-mode-hub.js","utf8")}
    window.startRows={fc_investors_v1:'[{"id":"i","name":"Demo"}]',fc_projects_v1:JSON.stringify([
     {id:'r',investorId:'i',meta:{roomProject:{roomId:'r'}},projectData:{meta:{assignedInvestorId:'i',roomDefs:{r:{id:'r',name:'Kitchen'}}},r:{cabinets:[]}}}])};
    return true;
   })()`);
  }
  for(const name of ['firebase-pilot-transport','cloud-auth','auth-access-gate','cloud-access-verifier','local-access-profile','local-device-access'])await device.evaluate(fs.readFileSync('js/app/cloud/'+name+'.js','utf8')+'\ntrue');
  await device.evaluate(injection+'\nFC_AUTH_TEST_OPTIONS={};window.testAccount='+JSON.stringify(server.uid)+';true');
  await device.evaluate(`(()=>{
   const createAuth=FC.cloudAuth.create;FC.cloudAuth.create=async options=>{const session=await createAuth(options);if(!options.appName)window.startupAuth=session;return session;};window.startupSdk=(${connectionSdk.toString()})(window,${JSON.stringify(server.uid)});
   const create=FC.cloudAccessVerifier.create;FC.cloudAccessVerifier.create=(...args)=>{const verifier=create(...args),verify=async id=>{const proof={...await verifier.verify(id),validUntil:Date.now()+4000};if(++startupVerifyAttempts>1){if(startupMode==='unavailable')throw Error('AUTH_ACCESS_UNCONFIRMED');if(startupMode==='denied')return {ok:false,denied:true};if(startupMode==='account')return new Promise(resolve=>window.startupLate=()=>resolve(proof));}return proof;};
    return {...verifier,verify,watch(id,reply){window.startupRenew=()=>verify(id).then(reply);return()=>{};}};};
   const gate=FC.authAccessGate.create;FC.authAccessGate.create=(auth,options)=>gate(auth,{...options,onState(state){window.startupCloudState=state;options.onState?.(state);}});
   FC.mainBusinessLoader={create:()=>({start:()=>new Promise(resolve=>{window.startupRelease=resolve;}),abort(){startupCalls.aborts++;}})};
   document.addEventListener('DOMContentLoaded',()=>{window.__APP_STARTED__=true;});
   window.startupImport=async file=>{
    if(file==='../../../sync/application-boot.mjs')return {prepareApplicationBoot:async()=>window.startRows?{restored:true,p0bDemo:true,rows:()=>startRows}:{}};
    if(file==='../../../sync/application-local-start.mjs')return import('/sync/application-local-start.mjs');
    if(file==='../../../sync/application-runtime.mjs')return {startApplicationRuntime:async options=>{startupCalls.runtime++;
     if(window.startRows){
      startupCalls.interactive=options.interactiveStart;
      options.onStartupWork('begin');options.onStartupWork('items',4);options.onStartupWork('itemKind','project');options.onStartupWork('itemDone',1);
      const initialSync=new Promise(resolve=>window.finishStart=()=>{options.onStartupWork('end');resolve({ok:true});});
      FC.applicationLifecycle={};FC.investors={getById:()=>true,getCurrentId:()=>'i'};
      FC.roomProjectStore={list:()=>JSON.parse(startRows.fc_projects_v1)};
      startupCalls.opened=[];FC.actions={dispatch(action){startupCalls.opened.push(action);return true;}};
      return {initialSync,status:()=>({state:"active"})};
     }
     return {status:()=>({state:'active'})};}};
    if(['../cabinet/studio-furniture.js','./global-data-contract.js','./cloud-pilot-contract.js','./firebase-global-transport.js'].includes(file))return {};
    throw Error('NATIVE_AUTH_UNEXPECTED_IMPORT');
   };return true;
  })()`);
  const bootstrap=fs.readFileSync('js/app/cloud/application-bootstrap.js','utf8').replace(/\bimport\(/g,'startupImport(');
  await device.evaluate('new Function("window","document","localStorage","location","navigator","startupImport",'+JSON.stringify(bootstrap)+')(window,document,localStorage,location,navigator,startupImport);true');
  await device.evaluate(`FC.applicationStartup.configureEmulator({name:${JSON.stringify(server.name)},connections:async input=>{
   startupCalls.connections++;startupCalls.context={context:!!input.authSession?.verificationContext(),identity:!!input.authSession?.identity().uid,lease:!!input.lease,mode:input.localAccess.mode};
   const {createApplicationConnections}=await import('/sync/application-connections.mjs');return createApplicationConnections({window,...input,sdk:startupSdk});
  }});true`);
  await device.evaluate(main+'\ntrue');await until('document.getElementById("auth-google").disabled===false');await click('#auth-google');await until('typeof startupRelease==="function"');
 }
 try{
  device=await openBrowserDevice(server,path.join(dir,'profile'));await configure(baseMain,true);const before=await device.evaluate('startupSnapshot()');assert.ok(before.phases.includes('uncertain'));
  // The synthetic server grants a shorter, valid lease (<= the unchanged 45s
  // policy). Real Chromium expiry fires while the native startup is held.
  await until('startupCloudState?.code==="AUTH_ACCESS_EXPIRED"');assert.equal(await device.evaluate('__FC_MAIN_ACCESS__.isValid()'),true);
  await device.evaluate('startupRelease();true');await until('FC.applicationStartup.diagnostics().firstError?.code==="LF_APPLICATION_AUTH_REQUIRED"');
  assert.deepEqual(await device.evaluate('startupCalls.context'),{context:true,identity:true,lease:false,mode:'desktop'});assert.deepEqual(await device.evaluate('startupSnapshot()'),before);
  console.log('PASS BASE Chromium reproduction: real lease timer clears lease while local access remains valid; context/UID present, lease absent, authorizing-cloud/LF_APPLICATION_AUTH_REQUIRED; RAW/all four stores/uncertain outbox unchanged');
  await device.send('Page.navigate',{url:server.base});await until('window.lfReady===true&&typeof startupCalls==="undefined"');await configure(fs.readFileSync('js/main-login.js','utf8'),false);
  await until('startupCloudState?.code==="AUTH_ACCESS_EXPIRED"');assert.equal(await device.evaluate('__FC_MAIN_ACCESS__.isValid()'),true);
  await device.evaluate('startupRelease();true');await until('document.body.dataset.businessState==="ready"');
  assert.equal(await device.evaluate('startupVerifyAttempts'),2);assert.equal(await device.evaluate('startupCalls.runtime'),1);assert.equal(await device.evaluate('startupCalls.aborts'),0);assert.deepEqual(await device.evaluate('startupSnapshot()'),before);
  assert.deepEqual(await device.evaluate('({ram:projectData,input:document.getElementById("startup-unsaved").value})'),{ram:{unsaved:'SYNTHETIC_NATIVE_RAM',price:12.125},input:'SYNTHETIC_NATIVE_FORM'});
  assert.equal(await device.evaluate('popupCalls'),1);
  console.log('PASS Chromium authorization boundary: expired first proof freshly verified on the same Auth, one connection/runtime/popup, exact RAM/form/RAW/IDB/outbox preserved');
  await device.send('Page.navigate',{url:server.base});await until('window.lfReady===true&&typeof startupCalls==="undefined"');
  await configure(fs.readFileSync('js/main-login.js','utf8'),false,'local-start');
  const geometry=async selector=>{
   const dimensions=[];
   for(const width of [320,1280,393]){
    await device.send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:true});
    dimensions.push(await device.evaluate(`(()=>{
      const bar=document.getElementById('main-auth-bar'),box=document.querySelector("${selector} .home-hero").getBoundingClientRect();
      return [bar.offsetHeight,bar.scrollWidth<=bar.clientWidth&&bar.offsetWidth===document.documentElement.clientWidth,box.x,box.y,box.width,box.height];
    })()`));
   }
   return dimensions;
  };
  const early=await geometry('#local-start');
  assert.ok(early.every(([h,fits,x,y,width])=>h===50&&fits&&width>0));
  assert.equal(await device.evaluate('document.querySelectorAll("#local-start .card").length'),1);
  assert.equal(await device.evaluate('document.getElementById("auth-signout").getClientRects().length'),0);
  await click('#local-start .home-actions button');
  const actions=await device.evaluate('Array.from(document.querySelectorAll("#local-start .home-actions button"),button=>button.textContent.trim())');
  assert.deepEqual(actions,['Materiały','Akcesoria','Cennik usług podwykonawców','Cennik robocizny i usług','Lista inwestorów','Nowy inwestor']);
  await click('#local-start .home-actions button:nth-child('+(actions.indexOf('Lista inwestorów')+1)+')');
  assert.equal(await device.evaluate('!!document.querySelector("#local-start [aria-busy=true] .work-spin")'),true);
  assert.equal(await device.evaluate('document.querySelector("#local-start [aria-busy=true]").textContent.includes("Lista inwestorów")'),false);
  assert.equal(await device.evaluate('startupCalls.runtime'),0);
  await device.evaluate('startupRelease();true');await until('startupCalls.opened?.length===2');
  assert.equal(await device.evaluate('startupCalls.interactive'),true);
  assert.equal(await device.evaluate('document.querySelector("#background-sync span").textContent'),'Projekty 25%');
  assert.equal(await device.evaluate('document.body.dataset.businessState==="ready"'),true);
  assert.equal(await device.evaluate('document.querySelector("#main-auth-bar label").offsetHeight+document.getElementById("main-sync").offsetHeight'),0);
  assert.deepEqual(await device.evaluate('startupCalls.opened'),['open-furniture-hub','open-investors-list']);
  assert.equal(await device.evaluate('!!document.getElementById("local-start")'),false);
  await device.evaluate('finishStart();true');await until('document.getElementById("background-sync").hidden');
  assert.deepEqual(await geometry('#homeView'),early);
  assert.equal(await device.evaluate('getComputedStyle(document.getElementById("main-trust-phone")).appearance'),"none");
  assert.equal(await device.evaluate(`(async()=>{
    const el=document.querySelector("#homeView .home-actions button"),title=el.textContent,width=el.offsetWidth,height=el.offsetHeight;
    let calls=0,finish;
    const run=()=>FC.buttonWork.run(el,'Otwieranie…',()=>{calls++;return new Promise(done=>finish=done);});
    const first=run();run();
    const waiting=el.getAttribute('aria-busy')==='true'&&!!el.querySelector('.work-spin')&&width===el.offsetWidth&&height===el.offsetHeight;
    finish();await first;
    const button=document.createElement('button');button.textContent='Wyceń';button.disabled=true;
    document.getElementById('homeView').append(button);
    const size=[button.offsetWidth,button.offsetHeight];
    FC.buttonWork.toggle(button,true,'Liczę…');
    const pricing=button.textContent==='Liczę…'&&!!button.querySelector('.work-spin')
      &&size[0]===button.offsetWidth&&size[1]===button.offsetHeight;
    FC.buttonWork.toggle(button,false,'Liczę…');
    return pricing&&button.textContent==='Wyceń'&&waiting&&calls===1&&!el.hasAttribute('aria-busy')&&title===el.textContent;
  })()`),true);
  assert.deepEqual(await device.evaluate('startupSnapshot()'),before);
  console.log('PASS stable local Start, background progress, single gesture, intact RAW and queue');
  for(const mode of ['unavailable','denied','account','offline']){
   await device.send('Page.navigate',{url:server.base});await until('window.lfReady===true&&typeof startupCalls==="undefined"');await configure(fs.readFileSync('js/main-login.js','utf8'),false,mode);await device.evaluate('startupSnapshot()');
   if(mode==='offline'){await device.send('Network.enable');await device.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});assert.equal(await device.evaluate('navigator.onLine'),false);}
   await device.evaluate('startupRelease();true');
   if(mode==='account'){await until('typeof startupLate==="function"');await device.evaluate(`const a=startupAuth.verificationContext().auth;a.currentUser={uid:'foreign-owner',providerData:[{providerId:'google.com'}]};for(const fn of a.listeners)fn(a.currentUser);startupLate();true`);}
   await until('document.body.dataset.authState==="error"');assert.equal(await device.evaluate('__FC_MAIN_ACCESS__.isValid()'),false);assert.equal(await device.evaluate('startupCalls.runtime'),0);assert.equal(await device.evaluate('document.body.dataset.businessState==="ready"'),false);assert.deepEqual(await device.evaluate('startupSnapshot()'),before);assert.equal(await device.evaluate('document.getElementById("startup-unsaved").value'),'SYNTHETIC_NATIVE_FORM');assert.deepEqual(await device.evaluate('projectData'),{unsaved:'SYNTHETIC_NATIVE_RAM',price:12.125});
   if(mode==='offline')await device.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  }
  console.log('PASS Chromium unavailable/denied fresh server verification and changed account with late old proof: no runtime/access, RAM/form/RAW/four stores/outbox retained');
 }finally{try{await device?.close();}finally{await server.close();fs.rmSync(dir,{recursive:true,force:true});}}
 if(!process.argv.includes('--authorization-only'))await require('./helpers/android-startup-full-browser').main();
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
