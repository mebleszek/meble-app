#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function load(ctx, rel){ vm.runInContext(read(rel), ctx, { filename:rel }); }
function assert(cond, msg, details){
  if(!cond){
    console.error('FAIL labor-appliance-separate-automats-smoke:', msg);
    if(details !== undefined){ try{ console.error(JSON.stringify(details, null, 2)); }catch(_){ console.error(details); } }
    process.exit(1);
  }
}
function clone(v){ return JSON.parse(JSON.stringify(v)); }
function slug(value){ return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'x'; }

const projectData = {
  kuchnia:{ cabinets:[
    { id:'cab_dishwasher', type:'stojąca', subType:'zmywarkowa', frontCount:1, width:60, height:82, depth:56, details:{ applianceMountingMode:'mount' } },
    { id:'cab_oven', type:'stojąca', subType:'piekarnikowa', width:60, height:82, depth:56, details:{ applianceMountingMode:'mount' } },
    { id:'cab_fridge_no_mount', type:'stojąca', subType:'lodowkowa', width:60, height:220, depth:58, details:{ fridgeOption:'zabudowa', applianceMountingMode:'none' } },
    { id:'cab_hood', type:'wisząca', subType:'okap', width:60, height:72, depth:35, details:{ applianceMountingMode:'mount' } },
  ] }
};
const FC = {
  utils:{ clone, slug },
  wycenaCoreUtils:{ slug },
  wycenaCoreSource:{
    project:()=> projectData,
    roomLabel:(id)=> id === 'kuchnia' ? 'Kuchnia' : String(id || ''),
    selectedCabinets:(rooms)=> (Array.isArray(rooms) ? rooms : []).flatMap((roomId)=> (projectData[roomId] && projectData[roomId].cabinets || []).map((cabinet)=> ({ roomId, roomLabel:'Kuchnia', cabinet })))
  },
  wycenaCoreSelection:{ normalizeQuoteSelection:(v)=> v || {} },
  wycenaCoreOffer:{},
  wycenaCoreCatalog:{ servicePriceLookup:()=> null },
  frontHardware:{ getCabinetFrontCutListForMaterials:(room,c)=> {
    const qty=c.subType==='zmywarkowa'?1:c.subType==='lodowkowa'&&c.details.fridgeOption==='zabudowa'?Number(c.details.fridgeFrontCount||2):0;
    return qty?[{name:'Front',qty}]:[];
  } },
  cabinetHardwareRequirements:{ getHingeRequirementsWithQty:()=> [],needsFridgeFurnitureHinges:c=>c.details.requiresFurnitureHinges===true },
  cabinetDrawerRequirements:{ getDrawerRequirementsWithQty:()=> [] },
};
const ctx = { window:{ FC, projectData }, FC, projectData, console, JSON, String, Number, Array, Object, Set, Map, Math };
ctx.globalThis = ctx.window;
vm.createContext(ctx);
[
  'js/app/pricing/labor-appliance-rules.js',
  'js/app/pricing/labor-catalog-definitions.js',
  'js/app/pricing/labor-catalog.js',
  'js/app/pricing/work-quantity-sources.js',
  'js/app/pricing/work-quantity-facts.js',
].forEach((file)=> load(ctx, file));
const defs = FC.laborCatalog.DEFAULT_HOURLY_RATES.concat(FC.laborCatalog.DEFAULT_LABOR_DEFINITIONS).map(clone);
FC.catalogSelectors = { getQuoteRates:()=> defs };
load(ctx, 'js/app/wycena/wycena-core-lines.js');
load(ctx, 'js/app/wycena/wycena-core-labor.js');

const ids = defs.map((row)=> String(row.id || ''));
['dishwasher_mount','fridge_mount','oven_mount','hob_mount','hood_under_cabinet_mount','hood_chimney_mount','microwave_mount','washer_mount','dryer_mount','coffee_machine_mount','warming_drawer_mount'].forEach((id)=> assert(ids.includes(id), `brak osobnego automatu AGD ${id}`, ids));
const sourceCodes = FC.workQuantitySources.list().map((row)=> row.code);
['appliance.dishwasher.count','appliance.fridge.count','appliance.oven.count','appliance.hob.count','appliance.hood_under_cabinet.count','appliance.hood_chimney.count','appliance.microwave.count','appliance.washer.count','appliance.dryer.count','appliance.coffee_machine.count','appliance.warming_drawer.count'].forEach((code)=> assert(sourceCodes.includes(code), `brak źródła ilości ${code}`, sourceCodes));

const agd = FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']);
assert(agd.length === 8, 'AGD z włączonym montażem ma dać osiem etapów, lodówka bez montażu ma być pominięta', agd);
['pdf_dishwasher_unpack','pdf_hood_unpack','pdf_dishwasher_place','pdf_dishwasher_front_prepare','pdf_dishwasher_front_mount','pdf_oven_prepare','pdf_oven_mount','hood_under_cabinet_mount'].forEach((id)=> assert(agd.some((row)=> row.laborCode === id && row.sourceRole === 'appliance-labor' && Number(row.total) > 0), `brak wyceny z automatu ${id}`, agd));
assert(!agd.some((row)=> /fridge_mount/.test(String(row.laborCode || ''))), 'lodówka z Bez montażu nie może tworzyć automatu AGD', agd);
assert(agd.every((row)=> /^(appliance\.[a-z_]+\.count|labor\.agd\.[a-z_]+)$/.test(String(row.quantitySource || ''))), 'każda linia AGD musi mieć osobne źródło ilości', agd);
assert(agd.every((row)=> /Automat AGD:/.test(String(row.note || ''))), 'linie AGD mają pokazywać kod techniczny automatu w audycie', agd);

const factDishwasher = FC.workQuantityFacts.getCabinetFact('kuchnia', projectData.kuchnia.cabinets[0], 'appliance.dishwasher.count');
const factOvenOnDishwasher = FC.workQuantityFacts.getCabinetFact('kuchnia', projectData.kuchnia.cabinets[0], 'appliance.oven.count');
const factFridgeNoMount = FC.workQuantityFacts.getCabinetFact('kuchnia', projectData.kuchnia.cabinets[2], 'appliance.fridge.count');
assert(Number(factDishwasher.value) === 1, 'zmywarka z montażem daje appliance.dishwasher.count = 1', factDishwasher);
assert(Number(factOvenOnDishwasher.value) === 0, 'zmywarka nie może uruchamiać automatu piekarnika', factOvenOnDishwasher);
assert(Number(factFridgeNoMount.value) === 0, 'lodówka bez montażu daje appliance.fridge.count = 0', factFridgeNoMount);

const labor = FC.wycenaCoreLabor.collectCabinetLabor(['kuchnia']);
const laborDetails = labor.flatMap((row)=> row.details || []);
assert(!laborDetails.some((row)=> ['dishwasher_mount','fridge_mount','oven_mount','hob_mount','hood_under_cabinet_mount','hood_chimney_mount','microwave_mount','washer_mount','dryer_mount','coffee_machine_mount','warming_drawer_mount'].includes(String(row.key || row.name || '')) || /^(appliance\.|labor\.agd\.)/.test(String(row.quantitySource || ''))), 'osobne automaty AGD nie mogą dublować się w Robocizna szafek', laborDetails);

load(ctx,'js/app/cabinet/oven-module.js');
const tower={id:'tower',type:'moduł',subType:'piekarnikowa',width:60,height:120,depth:55,frontCount:1,
  details:{ovenModule:{cover:'door',appliances:[{kind:'microwave',heightMm:380},{kind:'tall',heightMm:600}]}}};
projectData.kuchnia.cabinets.push(tower);
const towerRows=()=>FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']).filter(row=>row.sourceId===tower.id);
const two=towerRows();
assert(two.length===4&&new Set(two.map(row=>row.laborCode)).size===4,'Moduł ma po jednym przygotowaniu i montażu każdego urządzenia',two);
assert(FC.workQuantityFacts.getCabinetFact('kuchnia',tower,'appliance.count').value===2,'Ilość AGD odczytana z faktycznej konfiguracji modułu');
tower.details.ovenModule.appliances.pop();
assert(towerRows().length===2&&towerRows().every(row=>row.laborCode.includes('microwave')),'Sama mikrofala nie uruchamia montażu piekarnika');
tower.details.applianceMountingMode='none';
assert(towerRows().length===0,'Wyłączenie montażu obejmuje wszystkie urządzenia w module');

const probe={id:'manual',type:'stojąca',width:60,height:200,depth:60};
projectData.kuchnia.cabinets=[probe];
for(const [subType,details,minutes] of [
  ['lodowkowa',{fridgeOption:'wolnostojaca'},30],
  ['lodowkowa',{fridgeOption:'zabudowa',fridgeFrontCount:1},105],
  ['lodowkowa',{fridgeOption:'zabudowa',fridgeFrontCount:2},135],
  ['lodowkowa',{fridgeOption:'zabudowa',fridgeFrontCount:2,requiresFurnitureHinges:true},75],
  ['zmywarkowa',{},90],['plyta',{},35],['okap',{},35],['okap_kominowy',{},35],
  ['okap',{hoodVariant:'z_szufladka'},50],['okap_teleskopowy',{},50],
  ['mikrofalowka',{},35],['piekarnikowa',{},30]
]){
  Object.assign(probe,{subType,details});
  const rows=FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']);
  assert(rows.every(r=>r.rateType==='assembly'&&r.multiplier===1),'Czynności według stawki montażowej bez mnożnika',rows);
  assert(Math.abs(rows.reduce((acc,r)=>acc+r.hours*60,0)-minutes)<1e-6,'Sprawdź minuty: '+subType,rows);
  FC.laborApplianceRules.setMountingMode(probe,'none');
  assert(!FC.wycenaCoreLines.collectBuiltInAppliances(['kuchnia']).length,'Nie naliczaj po wyłączeniu montażu '+subType);
}

{
  const {FC:f,s}=require('./project-navigation-blockers-smoke').fixture();
  const id='room_k';const room=s.projectData[id]={cabinets:[],fronts:[],sets:[],settings:{legHeight:10,bottomHeight:82}};
  const c={id:'equipment',type:'stojąca',subType:'lodowkowa',openingSystem:'uchwyt klienta',width:60,height:200,depth:56,frontCount:2,
  backMaterial:'HDF 3mm biała',bodyColor:'laminat',frontMaterial:'laminat',details:{fridgeOption:'zabudowa',fridgeFrontCount:'2',requiresFurnitureHinges:true,kitchen:{hinges:'gtv'}}};room.cabinets=[c];

  const installed=()=>f.wycenaCoreLines.collectAccessories([id]).filter(r=>r.hardwareRequirement?.kind==='hinge');
  const hinges=installed();
  assert(hinges.length===1&&hinges[0].resolvedHardwareItemId==='hw_seed_blum_91k9550_194k6100_fridge_overlay'&&hinges[0].qty===5&&hinges[0].total>0,'Blum MODUL z prowadnikiem na każdy zawias',hinges);
  const fact=key=>f.workQuantityFacts.getCabinetFact(room,c,key).value;
  assert(fact('hinge.drill_count')===5&&fact('hinge.fitting_count')===10,'Suwak, nawierty i prowadniki');
  c.details.requiresFurnitureHinges=false;
  assert(installed().length===0&&fact('labor.agd.fridge_fronts')===2&&!fact('hinge.drill_count'),'Nożycowa bez zawiasów i wiercenia puszek');
  c.details.fridgeOption='wolnostojaca';
  assert(!f.cabinetCutlist.getCabinetCutList(c,id).length&&!f.carryingLogistics.evaluateCabinet(id,c),'Bez szafy nie powstają formatki ani wnoszenie');
  c.subType='zmywarkowa';c.height=82;c.frontCount=1;
  const parts=f.cabinetCutlist.getCabinetCutList(c,id);
  assert(parts.length===1&&parts[0].name==='Front'&&parts[0].qty===1&&fact('opening.handle_count')===1,'Zmywarka zachowuje front i pracę przy uchwycie');
  assert(!fact('cabinet.count')&&!fact('labor.site.cabinet')&&!fact('leg.count')&&!f.wycenaCoreLabor.collectCarryingLines([id]).length,'Zmywarka bez korpusu, nóg i wnoszenia');
}

console.log('OK labor-appliance-separate-automats smoke');
console.log(' - AGD ma osobne techniczne automaty i źródła ilości');
console.log(' - Montaż AGD liczy się z cennika robocizny/stawki wyceny, bez wspólnego appliance_mount');
console.log(' - Bez montażu nie tworzy linii, a automaty AGD nie dublują Robocizny szafek');
