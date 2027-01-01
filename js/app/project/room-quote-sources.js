// Detached, read-only sources for a quote spanning independent room projects.
// No RAM activation, selection change, cached facts persistence or editor mutation.
(function(){
 'use strict';const FC=window.FC=window.FC||{};
 const clone=value=>JSON.parse(JSON.stringify(value));
 const canonical=value=>FC.cloudPilotContract.canonical(value);
 const enabled=()=>!!layout||FC.roomProjectModel?.enabled()===true;
 const fail=code=>{throw Object.assign(Error(code),{code});};
 // Only synchronous quote reads can see a layout. Never hold a substituted source across an await.
 let layout=null;
 function withLayout(roomId,room,read,facts=new Map()){
  const before=layout;
  try{
   layout={roomId,room,facts};
   const collect=()=>FC.catalogSelectors?.withReadSnapshot?FC.catalogSelectors.withReadSnapshot(read):read();
   const result=FC.investors?.withLayoutRead?FC.investors.withLayoutRead(collect):collect();
   if(result?.then)fail('LAYOUT_READ_MUST_BE_SYNCHRONOUS');
   return result;
  }finally{layout=before;}
 }
 function capture(rooms){
  if(!enabled())fail('LF_ROOM_PROJECT_SCOPE_REQUIRED');
  const iid=FC.investors.getCurrentId();
  if(layout){
   const {roomId,room}=layout;
   if(rooms.length!==1||rooms[0]!==roomId||!window.projectData?.[roomId]||window.projectData.meta.assignedInvestorId!==iid)fail('LF_QUOTE_ROOM_SCOPE_REQUIRED');
   const projectData={schemaVersion:window.projectData.schemaVersion,meta:clone(window.projectData.meta),[roomId]:clone(room)};
   return {investorId:iid,roomIds:[roomId],projectData,projects:[{id:roomId,investorId:iid,projectData:clone(projectData)}]};
  }
  const source=FC.roomProjectModel.quoteSource(iid,rooms);
  const policy=FC.projectPcvPolicy.read({strict:true});
  if(!policy.ok)fail('PROJECT_PCV_'+policy.code);
  return source;
 }
 function captureAll(){if(layout)return capture([layout.roomId]);const iid=FC.investors.getCurrentId(),ids=FC.roomProjectModel.list(iid).filter(row=>!row.meta.roomProject.removed).map(row=>row.id);return ids.length?capture(ids):{projectData:{},projects:[]};}
 function read(rooms){return FC.projectPcvOverrides?.calculationSource?FC.projectPcvOverrides.calculationSource(rooms):rooms===null?captureAll():capture(rooms);}
 function all(){return read(null);}
 function context(projectId,roomId){
  const source=read([roomId]),record=source.projects[0];
  if(record.id!==projectId)fail('PROJECT_PCV_SOURCE_CONTEXT_MISMATCH');
  return {ok:true,detached:true,project:record.projectData,record,room:record.projectData[roomId]};
 }
 function input(roomId){return enabled()?context(roomId,roomId).room:roomId;}
 function cutlist(cabinet,roomId){return FC.cabinetCutlist.getCabinetCutList(cabinet,input(roomId),enabled()?{projectId:roomId,roomId}:undefined);}
 function revision(rooms){return canonical(capture(rooms).projects);}
 function assertRevision(rooms,expected){
  const before=layout;
  try{
   layout=null;
   if(revision(rooms)!==expected)fail('PROJECT_PCV_READ_CONFLICT');
  }finally{layout=before;}
 }
 async function references(rooms,offlineQuote){
  const source=capture(rooms),before=canonical(source.projects);
  const refs=await Promise.all(source.projects.map(async record=>({projectId:record.id,roomId:record.id,investorId:record.investorId,recordHash:await FC.cloudPilotContract.sha(new TextEncoder().encode(canonical(record)))})));
  if(offlineQuote){
   offlineQuote.assertCurrent();assertRevision(rooms,before);return refs;
  }
  if(!FC.roomQuoteProof?.sources)fail('LF_QUOTE_SOURCE_UNCONFIRMED');
  const pins=await FC.roomQuoteProof.sources(refs);
  assertRevision(rooms,before);return refs.map(ref=>{const pin=pins.find(pin=>pin.projectId===ref.projectId);if(!pin)fail('LF_QUOTE_SOURCE_UNCONFIRMED');return {...ref,revision:clone(pin.head),documentHash:pin.documentHash};});
 }
 function matchesPart(part){const pcv=part?.effectivePcv;if(!pcv?.contributions?.length)return false;return pcv.contributions.every(c=>c.address.projectId===pcv.projectId&&c.address.roomId===pcv.projectId&&context(c.address.projectId,c.address.roomId).ok);}
 // Per-cabinet quantities shared by preparation, assembly, carrying and realization.
 // A detached estimate may reuse facts for its immutable copy across synchronous reads.
 function layoutFact(roomId,cabinet,code){
  if(!layout||layout.roomId!==roomId||!cabinet?.id)return undefined;
  const key=JSON.stringify([layout.room.settings?.designMode || 'documentation',cabinet]);
  if(!layout.facts.has(key))layout.facts.set(key,FC.workQuantityFacts.buildCabinetFactMap(input(roomId),cabinet));
  const map=layout.facts.get(key);
  return Object.hasOwn(map,code)?clone(map[code]):null;
 }
 FC.roomQuoteSources={layoutFact,withLayout,enabled,capture,captureAll,all,context,input,cutlist,revision,assertRevision,references,matchesPart};
})();
