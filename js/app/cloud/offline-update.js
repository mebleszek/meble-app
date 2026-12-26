// Installs a verified static release after the application yields its writer.
(function(){
 'use strict';
 const FC=window.FC=window.FC||{},marker='meble-pending-update-v1',protocol=1;
 const validVersion=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
 let started=false,onStart=true,restoreCandidate=()=>{};
 let startupListener=null,verifiedWaiting=()=>false;
 function notifyStartup(){
  try{startupListener?.(verifiedWaiting());}catch(_){/* Login hints must not interrupt update checks. */}
 }
 const rpc=(worker,message,onProgress)=>new Promise(resolve=>{
  const c=new MessageChannel();
  const finish=value=>{clearTimeout(timer);c.port1.close();resolve(value);};
  let timer,last;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>finish(null),onProgress?30000:5000);};
  c.port1.onmessage=({data})=>{
   if(data?.type!=='STATIC_SHELL_VERIFY_PROGRESS'){
    finish(last&&(data?.version!==last.version||(data.complete===true&&last.verified!==last.total))?null:data);return;
   }
   if(!onProgress||!validVersion(data.version)||!Number.isSafeInteger(data.total)||data.total<1||
      !Number.isSafeInteger(data.verified)||data.verified<1||data.verified>data.total||
      (last&&(last.version!==data.version||last.total!==data.total||last.verified>=data.verified)))return;
   last=data;arm();onProgress(data);
  };
  arm();
  try{worker.postMessage(onProgress?{...message,progress:true}:message,[c.port2]);}catch(_){finish(null);}
 });
 function activate({worker,version,registration,service},assertReady,showVerification,showSwitch){
  return new Promise((resolve,reject)=>{
   const channel=new MessageChannel(),nonce=crypto.randomUUID(),previous=service.controller;
   let committed=false,timer,verification;
   const clear=()=>{
    clearTimeout(timer);channel.port1.close();
    service.removeEventListener('controllerchange',changed);worker.removeEventListener('statechange',changed);
   };
   const stop=reason=>{clear();reject(Error(reason));};
   function changed(){
    if(committed&&service.controller===worker&&registration.active===worker){clear();resolve();return;}
    if(worker.state==='redundant'&&service.controller===previous)stop('CANDIDATE_CHANGED');
   }
   service.addEventListener('controllerchange',changed);worker.addEventListener('statechange',changed);
   timer=setTimeout(()=>stop('INSTALL_UNCONFIRMED'),30000);
   channel.port1.onmessage=({data})=>{
    if(data?.nonce!==nonce||data.protocol!==protocol||data.version!==version)return;
    if(data.status==='refused'&&service.controller===previous){
     stop(['OTHER_TAB','CANDIDATE_CHANGED','APP_BUSY'].includes(data.reason)?data.reason:'INSTALL_UNCONFIRMED');return;
    }
    if(data.status==='verifying'&&!committed){
     const {verified,total}=data;
     if(!Number.isSafeInteger(verified)||!Number.isSafeInteger(total)||total<1||verified<0||verified>total
       ||(verification&&(total!==verification.total||verified<=verification.verified)))return;
     verification={verified,total};
     showVerification(verified,total);
     clearTimeout(timer);
     timer=setTimeout(()=>stop('INSTALL_UNCONFIRMED'),30000);
     return;
    }
    if(data.status==='prepared'&&!committed){
     try{
      if(registration.installing||registration.waiting!==worker||service.controller!==previous)throw Error('CANDIDATE_CHANGED');
      if(navigator.onLine===false)throw Error('OFFLINE');
      assertReady();
      committed=true;
      clearTimeout(timer);
      // After authorizing the switch, an absent reply is no proof of refusal.
      // Keep the application paused and observe the actual controller.
      showSwitch('Pliki sprawdzone. Przełączanie wersji…');
      timer=setTimeout(()=>showSwitch('Pliki sprawdzone. Oczekiwanie na przełączenie…'),12000);
      channel.port1.postMessage({nonce,version,confirm:true});
     }catch(error){stop(error.code||error.message);}
    }
    changed();
   };
   try{worker.postMessage({type:'ACTIVATE_STATIC_SHELL',protocol,version,nonce,progress:true},[channel.port2]);}catch(_){stop('INSTALL_UNCONFIRMED');}
  });
 }
 async function start(){
  const service=window.navigator?.serviceWorker;
  if(started||!service||!window.isSecureContext)return;
  started=true;
  const root=new URL('./',document.baseURI),script=new URL('offline-worker.js',root);
  let registration,checking=false,checkAgain=false,installing=false,candidate=null,dismissed=null,confirmed=false,hideTimer;
  verifiedWaiting=()=>!!candidate&&!installing&&!registration.installing&&registration.waiting===candidate.worker&&
   candidate.worker.state==='installed'&&service.controller?.scriptURL===script.href&&service.controller!==candidate.worker&&candidate.version!==dismissed;
  const watched=new WeakSet(),inspecting=new WeakSet();
  const notice=document.createElement('aside');notice.id='offline-update-notice';notice.hidden=true;
  const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const update=document.createElement('button');update.type='button';update.className='btn';update.textContent='Aktualizuj';
  const later=document.createElement('button');later.type='button';later.className='btn';later.textContent='Później';
  const progress=document.createElement('progress');progress.className='offline-update-progress';progress.setAttribute('aria-label','Postęp aktualizacji');
  notice.append(status,update,later,progress);document.body.appendChild(notice);
  let waitingTimer;
  const show=(message,actions=true)=>{
   clearTimeout(waitingTimer);clearTimeout(hideTimer);progress.hidden=true;
   status.textContent=message;notice.hidden=actions&&!onStart;update.hidden=later.hidden=!actions;
  };
  function waiting(title,since){
   show(title+' · '+Math.floor((Date.now()-since)/1000)+' s',false);
   progress.removeAttribute('value');
   progress.removeAttribute('aria-valuetext');
   progress.hidden=false;
   waitingTimer=setTimeout(()=>waiting(title,since),1000);
  }
  const showFiles=(title,done,total)=>{
   clearTimeout(waitingTimer);
   clearTimeout(hideTimer);
   const label=title+' · '+Math.floor(100*done/total)+'% · '+done+' / '+total+' plików';
   status.textContent=label;progress.max=total;progress.value=done;
   progress.setAttribute('aria-valuetext',label);
   progress.hidden=false;notice.hidden=false;update.hidden=later.hidden=true;
  };
  const busyMessage='Zakończ edycję i wybierz „Wyjdź”, a potem spróbuj ponownie.';
  const messages={
   OTHER_TAB:'Zamknij pozostałe karty Meble-App w tym profilu i spróbuj ponownie.',
   LF_OTHER_APPLICATION_CLIENT:'Zamknij pozostałe karty Meble-App w tym profilu i spróbuj ponownie.',
   UPDATE_SAVE_PENDING:'Aktualizacja czeka na potwierdzenie zapisu lub zakończenie odzyskiwania. Spróbuj po wznowieniu synchronizacji.',
   OFFLINE:'Połącz się z internetem i spróbuj ponownie.',
   CANDIDATE_CHANGED:'Wydanie się zmieniło. Sprawdź ponownie po pobraniu plików.',
   INSTALL_UNCONFIRMED:'Instalator nie potwierdził aktualizacji. Spróbuj ponownie.',
   UPDATE_APP_BUSY:busyMessage,UPDATE_LOGIN_REQUIRED:'Otwórz aplikację i zaloguj się, aby bezpiecznie zainstalować aktualizację.',APP_BUSY:busyMessage,LF_ACTIVE_RAM_PROTECTED:busyMessage,LF_ACTIVE_FORM_PROTECTED:busyMessage
  };
  restoreCandidate=()=>{
   if(installing||!candidate||candidate.version===dismissed)return;
   if(!onStart&&!update.hidden)notice.hidden=true;
   else if(onStart&&notice.hidden)show('Nowa wersja gotowa.');
  };
  later.addEventListener('click',()=>{dismissed=candidate?.version;notice.hidden=true;notifyStartup();});
  update.addEventListener('click',async()=>{
   if(!onStart||installing||!candidate)return;
   if(navigator.onLine===false){show(messages.OFFLINE);return;}
   const target=candidate;
   if(target.protocol!==protocol||typeof FC.applicationStartup?.prepareClientUpdate!=='function'){
    show('Zakończ pracę, zamknij karty Meble-App i ponownie otwórz aplikację.',false);
    return;
   }
   installing=true;
   const body=document.body,wasInert=body.inert;
   body.inert=true;
   const since=Date.now();
   waiting('Sprawdzam zapis i synchronizację',since);
   let reloading=false,marked=false;
   try{
    await FC.applicationStartup.prepareClientUpdate(async assertReady=>{
     assertReady();
     if(registration.installing||target.worker!==registration.waiting||service.controller?.scriptURL!==script.href)throw Error('CANDIDATE_CHANGED');
     window.sessionStorage.setItem(marker,target.version);marked=true;
     waiting('Czekam na potwierdzenie instalatora',since);
     await activate({...target,registration,service},assertReady,
      (done,total)=>showFiles('Sprawdzanie pakietu',done,total),
      message=>waiting(message,since));
     show('Otwieranie nowej wersji…',false);
     const leaving=new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true}));
     reloading=true;
     try{window.location.reload();}
     catch(_){show('Nowa wersja jest gotowa. Odśwież tę kartę Meble-App, aby ją otworzyć.',false);}
     await leaving;
    },()=>waiting('Sprawdzam pozostałe karty aplikacji',since));
   }catch(error){
    if(marked&&!reloading)try{window.sessionStorage.removeItem(marker);}catch(_){}
    show(messages[error?.code||error?.message]||'Nie udało się przełączyć wersji. Sprawdź aktualizację ponownie.');
   }finally{
    if(!reloading){installing=false;body.inert=wasInert;}
   }
  });
  async function inspect(){
   const worker=registration?.waiting;
   if(installing||registration?.installing||!worker||worker.scriptURL!==script.href||registration.scope!==root.href||
      inspecting.has(worker)||candidate?.worker===worker)return;
   inspecting.add(worker);
   let displayedProgress=false;
   const result=await rpc(worker,{type:'VERIFY_STATIC_SHELL',activation:true},data=>{
    if(!installing&&!candidate&&registration.waiting===worker&&!registration.installing&&dismissed!==data.version){
     displayedProgress=true;showFiles('Sprawdzanie gotowej aktualizacji',data.verified,data.total);
    }
   });
   inspecting.delete(worker);
   if(displayedProgress&&!installing&&!candidate&&!registration.installing&&(!registration.waiting||registration.waiting===worker))notice.hidden=true;
   if(installing||registration.installing||result?.complete!==true||!validVersion(result.version)||registration.waiting!==worker)return;
   const previous=candidate?.version;
   candidate={worker,version:result.version,protocol:result.activationProtocol};
   worker.addEventListener('statechange',()=>{if(candidate?.worker===worker)notifyStartup();},{once:true});
   notifyStartup();
   if(previous!==result.version&&dismissed!==result.version){
    show('Nowa wersja gotowa.');
   }
  }
  async function confirmInstalled(){
   if(confirmed)return;
   try{
    const expected=window.sessionStorage.getItem(marker),active=service.controller;
    if(!validVersion(expected)||active?.scriptURL!==script.href)return;
    const canShow=()=>!candidate&&!installing&&!registration?.waiting&&!registration?.installing&&active===service.controller;
    let displayedProgress=false;
    const result=await rpc(active,{type:'VERIFY_STATIC_SHELL'},data=>{
     if(data.version===expected&&canShow()){
      displayedProgress=true;showFiles('Sprawdzanie uruchomionej wersji',data.verified,data.total);
     }
    });
    if(displayedProgress&&canShow())notice.hidden=true;
    if(result?.complete!==true||result.version!==expected||active!==service.controller)return;
    window.sessionStorage.removeItem(marker);confirmed=true;
    if(canShow()){
     show('Aplikacja zaktualizowana.',false);
     hideTimer=setTimeout(()=>{notice.hidden=true;},5000);
    }
   }catch(_){}
  }
  function watch(){
   const worker=registration.installing;
   if(!worker||watched.has(worker)||worker.scriptURL!==script.href)return;
   watched.add(worker);
   candidate=null;
   notifyStartup();
   if(!installing)notice.hidden=true;
   const channel=new MessageChannel();
   let previous,shown=false;
   const changed=()=>{
    if(worker.state!=='installed'&&worker.state!=='redundant')return;
    channel.port1.close();
    worker.removeEventListener('statechange',changed);
    if(shown&&!installing&&!progress.hidden)notice.hidden=true;
    if(worker.state==='installed')void inspect();
   };
   worker.addEventListener('statechange',changed);
   if(service.controller?.scriptURL!==script.href||registration.scope!==root.href){channel.port1.close();return;}
   channel.port1.onmessage=({data})=>{
    if(installing||candidate||registration.installing!==worker||data?.type!=='STATIC_SHELL_INSTALL_PROGRESS'
      ||data.protocol!==protocol||!validVersion(data.version))return;
    const {phase,total,processed,verified}=data;
    if(!['install','verify'].includes(phase)||![total,processed,verified].every(Number.isSafeInteger)
      ||total<1||processed<0||processed>total||verified<0||verified>total
      ||(phase==='verify'&&processed!==total))return;
    if(previous&&(data.version!==previous.version||total!==previous.total||processed<previous.processed
      ||verified<previous.verified||(previous.phase==='verify'&&phase==='install')))return;
    previous=data;shown=true;
    const done=phase==='install'?processed:verified;
    const title=phase==='install'?'Przygotowywanie plików':'Weryfikacja pobranych plików';
    showFiles(title,done,total);
   };
   try{worker.postMessage({type:'OBSERVE_STATIC_SHELL_INSTALL'},[channel.port2]);}
   catch(_){channel.port1.close();}
  }
  async function check(){
   if(installing||navigator.onLine===false)return;
   if(checking){checkAgain=true;return;}
   checking=true;
   try{
    if(!registration){
     registration=await service.register(script,{scope:root.pathname,updateViaCache:'none'});
     registration.addEventListener('updatefound',watch);watch();
    }
    await registration.update();await inspect();
   }catch(_){/* Offline/failed install keeps the previous verified shell. */}
   finally{
    checking=false;
    if(checkAgain){checkAgain=false;void check();}
   }
  }
  window.addEventListener('online',check);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void check();});
  await Promise.all([confirmInstalled(),check()]);
 }
 FC.offlineUpdate={start,observeStartupUpdate(listener){startupListener=listener;notifyStartup();},
  workspaceChanged(atStart){if(onStart!==atStart){onStart=atStart;restoreCandidate();}}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>void start(),{once:true});else void start();
})();
