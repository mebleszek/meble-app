'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {fixture}=require('./project-selective-export-smoke');
const clone=x=>JSON.parse(JSON.stringify(x));
const r=fixture();for(const f of ['cabinet/cabinet-dish-rack','cabinet/front-material-source','cabinet/cabinet-appearance','cloud/cloud-pilot-contract','project/business-project-contract'])new Function('window',fs.readFileSync('js/app/'+f+'.js','utf8'))(r.s);
let sequence=0;r.FC.utils.uid=()=> 'generated-'+(++sequence);const c=r.FC.businessProjectContract,fronts=r.FC.cabinetFronts;
(async()=>{
 const {projectApplicationRows}=await import('../sync/application-replication.mjs');
 let n=0;
 for(const type of ['stojąca','wisząca','moduł'])for(const opt of fronts.getSubTypeOptionsForType(type)){
  const project=r.row();for(const value of Object.values(project.projectData))if(value&&Array.isArray(value.cabinets)){value.cabinets=[];value.fronts=[];value.sets=[];delete value.production;delete value.layout;}const room=project.projectData.kuchnia;room.cabinets=[];room.fronts=[];room.sets=[];delete room.production;delete room.layout;
  room.settings={...room.settings,legHeight:10,bottomHeight:82};
  const cab={id:'native',type,subType:opt.v,width:90,height:type==='stojąca'?100:80,depth:60,frontCount:2,bodyColor:'laminat',frontMaterial:'laminat',frontColor:'',backMaterial:'HDF',details:{shelves:2,ovenHeight:60,gl:100,gp:60,st:100,sp:60,blindPart:20,fridgeOption:'zabudowa',fridgeFrontCount:'2',drawerSystem:'skrzynkowe',drawerLayout:'3_1_2_2',podFrontMode:'drzwi'}};
  if(opt.v==='ociekarka')r.FC.dishRack.configure(cab,'v3chrome');
  if(opt.v==='lodowkowa')cab.height=210;
  if(type==='moduł'&&opt.v==='piekarnikowa')Object.assign(cab,{height:140,details:{ovenModule:{cover:'door',appliances:[{kind:'microwave',heightMm:380},{kind:'tall',heightMm:600}]}}});
  room.cabinets.push(cab);r.s.projectData=project.projectData;fronts.generateFrontsForCabinet('kuchnia',cab);
  const before=clone(room);const payload={project,investor:r.FC.investors.readAll().find(i=>i.id===project.investorId),offers:[]};
  assert.equal(c.validate(payload,{local:true}),true,type+'/'+opt.v);assert.deepEqual(clone(room),before,'Validation must not mutate IDs/fronts/model');
  if(opt.v==='standardowa'||opt.v==='szuflady'){
   const copy=clone(payload),target=copy.project.projectData.kuchnia,item=target.cabinets[0];
   if(opt.v==='standardowa')item.frontCount=0;
   else {
    item.width=45;item.depth=61;
    Object.assign(item.details,{drawerLayout:'ratio:1:2:2:2',drawerRunnerType:'ball',drawerBottomColor:'white'});
   }
   const old=r.s.projectData;
   try{
    r.s.projectData=copy.project.projectData;
    fronts.ensureFrontCountRules(item);
    fronts.generateFrontsForCabinet('kuchnia',item);
    const reopened=JSON.parse(JSON.stringify(copy));
    r.FC.projectExportContract.validateLocalOwnedRoom(reopened.project.projectData.kuchnia,'room');
    assert.equal(c.validate(reopened,{local:true}),true,type+'/'+opt.v+' round trip');
    assert.equal(reopened.project.projectData.kuchnia.fronts.length,opt.v==='standardowa'?0:4);
    assert.deepEqual(reopened.project.projectData.kuchnia.cabinets[0].details,clone(item.details));
   }finally{r.s.projectData=old;}
  }
  const bad=clone(payload);bad.project.projectData.kuchnia.cabinets[0].width=-1;assert.throws(()=>c.validate(bad,{local:true}));
  if(room.fronts.length){const badFront=clone(payload);badFront.project.projectData.kuchnia.fronts[0].height+=7;assert.throws(()=>c.validate(badFront,{local:true}),/LF_PROJECT_SCHEMA_BLOCKED/);}
  if(!['standardowa','szuflady'].includes(opt.v)){
   assert.equal(c.validate(payload),true,'Owned synchronization accepts native '+type+'/'+opt.v);
   assert.throws(()=>r.FC.projectExportContract.validateOwnedRoom(room),e=>e.code==='EXPORT_UNSUPPORTED_STRUCTURE','Selective export profile stays closed');
  }
  if(opt.v==='ociekarka'){
   const invalid=clone(payload);
   invalid.project.projectData.kuchnia.cabinets[0].details.layoutExtra.item='hw_realization_kitchen_rack';
   assert.throws(()=>c.validate(invalid,{local:true}),e=>e.reason==='EXPORT_INVALID_GEOMETRY');
  }
  if(['piekarnikowa','ociekarka'].includes(opt.v)){
   const rows={fc_projects_v1:JSON.stringify([project]),fc_investors_v1:JSON.stringify([payload.investor]),fc_quote_snapshots_v1:'[]'};
   const outcome=await c.build({getItem:k=>rows[k]??null},project.id);
   assert.equal(outcome.ok,true);
   const received=projectApplicationRows(rows,{scope:project.id},{value:{document:outcome.document}},{},c);
   assert.deepEqual(JSON.parse(received.fc_projects_v1)[0].projectData.kuchnia,clone(room));
   if(type==='moduł'){
    const A=r.FC.ovenModule, original=clone(cab), stack=cab.details.ovenModule.appliances;
    assert.deepEqual(clone(A.layout(cab).fronts.map(f=>[f.width,f.height])),[[45,42],[45,42]]);
    assert.equal(A.swap(stack,0,9),stack,'A drop outside the second position cannot move anything');
    const changed={...cab,details:{flapVendor:'blum',flapKind:'HK_top',ovenModule:{cover:'flap',appliances:A.swap(stack,0,1)}},frontCount:1};
    assert.deepEqual(clone(A.layout(changed).rows.map(f=>f.kind)),['tall','microwave']);
    assert.deepEqual(clone(fronts.previewFrontsForCabinet(room,changed).map(f=>[f.width,f.height])),[[90,42]]);
    assert.deepEqual(clone(r.FC.frontHardware.getCabinetFrontPartsForLocalDraft(room,changed).flatMap(f=>f.partRoleIds)),['front.flap.single']);
    assert.equal(A.coverCabinet(changed).height,42);
    assert.equal(A.coverCabinet(changed).subType,'uchylne');
    assert.equal(A.coverCabinet(cab).subType,'standardowa');
    assert.equal(A.layout({...cab,height:90}),null);
    const invalid=clone(payload);
    invalid.project.projectData.kuchnia.cabinets[0].details.ovenModule.appliances[0].kind='compact';
    assert.throws(()=>c.validate(invalid),error=>error.reason==='EXPORT_INVALID_GEOMETRY');
    assert.deepEqual(clone(cab),original);
    assert.deepEqual(clone(r.FC.cabinetAppearance.pieces(changed).map(p=>p.kind)),['flap','tall','microwave']);
   }
  }
  for(const change of [
   room=>room.production=[],room=>room.production={partOverrides:{native:2}},
   room=>room.cabinets[0].id='',room=>room.cabinets.push(clone(room.cabinets[0])),
   room=>room.cabinets[0].setId='missing-set',
   room=>{if(room.fronts[0])room.fronts[0].cabId='missing-cab';else room.fronts.push({id:'bad',cabId:'missing-cab',width:2,height:2});},
   room=>room.production={partOverrides:{missing:{'body.side.left':{edges:{w1:true,w2:false,h1:false,h2:false}}}}},
   room=>room.production={partOverrides:{native:{'invented.role':{edges:{w1:true,w2:false,h1:false,h2:false}}}}}
  ]){const bad=clone(payload);change(bad.project.projectData.kuchnia);assert.throws(()=>c.validate(bad,{local:true}));}
  const generated=[...r.FC.cabinetCutlist.getCabinetCutList(clone(cab),room),...r.FC.frontHardware.getCabinetFrontPartsForLocalDraft(room,clone(cab))];
  const edges={w1:true,w2:false,h1:false,h2:true};room.production={partOverrides:{native:{}},cabinetGroupOverrides:{native:{}}};
  for(const part of generated){for(const role of part.partRoleIds||[])room.production.partOverrides.native[role]={edges:clone(edges)};for(const role of part.sourceGroupRoles||[])if(role.ownerType==='cabinet')room.production.cabinetGroupOverrides.native[role.groupRoleId]={edges:clone(edges)};}
  assert.equal(c.validate(payload,{local:true}),true,'All generated body/front/drawer PCV roles');
  const withEdges=clone(room);assert.equal(c.validate(payload,{local:true}),true);assert.deepEqual(clone(room),withEdges);
  const malformed=clone(payload);malformed.project.projectData.kuchnia.production.partOverrides.native['body.side.left']={edges:{w1:'yes',w2:false,h1:false,h2:true}};assert.throws(()=>c.validate(malformed,{local:true}));
  room.layout={segments:[{id:'wall-1',rows:{base:[{kind:'cabinet',id:cab.id}]}},{id:'wall-2',rows:{base:[]}}],activeSegmentId:'wall-2'};
  room.futurePlacement={cabinetId:cab.id,x:23,y:0};const retained=clone(room);assert.equal(c.validate(payload,{local:true}),true);assert.deepEqual(clone(room),retained);
  const broken=clone(payload);broken.project.projectData.kuchnia.layout.segments[0].rows.base[0].id='missing';assert.throws(()=>c.validate(broken,{local:true}));
  // Empty override entries and unrelated native metadata are retained by the PCV API.
  const empty=clone(payload);empty.project.projectData.kuchnia.production.partOverrides.native[Object.keys(room.production.partOverrides.native)[0]]={};assert.equal(c.validate(empty,{local:true}),true);
  delete room.production;delete room.layout;delete room.futurePlacement;
  if(opt.v==='okap'){
   for(const [details,height] of [
    [{hoodVariant:'w_zabudowie'},80],[{hoodVariant:'z_szufladka'},80],
    [{hoodVariant:'z_szufladka',hoodDrawerHeightCm:4.5},75.5],[{hoodVariant:'z_szufladka',hoodDrawerHeightCm:6.2},73.8],
    [{hoodVariant:'podszafkowa'},80]
   ]){
    cab.details={shelves:2,...details};
    fronts.generateFrontsForCabinet('kuchnia',cab);
    assert.equal(c.validate(payload,{local:true}),true);
    assert.equal(c.validate(payload),true);
    assert.ok(room.fronts.length&&room.fronts.every(front=>front.height===height));
    const formatki=r.FC.frontHardware.getCabinetFrontPartsForLocalDraft(room,clone(cab));
    assert.ok(formatki.length&&formatki.every(part=>part.b===height));
   }
  }
  const modes=opt.v==='lodowkowa'?[{fridgeFrontCount:'1'},{fridgeOption:'wolnostojaca'}]:opt.v==='dolna_podblatowa'?[{podFrontMode:'brak'},{podFrontMode:'szuflady'}]:opt.v==='uchylne'?[{flapVendor:'blum',flapKind:'HF_top'}]:[];
  for(const mode of modes){cab.details={...cab.details,...mode};fronts.generateFrontsForCabinet('kuchnia',cab);assert.equal(c.validate(payload,{local:true}),true,'Native special front mode '+JSON.stringify(mode));if(mode.flapKind==='HF_top')assert.equal(room.fronts.length,2);}
  if(opt.v==='uchylne'){
   // PCV must be attached to flap panels, not ordinary door fronts.
   const edges={w1:true,w2:false,h1:false,h2:true};
   for(const kind of ['HKI','HF_top']){
    cab.details={...cab.details,flapVendor:'blum',flapKind:kind};
    fronts.ensureFrontCountRules(cab);fronts.generateFrontsForCabinet('kuchnia',cab);
    const actual=r.FC.frontHardware.getCabinetFrontPartsForLocalDraft(room,clone(cab));
    const actualRoles=Array.from(actual.flatMap(part=>part.partRoleIds||[])).sort();
    const expectedRoles=kind==='HF_top'?['front.flap.left','front.flap.right']:['front.flap.single'];
    assert.deepEqual(actualRoles,expectedRoles,'Only native flap PCV roles '+type+'/'+kind);
    // Convert both VM-owned arrays and tuples into Node's assertion realm.
    // Every dimension and the strict equality assertion are unchanged.
    const geom=Array.from(actual.filter(part=>part.sourceFamily==='front')
      .flatMap(part=>Array.from({length:part.qty},()=>[Number(part.a),Number(part.b)])),
      pair=>Array.from(pair)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const stored=Array.from(room.fronts.map(f=>[Number(f.width),Number(f.height)]),
      pair=>Array.from(pair)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    assert.deepEqual(geom,stored,'Flap material geometry must match stored native fronts');
    assert.equal(stored.length,kind==='HF_top'?2:1,'One flap vs two stacked HF top fronts');
    room.production={partOverrides:{native:Object.fromEntries(actualRoles.map(role=>[role,{edges:clone(edges)}]))}};
    const unchanged=clone(room);assert.equal(c.validate(payload,{local:true}),true,'Flap PCV accepted '+type+'/'+kind);
    assert.deepEqual(clone(room),unchanged,'Flap validation must not mutate persisted data');
    const wrong=clone(payload);
    wrong.project.projectData.kuchnia.production.partOverrides.native['front.door.single']={edges:clone(edges)};
    assert.throws(()=>c.validate(wrong,{local:true}),e=>e.code==='LF_PROJECT_SCHEMA_BLOCKED'&&e.reason==='EXPORT_PCV_ROLE_INVALID','Door PCV cannot masquerade as flap');
    const wrongFlap=clone(payload);
    wrongFlap.project.projectData.kuchnia.production.partOverrides.native[kind==='HF_top'?'front.flap.single':'front.flap.left']={edges:clone(edges)};
    assert.throws(()=>c.validate(wrongFlap,{local:true}),e=>e.code==='LF_PROJECT_SCHEMA_BLOCKED'&&e.reason==='EXPORT_PCV_ROLE_INVALID','Wrong flap count role refused');
    delete room.production;
   }
  }
  console.log('PASS local/native '+type+'/'+opt.v);n++;
 }
 const A=r.FC.cabinetAppearance,patterns=A.catalog();
 assert.equal(new Set(patterns.map(row=>row.key)).size,patterns.length,'Each selectable family has a unique pattern key');
 for(const type of ['stojąca','wisząca','moduł'])for(const opt of fronts.getSubTypeOptionsForType(type))
  assert.ok(patterns.some(row=>row.type===type&&row.sample.subType===opt.v),'Pattern for '+type+'/'+opt.v);
 const sample=patterns.find(row=>row.type==='stojąca'&&row.sample.subType==='szuflady'&&row.sample.details.drawerLayout==='5_equal');
 assert.equal(A.write({[sample.key]:'contrast',invented:'handles'}),true);
 assert.deepEqual(clone(A.read()),{[sample.key]:'contrast'});
 assert.equal(A.key({...sample.sample,width:90,height:95}),sample.key);
 for(const name of ['ui/drawing-geometry','ui/drawing-canvas','ui/drawing-3d-equipment','ui/drawing-3d-fronts','ui/drawing-3d-scene'])
  new Function('window',fs.readFileSync('js/app/'+name+'.js','utf8'))(r.s);
 r.s.document={createElement:()=>({getContext:()=>({fillStyle:'#000000'})})};
 r.FC.drawingCanvas={...r.FC.drawingCanvas,cabinetFinish:()=>({color:'#fbfaf5'})};
 const countertopZ=depth=>depth*10;
 for(const row of patterns){
  const cab=row.sample,{mesh,center,span}=r.FC.drawing3dScene.sample({cabinet:cab,appearance:{}});
  assert.ok(mesh.length>=36*6&&mesh.every(Number.isFinite)&&center.every(Number.isFinite)&&span>0,row.name);
  const depths=new Set(mesh.filter((_,index)=>index%6===2));
  if(cab.subType==='zmywarkowa'){
   assert.equal(cab.width,Number(A.variant(cab)),'Dishwasher preview follows the selected width');
   assert.ok(depths.has(countertopZ(cab.depth)+4)&&depths.has(countertopZ(cab.depth)+23),
    'Appliance face and furniture front must use different planes');
   assert.ok(depths.has(countertopZ(cab.depth)-70),'Dishwasher body is recessed 70 mm below its door');
   const lower=mesh.flatMap((v,i)=>i%6===2&&mesh[i-1]<120&&v<=countertopZ(cab.depth)?[v]:[]);
   assert.equal(Math.max(...lower),countertopZ(cab.depth)-70);
  }
  if(cab.subType==='piekarnikowa')
   assert.ok(depths.has(countertopZ(cab.depth)+(A.variant(cab)==='microwave'?27:31)),'Oven handle has an actual projection');
  if(cab.subType==='lodowkowa'&&A.variant(cab)==='wolnostojaca'){
   const gripHeights=mesh.flatMap((v,i)=>i%6===2&&v===countertopZ(cab.depth)+40?[mesh[i-1]]:[]);
   assert.ok(gripHeights.length&&Math.min(...gripHeights)>400&&Math.max(...gripHeights)<1000,
    'Fridge and freezer grips must sit next to the door split');
  }
 }
 for(const equipment of Object.keys(A.appliances).filter(kind=>!['free-fridge','built-in-fridge','dishwasher','tall','compact','microwave'].includes(kind))){
  const {mesh,center,span}=r.FC.drawing3dScene.sample({equipment,appearance:{}});
  assert.ok(mesh.length>=36*6&&mesh.every(Number.isFinite)&&center.every(Number.isFinite)&&span>0,equipment);
 }
 const standing=patterns.find(row=>row.type==='stojąca'&&row.sample.subType==='standardowa');
 const settings={dimensions:{[standing.key]:{width:{mm:740,locked:true}},
  [A.applianceKey('dishwasher')]:{depth:{mm:551,locked:false}},
  [A.applianceKey('built-in-fridge')]:{depth:{mm:535,locked:false}}}};
 assert.ok(A.write(settings));
 assert.deepEqual(A.equipmentDimensions('dishwasher').depth,{mm:550,locked:true});
 assert.equal(A.equipmentDimensions('built-in-fridge').depth.mm,535);
 const sized=clone(standing.sample);
 A.applyCabinetSize(sized);
 assert.equal(sized.width,74);
 assert.equal(sized.details.patternDimensionsLocked.width,74);
 assert.equal(standing.sample.width,60);
 const fittedMesh=r.FC.drawing3dScene.sample({cabinet:sized,appearance:{}}).mesh;
 const footFront=Math.max(...fittedMesh.filter((v,i)=>i%6===2&&fittedMesh[i-1]<100));
 assert.equal(footFront,sized.depth*10-70);
 A.write({});
 for(const preset of ['A','C','D']){
  const {mesh}=r.FC.drawing3dScene.sample({preset,appearance:{}});
  assert.ok(mesh.length>36*6&&mesh.every(Number.isFinite),preset);
  const frontTriangles=[];
  for(let n=0;n<mesh.length;n+=18){
   if([n+2,n+8,n+14].every(i=>mesh[i]===578))
    frontTriangles.push([n+1,n+7,n+13].map(i=>mesh[i]));
  }
  assert.equal(frontTriangles.length,4,'Exactly two shared furniture panels for set '+preset);
  assert.ok(frontTriangles.every(tri=>Math.min(...tri)===101),'The shared doors cover the set above the feet');
 }
 for(const presetId of ['A','C','D'])for(const frontCount of [1,2]){
  const project=r.row();for(const value of Object.values(project.projectData))if(value&&Array.isArray(value.cabinets)){value.cabinets=[];value.fronts=[];value.sets=[];delete value.production;delete value.layout;}
  const room=project.projectData.kuchnia,set={id:'set-native',presetId,number:1,frontCount,frontMaterial:'laminat',frontColor:'',params:{presetId,hB:82,hTop:50,...(presetId==='A'?{w1:60,w2:60}:{w:60}),...(presetId==='D'?{hM:70}:{})}};
  room.sets=[set];room.cabinets=[{id:'member',setId:set.id,setPreset:presetId,setNumber:1,type:'stojąca',subType:'standardowa',width:60,height:82,depth:51,frontCount:2,details:{}}];
  room.fronts=clone(r.FC.frontHardware.deriveSetFrontsFromRecord(room,set.id)).map((f,i)=>({...f,id:'set-front-'+i}));
  room.production={setGroupOverrides:{[set.id]:Object.fromEntries(room.fronts.map(f=>[f.groupRoleId,{edges:{w1:true,w2:false,h1:false,h2:true}}]))}};
  const payload={project,investor:r.FC.investors.readAll().find(i=>i.id===project.investorId),offers:[]},before=clone(room);assert.equal(c.validate(payload,{local:true}),true);assert.deepEqual(clone(room),before);
  for(const mutate of [r=>r.sets[0].number=0,r=>r.sets[0].frontCount=3,r=>r.fronts[0].width+=1,r=>r.cabinets[0].setNumber=99,r=>r.sets[0].presetId='future']){const bad=clone(payload);mutate(bad.project.projectData.kuchnia);assert.throws(()=>c.validate(bad,{local:true}));}
 }
 console.log('PASS native sets A/C/D, 1/2 fronts, set PCV and invalid set geometry/relations');
 console.log('local-cabinet-validation: '+n+' creator variants PASS, negative geometry and unchanged pilot refusal');
})().catch(e=>{console.error(e.code,e.reason,e.stack||e);process.exitCode=1;});
