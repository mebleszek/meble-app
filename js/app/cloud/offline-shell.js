// Public static resources only. No token, Auth state, business data or RPC cache.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  // A newer catalog can prevent an older client from reaching the business
  // updater. Stage the public package while the login screen is still usable.
  // Never take over an open tab, even on a failed or incomplete startup.
  async function checkInstalledRelease(){
    const service=navigator.serviceWorker,worker=service?.controller;
    if(!worker||!window.isSecureContext||navigator.onLine===false)return;
    const scope=new URL('./',document.baseURI);
    if(worker.scriptURL!==new URL('offline-worker.js',scope).href)return;
    const registration=await service.getRegistration(scope.href);
    if(registration?.scope!==scope.href||registration.active!==worker||service.controller!==worker||
       registration.installing||registration.waiting||navigator.onLine===false)return;
    await registration.update();
  }
  // Network failures must never delay local access or invalidate a good shell.
  void checkInstalledRelease().catch(()=>{});
  function firstActivation(registration,script){
    return new Promise((resolve,reject)=>{
      let installing;
      const timeout=setTimeout(()=>finish('OFFLINE_SHELL_UNCONFIRMED'),180000);
      function finish(code){
        clearTimeout(timeout);
        registration.removeEventListener('updatefound',inspect);
        installing?.removeEventListener('statechange',inspect);
        if(code)reject(Error(code));else resolve();
      }
      function inspect(){
        const candidate=registration.installing||registration.waiting||registration.active;
        if(candidate&&candidate!==installing){
          installing?.removeEventListener('statechange',inspect);
          installing=candidate;
          installing.addEventListener('statechange',inspect);
        }
        if(installing&&installing.scriptURL!==script.href)return finish('OFFLINE_SHELL_UNCONFIRMED');
        if(installing?.state==='redundant')return finish('OFFLINE_SHELL_INSTALL_FAILED');
        if(registration.active?.state==='activated')finish();
      }
      registration.addEventListener('updatefound',inspect);
      inspect();
    });
  }
  FC.offlineShell={async prepare({startup=false}={}){
    if(!navigator.serviceWorker||!window.isSecureContext)throw Error('OFFLINE_SHELL_UNAVAILABLE');
    const script=new URL('offline-worker.js',document.baseURI),scope=new URL('./',document.baseURI);
    let existing=await navigator.serviceWorker.getRegistration?.(scope.href);
    if(navigator.onLine===false){if(!existing?.active)throw Error('OFFLINE_SHELL_UNCONFIRMED');}
    else{
      const registered=existing||await navigator.serviceWorker.register(script,{scope:scope.pathname,updateViaCache:'none'});
      if(registered&&registered.scope!==scope.href)throw Error('OFFLINE_SHELL_UNCONFIRMED');
      existing=registered;
      if(registered&&!registered.active){
        await firstActivation(registered,script);
      }
    }
    let deadline;const registration=existing||await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('OFFLINE_SHELL_UNCONFIRMED')),30000);})]).finally(()=>clearTimeout(deadline)),worker=registration.active;
    if(!worker||registration.scope!==scope.href||worker.scriptURL!==script.href)throw Error('OFFLINE_SHELL_UNCONFIRMED');
    // Installation verifies the entire package before activation. On a
    // controlled startup check the entry point; fetch still verifies every
    // served file. Trust enrollment and update verification stay exhaustive.
    const controlledStartup=startup&&navigator.serviceWorker.controller===worker&&worker.state==='activated';
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('OFFLINE_SHELL_UNCONFIRMED'));},30000);
      channel.port1.onmessage=event=>{
        clearTimeout(timer);channel.port1.close();
        const valid=controlledStartup?event.data?.ready===true&&navigator.serviceWorker.controller===worker:event.data?.complete===true;
        if(valid&&/^[a-f0-9]{64}$/.test(event.data.version||''))resolve(event.data);
        else reject(Error('OFFLINE_SHELL_INCOMPLETE'));
      };
      worker.postMessage({type:controlledStartup?'CHECK_ACTIVE_STATIC_SHELL':'VERIFY_STATIC_SHELL'},[channel.port2]);
    });
  }};
})();
