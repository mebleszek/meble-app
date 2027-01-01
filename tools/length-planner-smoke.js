'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const near=(v,n)=>assert(Math.abs(v-n)<1e-6,v+' != '+n);
const {FC:f,s:env}=require('./project-navigation-blockers-smoke.js').fixture();
for(const name of ['material/length-planner','material/magazyn','pricing/realization-quote']){
 const file='js/app/'+name+'.js';
 vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:file});
}
const catalog=f.catalogSelectors.getAccessories();
const stock=f.catalogSelectors.getQuoteRates();
const qty=(r,key)=>r.bought.find(z=>z.key==='hw_realization_'+key);
const work=(r,key)=>r.work.find(z=>z.id==='realization_'+key);
const plinth=length=>({kind:'plinth',work:{kitchenSeal:true},sections:[{length}]});
const leds=lengths=>lengths.map((length,i)=>({kind:'led',work:{lighting:{enabled:true,supply:!i,switch:i?'none':'toggle'}},sections:[{length}]}));
function quote(rooms,defs=stock,accessories=catalog){
 const project=Object.fromEntries(rooms.map((surfaces,i)=>['r'+i,{drawing2d:{surfaces,finish:{plinth:99,plinthCut:1}}}]));
 return f.realizationQuote.collect({project,selectedRooms:Object.keys(project),stock:defs,accessoryCatalog:accessories});
}
const seal=quote([[2250,1710,1090].map(plinth),[600,500,500].map(plinth)]);
assert.equal(qty(seal,'kitchen_seal').qty,3);
assert.equal(work(seal,'plinth').quantity,6.65);
assert.equal(work(seal,'plinth_cut').quantity,2);
const q=quote([leds([535,1135,1050])]);
assert.equal(qty(q,'strip').purchaseGrossTotal,99);
assert.equal(qty(q,'strip').unitPrice,39.6);
assert.equal(qty(q,'profile_3m').purchaseGrossTotal,32.94);
const extra=['led_station','led_solder','led_glue','led_drill_switch','led_solder_switch','led_wire_route'];
assert.equal(Math.round(extra.reduce((n,id)=>n+work(q,id).hours*60,0)),133);
assert.equal(work(quote([leds([700]),leds([700])]),'led_station').quantity,2);
assert.equal(work(quote([leds([700])],stock.map(z=>z.id==='realization_led_solder'?{...z,timeBlockHours:0}:z)),'led_solder').hours,0);
const mixed=quote([leds([4500])]);
assert.equal(qty(mixed,'profile').purchaseQuantity,2);
assert.equal(qty(mixed,'profile_3m').purchaseQuantity,3);
assert(qty(mixed,'profile').warnings.length>0);
assert.equal(work(mixed,'led_panel').quantity,1);
const pair=quote([leds([3500])]);
assert.equal(qty(pair,'profile').purchaseQuantity,4);
assert.equal(qty(pair,'profile_3m'),undefined);
assert.equal(work(quote([[]]),'plinth').quantity,99);
const old=quote([leds([2450])],stock,catalog.filter(row=>row.id!=='hw_realization_profile_3m'));
assert.equal(qty(old,'profile').purchaseQuantity,4);
assert(qty(old,'profile').warnings.length>0);
const other=quote([leds([1900])],stock,catalog.map(item=>item.id!=='hw_realization_strip'?item:{...item,
 technicalParams:{purchase_segment_mm:{from:3000},purchase_pack_gross:{from:10}},
 purchasePriceGross:3.33,catalogPriceGross:3.33,supplierDiscountPercent:0}));
assert.equal(qty(other,'strip').purchaseQuantity,3);
assert.equal(qty(other,'strip').purchaseGrossTotal,10);
assert.equal(work(q,'led_profile').quantity,3);
for(const key of ['profile','profile_3m','strip','supply','front_switch','integrated_switch','kitchen_switch','kitchen_dimmer','switch']){
 assert.equal(catalog.find(z=>z.id==='hw_realization_'+key).markupPercent,100,key);
}
const blueprints=[qty(q,'strip'),qty(q,'profile_3m'),qty(seal,'kitchen_seal')];
const snap=f.quoteSnapshot.buildSnapshot({id:'frozen',selectedRooms:['r'],investor:{id:'customer'},projectRecord:{id:'p'},accessoryLines:blueprints});
const saved=f.quoteSnapshotStore.normalizeSnapshot({...snap,id:'frozen'});
const finance=f.companyFinance;
const job=finance.fromQuote(saved);
assert.equal(job.purchases.length,3);
const [tape,profile,gasket]=job.purchases;
assert.equal(tape.quantity,5);assert.equal(profile.quantity,3);assert.equal(gasket.quantity,9);
assert.equal(tape.stockSuggestion.keepRemnants,true);
assert.equal(tape.stockSuggestion.cutsMm.join(','),'1135,1050,535');
const testJob={...job,purchases:[{...tape,vat:0,deduction:0}],workshop:0,assembly:0,vat:0,shared:0,labor:0,crew:1};
const result=finance.result(testJob);
near(result.materials,2.72*19.80);
near(result.remnantValue,2.28*19.80);
testJob.purchases[0].stockSuggestion.keepRemnants=false;
near(finance.result(testJob).materials,99);
const reel={id:'warehouse',stockType:'led',material:tape.catalogId,qty:1,width:500,height:1,origin:'warehouse',unitEconomic:8};
const fragment=f.magazyn.prepareUse(reel,tape,0.3);
assert.equal(fragment.remaining,200);
near(fragment.lot.economic,4.8);
const issued={...testJob.purchases[0],stockLots:[fragment.lot],stockSuggestion:{...tape.stockSuggestion,keepRemnants:true}};
assert.equal(f.magazyn.remainingLengthOrder(issued),5);
near(finance.result({...testJob,purchases:[issued]},true).materials,4.8+2.42*19.80);
assert.throws(()=>f.magazyn.prepareUse({...reel,material:profile.catalogId},profile,0.3),/nie pasuje/);
assert.equal(snap.lines.accessories[0].stockSuggestion.keepRemnants,true);
// The same selected supplier drives the price preview and the saved row.
const modal=f.priceModalContext,prices=modal.priceModalHardwareSupplierPrices;
const supplierRow=catalog.find(t=>t.id==='hw_realization_profile_3m');
assert.equal(supplierRow.manufacturer,'Bez marki');
prices.setItems(supplierRow);
prices.applyPackPrice(3000,29.97);
near(prices.getSelectedPrice().catalogPriceGross,9.99);
near(prices.getItems().find(item=>item.useForQuote).catalogPriceGross,9.99);
near(supplierRow.catalogPriceGross,10.98);
prices.applyPackPrice(5000,99);
near(prices.getSelectedPrice().catalogPriceGross,19.8);
console.log('PASS length planning, shared material cuts, catalog, time and labour');
