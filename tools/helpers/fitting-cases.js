'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');

module.exports=function fittingCases(context,f){
  for(const name of ['fitting-shapes','fitting-models','drawing-3d-fittings','drawing-3d-motion','fitting-gallery']){
    const filename=path.join(__dirname,'../../js/app/ui',name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename});
  }
  const gallery=f.fittingGallery;
  assert.equal(gallery.identify({id:'screw',name:'Wkręt do montażu zawiasu'}),null);
  const known=['nerka','magic_corner','sorter','cutlery','cutlery_300','cutlery_400','cutlery_500','cutlery_700','cutlery_800','cutlery_900','servo','junior'].map(key=>({id:'hw_realization_kitchen_'+key}));
  known.push({id:'hinge',name:'Zawias GTV 110°'},{id:'lift',name:'AVENTOS HK-S'},...f.hardwareCargoCatalog.specs,...f.hardwareCatalogSeedData.rackSpecs);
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
  function view(subType,details={},extra={},mirrored=false,surfaces=[]){
    const id='unit',c={id,type:'stojąca',subType,width:60,height:82,depth:56,frontCount:1,
      openingSystem:'uchwyt klienta',details,...extra};
    const elevation=c.type==='wisząca'?1458:c.type==='moduł'?820:0;
    const drawing2d={version:1,walls:[{id:1,length:1100,height:2600}],placements:[{cabinetId:id,wallId:1,along:50,elevation,rotation:0,inset:0,mirrored}],obstacles:[],surfaces};
    const room={cabinets:[c],sets:[],fronts:[],settings:{legHeight:10,bottomHeight:82},drawing2d};
    const walls=f.drawingGeometry.walls(drawing2d),options={room,walls,obstacles:[],surfaces,items:f.drawingCanvas.itemsForRoom(room,walls)};
    const before=JSON.stringify(room),scene=f.drawing3dScene.build(options);
    assert.ok(scene.mesh.every(Number.isFinite));
    const input={value:100,validity:{valid:true}};
    let mesh;
    const controls=f.drawing3dMotion.controls(scene,options,next=>mesh=next,input);
    for(const fixed of scene.stationary){
      controls.toggleHit(fixed.item,fixed.start);
      assert.deepEqual(mesh,scene.mesh,'A fixed hood does not trigger a nearby door');
    }
    function exercise(kind,axis,count=1){
      const entries=scene.motions.filter(e=>e.assembly.kind===kind);
      assert.equal(entries.length,count,subType+' / '+kind);
      for(const row of entries){
        assert.equal(row.axis,axis,subType+' axis');
        assert.ok(row.end>row.start);
        const test=offset=>{
          controls.toggleHit(row.item,offset);
          assert.ok(mesh.every(Number.isFinite));
          if(kind==='built-in-fridge'){
            assert.equal(!!scene.fittings.mesh.length,!!details.requiresFurnitureHinges,'Furniture hinges only on sliding fridge fronts');
          }
          assert.ok(mesh.slice(row.start,row.end).some((n,i)=>n!==scene.mesh[i+row.start]),kind+' opens');
          assert.deepEqual(mesh.slice(0,row.start),scene.mesh.slice(0,row.start),kind+' static housing');
          assert.deepEqual(mesh.slice(row.end),scene.mesh.slice(row.end),kind+' independent parts');
          controls.toggleHit(row.item,row.start);
          assert.deepEqual(mesh,scene.mesh,kind+' closes');
        };
        test(row.end-18);
        if(row.hitStart!=null)test(row.hitStart);
        const points=f.drawing3dMotion.vertices(scene.mesh,row,row.travel||90);
        assert.ok(Math.max(...points.map(p=>p.y))>row.origin.y+60,kind+' swings outward');
        if(axis==='bottom')assert.ok(Math.min(...points.map(p=>p.height))>=0);
      }
      assert.equal(JSON.stringify(room),before,'Appliance movement must not edit the project');
      return entries[0];
    }
    return {scene,exercise};
  }
  view('piekarnikowa',{ovenHeight:60}).exercise('tall','bottom');
  view('piekarnikowa',{ovenHeight:45}).exercise('compact','bottom');
  for(const mirrored of [false,true]){
    const module=view('piekarnikowa',{ovenModule:{cover:'door',appliances:[{kind:'microwave',heightMm:380},{kind:'tall',heightMm:600}]}},{type:'moduł',height:140},mirrored);
    module.exercise('microwave',mirrored?'right':'left');
    module.exercise('tall','bottom');
    view('lodowkowa',{fridgeOption:'wolnostojaca',fridgeFrontCount:2},{height:200},mirrored).exercise('free-fridge',mirrored?'left':'right',2);
    view('lodowkowa',{fridgeOption:'zabudowa',fridgeFrontCount:2},{height:200},mirrored).exercise('built-in-fridge',mirrored?'right':'left',2);
    view('lodowkowa',{fridgeOption:'zabudowa',fridgeFrontCount:2,requiresFurnitureHinges:true},{height:200},mirrored).exercise('built-in-fridge',mirrored?'right':'left',2);
    view('lodowkowa',{fridgeOption:'wolnostojaca',fridgeFreeOption:'obudowa'},{height:207,width:65},mirrored).exercise('free-fridge',mirrored?'left':'right',2);
    assert.equal(view('lodowkowa',{fridgeOption:'wolnostojaca',fridgeFreeOption:'podest'},{height:13.6},mirrored).scene.motions.length,0);
    view('zmywarkowa',{dishWasherWidth:45},{width:45},mirrored).exercise('appliance-front','bottom');
    for(const [subType,kind] of [['pralka','washer'],['suszarka','dryer'],['mikrofalówka','microwave']])
      view(subType,{},{},mirrored).exercise(kind,mirrored?'right':'left');
  }
  for(const [subType,kind] of [['podgrzewacz_szufladowy','warming-drawer'],['ekspres_do_zabudowy','coffee-machine'],['okap_teleskopowy','hood']])
    view(subType).exercise(kind,'slide');
  for(const subType of ['okap_kominowy','okap_wyspowy','okap_podszafkowy','plyta'])
    assert.equal(view(subType).scene.motions.length,0);
  const overhead={type:'wisząca',depth:36,height:80};
  const led=profilePosition=>[{id:'under',kind:'led',work:{profilePosition,lighting:{enabled:true}},
    sections:[{cabinetIds:['unit'],wallId:1,along:50,inset:0,length:600,depth:360,elevation:1440,height:18}]}];
  const fixed={hoodVariant:'podszafkowa',equipmentDepthsMm:{'under-hood':280}};
  const values=(scene,range,index)=>scene.mesh.slice(range.start,range.end).filter((_,i)=>i%6===index);
  const low=scene=>Math.min(...values(scene,scene.cabinetRanges[0],1));
  const under=view('okap',fixed,overhead,false,led('front')).scene;
  assert.equal(under.motions.length,1,'Only the cabinet door moves above a fixed hood');
  assert.equal(under.stationary.length,1);
  assert.equal(Math.max(...values(under,under.stationary[0],2)),298,'280 mm core near the wall keeps the front LED clear');
  assert.equal(low(under),1435,'5 mm below the LED panel');
  assert.equal(low(view('okap',fixed,overhead).scene),1453,'5 mm below an uncovered cabinet');
  const board=scene=>scene.boards.find(b=>b.plane==='led');
  function area(scene){
    const b=board(scene),x=values(scene,b,0),y=values(scene,b,1),z=values(scene,b,2);
    let sum=0;
    for(let i=0;i<x.length;i+=3)if(y[i]===1440&&y[i+1]===1440&&y[i+2]===1440)
      sum+=Math.abs((x[i+1]-x[i])*(z[i+2]-z[i])-(x[i+2]-x[i])*(z[i+1]-z[i]))/2;
    return sum;
  }
  assert.equal(area(under),600*360-520*280,'The fixed hood has a real opening in the panel');
  for(const height of [4,4.5,6.2]){
    const {exercise,scene}=view('okap',{hoodVariant:'z_szufladka',hoodDrawerHeightCm:height,
      equipmentDepthsMm:{hood:285}},overhead,false,led('back'));
    const hood=exercise('hood','slide'),door=scene.motions.find(r=>r.assembly.kind==='door');
    assert.equal(scene.motions.length,2,'Only the hood and its cabinet door');
    assert.equal(hood.bottom,1458);
    assert.equal(hood.top-hood.bottom,height*10);
    assert.equal(hood.origin.y,381,'Aligned with a 360 mm cabinet, 3 mm gap and 18 mm door');
    assert.ok(door.bottom>=hood.top);
    assert.equal(door.assembly.low,hood.top);
    assert.equal(area(scene),600*(360-285),'A rear strip remains for the LED');
    assert.ok(scene.marks.some(mark=>mark.led));
  }
  return function checkScene(scene,room){
    const before=JSON.stringify(room);
    const result=f.drawing3dFittings.build(scene,new Map(scene.motions.map((_,i)=>[i,.85])),room);
    assert.ok(!result.unavailable&&result.mesh.length&&result.mesh.every(Number.isFinite));
    assert.ok(result.hits.every(row=>scene.motions.some(m=>m.item===row.item&&m.start===row.offset)));
    assert.equal(JSON.stringify(room),before,'Opening must not mutate cabinet or project data');
  };
};
