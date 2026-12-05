// js/app/bootstrap/reload-restore.js
// Session-scoped reload/scroll restore helper. Loaded before js/app.js.
(function(){
  'use strict';
  try{
    const root = window;
    root.FC = root.FC || {};
    const KEY = root.FC.applicationRegistry?.id==='p0b-rooms-v1'?'fc_p0b_rooms_reload_restore_v1':'fc_reload_restore_v1';
    let pendingSnapshot = null;
    let offlineDrawingView = null;

    function sessionGetRaw(key){
      try{
        const sessionApi = root.FC && root.FC.storage && root.FC.storage.session;
        if(sessionApi && typeof sessionApi.getRaw === 'function') return sessionApi.getRaw(key);
      }catch(_){ }
      try{ return sessionStorage.getItem(key); }catch(_){ return null; }
    }

    function sessionSetJSON(key, value){
      try{
        const sessionApi = root.FC && root.FC.storage && root.FC.storage.session;
        if(sessionApi && typeof sessionApi.setJSON === 'function'){
          sessionApi.setJSON(key, value);
          return;
        }
      }catch(_){ }
      try{ sessionStorage.setItem(key, JSON.stringify(value)); }catch(_){ }
    }

    function sessionRemove(key){
      try{
        const sessionApi = root.FC && root.FC.storage && root.FC.storage.session;
        if(sessionApi && typeof sessionApi.remove === 'function'){
          sessionApi.remove(key);
          return;
        }
      }catch(_){ }
      try{ sessionStorage.removeItem(key); }catch(_){ }
    }

    function read(){
      try{
        const raw = sessionGetRaw(KEY);
        if(!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
      }catch(_){ return null; }
    }

    function clear(){
      sessionRemove(KEY);
    }

    function getCurrentUiState(){
      try{
        if(root.FC && root.FC.uiState && typeof root.FC.uiState.get === 'function'){
          return root.FC.uiState.get();
        }
      }catch(_){ }
      try{
        if(typeof root.uiState !== 'undefined') return root.uiState;
      }catch(_){ }
      return null;
    }

    function persist(){
      try{
        const snapshotState = getCurrentUiState();
        if(!(snapshotState && typeof snapshotState === 'object')) return;
        const payload = {
          savedAt: Date.now(),
          uiState: snapshotState,
          scrollY: (()=> {
            try{ return typeof root.scrollY === 'number' ? Math.max(0, Math.round(root.scrollY)) : 0; }catch(_){ return 0; }
          })(),
        };
        sessionSetJSON(KEY, payload);
      }catch(_){ }
    }

    function applySnapshot(){
      const snapshot = read();
      if(!(snapshot && snapshot.uiState && typeof snapshot.uiState === 'object')) return null;
      clear();
      const state = snapshot.uiState;
      const localStart=root.FC.applicationStartup?.prefersLocalStart?.()===true;
      if(root.FC.applicationRegistry?.id==='p0b-rooms-v1'
        && (localStart || root.navigator?.onLine===false && state.activeTab==='rysunek')
        && root.__FC_MAIN_ACCESS__?.isLoading?.()===true && state.entry==='app'
        && root.localStorage.getItem('fc_edit_session_v1')===null){
        // A saved room view is restored only once its local editor is proved.
        // Let business boot keep the neutral view from the verified image.
        if(state.activeTab==='rysunek' && root.performance?.getEntriesByType?.('navigation')[0]?.type==='reload') offlineDrawingView = state;
        return null;
      }
      pendingSnapshot = snapshot;
      return snapshot;
    }

    function takeOfflineDrawing(rows){
      const requested = offlineDrawingView;
      offlineDrawingView = null;
      if(!requested?.roomType || !requested.currentInvestorId || rows?.fc_edit_session_v1!==null) return null;
      let saved;
      try{ saved = JSON.parse(rows.fc_ui_v1); }catch(_){ return null; }
      return saved?.entry==='app' && saved.activeTab==='rysunek' && saved.roomType===requested.roomType
        && saved.currentInvestorId===requested.currentInvestorId && rows.fc_current_project_id_v1===requested.roomType
        && rows.fc_current_investor_v1===requested.currentInvestorId ? requested.roomType : null;
    }

    function restoreScroll(){
      const snapshot = pendingSnapshot && typeof pendingSnapshot === 'object' ? pendingSnapshot : null;
      pendingSnapshot = null;
      if(!snapshot) return;
      const targetY = Math.max(0, Math.round(Number(snapshot.scrollY) || 0));
      const apply = ()=> {
        try{ root.scrollTo(0, targetY); }catch(_){ }
      };
      [0, 16, 48, 120, 240, 420].forEach((delay)=> {
        try{
          if(delay === 0 && typeof root.requestAnimationFrame === 'function') root.requestAnimationFrame(()=> root.requestAnimationFrame(apply));
          else root.setTimeout(apply, delay);
        }catch(_){
          try{ setTimeout(apply, delay); }catch(__){ }
        }
      });
    }

    root.FC.reloadRestore = Object.assign(root.FC.reloadRestore || {}, {
      key: KEY,
      read,
      clear,
      persist,
      applySnapshot,
      takeOfflineDrawing,
      restoreScroll,
    });

    try{
      if(typeof root.addEventListener === 'function'){
        root.addEventListener('pagehide', persist, { capture:true });
        root.addEventListener('beforeunload', persist, { capture:true });
      }
    }catch(_){ }
  }catch(_){ }
})();
