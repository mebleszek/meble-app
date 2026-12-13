'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

module.exports=function testOwnerFinance(){
  const window={FC:{}};
  vm.runInNewContext(fs.readFileSync('js/app/settings/company-finance.js','utf8'),{window});
  vm.runInNewContext(fs.readFileSync('js/app/settings/company-capacity.js','utf8'),{window});
  const f=window.FC.companyFinance;
  const team=f.options(2026).workers;
  assert.deepEqual(Array.from(team,w=>[w.name,w.fte,w.netHourly]),[['Monter','100','33'],['Pomocnik','100','29']]);
  assert.equal(f.workerCost(team[0],2026),9176.19);
  assert.equal(f.workerCost(team[1],2026),7993.24);
  assert.equal(f.workerCost({...team[0],netHourly:'1'},2026),5790.28);
  assert.equal(f.workerCost({...team[0],otherPay:'100'},2026),9276.19);
  assert.equal(f.workerCost({...team[0],netHourly:''},2026),null);
  assert.equal(f.workerCost(team[0],2027),null);
  assert.equal(f.options(2027).workers.length,0);
  const saved=new Map();
  window.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
  vm.runInNewContext(fs.readFileSync('js/app/shared/data-backup-hash.js','utf8'),{window});
  vm.runInNewContext(fs.readFileSync('js/app/settings/business-costs-store.js','utf8'),{window});
  const store=window.FC.businessCosts;
  const starting=store.read();
  const expected=[
    ['cost_01','4000',null],['cost_02','','1200'],['cost_03','','1500'],
    ['cost_04','','100'],['cost_06','','200'],['cost_07','','100'],['cost_owner_budget','500',null]
  ];
  function checkFactory(costs){
    const populated=costs.rows.filter(row=>row.amountNet || row.amountGrossBudget);
    assert.deepEqual(Array.from(populated,row=>[row.id,row.amountNet,row.amountGrossBudget??null]),expected);
    assert.ok(populated.every(row=>row.billingPeriod==='monthly' && row.active));
    assert.equal(populated[0].vatRate,0);
    assert.equal(store.monthlyTotals(costs).gross,7600);
    assert.equal(store.monthlyTotals(costs).netIncomplete,true);
    assert.equal(f.calculate(costs).overhead,7600);
  }
  const previous={...starting,rows:starting.rows.filter(r=>r.id!=='cost_owner_budget')};
  assert.equal(store.withOwnerBudget(previous).rows.length,previous.rows.length+1);
  assert.equal(f.calculate(previous).overhead,7600);
  assert.equal(store.withOwnerBudget({...previous,finance:{ownerBudgetReviewed:true}}).rows.length,previous.rows.length);
  const own={...previous,rows:[...previous.rows,{...starting.rows.at(-1),id:'custom',name:'ZUS szefa',amountNet:'499'}]};
  assert.equal(f.calculate(own).overhead,7599);
  checkFactory(starting);
  starting.rows[1].amountGrossBudget='1250';
  starting.rows[3].amountGrossBudget='';
  assert.ok(store.write(starting));
  assert.equal(store.monthlyTotals(store.read()).gross,7550);
  assert.equal(store.read().rows[3].amountGrossBudget,'');
  checkFactory(store.normalizeCosts(store.DEFAULT_BUSINESS_COSTS));
  checkFactory(store.reset());
  checkFactory(store.read());
  const split=store.read();
  const monthly=[1100,210,320,43,null,54,65];
  for(const [index,amount] of monthly.entries()){
    if(amount===null)continue;
    if(index===0)Object.assign(split.rows[index],{amountNet:String(amount),vatRate:0});
    else split.rows[index].amountGrossBudget=String(amount);
  }
  assert.ok(store.write(split));
  const edited=store.read();
  assert.equal(store.monthlyTotals(edited).filled,7);
  assert.equal(store.monthlyTotals(edited).gross,2292);
  assert.equal(f.calculate(edited).overhead,2292);
  edited.rows[1].amountGrossBudget='240';
  assert.ok(store.write(edited));
  assert.equal(store.monthlyTotals(store.read()).gross,2322);
  assert.equal(f.calculate(store.read()).overhead,2322);
  assert.equal(store.read().rows[2].amountGrossBudget,'320');
  const near=(a,b)=>{assert.equal(typeof a,'number');assert.ok(Math.abs(a-b)<0.00001,a+' != '+b);};
  vm.runInNewContext(fs.readFileSync('js/app/settings/company-profile-store.js','utf8'),{window});
  const vehicles=window.FC.companyProfile;
  const [van,car]=vehicles.defaultVehicles();
  near(vehicles.vehicleBudget(car,{deduction:0},[]).gross,1.68);
  near(vehicles.vehicleBudget(van,{deduction:0},[]).gross,1.375);
  near(vehicles.vehicleBudget({...van,multiplier:2},{deduction:0},[]).upkeep,0.675);
  assert.match(vehicles.vehicleBudget({...van,km:''},{deduction:0},[]).error,/przebieg/);
  const periods=store.consumableMonths();
  const amended={...van,maintenance:[{name:'Serwis',gross:1200,vat:23,months:[{period:periods[0],gross:0,vat:23}]}]};
  near(vehicles.vehicleBudget(amended,{deduction:50},periods).gross,0.755);
  const fleetProfile=vehicles.normalizeProfile({transport:{vehicles:[van,car],vehicleDefaults:{survey:'car',delivery:'van'}}});
  near(vehicles.vehicleRate(fleetProfile,'survey',null,{deduction:0}).gross,1.68);
  near(vehicles.vehicleRate(fleetProfile,'survey','van',{deduction:0}).gross,1.375);
  assert.equal(f.annualHours(2026),2008);
  assert.equal(f.annualHours(2025),1992);
  assert.equal(f.annualHours(2024),null);
  const annual={name:'Polisa',category:'Warsztat',active:true,amountNet:'2400',vatRate:0,billingPeriod:'yearly'};
  const costs={rows:[annual,{...annual,allocation:'job'},{...annual,allocation:'payroll'},{...annual,allocation:'vehicle'}],finance:{
    ...f.options(2026),overheadConfirmed:true,vat:'23',margin:'20',
    workers:[{name:'Monter',cost:'7000',fte:'100',absence:'208',productive:'80'}]
  }};
  const rates=f.calculate(costs);
  assert.equal(f.workerCost({payMode:'parts',cost:9000,grossPay:6000,employerCharges:1000,otherPay:0}),7000);
  assert.equal(f.workerCost({payMode:'parts',grossPay:6000}),null);
  near(rates.hours,120);near(rates.paidHours,2008/12);near(rates.overhead,200);near(rates.floor,60);near(rates.target,92.25);
  assert.equal(f.calculate({...costs,finance:{...costs.finance,overheadConfirmed:false}}).target,null);
  assert.equal(f.purchase('',23,100),null);near(f.purchase(123,23,50),111.5);near(f.purchase(123,23,0),123);
  const quote={id:'a',scope:{selectedRooms:['k']},investor:{id:'i'},commercial:{versionName:'Kuchnia'},totals:{grand:24600},
    financeBasis:{crew:2,labor:40,shared:20,vat:23,buyVat:23,deduction:100},
    schedule:{status:'READY',workshop:{totalMinutes:1200},assembly:{totalMinutes:1440},helperHours:0},
    lines:{materials:[{name:'Blat',qty:1,purchaseGrossTotal:6150,total:7900}]}};
  const job=f.fromQuote(quote);assert.equal(job.purchases[0].plan,6150);
  const fleet=f.fromQuote({...quote,lines:{...quote.lines,quoteRates:[{name:'Transport',qty:1,purchaseGrossTotal:123,purchaseEconomicTotal:115}]}});
  fleet.planConfirmed=true;
  assert.equal(f.result(fleet).other,115);
  fleet.purchases[1].actual='123';
  assert.equal(f.result(fleet,true).other,100);
  assert.equal(f.result(job).profit,null);
  job.planConfirmed=true;const plan=f.result(job);
  near(plan.revenue,20000);near(plan.materials,5000);near(plan.hours,68);near(plan.profit,10920);
  Object.assign(job,{frozen:true,workshopConfirmed:true,purchasesConfirmed:true,revenueConfirmed:true,datesConfirmed:true,closed:'2026-12-10',actualWorkshop:'20'});
  job.days=['01','02','03','04','07','08'].map(day=>({date:'2026-12-'+day,people:'2',hours:'8'}));
  job.purchases[0].actual='6150';const done=f.result(job,true);
  near(done.assembly,96);near(done.profit,8040);assert.equal(done.confirmed,true);
  assert.equal(f.result(job).profit,10920);
  const month={period:'2026-12',payroll:'10000',overhead:'8000',complete:true};
  near(f.monthResult([job],month),-3000);near(f.monthResult([],month),-18000);
  assert.equal(f.monthResult([job],{...month,complete:false}),null);
  job.days[0].team=[{name:'Monter',hourly:50},{name:'Pomocnik',hourly:25}];
  near(f.result(job,true).profit,8080);delete job.days[0].team;
  job.purchases[0].actual='';assert.equal(f.result(job,true).confirmed,false);
  job.days.push({...job.days[0]});assert.equal(f.result(job,true).profit,null);
  const old=f.fromQuote({...quote,financeBasis:undefined});assert.equal(old.labor,'');assert.equal(f.result(old).profit,null);
  const historical={...quote,financeBasis:undefined,totals:{grand:33280.94},
    lines:{materials:[{name:'PCV',qty:1,total:123}],accessories:[]}};
  const original=JSON.stringify(historical);
  const company={...store.normalizeCosts(store.DEFAULT_BUSINESS_COSTS),finance:f.options(2026)};
  const simulated=f.previewBudget(historical,company);
  near(simulated.plan.revenue,33280.94/1.23);
  near(simulated.plan.direct,68*(9176.19+7993.24)/240);near(simulated.plan.shared,68*7600/240);
  near(simulated.plan.materials,123);
  assert.ok(simulated.assumptions.some(x=>x.includes('PCV')));
  assert.equal(JSON.stringify(historical),original);
  const frozen={...historical,financeBasis:{planning:f.planningRates(company)}};
  near(f.previewBudget(frozen,{...company,rows:[]}).plan.profit,simulated.plan.profit);
  assert.equal(f.previewBudget({...historical,lines:{materials:[{qty:1,name:'bez ceny'}]}},company).plan.profit,null);
  const mixed={...job,sales:[{gross:10800,vat:8},{gross:13800,vat:0}]};
  near(f.result(mixed).revenue,23800);mixed.sales[0].gross=100;assert.equal(f.result(mixed).profit,null);
  const vatSettings={...company,finance:{...company.finance,deduction:100}};
  const rent=store.costAmounts(company.rows[0],vatSettings.finance);
  assert.equal(rent.expense,4000);assert.equal(rent.deductible,0);
  const power=store.costAmounts(company.rows[1],vatSettings.finance);
  assert.equal(power.gross,1200);near(power.net,1200/1.23);near(power.expense,power.net);
  near(store.costAmounts({...company.rows[1],deductible:50},vatSettings.finance).expense,1200-power.tax/2);
  assert.equal(store.costAmounts({...company.rows[1],deductible:0},vatSettings.finance).expense,1200);
  assert.equal(store.costAmounts({amountNet:'1200',vatRate:23},vatSettings.finance).gross,1476);
  near(f.calculate(vatSettings).overhead,4500+3100/1.23);
  assert.equal(store.createBlankRow().vatRate,23);
  const source={...quote,meta:{selectedByClient:true},lines:{materials:[
    {name:'Płyta',qty:1,purchaseGrossTotal:6150,purchaseVat:23,total:7900},
    {name:'Okucia',qty:1,purchaseGrossTotal:1230,purchaseVat:23,total:1800},
    {name:'Stara pozycja',qty:1,total:123}
  ]}};
  const prepared=f.prepareJob(source,vatSettings), fingerprint=JSON.stringify(source);
  assert.equal(prepared.frozen,true);assert.equal(prepared.purchases[2].source,'reserve');
  assert.equal(f.prepareJob({...source,meta:{}},vatSettings).frozen,false);
  const service=f.prepareJob({...source,lines:{...source.lines,agdServices:[
    {name:'Zakup zewnętrzny',qty:1,purchaseGrossTotal:246,purchaseVat:23,total:999},
    {name:'Własna usługa',qty:1,total:1476}
  ]}},vatSettings);
  near(f.result(service).other,200);assert.equal(service.purchases.length,4);
  near(f.result(prepared).materials,6123);near(f.result(prepared).profit,9797);
  near(f.previewBudget(source,vatSettings).plan.profit,f.result(prepared).profit);
  assert.equal(f.result(prepared,true).plannedPurchases,3);
  const oldDraft=f.fromQuote(source);oldDraft.purchases[0].actual='0';const savedDraft=JSON.stringify(oldDraft);
  const converted=f.prepareJob(source,vatSettings,oldDraft);assert.equal(JSON.stringify(oldDraft),savedDraft);
  assert.equal(converted.purchases[0].actual,'0');assert.notEqual(f.result(converted).profit,null);
  prepared.purchases[0].actual='0';
  prepared.days=[{date:'2026-12-10',people:2,hours:8}];
  assert.equal(f.result(prepared,true).actualAssembly,false);
  prepared.closed='2026-12-10';
  const partlyActual=f.result(prepared,true);
  near(partlyActual.workshop,20);near(partlyActual.assembly,16);near(partlyActual.materials,1123);
  near(partlyActual.profit,16717);assert.equal(partlyActual.confirmed,false);
  const [a,b]=prepared.purchases.slice(1).map(row=>row.id);
  prepared.invoices=[{id:'bill',name:'Faktura',rows:[a,b],gross:1230,vat:23,deduction:50}];
  const grouped=f.result(prepared,true);
  near(grouped.materials,1115);assert.equal(grouped.plannedPurchases,0);
  assert.equal(grouped.actualPurchases,3);near(grouped.purchaseVAT,115);
  near(f.result(prepared).profit,9797);assert.equal(JSON.stringify(source),fingerprint);
  const completeCompany=f.monthSummary([prepared],{...month,payroll:1000,overhead:500});
  near(completeCompany.profit,17385);assert.equal(completeCompany.confirmed,false);
  prepared.invoices.push({...prepared.invoices[0],id:'duplicate'});
  assert.equal(f.result(prepared,true).profit,null);assert.equal(f.invoiceCoverage(prepared).gaps.length,1);
  const missingDays={...job,days:[],datesConfirmed:true};
  near(f.result(missingDays,true).assembly,48);
  assert.equal(f.result(missingDays,true).actualAssembly,false);
  near(f.result({...missingDays,assemblyNotPerformed:true},true).assembly,0);
  const once={...annual,amountNet:'300',billingPeriod:'once',month:'2026-12'};
  const teamCosts={rows:[annual,once],finance:{...costs.finance,workers:[
    {...costs.finance.workers[0],id:'monter'},
    {id:'freelancer',name:'Dorywczy',employment:'external',hourlyCost:'40',cost:'',fte:'',absence:'',productive:''}
  ],rateCrews:[{rateId:'assembly',workerIds:['monter','freelancer']},{rateId:'helper',workerIds:['freelancer']}]}};
  const budget=f.calculate(teamCosts);
  near(budget.overhead,200);near(budget.payroll,7000);near(budget.hours,120);
  const assembly=f.profileBudget(teamCosts.finance,budget,'assembly');
  near(assembly.floor,(7000/120+40+200/120)*1.23);
  near(assembly.target,assembly.floor/0.8);
  assert.deepEqual(JSON.parse(JSON.stringify(f.monthBudget(teamCosts,'2026-12'))),{payroll:7000,overhead:500});
  assert.deepEqual(JSON.parse(JSON.stringify(f.monthBudget(teamCosts,'2026-11'))),{payroll:7000,overhead:200});
  const rentBaseline={...annual,id:'rent',vatRate:0,billingPeriod:'monthly',amountNet:'4000'};
  const repair={...once,id:'repair',month:'2026-02',amountNet:'900'};
  const changedRent={...rentBaseline,id:'rent-2026-03',seriesId:rentBaseline.id,effectiveFrom:'2026-03',amountNet:'4300'};
  const roster=teamCosts.finance.workers.map(w=>w.employment==='external'?w:{...w,cost:'7700'});
  const historic={rows:[rentBaseline,repair,changedRent],finance:{...teamCosts.finance,staffPeriods:[{period:'2026-03',workers:roster,crew:2}]}};
  for(const [month,overhead,payroll] of [['01',4000,7000],['02',4900,7000],['03',4300,7700],['04',4300,7700]]){
    const actual=f.monthBudget(historic,'2026-'+month);
    assert.equal(actual.overhead,overhead);assert.equal(actual.payroll,payroll);
  }
  const hourly={...f.options(2026).workers[0]};
  assert.equal(f.wageBudget(hourly,2027),null);
  assert.ok(f.wageBudget(hourly,2027,{payrollParameters:[{...f.wageParameters({},2026),year:2027}]}));
  const buyer={...job,id:'job-A',name:'A',closed:'',frozen:true,basisVersion:1,purchaseDeduction:100,
    purchases:[{id:'p1',name:'Płyta',sku:'W1100',unit:'ark.',quantity:2,kind:'material',plan:246,actual:'',vat:23,deduction:100}]};
  const ledger={jobs:[buyer,{...buyer,id:'job-B',name:'B'}]};
  const document={supplier:'Hurtownia',number:'FV-1',date:'2026-03-10',lines:[
    {id:'1',name:'Płyta',sku:'W1100',unit:'ark.',quantity:3,gross:221.4,vat:23,
      assignments:[{jobId:'job-A',purchaseId:'p1',quantity:1},{jobId:'job-B',purchaseId:'p1',quantity:1}]}
  ]};
  const importFile=()=>JSON.stringify({schema:'meble-invoices-1',invoices:[document]});
  const readOnly=JSON.stringify(ledger),accepted=store.prepareInvoiceImport(ledger,importFile());
  assert.equal(JSON.stringify(ledger),readOnly);
  assert.equal(accepted.balance[0].quantity,1);near(accepted.balance[0].gross,73.8);
  near(f.result(accepted.jobs[0]).materials,200);
  near(f.result(accepted.jobs[0],true).materials,160);
  assert.equal(f.result(accepted.jobs[0],true).actualPurchases,1);
  assert.equal(f.result(accepted.jobs[0],true).plannedPurchases,1);
  assert.deepEqual(store.prepareInvoiceImport(accepted,importFile()),accepted);
  document.lines[0].assignments[1].quantity=3;
  assert.throws(()=>store.prepareInvoiceImport(accepted,importFile(),true),/przekracza.*faktur/);
  document.lines[0].assignments[1].quantity=1;document.lines[0].gross=369;
  assert.throws(()=>store.prepareInvoiceImport(accepted,importFile()),/już wpisano/);
  near(f.result(store.prepareInvoiceImport(accepted,importFile(),true).jobs[0],true).materials,200);
  window.FC.storage={getJSON:(_key,fallback)=>saved.has('stock')?JSON.parse(saved.get('stock')):fallback,
    setJSON:(_key,state)=>{saved.set('stock',JSON.stringify(state));return true;}};
  window.FC.catalogSelectors={materialFormat:()=>({width:2800,height:2070}),
    getSheetMaterials:()=>[{id:'white',name:'Płyta testowa',materialType:'laminat',thicknessMm:18}]};
  vm.runInNewContext(fs.readFileSync('js/app/material/magazyn.js','utf8'),{window});
  const stock=window.FC.magazyn;
  const invoice=accepted.invoiceRegister[0],invoiceRow=invoice.lines[0];
  const material={id:'white',symbol:invoiceRow.sku,priceUnit:'sheet',purchasePrice:100,price:160,markupPercent:33,pricingMode:'manual'};
  const catalog={getSheetMaterials:()=>[material],getAccessories:()=>[]};
  const priceChange=store.invoiceCatalogChange(invoice,invoiceRow,catalog);
  assert.equal(priceChange.kind,'materials');near(priceChange.after.purchasePrice,73.8);
  assert.equal(priceChange.after.price,160);assert.equal(priceChange.after.markupPercent,33);
  assert.equal(material.purchasePrice,100);
  assert.equal(store.invoiceCatalogChange(invoice,{...invoiceRow,unit:'mb'},catalog),null);
  const incoming=stock.prepareReceipt(invoice,invoiceRow,{kind:'sheet',material:'white',width:2800,height:2070},100);
  assert.equal(incoming.receipt.quantity,1);near(incoming.receipt.economic,60);
  assert.equal(stock.getAll().sheets.length,0);
  invoiceRow.receipt=incoming.receipt;
  stock.applyUsage([], [incoming.stock]);
  assert.equal(stock.getAll().sheets[0].id,incoming.receipt.stockId);
  near(stock.getAll().sheets[0].unitEconomic,60);
  assert.throws(()=>stock.applyUsage([], [incoming.stock]),/już w magazynie/);
  assert.throws(()=>store.prepareInvoiceImport(accepted,importFile(),true),/przyjęta na magazyn/);
  document.lines[0].gross=invoiceRow.gross;
  const sorted=JSON.parse(window.FC.dataBackupHash.stableStringify(accepted));
  assert.equal(store.prepareInvoiceImport(sorted,importFile()).balance[0].quantity,0);
  const oldSegment={id:'a',material:'aluminium',stockType:'strip',origin:'charged',width:900,height:1,qty:2};
  const lengthPlan=stock.planLengths({catalogId:'aluminium',kind:'strip',required:[1100,1100,1100],purchaseLength:2000,rows:[oldSegment]});
  assert.equal(lengthPlan.count,3);assert.equal(lengthPlan.purchaseLength,6000);
  assert.equal(Array.from(lengthPlan.remnants).join(','),'900,900,900');assert.equal(oldSegment.qty,2);
  const led={...buyer.purchases[0],catalogId:'profile',name:'LED',sku:'P2',quantity:6,unit:'mb',plan:73.80,
    stockSuggestion:{order:4,packs:2,packMm:2000,cutsMm:[1100,1100,1100]}};
  const piece={...oldSegment,material:'profile',stockType:'led',qty:1};
  assert.throws(()=>stock.prepareUse(piece,led,0.9),/nie pasuje/);
  const ledLot=stock.prepareUse({...piece,width:1200},led,1.1);
  assert.equal(ledLot.remaining,100);
  const withStock={...buyer,purchases:[{...led,stockLots:[ledLot.lot]}]};
  near(f.result(withStock).materials,60);near(f.result(withStock,true).materials,40);
  const orderLed=quantity=>JSON.stringify({schema:'meble-invoices-1',invoices:[{...document,lines:[
    {id:'led',sku:'P2',name:'LED',quantity,unit:'mb',gross:49.20,vat:23,assignments:[{jobId:buyer.id,purchaseId:'p1',quantity}]}]}]});
  const afterLed=store.prepareInvoiceImport({jobs:[withStock]},orderLed(4)).jobs[0];
  near(f.result(afterLed,true).materials,40);assert.equal(f.result(afterLed,true).plannedPurchases,0);
  assert.throws(()=>store.prepareInvoiceImport({jobs:[withStock]},orderLed(4.5)),/rozchodzie LED/);
  const half={id:'half',material:'white',stockType:'sheet',origin:'charged',width:2800,height:1035,qty:1};
  stock.saveAll({sheets:[half,oldSegment]});
  const plannedSheet={...buyer.purchases[0],catalogId:'white',quantity:0.5,plan:123};
  const receipt=stock.prepareUse(stock.getAll().sheets[0],plannedSheet,1);
  near(receipt.lot.quantity,0.5);assert.equal(receipt.lot.economic,0);assert.equal(stock.getAll().sheets[0].qty,1);
  const booked={...buyer,purchases:[{...plannedSheet,stockLots:[receipt.lot]}]};
  assert.equal(f.result(booked,true).materials,0);assert.equal(f.result(booked).materials,100);
  stock.applyUsage([receipt]);assert.equal(stock.getAll().sheets[0].qty,0);
  assert.throws(()=>stock.applyUsage([receipt]),/zmienił się/);
  const planWithCrew=f.prepareJob({...quote,financeBasis:{...quote.financeBasis,planning:f.planningRates(teamCosts)},
    schedule:{...quote.schedule,helperHours:2,profileMinutes:[{stage:'workshop',code:'specialist_cutting',minutes:20}]},
    lines:{quoteRates:[{name:'Cięcie w hurtowni',qty:1,purchaseGrossTotal:123,purchaseVat:23,total:200,laborDefinitionId:'realization_supplier_cut'}]}},teamCosts);
  const priced=f.result(planWithCrew);
  near(priced.workshop,20+1/3);near(priced.assembly,50);near(priced.external,26*40);near(priced.other,100);
  planWithCrew.closed='2026-12-10';
  planWithCrew.frozen=true;
  planWithCrew.days=[{date:'2026-12-10',people:2,hours:8}];
  const performed=f.result(planWithCrew,true);
  near(performed.external,400);near(performed.siteHours,16);near(performed.helperHours,2);
  assert.equal(f.result({...afterLed,labor:''},true).purchasesComplete,true);
  assert.equal(f.result({...job,actualGross:'',gross:''},true).revenueMeasured,false);
  assert.equal(f.result({...job,actualGross:0},true).revenueMeasured,true);
  near(f.monthSummary([planWithCrew],month).profit,20000-100-400-18000);
  assert.equal(f.result({...planWithCrew,actualHelper:'0'},true).external,320);
  const stages={...job,crew:2,workshop:10,assembly:8,labor:40,shared:20,helper:0,days:[],actualWorkshop:'',
    separateStages:true,stages:[{kind:'design',group:'workshop',hours:2,actual:0},{kind:'carrying',group:'assembly',hours:1,actual:2}]};
  near(f.result(stages).hours,26);
  near(f.result(stages,true).hours,26);
  near(f.result(stages,true).workshop,8);
  near(f.result(stages,true).assembly,18);
  assert.equal(f.result(stages,true).stagesMeasured,2);
  near(f.result({...stages,actualWorkshop:6},true).workshop,6);
  const stageJob={...stages,stages:[{kind:'other',name:'Dopasowanie przy oknie',group:'workshop',hours:0,
    actual:2,actualPeople:2,actualCost:150,external:true}]};
  near(f.result(stageJob,true).workshop,14);
  near(f.result(stageJob,true).external,150);
  near(f.result(stageJob,true).shared,f.result(stageJob).shared);
  assert.ok(priced.profit!==performed.profit);
  const inventory=store.equipmentItems({});
  assert.equal(inventory.length,74);assert.ok(inventory.every(row=>!row.owned&&row.renewGross===''));
  const saw={...inventory[0],owned:true,years:10,renewGross:44280,resaleGross:7380,serviceGross:1476};
  near(store.equipmentAmounts(saw,{deduction:100},'2026-12').reserve,250);
  near(store.equipmentAmounts(saw,{deduction:100},'2026-12').expense,350);
  near(store.equipmentAmounts({...saw,months:[{period:'2026-12',gross:246,vat:23}]},{deduction:100},'2026-12').expense,450);
  const withEquipment={...teamCosts,finance:{...teamCosts.finance,deduction:100},equipment:[saw]};
  assert.equal(f.monthBudget(withEquipment,'2026-11').overhead,550);
  assert.equal(f.monthBudget({...withEquipment,equipment:[{...saw,renewGross:''}]},'2026-11').overhead,'');
  assert.equal(f.monthBudget({...withEquipment,equipment:[{...saw,owned:false}]},'2026-11').overhead,200);
  const purchaseMonth=store.consumableMonths()[0];
  const tape={...annual,amountGrossBudget:'1476',vatRate:23,month:purchaseMonth,billingPeriod:'once',rollup:'consumables',costType:'variable'};
  const withTape={...teamCosts,finance:{...teamCosts.finance,deduction:100},rows:[annual,tape]};
  near(f.calculate(withTape).overhead,300);
  assert.equal(f.monthBudget(withTape,purchaseMonth).overhead,1400);
  const person={hours:40,productivity:1,workshop:true,assembly:true};
  const crew=[person,person],placed=[{workshop:8,assembly:4,net:2500,purchases:1000},{workshop:24,assembly:0,net:5000,purchases:2000}];
  const base=f.simulateCapacity({workers:crew,jobs:placed,days:2,machineHours:8});
  const parallel=f.simulateCapacity({workers:[...crew,{...person,assembly:false}],jobs:placed,days:2,machineHours:8,stations:2});
  assert.equal(base.finished,1);
  // Day 2 starts with 4 h of installation. Only the third person can produce then.
  assert.equal(parallel.finished,1);near(parallel.workshop,28);assert.equal(parallel.daysWithOverlap,1);
  const twoStations=f.simulateCapacity({workers:[...crew,...crew],jobs:placed,days:2,machineHours:8,stations:2});
  assert.equal(twoStations.finished,2);near(twoStations.workshop,32);assert.equal(twoStations.daysWithOverlap,1);
  assert.equal(f.simulateCapacity({workers:[person],jobs:placed.slice(0,1),days:20}).revenue,0);
  assert.equal(f.simulateCapacity({workers:crew,jobs:[],days:20}).revenue,0);
  const simultaneous={workers:Array.from({length:4},()=>({...person,hours:8})),
    jobs:Array.from({length:2},()=>({workshop:0,assembly:8,net:2500,purchases:1000})),days:1};
  assert.equal(f.simulateCapacity(simultaneous).finished,1);
  assert.equal(f.simulateCapacity({...simultaneous,assemblyTeams:2}).finished,2);
  assert.equal(f.simulateCapacity({...simultaneous,assemblyTeams:0}).revenue,0);
  const oneSite={...simultaneous,assemblyTeams:2,jobs:[{...simultaneous.jobs[0],assembly:16}]};
  const singleDay=f.simulateCapacity(oneSite);
  near(singleDay.mounting,8);assert.equal(singleDay.finished,0);assert.equal(singleDay.revenue,0);
  assert.equal(f.simulateCapacity({...oneSite,days:2,workers:oneSite.workers.map(w=>({...w,hours:16}))}).finished,1);
  assert.equal(f.simulateCapacity({...simultaneous,workers:simultaneous.workers.map(w=>({...w,hours:4})),assemblyTeams:2}).finished,0);
  assert.equal(f.simulateCapacity({...simultaneous,jobs:simultaneous.jobs.map(j=>({...j,availableDay:1}))}).finished,0);
  assert.throws(()=>f.simulateCapacity({...simultaneous,days:99}),/CAPACITY/);
  console.log('Owner finance: calendar, capacity, gross rates, mixed VAT, incomplete inputs, frozen plan and actual dated crew days OK');
};
