#!/usr/bin/env node
'use strict';
// Actual component DOM/CSS in disposable Chromium profiles. No login, Firebase or owner storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..');
const http=require('node:http');
const css=fs.readdirSync(path.join(root,'css')).filter(name=>name.endsWith('.css')).map(name=>fs.readFileSync(path.join(root,'css',name),'utf8')).join('\n');
const js=['pricing/labor-catalog-definitions','pricing/labor-catalog','cabinet/cabinet-modal-labor','material/price-modal-list','quote/quote-calculation-register','wycena/wycena-summary-details-modal','ui/session-diagnostics-readonly','ui/session-diagnostics',
 'ui/panel-box','investor/realization-settings','wycena/realization-visit-view','material/length-planner','pricing/realization-quote','ui/drawing-editor-controls','ui/drawing-surface-fixtures','ui/drawing-surface-controls','ui/realization-drawing-view','rozrys/rozrys-accordion','wycena/wycena-tab-editor',
 'settings/company-profile-store','settings/business-costs-store','settings/company-finance','settings/company-capacity','material/magazyn','ui/data-settings-dom','ui/company-finance-view','ui/finance-jobs-view','ui/data-settings-business-costs-view','ui/data-settings-company-view'].map(name=>fs.readFileSync(path.join(root,'js/app',name+'.js'),'utf8')).join('\n');
async function checkInvoicePreview(){
  const FC=window.FC, host=document.getElementById('component');
  host.replaceChildren();
  const sample={id:'synthetic-accept',name:'Kuchnia testowa',investorId:'private-id',rooms:['r'],frozen:true,basisVersion:1,
    gross:2460,vat:23,labor:40,shared:20,crew:2,workshop:10,assembly:4,helper:0,days:[],sales:[],purchaseDeduction:100,
    purchases:[{id:'p1',name:'Płyta',catalogId:'white',sku:'W1100',unit:'ark.',quantity:2,kind:'material',plan:246,actual:'',vat:23,deduction:100}]};
  const storage=FC.storage,selectors=FC.catalogSelectors;
  let stock={sheets:[{id:'stock-board',material:'white',stockType:'sheet',width:2800,height:2070,origin:'charged',qty:1}]};
  FC.storage={getJSON:()=>structuredClone(stock),setJSON:(_key,newValue)=>{stock=structuredClone(newValue);return true;}};
  FC.catalogSelectors={...selectors,getSheetMaterials:()=>[{id:'white',symbol:'W1100',name:'Płyta',
    materialType:'laminat',sheetWidthMm:2800,sheetHeightMm:2070}]};
  const data={jobs:[sample],finance:FC.companyFinance.options(2026)};
  data.finance.deduction=100;
  const draw=()=>{host.replaceChildren();FC.financeJobsView.render(host,data,draw);};draw();
  const button=text=>[...host.querySelectorAll('button')].find(x=>x.textContent===text);
  const input=host.querySelector('input[type=file]'),transfer=new DataTransfer();
  const json={schema:'meble-invoices-1',invoices:[{supplier:'Hurtownia',number:'1',date:'2026-03-10',
    lines:[{id:'1',name:'Płyta',sku:'W1100',unit:'ark.',quantity:2,gross:147.60,vat:23,
      assignments:[{jobId:sample.id,purchaseId:'p1',quantity:1}]}]}]};
  transfer.items.add(new File([JSON.stringify(json)],'invoice.json',{type:'application/json'}));input.files=transfer.files;
  button('Sprawdź i pokaż podgląd').click();
  for(let i=0;i<100&&!button('Zastosuj do roboczego rozliczenia');i++)await new Promise(resolve=>setTimeout(resolve,10));
  if(!host.textContent.includes('Nieprzypisane 1 ark.')||data.invoiceRegister)throw Error('Missing local preview or premature write');
  if(!host.textContent.includes('1 ark. z 2 ark. w planie'))throw Error('Missing allocation details before invoice confirmation');
  button('Zastosuj do roboczego rozliczenia').click();
  const result=FC.companyFinance.result(data.jobs[0],true);
  if(Math.abs(result.materials-160)>0.001||result.plannedPurchases!==1||result.actualPurchases!==1)
    throw Error('Partial invoice did not replace only the assigned material quantity');
  button('Przyjmij pozostałość na magazyn przy zapisie').click();
  if(stock.sheets.length!==1||data.pendingReceipts?.length!==1||data.invoiceRegister[0].lines[0].receipt.economic!==60)
    throw Error('A warehouse receipt must reserve the untouched invoice quantity and wait for Save');
  button('Dodaj rozchód do zapisu').click();
  if(stock.sheets[0].qty!==1||data.pendingStock?.length!==1||Math.abs(FC.companyFinance.result(data.jobs[0],true).materials-60)>0.001)
    throw Error('Stock must wait for Save and replace only the allocated purchase');
  if(!host.textContent.includes('magazyn + faktury i wpisy'))throw Error('Missing combined invoice and stock source');
  data.jobs[0].closed='2026-03-20';data.jobs[0].actualHelper='2';
  data.finance.months=[{period:'2026-03',payroll:100,overhead:200,paidHours:100,productiveHours:60,complete:true}];
  draw();
  if(!host.textContent.includes('60.0%')||!host.textContent.includes('Co zmieniło wynik względem planu')||
    !host.textContent.includes('Pomoc dorywcza · zmierzony czas'))throw Error('Missing execution and capacity breakdown');
  FC.magazyn.applyUsage(data.pendingStock,data.pendingReceipts);
  if(stock.sheets.find(row=>row.id==='stock-board').qty!==0||stock.sheets[0].unitEconomic!==60)
    throw Error('Confirmed warehouse receipt and issue did not post together');
  FC.storage=storage;
  FC.catalogSelectors=selectors;
}
async function checkEquipmentAndCapacity(){
  const FC=window.FC,host=document.getElementById('component');
  const assert=(yes,message)=>{if(!yes)throw Error(message);};
  const field=(root,name)=>[...root.querySelectorAll('label')].find(label=>label.textContent.trim()===name)?.querySelector('input');
  const update=(name,value)=>{const input=field(host,name);assert(input,name);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
  FC.dataSettingsBusinessCostsView.renderEquipment(host);
  assert(host.querySelectorAll('details[data-equipment]').length===74,'Factory inventory is available');
  const row=host.querySelector('details[data-equipment]');row.open=true;field(row,'Posiadam').click();
  update('Wymiana brutto za sztukę (zł)','44280');update('Odsprzedaż brutto za sztukę (zł)','7380');update('Okres eksploatacji (lata)','10');
  update('Budżet roczny brutto na serwis całej pozycji (zł)','1476');update('Odliczenie VAT (%) · puste dziedziczy firmę','100');
  assert(host.textContent.includes('350,00'),'Equipment reserve and servicing appear together');
  [...host.querySelectorAll('button')].find(button=>button.textContent==='Zapisz').click();
  assert(FC.businessCosts.read().equipment.some(row=>row.owned&&String(row.renewGross)==='44280'),'The equipment budget is saved');
  FC.businessCosts.write({...FC.businessCosts.read(),finance:FC.companyFinance.options(2026)});
  const before=localStorage.getItem('fc_business_costs_v1');
  FC.financeView.renderCapacity(host);
  field(host,'Użyj ręcznego scenariusza zamówień').click();
  update('Liczba robót','0');update('Warsztat jednej roboty (osobogodziny)','8');update('Montaż jednej roboty (godziny ekipy)','4');
  update('Przychód netto jednej roboty (zł)','2500');update('Materiały i bezpośrednie zakupy jednej roboty (zł)','1000');
  assert(host.textContent.includes('Roboty ukończone / w kolejce  0 / 0'),'No orders, no sales');
  update('Liczba robót','2');update('Warsztat jednej roboty (osobogodziny)','0');
  update('Montaż jednej roboty (godziny ekipy)','8');update('Dni pracy w porównywanym miesiącu','1');
  update('Równoległe ekipy montażowe w wariancie','2');update('Dodatkowe osoby','2');
  const role=[...host.querySelectorAll('fieldset')].find(x=>x.querySelector('legend')?.textContent==='Zadania nowych osób');
  field(role,'Montaż').click();
  assert(host.textContent.includes('Zmiana liczby ukończonych robót  0'),'At 80 percent the new team cannot finish 8 h yet');
  update('Wydajność nowej osoby (%)','100');
  assert(host.textContent.includes('Zmiana liczby ukończonych robót  1'),'Second team serves separate orders');
  update('Montaż jednej roboty (godziny ekipy)','16');
  assert(host.textContent.includes('Zmiana liczby ukończonych robót  0'),'Two teams cannot both finish the same installation');
  assert(localStorage.getItem('fc_business_costs_v1')===before,'Simulation is read-only');
  FC.dataSettingsCompanyView.renderVehicles(host);
  assert(host.textContent.includes('1,375')&&host.textContent.includes('1,68'),'Show full precision default vehicle budgets');
  const firstVehicle=[...host.querySelectorAll('fieldset')].find(field=>field.querySelector('legend')?.textContent==='Domyślny do dostaw i montażu');
  field(firstVehicle,'Dostawczy').click();
  const save=[...host.querySelectorAll('button')].find(button=>button.textContent==='Zapisz');
  save.click();
  for(let i=0;i<100&&save.isConnected;i++)await new Promise(resolve=>setTimeout(resolve,15));
  assert(!save.isConnected&&FC.companyProfile.read().transport.vehicleDefaults.delivery==='van','Vehicle setting is saved and re-rendered');
}
function check(){
  const assert=(yes,message)=>{if(!yes)throw Error(message);};
  const FC=window.FC,draft={id:'synthetic',type:'stojąca',subType:'standardowa',details:{shelves:4}};
  const host=document.getElementById('component'),render=()=>FC.cabinetModalLabor.renderLaborSection(host,draft,render);
  render();
  const select=(id,value)=>{const el=document.getElementById(id);assert(el,id);el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));};
  for(const id of ['additionalLegs','shelfType','hingeDrilling']){
    const el=document.getElementById('cmLabor_'+id);const b=el.getBoundingClientRect();
    assert(b.width>0&&b.left>=0&&b.right<=innerWidth+1,'Control overflows viewport: '+id);
    assert(el.labels?.length>0,'Missing label: '+id);
  }
  assert(document.getElementById('cmLabor_shelfType').options.length===2,'Exactly two shelf types');
  select('cmLabor_additionalLegs','2');select('cmLabor_shelfType','fixed');select('cmLabor_hingeDrilling','predrilled');
  assert(draft.details.additionalLegs===2&&draft.details.shelfType==='fixed'&&draft.details.hingeDrilling==='predrilled','Draft controls survive rerender');
  draft.type='wisząca';render();select('cmLabor_hangerCount','0');assert(draft.details.hangerCount===0,'Explicit zero hanger count');
  select('cmLabor_hangerCount','');assert(!Object.hasOwn(draft.details,'hangerCount'),'Blank restores automatic hangers');
  FC.priceModalContext.renderPriceList();
  const help=[...document.querySelectorAll('#priceListItems button')].find(b=>b.textContent==='?');
  assert(help&&help.getAttribute('aria-label'),'Accessible norm help');help.click();assert(window.helpPayload.message.includes('5 min'),'Help contains approved preparation');
  assert(!document.querySelector('#priceListItems input'),'No arbitrary new duration input');
  document.getElementById('result').textContent='PASS';
}
async function checkRealizationControls(){
  const FC=window.FC,host=document.getElementById('component'),key='lf_realization_fixture';
  const assert=(value,label)=>{if(!value)throw Error(label);};
  let current='synthetic-flat';
  FC.investorPersistence={
    getCurrentInvestorId:()=>current,
    getInvestorById:id=>({id,realization:JSON.parse(localStorage.getItem(key)||'{}')[id]}),
    saveInvestorPatch(id,patch){
      const all=JSON.parse(localStorage.getItem(key)||'{}');
      all[id]=patch.realization;
      localStorage.setItem(key,JSON.stringify(all));
      return {id,...patch};
    },
  };
  FC.investorTransport={getCurrentTransportContext:()=>({durationKnown:true,rawDurationMin:20.5,oneWayKm:18.5,transport:{distanceKm:'18.5'}})};
  FC.utils={h:(tag,attrs={})=>{
    const element=document.createElement(tag);
    for(const [key,value] of Object.entries(attrs))if(key==='text')element.textContent=value;
    else element.setAttribute(key,String(value));
    return element;
  }};
  window.h=FC.utils.h;
  const wait=async check=>{for(let i=0;i<100;i++){if(check())return;await new Promise(resolve=>setTimeout(resolve,15));}throw Error('Realization form timed out');};
  const clickLabel=(scope,label)=>{
    const buttons=[...scope.querySelectorAll('button')];
    const button=buttons.find(item=>item.textContent===label);
    assert(button,label+' among '+buttons.map(item=>item.textContent).join(', '));
    button.click();
  };
  const change=(control,value)=>{control.value=String(value);control.dispatchEvent(new Event('change',{bubbles:true}));};
  host.replaceChildren();FC.realizationVisitView.render(host,FC.utils.h);
  clickLabel(host,'Dodaj wizytę');
  let form=document.querySelector('.panel-box form');
  const values=form.querySelectorAll('input[type=time]');
  values[0].value='09:00';values[1].value='10:12';
  assert(form.querySelector('input[type=number]').value==='41','Round-trip duration remains editable');
  clickLabel(form,'Zapisz');
  await wait(()=>!document.querySelector('.panel-box form'));
  assert(FC.realizationSettings.surveyFacts(FC.realizationSettings.read()).survey===75,'Round the visit separately');
  clickLabel(host,'Dodaj wpłatę');form=document.querySelector('.panel-box form');form.querySelector('input').value='500';
  clickLabel(form,'Zapisz');await wait(()=>!document.querySelector('.panel-box form'));
  assert(FC.realizationSettings.paid(FC.realizationSettings.read())===500,'Persist payment without creating quotation');
  host.querySelectorAll('input[type=checkbox]')[1].click();
  await wait(()=>FC.realizationSettings.paid(FC.realizationSettings.read())===0);
  current='second-flat';assert(!FC.realizationSettings.read().visits.length,'New address has no visits');
  current='synthetic-flat';assert(FC.realizationSettings.read().payments[0].settled,'Read confirmed settlement on reopen');
  FC.realizationVisitView.open(FC.utils.h);
  clickLabel(document.querySelector('.panel-box'),'Dodaj koszt');
  form=document.querySelector('.panel-box form');
  form.querySelector('input[type=text]').value='Parking';
  form.querySelector('input[type=number]').value='123';
  form.querySelector('input[type=number]').dispatchEvent(new Event('input',{bubbles:true}));
  assert(form.textContent.includes('147,60'),'Show customer gross independently from the purchase');
  clickLabel(form,'Zapisz');await wait(()=>document.querySelector('.panel-box')?.textContent.includes('Parking'));
  assert(FC.realizationSettings.read().expenses[0].gross===123,'Persist the expense and reopen its list');
  const panelBox=document.querySelector('.panel-box');
  const measurements=[...panelBox.querySelectorAll('fieldset')].find(field=>field.querySelector('legend')?.textContent==='Pomiary');
  [...measurements.querySelectorAll('label')].find(label=>label.textContent==='Osobowy').querySelector('input').click();
  clickLabel(panelBox,'Zapisz wybór pojazdów');
  await wait(()=>FC.realizationSettings.read().vehicles?.survey==='car');
  assert(FC.realizationSettings.read().expenses[0].gross===123,'Changing the vehicle preserves the previously saved purchase');
  FC.panelBox.close();
  FC.realizationVisitView.openSupplierDeliveries(FC.utils.h);
  form=document.querySelector('.panel-box form');
  const count=[...form.querySelectorAll('input')].find(input=>input.labels[0].textContent==='Liczba transportów płyt');
  const gross=[...form.querySelectorAll('input')].find(input=>input.labels[0].textContent==='Łączny zakup dostaw brutto (zł)');
  assert(count.placeholder==='Automatycznie','A blank uses the selected suppliers');
  count.value='0';gross.value='123';
  clickLabel(form,'Zapisz dostawy');
  await wait(()=>!document.querySelector('.panel-box form'));
  const deliveries=FC.realizationSettings.read().supply;
  assert(deliveries.sheets.count===0&&deliveries.sheets.gross===123&&deliveries.accessories.count==='',
    'Explicit zero, gross purchasing cost and automatic accessories can coexist');
  host.replaceChildren();let saved={discountAmount:0,discountPercent:0},decline=true;
  FC.quoteOfferStore={async saveSettings(draft,patch){if(decline)return false;Object.assign(saved,patch.commercial);return true;}};
  FC.wycenaTabEditor.renderOfferEditor(host,{}, {h:FC.utils.h,getOfferDraft:()=>({commercial:saved}),getIsOpen:()=>true});
  clickLabel(host,'Rabaty');
  form=document.querySelector('.panel-box form');
  const discount=[...form.querySelectorAll('input')].find(input=>input.labels[0].textContent==='Rabat kwotowy (zł)');
  assert(discount,'Amount discount has a usable accessible label');discount.value='25';
  clickLabel(form,'Zapisz');await wait(()=>form.textContent.includes('Zapis niepotwierdzony'));
  assert(discount.value==='25'&&saved.discountAmount===0,'Refusal retains the discount form');
  decline=false;clickLabel(form,'Zapisz');await wait(()=>!document.querySelector('.panel-box form'));
  assert(saved.discountAmount===25,'Discount is persisted after retry');
  FC.wycenaCoreCatalog={materialPriceLookup:()=>({id:'plyta',materialType:'laminat'})};
  const accordion=FC.rozrysAccordion.createMaterialAccordionSection('Płyta biała',{open:true},{});
  host.append(accordion.wrap);
  const radio=host.querySelector('input[value="own"]');radio.click();
  await wait(()=>FC.realizationSettings.read().cutting.plyta==='own');
  assert(!host.querySelector('input[value="supplier"]').checked,'Material settings are mutually exclusive');
  FC.cabinetCutlist={getCabinetCutList:()=>[{name:'Bok',partRoleIds:['body.side.left','body.side.right'],a:80,b:60}]};
  const draft={details:{}};
  FC.realizationDrawingView.cabinetForm(host,draft,'fixture-room');
  const led=host.querySelector('details:last-child');led.open=true;
  led.querySelector('input[name="left"]').click();change(led.querySelector('select[name="switch"]'),'integrated');
  assert(draft.details.cabinetLed.left && draft.details.cabinetLed.switch==='integrated','Save cabinet LED from controls');
  const fields=document.createElement('form');
  FC.realizationDrawingView.surfaceForm(fields,{kind:'wall',sections:[{length:1800,height:600}]});
  host.append(fields);fields.querySelector('[name=workLed]').click();fields.querySelector('[name=workSockets]').value='2';
  const panel=FC.realizationDrawingView.readSurface({kind:'wall'},new FormData(fields));
  assert(panel.glued && panel.lighting.enabled && panel.sockets===2,'Glued wall panel can carry LED and socket cutouts');
  const finish=FC.realizationDrawingView.finishForm({fillerFit:2.4,plinth:3,silicone:1.2});
  assert(FC.realizationDrawingView.readFinish(new FormData(finish)).fillerFit===2.4,'Keep decimal metres for assembly');
  localStorage.removeItem(key);
}
function checkQuotaAndEquations(infoBoxSource,diagnosticsOnly){
  const assert=(yes,message)=>{if(!yes)throw Error(message);};
  const FC=window.FC;
  (0,eval)(infoBoxSource);
  const storage=window.localStorage;
  storage.setItem('fc_projects_v1',JSON.stringify([{id:'PRIVATE_SENTINEL',investorId:'PRIVATE_SENTINEL_OWNER',projectData:{}}]));
  storage.setItem('fc_current_project_id_v1','PRIVATE_SENTINEL');storage.setItem('fc_current_investor_v1','PRIVATE_SENTINEL_OWNER');
  window.uiState={roomType:null,currentInvestorId:'PRIVATE_SENTINEL_OWNER'};storage.setItem('fc_ui_v1',JSON.stringify(window.uiState));
  storage.setItem('fc_quote_snapshots_v1','PRIVATE_SENTINEL_HISTORY');storage.setItem('fc_project_backup_v1','PRIVATE_SENTINEL_BACKUP');
  storage.setItem('fc_data_backups_v1','B'.repeat(100000));storage.setItem('fc_rozrys_plan_cache_v2','C'.repeat(80000));
  storage.setItem('PRIVATE_SENTINEL_DYNAMIC','D'.repeat(90000));
  FC.session={active:false,durable:false,snapshot:null,lastError:{code:'SESSION_QUOTA_EXCEEDED'}};
  let valid=true,reads=0,writes=0;
  const gate=Object.freeze({isValid:()=>valid});
  Object.defineProperty(window,'__FC_MAIN_ACCESS__',{value:gate,writable:false,configurable:false});
  // File-based component fixture: provide the collector's authorized-page
  // interface. This is not a production-origin or Google Auth integration test.
  const facade={location:{origin:'https://mebleszek.github.io',pathname:'/meble-app/index.html'},localStorage:storage,FC,uiState:window.uiState};
  Object.defineProperty(facade,'__FC_MAIN_ACCESS__',{value:gate,writable:false,configurable:false});
  const collect=FC.sessionDiagnosticsReadonly;FC.sessionDiagnosticsReadonly=(_window,options)=>collect(facade,options);
  const raw=()=>JSON.stringify(Object.keys(storage).sort().map(key=>[key,storage.getItem(key)])),before=raw();
  const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){reads++;return get.call(this,key);};
  for(const method of ['setItem','removeItem','clear'])Storage.prototype[method]=()=>{writes++;throw Error('Diagnostic write forbidden');};
  FC.sessionDiagnostics.open();
  const report=document.querySelector('.info-box__body').textContent;
  assert(report.includes('SESSION_QUOTA_EXCEEDED')&&report.includes('Rozmiar tekstu UTF-16')&&report.includes('Historia ofert'),'Actual quota report renders footprint categories');
  assert(report.includes('NAJWIĘKSZE MAGAZYNY PAMIĘCI')&&report.includes('1. fc_data_backups_v1')&&report.includes('2. ANON_02')&&report.includes('Pomiar: KOMPLETNY'),'Actual modal shows known and anonymous ranked stores');
  assert(!report.includes('PRIVATE_SENTINEL')&&writes===0&&raw()===before,'Anonymous report must not expose or mutate native storage');
  const box=document.querySelector('.info-box').getBoundingClientRect();assert(box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1,'Quota dialog fits viewport');
  const body=document.querySelector('.info-box__body');assert(body.scrollWidth<=body.clientWidth+1,'Long store names wrap within the phone dialog');
  let copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(value){copied=value;}}});
  const copyButton=[...document.querySelectorAll('.info-box button')].find(button=>button.textContent==='Kopiuj raport');
  copyButton.scrollIntoView();copyButton.click();const payload=JSON.parse(copied);
  assert(payload.storageSizes.complete&&payload.storageSizes.largest.key==='fc_data_backups_v1'&&payload.storageSizes.top[1].key==='ANON_02','Real copy button includes the full anonymous ranking');
  const copyRect=copyButton.getBoundingClientRect();assert(copyRect.top>=0&&copyRect.bottom<=innerHeight+1,'Copy control is reachable by scrolling on Android');
  assert(raw()===before&&writes===0&&!copied.includes('PRIVATE_SENTINEL'),'Copy never changes native storage or leaks dynamic IDs');
  FC.infoBox.close();reads=0;valid=false;FC.sessionDiagnostics.open();assert(reads===0&&document.querySelector('.info-box__body').textContent.includes('AUTH_DENIED'),'Revoked gate refuses before storage access');FC.infoBox.close();
  if(diagnosticsOnly)return;
  const component={name:'Synthetic packing',quantity:2,quantityMode:'linear',timeBlockHours:5/60,baseHours:10/60,hours:10/60,hourlyRate:150,multiplier:1,total:25,unitPrice:12.5};
  const register=FC.quoteCalculationRegister.buildRegister({labor:[{name:'Synthetic cabinet',details:[component]}],materials:[{qty:1.23456,unit:'m²',unitPrice:173.125,total:1.23456*173.125}]},{});
  const frozen=JSON.stringify(register);
  for(const section of ['labor','materials']){
    FC.wycenaSummaryDetailsModal.open({calculationRegister:register},section);
    const body=document.getElementById('quoteSummaryDetailsBody');
    assert(body.textContent.includes(section==='labor'?'2 × 5 min × 150 zł/h ÷ 60 = 25,00 zł':'1,23456 × 173,125 zł'),'Exact visible operands survive actual DOM rendering');
    for(const node of body.querySelectorAll('.quote-detail-line__fact-value')){const rect=node.getBoundingClientRect();assert(rect.left>=0&&rect.right<=innerWidth+1,'Equation wraps within viewport');}
    FC.wycenaSummaryDetailsModal.close();
  }
  assert(JSON.stringify(register)===frozen&&raw()===before&&writes===0,'Rendering preserves frozen amounts and all native RAW');
}
async function main(){
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'meble-labor-ui-'));let server;
try{
  const {openBrowserDevice}=await import('./helpers/local-first-browser.mjs');
  const infoBoxSource=fs.readFileSync(path.join(root,'js/app/ui/info-box.js'),'utf8');
  const diagnosticsOnly=process.argv.includes('--diagnostics-only');
  const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="component"></div><div id="priceListItems"></div><pre id="result"></pre><script>window.FC={infoBox:{open:value=>window.helpPayload=value},priceModalContext:{byId:id=>document.getElementById(id),currentListKind:()=>"quoteRates",filteredPriceList:()=>[{id:"synthetic-help",name:"Synthetic norm",price:0,note:"5 min przygotowania"}],openPriceItemModal:()=>{}}};\n'+js+'\nwindow.lfReady=true;window.runLaborFixture=async()=>{try{'+(diagnosticsOnly?'':'('+check.toString()+')();await ('+checkEquipmentAndCapacity.toString()+')();await ('+checkRealizationControls.toString()+')();await ('+checkInvoicePreview.toString()+')();')+'('+checkQuotaAndEquations.toString()+')('+JSON.stringify(infoBoxSource)+','+diagnosticsOnly+');document.getElementById("result").textContent="PASS";}catch(error){document.getElementById("result").textContent="FAIL: "+error.stack;}};</script>';
  // HTTP is a genuine origin for native storage and works in managed browsers
  // which deliberately disallow file://. No policy or browser security changes.
  server=http.createServer((req,res)=>{if(req.url!=='/fixture.html'){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});res.end(html);});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/fixture.html';
  for(const[profile,width,height,ua]of [['Android-size',393,851,'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'],['Windows-size',1280,900,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36']]){
    if(process.argv.includes('--mobile-only')&&width>400)continue;
    for(const name of [profile,'cache','config'])fs.mkdirSync(path.join(dir,name),{recursive:true});
    const browser=await openBrowserDevice({base:url},path.join(dir,profile));
    try{
      await browser.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<400});
      await browser.send('Emulation.setUserAgentOverride',{userAgent:ua});
      const result=await browser.evaluate('runLaborFixture().then(()=>document.getElementById("result").textContent)');
      assert.equal(result,'PASS',profile+': '+result);console.log('PASS real Chromium components: '+profile);
    }finally{await browser.close();}
  }
}finally{if(server?.listening)await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});}

}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={main};
