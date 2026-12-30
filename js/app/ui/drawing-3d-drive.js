// Read one private Drive file. A Firebase session alone does not grant Drive access.
(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const file='1GWijjsP-UenSGQ5NOhj4p0zRGa4ajFPN',folder='12Q9oEOn35uG2gN9q-PjRHt2DbzEK66lc';
  const endpoint='https://www.googleapis.com/drive/v3/files/'+file;
  const day=24*60*60*1000;
  const checkKey='assets/decors/drive-checked-v1';
  const listeners=new Set();
  let active,pickerLibrary;
  function notify(updated=false){
    if(active?.notice)active.notice.textContent=active.message;
    for(const fn of listeners)try{fn(updated);}catch(_){ /* Optional preview. */ }
  }
  function loadPicker(){
    if(root.google?.picker)return Promise.resolve(root.google.picker);
    if(!pickerLibrary)pickerLibrary=new Promise((resolve,reject)=>{
      const timer=root.setTimeout(reject,20000);
      const load=()=>root.gapi.load('picker',{callback:()=>{root.clearTimeout(timer);resolve(root.google.picker);},onerror:reject});
      if(root.gapi?.load)return load();
      const script=root.document.createElement('script');
      script.src='https://apis.google.com/js/api.js';
      script.onload=load;script.onerror=reject;root.document.head.appendChild(script);
    }).catch(()=>{pickerLibrary=null;throw Error('picker');});
    return pickerLibrary;
  }
  async function pick(session,token){
    const p=await loadPicker();
    session.check();
    return new Promise((resolve,reject)=>{
      const view=new p.DocsView(p.ViewId.DOCS).setFileIds(file);
      function finish(ok){
        session.dismiss=null;
        picker.dispose();
        if(ok)resolve();else reject(Error('cancel'));
      }
      const picker=new p.PickerBuilder().setAppId('447820686604').setOAuthToken(token)
        .setOrigin(root.location.origin).setTitle('Meble-App · Wybierz Próbnik offline.html')
        .enableFeature(p.Feature.NAV_HIDDEN).addView(view)
        .setCallback(data=>{
          if(data.action===p.Action.CANCEL)finish(false);
          if(data.action===p.Action.PICKED)finish(data.docs?.length===1&&data.docs[0].id===file);
        }).build();
      session.dismiss=()=>finish(false);
      picker.setVisible(true);
    });
  }
  async function read(session,token,media=false){
    session.check();
    const controller=new AbortController();
    session.controller=controller;
    const timer=root.setTimeout(()=>controller.abort(),media?120000:20000);
    try{
      const query=media?'alt=media':'fields=id,name,mimeType,parents,size,trashed,sha256Checksum';
      const response=await root.fetch(endpoint+'?'+query,{method:'GET',cache:'no-store',credentials:'omit',
        headers:{Authorization:'Bearer '+token},signal:controller.signal,referrerPolicy:'no-referrer'});
      if(response.status===403&&!media){
        const body=await response.json().catch(()=>null);
        if(body?.error?.errors?.some(item=>item.reason==='appNotAuthorizedToFile'))throw Error('404');
      }
      if(!response.ok)throw Error(String(response.status));
      return await (media?response.blob():response.json());
    }finally{root.clearTimeout(timer);session.controller=null;}
  }
  async function sync(session,interactive){
    const api=FC.drawing3dDecor;
    let token=await session.access(false);
    if(interactive&&(!token||session.reconnect))token=await session.access(true);
    session.check();
    if(!token)throw Error('auth');
    session.reconnect=false;
    let meta;
    try{meta=await read(session,token);}
    catch(error){
      if(error.message!=='404'||!(interactive||session.setup))throw error;
      await pick(session,token);
      meta=await read(session,token);
    }
    session.check();
    const hash=meta.sha256Checksum,size=Number(meta.size);
    if(meta.id!==file||meta.name!=='Próbnik offline.html'||meta.trashed!==false||meta.mimeType!=='text/html'||
      meta.parents?.length!==1||meta.parents[0]!==folder||!Number.isSafeInteger(size)||size<=0||size>48000000||
      !/^[a-f0-9]{64}$/.test(hash))throw Error('invalid');
    if(await api.current(hash)){
      const temporary=(await api.open())?.images;
      return {hash,message:temporary?'Próbnik dostępny do zamknięcia strony.':'Próbnik aktualny.'};
    }
    session.message='Pobieranie próbnika z Dysku Google…';notify();
    const blob=await read(session,token,true);
    if(blob.size!==size)throw Error('invalid');
    session.check();
    const saved=await api.installDrive(blob,hash,session.check);
    return {hash,updated:true,message:saved?'Próbnik aktualny. Dostępny offline.':'Próbnik dostępny do zamknięcia strony.'};
  }
  function remaining(checked){
    const age=Date.now()-checked;
    return checked>0&&age>=0&&age<day?day-age:0;
  }
  async function checkBook(session,interactive){
    const api=FC.drawing3dDecor;
    session.check();
    if(!interactive){
      // The marker belongs to this exact local revision. An incomplete book
      // must still be repaired even if it was checked earlier today.
      const book=await api.open();
      if(book?.cache){
        let checked;
        try{
          const stamp=await book.cache.match(checkKey);
          if(stamp)checked=Number(await stamp.text());
        }catch(_){ /* No usable marker. */ }
        if(remaining(checked)&&await api.current(book.hash)){
          session.checked=checked;
          return {message:'Próbnik aktualny.'};
        }
      }
    }
    const result=await sync(session,interactive);
    session.check();
    session.checked=Date.now();
    // Never persist a failed attempt, a credential or an account identifier.
    try{
      const book=await api.open();
      session.check();
      if(book?.cache&&book.hash===result.hash)await book.cache.put(checkKey,new Response(String(session.checked)));
    }catch(_){ /* Use the session timestamp when browser storage is full. */ }
    return result;
  }
  function run(interactive=false){
    const session=active;
    if(!session||session.busy||(!interactive&&remaining(session.checked)))return;
    if(root.navigator.onLine===false){
      session.message='Offline. Aktualizacja po powrocie sieci.';notify();return;
    }
    session.busy=true;
    session.message='Sprawdzanie próbnika…';notify();
    // Serialize the automatic read and marker update across tabs. Keep manual
    // authorization in the click stack so the Google popup is not blocked.
    const check=()=>checkBook(session,interactive);
    const pending=!interactive&&root.navigator.locks?.request
      ?root.navigator.locks.request('meble-decor-daily-check',check):check();
    return pending.then(result=>{
      session.check();
      session.failedAt=0;
      session.message=result.message;
      return result.updated;
    }).catch(error=>{
      session.failedAt=remaining(session.checked)?0:Date.now();
      const code=error?.message;
      session.reconnect=['401','403','auth'].includes(code);
      session.message=session.reconnect?'Potwierdź dostęp do Dysku Google.':
        code==='404'||code==='cancel'?'Połącz Dysk i wybierz „Próbnik offline.html” z Meble-App.':
        'Nie udało się zaktualizować próbnika. Sprawdź połączenie i plik na Dysku.';
    }).then(updated=>{
      session.busy=false;session.setup=false;
      if(session===active){
        root.clearTimeout(session.timer);
        session.timer=root.setTimeout(checkVisible,remaining(session.checked)||day);
        notify(!!updated);
      }
    });
  }
  function stop(){
    const old=active;active=null;
    if(!old)return;
    root.clearTimeout(old.timer);
    old.notice?.remove();
    old.controller?.abort();old.dismiss?.();
    if(old.own)void old.own.close().catch(()=>{});
    notify();
  }
  function start(auth,uid,assert){
    stop();
    if(root.location?.origin!=='https://mebleszek.github.io'||root.FC_AUTH_TEST_OPTIONS?.target!=='live-auth')return;
    const session={checked:0,busy:false,message:'',
      check(){if(session!==active)throw Error('closed');assert();},
      async access(renew){
        session.check();
        if(auth)return auth.decorAccess(uid,renew);
        // Trusted offline devices have no Firebase login. Only a user gesture can
        // request a separate, in-memory Google session for this same local owner.
        if(!renew&&!session.own)return null;
        if(!session.own){
          const own=await FC.cloudAuth.create({...root.FC_AUTH_TEST_OPTIONS,sessionOnly:true,appName:'meble-decor-only'});
          if(session!==active){await own.close();return null;}
          session.own=own;
        }
        session.check();
        if(renew&&!(await session.own.signInGoogle()).ok)return null;
        session.check();
        return session.own.decorAccess(uid);
      }
    };
    // The setup link opens the file selection only after normal app login.
    // It never initiates login, and never accepts file IDs from the URL.
    if(root.location.hash==='#polacz-probnik'){
      session.setup=true;
      session.notice=root.document.createElement('span');
      session.notice.setAttribute('role','status');
      root.document.getElementById('main-auth-bar')?.append(session.notice);
    }
    active=session;
    return run();
  }
  function checkVisible(){
    if(active&&!root.document.hidden&&!remaining(active.failedAt))void run();
  }
  root.addEventListener?.('online',()=>void run());
  root.document?.addEventListener?.('visibilitychange',checkVisible);
  FC.decorDrive={start,stop,connect:()=>run(true),
    status:()=>active&&({busy:active.busy,message:active.message}),
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
  };
})(window);
