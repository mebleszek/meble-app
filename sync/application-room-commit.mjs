import {copy,equal,fail} from './local-first-values.mjs';
import {resolveProjectCatalog} from './local-first-project.mjs';
// Values and permissions remain per room. The image/outbox commit is atomic.
export async function prepareApplicationRooms({fc,store,getSync,application,records,declaredScopes}){
 if(!Array.isArray(declaredScopes)||records.some(row=>!declaredScopes.includes(row.id)))fail('LF_APPLICATION_SCOPE_REFUSED');
 const current=application.rows.fc_current_project_id_v1,entries=[],g=await store.snapshot('globals');
 for(const record of records){
  fc.roomProjectModel.validate(record);
  const sync=getSync();
  if(sync&&sync.channel(record.id)?.kind!=='project')fail('LF_PROJECT_CHANNEL_REQUIRED');
  const local=await store.snapshot(record.id),editor=local.replica?.editor;
  if(!editor?.active||editor.deviceId!==store.deviceId)fail('LF_EDITOR_REQUIRED');
  const previous=JSON.parse(local.replica.json),source=previous.document?.payload?.project;
  if(!sync&&(!local.replica.base||source?.id!==record.id||source?.investorId!==record.investorId||
   editor.projectId!==record.id||editor.investorId!==record.investorId))fail('LF_LOCAL_PROJECT_NOT_READY');
  const built=await fc.businessProjectContract.build({getItem:key=>application.rows[key]??null},record.id);
  const {catalogs,requirements}=resolveProjectCatalog(fc.businessProjectContract,fc.globalDataContract,built.document,previous,g);
  entries.push({scope:record.id,operationId:crypto.randomUUID(),expectedVersion:local.replica.version,editor:copy(editor),
   value:{document:built.document,globals:catalogs,requirements},releaseAfterSync:record.id!==current||record.meta.roomProject.removed===true});
 }
 return entries;
}
export async function commitApplicationRooms(args){
 const {store,application}=args,entries=await prepareApplicationRooms(args);
 if(args.batchable===true&&entries.length===1)entries[0].batchable=true;
 if(!entries.length){await store.checkpointApplication(application);return {localConfirmed:true,cloudConfirmed:false,unchanged:true,scopes:[]};}
 return store.commitRoomBatch({entries,application});
}
