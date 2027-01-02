'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function checkBoards(f,s){
  const {drawing3dBoards:boards,drawing3dDecor:decor,drawing3dTextures:textures}=f;
  const oak={name:'Halifax',manufacturer:'Egger',symbol:'H1180 ST37',materialType:'laminat',hasGrain:true};
  const desc=decor.describe(oak);
  assert.equal(desc.w,1300);assert.equal(desc.h,2800);
  assert.equal(desc.scale,'scan');assert.equal(desc.alongX,0);
  assert.equal(decor.describe({...oak,symbol:'H1180 ST7'}),null);
  const entries=Object.keys(f.decorSources);
  for(const key of entries){
    const [brand,n,st,kind]=key.split(':');
    const source=decor.describe({manufacturer:brand==='E'?'EGGER':'SWISS KRONO',symbol:n+' '+st,materialType:kind||'laminat'});
    assert.ok(source.w>0&&source.h>0&&source.offset+source.length<=23787620,key);
  }
  const mesh=[],rec=boards.recorder(mesh);
  const slab={point:(x,y)=>({x:x*600,y})};
  const cab={frontColor:oak.name};
  const part={name:'Front',material:'Front: laminat • Halifax',a:60,b:72};
  const original=f.cabinetCutlist.getCabinetCutList,lookup=f.catalogSelectors.findSheetMaterial;
  const options=f.materialPartOptions,store=s.localStorage,key=options.STORAGE_KEY;
  const prev=store.getItem(key);
  try{
    f.cabinetCutlist.getCabinetCutList=()=>[part];
    f.catalogSelectors.findSheetMaterial=name=>name===oak.name?oak:null;
    for(let i=0;i<2;i++){
      const start=mesh.length;
      for(const [x,y] of [[0,0],[600,0],[0,720]])mesh.push(x+600*i,y,0,1,1,1);
      rec.face(start,slab,cab,oak.name,600,720);
    }
    const scene={boards:rec.boards,mesh},before=JSON.stringify(scene);
    const read=direction=>{
      store.setItem(key,JSON.stringify({[options.signatureFromPart(part)]:direction}));
      const result=boards.plan(scene);
      assert.equal(result.used.size,1);
      assert.equal(result.groups.length,2);
      assert.notEqual(result.uv[0],result.uv[9]);
      return result.uv;
    };
    const vertical=read('vertical'),horizontal=read('horizontal');
    const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b);
    near(Math.abs(vertical[3]-vertical[0])*1300,600);
    near(Math.abs(vertical[7]-vertical[1])*2800,720);
    near(Math.abs(horizontal[4]-horizontal[1])*2800,600);
    near(Math.abs(horizontal[6]-horizontal[0])*1300,720);
    assert.equal(JSON.stringify(scene),before);
    const ranges=textures.batches([{first:0,count:9},{first:15,count:3}],[{first:3,count:3,key:1}]);
    assert.equal(ranges.reduce((n,x)=>n+x.count,0),12);
    assert.ok(ranges.every(row=>row.first+row.count<=9||row.first>=15));
  }finally{
    if(prev===null)store.removeItem(key);else store.setItem(key,prev);
    f.cabinetCutlist.getCabinetCutList=original;
    f.catalogSelectors.findSheetMaterial=lookup;
  }
  console.log('PASS texture coordinates, overrides, calibration and glass separation');
}

async function checkBudget(f,roomId,room,base,flags){
  // Controlled prices isolate the search from the separate full browser calculator test.
  const baseline=JSON.stringify([room,base,flags]),original=f.wycenaCore;
  const price=current=>current.cabinets.reduce((n,c)=>n+(c.type==='stojąca'?2150:1150)+
    (c.subType==='szuflady'?930:0)+(c.details.layoutExtra?270:0)+(c.details.cabinetLed?250:0)+(c.subType==='cargo'?700:0),0);
  let count,missing=false;
  try{
    f.wycenaCore={estimateLayout:async(id,current)=>{
      assert.equal(id,roomId);
      assert.ok(++count<=10);
      f.projectExportContract.validateLocalOwnedRoom(current);
      return {total:price(current),missing:missing?['brak']:[]};
    }};
    async function fit(key,budget,overrides={},check=()=>{}){
      count=0;
      const settings={...flags,budget,...overrides};
      const entry=f.layoutOptions.configure(roomId,room,base,settings,key),total=price(entry);
      const result=await f.kitchenBudget.fit({roomId,room,base,settings,entry,total,check,async pause(){}});
      if(!result)return;
      assert.ok(count<=10);
      assert.equal(result.total,price(result.entry));
      assert.ok(result.total<total);
      assert.equal(result.entry.summary.standard,key);
      assert.deepEqual(result.entry.locations,entry.locations);
      const current=f.layoutOptions.fullRoom(room,result.entry);
      f.projectExportContract.validateLocalOwnedRoom(current);
      const saved=f.layoutLibrary.snapshot(current);
      assert.equal(JSON.stringify(f.layoutLibrary.restore(room,saved).cabinets),JSON.stringify(current.cabinets));
      assert.ok(current.drawing2d.surfaces.filter(s=>s.kind==='countertop').every(s=>
        s.sections.every(r=>r.cabinetIds.every(id=>current.cabinets.some(c=>c.id===id)))));
      assert.equal(result.entry.invalid,'');
      return result;
    }
    for(const key of f.kitchenSettings.types){
      const result=await fit(key,15000);
      assert.equal(result.total,16130); // Keep two adjacent cupboards even if only one would fit the cap.
      assert.equal(f.kitchenBudget.upperRun(result.entry),2);
      assert.ok(result.entry.summary.lower<7&&result.entry.summary.upper<5);
      assert.equal(result.entry.summary.incomplete,false);
      assert.ok(result.entry.summary.drawerCount>=1&&result.entry.summary.upper>=1);
      const kick=result.entry.drawing.surfaces.filter(s=>s.kind==='plinth').flatMap(s=>s.sections);
      const sides=kick.filter(s=>s.returnSide);
      assert.ok(sides.length>0&&sides.every(s=>kick.some(r=>!r.returnSide&&s.wallId===r.wallId&&s.length===r.inset)),
        'Budget fit must cap exposed ends of the shortened runs · '+key);
      assert.equal(await fit(key,null),undefined);
      assert.equal(count,0);
    }
    for(const key of ['comfort','premium']){
      const pantry={details:{kitchen:{pantry:true}}},entry={cabinets:[pantry],notes:[]};
      f.kitchenStandards.storage({rule:flags.rules[key],standard:key,features:new Set(),done:new Set(),entry,roomId},[pantry]);
      if(key==='comfort')assert.equal(pantry.details.innerDrawerCount,4);
      else{
        assert.equal(pantry.details.innerDrawerCount,0);
        assert.equal(pantry.details.shelves,4);
        assert.match(entry.notes[0],/4 półki/);
      }
    }
    const bigger=await fit('economy',18000);
    assert.ok(bigger.total>15000&&bigger.total<=18000);
    assert.ok(bigger.entry.summary.lower+bigger.entry.summary.upper>7);
    assert.equal((await fit('economy',16130)).total,16130);
    assert.equal((await fit('economy',16129.99)).total,16130); // one grosz short of the usable minimum
    assert.equal((await fit('economy',21999)).total,21730);
    assert.equal(await fit('economy',22000),undefined);
    assert.equal(count,0);
    const impossible=await fit('standard',100);
    assert.ok(impossible.total>100);
    assert.equal(impossible.entry.summary.drawerCount,1);
    assert.ok(impossible.entry.summary.upper>0);
    assert.equal((await fit('standard',15000,{drawers:'none'})).entry.summary.drawerCount,0);
    assert.equal((await fit('standard',15000,{upper:'none'})).entry.summary.upper,0);
    const fixed=await fit('standard',15000,{locks:['cargo','quantity']});
    assert.equal(fixed.entry.summary.drawerCount,2);
    assert.ok(fixed.entry.summary.extras.includes('Cargo'));
    assert.equal((await fit('standard',15000,{drawers:'two'})).entry.summary.drawerCount,2);
    assert.ok((await fit('standard',15000,{chosen:['rack']})).entry.summary.extras.includes('Ociekarka'));
    const same=await fit('standard',15000,{sameLayout:true});
    assert.deepEqual(same.entry.drawing.placements,structuredClone(base.drawing.placements));
    missing=true;
    assert.equal(await fit('economy',15000),undefined);
    let checks=0;
    await assert.rejects(fit('economy',15000,{},()=>{if(++checks>2)throw Error('closed');}),/closed/);
    assert.equal(JSON.stringify([room,base,flags]),baseline);
    // Real geometry and pins. Make the desired footprint uniquely affordable so
    // this tests generation, not a particular configuration of the unit prices.
    const shaped={...room,drawing2d:{...room.drawing2d,walls:[3200,2400,2900].map((length,i)=>({id:i+1,length,height:2600}))}};
    const footprint=r=>new Set(r.drawing2d.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections.map(t=>t.wallId)));
    const shapeBefore=JSON.stringify(shaped);
    async function shape(walls,expected,extra={}){
      const search={walls,rules:flags.rules,sink:{wallId:1,along:750},dishwasher:{width:450},oven:{},hob:{},hood:{},fridge:{width:600,height:2000}};
      const settings={...flags,standard:'economy',upperWalls:walls,requiredHood:true,budget:20000,...extra};
      const choices=f.kitchenStandards.plan(settings,search,false,opt=>f.drawingLayoutSuggestions.propose(roomId,shaped,opt));
      const {entry,base}=f.kitchenPlanner.select(roomId,shaped,choices,settings).best.economy;
      const trace=[];
      f.wycenaCore.estimateLayout=async(id,current)=>{
        f.projectExportContract.validateLocalOwnedRoom(current);
        const use=[...footprint(current)].sort().join();
        const corners=current.cabinets.filter(c=>c.subType==='rogowa_slepa');
        const match=!corners.length&&use===expected;
        trace.push([use,corners.length]);
        return {total:match?20000:26000,missing:[]};
      };
      const others=[];
      const result=await f.kitchenBudget.fit({roomId,room:shaped,base,entry,total:30000,settings,check(){},async pause(){},collect:r=>others.push(r)});
      if(extra.budget===100){
        const all=[result,...others];
        assert.ok(all.length>=2&&all.length<=3);
        assert.equal(new Set(all.map(r=>f.kitchenBudget.signature(r.entry))).size,all.length);
      }
      assert.ok(trace.length<=10);
      if(!expected)return {trace,result};
      assert.equal(result.total,20000);
      assert.deepEqual(trace[0],[expected,0]);
      const row=result.entry;
      assert.ok(row.summary.drawerCount>=1);
      assert.ok(row.cabinets.some(c=>c.type==='wisząca'&&c.subType!=='okap'));
      for(const role of ['sink','dishwasher','oven','hob','fridge'])assert.ok(row.locations[role]);
      assert.equal(row.locations.sink.wallId,1);
      assert.equal(row.locations.sink.along,750);
      assert.ok(row.cabinets.some(c=>c.subType==='okap'));
      assert.equal(row.drawing.walls.length,3);
      assert.equal(row.drawing.obstacles.length,shaped.drawing2d.obstacles.length);
      assert.equal(row.invalid,'');
      return row;
    }
    await shape([1,2,3],null,{budget:100});
    const parallel=await shape([1,2,3],'1,3');
    assert.match(parallel.alternative,/równoległe/);
    const separate=await shape([1,2],'1,2');
    assert.match(separate.alternative,/osobne blaty/);
    const sections=separate.drawing.surfaces.find(s=>s.kind==='countertop').sections;
    const first=sections.find(s=>s.wallId===1),second=sections.find(s=>s.wallId===2);
    assert.ok(Math.max(3200-first.along-first.length,second.along)>=600+flags.rules.clearance);
    assert.ok((await shape([1,2,3],null,{replan:false})).trace.every(([use])=>use==='1,2,3'));
    const small={...room,drawing2d:{...room.drawing2d,walls:[2950,2250,2350].map((length,i)=>({id:i+1,length,height:2600}))}};
    const walls=[1,3],request={walls,rules:flags.rules,sink:{wallId:3,along:0},dishwasher:{width:450},
      oven:{model:'tower',wallId:3},hob:{wallId:1},hood:{},fridge:{wallId:3,width:600,height:2000}};
    const options={...flags,standard:'economy',upperWalls:walls,requiredHood:true,budget:18000};
    const choose=opts=>{
      const choices=f.kitchenStandards.plan(options,opts,false,opt=>f.drawingLayoutSuggestions.propose(roomId,small,opt));
      return f.kitchenPlanner.select(roomId,small,choices,options).best.economy;
    };
    const plan=choose(request);
    assert.equal(plan.entry.locations.dishwasher.along,600);
    assert.equal(plan.entry.locations.oven.along,1050);
    const module=plan.entry.cabinets.find(c=>c.type==='moduł'&&c.subType==='piekarnikowa');
    assert.equal(plan.entry.added.find(p=>p.cabinetId===module.id).along,1050);
    assert.equal(choose({...request,oven:{...request.oven,along:1130}}).entry.locations.oven.along,1130);
    const signature=f.kitchenBudget.signature;
    assert.equal(signature(plan.entry),signature(choose(request).entry));
    assert.notEqual(signature(plan.entry),signature(parallel));
    f.wycenaCore.estimateLayout=async(id,current)=>({total:price(current),missing:[]});
    const result=await f.kitchenBudget.fit({roomId,room:small,...plan,total:price(plan.entry),settings:options,check(){},async pause(){}});
    assert.ok(result.entry.summary.drawerCount>=1);
    const upper=result.entry.cabinets.filter(c=>c.type==='wisząca'&&c.details.kitchen?.tier!==2&&
      result.entry.added.find(p=>p.cabinetId===c.id).wallId===3);
    assert.ok(upper.length>=2);
    assert.equal(upper.reduce((n,c)=>n+c.width*10,0),1050);
    f.projectExportContract.validateLocalOwnedRoom(f.layoutOptions.fullRoom(small,result.entry));
    // Keep an 18 mm end support in addition to the 20 mm ventilation space.
    const supported=length=>f.drawingLayoutSuggestions.propose(roomId,{...room,drawing2d:{...room.drawing2d,
      walls:[{id:1,length,height:2500}]}},{walls:[1],rules:flags.rules,sink:{wallId:1,along:0},
      dishwasher:{wallId:1,width:450},fridge:{wallId:1,width:600,height:2000}});
    assert.equal(supported(1690).length,0);
    const fixture=supported(1750)[0].locations;
    assert.equal(fixture.fridge.along-fixture.dishwasher.along-450,38);
    // U with a window on the connecting wall, no appliance positions specified.
    const u={...room,settings:{...room.settings,roomHeight:250,gapHeight:60},drawing2d:{...room.drawing2d,
      walls:[2950,2250,2350].map((length,i)=>({id:[2,1,3][i],length,height:2500})),
      obstacles:[{id:'win',kind:'window',wallId:1,along:100,elevation:950,width:1500,height:1100}]}};
    const appliances={walls:[2,1,3],rules:flags.rules,sink:{},dishwasher:{width:450},oven:{model:'tower'},
      hob:{model:'gas-hob'},hood:{},fridge:{width:600,height:2000}};
    const one={...options,standard:'standard',upperWalls:appliances.walls,budget:null};
    const bases=f.kitchenStandards.plan(one,appliances,false,o=>f.drawingLayoutSuggestions.propose(roomId,u,o));
    const {variants}=f.kitchenPlanner.select(roomId,u,bases,one);
    const main=variants[0],places=main.entry.locations;
    assert.deepEqual(['fridge','hob','sink','dishwasher','oven'].map(k=>places[k].wallId),[2,2,3,3,3]);
    assert.ok(main.entry.summary.alerts.some(a=>/Lodówka · odstęp .* 20 mm/.test(a)));
    assert.equal(f.kitchenBudget.workDrawers(main.entry),2);
    assert.equal(f.kitchenBudget.workDrawers(f.layoutOptions.configure(roomId,u,main.base,{...one,drawers:'one'},'standard')),1);
    const set={...appliances,oven:{model:'tower',kind:'tall+microwave'},hood:{model:'z_szufladka'},
      fridge:{model:'zabudowa',niche:1780,width:600,requiresFurnitureHinges:true},hob:{model:'hob'}};
    const stack=f.kitchenStandards.plan(one,set,false,o=>f.drawingLayoutSuggestions.propose(roomId,u,o));
    const built=f.kitchenPlanner.select(roomId,u,stack,{...one,profilePosition:'back'}).variants[0].entry;
    const find=sub=>built.cabinets.find(c=>c.subType===sub);
    const cold=find('lodowkowa');
    assert.equal(cold.details.fridgeOption,'zabudowa');
    assert.equal(cold.details.requiresFurnitureHinges,true);
    const full=f.layoutOptions.fullRoom(u,built);
    f.projectExportContract.validateLocalOwnedRoom(full);
    const pick=override=>f.drawingLayoutSuggestions.propose(roomId,u,{...set,fridge:{model:'zabudowa',width:600,prior:cold,...override}})[0]
      .cabinets.find(c=>c.subType==='lodowkowa').details.requiresFurnitureHinges;
    assert.equal(pick({}),true);
    assert.equal(pick({requiresFurnitureHinges:false}),false);
    assert.equal(pick({prior:null}),false);
    assert.equal(find('okap').details.hoodDrawerHeightCm,4);
    assert.equal(find('piekarnikowa').details.ovenModule.appliances.map(a=>a.kind).join('+'),'tall+microwave');
    assert.ok(built.drawing.surfaces.some(s=>s.sections.some(row=>row.fixtures?.hob)));
    const more=await f.kitchenBudget.expand(roomId,u,{...one,variants},async()=>{});
    const proposals=[main,...more];
    assert.deepEqual(proposals.map(p=>p.entry.summary.priority),['function','capacity','comfort']);
    assert.equal(new Set(proposals.map(p=>f.kitchenPlanner.family(p.entry))).size,3);
    assert.ok(proposals.some(p=>p.entry.alternative?.includes('równoległe')));
    const limited=await f.kitchenBudget.fit({roomId,room:u,...main,total:price(main.entry),
      settings:{...one,budget:100},check(){},async pause(){}});
    assert.ok(f.kitchenBudget.workDrawers(limited.entry)>=1);
    const runs=f.kitchenBudget.upperRuns(limited.entry);
    assert.ok(runs.get(2)>=2&&runs.get(3)>=2);
    assert.ok(!limited.entry.cabinets.some(c=>c.details.kitchen?.tier===2));
    f.projectExportContract.validateLocalOwnedRoom(f.layoutOptions.fullRoom(u,limited.entry));
    assert.equal(JSON.stringify(shaped),shapeBefore);
    console.log('PASS kitchen budgets: 4 standards, 15k, cents, infeasible cap, locks, appliances, fronts, missing prices and cancellation');
  }finally{f.wycenaCore=original;}
}

function checkKitchenFinishes(f,room,rules){
  const S=f.drawingSurfaces,G=f.drawingGeometry;
  for(const drawer of [false,true])for(const profilePosition of ['front','middle','back']){
    const draw=structuredClone(room.drawing2d),entry={drawing:draw,cabinets:[],fronts:[],notes:[],locations:{}};
    const place=c=>draw.placements.find(p=>p.cabinetId===c.id),walls=G.walls(draw);
    function add(id,along,subType,upper=false,details={}){
      entry.cabinets.push({id,subType,type:upper?'wisząca':'stojąca',height:upper?72:82,width:subType==='zmywarkowa'?45:60,depth:upper?36:57,details});
      draw.placements.push({cabinetId:id,along,inset:0,elevation:upper?1631:0,wallId:1,rotation:0});
    }
    add('a',200,'standardowa');add('b',800,'standardowa');add('dw',1400,'zmywarkowa');
    add('u',200,'standardowa',true);
    add('hood',800,'okap',true,{hoodVariant:drawer?'z_szufladka':'podszafkowa',equipmentDepthsMm:{hood:285,'under-hood':280}});
    add('glass',1400,'standardowa',true,{layoutExtra:{item:'hw_simal_f1_optiwhite'}});
    draw.obstacles.push({id:'window',wallId:1,kind:'window',along:230,elevation:950,width:480,height:950});
    const current=f.layoutOptions.fullRoom(room,entry);
    const sections=S.fit('countertop',current,['a','b','dw']);
    sections[0].fixtures={hob:{along:600,inset:50,width:600,depth:500,confirmed:false}};
    draw.surfaces.push({id:'top',kind:'countertop',sections:S.withOffsets('countertop',current,sections)},
      {id:'base',kind:'plinth',sections:[{...S.onWall('plinth',1,room),along:200,inset:500,length:1650}]});
    f.kitchenStandards.equip({entry,room,rules,rule:rules.comfort,standard:'comfort',features:new Set(['led']),done:new Set(),
      alerts:[],walls,profilePosition,place,wall:()=>walls[0],obstacles:G.obstacles(draw,walls)});
    f.projectExportContract.validateDrawing(draw,entry.cabinets);
    const rows=kind=>draw.surfaces.filter(s=>s.kind===kind).flatMap(s=>s.sections);
    const top=rows('countertop')[0];
    assert.equal(top.along+top.fixtures.hob.along,800);
    assert.equal(top.along+top.length,1868);
    assert.ok(rows('closing-side').some(r=>r.along===1850&&r.elevation===0&&r.height===820));
    assert.ok(!rows('plinth').some(r=>r.returnSide&&r.along>=1400&&r.along<1850));
    const panels=draw.surfaces.filter(t=>t.kind==='led'),lit=panels.filter(t=>t.work.lighting.enabled);
    assert.equal(lit.filter(t=>t.work.lighting.supply).length,1);
    const through=profilePosition===(drawer?'back':'front');
    assert.equal(lit.some(t=>t.sections.some(r=>r.cabinetIds.includes('hood'))),through);
    const axes=lit.flatMap(t=>t.sections.map(r=>{
      S.checkProfile(r,t.work,current);
      return r.inset+r.depth-S.profile(r,t.work).start;
    }));
    assert.equal(new Set(axes).size,1,'Jedna linia także pod witryną o innej głębokości');
    const hole=rows('led').flatMap(r=>S.hoodCutouts(current,r));
    const cut=!drawer||through;
    assert.equal(hole.length,Number(cut));
    if(cut)assert.equal(hole[0].width,drawer?600:520);
    const parts=f.drawingCutParts.parts({test:current},['test']);
    assert.equal(parts.filter(p=>/na okap/.test(p.name)).length,Number(cut));
    const behind=rows('wall').filter(r=>r.along<=1000&&r.along+r.length>1000);
    assert.ok(behind.every(r=>r.height<=640));
    assert.equal(behind.reduce((t,r)=>t+r.height,0),1631-(cut?18:0)-top.elevation-top.height);
    assert.ok(rows('wall').some(r=>r.along===230&&r.elevation+r.height===950));
  }
}

async function compareProductionSources(){
  const {fixture}=require('./project-navigation-blockers-smoke'),{FC:f,s}=fixture(),roomId='room_k';
  for(const name of ['shared/calc','cabinet/cabinet-dish-rack','ui/drawing-geometry','ui/drawing-surfaces','ui/dish-rack-panels','ui/drawing-countertop-joints','ui/drawing-materials','ui/drawing-canvas',
    'cabinet/oven-module','project/project-export-contract','ui/drawing-layout-suggestions','ui/drawing-layout-options','ui/kitchen-settings','ui/kitchen-standards','ui/survey-math','ui/kitchen-planner','ui/kitchen-budget','ui/drawing-layout-library','project/drawing-cut-parts','material/material-part-options','cabinet/studio-cabinet-import']){
    const file=path.join(__dirname,'..','js/app',name+'.js');vm.runInContext(fs.readFileSync(file,'utf8'),s,{filename:file});
  }
  checkBoards(f,s);
  const create=s.document.createElement.bind(s.document);
  s.document.createElement=tag=>tag==='canvas'?{getContext:()=>null}:create(tag);
  const room={cabinets:[],fronts:[],sets:[],settings:{legHeight:10,bottomHeight:82,roomHeight:260,counterThickness:3.8,gapHeight:55},
    drawing2d:{version:1,walls:[{id:1,length:3200,height:2600}],placements:[],obstacles:[],surfaces:[]}};
  s.projectData[roomId]=room;
  const [layout]=f.drawingLayoutSuggestions.propose(roomId,room,{walls:[1],sink:{},dishwasher:{width:450},oven:{},hob:{}});
  s.structuredClone=structuredClone;
  const checkFittings=require('./helpers/fitting-cases')(s,f);
  const before=JSON.stringify(layout),config={upperWalls:[1],upper:'standard',standard:'compare',chosen:[],prices:{},drawers:'auto'};
  const customize=override=>f.layoutOptions.configure(roomId,room,layout,{...config,...override},'economy');
  const rules=f.kitchenSettings.factory();
  checkKitchenFinishes(f,room,rules);
  const flags={...config,upper:'auto',rules,excluded:[]};
  await checkBudget(f,roomId,room,layout,flags);
  const widths=[];
  const samples=f.kitchenStandards.plan(flags,{walls:[1]},true,opt=>{widths.push(opt.dishwasher?.width||0);return [layout];});
  assert.deepEqual(widths,[0,450,600,600]);
  const products=[{id:'supplier-38',materialType:'blat',manufacturer:'EGGER',symbol:'F800 ST9',sheetHeightMm:600,sheetWidthMm:4100,thicknessMm:38}];
  assert.equal(f.kitchenStandards.profileTop(products,{top:'m_worktop_f800_st9'}).id,'supplier-38');
  assert.equal(f.kitchenStandards.profileTop(products,{top:'m_kitchen_hpl'}),undefined);
  const division=f.kitchenStandards.division;
  {
    const carry=f.drawingSurfaces.carryAllowances,panel={kind:'led',plane:'horizontal'};
    const part=(cabinetIds,near)=>({wallId:1,cabinetIds,...(near?{cutAllowance:{near}}:{})});
    const change=(near,extra={})=>f.drawingSurfaces.carrySupportAllowances(
      {kind:'led',plane:'vertical',wallId:1,sections:[part([])],...extra},[part([],near)],'horizontal',room);
    assert.ok(change(18)&&change(0));
    assert.equal(change(18,{id:'saved'}),false);
    assert.equal(change(18,{allowanceEdited:true}),false);
    assert.equal(change(25),false);
    for(const n of [0,18,26]){
      const split=[part(['a'],18),part(['b'],18)],joined=part(['a','b'],18);
      assert.ok(carry([part(['a','b'],n)],split,panel));
      assert.ok(split.every(row=>(row.cutAllowance?.near||0)===n));
      assert.ok(carry(split,[joined],panel));
      assert.equal(joined.cutAllowance?.near||0,n);
    }
    assert.equal(carry([part(['a'],18),part(['b'],0)],[part(['a','b'])],panel),false);
    assert.equal(carry([{...part(['a','b']),cutAllowance:{end:30}}],[part(['a']),part(['b'])],panel),false);
  }
  assert.equal(division(1480,2450,600,false).split,2000);
  assert.equal(division(1480,3000,600,false).height,550);
  assert.equal(division(1480,2300,600,false),null);
  for(const key of f.kitchenSettings.types){
    const row=f.layoutOptions.configure(roomId,room,samples[key][0],flags,key);
    assert.ok(row.cabinets.length);
    f.projectExportContract.validateLocalOwnedRoom(f.layoutOptions.fullRoom(room,row));
    assert.ok(row.cabinets.every(c=>!!c.details.kitchen));
    const trays=row.cabinets.filter(c=>c.details.kitchen.cutlery);
    assert.equal(trays.length,key==='economy'?0:1,key+' · wkład PRO');
    const selected=kind=>row.cabinets.find(c=>c.details.layoutExtra?.kind===kind)?.details.layoutExtra.item;
    assert.equal(selected('rack'),({economy:'hw_realization_kitchen_rack2_white_800',standard:'hw_realization_kitchen_rack_black_800'})[key],key);
    if(selected('rack')){
      const rack=row.cabinets.find(c=>f.dishRack.is(c));
      assert.ok(rack);
      assert.equal(f.dishRack.selected(rack).width,Math.round(rack.width*10));
      assert.ok(!f.cabinetCutlist.getCabinetCutList(rack,room).some(p=>p.name==='Wieniec dolny'));
    }
    assert.equal(selected('sorter'),key==='economy'?undefined:'hw_realization_kitchen_sorter',key);
    const {drawing:d}=row,panels=d.surfaces.filter(s=>s.kind==='led');
    const returns=d.surfaces.filter(s=>s.kind==='plinth'&&s.sections[0].returnSide);
    assert.ok(returns.length>0,'Open end without a plinth return · '+key);
    const current=f.layoutOptions.fullRoom(room,row),walls=f.drawingGeometry.walls(d);
    const scene=f.drawing3dScene.build({room:current,walls,surfaces:d.surfaces,items:f.drawingCanvas.itemsForRoom(current,walls),obstacles:[]});
    checkFittings(scene,current);
    assert.ok(scene.mesh.every(Number.isFinite));
    assert.equal(scene.marks.filter(m=>m.led&&m.start>=scene.cabinetRanges.at(-1).end).length,panels.filter(s=>s.work.lighting.enabled).length);
    for(const panel of panels)for(const r of panel.sections){
      assert.ok(r.cabinetIds.length);
      const c=row.cabinets.find(c=>c.id===r.cabinetIds[0]);
      assert.equal(r.depth,Math.round(c.depth*10)-(c.openingSystem==='podchwyt'?18:0));
      assert.ok([15,18].includes(c.details.kitchen.bottomExtension));
      assert.equal(r.cutAllowance.near,18);
    }
    if(key==='standard'){
      const panel=panels.find(s=>f.rackPanels.contains(s,current));
      assert.ok(panel,'Panel over the rack must retain its cabinet references');
      for(const mode of ['gap','rear','frame','sensor']){
        const restored=JSON.parse(JSON.stringify(current));
        const active=restored.drawing2d.surfaces.find(s=>s.id===panel.id);
        Object.assign(active.work,{rackLight:mode,profilePosition:'back',lighting:{enabled:true,supply:true,switch:'toggle'}});
        f.projectExportContract.validateLocalOwnedRoom(restored);
        const plan=f.rackPanels.requireValid(active,restored);
        assert.equal(plan.sections.filter(p=>p.rackPart==='rear').length,1);
        assert.deepEqual(Array.from(plan.lights.filter(p=>p.rackPart),p=>p.rackPart),mode==='gap'?[]:[mode==='rear'?'rear':'frame']);
        const preview=f.drawing3dScene.build({room:restored,walls,surfaces:[active],items:[],obstacles:[]});
        assert.ok(preview.mesh.every(Number.isFinite));
        assert.equal(preview.marks.filter(m=>m.led).length,plan.lights.length);
      }
    }
    assert.equal(JSON.stringify(layout),before);
  }
  {
    // Three measured walls, only 800 mm between two 600 mm runs. Preserve the 900 mm minimum.
    const narrow={...room,drawing2d:{...room.drawing2d,walls:[3000,2000,2500].map((length,i)=>({id:i+1,length,height:2500}))}};
    const options={walls:[1,2,3],rules,sink:{},fridge:{width:600,height:2000},oven:{},hob:{},hood:{}};
    const automatic={...flags,upperWalls:options.walls};
    const choices=f.kitchenStandards.plan(automatic,options,true,
      opts=>f.drawingLayoutSuggestions.propose(roomId,narrow,opts),
      opts=>f.drawingLayoutSuggestions.tryL(roomId,narrow,opts));
    for(const [index,key] of f.kitchenSettings.types.entries()){
      const candidates=choices[key];
      assert.ok(candidates.length,key);
      const row=f.layoutOptions.configure(roomId,narrow,candidates[index%candidates.length],automatic,key);
      assert.ok(row.summary.alerts.some(note=>note.includes('Układ L')));
      assert.equal(new Set(row.added.map(p=>p.wallId)).size,2);
      assert.equal(row.cabinets.filter(c=>c.type==='stojąca'&&c.subType==='rogowa_slepa').length,1);
      assert.equal(row.cabinets.find(c=>c.subType==='zmywarkowa')?.width,[undefined,45,60,60][index]);
      const current=f.layoutOptions.fullRoom(narrow,row);
      f.projectExportContract.validateLocalOwnedRoom(current);
      assert.equal(f.drawingGeometry.warnings(f.drawingCanvas.itemsForRoom(current,f.drawingGeometry.walls(row.drawing)),[]).size,0);
    }
    const selected=f.kitchenPlanner.select(roomId,narrow,choices,{...automatic,requiredHood:true});
    assert.equal(Object.keys(selected.best).length,4,JSON.stringify(selected.failures));
    for(const {entry} of Object.values(selected.best)){
      const current=f.layoutOptions.fullRoom(narrow,entry);
      const kicks=entry.drawing.surfaces.filter(s=>s.kind==='plinth').flatMap(s=>s.sections);
      assert.ok(kicks.length>=2);
      const items=f.drawingCanvas.itemsForRoom(current,f.drawingGeometry.walls(entry.drawing));
      for(const row of kicks){
        if(row.returnSide){
          assert.equal(row.inset,0);
          assert.ok(kicks.some(r=>r.wallId===row.wallId&&r.inset===row.length&&!r.returnSide));
          continue;
        }
        const support=items.find(({p,dimensions})=>p.wallId===row.wallId&&p.elevation===0&&
          p.along<row.along+row.length&&p.along+dimensions.span>row.along);
        assert.ok(support);
        assert.equal(row.inset,support.p.inset+support.dimensions.depth-70,'Plinth behind the front of the feet');
      }
      assert.equal(entry.cabinets.find(c=>c.subType==='lodowkowa').details.fridgeOption,'wolnostojaca');
      assert.ok(entry.cabinets.some(c=>c.subType==='okap'));
      assert.ok(entry.drawing.surfaces.some(s=>s.sections.some(r=>r.fixtures?.hob)));
      assert.ok(entry.cabinets.filter(c=>c.subType==='standardowa'&&c.width<=30).every(c=>c.frontCount===1));
      const saved=f.layoutLibrary.snapshot(current);
      assert.equal(JSON.stringify(f.layoutLibrary.restore(narrow,JSON.parse(JSON.stringify(saved))).cabinets),JSON.stringify(entry.cabinets));
    }
    const common=f.kitchenPlanner.select(roomId,narrow,Object.fromEntries(f.kitchenSettings.types.map(k=>[k,choices.standard])),{...automatic,sameLayout:true});
    assert.equal(Object.keys(common.best).length,4);
    assert.equal(new Set(Object.values(common.best).map(row=>row.base)).size,1);
    const constrained={...narrow,drawing2d:{...narrow.drawing2d,obstacles:[{kind:'drain',wallId:3,along:1200,elevation:450}]}};
    assert.equal(f.drawingLayoutSuggestions.tryL(roomId,constrained,{...options,fridge:{...options.fridge,wallId:1}}).length,0);
    assert.equal(narrow.drawing2d.placements.length,0);
  }
  const S=f.drawingSurfaces;
  const panelRoom={...room,fronts:[{cabId:'upper',height:72}],cabinets:[{id:'upper',width:60,height:72,depth:36,type:'wisząca',openingSystem:'uchwyt klienta'}],
    drawing2d:{...room.drawing2d,placements:[{cabinetId:'upper',wallId:1,rotation:0,along:0,inset:0,elevation:1400}]}};
  const led={id:'light',kind:'led',plane:'horizontal',sections:S.withOffsets('led',panelRoom,S.fit('led',panelRoom,['upper'],'horizontal'),'horizontal')};
  panelRoom.drawing2d.surfaces=[led];
  S.panelFronts(panelRoom);
  assert.equal(panelRoom.fronts[0].height,73.8);
  assert.equal(led.sections[0].depth,360);
  assert.equal(f.drawingCutParts.dimensions(led,led.sections[0]).blank[1],378);
  const c=panelRoom.cabinets[0];
  assert.equal(f.cabinetFronts.previewFrontsForCabinet(panelRoom,{...c,subType:'standardowa',frontCount:1})[0].height,73.8);
  c.openingSystem='podchwyt';
  const recess=S.refit(led,panelRoom);
  assert.equal(recess.sections[0].depth,342);
  assert.equal(f.drawingCutParts.dimensions(led,recess.sections[0]).blank[1],360);
  delete recess.sections[0].cutAllowance;
  assert.equal(S.refit(recess,panelRoom).sections[0].cutAllowance,undefined);
  const strip=S.sideFiller({...S.onWall('side-filler',1,room),length:18,along:600},360,{lip:-5});
  const filler={id:'trim',kind:'side-filler',sections:[strip]};
  assert.equal(S.pieces(filler,strip)[0].inset,255);
  panelRoom.drawing2d.surfaces.push(filler);
  S.panelFronts(panelRoom);
  assert.equal(panelRoom.fronts[0].height,73.5);
  f.projectExportContract.validateDrawing(JSON.parse(JSON.stringify(panelRoom.drawing2d)),[c]);
  const L=S.sideFiller({...strip,length:40},360,{baseLip:-3});
  const [face,base]=S.pieces(filler,L);
  assert.equal(face.inset+face.depth,382);assert.equal(base.inset+base.depth,357);
  assert.equal(f.drawingCutParts.dimensions(filler,L).blank[0],150);
  for(const [profilePosition,start] of [['front',10],['middle',163],['back',316],['custom',7]])
    assert.equal(S.profile({depth:342},{profilePosition,profileOffset:7}).start,start);
  assert.equal(S.profile({depth:25},{}).fits,false);
  const hood={...panelRoom,cabinets:[{...c,subType:'okap',details:{equipmentDepthsMm:{'under-hood':300}}}]};
  S.checkProfile(recess.sections[0],{profilePosition:'front'},hood);
  assert.throws(()=>S.checkProfile(recess.sections[0],{profilePosition:'back'},hood),/okapu/);
  const slider={...hood,cabinets:[{...c,subType:'okap',details:{hoodVariant:'z_szufladka',equipmentDepthsMm:{hood:285}}}]};
  S.checkProfile(recess.sections[0],{profilePosition:'back'},slider);
  for(const profilePosition of ['front','middle'])assert.throws(()=>S.checkProfile(recess.sections[0],{profilePosition},slider),/okapu/);
  const simple=customize({});
  assert.equal(simple.summary.drawerCount,1);
  assert.equal(simple.cabinets.find(c=>c.subType==='szuflady').frontCount,3);
  assert.equal(customize({drawers:'none',upperWalls:[],upper:'none'}).summary.upper,0);
  assert.equal(customize({drawers:'none'}).summary.drawerCount,0);
  assert.ok(customize({upper:'double'}).summary.upper>simple.summary.upper);
  assert.ok(customize({upper:'ceiling'}).cabinets.filter(c=>c.type==='wisząca').every(c=>
    c.height*10+layout.added.find(p=>p.cabinetId===c.id).elevation===2600));
  const equipped=customize({chosen:['sorter'],prices:{sorter:{price:270}}});
  assert.equal(equipped.cabinets.find(c=>c.subType==='zlewowa').details.layoutExtra.price,270);
  assert.equal(customize({chosen:['sorter']}).summary.missing.length,1);
  assert.equal(JSON.stringify(layout),before);
  assert.equal(room.cabinets.length,0);
  const automatic=layout.cabinets.find(cab=>cab.type==='wisząca'&&cab.width===60);
  const manual={...f.cabinetModalDraft.buildFreshDraft(roomId,'wisząca'),id:'manual-parity'};
  f.projectPcvGuard={read:()=>({ok:true,mode:'legacy'})};
  function partKey(id,a,b){return id+' '+Math.min(a,b)+' × '+Math.max(a,b);}
  function calculation(cab){
    const one={...room,cabinets:[cab],fronts:f.cabinetFronts.previewFrontsForCabinet(room,cab).map(front=>({...front,cabId:cab.id}))};
    s.projectData[roomId]=one;
    const bill=f.cabinetCutlist.getCabinetCutList(cab,roomId).filter(row=>row.a>0&&row.b>0).flatMap(row=>{
      const item=f.catalogSelectors.findSheetMaterial(row.material.split(' • ').at(-1));
      return Array.from({length:row.qty??1},()=>partKey(item.id,Math.round(row.a*10),Math.round(row.b*10)));
    }).sort();
    const labor=f.wycenaCoreLabor.collectCabinetLabor([roomId])[0],hardware=f.wycenaCoreLines.collectAccessories([roomId]);
    return {one,bill:Array.from(bill),labor,hardware};
  }
  for(const [series,suffix,total] of [['black','',95.63],['white','2',61.87]]){
    const rack=structuredClone(automatic);
    f.dishRack.configure(rack,series);
    const priced=calculation(rack).hardware.filter(row=>row.resolvedHardwareItemId==='hw_realization_kitchen_rack'+suffix);
    assert.equal(priced.length,1);assert.equal(priced[0].total,total);
    const legacy={...rack,subType:'standardowa'};
    assert.ok(f.cabinetCutlist.getCabinetCutList(legacy,room).some(p=>p.name==='Wieniec dolny'));
    assert.equal(f.dishRack.plan(rack,'standard',{price:222},[],room),true);
    f.dishRack.refresh(rack,room);
    const custom=calculation(rack).hardware.filter(row=>row.name.includes('Ociekarka'));
    assert.equal(custom.length,1);assert.equal(custom[0].total,222);
  }
  const sortCab=equipped.cabinets.find(c=>c.subType==='zlewowa');
  const extra=calculation(sortCab).hardware.filter(row=>row.name.includes('Segregator odpadów'));
  assert.equal(extra.length,1);assert.equal(extra[0].total,270);
  const oldSorter={...sortCab,details:{...sortCab.details,layoutExtra:{kind:'sorter',item:'hw_realization_kitchen_sorter_gtv'}}};
  assert.ok(calculation(oldSorter).hardware.some(row=>row.resolvedHardwareItemId==='hw_realization_kitchen_sorter'&&row.total===139.79));
  const first=calculation(manual),second=calculation(automatic);
  assert.deepEqual(first.bill,second.bill,'Equivalent manual and proposed cabinet has the same material and part dimensions');
  assert.equal(first.labor.total,second.labor.total);
  const hardwareCost=rows=>rows.reduce((sum,row)=>sum+row.total,0);
  assert.equal(hardwareCost(first.hardware),hardwareCost(second.hardware));
  let serial=0;
  const {model,assembled}=f.studioCabinetImport.convert(automatic,second.one,{roomId,projectId:'P',uid:()=>String(++serial),
    work:()=>f.wycenaCoreLabor.studioSourceWork(roomId,automatic.id),accessories:()=>second.hardware});
  assert.equal(assembled,true);
  assert.deepEqual(Array.from(model.parts,part=>partKey(part.materialId,part.a,part.b)).sort(),second.bill);
  const catalog=f.catalogStore.getQuoteRates(),rates=f.laborCatalog.buildHourlyRates(catalog);
  const operations=f.studioFurniture.labor({...model,category:'Szafki'},catalog,rates);
  const studio=operations.reduce((sum,row)=>sum+row.calc.total,0);
  assert.ok(Math.abs(studio-second.labor.total)<0.001,'The imported model keeps the shared labor prices and quantities');
  assert.ok(Math.abs(operations.reduce((sum,row)=>sum+row.calc.pricedHours,0)-second.labor.details.reduce((sum,row)=>sum+row.hours,0))<1e-8);
  const supplies=f.studioFurniture.hardwareRows(model).map(({row,item})=>({total:row.qty*item.price}));
  assert.ok(Math.abs(hardwareCost(supplies)-hardwareCost(second.hardware))<0.001);
  const oven=layout.cabinets.find(cab=>cab.type==='stojąca'&&cab.subType==='piekarnikowa');
  if(oven){
    const ordinary={...oven,details:{...oven.details,ovenOption:'klapka_dol'}};
    const thin={...ordinary,details:{...ordinary.details,hplOvenFillerMm:35}};
    const height=c=>f.cabinetFronts.previewFrontsForCabinet(room,c)[0].height;
    assert.ok(Math.abs(height(ordinary)-height(thin)-3.5)<0.001);
    const thinRoom={...room,cabinets:[thin],fronts:f.cabinetFronts.previewFrontsForCabinet(room,thin)};
    s.projectData[roomId]=thinRoom;
    const part=f.cabinetCutlist.getCabinetCutList(thin,roomId).find(row=>row.partRoleIds?.includes('body.hpl-oven-filler'));
    assert.ok(part);assert.equal(part.a,thin.width);assert.equal(part.b,3.5);
  }
  console.log('PASS production parity: manual + suggested + Studio cabinet share their physical BOM and labor calculation');
}

async function main(){
  const context={window:{FC:{}},structuredClone};
  for(const name of ['ui/drawing-geometry.js','ui/survey-math.js','ui/survey-fields.js','ui/survey-grid.js','ui/survey-obstacles.js','ui/survey-view.js','project/drawing-cut-parts.js','project/project-export-contract.js','ui/drawing-surfaces.js','ui/drawing-survey.js','ui/drawing-layout-mode.js','ui/drawing-layout-library.js','ui/drawing-layout-suggestions.js','ui/drawing-layout-options.js',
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
  const {surveyMath:M,surveyGrid:grid,surveyFields:F,surveyObstacles:O,drawingCutParts:cut}=context.window.FC;
  const rows=[{id:1,length:2250,height:2500}],input=new Map([['bearing','90'],['guide','square']]);
  const left=F.wallData({id:2,length:2950,height:2500},input,{wallForm:'left'},rows);
  const u=F.wallData({id:3,length:2350,height:2500},input,{wallForm:'right'},left);
  const walls=G.walls({walls:u});
  assert.equal(walls[0].y,2950);assert.equal(walls[2].x,2250);
  assert.equal(M.corner(walls,0),90);assert.equal(M.corner(walls,2),90);
  assert.equal(M.angle(300,400,500),90);assert.throws(()=>M.angle(1,2,4));
  assert.equal(M.locate(300,400,500,1).y,240);
  assert.equal(grid.adjust('floor',1010,10),1000);assert.equal(grid.adjust('ceiling',1490,10),1500);
  assert.deepEqual([...M.stations(1250,500)],[0,500,1000,1250]);
  assert.equal(M.grade(-2),'Zgodne');assert.equal(M.grade(5),'Do sprawdzenia');assert.equal(M.grade(-6),'Istotna rozbieżność');
  const bent=G.walls({walls:u.map(w=>w.id===3?{...w,bearing:88}:w)});
  assert.equal(M.corner(bent,2),92);assert.equal(G.guide(bent[2]).dx,0);
  assert.equal(M.cornerFit(bent,3,60).method,'Docinanie po skosie');
  const pitched={...u[1],slope:{low:1500,high:2500,run:1000}};
  assert.equal(M.level(pitched,0,500),2000);
  const data=new Map([['wallId','1'],['axisX','end'],['along','100'],['elevation','900'],['width','1500'],['height','1200'],['recessL','190'],['recessR','210'],['swing','left'],['intoWindow','on']]);
  const [windowRow]=O.parse(data,'window','okno',walls);
  assert.equal(windowRow.along,650);assert.equal(M.windowDepth(windowRow).required,830);
  const surface={kind:'countertop'},piece={wallId:1,depth:600,height:38,inset:0,along:0,length:2250,windowReturns:[]};
  const source={obstacles:[windowRow]};
  assert.equal(cut.dimensions(surface,piece,source).blank[1],600);
  piece.windowReturns=[{obstacleId:windowRow.id,along:650,width:1500,left:190,right:210}];
  assert.equal(cut.dimensions(surface,piece,source).blank[1],830);
  const measured={version:1,walls:u,placements:[],obstacles:[windowRow],survey:{readings:[read('width',1000,0),read('width',1040,1)],revisions:[2]}};
  const corrected=M.correction(measured);
  corrected.walls=structuredClone(corrected.walls);corrected.walls[1].length=2300;
  corrected.survey.lines=[{id:'d',view:0,x:0,y:0,x2:2250,y2:0,check:2251}];
  const saved=JSON.parse(JSON.stringify(corrected));
  assert.equal(saved.survey.initial.walls[1].length,2250);assert.equal(saved.walls[1].length,2300);
  assert.doesNotThrow(()=>projectExportContract.validateDrawing(saved,[]));
  assert.throws(()=>M.correction(saved));
  assert.throws(()=>projectExportContract.validateDrawing({...saved,walls:[{...rows[0],length:124.5}]},[]));
  const water={id:'water',kind:'hot',wallId:1,detail:{group:'water'},along:350,elevation:600,width:0,height:0};
  const move=new Map([['moveKit','on']]);
  const kitchen=O.update([water,{...water,id:'drain',kind:'drain',along:520}],water,{...water,along:360},move,walls);
  assert.equal(kitchen[1].along,530);
  assert.throws(()=>O.update(kitchen,kitchen[0],{...water,along:2240},move,walls));
  assert.equal(M.windowCheck({detail:{frameL:855,frameR:875}},860),'Sprawdź kolizję blatu z oknem.');
  assert.throws(()=>M.jog(measured,1,100,100,100,1));
  assert.equal(M.jog({version:1,placements:[],walls:rows},1,100,100,100,1).walls.length,5);
  const section={length:40,wallId:1,along:0,height:2300};
  assert.equal(cut.dimensions({kind:'side-filler'},{...section,length:18,stripDepth:100}).blank[0],100);
  assert.equal(cut.dimensions({kind:'side-filler'},section).blank[0],150);
  assert.equal(cut.dimensions({kind:'side-filler'},section,measured).blank[0],160);
  assert.equal(cut.dimensions({kind:'top-filler'},{...section,height:100}).blank[1],210);
  assert.equal(cut.dimensions({kind:'filler',work:{kitchenFit:'corner'}},{...section,length:60}).blank[0],212);
  assert.equal(cut.dimensions({kind:'countertop'},{...section,length:2200,depth:600},measured).blank[1],830);
  const drawing={version:1,walls:[{id:1,length:3200,height:2600}],placements:[],survey:{readings,revisions:[2,9]}};
  assert.doesNotThrow(()=>projectExportContract.validateDrawing(drawing,[]));
  assert.throws(()=>projectExportContract.validateDrawing({...drawing,survey:{readings,revisions:[3,2]}},[]),error=>error.code==='EXPORT_INVALID_FIELD');
  assert.throws(()=>projectExportContract.validateDrawing({...drawing,survey:{readings:[{...readings[0],wallId:5}],revisions:[]}},[]),error=>error.code==='EXPORT_INVALID_FIELD');
  const unit=(id,subType,width)=>({id,type:'stojąca',subType,width,height:82,depth:53});
  const cabinets=[unit('sink','zlewowa',60)];
  const fixed={cabinetId:'sink',wallId:1,along:1000,inset:0,elevation:0,rotation:0};
  const room={cabinets,fronts:[],settings:{legHeight:0},drawing2d:{...drawing,placements:[fixed]}};
  let serial=0;
  Object.assign(context.window.FC,{utils:{uid:()=>`layout-${++serial}`},
    cabinetModalDraft:{buildFreshDraft:(key,type)=>({...unit('', 'standardowa',60),type,height:type==='wisząca'?68:82,
      depth:type==='wisząca'?36:51,details:{}})},
    cabinetFronts:{previewFrontsForCabinet:()=>[],applySubTypeRules(key,cab,type){cab.subType=type;}}});
  context.window.FC.drawingCanvas={itemsForRoom(room,walls){return room.drawing2d.placements.map(p=>{
    const cabinet=room.cabinets.find(cab=>cab.id===p.cabinetId),wall=walls.find(wall=>wall.id===p.wallId),dimensions=G.size(cabinet,p.rotation,room);
    return {p,cabinet,wall,dimensions,box:G.planBox(wall,p,dimensions),shape:G.planShape(wall,p,dimensions),label:cabinet.id};
  });}};
  const options={walls:[1],sink:{},dishwasher:{width:450},oven:{},hob:{}};
  const before=JSON.stringify(room),candidates=drawingLayoutSuggestions.propose('kuchnia',room,options);
  assert.ok(candidates.length>=2);
  for(const variant of candidates){
    assert.equal(variant.drawing.placements[0],fixed);
    const items=context.window.FC.drawingCanvas.itemsForRoom({...room,cabinets:[...room.cabinets,...variant.cabinets],drawing2d:variant.drawing},G.walls(drawing));
    assert.equal(G.warnings(items,[]).size,0);
    assert.ok(variant.cabinets.some(row=>row.type==='wisząca'));
    assert.ok(variant.cabinets.some(row=>row.subType==='zmywarkowa'&&row.width===45));
    assert.equal(variant.locations.sink.cabinetId,'sink');
    assert.equal(variant.locations.hob,variant.locations.oven);
    assert.ok(variant.drawing.surfaces.some(s=>s.kind==='countertop'&&s.sections.some(row=>row.fixtures?.hob?.confirmed===false)));
  }
  const library=context.window.FC.layoutLibrary;
  const measuredRoom={...room,drawing2d:drawing,layoutVariants:[{id:'separate'}]};
  const snapshot=library.snapshot(measuredRoom);
  assert.ok(!snapshot.layoutVariants&&!snapshot.drawing2d.survey);
  const updated=structuredClone(measuredRoom);
  updated.drawing2d.survey.revisions.push(10);
  assert.deepEqual(library.restore(updated,snapshot).drawing2d.survey.revisions,[2,9,10]);
  updated.drawing2d.walls[0].length++;
  assert.equal(library.matches(updated,snapshot),false);
  assert.throws(()=>library.restore(updated,snapshot));
  assert.equal(library.matches({...room,drawing2d:{...drawing,obstacles:[{kind:'drain'}]}},snapshot),false);
  const modes=context.window.FC.layoutMode;
  const old={...room,sets:[{id:'set'}],production:{partOverrides:{sink:{}}},layout:{segments:[]},
    drawing2d:{...room.drawing2d,handleLayouts:{sink:{}},finish:{silicone:5},surfaces:[{id:'old'}]}};
  const untouched=JSON.stringify(old),fresh=modes.measured(old);
  assert.deepEqual(fresh.drawing2d.survey,drawing.survey);
  assert.equal(fresh.drawing2d.placements.length+fresh.cabinets.length+fresh.sets.length+fresh.drawing2d.surfaces.length,0);
  for(const key of ['handleLayouts','finish'])assert.ok(!(key in fresh.drawing2d));
  for(const key of ['layout','production'])assert.ok(!(key in fresh));
  const impossible={walls:[1],fridge:{wallId:1,width:3400,height:2000}};
  impossible.diagnostic=modes.diagnostics(impossible,G.walls(drawing),room);
  assert.equal(drawingLayoutSuggestions.propose('kuchnia',room,impossible).length,0);
  assert.match(impossible.diagnostic.message(),/Lodówka.*3400 mm.*Ściana A.*mm.*Zaprojektuj od nowa/);
  assert.equal(JSON.stringify(old),untouched);
  assert.equal(JSON.stringify(room),before);
  assert.throws(()=>drawingLayoutSuggestions.propose('kuchnia',room,{walls:[]}),/zmierzonych ścian/);
  const across={...room,cabinets:[],drawing2d:{...drawing,walls:[{id:1,length:2350,height:2600},{id:2,length:2450,height:2600},
    {id:3,length:2350,height:2600}],placements:[],obstacles:[{id:'door',kind:'door',wallId:3,along:1400,width:900,height:2100,elevation:0}]}};
  const multiple=drawingLayoutSuggestions.propose('kuchnia',across,{walls:[1,2,3],fridge:{width:600,height:2000},sink:{wallId:2},dishwasher:{width:450}});
  assert.ok(multiple.length);
  for(const variant of multiple){
    assert.equal(new Set(variant.added.map(p=>p.wallId)).size,3);
    const walls=G.walls(across.drawing2d);
    const items=context.window.FC.drawingCanvas.itemsForRoom({...across,cabinets:variant.cabinets,drawing2d:variant.drawing},walls);
    assert.equal(G.warnings(items,G.obstacles(across.drawing2d,walls)).size,0);
    assert.equal(variant.locations.sink.wallId,2);
    const corners=items.filter(row=>row.cabinet.type==='stojąca'&&row.cabinet.subType==='rogowa_slepa');
    assert.equal(corners.length,2);
    for(const row of corners){
      const ends=row.shape.fronts[0].map(pt=>G.fromPlan(row.wall,pt).along);
      if(row.p.along===0)assert.equal(Math.min(...ends),600);
      else assert.equal(Math.max(...ends),row.wall.length-600);
    }
    assert.ok(variant.cabinets.filter(c=>c.subType==='standardowa').every(c=>c.width>=30&&c.width<=90));
  }
  const point={id:'waste',kind:'drain',wallId:1,along:1350,elevation:500,width:0,height:0};
  const socket={...point,id:'power',kind:'socket',along:100,elevation:350};
  const plan=(points,opts)=>drawingLayoutSuggestions.propose('kuchnia',
    {...room,cabinets:[],drawing2d:{...drawing,obstacles:points}},{walls:[1],...opts});
  const connected=plan([point,socket],{sink:{},dishwasher:{width:450},fridge:{}});
  assert.ok(connected.length);
  for(const entry of connected){
    const {sink,dishwasher}=entry.locations;
    assert.ok(point.along>=sink.along+20&&point.along<=sink.along+580);
    assert.ok(dishwasher.along+450===sink.along||sink.along+600===dishwasher.along);
    assert.deepEqual(entry.drawing.obstacles,[point,socket]);
  }
  assert.equal(plan([point],{sink:{wallId:1,along:100}}).length,0);
  assert.equal(plan([{...point,elevation:950}],{sink:{}}).length,0);
  assert.equal(plan([point,{...point,id:'other',along:2400}],{sink:{}}).length,0);
  assert.equal(plan([socket],{fridge:{}})[0].locations.fridge.along,20);
  assert.equal(plan([{...socket,along:3150}],{fridge:{}})[0].locations.fridge.along,2580);
  assert.throws(()=>projectExportContract.validateDrawing({...drawing,obstacles:[{...point,width:400}]},[]));
  const vehicle={w:1700,d:2900,h:1800,doorW:1600,doorH:1700,doorX:50,wheels:[{x:0,y:800,w:320,d:650,h:350},{x:1380,y:900,w:320,d:700,h:350}]};
  const pack=deliverySimulator.pack(vehicle,[{name:'Boki w folii',w:570,d:2300,h:170,qty:2},{name:'Za szeroka paczka',w:1100,d:2400,h:170,qty:1},{name:'Wysoki słupek',w:350,d:400,h:1740,qty:1}]);
  assert.equal(pack.trips.length,2);assert.equal(pack.trips.flat().length,2);
  assert.ok(pack.trips.flat().every(item=>item.x>=320&&item.x+item.w<=1380));
  assert.deepEqual(Array.from(pack.unloaded,x=>x.label),['Za szeroka paczka','Wysoki słupek']);
  assert.equal(deliverySimulator.pack({...vehicle,wheels:[]},[{name:'Szersza paczka',w:1100,d:2400,h:170,qty:1}]).unloaded.length,0);
  const stack=deliverySimulator.pack(vehicle,[{name:'Boki w folii',w:570,d:2300,h:170,qty:3,stack:true}]);
  assert.equal(stack.trips.length,1);assert.deepEqual(Array.from(stack.trips[0],item=>item.z),[0,170,340]);
  assert.equal(deliverySimulator.pack({...vehicle,doorH:320},[{name:'Boki',w:570,d:2300,h:170,qty:3,stack:true}]).trips.length,3);
  assert.equal(drawingSurvey.fittingAdvice(readings,60)[0].stock,70);
  const front={origin:{x:0,y:0},far:{x:500,y:0},outside:{x:0,y:1},bottom:100,top:700,start:0,end:12};
  const mesh=[0,100,0,1,1,1,500,700,0,1,1,1],p=drawing3dMotion.vertices(mesh,front,90)[1];
  assert.ok(Math.abs(p.x)<.001);assert.equal(p.y,500);
  const hit=drawing3dMotion.limits(mesh,front,[{label:'Sąsiad',low:0,high:1000,box:{left:100,right:320,top:150,bottom:400}}],90);
  assert.ok(hit.value>0&&hit.value<90);assert.equal(hit.label,'Sąsiad');
  const slide={...front,travel:480,far:undefined},wide=[0,100,0,1,1,1,500,700,18,1,1,1];
  assert.deepEqual(JSON.parse(JSON.stringify(drawing3dMotion.vertices(wide,slide,150))),[{x:0,y:150},{x:500,y:168}]);
  assert.equal(drawing3dMotion.limits(wide,slide,[{label:'Bok',low:0,high:1000,box:{left:100,right:320,top:150,bottom:400}}],480).value,134);
  const flap={...front,axis:'top'};
  const flapHit=drawing3dMotion.limits(mesh,flap,[{label:'Krawędź przy klapie',low:645,high:715,box:{left:100,right:320,top:380,bottom:580}}],90);
  assert.ok(flapHit.value>60&&flapHit.value<90);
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
  await compareProductionSources();
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={main};
