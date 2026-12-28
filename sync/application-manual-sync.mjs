import {safeError} from './local-first-values.mjs';
export function installManualSync({window:w,getSync,boundary,assertAccess,reconnect,onResult,cloudAvailable=()=>true}){
 const button=w.document.getElementById('main-sync');if(!button)return {close(){}};
 const localStatus=w.document.getElementById('main-local-sync-status');
 let active=true,pending=null;
 function report(ok){try{onResult?.(ok);}catch(_){/* Diagnostics cannot change the sync outcome. */}}
 const state=value=>{
  if(!active)return;
  button.dataset.syncState=value;
  button.title=value==='offline'?'Praca na kopii lokalnej. Zapisy czekają na potwierdzenie w chmurze.':'';
  button.setAttribute('aria-busy',String(value==='busy'));button.disabled=value==='busy';
  const text=cloudAvailable()?'':'LOKALNY';
  if(localStatus&&localStatus.textContent!==text)localStatus.textContent=text;
 };
 const enabled=()=>!!getSync()||!!reconnect&&w.navigator.onLine!==false;
 const reset=()=>{if(!pending){state(cloudAvailable()?'idle':'offline');button.disabled=!enabled();}};
 reset();
 async function run(){
  if(pending)return pending;
  pending=(async()=>{
   state('busy');
   const finish=w.FC.buttonWork?.begin(button,'Synchronizacja…');
   try{
    await boundary.whenIdle();assertAccess();
    if(reconnect)await reconnect();
    const sync=getSync();if(!sync)throw Error('LF_SYNC_NOT_READY');
    const result=await sync.flush({refreshRegistry:true});assertAccess();if(!active)return;
    if(result.ok!==true)throw Object.assign(Error(result.code||'LF_SYNC_UNCONFIRMED'),result);
    state('success');report(true);
   }catch(error){
    if(!active)return;state('error');report(false);
    const code=safeError(error).code;
    const stages={list:'rejestr',register:'rejestracja',contact:'kontakt',quote:'wyceny',project:'projekt',fence:'archiwizacja',plan:'plan usunięcia',incoming:'odbiór',checkpoint:'zapis',refresh:'odświeżenie'};
    const detail=code==='LF_PROJECT_DISCOVERY_UNCONFIRMED'&&Object.hasOwn(stages,error.step)&&
     (/^(LF_|CLOUD_|GLOBAL_)[A-Z0-9_]{1,80}$/.test(error.detail)||['permission-denied','unauthenticated','failed-precondition','unavailable','aborted','deadline-exceeded','resource-exhausted','DataCloneError','QuotaExceededError','TypeError','SyntaxError','ConstraintError'].includes(error.detail))?
     ' ('+stages[error.step]+' · '+error.detail+')':'';
    w.FC.infoBox?.open({title:'Synchronizacja wstrzymana',message:'Zachowano dane. '+code+detail,okOnly:true});
   }
   finally{finish?.();button.setAttribute('aria-busy','false');}
  })().finally(()=>{pending=null;});return pending;
 }
 button.addEventListener('click',run);
 for(const event of ['offline','online','meble-sync-unconfirmed'])w.addEventListener(event,reset);
 return {reset,observe(value){if(!pending&&!cloudAvailable())reset();else if(!pending&&value.ok&&button.dataset.syncState==='offline')reset();},
  close(){active=false;button.removeEventListener('click',run);for(const event of ['offline','online','meble-sync-unconfirmed'])w.removeEventListener(event,reset);if(localStatus)localStatus.textContent='';button.disabled=true;button.title='';button.dataset.syncState='idle';}};
}
