'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {fixture}=require('./wycena-labor-norms-smoke');
const clone=v=>JSON.parse(JSON.stringify(v)),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const tests=[],test=(name,fn)=>tests.push([name,fn]);
function setup(){
 const r=fixture();r.load('js/app/material/length-planner.js');r.load('js/app/pricing/labor-work-plan.js');
 const catalog=r.rates().filter(d=>r.FC.laborCatalog.isHourlyRateDefinition(d)||d.id==='labor_daily_break');
 const definition=(id,options={})=>{const d={id,name:id,category:'Synthetic',price:0,rateType:'workshop',billingScope:'quote',dailyStages:'both',pricingMode:'timeStartStep',quantityMode:'startStep',startHours:5/60,startQty:0,stepEveryQty:1,stepHours:1/60,active:true,quantitySource:'shelf.count',...options};catalog.push(d);return d;};
 const item=(d,room,qty)=>{const calc=r.FC.laborCatalog.calculateDefinition(d,{quantity:qty,hourlyRates:{workshop:150,assembly:250}});return {roomId:room,key:d.id+room,details:[{laborDefinitionId:d.id,name:d.name,quantity:qty,hours:calc.pricedHours,total:calc.total,rateType:d.rateType,sourceKind:'automatic',matchedConditions:[]}]};};
 const collections=()=>({labor:[],carrying:[],project:[],agdServices:[],quoteRates:[]});
 const run=(c,rooms=['A','B'],extra={})=>r.FC.laborWorkPlan.build({selectedRooms:rooms,collections:c,catalog,transport:{durationMin:30,transport:{durationMin:30},isStale:false},...extra});
 return {...r,catalog,definition,item,collections,run};
}
test('quote sums quantities before one preparation; room scope prepares separately; selected rooms dedupe',()=>{
 const r=setup(),d=r.definition('q'),c=r.collections();c.labor=[r.item(d,'A',2),r.item(d,'B',3)];
 let p=r.run(c,['B','A','A']);assert.equal(c.labor.length,0);assert.equal(p.scoped.length,2);const q=p.scoped.find(x=>x.id==='q');near(q.hours*60,10);assert.equal(q.quantity,5);
 d.billingScope='room';const c2=r.collections();c2.labor=[r.item(d,'A',2),r.item(d,'B',3)];p=r.run(c2);assert.equal(p.scoped.length,3);near(p.scoped.filter(x=>x.id==='q').reduce((s,x)=>s+x.hours*60,0),15);
});
test('actual cabinet condition evaluation occurs BEFORE aggregation, retains source facts and scope',()=>{
 const r=setup();r.project.other=clone(r.project.kuchnia);r.project.other.cabinets[0].id='other';r.project.other.cabinets[0].width=90;
 Object.assign(r.rates().find(d=>d.id==='labor_shelves_place'),{billingScope:'quote',conditions:[{source:'cabinet.width_mm',operator:'range',min:0,max:800}]});
 const rows=r.FC.wycenaCoreLabor.collectCabinetLabor(['kuchnia','other']);
 const leaves=rows.flatMap(row=>row.details).filter(d=>d.laborDefinitionId==='labor_shelves_place');assert.equal(leaves.length,1);
 const c=r.collections();c.labor=rows;const p=r.FC.laborWorkPlan.build({selectedRooms:['kuchnia','other'],collections:c,catalog:r.rates(),transport:{durationMin:30,transport:{durationMin:30}}});
 const row=p.scoped.find(d=>d.id==='labor_shelves_place');assert.equal(row.quantity,2);near(row.hours*60,7);assert.deepEqual(clone(row.contributingRooms),['kuchnia']);
});
test('fixed no-source rule once per quote or per selected room including an empty room',()=>{
 const r=setup();r.definition('fixed',{quantitySource:'',pricingMode:'fixed',price:100});let c=r.collections(),p=r.run(c);assert.equal(p.scoped.find(x=>x.id==='fixed').total,100);
 r.catalog.find(d=>d.id==='fixed').billingScope='room';p=r.run(r.collections());assert.equal(p.scoped.filter(x=>x.id==='fixed').length,2);
});
test('standard rows keep prices, quantities, fields and per-cabinet preparations',()=>{
 const r=setup(),d=r.definition('standard',{billingScope:'standard'}),c=r.collections();c.labor=[r.item(d,'A',2),r.item(d,'B',3)];const before=clone(c.labor);r.run(c);assert.deepEqual(c.labor.map(x=>x.details),before.map(x=>x.details));near(c.labor.reduce((s,x)=>s+x.hours,0)*60,15);
});
test('generic break is paid with CURRENT workshop rate on BOTH sequential stages; aggregate rooms before ceiling',()=>{
 const r=setup(),c=r.collections();r.catalog.find(d=>d.id==='labor_rate_workshop').price=180;
 c.labor=[{roomId:'A',hours:3,total:750,rateType:'assembly'},{roomId:'B',hours:3,total:750,rateType:'assembly'},{roomId:'A',hours:8,total:1440,rateType:'workshop'}];
 const p=r.run(c);assert.equal(p.schedule.assembly.days,1);assert.equal(p.schedule.workshop.days,2);assert.equal(p.schedule.trips,1);
 const breaks=c.quoteRates.filter(x=>x.id==='labor_daily_break');assert.equal(breaks.length,2);near(breaks.reduce((s,x)=>s+x.total,0),180);assert.equal(breaks.find(r=>r.workStage==='workshop').occurrences,1);assert.equal(p.schedule.workshop.dayGroups[1].workMinutes,30);assert.equal(p.schedule.assembly.availableMinutes,390);assert.equal(p.schedule.workshop.availableMinutes,450);
});
test('adding a NEW daily rule changes capacity and costs without changing algorithm; daily hours never re-enter numerator',()=>{
 const r=setup();r.definition('daily',{billingScope:'day',dailyStages:'assembly',quantitySource:'',pricingMode:'time',timeBlockHours:1,rateType:'workshop'});
 const c=r.collections();c.labor=[{hours:6,total:1500,rateType:'assembly'}];const p=r.run(c);assert.equal(p.schedule.assembly.days,2);near(p.schedule.assembly.minutes,360);assert.equal(p.schedule.assembly.availableMinutes,330);near(c.quoteRates.filter(x=>x.id==='daily').reduce((s,x)=>s+x.total,0),300);
});
test('zero non-daily time produces NO days, trips, breaks, daily events; helper alone cannot create a workday',()=>{
 const r=setup(),c=r.collections();const p=r.run(c,['A'],{helperHours:2});assert.equal(p.schedule.workshop.days,0);assert.equal(p.schedule.assembly.days,0);assert.equal(p.schedule.trips,0);assert.equal(c.quoteRates.length,1);assert.equal(c.quoteRates[0].sourceRole,'additional-helper');near(c.quoteRates[0].total,160);
});
test('third helper adds manual cost only, does not change crew durations or use two-person multiplier',()=>{
 const r=setup(),a=r.collections(),b=r.collections();a.labor=b.labor=[{hours:5,total:1250,rateType:'assembly'}];const x=r.run(a),y=r.run(b,['A','B'],{helperHours:3.125});assert.deepEqual(clone(x.schedule.assembly),clone(y.schedule.assembly));near(b.quoteRates.find(x=>x.sourceRole==='additional-helper').total,250);
});
test('nonpositive capacity blocks; exact boundaries; high precision does not add an extra day',()=>{
 const r=setup();assert.equal(r.FC.laborWorkPlan.solve(450,30,0).days,1);assert.equal(r.FC.laborWorkPlan.solve(450.01,30,0).days,2);
 assert.throws(()=>r.FC.laborWorkPlan.solve(1,480,0),{code:'SCHEDULE_NONPOSITIVE_CAPACITY'});
 assert.throws(()=>r.FC.laborWorkPlan.solve(1,30,450),{code:'SCHEDULE_NONPOSITIVE_CAPACITY'});
});
test('day-dependent source refuses before evaluation can feed its own denominator',()=>{
 const r=setup(),d=r.definition('cycle',{billingScope:'day',quantitySource:'schedule.days'}),c=r.collections();c.labor=[r.item(d,'A',1)];assert.throws(()=>r.run(c),{code:'SCHEDULE_CIRCULAR_SOURCE'});
});
test('an explicit daily commute-time rule cannot duplicate the physical round trip in the denominator',()=>{
 const r=setup(),d=r.definition('duplicate-travel',{billingScope:'day',quantitySource:'transport.duration_hours'}),c=r.collections();c.quoteRates=[{laborDefinitionId:d.id,quantity:1,hours:1,total:150,rateType:'workshop'}];assert.throws(()=>r.run(c),{code:'SCHEDULE_TRAVEL_SCOPE_CONFLICT'});
});
test('per-trip cost keeps start/included-km pricing; round trip time multiplied exactly once for ALL days',()=>{
 const r=setup(),c=r.collections();c.labor=[{hours:13,total:3250,rateType:'assembly'}];c.quoteRates=[{sourceType:'transport',sourceRole:'transport-distance',qty:20,total:140,hours:0,startPrice:100,includedQty:10},{sourceType:'transport',sourceRole:'transport-travel-time',qty:0.5,total:125,hours:0.5,baseHours:0.5}];
 const p=r.run(c);assert.equal(p.schedule.trips,2);assert.equal(c.quoteRates[0].total,280);assert.equal(c.quoteRates[1].total,500);assert.equal(c.quoteRates[1].hours,2);assert.equal(p.schedule.assembly.days,2);
});
test('unknown/stale route marks incomplete assembly, never silently assumes zero commute',()=>{
 const r=setup(),c=r.collections();c.labor=[{hours:1,total:250,rateType:'assembly'}];const p=r.run(c,['A'],{transport:{durationMin:30,isStale:true,transport:{durationMin:30}}});assert.equal(p.schedule.status,'BLOCKED');assert.equal(p.schedule.assembly,null);assert.equal(p.schedule.trips,0);assert.ok(c.quoteRates.some(x=>x.sourceKind==='automatic-blocked'));
});
test('manual/automatic suppression stays suppressed; no creation from blocked automatic candidates',()=>{
 const r=setup(),d=r.definition('suppressed'),c=r.collections();c.labor=[r.item(d,'A',2)];c.labor[0].details[0].sourceKind='automatic-suppressed';const p=r.run(c);assert.equal(p.scoped.some(x=>x.id===d.id),false);
});
test('a manual room, quote or day rule only runs when selected and retains its explicit quantity',()=>{
 for(const billingScope of ['room','quote','day']){
  const r=setup(),d=r.definition('manual-'+billingScope,{billingScope,quantitySource:'',automationMode:'manual'});
  const empty=r.collections();assert.equal(r.run(empty).scoped.some(row=>row.id===d.id),false);
  const selected=r.collections();selected.labor=[r.item(d,'A',3)];
  selected.labor[0].details[0].sourceKind='manual';
  const plan=r.run(selected);
  assert.equal(plan.scoped.some(row=>row.id===d.id),false);
  assert.equal(selected.labor[0].details[0].quantity,3);
 }
});
test('actual carrying uses the two-person assembly rate, NEVER helper rate/person-hours',()=>{
 const r=setup();r.load('js/app/pricing/carrying-logistics.js');r.FC.investorPersistence={getCurrentInvestorId:()=> 'synthetic',getInvestorById:()=>({carrying:{floorNumber:3,elevatorStatus:'no'}})};const c=r.FC.wycenaCoreLabor.collectCarryingLines(['kuchnia']);const rows=c.flatMap(r=>r.details);assert.ok(rows.length);for(const row of rows){assert.equal(row.rateType,'assembly');near(row.hourlyRate,250);near(row.total,row.hours*250);}
});
test('approved loading/unloading counts five combined minutes per corpus across rooms and pays the CURRENT two-person rate once',()=>{
 const r=setup(),loading=r.rates().find(row=>row.id==='labor_delivery_loading');r.catalog.push(clone(loading));
 r.FC.catalogSelectors={getQuoteRates:()=>r.catalog};
 const cabinet=clone(r.project.kuchnia.cabinets[0]);
 r.project.kuchnia.cabinets=Array.from({length:4},(_,i)=>({...clone(cabinet),id:'load-'+i}));
 r.project.other={...clone(r.project.kuchnia),cabinets:Array.from({length:2},(_,i)=>({...clone(cabinet),id:'other-'+i}))};
 const c=r.collections();c.labor=r.FC.wycenaCoreLabor.collectCabinetLabor(['kuchnia','other']);
 const p=r.run(c,['other','kuchnia','kuchnia']);const rows=p.scoped.filter(row=>row.id===loading.id);
 assert.equal(rows.length,2);assert.equal(rows.reduce((sum,row)=>sum+row.quantity,0),6);
 near(rows.reduce((sum,row)=>sum+row.hours,0),0.5);near(rows.reduce((sum,row)=>sum+row.total,0),125);
 near(p.schedule.assembly.minutes,30);assert.equal(p.schedule.trips,1);
 for(const row of rows){assert.equal(row.quantitySource,'cabinet.count');assert.equal(row.hourlyRate,250);assert.equal(row.rateType,'assembly');}
 const rate=r.catalog.find(row=>row.id==='labor_rate_assembly');rate.price=312.125;
 const more=r.collections();more.labor=r.FC.wycenaCoreLabor.collectCabinetLabor(['kuchnia','other']);
 const changed=r.run(more,['kuchnia','other']);near(changed.scoped.filter(row=>row.id===loading.id).reduce((sum,row)=>sum+row.total,0),156.0625);
 // Three workdays do not repeat loading. The original row retains all private edits.
 const privateDefinition=r.catalog.find(row=>row.id===loading.id);privateDefinition.timeBlockHours=1/60;privateDefinition.note='SYNTHETIC_PRIVATE_NOTE';
 const baseline=clone(privateDefinition),multi=r.collections();multi.labor=r.FC.wycenaCoreLabor.collectCabinetLabor(['kuchnia','other']);multi.labor.push({hours:13,rateType:'assembly',total:13*rate.price});
 const trip=r.run(multi,['kuchnia','other']);assert.equal(trip.schedule.trips,3);near(trip.scoped.filter(row=>row.id===loading.id).reduce((sum,row)=>sum+row.hours*60,0),6);assert.deepEqual(privateDefinition,baseline);
});
test('service selection removes only its own work; workshop-only creates no site days, travel, carrying or loading',()=>{
 const r=setup(),make=()=>{const c=r.collections();c.labor=[{hours:1,total:150,rateType:'workshop'},{hours:1,total:250,rateType:'assembly'},{laborDefinitionId:'labor_delivery_loading',hours:5/60,total:125/6,rateType:'assembly'}];c.carrying=[{hours:0.25,total:62.5,rateType:'assembly',sourceRole:'carrying-labor'}];c.quoteRates=[{sourceType:'transport',sourceRole:'transport-travel-time',hours:0.5,total:125}];c.agdServices=[{sourceRole:'appliance-service-fallback',hours:0,total:100}];return c;};
 const off=make(),plan=r.run(off,['A'],{services:{delivery:false,carrying:false,assembly:false}});
 assert.equal(plan.schedule.workshop.days,1);assert.equal(plan.schedule.assembly.days,0);assert.equal(plan.schedule.trips,0);assert.equal(off.labor.length,1);assert.equal(off.carrying.length,0);assert.equal(off.quoteRates.some(row=>row.sourceType==='transport'),false);assert.equal(off.quoteRates.filter(row=>row.id==='labor_daily_break').length,0,'one workshop hour never generates a break');
 for(const key of ['delivery','carrying','assembly']){const c=make(),services={delivery:true,carrying:true,assembly:true,[key]:false};r.run(c,['A'],{services});const rows=Object.values(c).flat().filter(row=>row.id!=='labor_daily_break');assert.equal(rows.some(row=>r.FC.laborWorkPlan.serviceFor(row)===key),false);assert.ok(rows.some(row=>row.rateType==='workshop'));}
 const legacy=make(),explicit=make();const a=r.run(legacy,['A']),b=r.run(explicit,['A'],{services:{delivery:true,carrying:true,assembly:true}});assert.deepEqual(clone(a.schedule),clone(b.schedule));assert.deepEqual(legacy,explicit);
});
test('service flags and scoped loading agree with actual room-activities rows without modifying the project',()=>{
 const r=fixture();r.load('js/app/pricing/labor-work-plan.js');r.load('js/tabs/czynnosci.js');
 const before=clone(r.project);r.FC.quoteOfferStore={getCurrentDraft:()=>({services:{delivery:false,carrying:false,assembly:false}})};
 const rows=r.FC.tabsCzynnosci.buildCabinetRows('kuchnia');assert.equal(rows.length,1);assert.ok(rows[0].details.length);
 assert.ok(rows[0].details.every(row=>row.rateType!=='assembly'));assert.equal(rows[0].details.some(row=>row.laborDefinitionId==='labor_delivery_loading'),false);
 const times=r.FC.laborWorkPlan.hoursByStage(rows);assert.ok(times.workshop>0);assert.equal(times.assembly,0);assert.deepEqual(clone(r.project),before);
});
test('shared delivery/carrying/assembly trip is never multiplied by rooms or number of enabled services',()=>{
 const r=setup(),c=r.collections();c.labor=[{hours:6,rateType:'assembly',total:1500},{hours:0.5,rateType:'assembly',total:125,laborDefinitionId:'labor_delivery_loading'}];c.carrying=[{hours:0.5,total:125,rateType:'assembly',sourceRole:'carrying-labor'}];c.quoteRates=[{sourceType:'transport',sourceRole:'transport-travel-time',hours:0.5,total:125}];
 const p=r.run(c,['A','B']);assert.equal(p.schedule.assembly.days,2);assert.equal(p.schedule.trips,2);near(c.quoteRates.find(row=>row.sourceRole==='transport-travel-time').total,500);near(p.schedule.assembly.minutes,420);near(p.schedule.assembly.totalMinutes,570);
 assert.deepEqual(clone(p.schedule.services),{delivery:true,carrying:true,assembly:true});
 const noBody=r.collections();noBody.labor=[{laborDefinitionId:'labor_delivery_loading',quantitySource:'cabinet.count',hours:5/60,rateType:'assembly',total:125/6}];const frontOnly=r.run(noBody,['A'],{materialScope:{includeCorpus:false,includeFronts:true}});assert.equal(frontOnly.schedule.assembly.days,0);assert.equal(noBody.labor.length,0);
 const amounts=r.FC.laborWorkPlan.hoursByStage([{details:[{hours:1,rateType:'workshop'},{hours:2,rateType:'assembly'},{hours:3,rateType:'helper'},{hours:0.5,rateType:'workshop',workStage:'assembly'}]}]);assert.deepEqual(clone(amounts),{workshop:1,assembly:2.5});
});
test('confirmed furniture trips share installation travel and still apply to delivery alone',()=>{
 const r=setup();
 for(const [hours,deliveryTrips,days,trips,extra] of [[15,2,3,3,0],[1,2,1,2,60],[0,3,0,3,180]]){
  const c=r.collections();c.labor=[{hours,rateType:'assembly'}];c.quoteRates=[{sourceType:'transport',sourceRole:'transport-travel-time',hours:0.5,total:125},
   {sourceType:'transport',sourceRole:'transport-distance',qty:40,total:60,purchaseGrossTotal:55,purchaseEconomicTotal:51}];
  const {schedule}=r.run(c,['A'],{deliveryTrips});
  assert.equal(schedule.assembly.days,days);assert.equal(schedule.trips,trips);near(schedule.extraTravelMinutes,extra);
  near(c.quoteRates.find(row=>row.sourceRole==='transport-travel-time').total,trips*250);
  const vehicle=c.quoteRates.find(row=>row.sourceRole==='transport-distance');
  near(vehicle.total,trips*60);near(vehicle.purchaseGrossTotal,trips*55);near(vehicle.purchaseEconomicTotal,trips*51);
 }
 assert.equal(r.run(r.collections(),['A'],{deliveryTrips:3,transport:null}).schedule.status,'BLOCKED');
 assert.equal(r.run(r.collections(),['A'],{deliveryTrips:3,services:{delivery:false,assembly:false,carrying:false}}).schedule.trips,0);
});
test('scope and day metadata survive closed 14-domain validation and cannot accept an unknown scope',()=>{
 const {model,context}=require('./helpers/code-global-catalogs').buildCodeCatalogs();assert.equal(model.labor.length,256);context.FC.globalDataContract.validateBundle(model);const bad=clone(model);bad.labor[0].billingScope='guess';assert.throws(()=>context.FC.globalDataContract.validateBundle(bad),e=>e.code==='GLOBAL_VALUE_INVALID');
});
test('snapshot normalizers preserve frozen schedule, provenance and third-person cost; old offers gain NO schedule',()=>{
 const r=setup(),c=r.collections();c.labor=[{hours:6,total:1500,rateType:'assembly'}];const plan=r.run(c,['A'],{helperHours:2.5});
 r.load('js/app/quote/quote-snapshot.js');r.load('js/app/quote/quote-snapshot-scope.js');r.load('js/app/quote/quote-snapshot-selection.js');r.load('js/app/quote/quote-snapshot-store.js');
 const original={id:'frozen',selectedRooms:['A'],investor:{id:'inv'},project:{id:'project'},schedule:clone(plan.schedule),quoteRateLines:c.quoteRates};
 const built=r.FC.quoteSnapshot.buildSnapshot(original),stored=r.FC.quoteSnapshotStore.normalizeSnapshot({...built,id:'frozen'});
 assert.deepEqual(clone(stored.schedule),clone(plan.schedule));assert.equal(stored.lines.quoteRates.find(x=>x.laborDefinitionId==='labor_daily_break').billingScope,'day');
 assert.equal(stored.lines.quoteRates.find(x=>x.sourceRole==='additional-helper').helperHours,2.5);
 r.catalog.find(d=>d.id==='labor_rate_workshop').price=999;
 assert.deepEqual(clone(r.FC.quoteSnapshotStore.normalizeSnapshot(stored).schedule),clone(plan.schedule));
 const historical=clone(built);delete historical.schedule;assert.equal(Object.hasOwn(r.FC.quoteSnapshotStore.normalizeSnapshot(historical),'schedule'),false);
 const previous=clone(built);previous.schedule.version=1;delete previous.schedule.services;assert.deepEqual(clone(r.FC.quoteSnapshotStore.normalizeSnapshot(previous).schedule),previous.schedule);
});
test('business project export, integrity pack and application projection preserve schedule without network or original writes',async()=>{
 const r=require('./project-selective-export-smoke').fixture();
 for(const file of ['cloud/cloud-pilot-contract','project/business-project-contract'])new Function('window',fs.readFileSync('js/app/'+file+'.js','utf8'))(r.s);
 const built=await r.build(),payload=clone(built.document.payload),g=setup(),c=g.collections();c.labor=[{hours:6,total:1500,rateType:'assembly'}];const schedule=g.run(c,['kuchnia'],{helperHours:2}).schedule;
 payload.offers=[{id:'frozen',investor:{id:payload.investor.id},project:{id:payload.project.id},schedule:clone(schedule),lines:{quoteRates:clone(c.quoteRates)}}];
 const rows=new Map([['fc_projects_v1',JSON.stringify([payload.project])],['fc_investors_v1',JSON.stringify([payload.investor])],['fc_quote_snapshots_v1',JSON.stringify(payload.offers)]]),source={getItem:k=>rows.get(k)??null},before=[...rows];
 const result=await r.FC.businessProjectContract.build(source,payload.project.id),pack=await r.FC.cloudPilotContract.pack(result,{ownerUid:'synthetic-owner',projectId:payload.project.id,investorId:payload.investor.id},null,'a'.repeat(32));assert.ok(pack.chunks.length);assert.deepEqual(clone(result.document.payload.offers[0].schedule),clone(schedule));assert.deepEqual([...rows],before);
 const {projectApplicationRows}=await import('../sync/application-replication.mjs');const applied=projectApplicationRows(Object.fromEntries(rows),{scope:payload.project.id},{value:{document:result.document}},null,r.FC.businessProjectContract);
 assert.deepEqual(JSON.parse(applied.fc_quote_snapshots_v1)[0].schedule,clone(schedule));
 rows.set('fc_quote_offer_drafts_v1',JSON.stringify([{projectId:payload.project.id,investorId:payload.investor.id,services:{delivery:false,carrying:false,assembly:false}}]));const guarded=[...rows];await assert.rejects(r.FC.businessProjectContract.build(source,payload.project.id),e=>e.code==='LF_PROJECT_OWNERSHIP_PENDING');assert.deepEqual([...rows],guarded);
});
test('WYCENA orchestration uses one shared plan BEFORE register/totals and exposes the identical frozen schedule',async()=>{
 const r=setup(),f=r.FC,selection={selectedRooms:['kuchnia']};
 r.load('js/app/cabinet/cabinet-drawer-requirements.js');r.load('js/app/pricing/carrying-logistics.js');
 f.projectPcvGuard={calculationOptions:o=>o};f.wycenaCoreSelection={normalizeQuoteSelection:x=>x,validateQuoteSelection:x=>x,decodeSelectedRooms:x=>x.selectedRooms,validateQuoteContent(){},createQuoteValidationError:(code,title,message)=>Object.assign(Error(message),{code,title})};
 f.wycenaCoreSource.getSelectedAggregate=()=>({});f.wycenaCoreMaterialPlan={collectMaterialLines:async()=>[]};
 f.wycenaCoreOffer={getOfferDraft:()=>({selection,helperHours:2}),collectQuoteRateLines:()=>[],collectCommercialDraft:()=>({})};
 f.wycenaCoreLines={collectElementLines:()=>[],collectAccessories:()=>[],collectBuiltInAppliances:()=>[]};
 f.investorTransport={getCurrentTransportContext:()=>({durationMin:30,transport:{durationMin:30},isStale:false})};
 r.load('js/app/quote/quote-snapshot.js');r.load('js/app/wycena/wycena-core.js');const result=await f.wycenaCore.collectQuoteData({selection});
 assert.equal(result.schedule.version,3);assert.equal(result.schedule.helperHours,2);assert.equal(result.quoteRateLines.filter(x=>x.sourceRole==='additional-helper').length,1);
 assert.equal(result.quoteRateLines.some(x=>x.laborDefinitionId==='labor_daily_break'),false,'short genuine cabinet workload has no break');near(result.totals.grand,result.calculationRegister.totals.grand);
 for(const row of result.quoteRateLines)assert.equal(result.calculationRegister.lines.filter(x=>x.id===row.key).length,1);
 delete f.laborWorkPlan;await assert.rejects(f.wycenaCore.collectQuoteData({selection}),/FC.laborWorkPlan/);
});
test('realization uses one settlement per address, unique orders, mutually exclusive cutting and actual LED marks',()=>{
 const r=setup(),f=r.FC;
 r.load('js/app/investor/realization-settings.js');r.load('js/app/pricing/realization-quote.js');
 f.catalogStore={getHardwareSettings:()=>({defaultMarkupPercent:20})};
 f.catalogSelectors.getAccessories=()=>['strip','profile','supply','switch','silicone'].map(id=>({id:'hw_realization_'+id,name:id,purchasePriceGross:{strip:19.80,profile:8.74,supply:60,switch:30,silicone:54.98}[id],vatRate:23,hardwareUnit:['strip','profile'].includes(id)?'mb':'szt.'}));
 const panel={kind:'led',sections:[{wallId:1,length:1600,height:600,cabinetIds:[]},{wallId:2,length:800,height:600,cabinetIds:[]}],
   work:{lighting:{enabled:true,supply:true,switch:'toggle'}}};
 r.project.kuchnia.drawing2d={surfaces:[panel]};
 const catalog=r.rates(),settings={visits:[{travel:true,start:'09:00',finish:'10:12',driveMinutes:41,km:40},{travel:true,settled:true}],payments:[{amount:500},{amount:200,settled:true}],cutting:{}};
 Object.assign(catalog.find(d=>d.id==='realization_supplier_hdf'),{supplierCutPurchaseGross:18,supplierCutPurchaseVat:8});
 const extra=f.realizationQuote.collect({selectedRooms:['kuchnia'],project:r.project,settings,stock:catalog,
   materialLines:[{materialId:'white',realization:{mode:'own',parts:31}},{materialId:'hdf',realization:{mode:'supplier',parts:2,sheets:1,hdf:true}}],
   accessoryLines:[{resolvedHardwareItemId:'hinge',qty:2},{resolvedHardwareItemId:'hinge',qty:10}],
   transport:{investor:{carrying:{floorNumber:'2',elevatorStatus:'no'}}}});
 const row=id=>extra.work.find(x=>x.id==='realization_'+id);
 near(row('survey').hours*60,75);near(row('survey_travel').hours*60,45);assert.equal(f.realizationSettings.paid(settings),500);
 near(row('order_parts').hours*60,10);near(row('order_boards').hours*60,10);
 assert.equal(row('order_hardware').qty,5);assert.equal(row('own_cut').qty,31);assert.equal(row('supplier_hdf').total,30);assert.equal(row('supplier_cut'),undefined);
 assert.deepEqual([row('supplier_hdf').purchaseGrossTotal,row('supplier_hdf').purchaseVat],[18,8]);
 near(row('own_cut').total+row('read_cut').total,310);
 assert.equal(row('own_cut').rateType,'specialist_cutting');
 near(row('panel_screw').hours*60,36);near(row('led_panel').hours*60,60);near(row('led_route').hours*60,36);
 assert.equal(row('led_panel').qty,2);assert.equal(row('led_profile').qty,2);assert.equal(row('led_prep_panel').qty,2);
 near(row('tools_in').hours*60,40);near(row('tools_out').hours*60,40);
 assert.equal(extra.bought.find(x=>x.key==='hw_realization_strip').qty,2.4);
 const strip=extra.bought.find(x=>x.key==='hw_realization_strip');
 assert.deepEqual([strip.purchaseGrossTotal,strip.purchaseVat,strip.total],[47.52,23,57.02]);
 assert.equal(extra.bought.find(x=>x.key==='hw_realization_profile').purchaseGrossTotal,20.98);
 assert.equal(extra.bought.find(x=>x.key==='hw_realization_supply').total,72);
 assert.ok(!extra.bought.some(x=>x.key==='hw_realization_silicone'));
 r.load('js/app/material/magazyn.js');
 const profileCatalog=['strip','profile'].map(id=>({id:'hw_realization_'+id,name:id,hardwareUnit:'mb',
   symbol:id==='profile'?'LINEM-OP-2M-W':'R-COB-480-8-40K-02',purchasePriceGross:10}));
 const profiles=qty=>Array.from({length:qty},(_,index)=>({id:'stock-'+index,stockType:'led',
   material:'hw_realization_profile',width:900,height:1,qty:1}));
 const lengths={...panel,work:{lighting:{enabled:true}},sections:Array.from({length:3},()=>({wallId:1,length:1100,height:600}))};
 const ledProject={kuchnia:{drawing2d:{surfaces:[lengths]}}};
 const quoteProfiles=()=>f.realizationQuote.collect({selectedRooms:['kuchnia'],project:ledProject,stock:catalog,
   accessoryCatalog:profileCatalog}).bought;
 const item=(rows,id)=>rows.find(row=>row.key==='hw_realization_'+id);
 f.storage={getJSON:()=>({sheets:profiles(2)})};
 const ordinary=quoteProfiles(),profile=item(ordinary,'profile');
 near(profile.qty,3.3);assert.equal(profile.purchaseQuantity,6);assert.equal(profile.purchaseGrossTotal,60);assert.equal(profile.stockIds,undefined);
 assert.equal(item(ordinary,'strip').purchaseQuantity,5);
 f.storage={getJSON:()=>({sheets:[{...profiles(1)[0],width:1200}]})};
 const suggested=item(quoteProfiles(),'profile');
 assert.equal(suggested.total,profile.total);assert.equal(suggested.purchaseGrossTotal,60);
 assert.equal(Array.from(suggested.stockIds).join(','),'stock-0');
 assert.deepEqual(clone(suggested.stockSuggestion),{order:4,packMm:2000,packs:2,cutsMm:[1100,1100,1100]});
 for(const [length,qty] of [[5.05,1],[25,1],[25.01,2]]){
  const project={a:{drawing2d:{finish:{silicone:2}}},b:{drawing2d:{finish:{silicone:length-2}}}};
  const quote=f.realizationQuote.collect({selectedRooms:['a','b'],project,stock:catalog});
  const item=quote.bought.find(x=>x.key==='hw_realization_silicone');
  assert.equal(item.qty,qty);assert.equal(item.purchaseGrossTotal,54.98*qty);
  near(quote.work.find(x=>x.id==='realization_silicone').hours*60,15*length);
 }
 const collections=r.collections();collections.quoteRates=extra.work;
 collections.labor=[{rateType:'assembly',hours:12,total:3000}];
 const result=r.run(collections,['kuchnia'],{catalog,between:extra.between});
 assert.equal(result.schedule.assembly.days,3);
 for(const [id,time] of [['tools_store',30],['tools_open',10]])near(collections.quoteRates.find(x=>x.id==='realization_'+id).hours*60,time);
 const projected=collections.quoteRates.filter(x=>x.rateType==='assembly').reduce((sum,x)=>sum+x.hours*60,720);
 const schedule=result.schedule.assembly;
 near(schedule.totalMinutes,projected+schedule.days*schedule.travelMinutes+(schedule.conditionalOccurrences.labor_daily_break||0)*30);
});
test('REJS rack, actual opening, allowances, three edges, support, shared L setup and four lighting modes',
  ()=>require('./helpers/rack-cases')(setup()));
test('kitchen tray uses only REJS, follows a changed price and refuses an unavailable item',()=>{
 const r=setup(),f=r.FC;r.load('js/app/pricing/realization-quote.js');
 r.load('js/app/catalog/hardware-catalog-seed-data.js');r.load('js/app/catalog/hardware-catalog-seeds.js');
 const kitchen={cutlery:true},cab={id:'one',width:60,details:{kitchen}},project={A:{cabinets:[cab]}};
 const accessoryCatalog=f.hardwareCatalogSeeds.ACCESSORY_SEEDS.filter(row=>row.id.startsWith('hw_realization_kitchen_cutlery'))
  .map(({id,name,manufacturer,symbol,hardwareUnit,purchasePriceGross,markupPercent})=>({id,name,manufacturer,symbol,hardwareUnit,purchasePriceGross,markupPercent}));
 const tray=accessoryCatalog.find(row=>row.id==='hw_realization_kitchen_cutlery');
 const collect=()=>f.realizationQuote.collect({selectedRooms:['A'],project,accessoryCatalog,stock:r.rates()}).bought;
 for(const [width,total] of [[30,23.35],[40,26.11],[45,26.11],[50,32.68],[70,42.74],[80,46.36],[90,50.38],[60,37.34]]){
  cab.width=width;const [row]=collect();assert.equal(row.qty,1);near(row.total,total);
 }
 assert.equal(collect()[0].key,tray.id);
 tray.purchasePriceGross=25;near(collect()[0].total,30);
 tray.name='Moja nazwa';tray.id='private_rejs';assert.equal(collect()[0].key,tray.id);near(collect()[0].total,30);
 tray.active=false;assert.throws(collect,/LF_REALIZATION_ACCESSORY_REQUIRED/);
 kitchen.cutlery=false;assert.equal(collect().length,0);
});
test('confirmed cutouts use their measured perimeter and a separate cartridge',()=>{
 const r=setup(),f=r.FC;r.load('js/app/pricing/realization-quote.js');
 f.drawingGeometry={walls:()=>[]};f.drawingSurfaces={fitsFixture:()=>true};
 const accessoryCatalog=['cutout_silicone','silicone'].map(id=>({id:'hw_realization_'+id,name:id,hardwareUnit:'szt.',purchasePriceGross:50}));
 const surface={kind:'countertop',work:{sinkCuts:2,silicone:4},sections:[{length:1200,fixtures:{sink:{confirmed:true,width:600,depth:520,cutout:{width:560,depth:490}}}}]};
 const result=f.realizationQuote.collect({selectedRooms:['A'],project:{A:{drawing2d:{surfaces:[surface]}}},accessoryCatalog,stock:r.rates()});
 const row=id=>result.work.find(x=>x.id==='realization_'+id);
 assert.equal(row('appliance_cut').qty,2);assert.match(row('appliance_cut').note,/bez podanego obwodu: 1/);
 near(row('cutout_seal').qty,2.1);near(row('cutout_seal').hours*60,10.5);near(row('silicone').hours*60,60);
 for(const sku of accessoryCatalog)assert.equal(result.bought.find(x=>x.key===sku.id).qty,1);
});
test('drawing sources use room geometry and do not duplicate dedicated cutout work',()=>{
 const r=setup(),f=r.FC;r.load('js/app/pricing/realization-quote.js');
 f.drawingGeometry={walls:()=>[]};f.drawingSurfaces={fitsFixture:()=>true};
 const unique=['worktop.length_m','plinth.length_m','cutout.count','routing.count'];
 for(const code of unique)r.definition(code,{billingScope:'standard',automationMode:'automatic',pricingMode:'time',timeBlockHours:0.25,quantitySource:code});
 const counter={kind:'countertop',work:{sinkCuts:1},sections:[{length:2400}]};
 const plinth={kind:'plinth',sections:[{length:1700},{length:1000}]};
 const kit={kind:'led',sections:[{length:1600,height:500},{length:1200,height:500}],work:{lighting:{enabled:true}}};
 const accessoryCatalog=['strip','profile'].map(id=>({id:'hw_realization_'+id,name:id,hardwareUnit:'mb',purchasePriceGross:10}));
 const project={A:{drawing2d:{surfaces:[counter,plinth,kit],finish:{plinth:3}}}};
 const get=stock=>f.realizationQuote.collect({selectedRooms:['A'],project,accessoryCatalog,stock}).work;
 for(const [code,qty] of [['worktop.length_m',2.4],['plinth.length_m',2.7],['cutout.count',1],['routing.count',2]]){
  const row=get(r.catalog).find(row=>row.sourceRole===code);
  near(row.qty,qty);near(row.hours,qty*0.25);
 }
 const stock=r.catalog.concat(r.rates().find(row=>row.id==='realization_appliance_cut'));
 const work=get(stock);
 assert.ok(work.some(row=>row.laborDefinitionId==='realization_appliance_cut'));
 assert.ok(!work.some(row=>row.sourceRole==='cutout.count'));
 assert.ok(!f.wycenaCoreLabor.collectCabinetLabor(['kuchnia']).flatMap(row=>row.details).some(row=>unique.includes(row.quantitySource)));
});
test('direct purchase carries its actual purchase basis separately from the customer price',()=>{
 const r=setup(),f=r.FC;r.load('js/app/investor/realization-settings.js');r.load('js/app/pricing/realization-quote.js');
 const expense={id:'parking',name:'Parking',gross:123,vat:23,markup:20,settled:false};
 const settings={visits:[],payments:[{id:'advance',amount:500,settled:false}],cutting:{},expenses:[expense,{...expense,id:'before',settled:true}]};
 assert.ok(f.realizationSettings.valid(settings));
 assert.deepEqual(clone(f.realizationSettings.expenseTotals(expense,23)),{net:100,salesNet:120,salesGross:147.6,salesVat:23});
 const collect=f.realizationQuote.collect({selectedRooms:['A','B'],project:{},settings,stock:r.rates()});
 assert.equal(collect.bought.length,0);assert.equal(collect.work.length,1);
 const row=collect.work[0];assert.deepEqual([row.key,row.total,row.purchaseGrossTotal,row.purchaseVat],['expense-parking',147.6,123,23]);
 assert.equal(f.realizationSettings.paid(settings),500);
 r.load('js/app/quote/quote-snapshot.js');
 const saved=f.quoteSnapshot.buildSnapshot({id:'frozen',lines:{quoteRates:[row]}});
 assert.deepEqual([saved.lines.quoteRates[0].total,saved.lines.quoteRates[0].purchaseGrossTotal,saved.lines.quoteRates[0].purchaseVat],[147.6,123,23]);
 const forecast=r.run({...r.collections(),quoteRates:[row]},['A']);
 assert.equal(forecast.schedule.workshop.days,0);
});
test('supplier delivery uses paid catalog sources across rooms and an explicit manual zero',()=>{
 const r=setup(),f=r.FC;
 r.load('js/app/settings/company-profile-store.js');r.load('js/app/investor/realization-settings.js');r.load('js/app/pricing/realization-quote.js');
 f.catalogStore={getHardwareSuppliers:()=>['sas','plyty','bivert'].map(id=>({id,name:id}))};
 const profile=f.companyProfile.normalizeProfile({transport:{procurement:{sources:[
   {materialId:'white',supplierId:'sas'},{materialId:'oak',supplierId:'plyty'},
 ]}}});
 f.companyProfile.read=()=>profile;
 const materialLines=['white','white','oak'].map(materialId=>({qty:1,materialId}));
 materialLines.push({qty:1,materialId:'old',stockOnly:true});
 const accessoryLines=['hinge','drawer'].map(resolvedHardwareItemId=>({qty:1,resolvedHardwareItemId}));
 const accessoryCatalog=[['hinge','sas'],['drawer','bivert']].map(([id,supplierId])=>({id,supplierPrices:[{supplierId,useForQuote:true}]}));
 const cost={materialLines,accessoryLines,accessoryCatalog};
 const lines=f.realizationQuote.procurementLines(cost);
 assert.equal(lines.reduce((sum,row)=>sum+row.total,0),450);
 assert.deepEqual(Array.from(lines,row=>row.qty),[2,1]);
 assert.match(lines[0].note,/sas/);assert.doesNotMatch(lines[1].note,/sas/);
 const manual=f.realizationQuote.procurementLines({...cost,settings:{supply:{sheets:{count:1,gross:123,vat:23,km:''}}}});
 assert.equal(manual.reduce((sum,row)=>sum+row.total,0),250);
 assert.equal(manual[0].purchaseGrossTotal,123);
 const zero=f.realizationQuote.procurementLines({...cost,settings:{supply:{sheets:{count:0,gross:'',vat:'',km:''}}}});
 assert.equal(zero.reduce((sum,row)=>sum+row.total,0),50);
 const unsure=f.realizationQuote.procurementLines({...cost,materialLines:[{qty:1,materialId:'unknown'}]});
 assert.equal(unsure[0].qty,0);assert.match(unsure[0].warnings[0],/potwierdzonego dostawcy/);
 assert.equal(f.realizationSettings.supply({count:0,gross:'',vat:'',km:0}),true);
 assert.equal(f.realizationSettings.supply({count:1,gross:123,vat:23,km:50}),false);
});
test('all Simal products share one pickup, with the higher applicable rate and stable ties',()=>{
 const r=setup(),f=r.FC,{model}=require('./helpers/code-global-catalogs').buildCodeCatalogs();
 r.load('js/app/settings/company-profile-store.js');r.load('js/app/pricing/realization-quote.js');
 f.catalogStore={getHardwareSuppliers:()=>model.suppliers,getAccessories:()=>model.hardware};
 const profile=f.companyProfile.normalizeProfile({transport:{procurement:{sources:[{materialId:'board',supplierId:'simal'}]}}});
 f.companyProfile.read=()=>profile;
 const glass=model.hardware.filter(row=>row.supplierId==='simal');
 f.cabinetHardwareRequirements.getHingeRequirementsWithQty=()=>[];
 f.cabinetCutlist.getCabinetCutList=()=>glass.map(row=>({material:row.name,qty:0.72}));
 f.wycenaCoreCatalog.accessoryPriceLookup=name=>glass.find(row=>row.name===name);
 let accessoryCatalog;
 const accessoryLines=f.wycenaCoreLines.collectAccessories(['kuchnia'],rows=>{accessoryCatalog=rows;});
 assert.equal(accessoryLines.length,5);
 assert.ok(accessoryLines.every(line=>line.unit==='m²'&&line.starterPrice));
 near(accessoryLines.reduce((sum,line)=>sum+line.total,0),0.72*(375+375+600+1050+1140));
 const quote=materialLines=>f.realizationQuote.procurementLines({materialLines,accessoryLines,accessoryCatalog});
 const check=(materialLines,kind,total)=>{
   const lines=quote(materialLines);
   assert.equal(lines.length,1);assert.equal(lines[0].key,'supplier-delivery-'+kind);
   assert.equal(lines[0].qty,1);assert.equal(lines[0].total,total);assert.match(lines[0].note,/Simal/);
 };
 check([],'accessories',50);
 const board=[{qty:1,materialId:'board'}];
 check(board,'sheets',200);
 profile.transport.procurement.rates={sheets:80,accessories:135};
 check(board,'accessories',135);
 profile.transport.procurement.rates={sheets:75,accessories:75};
 check(board,'sheets',75);
});
test('cleaner uses production sheets, including stock and half formats, with HDF excluded',()=>{
 const r=setup(),f=r.FC;r.load('js/app/pricing/realization-quote.js');
 const item={id:'hw_realization_cleaner',name:'Czyścik',purchasePriceGross:25,vatRate:23,hardwareUnit:'szt.',markupPercent:20,
   technicalParams:{cleaner_ml_per_sheet:{from:80,to:''},cleaner_capacity_ml:{from:1000,to:''}}};
 const area=2.8*2.07;
 const out=f.realizationQuote.collect({selectedRooms:['A'],project:{},stock:r.rates(),accessoryCatalog:[item],materialLines:[
  {materialId:'white',realization:{mode:'own',parts:70,sheets:0,productionAreaM2:area*30.5}},
  {materialId:'grey',realization:{mode:'supplier',parts:1,sheets:1,productionAreaM2:area/2}},
  {materialId:'backs',realization:{mode:'supplier',parts:2,hdf:true,sheets:1,productionAreaM2:area}},
 ]});
 const cleaner=out.bought.find(row=>row.key===item.id);
 near(cleaner.qty,2.48);near(cleaner.total,74.4);near(cleaner.purchaseGrossTotal,62);
 assert.throws(()=>f.realizationQuote.cleanerUnits([{realization:{hdf:false,productionAreaM2:null}}],[item]),{code:'LCM_CLEANER_BASIS_INCOMPLETE'});
});
test('stretch film uses actual parcel dimensions and never weighs furniture',()=>{
 const r=setup(),f=r.FC;r.load('js/app/pricing/realization-quote.js');
 const item={technicalParams:Object.fromEntries(Object.entries({film_width_cm:50,film_microns:23,film_gross_kg:2.25,film_core_kg:0.25,film_overlap_cm:10,film_extra_turns:1}).map(([key,from])=>[key,{from}]))};
 const packages=[{w:600,d:560,h:720,qty:1}];
 const estimate=f.realizationQuote.filmConsumption(packages,item);
 near(estimate.length,6.96);assert.equal(Number(estimate.roll.toFixed(2)),189.04);
 item.technicalParams.film_overlap_cm.from=50;
 assert.throws(()=>f.realizationQuote.filmConsumption(packages,item),{code:'FILM_PARAMETERS_INVALID'});
});
test('own cutting bills material to the next 0.1 m²; supplier counts each half-sheet for the cutting fee',()=>{
 const r=setup(),f=r.FC;
 f.wycenaCoreSelection={createQuoteValidationError:(code,title,message)=>Object.assign(Error(message),{code,title})};
 f.wycenaCoreCatalog={};
 f.catalogSelectors.materialFormat=()=>({width:2000,height:1000});
 r.load('js/app/wycena/wycena-core-material-plan.js');
 const plates=[{w:1100,h:1100,qty:1}];
 const part=f.wycenaCoreMaterialPlan.buildMaterialLine('Biała',plates,{id:'m1',materialType:'laminat',priceUnit:'sheet',price:220,purchasePrice:200},{},'own');
 assert.equal(part.qty,1.3);assert.equal(part.unit,'m²');assert.equal(part.total,260);assert.equal(part.realization.parts,1);
 const sheet={virtualFraction:0.5,placements:[{}]};
 const hdf=f.wycenaCoreMaterialPlan.buildMaterialLine('HDF',plates,{id:'m2',materialType:'hdf',priceUnit:'m2',price:18,billingIncrement:'half-sheet'},{plan:{sheets:[sheet]}},'supplier');
 assert.equal(hdf.qty,0.5);assert.equal(hdf.realization.sheets,1);assert.equal(hdf.total,18);
 const pricedWithStock=f.wycenaCoreMaterialPlan.buildMaterialLine('HDF',plates,
   {id:'m2',materialType:'hdf',priceUnit:'m2',price:18,billingIncrement:'half-sheet'},
   {plan:{sheets:[{stockId:'half',virtualFraction:0,placements:[{}]}],orderOnlyPlan:{sheets:[sheet]}}},'supplier');
 assert.equal(pricedWithStock.total,hdf.total);
});
test('right-angle countertop seams independently govern blank sizes and bearing work',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-geometry','ui/drawing-countertop-joints','investor/realization-settings','pricing/realization-quote','project/project-export-contract'])r.load('js/app/'+file+'.js');
 const wall=(id,length)=>({id,length,height:2500});
 const section=(wallId,length)=>({wallId,along:0,length,depth:600,height:38,elevation:900,inset:0,cabinetIds:[]});
 const surface={id:'worktop',kind:'countertop',materialId:'boardQA',sections:[section(1,2300),section(2,2200),section(3,1800)],
   connections:{'1-2':{mode:'miter',work:'workshop'},'2-3':{mode:'right',work:'site'}}};
 const drawing={version:1,walls:[wall(1,2300),wall(2,2200),wall(3,1800)],placements:[],surfaces:[surface]};
 const layout=f.drawingCountertopJoints.resolve(surface,drawing.walls);
 assert.equal(layout.valid,true);
 assert.deepEqual(layout.pieces.map(x=>[x.along,x.length,x.frontStart,x.frontEnd]).flat().join(','),'0,2300,0,600,0,1600,600,0,0,1800,0,0');
 near(layout.joints[0].length,Math.hypot(600,600));assert.equal(layout.joints[1].length,600);
 f.projectExportContract.validateDrawing(drawing,[]);
 const bad=clone(drawing);bad.surfaces[0].connections['1-3']={mode:'miter',work:'site'};
 assert.throws(()=>f.projectExportContract.validateDrawing(bad,[]),{code:'EXPORT_INVALID_REFERENCE'});
 const {work}=f.realizationQuote.collect({selectedRooms:['kuchnia'],project:{kuchnia:{drawing2d:drawing}},stock:r.rates(),settings:{visits:[],payments:[],cutting:{}}});
 const minutes=(id,expected)=>near(work.find(row=>row.id==='realization_'+id).hours*60,expected);
 minutes('joint_prep_workshop',30);minutes('joint_workshop',60);minutes('bolt_workshop',60);
 minutes('joint_prep_site',30);minutes('joint_site',60);minutes('bolt_site',45);minutes('countertop_join',60);
 const stepped={...surface,sections:surface.sections.map((row,index)=>index===1?{...row,elevation:800}:row)};
 const resolved=f.drawingCountertopJoints.resolve(stepped,drawing.walls);
 assert.equal(resolved.joints.length,0);
 assert.equal(resolved.pieces.map(row=>row.length).join(','),'2300,2200,1800');
 for(const candidate of [stepped,{...stepped,connections:undefined,work:{joints:[{depth:600,work:'workshop'}]}}]){
  const priced=f.realizationQuote.collect({selectedRooms:['kuchnia'],project:{kuchnia:{drawing2d:{...drawing,surfaces:[candidate]}}},
   stock:r.rates(),settings:{visits:[],payments:[],cutting:{}}});
  assert.equal(priced.work.some(row=>/realization_(countertop_join|joint_|bolt_)/.test(row.id)),false);
 }
});
test('countertop dimensions, connected blanks, PCV and work share the installed geometry',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-geometry','ui/drawing-surfaces','ui/drawing-countertop-joints','project/drawing-cut-parts',
  'investor/realization-settings','pricing/realization-quote','project/project-export-contract','catalog/hardware-catalog','catalog/hardware-catalog-seed-data'])
  r.load('js/app/'+file+'.js');
 const G=f.drawingGeometry,M=f.drawingSurfaces,J=f.drawingCountertopJoints;
 const walls=[{id:1,length:2400,height:2500},{id:2,length:2200,height:2500}];
 assert.equal(M.millimeterExpression('386+8+30'),424);
 assert.equal(M.millimeterExpression('386 mm + 0,8 cm + 3 cm'),424);
 for(const bad of ['12*4','1.25 mm','Infinity','5 cm + -7'])assert.throws(()=>M.millimeterExpression(bad));
 assert.equal(M.moveCountertop(1000,2400,'right',600).along,800);
 assert.throws(()=>M.moveCountertop(1000,2400,'right',1401));
 const [wall]=G.walls({walls});
 assert.equal(M.fitCountertopDepth({wall,p:{along:0,inset:30},dimensions:{depth:386}},0,8),424);
 const section=(wallId,segmentId,along,length,depth=600)=>({wallId,segmentId,along,length,depth,height:38,elevation:900,inset:0,cabinetIds:[]});
 const first={id:'first',kind:'countertop',sections:[section(1,'alpha',0,2400)]};
 const second={id:'second',kind:'countertop',sections:[section(2,'beta',600,1600)]};
 const id=J.externalKey('alpha','second','beta'),target={first:'alpha',surface:'second',second:'beta'};
 function scenario(mode,adjustment=20){
   const a={...first,connections:{[id]:{mode,work:'workshop',fitted:'second',adjustment,target}}};
   const drawing={version:1,walls,placements:[],surfaces:[a,second]};
   f.projectExportContract.validateDrawing(drawing,[]);
   const map=J.resolveAll(drawing.surfaces,walls),joint=map.get('first').joints[0],piece=map.get('second').pieces[0];
   assert.ok(map.get('first').valid&&map.get('second').valid);
   const stock=r.rates();
   const definitions=f.laborCatalog.DEFAULT_LABOR_DEFINITIONS;
   assert.equal(definitions.find(row=>row.id==='realization_sink').timeBlockHours,1);
   const job=f.realizationQuote.collect({selectedRooms:['kitchen'],project:{kitchen:{drawing2d:drawing}},stock,
    accessoryCatalog:f.hardwareCatalogSeedData.ACCESSORY_SEEDS});
   return {joint,piece,map,job};
 }
 const template=scenario('template'),butt=scenario('butt'),miter=scenario('miter45'),profile=scenario('profile');
 for(const {job} of [template,butt,miter,profile]){
  const installation=job.work.find(row=>row.id==='realization_countertop');
  assert.equal(installation.qty,4);
  assert.equal(installation.total,250);
 }
 assert.equal(template.piece.length,1630);
 assert.equal(f.drawingCutParts.dimensions(second,template.piece).blank[0],1680);
 assert.equal(template.joint.length,630);
 assert.equal(scenario('template',160).joint.length,template.joint.length);
 assert.equal(f.drawingCutParts.dimensions(second,butt.piece).blank[0],1620);
 assert.equal(butt.job.work.find(row=>row.id==='realization_joint_butt').hours,0.5);
 assert.equal(butt.job.work.find(row=>row.id==='realization_bolt_workshop').qty,3);
 assert.equal(miter.joint.length,Math.hypot(600,600));
 assert.equal(f.drawingCutParts.dimensions(second,miter.piece).blank[0],2220);
 assert.equal(f.drawingCutParts.dimensions(first,miter.map.get('first').pieces[0]).blank[0],2420);
 assert.equal(profile.job.work.find(row=>row.id==='realization_joint_profile').hours,0.5);
 assert.equal(profile.job.work.some(row=>row.id.startsWith('realization_bolt')),false);
 assert.equal(profile.job.bought.find(row=>row.resolvedHardwareItemId==='hw_realization_counter_profile_angle').unitPrice,48.71);
 const raw=a=>Object.entries(a).reduce((sum,[,segments])=>sum+segments.reduce((n,segment)=>n+J.lineLength(segment),0),0);
 const edges=J.pcvEdges(template.piece,G.walls({walls})[1]), outline=J.edges(template.piece,G.walls({walls})[1]);
 assert.equal(raw(edges),Object.values(outline).reduce((sum,points)=>sum+J.lineLength(points),0));
 assert.equal(raw({joinStart:edges.joinStart}),630);
 const cut={along:500,width:700,depth:20,obstacleId:'window'};
 const notched={...first,sections:[{...first.sections[0],windowCut:cut,pcv:{rear:true},fixtures:{sink:{along:900,inset:100,width:500,depth:350,confirmed:true}}}],
  work:{sinkCuts:2,sinks:1,hobMounts:1,gasHobMounts:1}};
 const drawing={version:1,walls,placements:[],surfaces:[notched]};
 f.projectExportContract.validateDrawing(drawing,[]);
 const job=f.realizationQuote.collect({selectedRooms:['kitchen'],project:{kitchen:{drawing2d:drawing}},stock:r.rates(),
   accessoryCatalog:f.hardwareCatalogSeedData.ACCESSORY_SEEDS});
 const pcv=job.bought.find(row=>row.resolvedHardwareItemId==='hw_realization_counter_pcv');
 assert.equal(pcv.qty,2.44);assert.equal(pcv.unitPrice,30);assert.equal(pcv.purchaseGrossTotal,12.2);
 for(const [id,qty,hours] of [['realization_appliance_cut',2,1],['realization_sink',1,1],['pdf_hob_unpack',1,5/60],['hob_mount',1,0.5],['realization_gas_hob_unpack',1,5/60],['realization_gas_hob_mount',1,1]]){
   const line=job.work.find(row=>row.id===id);assert.equal(line.qty,qty);assert.equal(line.hours,hours);
 }
 const shiftedA={...first,sections:[{...first.sections[0],length:2370,inset:20}]};
 const shiftedB={...second,sections:[{...second.sections[0],along:620,inset:30}]};
 const shifted=J.resolveAll([shiftedA,shiftedB],walls);
 assert.equal(shifted.get('first').joints[0].length,600);
 assert.equal(shifted.get('second').pieces[0].along,620);
 const otherLevel={...second,sections:[{...second.sections[0],elevation:800}]};
 assert.equal(J.resolveAll([first,otherLevel],walls).get('first').joints.length,0);
 const deep={...first,sections:[{...first.sections[0],depth:630}]};
 const overlapping={...second,sections:[section(2,'beta',0,2200)]};
 for(const mode of ['template','miter45','butt','profile']){
  const firstWithJoint={...deep,connections:{[id]:{mode,work:'workshop',fitted:'first',adjustment:50,target}}};
  const drawing2d={walls,surfaces:[firstWithJoint,overlapping]};
  const {work}=f.realizationQuote.collect({selectedRooms:['kitchen'],project:{kitchen:{drawing2d}},stock:r.rates(),
    accessoryCatalog:f.hardwareCatalogSeedData.ACCESSORY_SEEDS});
  const installation=work.find(row=>row.id==='realization_countertop');
  const joined=J.resolve(firstWithJoint,walls,drawing2d.surfaces);
  assert.equal(joined.joints[0].mode,mode);
  near(installation.qty,3.97);
 }
});
test('full-length stock compares both shelf directions without rotating locked cuts',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-materials','project/drawing-cut-parts','optimizer/cut-optimizer','rozrys/rozrys-engine','wycena/wycena-core-material-plan'])r.load('js/app/'+file+'.js');
 const item={id:'stock-qa',name:'Decor',materialType:'blat',sheetWidthMm:640,sheetHeightMm:4100,price:100,priceUnit:'mb'};
 f.catalogSelectors.materialFormat=()=>({width:640,height:4100});
 f.rozrysStock={getLargestSheetFormatForMaterial:()=>({width:1600,height:800})};
 const state={unit:'mm',kerf:4};
 f.drawingCutParts.useFullFormat(state,item);
 assert.equal(state.boardW,4100);assert.equal(state.boardH,640);
 const dimensions=[[2400,300],[1300,300],[600,600],[2400,200],[1400,600]];
 const rows=dimensions.map(([w,h],index)=>({name:String(index),w,h,qty:1,drawingSource:{},sourceSig:'qa-'+index,lockRotation:true}));
 const plan=f.rozrysEngine.computePlan(state,rows);
 assert.equal(plan.sheets.length,2);
 assert.equal(plan.sheets.flatMap(sheet=>sheet.placements).length,rows.length);
 for(const sheet of plan.sheets)for(const part of sheet.placements){
   const expected=dimensions[Number(part.name)];
   assert.equal(part.w,expected[0]);assert.equal(part.h,expected[1]);assert.equal(part.rotated,false);
   assert.ok(part.x+part.w<=4100&&part.y+part.h<=640);
 }
 const line=f.wycenaCoreMaterialPlan.buildMaterialLine(item.name,rows,item,{plan});
 assert.equal(line.qty,2);assert.equal(line.unit,'szt.');assert.equal(line.total,820);
});
test('a drawing without an explicit countertop inherits a stocked decor through cutting, piece pricing and PDF',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-materials','project/drawing-cut-parts','optimizer/cut-optimizer','rozrys/rozrys-engine','wycena/wycena-core-material-plan'])r.load('js/app/'+file+'.js');
 const stock={id:'m_worktop_d4225_ov',name:'Dąb Artisan',materialType:'blat',sheetWidthMm:4100,sheetHeightMm:600,thicknessMm:38,price:533,priceUnit:'piece',hasGrain:true};
 const item=query=>[stock.id,stock.name].includes(query?.materialId||query)?stock:null;
 f.catalogSelectors.getSheetMaterials=()=>[stock];f.catalogSelectors.findSheetMaterial=item;
 f.catalogSelectors.materialFormat=()=>({width:4100,height:600});
 const section={wallId:1,length:1100,depth:600,height:38};
 f.drawingCountertopJoints={resolveAll:()=>new Map([['top',{valid:true,pieces:[section]}]])};f.drawingGeometry={wallName:()=> 'A'};
 const room={drawing2d:{walls:[],surfaces:[{id:'top',kind:'countertop',materialId:''}]}};
 const parts=f.drawingCutParts.parts({kuchnia:room},['kuchnia']);
 assert.deepEqual(parts.map(({materialId,w,h})=>[materialId,w,h])[0],[stock.id,1100,600]);
 const state={unit:'mm',kerf:4};f.drawingCutParts.useFullFormat(state,stock);
 const plan=f.rozrysEngine.computePlan(state,parts);
 const line=f.wycenaCoreMaterialPlan.buildMaterialLine(stock.name,parts,stock,{plan});
 assert.equal(line.qty,1);assert.equal(line.total,533);
 f.wycenaCoreSelection.normalizeQuoteSelection=selection=>selection;
 f.wycenaCoreSource.getScopedMaterials=aggregate=>aggregate.materials;
 f.wycenaCoreCatalog.materialPriceLookup=item;
 r.load('js/app/rozrys/rozrys-scope.js');
 r.load('js/app/quote/quote-pdf.js');
 const aggregate={selectedRooms:['kuchnia'],materials:[stock.name],groups:{[stock.name]:{allParts:parts,corpusParts:parts,frontParts:[]}}};
 f.wycenaCoreSource.getSelectedAggregate=()=>aggregate;
 const elements=f.wycenaCoreLines.collectElementLines({materialScope:{includeCorpus:true,includeFronts:true}});
 assert.equal(elements[0].materialLabel,line.name);
 const html=f.quotePdf.buildPrintHtml({lines:{materials:[line],elements},totals:{grand:533}});
 assert.match(html,/Blat — Dąb Artisan • 38 mm/);
 assert.doesNotMatch(html,/Dekor do potwierdzenia/);
 f.catalogSelectors.getSheetMaterials=()=>[];
 assert.throws(()=>f.drawingCutParts.parts({kuchnia:room},['kuchnia']),{code:'DRAWING_MATERIAL_REQUIRED'});
});
test('the LED panel decor reaches physical stock, PCV and purchasing',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-materials','project/drawing-cut-parts'])r.load('js/app/'+file+'.js');
 const sheet={id:'decor',name:'Egger Decor',materialType:'laminat',sheetWidthMm:2800,sheetHeightMm:2070,thicknessMm:18};
 f.catalogSelectors.findSheetMaterial=query=>[sheet.id,sheet.name].includes(query?.materialId||query)?sheet:null;
 const section={wallId:1,length:1100,depth:300,height:18};
 f.drawingCountertopJoints={resolveAll:()=>new Map([['led',{valid:true,pieces:[section]}]])};f.drawingGeometry={wallName:()=> 'A'};
 const room={preferences:{surfaceMaterials:{led:sheet.id}},drawing2d:{walls:[],surfaces:[{id:'led',kind:'led'}]}};
 const part=f.drawingCutParts.parts({kuchnia:room},['kuchnia'])[0];
 assert.deepEqual([part.materialId,part.w,part.h],[sheet.id,1100,300]);
 assert.deepEqual(clone(part.drawingEdges),{w1:true,w2:true,h1:true,h2:true});
 assert.equal(f.drawingCutParts.edgeMeters([part]),2.8);
 r.project.kuchnia=room;
 f.projectPcvOverrides={withCalculationRead:read=>read()};
 r.load('js/app/project/project-pcv-resolver.js');
 for(const rotated of [false,true]){
  const placement={key:f.drawingCutParts.signature(part),rotated,edgeW1:true,edgeW2:true,edgeH1:true,edgeH2:true};
  const attach=()=>f.projectPcvResolver.attachPlanProvenance({sheets:[{placements:[placement]}]},[part],{complete:true});
  assert.deepEqual(clone(attach().sheets[0].placements[0].drawingSource),clone(part.drawingSource));
  placement.edgeW2=rotated;placement.edgeH2=!rotated;
  assert.throws(attach,{code:'PROJECT_PCV_PLACEMENT_EDGES_MISMATCH'});
 }
 assert.equal(f.drawingCutParts.edgeMeters([part]),2.8);
 delete room.preferences.surfaceMaterials.led;
 assert.throws(()=>f.drawingCutParts.parts({kuchnia:room},['kuchnia']),{code:'DRAWING_MATERIAL_REQUIRED'});
});
test('cut-to-fit uses edge allowances in the stock count and keeps the installed dimensions',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['project/project-cut-allowance','ui/drawing-materials','ui/drawing-surfaces','ui/drawing-countertop-joints','project/drawing-cut-parts','optimizer/cut-optimizer','rozrys/rozrys-engine','wycena/wycena-core-material-plan'])r.load('js/app/'+file+'.js');
 const oak={id:'m_worktop_d4225_ov',name:'Dąb Artisan',materialType:'blat',sheetWidthMm:4100,sheetHeightMm:600,thicknessMm:38,price:533,priceUnit:'piece',hasGrain:true};
 const board={id:'decor',name:'Dekor',materialType:'laminat',sheetWidthMm:2800,sheetHeightMm:2070,thicknessMm:18,price:240,priceUnit:'sheet'};
 f.catalogSelectors.getSheetMaterials=()=>[oak,board];
 f.catalogSelectors.findSheetMaterial=query=>[oak,board].find(row=>[row.id,row.name].includes(query?.materialId||query));
 f.catalogSelectors.materialFormat=()=>({width:4100,height:600});
 const section={wallId:1,along:0,inset:0,elevation:820,length:2000,depth:600,height:38,cabinetIds:[]};
 f.drawingGeometry={wallName:()=> 'A'};
 const room={cabinets:[],drawing2d:{walls:[],surfaces:['first','second'].map(id=>({id,kind:'countertop',sections:[clone(section)]}))}};
 const project={kuchnia:room},parts=()=>f.drawingCutParts.parts(project,['kuchnia']);
 const price=rows=>{
  const state={unit:'mm',kerf:4};f.drawingCutParts.useFullFormat(state,oak);
  return f.wycenaCoreMaterialPlan.buildMaterialLine(oak.name,rows,oak,{plan:f.rozrysEngine.computePlan(state,rows)});
 };
 assert.equal(price(parts()).total,533);
 for(const [index,surface] of room.drawing2d.surfaces.entries())surface.sections[0].cutAllowance={[index?'start':'end']:50};
 const padded=parts();
 assert.equal(padded.every(p=>p.w===2050&&p.h===600),true);
 assert.match(padded[0].name,/Koniec odcinka \+50 mm/);
 assert.equal(price(padded).total,1066);
 assert.equal(room.drawing2d.surfaces.every(row=>row.sections[0].length===2000),true);
 room.drawing2d.surfaces[0].sections[0].cutAllowance={start:50};
 assert.throws(()=>f.drawingCutParts.validate(padded,project,['kuchnia']),{code:'DRAWING_CUT_SOURCE_CHANGED'});
 for(const kind of ['led','wall','filler','side','panel']){
  room.drawing2d.surfaces=[{id:'one',kind,materialId:board.id,sections:[{...section,height:350,cutAllowance:{end:30,near:15,far:5}}]}];
  assert.deepEqual(clone(parts().map(row=>[row.w,row.h])),[[2030,kind==='led'?620:370]]);
 }
 assert.equal(f.cutAllowance.valid({end:-1}),false);
 assert.equal(f.cutAllowance.valid({extra:50}),false);
 assert.deepEqual(clone(f.cutAllowance.blank(500,700,{start:10,near:20},true)),[520,710]);
});
test('blend installed dimensions stay exact and stock adds the L fastening strip, length allowance and four covered edges',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['project/project-cut-allowance','ui/drawing-geometry','ui/drawing-materials','ui/drawing-surfaces','ui/drawing-countertop-joints','project/drawing-cut-parts','optimizer/cut-optimizer','rozrys/rozrys-engine'])r.load('js/app/'+file+'.js');
 const board={id:'decor',name:'Dekor',materialType:'laminat',sheetWidthMm:2800,sheetHeightMm:2070,thicknessMm:18};
 f.catalogSelectors.findSheetMaterial=()=>board;
 const wall={id:1,length:3200,height:2500}, side={wallId:1,along:0,inset:500,length:50,depth:18,height:2500,elevation:0,
   cabinetIds:[],cutAllowance:{near:30}};
 const top={...side,along:50,length:1200,height:80,elevation:2420,cutAllowance:undefined};
 const drawing2d={walls:[wall],placements:[],surfaces:[{id:'from-floor',kind:'side-filler',materialId:board.id,sections:[side]},
   {id:'above',kind:'top-filler',materialId:board.id,sections:[top]}]};
 const rows=f.drawingCutParts.parts({kuchnia:{drawing2d}},['kuchnia']);
 assert.deepEqual(clone(rows.map(({w,h})=>[w,h])),[[160,2530],[1200,190]]);
 assert.deepEqual(clone(f.drawingCutParts.dimensions({kind:'side-filler'},side)),
  {installed:[50,2500],blank:[160,2530],fastening:60,spare:50});
 assert.deepEqual(clone(f.drawingCutParts.dimensions({kind:'top-filler'},{...top,cutAllowance:{start:10,end:15,far:2}})),
  {installed:[1200,80],blank:[1225,192],fastening:60,spare:50});
 assert.deepEqual(clone(f.drawingCutParts.dimensions({kind:'filler'},side)),
  {installed:[50,2500],blank:[50,2530],fastening:0,spare:0});
 near(f.drawingCutParts.edgeMeters(rows),8.16);
 const plan=f.rozrysEngine.computePlan({unit:'mm',boardW:2800,boardH:2070},rows);
 assert.equal(plan.sheets.flatMap(s=>s.placements).filter(p=>p.edgeW1&&p.edgeW2&&p.edgeH1&&p.edgeH2).length,2);
 assert.deepEqual([side.length,side.height,top.length,top.height],[50,2500,1200,80]);
});
test('an appliance sketch is not a cut; a confirmed cut is added once even if already listed manually',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-geometry','ui/drawing-surfaces','ui/drawing-countertop-joints','investor/realization-settings','pricing/realization-quote'])r.load('js/app/'+file+'.js');
 const fixture={along:120,inset:60,width:500,depth:450,confirmed:false};
 const surface={kind:'countertop',sections:[{wallId:1,length:1600,depth:600,height:38,inset:0,elevation:820,
   along:0,cabinetIds:[],fixtures:{sink:fixture}}]};
 const drawing2d={walls:[{id:1,length:1600,height:2500}],surfaces:[surface]};
 const quantity=()=>f.realizationQuote.collect({selectedRooms:['kuchnia'],project:{kuchnia:{drawing2d}},stock:r.rates(),
   settings:{visits:[],payments:[],cutting:{}}}).work.find(row=>row.id==='realization_appliance_cut')?.qty||0;
 assert.equal(quantity(),0);
 fixture.confirmed=true;assert.equal(quantity(),1);
 surface.work={sinkCuts:1};assert.equal(quantity(),1);
 surface.sections[0].fixtures.hob={...fixture,along:900};
 assert.equal(quantity(),2);
});
test('HPL mounting and outsourced processing use distinct quantities, and only undermount sinks take extra time',()=>{
 const r=setup(),f=r.FC;
 for(const file of ['ui/drawing-geometry','ui/drawing-surfaces','ui/drawing-countertop-joints','investor/realization-settings','pricing/realization-quote','catalog/hardware-catalog','catalog/hardware-catalog-seed-data'])r.load('js/app/'+file+'.js');
 const section={wallId:1,length:1600,depth:600,height:12,inset:0,elevation:820,along:0,cabinetIds:[]};
 const surface={id:'hpl',kind:'countertop',sections:[section],work:{kitchenHpl:true,templates:['pomiar'],sinks:1,sinkUndermounts:1,hobMounts:1,gasHobMounts:1,silicone:1}};
 const drawing2d={walls:[{id:1,length:1600,height:2500}],surfaces:[surface]};
 const job=f.realizationQuote.collect({selectedRooms:['kuchnia'],project:{kuchnia:{drawing2d}},stock:r.rates(),
   accessoryCatalog:f.hardwareCatalogSeedData.ACCESSORY_SEEDS});
 const work=id=>job.work.find(row=>row.id===id);
 near(work('realization_hpl_countertop').hours,0.8);
 near(work('realization_hpl_template').hours,1);
 near(work('realization_sink').hours,1);
 near(work('realization_sink_under').hours,2);
 near(work('realization_gas_hob_unpack').hours,5/60);
 near(work('pdf_hob_unpack').hours,5/60);
 near(work('realization_gas_hob_mount').hours,1);
 near(work('hob_mount').hours,0.5);
 near(work('realization_silicone').hours,0.25);
 assert.equal(work('realization_countertop'),undefined);
 assert.equal(work('realization_appliance_cut'),undefined);
 const machining=job.bought.find(row=>row.key==='hw_realization_kitchen_hpl');
 assert.equal(machining.qty,1);near(machining.purchaseGrossTotal,1000);near(machining.total,1200);
});
async function main(){const selected=process.argv.includes('--services-only')?tests.filter(([name])=>/^(approved loading|service selection|service flags|shared delivery)/.test(name)):tests;for(const [name,fn]of selected){await fn();console.log('PASS '+name);}console.log('PASS work-plan '+selected.length+' targeted groups');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main,setup};
