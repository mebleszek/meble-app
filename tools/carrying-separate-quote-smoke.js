#!/usr/bin/env node
const fs = require('fs');
const vm = require('vm');
const path = require('path');
function read(file){ return fs.readFileSync(path.join(process.cwd(), file), 'utf8'); }
function assert(condition, message, data){ if(!condition){ throw new Error(message + (data ? '\n' + JSON.stringify(data, null, 2) : '')); } }
function near(a,b,msg){ if(Math.abs(Number(a)-Number(b)) > 0.001) throw new Error(`${msg}: ${a} !== ${b}`); }

const registerSrc = read('js/app/quote/quote-calculation-register.js');
const snapshotSrc = read('js/app/quote/quote-snapshot.js');
const preview = read('js/app/wycena/wycena-tab-preview.js');
const details = read('js/app/wycena/wycena-summary-details-modal.js');
const core = read('js/app/wycena/wycena-core.js');
const labor = read('js/app/wycena/wycena-core-labor.js');

assert(registerSrc.includes("carrying:'Wnoszenie mebli'"), 'Rejestr musi mieć osobną sekcję Wnoszenie mebli');
assert(preview.includes('costSections(') && details.includes('costSections(') && details.includes('logisticsGroup'), 'Podsumowanie i szczegóły WYCENY korzystają ze wspólnego podziału logistyki');
assert(core.includes('carryingLines') && core.includes('collectCarryingLines'), 'Core WYCENY musi zbierać carryingLines');
assert(labor.includes('function collectCarryingLines') && !labor.includes('addCarryingLabor(components, entry, defs, rates, volumeM3);\n    addGenericQuantitySourceLabor'), 'Wnoszenie nie może być dopisane do robocizny szafek');

const sandbox = { console, window:{}, globalThis:null };
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
sandbox.FC = { utils:{ clone:(v)=> JSON.parse(JSON.stringify(v)) }, wycenaCoreUtils:{ slug:(v)=> String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') } };
vm.createContext(sandbox);
vm.runInContext(registerSrc, sandbox, { filename:'quote-calculation-register.js' });
const reg = sandbox.FC.quoteCalculationRegister.buildRegister({
  labor:[{ name:'Szafka #1', details:[{ name:'Montaż frontu', category:'Elementy szafki', quantity:1, unit:'szt.', total:100, hours:1, hourlyRate:100, sourceRole:'front-labor' }] }],
  carrying:[{ name:'Wnoszenie — szafka #1', details:[{ name:'Wnoszenie korpusu', category:'Wnoszenie mebli', quantity:2, unit:'poziom', total:50, hours:0.5, hourlyRate:100, sourceRole:'carrying-labor', quantitySource:'carrying.floor_units' }] }],
  quoteRates:[
    {name:'Załadunek i rozładunek korpusów',sourceId:'labor_delivery_loading',qty:1,total:20.125},
    {name:'Dojazd',sourceRole:'transport-travel-time',trips:5,qty:2.5,unit:'h',total:90},
    {name:'Kilometry',sourceRole:'transport-distance',trips:5,qty:20,quantity:0,unit:'km',unitPrice:0.65,total:13},
    {name:'Pakowanie',sourceId:'realization_wrap',qty:1,total:10.125},
  ],
}, {});
near(reg.totals.labor, 100, 'Robocizna szafek bez wnoszenia');
near(reg.totals.carrying, 50, 'Wnoszenie osobno');
near(reg.totals.subtotal, 283.25, 'Subtotal zawiera wszystkie osobne koszty');
assert(reg.lines.some((row)=> row.section === 'carrying'), 'Rejestr musi zawierać linię section=carrying');
assert(!reg.lines.some((row)=> row.section === 'labor' && /Wnoszenie/i.test(row.name)), 'Wnoszenie nie może być w sekcji labor');
const api=sandbox.FC.quoteCalculationRegister;
const parts=Object.fromEntries(api.costSections(reg).map(([,sum,key])=>[key,sum]));
near(parts.logistics,173.13,'Logistyka łączy przebieg, czas, załadunek i wnoszenie');
near(parts.quoteRates,10.12,'Pakowanie pozostaje w usługach dodatkowych bez różnicy w sumie');
near(Object.values(parts).reduce((sum,value)=>sum+value,0),reg.totals.subtotal,'Podział zachowuje grosze zapisanej sumy');
assert(reg.lines.filter(row=>api.logisticsGroup(row)).length===4,'Każdy z czterech składników trafia do logistyki dokładnie raz');
assert(api.logisticsRoute(reg.lines.find(row=>row.unit==='km'))==='Kursy: 5 × 4 km = 20 km','Przebieg pokazuje kursy z zapisanej oferty');
assert(api.describeSavedCalculation(reg.lines.find(row=>row.unit==='km')).includes('0,65 zł/km) = 13,00 zł'),'Do kosztu dostawy można odtworzyć działanie z zamrożonej pozycji');
assert(api.logisticsRoute(reg.lines.find(row=>row.unit==='h'))==='Kursy: 5 × 30 min = 150 min','Czas pokazuje kursy z zapisanej oferty');

vm.runInContext(snapshotSrc, sandbox, { filename:'quote-snapshot.js' });
const totals = sandbox.FC.quoteSnapshot.computeTotals({}, { materials:[], accessories:[], agdServices:[], quoteRates:[], labor:[{ total:100 }], carrying:[{ total:50 }] }, {});
near(totals.labor, 100, 'Snapshot labor');
near(totals.carrying, 50, 'Snapshot carrying');
near(totals.subtotal, 150, 'Snapshot subtotal');
console.log('carrying-separate-quote-smoke OK');
