// Normal business startup hook. Public deployment remains LIVE_BLOCKED.
(function(){
 'use strict';const fc=window.FC=window.FC||{};let configuration=null,runtime=null,starting=null,boot=null,lastContext=null,connectionsActive=null,boundLease=null,refreshing=null,lastError=null,lastLocation=null,stage='idle';
 // Diagnostic vocabulary is closed: never retain raw messages, stacks, IDs or payloads.
 const diagnosticCodes=new Set(`
  LF_QUOTE_ROOM_SCOPE_REQUIRED LF_ROOM_PROJECT_CONTEXT_PROTECTED LF_ROOM_PROJECT_DUPLICATE LF_ROOM_PROJECT_FOREIGN_DATA LF_ROOM_PROJECT_NAME_DUPLICATE LF_ROOM_PROJECT_NAME_REQUIRED LF_ROOM_PROJECT_SCOPE_REQUIRED LF_ROOM_PROJECT_STATUS_UNCONFIRMED LF_ROOM_PROJECT_WRITE_UNCONFIRMED
  LF_FIRST_CATALOG_BASE_CHANGED LF_FIRST_CATALOG_ONLINE_REQUIRED LF_FIRST_CATALOG_SOURCE_CHANGED LF_LOCAL_DELETION_SYNC_REQUIRED LF_P0B_CONTACT_NOT_FOUND LF_PROJECT_BASE_INCOMPLETE LF_PROJECT_RECOVERY_CONFLICT LF_PROJECT_RECOVERY_PENDING LF_PROJECT_RECOVERY_SOURCE_CHANGED LF_PROJECT_RECOVERY_UNCONFIRMED LF_QUOTE_ROOM_LEDGER_REQUIRED LF_ROOM_BATCH_INVALID LF_ROOM_COPY_BASE_UNCONFIRMED LF_ROOM_COPY_SCOPE_UNCONFIRMED LF_ROOM_PROJECT_METADATA_INVALID LF_ROOM_PROJECT_REMOVED
  LF_PROJECT_DISCOVERY_UNCONFIRMED LF_P0B_REGISTRY_REQUIRED LF_P0B_SCOPE_RETIRED LF_P0B_LEGACY_SCOPE_REFUSED LF_P0B_CONTACT_INVALID LF_P0B_CONTACT_CONFLICT LF_P0B_CONTACT_PROJECT_SCOPE_REFUSED
  LF_P0B_DELETION_RECOVERY_REQUIRED LF_P0B_ACK_UNCONFIRMED LF_P0B_EDITOR_CONFLICT LF_P0B_NEW_PROJECT_REQUIRED LF_P0B_NEW_PROJECT_SOURCE_CHANGED LF_P0B_INVESTOR_DELETED LF_P0B_PROJECT_CONFLICT
  LF_P0B_BINDING_UNCONFIRMED LF_P0B_PIN_INCORRECT LF_P0B_PIN_CONFLICT LF_P0B_DELETE_CONFLICT LF_P0B_LOCAL_INVENTORY_REQUIRED
  LF_LOCAL_RESET_INVALID LF_LOCAL_RESET_INTERRUPTED LF_LOCAL_RESET_UNCONFIRMED LF_LOCAL_MODE_REQUIRED LF_LOCAL_SYNC_NOT_AUTHORIZED
  LF_ACK_UNRESOLVED LF_ACTIVATION_EXPIRED LF_ACTIVATION_RECEIPT_CHANGED LF_ACTIVE_FORM_PROTECTED LF_ACTIVE_RAM_PROTECTED
  LF_APPLICATION_ACCESS_UNCONFIRMED LF_APPLICATION_ACTIVATION_REQUIRED LF_APPLICATION_ALREADY_INITIALIZED LF_APPLICATION_ALREADY_INSTALLED LF_APPLICATION_AUTH_CONFIGURATION_REQUIRED
  LF_APPLICATION_AUTH_REQUIRED LF_APPLICATION_BUSY LF_APPLICATION_CLEAR_REFUSED LF_APPLICATION_CLOSED LF_APPLICATION_CLOSED_OR_OLD_WRITER
  LF_APPLICATION_CONFIGURATION_REFUSED LF_APPLICATION_CONFLICT LF_APPLICATION_CUTOVER_NOT_PROVEN LF_APPLICATION_DEPENDENCIES_REQUIRED LF_APPLICATION_DRAFT_RECOVERY_REQUIRED
  LF_APPLICATION_EDIT_ACTIVE LF_APPLICATION_IMAGE_LOST LF_APPLICATION_INITIALIZATION_REQUIRED LF_APPLICATION_INSTALL_REFUSED LF_APPLICATION_INTEGRITY
  LF_APPLICATION_INVALID LF_APPLICATION_LOCAL_APPLY_NOT_APPROVED LF_APPLICATION_MIGRATION_NOT_APPROVED LF_APPLICATION_NOT_INITIALIZED LF_APPLICATION_OWNER_CHANGED
  LF_APPLICATION_PROJECT_PROFILE_BLOCKED LF_APPLICATION_PROJECT_SCOPE_REQUIRED LF_APPLICATION_RUNTIME_REQUIRED LF_APPLICATION_SAVE_REQUIRED LF_APPLICATION_SAVE_UNCONFIRMED
  LF_APPLICATION_SCOPE_REFUSED LF_APPLICATION_UNCONFIRMED LF_ARCHIVE_RESTORE_PROTOCOL_REQUIRED LF_ASYNC_TRANSACTION_REQUIRED LF_AUTH_CHANGED
  LF_AUTH_INVALID LF_BLOCKER_INVALID LF_BUSINESS_PROJECT_INVALID LF_CHANNEL_CONFLICT LF_CHECKPOINT_DATA_CHANGED
  LF_CLOSED LF_CLOSED_RESULT_UNCONFIRMED LF_CONFLICT LF_DEPENDENCY_REQUIRED LF_DEPLOYMENT_APPROVAL_REQUIRED
  LF_DEPLOYMENT_TARGET_INVALID LF_DRAFT_SESSION_REQUIRED LF_EDITOR_BUSY_OR_HEAD_CHANGED LF_EDITOR_CONFLICT LF_EDITOR_OR_DEPENDENCY_CONFLICT
  LF_EDITOR_RECOVERY_BLOCKED LF_EDITOR_REQUIRED LF_EMULATOR_REQUIRED LF_EXPECTED_REVISION_REQUIRED LF_FACTORY_SOURCE_REQUIRED
  LF_GLOBAL_ALIAS_CONFLICT LF_GLOBAL_CHANNEL_REQUIRED LF_GLOBAL_DEPENDENCIES_STALE LF_GLOBAL_DEPENDENCIES_UNCONFIRMED LF_GLOBAL_DEPENDENCY_INCOMPLETE
  LF_GLOBAL_DEPENDENCY_INTEGRITY LF_HANDOVER_CONFLICT LF_HANDOVER_CONTENT_MISMATCH LF_HANDOVER_PENDING_LOCAL_WORK LF_HANDOVER_UNCERTAIN
  LF_HISTORY_OWNER_REQUIRED LF_IDB_ABORTED LF_IDB_BLOCKED LF_IDB_IDENTITY_OR_LOSS LF_IDB_MISSING_OR_UNAVAILABLE
  LF_IDB_MISSING LF_IDB_OPEN_FAILED LF_CLOUD_RESTORE_REFUSED
  LF_IDB_QUOTA LF_IDB_SCHEMA_OR_CLOSED LF_IDB_TRANSACTION_UNAVAILABLE LF_ID_INVALID LF_INDEPENDENT_OWNER_REQUIRED
  LF_INITIAL_GLOBAL_CONFLICT LF_INITIAL_PROJECT_CONFLICT LF_INSTALLATION_RECEIPT_INVALID LF_INSTALLATION_RECEIPT_LOST LF_INSTALLATION_RECEIPT_UNCONFIRMED
  LF_ISOLATED_STORAGE_REQUIRED LF_LEGACY_BOOT_WRITE_REFUSED LF_LEGACY_MATERIAL_COPY_CONFLICT LF_LIVE_ACCESS_UNCONFIRMED LF_LIVE_IDENTITY_INVALID
  LF_LOCAL_ACK_UNCONFIRMED LF_LOCAL_CONFLICT LF_LOCAL_INTEGRITY LF_LOCAL_PROJECT_NOT_READY LF_MIGRATION_BINDING_INVALID
  LF_MIGRATION_NOT_PROVEN LF_MIGRATION_RECOVERY_UNCONFIRMED LF_OFFLINE LF_OFFLINE_EDITOR_REQUIRED LF_OLD_WRITER_DETECTED
  LF_OLD_WRITER_EXCLUSIVITY_UNPROVEN LF_OLD_WRITER_OR_OWNER_CONFLICT LF_OLD_WRITER_OR_SOURCE_CHANGED LF_ONLINE_INSTALLATION_REQUIRED LF_ONLINE_NEW_PROJECT_REQUIRED
  LF_OPERATION_REUSED LF_OTHER_APPLICATION_CLIENT LF_OWNER_SIGNATURE_INVALID LF_OWNER_TRUST_REQUIRED LF_PREDECESSOR_BASE_CONFLICT
  LF_PREDECESSOR_PENDING LF_PRODUCTION_ACTIVATION_REQUIRED LF_PRODUCTION_MIGRATION_NOT_APPROVED LF_PROJECT_CHANNEL_REQUIRED LF_PROJECT_DEPENDENCY_MISSING
  LF_PROJECT_METADATA_INVALID LF_PROJECT_MUST_BE_RECEIVED LF_PROJECT_OPERATION_CONFLICT LF_PROJECT_OPERATION_PENDING LF_PROJECT_OWNERSHIP_PENDING LF_PROJECT_OWNER_CHANGED LF_PROJECT_READ_CONFLICT
  LF_PROJECT_SCHEMA_BLOCKED LF_QUEUE_CONFLICT LF_RECEIPT_INVALID LF_REMOTE_APPLY_PENDING LF_REMOTE_CONTENT_MISMATCH
  LF_REMOTE_INTEGRITY LF_REMOTE_UNCONFIRMED LF_ROLLBACK_BASE_UNCONFIRMED LF_RULES_CHANGED LF_RULES_CREDENTIAL_REQUIRED
  LF_RULES_IDENTITY_INVALID LF_RULES_UNCONFIRMED LF_SEPARATE_ACTIVATION_REQUIRED LF_SERVER_UNCONFIRMED LF_SOURCE_INTEGRITY
  LF_STALE_REMOTE LF_STARTUP_UNCONFIRMED LF_STORE_CLOSED LF_SYNC_ACCESS_DENIED LF_SYNC_ACCESS_UNCONFIRMED
  LF_SYNC_AUTH_OWNER_MISMATCH LF_TRANSITION_INVALID LF_VALUE_INVALID LF_WRITER_CONTROLLER_UNCONFIRMED LF_WRITER_FENCE_UNCONFIRMED
  GLOBAL_ACCESS_UNCONFIRMED GLOBAL_ALIAS_CONFLICT GLOBAL_ATTEMPT_UNKNOWN GLOBAL_AUTH_CHANGED GLOBAL_BASE_REQUIRED
  GLOBAL_BUNDLE_INCOMPLETE GLOBAL_CLIENT_CLOSED GLOBAL_CONFIRMATION_REQUIRED GLOBAL_DATE_INVALID GLOBAL_DEPENDENCY_MISSING
  GLOBAL_DEPENDENCY_UNAVAILABLE GLOBAL_DIRECTORY_INVALID GLOBAL_DOMAIN_UNSUPPORTED GLOBAL_DUPLICATE_ID GLOBAL_EDIT_SESSION_ACTIVE
  GLOBAL_HASH_INVALID GLOBAL_HASH_UNAVAILABLE GLOBAL_HEAD_INVALID GLOBAL_ID_INVALID GLOBAL_INTEGRITY_INVALID
  GLOBAL_NETWORK_UNCONFIRMED GLOBAL_NOT_FOUND GLOBAL_OWNER_INVALID GLOBAL_PERMISSION_DENIED GLOBAL_PUBLICATION_NOT_OBSERVED
  GLOBAL_READ_CONFLICT GLOBAL_RECORD_CONFLICT GLOBAL_RECORD_INVALID GLOBAL_RECORD_MISSING GLOBAL_RECORD_TOO_LARGE
  GLOBAL_REFERENCE_CONFLICT GLOBAL_REFERENCE_MISSING GLOBAL_REMOTE_UNCONFIRMED GLOBAL_REQUIRED_FIELD GLOBAL_REVISION_CONFLICT
  GLOBAL_REVISION_INVALID GLOBAL_REVISION_MISSING GLOBAL_SCOPE_INVALID GLOBAL_SECRET_FORBIDDEN GLOBAL_SIZE_LIMIT
  GLOBAL_SOURCE_CHANGED GLOBAL_SOURCE_MISSING GLOBAL_SOURCE_UNCONFIRMED GLOBAL_STORAGE_INVALID GLOBAL_STORAGE_UNAVAILABLE
  GLOBAL_UNKNOWN_FIELD GLOBAL_VALUE_INVALID GLOBAL_WRITE_CONFLICT
  AUTH_ACCESS_DENIED AUTH_ACCESS_EXPIRED AUTH_ACCESS_PENDING AUTH_ACCESS_REVOKED AUTH_ACCESS_TIMEOUT
  AUTH_ACCESS_UNCONFIRMED AUTH_ACCOUNT_CHANGED AUTH_AUTHORIZATION_NOT_CONFIGURED AUTH_CONFIG_INVALID AUTH_CONFIG_REQUIRED
  AUTH_GOOGLE_REQUIRED AUTH_INTERACTION_REQUIRED AUTH_PERSISTENCE_UNAVAILABLE AUTH_RELOAD_REQUIRED AUTH_SCRIPT_ABORTED
  AUTH_SCRIPT_EXECUTION AUTH_SCRIPT_NETWORK AUTH_SCRIPT_SOURCE AUTH_SCRIPT_TIMEOUT AUTH_SDK_UNAVAILABLE AUTH_SESSION_UNCONFIRMED
  AUTH_STARTUP_FAILED AUTH_STARTUP_UNCONFIRMED AUTH_STYLE_NETWORK AUTH_STYLE_TIMEOUT
  LOCAL_ACCESS_CANCELLED LOCAL_ACCESS_CHANGED LOCAL_ACCESS_CONSENT_REQUIRED LOCAL_ACCESS_COORDINATION_INVALID LOCAL_ACCESS_COORDINATION_UNAVAILABLE
  LOCAL_ACCESS_DATA_CHANGED LOCAL_ACCESS_INVALID LOCAL_ACCESS_LOCK_REQUIRED LOCAL_ACCESS_OTHER_ACCOUNT LOCAL_ACCESS_PROTECTED
  LOCAL_ACCESS_UNCONFIRMED LOCAL_DATA_UNCLAIMED LOCAL_MANUAL_LOGOUT LOCAL_SESSION_IDLE LOCAL_SESSION_LOCKED
  LOCAL_SESSION_OWNER_REQUIRED LOCAL_SESSION_RESTORED
  EXPORT_COUNT_MISMATCH EXPORT_DEPENDENCY_UNAVAILABLE EXPORT_DUPLICATE_ID EXPORT_INVALID_DATE EXPORT_INVALID_FIELD
  EXPORT_INVALID_GEOMETRY EXPORT_INVALID_ID EXPORT_INVALID_REFERENCE EXPORT_INVESTOR_MISMATCH EXPORT_PCV_OWNER_INVALID
  EXPORT_PCV_ROLE_INVALID EXPORT_PILOT_DATA_REQUIRED EXPORT_REQUIRED_FIELD EXPORT_ROOM_SCOPE_MISMATCH EXPORT_SCHEMA_UNSUPPORTED
  EXPORT_UNSUPPORTED_FIELD EXPORT_UNSUPPORTED_NOTE EXPORT_UNSUPPORTED_STRUCTURE
  CLOUD_ACCESS_REQUIRED CLOUD_ACCESS_UNCONFIRMED CLOUD_APPROVAL_EXPIRED CLOUD_APPROVAL_REQUIRED CLOUD_ATTEMPT_UNKNOWN
  CLOUD_AUTH_CHANGED CLOUD_AUTH_REQUIRED CLOUD_AUTH_UNCONFIRMED CLOUD_BASE_INVALID CLOUD_CHUNK_CONFLICT
  CLOUD_CHUNK_INVALID CLOUD_CLIENT_CLOSED CLOUD_CONFIRMATION_REQUIRED CLOUD_CONTRACT_MISSING CLOUD_CRYPTO_UNAVAILABLE
  CLOUD_DEPENDENCY_UNAVAILABLE CLOUD_EXPORT_DEPENDENCY CLOUD_EXPORT_INVALID CLOUD_EXPORT_REFUSED CLOUD_GOOGLE_REQUIRED
  CLOUD_INTEGRITY_INVALID CLOUD_LIVE_TRANSPORT_DISABLED CLOUD_MANIFEST_INVALID CLOUD_NETWORK_UNCONFIRMED CLOUD_OPERATION_LIMIT
  CLOUD_PERMISSION_DENIED CLOUD_PRIVATE_SESSION_REQUIRED CLOUD_PROJECT_NOT_FOUND CLOUD_PUBLICATION_NOT_OBSERVED CLOUD_READ_CONFLICT
  CLOUD_REMOTE_UNCONFIRMED CLOUD_REVISION_CONFLICT CLOUD_REVISION_INCOMPLETE CLOUD_REVISION_INVALID CLOUD_SCOPE_INVALID
  CLOUD_SIZE_INVALID CLOUD_SOURCE_CHANGED CLOUD_WRITE_CONFLICT
  OFFLINE_SHELL_INCOMPLETE OFFLINE_SHELL_UNAVAILABLE OFFLINE_SHELL_UNCONFIRMED OFFLINE_SHELL_INSTALL_FAILED
  DEVICE_TRUST_AUTH_CHANGED DEVICE_TRUST_BLOCKED DEVICE_TRUST_CONSENT_REQUIRED DEVICE_TRUST_INVALID DEVICE_TRUST_LOGOUT_UNCONFIRMED
  DEVICE_TRUST_MISSING DEVICE_TRUST_ONLINE_APPROVAL_REQUIRED DEVICE_TRUST_OTHER_ACCOUNT DEVICE_TRUST_REVOKED DEVICE_TRUST_STORAGE_UNCONFIRMED
  DEVICE_TRUST_UNAVAILABLE DEVICE_TRUST_UNCONFIRMED
  AbortError QuotaExceededError SecurityError UNRECOGNIZED_ERROR aborted auth/invalid-user-token auth/network-request-failed auth/operation-not-allowed auth/requires-recent-login auth/user-disabled auth/user-token-expired cancelled deadline-exceeded failed-precondition internal permission-denied resource-exhausted unauthenticated unavailable unknown
 `.trim().split(/\s+/));
 const diagnosticStages=new Set(('idle preparing-source source-ready opening-runtime authorizing-cloud binding-runtime checking-installation opening-idb installing-authority initial-global-revision initial-project-revisions ready reconnect-auth reconnect-runtime login-startup checking-local-access loading-business-styles loading-business-scripts starting-business starting-local-first').split(' '));
 let firstError=null,firstReceiveFailure=null,projectTransferBlocked=null,aliasConflict=null,transferStatus='not-started',globalConsistency=null,diagnosing=null;
 const receiveChannels=new Set(['globals','project','contact','quote']);
 const receivePhases=new Set(['read-head','read-body','project-image','apply','refresh']);
 const providerCodes=new Set(['aborted','unavailable','deadline-exceeded','cancelled','failed-precondition','internal','not-found',
  'permission-denied','resource-exhausted','unauthenticated','unknown']);
 async function inspectGlobalConsistency(){
  if(diagnosing)return diagnosing;
  const context=lastContext,source=boot;let expired=false,timer;
  const work=(async()=>{
   if(!fc.globalDataContract)return {status:'BLOCKED',code:'DIAG_CONTEXT_BLOCKED'};
   await import('./global-data-diagnostics.js');
   if(expired)return {status:'BLOCKED',code:'DIAG_TIMEOUT'};
   const {collectGlobalDiagnostics}=await import('../../../sync/local-first-global-diagnostics.mjs');
   if(expired)return {status:'BLOCKED',code:'DIAG_TIMEOUT'};
   return collectGlobalDiagnostics({window,ownerUid:context?.ownerUid,name:configuration?.name,readNative:source?.readNative,release,
    authorize(){
     if(expired||!context||lastContext!==context||boot!==source||context.localAccess?.ownerUid!==context.ownerUid||typeof context.localAccess?.assert!=='function')throw Error();
     context.localAccess.assert();
    }});
  })();
  // Include module loading in a finite observation budget. A late import/result
  // cannot resume data reads or overwrite the report after startup was refused.
  diagnosing=Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>{expired=true;resolve({status:'BLOCKED',code:'DIAG_TIMEOUT'});},12000);})]).then(value=>{
   globalConsistency=value;
   return JSON.parse(JSON.stringify(globalConsistency));
  }).catch(()=>{globalConsistency={status:'BLOCKED',code:'DIAG_READ_BLOCKED'};return {...globalConsistency};}).finally(()=>{expired=true;clearTimeout(timer);diagnosing=null;});
  return diagnosing;
 }
 const diagnosticStage=value=>diagnosticStages.has(value)?value:'unknown';
 function errorCode(error){
  try{const code=typeof error==='string'?error:error?.code||error?.message||error?.name;return diagnosticCodes.has(code)?code:'UNRECOGNIZED_ERROR';}catch(_){return 'UNRECOGNIZED_ERROR';}
 }
 function recordFailure(error,at=stage){
  const code=errorCode(error);
  if(!aliasConflict&&code==='GLOBAL_ALIAS_CONFLICT'){
   const metadata=fc.globalDataContract?.aliasConflictMetadata?.(error)||{domain:'UNKNOWN',keys:[]};
   aliasConflict=Object.freeze({stage:diagnosticStage(at),code,domain:metadata.domain,keys:Object.freeze([...metadata.keys])});
  }
  // A reload requirement is a consequence, never evidence of the first fault.
  const nativeCode=code==='LF_IDB_OPEN_FAILED'&&['AbortError','UnknownError','VersionError','SecurityError','QuotaExceededError'].includes(error?.nativeCode)?error.nativeCode:null;
  if(!firstError&&code!=='AUTH_RELOAD_REQUIRED')firstError=Object.freeze({stage:diagnosticStage(at),code,...(nativeCode?{nativeCode}:{})});
 }
 function diagnosticState(value){
  if(value.cycleComplete===true){
   if(transferStatus!=='blocked')transferStatus=value.ok===true?'cycle-confirmed':'unconfirmed';
   return;
  }
  const failure=value.receiveFailure;
  if((value.code==='resource-exhausted'||failure?.providerCode==='resource-exhausted')&&localAccessReady())delayQuotaRetry();
  if(!firstReceiveFailure&&value.ok===false&&receiveChannels.has(failure?.channel)&&receivePhases.has(failure?.phase)){
   firstReceiveFailure=Object.freeze({stage:diagnosticStage(stage),code:errorCode(value),channel:failure.channel,phase:failure.phase,
    providerCode:providerCodes.has(failure.providerCode)?failure.providerCode:null});
  }
  if(value.projectTransferBlocked===true){
   if(!projectTransferBlocked)projectTransferBlocked=Object.freeze({stage:diagnosticStage(stage),code:errorCode(value)});
   transferStatus='blocked';recordFailure(value);
  }else if(transferStatus!=='blocked'&&stage==='initial-project-revisions')transferStatus=value.ok===true?'cycle-confirmed':'unconfirmed';
  // An expected pre-authority/offline scheduler result is not a startup fault.
  if(value.ok===false&&value.code!=='LF_OFFLINE')recordFailure(value);
 }
 let bootStats=null,localStart=null,localStartMs=null;
 // Presentation follows the original promise, never a second dispatch.
 const pendingButtons=new WeakMap();
 function busyButton(button,label,replaceText=false){
   if(!button?.isConnected||!button.style||pendingButtons.has(button))return ()=>{};
   const style=window.getComputedStyle(button),position=button.style.position;
   const aria=button.getAttribute('aria-busy'),name=button.getAttribute('aria-label');
   const note=document.createElement('span'),icon=document.createElement('i');
   icon.className='work-spin';icon.setAttribute('aria-hidden','true');
   note.className='work-note';note.append(icon);
   const ink=style.color,relative=style.position==='static';
   if(relative)button.style.position='relative';
   button.style.setProperty('--work-ink',ink);
   button.setAttribute('data-working','');button.setAttribute('aria-busy','true');
   button.setAttribute('aria-label',label);
   // A calculation button has a native busy label which is also read by the
   // quotation workflow. Preserve its box even when only the icon fits.
   const caption=replaceText&&!button.children.length?button.textContent:null;
   const width=button.style.width,height=button.style.height;
   if(caption!==null){
     button.style.width=button.offsetWidth+'px';button.style.height=button.offsetHeight+'px';
     button.textContent='';
   }
   button.append(note);
   if(caption!==null||button.clientWidth>=100){
     const text=document.createElement('span');text.textContent=label;note.append(text);
     if(note.scrollWidth>note.clientWidth)text.hidden=true;
   }
   let delay;
   const timer=setTimeout(()=>{
     if(!button.isConnected)return;
     delay=document.createElement('span');delay.className='work-delay';delay.setAttribute('role','status');
     delay.textContent='Operacja trwa dłużej niż zwykle.';
     (button.closest('dialog[open],#main-login')||document.body).append(delay);
   },10000);
   const end=()=>{
     if(pendingButtons.get(button)!==end)return;
     pendingButtons.delete(button);clearTimeout(timer);delay?.remove();note.remove();
     if(caption!==null){
       button.style.width=width;button.style.height=height;
       if(!button.childNodes.length)button.textContent=caption;
     }
     button.removeAttribute('data-working');button.style.removeProperty('--work-ink');
     if(relative&&button.style.position==='relative')button.style.position=position;
     for(const [key,value] of [['aria-busy',aria],['aria-label',name]]){
       if(value===null)button.removeAttribute(key);else button.setAttribute(key,value);
     }
   };
   pendingButtons.set(button,end);return end;
 }
 fc.buttonWork={begin:busyButton,toggle(button,busy,label){
   if(!busy){pendingButtons.get(button)?.();return;}
   if(button.isConnected)busyButton(button,label,true);
   else queueMicrotask(()=>{if(button.disabled)busyButton(button,label,true);});
 },run(button,label,operation){
   if(pendingButtons.has(button))return false;
   const end=busyButton(button,label,true);
   try{
     const result=operation();
     if(result?.then)return Promise.resolve(result).finally(end);
     end();return result;
   }catch(error){end();throw error;}
 }};
 const labels={globals:'Cenniki',project:'Projekty',contact:'Inwestorzy',quote:'Wyceny',
  'loading-business-scripts':'Moduły','authorizing-cloud':'Dostęp','checking-installation':'Profil',
  'opening-idb':'Dane','initial-global-revision':'Cenniki','initial-project-revisions':'Zapisy'};
 function paintSync(label,total,done){
   const root=document.getElementById?.('background-sync'),note=root?.querySelector?.('span');
   if(!note)return;
   const percent=total>0?Math.min(done<total?99:100,Math.round(100*done/total)):null;
   const text=label+(percent===null?'':' '+percent+'%');
   if(note.textContent!==text)note.textContent=text;
   root.hidden=false;
 }
 function hideSync(){const root=document.getElementById?.('background-sync');if(root)root.hidden=true;}
 function countWork(stats,kind,n,visible){
   if(kind==='items'){stats.items=(stats.items||0)+n;stats.completed??=0;}
   else if(kind==='itemDone')stats.completed++;
   else if(kind==='itemKind')stats.section=labels[n]||'Dane';
   else return false;
   if(visible)paintSync(stats.section||'Dane',stats.items>1?stats.items:0,stats.completed);
   return true;
 }
 function observeReconnect(){
  if(document.body?.dataset?.businessState!=='ready'||!prefersLocalStart(lastContext))return;
  const stats={};
  function report(kind,n){if(report.active!==false)countWork(stats,kind,n,true);}
  paintSync('Połączenie');
  let ready;
  connecting=new Promise(resolve=>{ready=resolve;});
  return {report,bound:ready,close(){ready();connecting=null;report.active=false;hideSync();}};
 }
 let selected=null,receiving=false,connecting=null;
 const priority=()=>selected||(localStart?.view.investorsFirst?{contacts:true}:null);
 function dismissLocalStart(ready){
  const current=localStart;localStart=null;
  const choice=current?.view.close();
  if(!receiving)hideSync();
  if(!choice||!ready||!current)return;
  void current.proceed(window,choice,current.assertAccess).catch(()=>{
    if(window.__FC_MAIN_ACCESS__.isValid())fc.infoBox?.open({title:'Nie otwarto widoku',message:'Spróbuj ponownie.',okOnly:true});
  });
 }
 function observeBoot(){
  const stats={catalogMs:0,passes:[],registryMs:0,localMs:0,cloudReadMs:0,checked:0,changed:0,rounds:0};
  stats.uniqueProjects=0;
  stats.repeats={watch:0,flushRunning:0,flushIdle:0,notify:0,online:0,pageshow:0,visible:0,registered:0,forced:0,blocked:0,retry:0,timer:0,coalesced:0,other:0};
  const bucket=()=>({reads:0,ms:0,transactionMs:0,verifyMs:0,queueReadyMs:0,archivesReadyMs:0,queueRows:0,matchingRows:0,archives:0});
  stats.snapshots={before:bucket(),after:bucket()};
  stats.localByChannelMs={globals:0,project:0,contact:0,quote:0};
  bootStats=stats;
  if(localStartMs!=null)stats.localStartMs=localStartMs;
  function snapshot(sample){
    const target=stats.snapshots[sample.step];
    if(!['before','after'].includes(sample.step)||!Object.hasOwn(stats.localByChannelMs,sample.channel))return;
    target.reads++;
    for(const key of Object.keys(target)){
      if(key!=='reads'&&Number.isFinite(sample[key]))target[key]+=sample[key];
    }
    stats.localByChannelMs[sample.channel]+=sample.ms;
  }
  let active=true,pass=null,phase=null,at=Date.now();
  function track(next){
    const now=Date.now(),ms=Math.max(0,now-at);
    if(phase==='catalog')stats.catalogMs+=ms;
    if(phase==='pass')pass.ms=ms;
    at=now;phase=next;stats.phase=next;
  }
  function report(kind,number){
    if(!active)return;
    if(countWork(stats,kind,number,localStart||receiving))return;
    if(kind==='snapshot')return snapshot(number);
    if(kind==='unique'){stats.uniqueProjects++;return;}
    if(kind==='repeat'){
      const cause=typeof number==='string'&&Object.hasOwn(stats.repeats,number)?number:'other';
      stats.repeats[cause]++;
      return;
    }
    if(kind==='begin'){
      track('pass');
      pass={ms:0,projects:0,checked:0,changed:0};
      stats.passes.push(pass);
      stats.total=0;stats.done=0;stats.catalogActive=false;
    }else if(kind==='end')track(null);
    else if(kind==='catalogStart')stats.catalogActive=true;
    else if(kind==='catalogEnd'){stats.catalogActive=false;stats.catalogMs+=number;}
    else if(kind==='batch'){
      stats.rounds++;stats.total=number;stats.done=0;
      if(pass)pass.projects+=number;
    }else if(kind==='processed')stats.done=number;
    else if(kind==='confirmed'||kind==='changed'){
      stats.checked++;if(pass)pass.checked++;
      if(kind==='changed'){stats.changed++;if(pass)pass.changed++;}
    }else if(kind==='registry')stats.registryMs+=number;
    else if(kind==='local')stats.localMs+=number;
    else if(kind==='cloud')stats.cloudReadMs+=number;
  }
  return {report,stage(value){
    if(value==='initial-global-revision'&&phase!=='catalog')track('catalog');
    if(value!=='initial-global-revision'&&phase==='catalog')track(null);
    setStage(value);
  },stop(){track(null);active=false;report.active=false;}};
 }
 function setStage(value){stage=value;if(value==='initial-project-revisions'&&transferStatus==='not-started')transferStatus='checking';}
 const note=error=>{recordFailure(error);lastLocation=String(error?.stack||'').match(/\/(?:sync|js\/app\/cloud)\/[a-z0-9/-]+\.(?:mjs|js):[0-9]+/)?.[0]||null;lastError=/^(?:(?:LF_|GLOBAL_|AUTH_|LOCAL_)[A-Z0-9_]+|auth\/[a-z-]+)$/.test(error?.code||error?.message||'')?(error.code||error.message):'LF_STARTUP_UNCONFIRMED';};
 let release=null,configuring=null,recoveryQuiescent=false,resetPending=false,clientUpdating=false;
 const canResumeCopy=()=>!!configuration&&!boot?.localOnly&&!configuration.firstCatalogSync&&(boot?.restored===true||!!runtime);
 const localAccessReady=()=>canResumeCopy()&&['trusted','desktop'].includes(lastContext?.localAccess?.mode);
 const prefersLocalStart=context=>canResumeCopy()&&(context?.localAccess?.mode==='trusted'||context?.localAccess?.existingCopyOnly===true);
 const temporaryCloudFailure=error=>['resource-exhausted','unavailable','deadline-exceeded'].includes(error?.code||error?.message);
 let quotaOfflineUntil=0,quotaRetry,quotaDelay=0;
 function delayQuotaRetry(){
  if(quotaRetry)return;
  quotaDelay=Math.min(quotaDelay?quotaDelay*2:35000,300000);
  quotaOfflineUntil=Math.max(Date.now()+quotaDelay,connectionsActive?.writer?.quota?.deadline()||0);
  quotaRetry=setTimeout(()=>{quotaRetry=null;if(!document.hidden)reconnect();},quotaOfflineUntil-Date.now()+100);
 }
 async function deployment(){if(release||configuration)return;const slot=window.FC_APPLICATION_RELEASE;if(!slot?.envelope&&!slot?.trustedKeySha256)return;const {verifyApplicationRelease,assertApplicationRelease}=await import('../../../sync/application-release.mjs');release=await verifyApplicationRelease({...slot,origin:new URL('./',document.baseURI).href});const p0b=assertApplicationRelease(release).protocol===3,firstCatalogSync=!p0b&&slot.firstCatalogSync===true;configuration={name:'meble-local-first-v1',localOnly:p0b?false:!firstCatalogSync,firstCatalogSync};}
 function connect(input){return configuration.connections?configuration.connections({...input,release}):import('../../../sync/application-connections.mjs').then(m=>m.createApplicationConnections({window,...input,release,sdk:configuration.sdk}));}
 function demo(){if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('LF_PRODUCTION_ACTIVATION_REQUIRED');}
 fc.applicationStartup={
  configureEmulator(config){demo();if(configuration||!/^meble-lf-test-/.test(config?.name||''))throw Error('LF_APPLICATION_CONFIGURATION_REFUSED');configuration=config;},
  configureReleaseEmulator(config){demo();if(configuration||configuring)throw Error('LF_APPLICATION_CONFIGURATION_REFUSED');configuring=(async()=>{const {verifyApplicationRelease,assertApplicationRelease}=await import('../../../sync/application-release.mjs');const verified=await verifyApplicationRelease({...config,origin:new URL('./',document.baseURI).href});if(assertApplicationRelease(verified).projectId!=='demo-meble-app')throw Error('LF_EMULATOR_REQUIRED');release=verified;configuration=config;})();return configuring;},
  async beforeBusiness(context){
   const {ownerUid}=context;lastContext=context;
   if(configuring)await configuring;await deployment();
   if(localStorage.getItem('meble_application_authority_v1')&&!configuration)throw Error('LF_APPLICATION_RUNTIME_REQUIRED');
   if(context.localAccess?.existingCopyOnly&&!configuration)throw Object.assign(Error('LOCAL_ACCESS_UNCONFIRMED'),{code:'LOCAL_ACCESS_UNCONFIRMED'});
   if(!configuration||runtime||boot){
    if(context.localAccess?.existingCopyOnly&&!canResumeCopy())throw Object.assign(Error('LOCAL_ACCESS_UNCONFIRMED'),{code:'LOCAL_ACCESS_UNCONFIRMED'});
    return;
   }
   stage='preparing-source';
   await import('../cabinet/studio-furniture.js');
   if(configuration.localOnly===true||context.restoreCloudCopy)await import('../project/project-export-contract.js');
   await import('./global-data-contract.js');
   const {prepareApplicationBoot}=await import('../../../sync/application-boot.mjs');
   const restoreCloudCopy=context.restoreCloudCopy?async restore=>{
    if(navigator.onLine===false||context.localAccess?.mode!=='desktop')throw Error('LF_CLOUD_RESTORE_REFUSED');
    for(const file of ['cloud-pilot-contract','firebase-global-transport'])await import('./'+file+'.js');
    const {createGlobalChannel}=await import('../../../sync/local-first-sync.mjs');
    const connections=await connect(context);
    try{
     const globals=createGlobalChannel({...connections,ownerUid,contract:fc.globalDataContract,factory:fc.firebaseGlobalTransport});
     const remote=await globals.read();
     return await restore(remote,globals.guard);
    }finally{await connections.retire().catch(()=>{});}
   }:undefined;
   try{boot=await prepareApplicationBoot({window,ownerUid,name:configuration.name,release,localOnly:configuration.localOnly===true,firstCatalogSync:configuration.firstCatalogSync===true,p0bDemo:configuration.p0bDemo===true,existingCopyOnly:context.localAccess?.existingCopyOnly===true,restoreCloudCopy});stage='source-ready';}catch(error){if((error.code||error.message)==='LF_LOCAL_RESET_INTERRUPTED'){resetPending=true;recoveryQuiescent=true;}note(error);throw error;}
  },
  async showLocalStart(beginAt){
   if(!boot?.restored||!boot.p0bDemo||boot.cloudRestored||boot.localOnly||runtime||localStart
    ||navigator.onLine===false||prefersLocalStart(lastContext)||!localAccessReady())return;
   const access=lastContext.localAccess;
   const assertAccess=()=>{window.__FC_MAIN_ACCESS__.assert();access.assert();};
   const viewModule=await import('../../../sync/application-local-start.mjs').catch(()=>null);
   if(!viewModule)return;
   const {mountLocalStart,continueStart}=viewModule;
   assertAccess();
   if(boot.rows().fc_edit_session_v1!=null)return;
   localStart={view:mountLocalStart({document,assertAccess,work:fc.buttonWork}),assertAccess,proceed:continueStart};
   paintSync('Start');
   localStartMs=Math.max(0,Date.now()-beginAt);
  },
  connecting:()=>connecting,
  prioritize(investorId,roomId,contacts=false){selected={investorId,roomId,contacts};},
  paintLocalStart(key,max,value){
   if(!localStart||receiving||bootStats?.phase==='pass'&&bootStats.items>bootStats.completed)return;
   paintSync(labels[key]||'Start',max,value);
  },
  dismissLocalStart,
  async start(context){
   const {ownerUid,authSession,lease}=context;lastContext=context;
   if(!configuration){if(localStorage.getItem('meble_application_authority_v1'))throw Error('LF_APPLICATION_RUNTIME_REQUIRED');return {status:'LIVE_BLOCKED'};}
   if(!release)demo();if(['active','local-only'].includes(runtime?.status().state)){if(!boot?.localOnly&&context.lease!==boundLease)await fc.applicationStartup.refresh(context);return runtime;}if(starting)return starting;
   recoveryQuiescent=false;stage='opening-runtime';starting=(async()=>{
    for(const file of ['global-data-contract','cloud-pilot-contract','firebase-global-transport'])await import('./'+file+'.js');
    let allowQuotaOffline=prefersLocalStart(context);
    if(!boot?.localOnly&&navigator.onLine===false&&context.renewLease&&!allowQuotaOffline)throw Error('AUTH_ACCESS_UNCONFIRMED');
    let connections={};
    if(!boot?.localOnly&&!allowQuotaOffline&&navigator.onLine!==false){
     stage='authorizing-cloud';
     try{connections=await connect(context);}
     catch(error){
      if(!localAccessReady()||!temporaryCloudFailure(error))throw error;
      context.localAccess.assert();note(error);delayQuotaRetry();allowQuotaOffline=true;
     }
    }
    stage='binding-runtime';
    connectionsActive=connections;
    if(runtime){
     if(boot?.localOnly)await runtime.resume({localOwnerUid:ownerUid});
     else if(allowQuotaOffline)await runtime.resumeSavedCopy(ownerUid);
     else if(navigator.onLine!==false)await runtime.resume(connections);
     boundLease=context.lease;return runtime;
    }
    const {startApplicationRuntime}=await import('../../../sync/application-runtime.mjs');
    const observation=observeBoot();
    try{runtime=await startApplicationRuntime({window,ownerUid,name:configuration.name,boot,release,localOnly:boot?.localOnly===true,firstCatalogSync:configuration.firstCatalogSync===true,p0bDemo:configuration.p0bDemo===true,quoteReservationCandidate:configuration.quoteReservationCandidate===true,emulatorCatalogWitness:configuration.emulatorCatalogWitness,onStage:observation.stage,getPriority:priority,interactiveStart:!!localStart,onStartupWork:observation.report,onDiagnostic:diagnosticState,onFailureQuiescent(){recoveryQuiescent=true;},allowQuotaOffline:localAccessReady,
     reconnectCloud:()=>{
      if(Date.now()<quotaOfflineUntil)throw Object.assign(Error('resource-exhausted'),{code:'resource-exhausted'});
      return fc.applicationStartup.refresh();
     },...connections});
    }finally{
     if(runtime?.initialSync){
       receiving=true;
       void runtime.initialSync.finally(()=>{observation.stop();receiving=false;hideSync();});
     }else observation.stop();
    }
    boundLease=context.lease;return runtime;
   })().then(value=>{stage='ready';return value;}).catch(async error=>{
    note(error);
    // Observe before main-login revokes access. A diagnostic refusal cannot
    // replace the original startup failure or retry any part of startup.
    if(stage==='initial-global-revision'||errorCode(error).startsWith('GLOBAL_'))await inspectGlobalConsistency();
    throw error;
   }).finally(()=>{starting=null;});return starting;
  },
  revokeCloud(){void connectionsActive?.logout?.();},
  canRestoreCloudCopy(){return stage==='preparing-source'&&!!release&&!boot&&!runtime&&!configuration.localOnly&&!configuration.firstCatalogSync;},
  canRecoverGlobals(){return recoveryQuiescent&&!runtime&&!starting&&(resetPending||!!boot&&stage==='initial-global-revision'&&firstError?.code?.startsWith('GLOBAL_'));},
  async openLocalFirstRecovery(options={}){
   const context=lastContext,source=boot,name=configuration?.name,ownerUid=context?.ownerUid;
   const fatalRead=window.__FC_MAIN_ACCESS__?.isValid()!==true,gate=fatalRead?window.__FC_RECOVERY_ACCESS__:null;
   const authorize=()=>{if(!context||lastContext!==context||source!==boot||!ownerUid)throw Error('RESCUE_AUTH_OR_BUSY');
    if(fatalRead)gate.assert(ownerUid);else context.localAccess.assert();};
   const assertQuiescent=()=>{if(starting||refreshing||fatalRead&&(!recoveryQuiescent||runtime))throw Error('RESCUE_AUTH_OR_BUSY');
    if(!fatalRead){const status=runtime?.authority?.status();if(!status||status.closed||status.external||status.transactionPending||status.incomingPending)throw Error('RESCUE_AUTH_OR_BUSY');}};
   authorize();assertQuiescent();
   if(resetPending){await import('../shared/backup-archive-format.js');await import('../shared/storage-recovery-export.js');}
   const [{createLocalFirstRescue},{openLocalFirstRecovery},{applicationWriterFence}]=await Promise.all([
    import('../../../sync/local-first-rescue-file.mjs'),import('../../../sync/local-first-recovery-ui.mjs'),import('../../../sync/application-writer-fence.mjs')]);
   const readNative=fatalRead?key=>gate.readNative(key):source.readNative;
   const recoveryContext={window,name,ownerUid,release,readNative,readSession:fatalRead?key=>gate.readSession(key):undefined,
    authorize,assertQuiescent,verifyOwner:fatalRead?()=>gate.verify():undefined};
   const api=createLocalFirstRescue(recoveryContext);
   const reset=configuration.localOnly===true&&options.resetStorage?async consent=>{const {resetLocalTestData}=await import('../../../sync/application-local-reset.mjs');return resetLocalTestData(recoveryContext,options.resetStorage,consent);}:null;
   const exclusive=async operation=>{
    authorize();assertQuiescent();if(release)await applicationWriterFence(window);authorize();
    let receipt;try{receipt=JSON.parse(readNative('meble_application_authority_v1'));}catch(_){}
    if(resetPending){const {localResetState}=await import('../../../sync/application-local-reset.mjs'),state=localResetState(window,ownerUid,name);receipt={...state?.next,name};}
    if(receipt?.name!==name||receipt.ownerUid!==ownerUid||!/^[-A-Za-z0-9_]{1,128}$/.test(receipt.instanceId||''))throw Error('RESCUE_RECEIPT_INVALID');
    const held=()=>navigator.locks.request(name+':'+receipt.instanceId,{ifAvailable:true},async lock=>{if(!lock)throw Error('RESCUE_APPLICATION_BUSY');authorize();const value=await operation();authorize();return value;});
    return fatalRead?navigator.locks.request('meble-application-authority-v1',{ifAvailable:true},lock=>{if(!lock)throw Error('RESCUE_APPLICATION_BUSY');return held();}):runtime.withRescueRead(held);
   };
   return openLocalFirstRecovery({window,api,exclusive,authorize,reset,parent:options.parent||document.body,onClose:options.onClose});
  },
  hasLocalFirst(){return !!configuration&&!!boot;},
  prefersLocalStart(){return prefersLocalStart(lastContext);},
  connectAfterLocalStart(){if(runtime?.status().state==='offline'&&localAccessReady()&&!document.hidden)reconnect();},
  errorCode,
  recordFailure(error,at){recordFailure(error,at==='starting-local-first'?stage:at);},
  inspectGlobalConsistency,
  progressStage:()=>diagnosticStage(stage),
  recordStartDuration(ms){if(bootStats&&bootStats.loadBusinessMs===undefined&&Number.isFinite(ms)&&ms>=0)bootStats.loadBusinessMs=ms;},
  startupMetrics:()=>bootStats&&JSON.parse(JSON.stringify(bootStats)),
  diagnostics:()=>Object.freeze({status:'READ_ONLY',stage:diagnosticStage(stage),code:lastError?errorCode(lastError):null,firstError:firstError&&{...firstError},
   ...(firstReceiveFailure?{firstReceiveFailure:{...firstReceiveFailure}}:{}),transferStatus,projectTransferBlocked:projectTransferBlocked&&{...projectTransferBlocked},aliasConflict:aliasConflict&&{...aliasConflict,keys:[...aliasConflict.keys]},...(globalConsistency?{globalConsistency:JSON.parse(JSON.stringify(globalConsistency))}:{})}),
  inspect:()=>({...runtime?.status(),state:runtime?.status().state||'not-activated',stage,code:lastError,location:lastLocation}),
  async prepareClientUpdate(operation,report){
   if(!runtime||document.body.dataset.businessState!=='ready')throw Error('UPDATE_LOGIN_REQUIRED');
   if(starting||refreshing||receiving||clientUpdating)throw Error('UPDATE_APP_BUSY');
   const current=runtime;
   clientUpdating=true;
   try{
    const {applicationWriterFence}=await import('../../../sync/application-writer-fence.mjs');
    return await current.withUpdateReady(async assertIdle=>{
     try{report?.();}catch(_){/* Presentation cannot change the writer fence. */}
     await applicationWriterFence(window);
     const check=()=>{
      if(current!==runtime||starting||refreshing||document.body.dataset.businessState!=='ready')throw Error('UPDATE_APP_BUSY');
      assertIdle();
     };
     check();
     return operation(check);
    });
   }finally{clientUpdating=false;}
  },
  async synchronize(){
   window.__FC_MAIN_ACCESS__.assert();
   if(!runtime?.sync)throw Error('LF_SYNC_NOT_READY');
   return runtime.sync.flush();
  },
  async refresh(context=lastContext){
   if(!configuration||!runtime||!context||boot?.localOnly||clientUpdating)return;if(refreshing)return refreshing;
   const background=observeReconnect();
   refreshing=(async()=>{try{
    window.__FC_MAIN_ACCESS__.assert();context.localAccess?.assert();lastContext=context;
    stage='reconnect-auth';const next=await connect(context);window.__FC_MAIN_ACCESS__.assert();stage='reconnect-runtime';const old=connectionsActive;try{await runtime.resume(next,background);}finally{connectionsActive=next;await old?.retire?.();}boundLease=context.lease;lastError=null;stage='ready';
    clearTimeout(quotaRetry);quotaRetry=null;quotaOfflineUntil=0;quotaDelay=0;
   }catch(error){if(temporaryCloudFailure(error)&&localAccessReady())delayQuotaRetry();note(error);throw error;}})().finally(()=>{background?.close();refreshing=null;});return refreshing;
  },
  close(){selected=null;hideSync();clearTimeout(quotaRetry);quotaRetry=null;quotaOfflineUntil=0;quotaDelay=0;runtime?.close();void connectionsActive?.logout?.();}
 };
 const reconnect=()=>{
  if(!runtime||runtime.status().state==='locked'||navigator.onLine===false||Date.now()<quotaOfflineUntil||!window.__FC_MAIN_ACCESS__?.isValid())return;
  try{if(runtime.status().state==='active'){connectionsActive.writer.assertAccess();return;}}catch(_){}
  void fc.applicationStartup.refresh().catch(()=>{});
 };
 window.addEventListener('online',reconnect);document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconnect();});
})();
