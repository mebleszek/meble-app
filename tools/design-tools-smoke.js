'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function main(){
  const context={window:{FC:{}},structuredClone};
  for(const name of ['ui/drawing-geometry.js','project/project-export-contract.js','ui/drawing-survey.js','ui/drawing-layout-suggestions.js',
    'ui/drawing-3d-motion.js','ui/drawing-3d-ar.js','investor/delivery-simulator.js']){
    const file=path.join(__dirname,'..','js/app',name);vm.runInNewContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  const {drawingSurvey,drawingGeometry:G,projectExportContract,drawingLayoutSuggestions,deliverySimulator,drawing3dMotion,drawingRoomAr}=context.window.FC;
  const read=(kind,value,index)=>({source:'laser',wallId:1,depth:600,along:0,height:630,note:'Odczyt przy listwie',id:'measure-'+index,kind,value});
  const readings=[['width',3008],['width',2998],['floor',995],['floor',1007],['ceiling',1529],['ceiling',1537],
    ['side-a',3000],['side-b',2000],['diagonal',3650]].map(([kind,value],index)=>read(kind,value,index));
  const summary=drawingSurvey.summarize(readings);
  assert.equal(summary.minimum,2998);assert.equal(summary.envelope,2524);assert.ok(Math.abs(summary.angle-91.54)<.02);
  assert.equal(summary.widthRange,10);assert.equal(summary.floorRange,12);assert.equal(summary.ceilingRange,8);
  assert.equal(summary.wallRange,null);
  assert.equal(drawingSurvey.summarize([...readings,read('offset',-8,20),read('offset',4,21)]).wallRange,12);
  assert.equal(drawingSurvey.summarize([...readings.slice(0,-1),read('diagonal',6000,9)]).angle,false);
  const drawing={version:1,walls:[{id:1,length:3200,height:2600}],placements:[],survey:{readings,revisions:[2,9]}};
  assert.doesNotThrow(()=>projectExportContract.validateDrawing(drawing,[]));
  assert.throws(()=>projectExportContract.validateDrawing({...drawing,survey:{readings,revisions:[3,2]}},[]),error=>error.code==='EXPORT_INVALID_FIELD');
  assert.throws(()=>projectExportContract.validateDrawing({...drawing,survey:{readings:[{...readings[0],wallId:5}],revisions:[]}},[]),error=>error.code==='EXPORT_INVALID_FIELD');
  const unit=(id,subType,width)=>({id,type:'stojąca',subType,width,height:82,depth:53});
  const cabinets=[unit('sink','zlewowa',60),unit('drawers','szuflady',60),unit('plain','standardowa',90)];
  const fixed={cabinetId:'sink',wallId:1,along:1000,inset:0,elevation:0,rotation:0};
  const room={cabinets,settings:{legHeight:0},drawing2d:{...drawing,placements:[fixed]}};
  context.window.FC.drawingCanvas={itemsForRoom(room,walls){return room.drawing2d.placements.map(p=>{
    const cabinet=room.cabinets.find(cab=>cab.id===p.cabinetId),wall=walls.find(wall=>wall.id===p.wallId),dimensions=G.size(cabinet,p.rotation,room);
    return {p,cabinet,wall,dimensions,box:G.planBox(wall,p,dimensions),label:cabinet.id};
  });}};
  const before=JSON.stringify(room),candidates=drawingLayoutSuggestions.propose(room,1,['drawers','plain'],20);
  assert.ok(candidates.length>=2);
  for(const variant of candidates){
    assert.equal(variant.drawing.placements[0],fixed);
    const items=context.window.FC.drawingCanvas.itemsForRoom({...room,drawing2d:variant.drawing},G.walls(drawing));
    assert.equal(G.warnings(items,[]).size,0);
  }
  assert.equal(JSON.stringify(room),before);
  assert.throws(()=>drawingLayoutSuggestions.propose(room,1,['sink'],0),/proste dolne/);
  const adjacent={...room,drawing2d:{...drawing,walls:[{id:1,length:1600,height:2600},{id:2,length:2200,height:2600}],
    placements:[{...fixed,wallId:2,along:0}]}};
  const nearCorner=drawingLayoutSuggestions.propose(adjacent,1,['drawers'],0);
  assert.ok(nearCorner.some(variant=>variant.placements[0].along===470),'Right-aligned variant fits before the adjacent cabinet');
  const across={...room,drawing2d:{...drawing,walls:[{id:1,length:1100,height:2600},{id:2,length:1450,height:2600}],placements:[]}};
  const multiple=drawingLayoutSuggestions.propose(across,[1,2],['drawers','plain'],20);
  assert.ok(multiple.length);
  for(const variant of multiple){
    assert.equal(new Set(variant.placements.map(p=>p.wallId)).size,2);
    const items=context.window.FC.drawingCanvas.itemsForRoom({...across,drawing2d:variant.drawing},G.walls(across.drawing2d));
    assert.equal(G.warnings(items,[]).size,0);
  }
  const vehicle={w:1700,d:2900,h:1800,doorW:1600,doorH:1700,doorX:50,wheels:[{x:0,y:800,w:320,d:650,h:350},{x:1380,y:900,w:320,d:700,h:350}]};
  const pack=deliverySimulator.pack(vehicle,[{name:'Boki w folii',w:570,d:2300,h:170,qty:2},{name:'Za szeroka paczka',w:1100,d:2400,h:170,qty:1},{name:'Wysoki słupek',w:350,d:400,h:1740,qty:1}]);
  assert.equal(pack.trips.length,2);assert.equal(pack.trips.flat().length,2);
  assert.ok(pack.trips.flat().every(item=>item.x>=320&&item.x+item.w<=1380));
  assert.deepEqual(Array.from(pack.unloaded,x=>x.label),['Za szeroka paczka','Wysoki słupek']);
  assert.equal(deliverySimulator.pack({...vehicle,wheels:[]},[{name:'Szersza paczka',w:1100,d:2400,h:170,qty:1}]).unloaded.length,0);
  const front={origin:{x:0,y:0},far:{x:500,y:0},outside:{x:0,y:1},bottom:100,top:700,start:0,end:12};
  const mesh=[0,100,0,1,1,1,500,700,0,1,1,1],p=drawing3dMotion.vertices(mesh,front,90)[1];
  assert.ok(Math.abs(p.x)<.001);assert.equal(p.y,500);
  const hit=drawing3dMotion.limits(mesh,front,[{label:'Sąsiad',low:0,high:1000,box:{left:100,right:320,top:150,bottom:400}}],90);
  assert.ok(hit.value>0&&hit.value<90);assert.equal(hit.label,'Sąsiad');
  const slide={...front,travel:480,far:undefined},wide=[0,100,0,1,1,1,500,700,18,1,1,1];
  assert.deepEqual(JSON.parse(JSON.stringify(drawing3dMotion.vertices(wide,slide,150))),[{x:0,y:150},{x:500,y:168}]);
  assert.equal(drawing3dMotion.limits(wide,slide,[{label:'Bok',low:0,high:1000,box:{left:100,right:320,top:150,bottom:400}}],480).value,134);
  const ar=Array.from(drawingRoomAr.meters({mesh,contentsEnd:mesh.length}));
  assert.equal(ar[6]-ar[0],.5);assert.ok(Math.abs(ar[7]-.7)<1e-6);assert.deepEqual(mesh,[0,100,0,1,1,1,500,700,0,1,1,1]);
  const horizontal=(x,y,z,normal=1)=>({position:{x,y,z},matrix:[1,0,0,0,0,normal,0,0,0,0,1,0,0,0,0,1]});
  const floor=horizontal(5,-.05,-6),desk=horizontal(5,.85,-6),wall=horizontal(5,0,-6,0),viewer=horizontal(3,1.65,-4);
  assert.equal(drawingRoomAr.floorTarget([desk,wall],0,.25),null);
  assert.equal(drawingRoomAr.floorTarget([desk,wall,floor],0,.25),floor);
  const centered=drawingRoomAr.placement(floor,viewer,drawingRoomAr.heading(viewer));
  assert.deepEqual(Array.from(centered.anchor),[3,-.05,-4]);
  assert.equal(centered.scale,100);
  assert.equal(drawingRoomAr.adjusted(centered,'grow',0).scale,105);
  assert.equal(drawingRoomAr.adjusted(centered,'shrink',0).scale,95);
  assert.equal(drawingRoomAr.adjusted(centered,'turnRight',0).angle,Math.PI/36);
  assert.equal(drawingRoomAr.adjusted(centered,'turnLeft',0).angle,-Math.PI/36);
  assert.deepEqual(Array.from(drawingRoomAr.adjusted(centered,'right',0).anchor),[3.05,-.05,-4]);
  assert.deepEqual(Array.from(drawingRoomAr.adjusted(centered,'down',0).anchor),[3,-.1,-4]);
  assert.deepEqual(Array.from(centered.anchor),[3,-.05,-4]);
  const lookingDown={matrix:[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]};
  assert.ok(Math.abs(drawingRoomAr.heading(lookingDown))<1e-12);
  console.log('PASS design tools: survey references/revisions, collision-free layout, wheel arches and wrapped bundles, door sweep and AR scale');
}
if(require.main===module)main();
module.exports={main};
