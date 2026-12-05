// Reuse Google SDK sessions, never extract or store provider tokens ourselves.
import {createApplicationSyncGrant} from './application-sync-grant.mjs';
import {authorizeApplicationSession,authorizeGlobalStagingConnection,assertGlobalConnection} from './firebase-activation.mjs';
import {fail} from './local-first-values.mjs';
const trustedSessions=new WeakMap();
export async function createApplicationConnections({window:w,authSession,lease,renewLease,sdk,localAccess,release}){
 const fc=w.FC;w.__FC_MAIN_ACCESS__.assert();
 sdk=sdk||await fc.firebasePilotTransport.loadSdk();
 let session=authSession,ownWriter=false,currentLease=lease,verifier,gate,secondary,trustedContext,syncGrant,permit;
 try{
 const trusted=localAccess?.mode==='trusted';
 if(trusted){
  localAccess.assert();
  const options=authSession?.verificationContext(),config=options?.app.options||localAccess.firebaseConfig;
  if(!config)fail('LF_APPLICATION_AUTH_CONFIGURATION_REQUIRED');
  const cached=trustedSessions.get(w);
  if(cached&&cached.ownerUid!==localAccess.ownerUid)fail('LF_SYNC_AUTH_OWNER_MISMATCH');
  session=cached?.session||await fc.cloudAuth.create({target:options?.target||localAccess.target,
   appName:'meble-sync-trusted-writer-v1',firebaseConfig:{...config},emulator:options?.emulator||localAccess.emulator,sessionOnly:false,sdk});
  trustedContext=cached||{session,ownerUid:localAccess.ownerUid};trustedSessions.set(w,trustedContext);
  ownWriter=true;
  const app=sdk.app.getApp('meble-sync-trusted-writer-v1'),auth=sdk.auth.getAuth(app);
  if(options?.auth.currentUser)await sdk.auth.updateCurrentUser(auth,options.auth.currentUser);
  const signedInUid=auth.currentUser?.uid;
  if(!signedInUid)fail('LF_APPLICATION_AUTH_REQUIRED');
  if(signedInUid!==localAccess.ownerUid){localAccess.deny?.();fail('LF_SYNC_AUTH_OWNER_MISMATCH');}
  trustedContext.gate?.close();
  verifier=trustedContext.verifier||(trustedContext.verifier=fc.cloudAccessVerifier.create(session,{sdk:sdk.firestore}));
  await new Promise((resolve,reject)=>{
   gate=fc.authAccessGate.create(session,{verifyAccess:verifier.verify,watchAccess:verifier.watch,
    onAuthorized:value=>{currentLease=value;resolve();},onState:state=>{if(state.denied===true||state.status==='revoked')localAccess.deny?.();if(['error','revoked','unapproved','unauthenticated'].includes(state.status)){
     const code=state.errorDiagnostic?.code==='resource-exhausted'?'resource-exhausted':'LF_APPLICATION_ACCESS_UNCONFIRMED';
     reject(Object.assign(Error(code),{code}));
    }}});trustedContext.gate=gate;
  });
 }
 // The initial UI/SDK may outlive its first proof. Renew on the same admitted
 // session at this boundary, never through another login or parallel startup.
 if(!trusted&&renewLease)currentLease=await renewLease();
 const ctx=session?.verificationContext(),identity=session?.identity();
 if(!ctx||!identity?.uid||currentLease?.uid!==identity.uid)fail('LF_APPLICATION_AUTH_REQUIRED');
 currentLease.assert();
 const quota=fc.cloudAccessVerifier?.quotaGuard?.(ctx.app.options.projectId,identity.uid);
 quota?.assert();
 const f={...sdk.firestore};
 for(const method of ['getDocFromServer','getDocsFromServer','runTransaction']){
  const call=f[method];
  if(typeof call!=='function')continue;
  f[method]=async(...args)=>{
   quota?.assert();
   try{return await call(...args);}catch(error){quota?.record(error);throw error;}
  };
 }
 const listen=f.onSnapshot;
 if(typeof listen==='function')f.onSnapshot=(target,options,onNext,onError)=>{
  quota?.assert();
  const failed=receive=>error=>{quota?.record(error);receive?.(error);};
  return typeof options==='function'?listen(target,options,failed(onNext)):listen(target,options,onNext,failed(onError));
 };
 const dbFor=app=>{const db=f.getFirestore(app);if(ctx.target==='emulator'&&db._settings.host!=='127.0.0.1:18080')f.connectFirestoreEmulator(db,'127.0.0.1',18080);return db;};
 const writerDb=dbFor(ctx.app),name='meble-sync-reader-'+crypto.randomUUID();
  secondary=await fc.cloudAuth.create({target:ctx.target,appName:name,firebaseConfig:{...ctx.app.options},emulator:ctx.emulator,sessionOnly:true,sdk});
  const readerApp=sdk.app.getApp(name),readerAuth=sdk.auth.getAuth(readerApp);
  await sdk.auth.updateCurrentUser(readerAuth,ctx.auth.currentUser);
  const readerCtx=secondary.verificationContext();
  if(readerCtx.auth.currentUser?.uid!==identity.uid)fail('LF_APPLICATION_OWNER_CHANGED');
  const readerDb=dbFor(readerApp);
  if(release)syncGrant=await createApplicationSyncGrant({release,window:w,session,db:readerDb,firestore:f,
   onRenew:()=>w.dispatchEvent(new w.Event('meble-sync-authorized')),onExpire:()=>w.dispatchEvent(new w.Event('meble-sync-unconfirmed'))});
  const guard=()=>{quota?.assert();syncGrant?.assert();w.__FC_MAIN_ACCESS__.assert();localAccess?.assert();currentLease.assert();
   if(session.identity().uid!==identity.uid||session.identity().epoch!==identity.epoch)fail('LF_AUTH_CHANGED');};
  const leaseView={uid:identity.uid,assert:()=>currentLease.assert(),isValid:()=>currentLease.isValid()};
  let stageTask=null,stageConnection=null,stagePermit=null,stageClosed=false;
  async function closeStage(){
   stageClosed=true;stagePermit?.revoke();
   await stageTask?.catch(()=>{});stagePermit?.revoke();
   const current=stageConnection;stageConnection=null;
   if(current)try{await f.terminate(current.db);}finally{await current.session.close();}
  }
  const result={writer:{db:writerDb,auth:ctx.auth,session,lease:leaseView,firestore:f,assertAccess:guard,quota},
   reader:{db:readerDb,auth:readerAuth,session:secondary,lease:leaseView,firestore:f,assertAccess:guard},
   // On logout revoke the independent persisted SDK login too. Local IDB/outbox
   // is retained; an already-submitted RPC can still have an uncertain outcome.
   async logout(){permit?.revoke();syncGrant?.close();gate?.close();try{await closeStage();}finally{if(ownWriter)await session.signOut();await secondary.signOut();}},
   async retire(){permit?.revoke();syncGrant?.close();try{await closeStage();}finally{await f.terminate(readerDb);await secondary.close();}},
   async close(){permit?.revoke();syncGrant?.close();gate?.close();try{await closeStage();}finally{await verifier?.close();await f.terminate(readerDb);await secondary.close();if(ownWriter){await f.terminate(writerDb);await session.close();}}}};
  // One extra, memory-only SDK queue for immutable global fragments. The
  // independent reader remains read-only; no provider token is extracted.
  result.writer.createGlobalStagingConnection=()=>{
   assertGlobalConnection(result.writer);if(stageClosed)fail('LF_APPLICATION_CLOSED');
   if(stageTask)return stageTask;
   stageTask=(async()=>{
    let stageSession,stageDb;
    try{
     const stageName='meble-sync-global-stage-'+crypto.randomUUID();
     stageSession=await fc.cloudAuth.create({target:ctx.target,appName:stageName,firebaseConfig:{...ctx.app.options},emulator:ctx.emulator,sessionOnly:true,sdk});
     guard();if(stageClosed)fail('LF_APPLICATION_CLOSED');
     const stageApp=sdk.app.getApp(stageName),stageAuth=sdk.auth.getAuth(stageApp);
     await sdk.auth.updateCurrentUser(stageAuth,ctx.auth.currentUser);
     guard();if(stageClosed)fail('LF_APPLICATION_CLOSED');
     const stageContext=stageSession.verificationContext();
     const initial=stageSession.identity();if(initial?.uid!==identity.uid)fail('LF_APPLICATION_OWNER_CHANGED');
     stageDb=dbFor(stageContext.app);
     const connection={db:stageDb,auth:stageContext.auth,session:stageSession,lease:leaseView,firestore:f,assertAccess(){
      assertGlobalConnection(result.writer);guard();
      const current=stageSession.identity();if(stageClosed||current.uid!==initial.uid||current.epoch!==initial.epoch)fail('LF_AUTH_CHANGED');
     }};
     stagePermit=authorizeGlobalStagingConnection(result.writer,connection);stageConnection=connection;return connection;
    }catch(error){try{if(stageDb)await f.terminate(stageDb);}finally{await stageSession?.close();}throw error;}
   })().catch(error=>{stageTask=null;throw error;});
   return stageTask;
  };
  if(release)permit=authorizeApplicationSession({release,...result});return result;
 }catch(error){syncGrant?.close();gate?.close();await secondary?.close();throw error;}
}
