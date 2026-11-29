#!/usr/bin/env node
'use strict';
// Synthetic PDF examples through the current technical requirements and quotation engine.
const assert=require('node:assert/strict');
const {fixture}=require('./wycena-labor-norms-smoke');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`);
function setup(){const r=fixture();r.load('js/app/cabinet/cabinet-drawer-requirements.js');r.load('js/app/pricing/labor-appliance-rules.js');return r;}
function minutes(r,predicate){return r.details().filter(predicate).reduce((sum,row)=>sum+row.hours*60,0);}
const named=(r,id)=>r.rates().find(row=>row.id===id).name;
const operation=(r,id)=>row=>row.name===named(r,id)&&row.sourceKind==='automatic';
function drawers(r,system,runner='ball',qty=3){
  r.cab.subType='szuflady';r.cab.details={drawerSystem:system,drawerRunnerType:runner,drawerLayout:'3_1_2_2'};
  r.cab.frontCount=qty;
}
function main(){
  const split=require('./ci-test-parts').select(13);
  const cases=[];
  cases.push(()=>{
  {
    const r=setup();r.setPanels(Array.from({length:4},()=>({w:30,h:200})));
    near(minutes(r,operation(r,'pdf_door_adjust')),9);
    near(minutes(r,operation(r,'labor_door_rehang')),12);
    r.setPanels([{w:30,h:200}]);near(minutes(r,operation(r,'pdf_door_adjust')),3);
    r.setPanels([]);r.cab.frontCount=0;near(minutes(r,operation(r,'pdf_door_adjust')),0);
    near(minutes(r,operation(r,'pdf_site_join')),5);
    r.cab.details.neighbors=0;near(minutes(r,operation(r,'pdf_site_join')),5);
    console.log('PASS corpus-level door adjustment, independent rehang, zero doors and standalone joining');
  }
  });
  cases.push(()=>{
  {
    const r=setup();r.cab.type='wisząca';
    const site=row=>row.quantitySource.startsWith('labor.site.');
    near(minutes(r,site),24);
    r.cab.backMaterial='18 mm pod kolor korpusu';r.cab.details.hangerCount=3;
    near(minutes(r,site),33); // Explicit three-hanger override adds its real 5+3 leveling.
    delete r.cab.details.hangerCount;near(minutes(r,site),25);
    assert.equal(r.fact('labor.site.rail_anchors').value,0);
    assert.equal(r.fact('labor.site.wall_points').value,2);
    r.cab.backMaterial='nieznane plecy';assert.equal(r.fact('labor.site.wall_points').value,0);
    console.log('PASS hanging HDF 24 minutes and 18mm 25 minutes; no double mounting variant');
  }
  });
  for(const [system,runner,expected]of [['systemowe','',106],['skrzynkowe','ball',200],['skrzynkowe','roller',200],['skrzynkowe','undermount',172]]){
    cases.push(()=>{
    const r=setup();drawers(r,system,runner);
    const saved=JSON.stringify(r.cab),catalog=JSON.stringify(r.rates());
    near(minutes(r,row=>row.quantitySource.startsWith('labor.drawer.')),expected);
    near(minutes(r,operation(r,'pdf_drawer_site_adjust')),15);
    assert.ok(!r.details().some(row=>row.name===named(r,'labor_mount_drawer')&&row.sourceKind==='automatic'));
    assert.equal(JSON.stringify(r.cab),saved);assert.equal(JSON.stringify(r.rates()),catalog);
    r.cab.laborItems=[{rateId:'labor_mount_drawer',qty:3,note:'Preserve historical choice'}];
    near(minutes(r,row=>row.quantitySource.startsWith('labor.drawer.')),expected);
    near(minutes(r,operation(r,'pdf_drawer_site_adjust')),15);
    assert.ok(!r.details().some(row=>row.sourceKind==='manual'));assert.equal(r.cab.laborItems[0].note,'Preserve historical choice');
    console.log('PASS three '+system+'/'+runner+' drawers: '+expected+' workshop minutes; no duplicate/manual loss');
    });
  }
  cases.push(()=>{
  {
    const r=setup();drawers(r,'systemowe');r.cab.details.innerDrawerType='systemowe';r.cab.details.innerDrawerCount=2;
    assert.equal(r.fact('labor.drawer.inner').value,2);
    assert.equal(r.fact('labor.drawer.front_catches').value,6);
    assert.equal(r.fact('labor.drawer.batch').value,1);
    near(minutes(r,operation(r,'pdf_drawer_inner_assemble')),30);
    near(minutes(r,operation(r,'pdf_drawer_inner_cut_prepare')),5);
    near(minutes(r,operation(r,'pdf_drawer_inner_cut')),2);
    // Explicit requirements must supply their own technical identity; names are never a norm.
    r.cab.drawerRequirements=[{qty:1,label:'Unknown private drawer',technical:{}}];
    const rows=r.details().filter(row=>row.quantitySource.startsWith('labor.drawer.'));
    assert.ok(rows.length>0&&rows.every(row=>row.total===0&&row.sourceKind==='automatic-blocked'));
    assert.ok(rows.every(row=>row.warnings.some(w=>w.includes('STOP:'))));
    console.log('PASS mixed inner/external preparation once per corpus; unidentified requirements stop without guessing');
  }
  });
  cases.push(()=>{
  {
    const r=setup();r.cab.frontCount=1;r.setPanels([{w:60,h:70}]);
    const agd=row=>row.quantitySource.startsWith('labor.agd.');
    const agdMinutes=()=>r.FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']).filter(row=>row.sourceKind==='automatic').reduce((sum,row)=>sum+row.hours*60,0);
    for(const [sub,expected]of [['zmywarkowa',75],['piekarnikowa',30],['mikrofalowka',35]]){
      r.cab.subType=sub;near(agdMinutes(),expected);
      r.cab.details.applianceMountingMode='none';near(agdMinutes(),0);
      delete r.cab.details.applianceMountingMode;
    }
    r.cab.subType='zmywarkowa';r.setPanels([{w:30,h:70},{w:30,h:70}]);near(agdMinutes(),120);
    assert.ok(!r.details().some(agd),'AGD must not appear again in cabinet labor');
    assert.ok(!r.FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']).some(row=>row.laborCode==='dishwasher_mount'),'No legacy AGD duplicate');
    r.cab.laborItems=[{rateId:'dishwasher_mount',qty:1,note:'legacy AGD'}];near(agdMinutes(),120);
    assert.ok(!r.details().some(row=>row.sourceKind==='manual'));assert.equal(r.cab.laborItems[0].note,'legacy AGD');
    console.log('PASS dishwasher 75/120, oven 30, microwave 35 minutes; disabled mounting and manual assignments cannot replace automats');
  }
  });
  cases.push(()=>{
  {
    const r=setup(),calc=(id,q)=>r.calc('pdf_'+id,q).pricedHours*60;
    near(calc('handle_agreement',1)+calc('handle_drill',20)+calc('handle_screw',40),170);
    for(const def of r.rates().filter(row=>r.FC.laborCatalogDefinitions.PDF_OPERATION_IDS.includes(row.id))){
      near(r.FC.laborCatalog.calculateDefinition(def,{quantity:0}).total,0);
      for(const field of ['timeBlockHours','startHours','stepHours'])if(def[field])assert.ok([1,5,15,30,60].some(min=>Math.abs(def[field]*60-min)<1e-8),def.id+': approved blocks');
    }
    const rate=r.rates().find(row=>row.id==='labor_rate_assembly');rate.price=237.12345;rate.userEdited=true;
    const before=JSON.stringify(r.rates());
    const join=r.details().find(operation(r,'pdf_site_join'));near(join.total,237.12345*5/60);
    assert.equal(JSON.stringify(r.rates()),before);
    console.log('PASS 20 two-screw handles 170 minutes, zero, unchanged time picker blocks and private hourly rate');
  }
  });
  cases.push(()=>{
  {
    const r=setup();
    near(minutes(r,row=>row.quantitySource.startsWith('labor.site.')),34);
    r.cab.width=90;near(minutes(r,row=>row.quantitySource.startsWith('labor.site.')),36);
    r.cab.subType='zmywarkowa';near(minutes(r,operation(r,'pdf_standing_level_initial')),0);near(minutes(r,operation(r,'pdf_standing_level_final')),0);
    r.cab.type='wisząca';r.cab.subType='standardowa';r.cab.details.hangerCount=0;
    near(minutes(r,operation(r,'pdf_hanging_level_start')),0);near(minutes(r,operation(r,'pdf_hanging_adjust')),0);
    r.cab.backMaterial='18 mm';near(minutes(r,operation(r,'pdf_hanging_level_start')),0);
    console.log('PASS standing 4/6 legs: 34/36 minutes; zero legs/hangers never receive leveling');
  }
  });
  cases.push(()=>{
  {
    const r=setup();r.cab.subType='okap';
    near(minutes(r,operation(r,'labor_body_h090'))+minutes(r,row=>row.quantitySource==='labor.workshop.hood'),150);
    r.cab.details.applianceMountingMode='none';near(minutes(r,row=>row.quantitySource==='labor.workshop.hood'),90);
    r.cab.subType='standardowa';near(minutes(r,row=>row.quantitySource==='labor.workshop.hood'),0);
    const calc=(id,q)=>r.calc('pdf_'+id,q).pricedHours*60;
    near(calc('cargo_runner',2)+calc('cargo_catch',2)+calc('cargo_fit',1),17);
    near(calc('cargo_tall_prepare',1)+calc('cargo_tall_mount',1),90);
    r.cab.subType='cargo';r.cab.width=20;r.cab.height=82;r.cab.depth=51;r.cab.details={cargoModel:'peka_snello_white',shelves:0};
    const cargo=row=>row.quantitySource.startsWith('labor.cargo.');
    near(minutes(r,cargo),17);near(minutes(r,operation(r,'pdf_cargo_auto_runner')),10);
    r.cab.laborItems=[{rateId:'pdf_cargo_runner',qty:2,note:'Preserve old assignment'}];
    near(minutes(r,cargo),17);assert.ok(!r.details().some(row=>row.name===named(r,'pdf_cargo_runner')));
    r.cab.width=50;r.cab.height=210;r.cab.details.cargoModel='nomet_prestige_maxi';
    near(minutes(r,cargo),90);near(minutes(r,operation(r,'pdf_cargo_auto_runner')),0);
    r.cab.details.backPosition='internal';r.cab.backMaterial='18 mm pod kolor korpusu';
    assert.equal(r.fact('labor.cargo.tall_set').available,false);
    assert.ok(r.details().some(row=>cargo(row)&&row.sourceKind==='automatic-blocked'&&row.total===0));
    r.cab.backMaterial='HDF';r.cab.subType='standardowa';r.cab.details={};r.cab.laborItems=[];
    for(const id of ['cargo_corner','cargo_kidney','cargo_carousel'])near(calc(id,1),60);
    near(calc('lift_hkxs_mount',2),30);near(calc('lift_hk_prepare',1)+calc('lift_hk_mount',1),20);
    near(calc('lift_gap_adjust',2),3);near(calc('lift_force_adjust',1),5);
    assert.equal(r.rates().find(row=>row.id==='pdf_lift_hk_mount').rateType,'workshop');
    assert.equal(r.rates().find(row=>row.id==='pdf_lift_force_adjust').rateType,'assembly');
    console.log('PASS hood total 150 workshop minutes; cargo17/60/90, HK-XS per piece and separate customer adjustment');
  }
  });
  cases.push(()=>{
  {
    const r=setup();r.cab.type='wisząca';r.cab.subType='uchylne';r.cab.frontCount=1;r.setPanels([{w:60,h:70}]);
    r.cab.details={flapVendor:'blum',flapKind:'HK-XS'};
    r.FC.frontHardware.getBlumAventosInfo=()=>({kind:r.cab.details.flapKind,liftQty:2,hkxsHinges:3,status:'ok'});
    near(minutes(r,operation(r,'pdf_lift_hkxs_mount')),30);
    near(minutes(r,operation(r,'labor_door_trial')),3);near(minutes(r,operation(r,'labor_door_pack')),5);
    near(minutes(r,operation(r,'labor_door_rehang')),4);near(minutes(r,operation(r,'pdf_door_adjust')),4);
    near(minutes(r,operation(r,'pdf_lift_force_adjust')),5);
    r.cab.details.flapKind='HK_top';
    near(minutes(r,operation(r,'pdf_lift_hk_prepare'))+minutes(r,operation(r,'pdf_lift_hk_mount')),20);
    near(minutes(r,operation(r,'pdf_lift_pack')),5);near(minutes(r,operation(r,'pdf_lift_rehang')),3);
    near(minutes(r,operation(r,'pdf_lift_gap_adjust')),3);near(minutes(r,operation(r,'pdf_lift_force_adjust')),5);
    near(minutes(r,operation(r,'pdf_door_adjust')),0);
    r.cab.laborItems=[{rateId:'labor_mount_lift',qty:1,note:'Private manual lift'}];
    near(minutes(r,operation(r,'pdf_lift_hk_mount')),15);near(minutes(r,operation(r,'pdf_lift_gap_adjust')),3);
    r.cab.laborItems=[];r.setPanels([{w:30,h:70},{w:30,h:70}]);
    assert.equal(r.fact('labor.lift.force').available,false);
    assert.ok(r.details().some(row=>row.quantitySource==='labor.lift.force'&&row.sourceKind==='automatic-blocked'&&row.total===0));
    // Owner25.11: complete newer lift families use the same priced, editable
    // operations as MATERIAL facts, with physical arms/fronts rather than packs.
    r.cab.laborItems=[];r.cab.height=82;r.cab.depth=40;r.cab.details.flapKind='HF_top';
    r.FC.frontHardwareAventosCalc={estimateFlapWeightKg:()=>8};
    r.FC.frontHardware.getBlumAventosInfo=()=>({kind:r.cab.details.flapKind,liftQty:2,status:'ok',
      model:({HF_top:'22F2500',HS_top:'22S2500',HL_top:'22L2500',HKI:'24K2500'})[r.cab.details.flapKind],armModel:'22L3800'});
    const all=()=>r.details(),mins=(rows,id)=>{const name=r.rates().find(row=>row.id===id)?.name;
      return rows.filter(row=>name&&row.name===name&&row.sourceKind==='automatic').reduce((sum,row)=>sum+row.hours*60,0);};
    let out=all();near(mins(out,'pdf_lift_other_mount'),15);near(mins(out,'pdf_lift_arms'),7);
    near(mins(out,'pdf_lift_other_pack'),10);near(mins(out,'pdf_lift_force_adjust'),5);
    near(mins(out,'pdf_lift_hk_mount'),0);near(mins(out,'labor_door_pack'),0);
    r.cab.details.flapKind='HS_top';r.setPanels([{w:60,h:82}]);out=all();
    near(mins(out,'pdf_lift_arms'),7);near(mins(out,'pdf_lift_other_prepare'),5);near(mins(out,'pdf_lift_other_pack'),5);
    r.cab.details.flapKind='HL_top';r.cab.height=45;out=all();
    near(mins(out,'pdf_lift_stabilizer_cut'),6);near(mins(out,'pdf_lift_stabilizer_mount'),5);
    r.cab.width=150;out=all();near(mins(out,'pdf_lift_stabilizer_cut'),7);near(mins(out,'pdf_lift_stabilizer_mount'),5);
    r.cab.width=60;r.cab.details.flapKind='HKI';r.cab.details.flapIntegration='partial';out=all();
    near(mins(out,'pdf_lift_hki_prepare'),30);near(mins(out,'pdf_lift_hki_mill_partial'),15);near(mins(out,'pdf_lift_hki_mill_full'),0);
    near(mins(out,'pdf_lift_other_prepare'),0);near(mins(out,'pdf_lift_other_mount'),15);
    r.cab.details.flapIntegration='full';out=all();near(mins(out,'pdf_lift_hki_mill_full'),30);near(mins(out,'pdf_lift_hki_mill_partial'),0);
    const norm=r.rates().find(row=>row.id==='pdf_lift_arms');
    norm.stepHours=5/60;norm.startHours=0;norm.userEdited=true;r.cab.details.flapKind='HS_top';out=all();
    near(mins(out,'pdf_lift_arms'),10);assert.equal(norm.stepHours,5/60);
    r.cab.details.flapKind='HF_top';r.setPanels([{w:60,h:45}]);
    assert.equal(r.fact('labor.lift.other_set').available,false,'Two actual HF front panels are required');
    assert.ok(all().some(row=>row.quantitySource==='labor.lift.other_set'&&row.sourceKind==='automatic-blocked'));
    r.cab.height=35;r.cab.width=40;r.cab.details={flapVendor:'hafele',flapKind:'DUO',flapAngle:'90'};
    r.cab.laborItems=[{rateId:'labor_mount_lift',qty:1,note:'Preserved historic assignment'}];out=all();
    near(mins(out,'pdf_lift_other_mount'),15);near(mins(out,'pdf_lift_other_pack'),5);near(mins(out,'pdf_lift_other_gap_adjust'),3);
    near(mins(out,'pdf_lift_force_adjust'),5);near(mins(out,'pdf_lift_arms'),0);near(mins(out,'labor_door_pack'),0);
    assert.ok(!out.some(row=>row.name===named(r,'labor_mount_lift')),'Legacy manual lift does not replace or duplicate new automation');
    assert.equal(r.cab.laborItems[0].note,'Preserved historic assignment');
    console.log('PASS HK-XS complete hinged-front cycle, actual lift count, HK top stages, manual assignments cannot replace automats and ambiguous front refusal');
  }
  });
  cases.push(()=>{
  {
    const r=setup(),pdf=new Set(r.FC.laborCatalogDefinitions.PDF_OPERATION_IDS);
    const original=JSON.parse(JSON.stringify(r.rates().filter(row=>!pdf.has(row.id))));
    r.s.Date=class extends Date{constructor(...args){super(...(args.length?args:['2026-11-05T00:00:00.000Z']));}};
    const before=JSON.stringify(original),updated=r.FC.laborCatalog.ensureDefaultDefinitions(original);
    assert.equal(JSON.stringify(original),before);
    assert.equal(updated.length,198);
    for(const row of original){
      const expected=JSON.parse(JSON.stringify(row));
      if(['labor_hole_fi60','labor_pipe_cutout','labor_pipe_boxing','labor_vertical_partition_long'].includes(row.id))expected.priceUserEditedAt='2026-11-05T00:00:00.000Z';
      assert.equal(JSON.stringify(updated.find(next=>next.id===row.id)),JSON.stringify(expected),'Only the existing four legacy edited-at markers may change; all prices, norms and other fields stay exact');
    }
    assert.equal(JSON.stringify(r.FC.laborCatalog.ensureDefaultDefinitions(updated)),JSON.stringify(updated));
    // Positive factory fees are shipped prices. Startup never stamps them as user edits.
    const fees=r.FC.laborCatalog.DEFAULT_LABOR_DEFINITIONS.filter(row=>['realization_supplier_cut','realization_supplier_hdf'].includes(row.id));
    assert.deepEqual(Array.from(fees,row=>row.price),[50,30]);
    for(const fee of fees){
      const merged=r.FC.laborCatalog.ensureDefaultDefinitions([fee]).find(row=>row.id===fee.id);
      assert.equal(merged.price,fee.price);assert.equal(merged.starterPrice,true);assert.equal(merged.priceUserEditedAt,'');
      const edited=r.FC.laborCatalog.ensureDefaultDefinitions([{...fee,price:fee.price+5}]).find(row=>row.id===fee.id);
      assert.equal(edited.price,fee.price+5);assert.equal(edited.starterPrice,false);assert.ok(edited.priceUserEditedAt);
    }
    console.log('PASS existing catalog save normalizer appends PDF definitions idempotently and preserves original prices/norms/IDs and the four existing legacy timestamp rules');
  }
  });
  assert.equal(cases.length,13,'PDF case inventory changed');
  let executed=0;
  cases.forEach((fn,index)=>{if(!split.includes(index))return;fn();executed++;});
  split.verify(executed,cases.length);
  console.log(`WYCENA PDF: ${executed}/${split.expected(cases.length)} groups PASS`);

}
if(require.main===module)main();
module.exports={main};
