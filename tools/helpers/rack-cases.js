'use strict';
const assert=require('node:assert/strict');
const clone=v=>JSON.parse(JSON.stringify(v));
module.exports=function(r){
  const {FC:f,cab,project}=r,room=project.kuchnia;
  for(const name of ['project/project-cut-allowance','ui/drawing-geometry','ui/drawing-materials','ui/drawing-surfaces',
    'ui/drawing-countertop-joints','project/drawing-cut-parts','investor/realization-settings','pricing/realization-quote',
    'catalog/hardware-catalog','catalog/hardware-catalog-seed-data','catalog/hardware-catalog-seeds','cabinet/cabinet-dish-rack',
    'ui/dish-rack-panels'])r.load('js/app/'+name+'.js');
  const board={id:'decor',name:'Dekor',materialType:'laminat',sheetWidthMm:2800,sheetHeightMm:2070,thicknessMm:18};
  const base={...board,id:'m_drawer_bottom_16_grey',name:'Płyta szuflad systemowych 16 mm szara',thicknessMm:16};
  f.catalogSelectors.findSheetMaterial=arg=>[board,base].find(b=>[b.name,b.id].includes(arg?.materialId||arg));
  Object.assign(cab,{type:'wisząca',depth:36,height:72,openingSystem:'podchwyt'});
  f.dishRack.configure(cab,'white');
  cab.details.drawerBottomColor='grey';
  const verify=()=>f.dishRack.check(cab,f.dishRack.selected(cab),room);
  assert.equal(verify(),'');assert.equal(r.fact('nut.workshop_count').value,2);
  assert.equal(f.dishRack.selected(cab).symbol,'WE06.0826.01.010-2');
  cab.width=70;assert.ok(verify());assert.equal(f.dishRack.apply(cab,'black'),undefined);
  assert.equal(f.dishRack.apply(cab,'chrome').symbol,'WE06.5951.01.001');
  cab.width=60;cab.depth=29;f.dishRack.apply(cab,'v3chrome');assert.match(verify(),/280/);
  cab.depth=36;cab.height=34;assert.match(verify(),/stelaż/);
  cab.height=72;f.dishRack.apply(cab,'white');
  const p={wallId:1,cabinetId:cab.id,along:600,inset:0,elevation:1400,rotation:0};
  const d=room.drawing2d={walls:[{id:1,length:2400,height:2600}],placements:[p],surfaces:[]};
  const panel={id:'p',kind:'led',plane:'horizontal',materialId:board.id,work:{profilePosition:'front',
    lighting:{enabled:true,supply:true,switch:'toggle'}},sections:[{wallId:1,along:0,inset:0,elevation:1382,
      length:1800,depth:342,height:18,cabinetIds:['left',cab.id,'right'],cutAllowance:{near:18}}]};
  const stock=r.rates(),accessoryCatalog=f.hardwareCatalogSeedData.ACCESSORY_SEEDS;
  const collect=()=>f.realizationQuote.collect({project,selectedRooms:['kuchnia'],stock,accessoryCatalog,packaging:[]});
  const qty=(job,id)=>job.work.find(r=>r.id==='realization_'+id)?.qty||0;
  const parts=()=>f.drawingCutParts.parts(project,['kuchnia']);
  let job=collect();
  for(const [key,min] of [['rack_prep',5],['rack_install',30]]){
    const row=job.work.find(r=>r.id==='realization_'+key);
    assert.equal(row.hours*60,min);assert.equal(row.rateType,'workshop');
  }
  assert.equal(qty(job,'rack_base'),0);assert.equal(parts().length,0);
  d.surfaces=[panel];const before=JSON.stringify(room);
  const rows=parts();
  assert.deepEqual(clone(rows.map(q=>[q.w,q.h,q.thicknessMm])),[[618,360,18],[564,100,18],[564,100,16],[618,360,18]]);
  assert.equal(rows[2].materialId,base.id);
  assert.equal(f.drawingCutParts.edgeMeters(rows),4.676);
  f.drawingCutParts.validate(rows,clone(project),['kuchnia'],{includeCorpus:true});
  job=collect();assert.equal(JSON.stringify(room),before);
  assert.equal(qty(job,'rack_base'),1);assert.equal(qty(job,'base_route'),1);assert.equal(qty(job,'base_join'),1);
  assert.equal(job.work.find(r=>r.id==='labor_nuts_workshop').qty,1);
  assert.equal(qty(job,'led_route'),1.236);assert.equal(qty(job,'led_panel'),2);assert.equal(qty(job,'led_switch'),1);
  panel.work.rackLight='rear';assert.throws(collect,/tylnego/);
  panel.work.profilePosition='back';job=collect();
  assert.equal(qty(job,'led_route'),1.8);assert.equal(qty(job,'led_profile'),3);
  assert.match(parts()[1].name,/frez LED 16 mm od 26 mm/);
  assert.equal(f.drawingSurfaces.profile({rackPart:'rear',depth:35},panel.work).fits,false);
  panel.work.rackLight='frame';job=collect();
  assert.equal(qty(job,'led_route'),1.236);assert.equal(qty(job,'led_profile'),3);assert.equal(qty(job,'led_switch'),1);
  assert.ok(!parts()[1].name.includes('frez LED'));
  panel.work.rackLight='sensor';job=collect();
  assert.equal(qty(job,'led_switch'),2);assert.equal(qty(job,'led_supply'),1);
  assert.equal(job.bought.find(q=>q.key==='hw_realization_kitchen_dimmer').qty,1);
  const section=panel.sections[0];delete section.cutAllowance;section.length=1200;
  job=collect();assert.equal(qty(job,'led_route'),.618);
  assert.deepEqual(clone(parts().map(q=>[q.w,q.h])),[[618,342],[564,100],[564,100],[342,100]]);
  const side={id:'side',kind:'side-filler',materialId:board.id,work:{kitchenFit:'straight'},
    sections:[{...section,along:1200,elevation:1400,height:720,length:40,depth:18,baseDepth:55,cabinetIds:[]}]};
  d.surfaces.push(side);
  const cover=parts()[3];assert.match(cover.name,/58 mm/);assert.equal(cover.h,100);
  assert.equal(f.drawingCutParts.edgeMeters([cover]),.542);
  job=collect();assert.equal(qty(job,'base_route'),2);assert.equal(qty(job,'base_router_prep'),1);
  panel.work.lighting.enabled=false;job=collect();assert.equal(qty(job,'led_panel'),0);assert.equal(qty(job,'led_switch'),0);
  d.surfaces=[panel];section.along=600;section.length=600;section.cabinetIds=[cab.id];
  assert.equal(parts().filter(q=>q.name.includes('boczna')).length,2);
  section.along=0;section.length=1200;section.cabinetIds=['left',cab.id];
  assert.throws(()=>f.drawingCutParts.validate(rows,project,['kuchnia'],{includeCorpus:true}),/zmieniły/);
};
