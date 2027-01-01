import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {compareRoomRevisions} from '../../sync/local-first-room-conflict.mjs';
import {prepareApplicationRooms} from '../../sync/application-room-commit.mjs';
const require=createRequire(import.meta.url),{ready}=require('../investor-list-delete-smoke.js'),{loadSmokeFiles}=require('../app-dev-smoke.js');
test('P0-B room boundary: only independently changed heads with local work need a choice',()=>{
 const projectId='kitchen',head=(generation,marker)=>({projectId,generation,currentRevisionId:marker.repeat(32)});
 const base=head(1,'a'),same=structuredClone(base),own=head(2,'b'),newer=head(2,'c'),later=head(3,'d');
 const replica={key:projectId,base,dirty:true},queued={scope:projectId,phase:'queued'};
 const check=(remote,operations=[queued],local=replica)=>compareRoomRevisions({projectId,replica:local,operations,remote}).state;
 assert.equal(check(same),'unchanged');
 assert.equal(check(newer),'conflict');
 assert.equal(check(newer,[],{...replica,dirty:false}),'receive');
 for(const phase of ['inflight','uncertain']){
  const pending={...queued,phase,expected:own};
  assert.equal(check(own,[pending]),'awaiting-ack');
  assert.equal(check(same,[pending]),'awaiting-ack');
  assert.equal(check(newer,[pending]),'conflict');
  assert.equal(check(later,[pending]),'awaiting-ack');
 }
 assert.throws(()=>check(head(1,'f')),{code:'LF_STALE_REMOTE'});
 assert.throws(()=>check({...newer,projectId:'wardrobe'}),{code:'LF_ROOM_CONFLICT_WITNESS_REQUIRED'});
 assert.throws(()=>check(newer,[{...queued,scope:'wardrobe'}]),{code:'LF_ROOM_CONFLICT_WITNESS_REQUIRED'});
});
function fixture(){
 const r=ready();loadSmokeFiles(r.s,['js/app/project/project-export-contract.js','js/app/cloud/cloud-pilot-contract.js','js/app/project/room-project-model.js']);
 const create=(id,name)=>r.FC.roomProjectModel.create('K',{id,baseType:'kuchnia',name},r.FC.project.DEFAULT_PROJECT.kuchnia);
 return {...r,create};
}
test('P0-B room boundary: exactly one functional room owns each project and foreign data refuses',()=>{
 const r=fixture(),record=r.create('room-kitchen','Kitchen'),before=JSON.stringify(record);
 assert.equal(r.FC.roomProjectModel.validate(record),true);assert.equal(record.id,'room-kitchen');
 const extra=JSON.parse(before);extra.projectData.meta.roomDefs['room-wardrobe']={id:'room-wardrobe'};
 assert.throws(()=>r.FC.roomProjectModel.validate(extra),{code:'LF_ROOM_PROJECT_SCOPE_REQUIRED'});
 const hidden=JSON.parse(before);hidden.projectData.szafa.settings.roomHeight=999;
 assert.throws(()=>r.FC.roomProjectModel.validate(hidden),{code:'LF_ROOM_PROJECT_FOREIGN_DATA'});
 assert.equal(JSON.stringify(record),before);
});
test('P0-B room boundary: quote input joins detached rooms without creating an apartment project',()=>{
 const r=fixture(),kitchen=r.create('room-kitchen','Kitchen'),wardrobe=r.create('room-wardrobe','Wardrobe');
 const records=[kitchen,wardrobe],before=JSON.stringify(records),model=r.FC.roomProjectModel;
 const input=model.quoteSource('K',['room-kitchen','room-wardrobe'],records);
 assert.equal(Object.hasOwn(input,'id'),false);assert.equal(Object.hasOwn(input,'projectId'),false);
 assert.deepEqual(Array.from(input.projects,row=>row.id),['room-kitchen','room-wardrobe']);
 assert.equal(Object.keys(input.projectData.meta.roomDefs).length,2);
 input.projectData['room-kitchen'].settings.roomHeight=777;
 assert.equal(JSON.stringify(records),before);
 const removed=JSON.parse(JSON.stringify(wardrobe));removed.meta.roomProject.removed=true;
 assert.throws(()=>model.quoteSource('K',['room-wardrobe'],[kitchen,removed]),{code:'LF_QUOTE_ROOM_SCOPE_REQUIRED'});
 assert.throws(()=>model.quoteSource('K',['room-kitchen','foreign-room'],records),{code:'LF_QUOTE_ROOM_SCOPE_REQUIRED'});
 assert.throws(()=>model.quoteSource('K',['room-kitchen','room-kitchen'],records),{code:'LF_QUOTE_ROOM_SCOPE_REQUIRED'});
});

test('P0-B room boundary: restart offline keeps writes limited to the previously confirmed editor and room',async()=>{
 const room={id:'kitchen',investorId:'investor',meta:{roomProject:{}}};
 const editor={active:true,deviceId:'own',projectId:room.id,investorId:room.investorId,epoch:1};
 const globals={head:{generation:1},model:{materials:[]}};
 const payload={project:room};
 const replica={version:3,base:{generation:1},editor,json:JSON.stringify({document:{payload},globals})};
 const build=async()=>({document:{payload}});
 const store={deviceId:'own',snapshot:async scope=>scope==='globals'?{}:{replica}};
 const fc={roomProjectModel:{validate:()=>true},businessProjectContract:{build,dependencies:()=>[]},globalDataContract:{validateBundle(){}}};
 const args={fc,store,getSync:()=>null,application:{rows:{fc_current_project_id_v1:room.id}},records:[room],declaredScopes:[room.id]};
 const [operation]=await prepareApplicationRooms(args);
 assert.equal(operation.scope,room.id);assert.equal(operation.expectedVersion,3);
 assert.deepEqual(operation.editor,editor);assert.deepEqual(operation.value.globals,globals);
 replica.editor={...editor,deviceId:'another'};
 await assert.rejects(prepareApplicationRooms(args),{code:'LF_EDITOR_REQUIRED'});
 replica.editor=editor;replica.base=null;
 await assert.rejects(prepareApplicationRooms(args),{code:'LF_LOCAL_PROJECT_NOT_READY'});
 replica.base={generation:1};replica.json=JSON.stringify({document:{payload:{project:{...room,investorId:'other'}}},globals});
 await assert.rejects(prepareApplicationRooms(args),{code:'LF_LOCAL_PROJECT_NOT_READY'});
});

test('P0-B room boundary: design change can retain one intact historical drawer catalog, never a new missing selection',async()=>{
 const room={id:'kitchen',investorId:'investor',meta:{roomProject:{}},systemKey:'retired',settings:{designMode:'concept'}};
 const editor={active:true,deviceId:'own',projectId:room.id,investorId:room.investorId,epoch:1};
 const row=series=>({series,hardwareCategory:'Szuflady / prowadnice'});
 const globals={head:{revisionId:'old',directoryHash:'a'.repeat(64)},model:{hardware:[row('retired'),row('other')]}};
 const prior={document:{payload:{project:{...room,settings:{}}}},globals};
 const replica={version:3,base:{generation:1},editor,json:JSON.stringify(prior)};
 const latest={base:{revisionId:'new',directoryHash:'b'.repeat(64)},json:JSON.stringify({hardware:[row('current')]})};
 const store={deviceId:'own',snapshot:async scope=>scope==='globals'?{replica:latest,operations:[]}:{replica}};
 const dependencies=({project})=>[{domain:'drawer-hardware',reference:JSON.stringify({systemKey:project.systemKey})}];
 const build=async()=>({document:{payload:{project:room}}});
 const validateBundle=model=>assert.ok(Array.isArray(model.hardware),'missing hardware');
 const fc={roomProjectModel:{validate:()=>true},businessProjectContract:{build,dependencies},globalDataContract:{validateBundle}};
 const run=async()=> (await prepareApplicationRooms({fc,store,getSync:()=>null,application:{rows:{fc_current_project_id_v1:room.id}},records:[room],declaredScopes:[room.id]}))[0].value;
 const value=await run();
 assert.deepEqual(value.globals,globals);
 assert.equal(value.document.payload.project.settings.designMode,'concept');
 assert.deepEqual(value.requirements,dependencies(prior.document.payload));
 room.systemKey='other';
 await assert.rejects(run(),{code:'LF_PROJECT_DEPENDENCY_MISSING'});
 room.systemKey='current';
 assert.deepEqual((await run()).globals.head,latest.base);
 room.systemKey='retired';
 latest.json='{}';
 await assert.rejects(run(),/missing hardware/);
 latest.json='{"hardware":[]}';
 globals.model.hardware=[];
 replica.json=JSON.stringify(prior);
 await assert.rejects(run(),{code:'LF_PROJECT_DEPENDENCY_MISSING'});
});
