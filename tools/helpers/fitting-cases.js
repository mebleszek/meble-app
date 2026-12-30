'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');

module.exports=function fittingCases(context,f){
  for(const name of ['fitting-shapes','fitting-models','drawing-3d-fittings','drawing-3d-motion','fitting-gallery']){
    const filename=path.join(__dirname,'../../js/app/ui',name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename});
  }
  const gallery=f.fittingGallery;
  assert.equal(gallery.identify({id:'screw',name:'Wkręt do montażu zawiasu'}),null);
  const known=['nerka','magic_corner','sorter','cutlery','rack','rack2','servo','junior'].map(key=>({id:'hw_realization_kitchen_'+key}));
  known.push({id:'hinge',name:'Zawias GTV 110°'},{id:'lift',name:'AVENTOS HK-S'},...f.hardwareCargoCatalog.specs);
  for(const family of ['gtv_axis_pro','blum_tandembox_antaro','blum_merivobox','blum_legrabox']){
    const spec=f.hardwareDrawerCatalog.allSpecs().find(row=>row.family===family&&row.productKind==='system');
    assert.ok(spec,family);known.push(spec);
  }
  for(const item of known){
    const ref=gallery.identify(item);
    assert.ok(ref,item.id);
    const sample=gallery.sample(ref);
    assert.ok(sample.span>0&&sample.mesh.length>0&&sample.mesh.length%18===0&&sample.mesh.every(Number.isFinite),item.id);
  }
  function channel(depth){
    const id='drawer-cargo',c={id,type:'stojąca',subType:'standardowa',width:40,height:82,depth,frontCount:1,
      openingSystem:'krawędziowy HEXA GTV',details:{drawerBottomColor:'white',insideMode:'szuflady_wew',innerDrawerType:'systemowe',
        innerDrawerBrand:'blum',innerDrawerModel:'merivobox',innerDrawerCount:2,shelves:0,kitchen:{channel:true}}};
    const drawing2d={version:1,walls:[{id:1,length:1100,height:1050}],placements:[{cabinetId:id,wallId:1,along:50,elevation:0,rotation:0,inset:0}],obstacles:[],surfaces:[]};
    const room={cabinets:[c],sets:[],fronts:[],settings:{legHeight:10,bottomHeight:82},drawing2d};
    room.fronts=f.cabinetFronts.previewFrontsForCabinet(room,c).map(r=>({...r,cabId:id}));
    const walls=f.drawingGeometry.walls(drawing2d),options={room,walls,obstacles:[],surfaces:[],items:f.drawingCanvas.itemsForRoom(room,walls)};
    const scene=f.drawing3dScene.build(options),row=scene.motions[0],before=JSON.stringify(room);
    assert.equal(row.axis,'slide');
    const input={value:50,validity:{valid:true}};
    let mesh;
    const controls=f.drawing3dMotion.controls(scene,options,next=>mesh=next,input);
    controls.toggleHit(row.item,row.start);
    assert.ok(scene.fittings.mesh.length&&!scene.fittings.unavailable);
    const boxes=row.assembly.insideBoxes;
    if(depth===51)assert.equal(boxes.length,2);
    assert.equal(!!scene.fittings.approximate,boxes.length<2);
    for(const {start} of [row,...boxes]){
      assert.ok(Math.abs(Math.hypot(mesh[start]-scene.mesh[start],mesh[start+2]-scene.mesh[start+2])-row.travel/2)<.01);
    }
    controls.reset();assert.equal(scene.fittings,null);assert.deepEqual(mesh,scene.mesh);
    assert.equal(JSON.stringify(room),before);
  }
  channel(51);channel(56);
  return function checkScene(scene,room){
    const before=JSON.stringify(room);
    const result=f.drawing3dFittings.build(scene,new Map(scene.motions.map((_,i)=>[i,.85])),room);
    assert.ok(!result.unavailable&&result.mesh.length&&result.mesh.every(Number.isFinite));
    assert.ok(result.hits.every(row=>scene.motions.some(m=>m.item===row.item&&m.start===row.offset)));
    assert.equal(JSON.stringify(room),before,'Opening must not mutate cabinet or project data');
  };
};
