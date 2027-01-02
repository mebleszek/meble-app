'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {buildCodeCatalogs}=require('./helpers/code-global-catalogs'),clone=v=>JSON.parse(JSON.stringify(v));
const tests=[],test=(name,fn)=>tests.push([name,fn]);
(async()=>{
 const first=buildCodeCatalogs(),{model:m,context:s,rawDefinitions:raw}=first,c=s.FC.globalDataContract,l=s.FC.laborCatalog;
 test('preferred stores, retired drawers, private prices and idempotent multi-device upgrade',async()=>{
  const {planPricingFactoryAdditions:plan,matchesApprovedPricingAdditions:matches}=await import('../sync/pricing-factory-additions.mjs');
  const current=clone(m),old={"id":"hw_gtv_uz_819096_20","manufacturer":"GTV","symbol":"UZ-819096-20","name":"Uchwyt GTV UZ-819 129 mm czarny","price":10.24,"hardwareCategory":"Uchwyty / profile","hardwareType":"","hardwareUnit":"szt.","hardwareSystem":"UZ-819","series":"UZ-819","drawerProfile":"","drawerLengthMm":"","drawerLoadKg":"","drawerReinforced":false,"hardwareColor":"czarny","hardwareUsage":"","technicalNote":"L 129 mm · rozstaw 96 mm · ZnAl, czarny, nakładany","technicalParams":{"uwagi_techniczne":{"value":"L 129 mm · rozstaw 96 mm · ZnAl, czarny, nakładany"}},"hardwareTypeAuto":false,"supplierId":"art_meb","priceSource":"Art-Meb","supplierPrices":[{"supplierId":"art_meb","catalogPriceNet":6.93,"catalogPriceGross":8.53,"enteredPriceType":"gross","priceDate":"2026-12-13","priceStatus":"current","useForQuote":true}],"vatRate":23,"catalogPriceNet":6.93,"catalogPriceGross":8.53,"supplierDiscountPercent":0,"purchasePriceNet":6.93,"purchasePriceGross":8.53,"purchasePrice":8.53,"quoteBase":"catalogGross","pricingMode":"markup","markupPercent":20,"quotePriceNet":8.33,"quotePriceGross":10.24,"marginGross":1.71,"effectiveMarkupPercent":20.05,"priceUpdatedAt":"2026-12-13","priceStatus":"current","starterPrice":true,"priceUserEditedAt":"","status":"active","note":"Cena startowa brutto za sztukę. L 129 mm · rozstaw 96 mm · ZnAl, czarny, nakładany. Źródło ceny: https://sklep-art-meb.pl/pl/p/Uchwyt-meblowy-UZ-819096-20-czarny/5712","bundleCostMode":"ownPrice","bundleItems":[],"bundleComponentsCatalogGross":0,"bundleComponentsPurchaseGross":0};
  const additions=['rack_nomet','rack2_nomet','cutlery_peka','sorter_gtv'].map(k=>'hw_realization_kitchen_'+k);
  const moved=m.hardware.filter(r=>r.priceUpdatedAt==='2026-12-31');
  assert.ok(!m.hardware.some(r=>additions.includes(r.id)));
  assert.equal(moved.length,76);
  assert.equal(moved.filter(r=>r.supplierId==='mago').length,73);
  for(const row of moved){
   assert.equal(row.vatRate,23);assert.ok(row.purchasePriceGross>0);
   assert.match(row.note,/https:\/\/(magolodz|magodlastolarstwa|bivert)\.pl\//);
   assert.deepEqual(row.supplierPrices.filter(r=>r.useForQuote).map(r=>r.supplierId),[row.supplierId]);
   const spec=s.FC.hardwareDrawerCatalog.specFor(row.id);
   if(spec)assert.equal(row.supplierId,spec.supplierId);
  }
  const restored=m.hardware.filter(r=>r.manufacturer==='Rejs');
  assert.ok(m.manufacturers.includes('Rejs'));
  const trays=restored.filter(r=>r.id.includes('cutlery'));
  assert.equal(restored.length,42);
  const racks=restored.filter(r=>r.id.includes('_rack'));
  assert.equal(racks.length,34);
  assert.ok(racks.every(r=>r.purchasePriceGross>0&&r.markupPercent===20));
  assert.deepEqual(racks.filter(r=>r.symbol==='WE06.5951.01.001').map(r=>r.purchasePriceGross),[148.49]);
  assert.deepEqual(trays.map(r=>r.purchasePriceGross),[19.46,21.76,27.23,31.12,35.62,38.63,41.98]);
  assert.deepEqual(restored.filter(r=>['rack','rack2','sorter'].some(k=>r.id==='hw_realization_kitchen_'+k)).map(r=>[r.symbol,r.purchasePriceGross]).sort(),[
   ['WE06.5926.01.061',79.69],['WE06.0826.01.010-2',51.56],['WE14.1821.05.049',116.49]].sort());
  assert.equal(new Set(restored.map(r=>r.symbol)).size,42);
  assert.ok(restored.every(r=>r.hardwareCategory==='Inne'&&r.vatRate===23&&r.priceUpdatedAt===(/_rack2?_/.test(r.id)?'2027-01-02':'2027-01-01')&&
   r.supplierId==='rejs'&&r.supplierPrices.length===1&&r.supplierPrices[0].supplierId==='rejs'&&r.note.includes('https://e-rejs.eu/')));
  const released=clone(m);
  released.hardware=released.hardware.filter(r=>r.manufacturer!=='Rejs');
  released.manufacturers=released.manufacturers.filter(n=>n!=='Rejs');
  released.suppliers=released.suppliers.filter(r=>r.id!=='rejs');
  const upgrade={current:released,candidate:m,contract:c},next=plan(upgrade).model;
  assert.deepEqual(next.hardware,released.hardware.concat(restored));
  assert.ok(next.manufacturers.includes('Rejs')&&next.suppliers.some(r=>r.id==='rejs'));
  assert.ok(matches({...upgrade,remote:next}));assert.equal(plan({...upgrade,current:next}),null);
  const legacy={...restored[0],...{"id":"hw_realization_kitchen_rack_nomet","manufacturer":"Nomet","symbol":"W-2508-600.G2","name":"Ociekarka jednopoziomowa 600 chrom","price":138.17,"supplierId":"bivert","priceSource":"Bivert","supplierPrices":[{"supplierId":"bivert","catalogPriceNet":93.61,"catalogPriceGross":115.14,"enteredPriceType":"gross","priceDate":"2026-12-31","priceStatus":"current","useForQuote":true}],"catalogPriceNet":93.61,"catalogPriceGross":115.14,"purchasePriceNet":93.61,"purchasePriceGross":115.14,"purchasePrice":115.14,"quotePriceNet":112.33,"quotePriceGross":138.17,"marginGross":23.03,"priceUpdatedAt":"2026-12-31","note":"https://bivert.pl/nomet-ociekarka-jednopoziomowa-600-g2-chrom-w-2508%2C3%2C2512%2C136003"}};
  const previous=clone(released);previous.hardware.push(legacy);
  const upgraded=plan({...upgrade,current:previous}).model;
  assert.deepEqual(upgraded,next);
  legacy.note='Moja oferta';assert.ok(plan({...upgrade,current:previous}).model.hardware.some(r=>r.id===legacy.id));
  const own=current.hardware.find(r=>r.id==='hw_realization_kitchen_cutlery');own.note='Własna oferta REJS';
  current.hardware.push({...old,id:'hw_seed_rejs_comfort_box_h140_500',manufacturer:'Rejs',symbol:'test'});
  const privateSku=clone(next);privateSku.hardware.find(r=>r.id===own.id).id='custom_rejs_pro';
  assert.equal(plan({...upgrade,current:privateSku}),null);
  const localTray={...own,id:'hw_seed_rejs_private',symbol:'REJS-PRO-2'};
  const stored={...next,hardware:next.hardware.concat(localTray)};
  assert.equal(plan({...upgrade,current:stored}),null);
  assert.ok(!s.FC.hardwareCatalog.isRetiredDrawer(localTray));
  assert.ok(s.FC.hardwareCatalog.isRetiredDrawer({...localTray,hardwareCategory:'Szuflady / prowadnice'}));
  const i=current.hardware.findIndex(r=>r.id===old.id);
  current.hardware[i]=old;
  const previousShop={id:'art_meb',name:'Art-Meb',defaultDiscountPercent:0,active:true};
  current.suppliers.push(previousShop);
  const used=new Set(m.hardware.flatMap(r=>r.supplierPrices.map(p=>p.supplierId)));
  assert.deepEqual(m.suppliers.filter(r=>!used.has(r.id)).map(r=>r.id),['invoice']);
  assert.ok(!m.suppliers.some(row=>row.id===previousShop.id));
  const args={current,candidate:m,contract:c},result=plan(args),remote=result.model;
  assert.equal(current.hardware[i].supplierId,'art_meb');assert.deepEqual(remote.hardware[i],m.hardware.find(r=>r.id===old.id));
  assert.equal(remote.hardware.length,469);assert.ok(remote.manufacturers.includes('Rejs'));
  assert.deepEqual(remote.hardware.find(r=>r.id===own.id),own);
  assert.ok(matches({...args,remote}));assert.equal(plan({...args,current:remote}),null);
  assert.deepEqual(remote.suppliers,current.suppliers);
  old.note='Własna oferta';assert.deepEqual(plan(args).model.hardware[i],old);
  assert.ok(!matches({...args,remote}));
 });
 test('code-only deterministic generation covers 14 domains, forbids storage/cache/migration/clock/random and pins all code sources',()=>{
  const second=buildCodeCatalogs();assert.deepEqual(second.model,m);assert.deepEqual(second.provenance,first.provenance);assert.equal(Object.keys(m).length,14);assert.deepEqual(Object.keys(m).sort(),Object.keys(c.sources).sort());
  assert.equal(first.provenance.noStorage,true);assert.equal(first.provenance.noMigration,true);assert.equal(first.provenance.noCache,true);assert.equal(first.provenance.randomIds,false);
  assert.ok(first.provenance.sources.some(r=>r.path==='js/app/catalog/catalog-store.js'));assert.ok(first.provenance.sources.every(r=>/^[a-f0-9]{64}$/.test(r.sha256)));
  m.materials[0].price=999;assert.notEqual(buildCodeCatalogs().model.materials[0].price,999);m.materials[0].price=raw.materials[0].price;
  for(const key of ['storage','catalogStore','catalogMigration','catalogStoragePolicy'])assert.throws(()=>s.FC[key],/CODE_FACTORY_IO_FORBIDDEN/);
 });
 test('full validateBundle and runtime contracts, exact record IDs, dictionary closure, rates and quantity source references',async()=>{
  assert.doesNotThrow(()=>c.validateBundle(m));assert.equal(first.runtime.status,'VALIDATED');assert.equal(first.runtime.domains,14);assert.equal(first.runtime.hourlyRates,5);
  assert.deepEqual(first.validation.dependencies.map(d=>d.kind),['programDefaults']);
  assert.equal(m.materials.length,23);assert.equal(m.hardware.length,469);assert.equal(m.labor.length,256);assert.equal(m.categories.length,15);assert.equal(m.technicalParams.length,58);
  const silicone=m.hardware.find(row=>row.id==='hw_realization_silicone');
  assert.deepEqual([silicone.supplierId,silicone.manufacturer,silicone.hardwareUnit,silicone.purchasePriceGross],['castorama','Mapei','szt.',54.98]);
  for(const [id,symbol,name,hasGrain,price] of [
   ['m_worktop_d4225_ov','D4225 OV','Dąb Artisan',true,931.02],
   ['m_worktop_f800_st9','F800 ST9','Marmur Crystal',false,1342.02],
  ]){
   const row=m.materials.find(row=>row.id===id);
   assert.deepEqual([row.materialType,row.symbol,row.name,row.sheetWidthMm,row.sheetHeightMm,row.thicknessMm,row.priceUnit,row.hasGrain,row.price],
    ['blat',symbol,name,4100,600,38,'piece',hasGrain,price]);
  }
  for(const id of ['labor_channel_install','labor_channel_workshop','labor_handle_layout','labor_handle_install','pdf_tipon_drill','pdf_tipon_insert','pdf_tipon_plate','pdf_lift_other_prepare','pdf_lift_other_mount','pdf_lift_hki_prepare','pdf_lift_hki_mill_partial','pdf_lift_hki_mill_full','pdf_lift_arms','pdf_lift_stabilizer_cut','pdf_lift_stabilizer_mount','pdf_lift_other_pack','pdf_lift_other_rehang','pdf_lift_other_gap_adjust','pdf_cargo_auto_runner','pdf_cargo_auto_catch','pdf_cargo_auto_fit','pdf_cargo_auto_tall_prepare','pdf_cargo_auto_tall_mount'])assert.ok(m.labor.some(row=>row.id===id),'Approved opening norm '+id);
  for(const color of ['white','grey'])assert.ok(m.materials.some(row=>row.id==='m_drawer_bottom_10_'+color&&row.purchasePrice===200&&row.thicknessMm===10));
  for(const domain of ['materials','hardware','labor','workshopServices'])assert.deepEqual(m[domain].map(r=>r.id),raw[domain].map(r=>r.id));
  const packed=await c.pack('synthetic-owner',m),decoded=await c.unpack('synthetic-owner',packed.directory,packed.records);assert.deepEqual(clone(decoded.model),m);
  const invalid=clone(m);for(const row of invalid.labor.slice(0,2)){row.rateKey='duplicate';row.rateCode='duplicate';}assert.throws(()=>c.validateBundle(invalid),e=>e.code==='GLOBAL_REFERENCE_CONFLICT');
  const ref=clone(m);ref.hardware[0].supplierId='synthetic-absent';assert.throws(()=>c.validateBundle(ref),e=>e.code==='GLOBAL_REFERENCE_MISSING');
 });
 test('neutral company survives runtime read/normalize without foreign identity; defaults/stock/costs contain no invented owner data',()=>{
  assert.equal(Object.values(m.company.company).some(Boolean),false);assert.deepEqual(m.stock,[]);
  const amounts=s.FC.businessCosts.monthlyTotals(m.businessCosts);
  assert.equal(amounts.gross,7600);assert.equal(amounts.expense,7600);assert.equal(amounts.deductible,0);
  assert.ok(Math.abs(amounts.net-(4500+3100/1.23))<1e-8);
  assert.equal(amounts.filled,7);assert.equal(amounts.rows,17);assert.equal(amounts.netIncomplete,true);
  const before=JSON.stringify(m.company),normalized=s.FC.companyProfile.normalizeProfile(m.company);delete normalized.transport.apiKey;assert.equal(JSON.stringify(clone(normalized)),before);
  // A synthetic storage reader only, with a real program module. No WRITE.
  const isolated={};isolated.window=isolated;isolated.localStorage={getItem:()=>JSON.stringify(m.company),setItem(){throw Error('Forbidden WRITE');}};vm.createContext(isolated);vm.runInContext(fs.readFileSync('js/app/settings/company-profile-store.js','utf8'),isolated);
  assert.equal(Object.values(isolated.FC.companyProfile.read().company).some(Boolean),false);assert.equal(isolated.FC.companyProfile.companyAddress(m.company),'');
  const own=clone(m.company);own.company.displayName='SYNTHETIC_OWNER';assert.equal(isolated.FC.companyProfile.normalizeProfile(own).company.displayName,'SYNTHETIC_OWNER');
  assert.equal(s.FC.programDefaults.hasMeaningfulDefaults(m.programDefaults),false);assert.equal('apiKey' in m.company.transport,false);
 });
 test('a settlement with a grouped invoice round-trips with the protected global cost domain',async()=>{
  const withJob=clone(m);
  const planned=[{id:'p1',name:'Płyta',kind:'material',source:'quote',plan:123,actual:'',vat:23,deduction:100},
   {id:'p2',name:'Okucia',kind:'material',source:'reserve',plan:200,actual:'',vat:23,deduction:100}];
  withJob.businessCosts.jobs=[{id:'job',investorId:'investor',rooms:['kitchen'],sales:[],days:[],basisVersion:1,assumptions:['Budżet'],
   purchaseDeduction:100,purchases:planned,invoices:[{id:'invoice',name:'FV test',rows:['p1','p2'],gross:246,vat:23,deduction:50}]}];
  const packed=await c.pack('synthetic-owner',withJob);
  const restored=await c.unpack('synthetic-owner',packed.directory,packed.records);
  assert.deepEqual(clone(restored.model.businessCosts),withJob.businessCosts);
  planned[0].actual='0';
  assert.throws(()=>c.validateBundle(withJob),e=>e.code==='GLOBAL_REFERENCE_CONFLICT','Zero is a separate actual value and cannot also be covered by a grouped invoice');
 });
 test('every labor definition preserves current calculator results and exact approved rates/time norms/replacement mappings',()=>{
  const rates=l.buildHourlyRates(m.labor),codes=['workshop','assembly','specialist','specialist_cutting','helper'];assert.deepEqual(codes.map(k=>rates[k]),[150,250,300,300,80]);
  for(const [index,row]of raw.labor.entries())for(const quantity of [0,1,2,3,6,13])for(const volumeM3 of [0,0.4]){
   const options={quantity,volumeM3,hourlyRates:rates};assert.deepEqual(clone(l.calculateDefinition(row,options)),clone(l.calculateDefinition(m.labor[index],options)));
  }
  const calc=(id,q)=>l.calculateDefinition(m.labor.find(r=>r.id===id),{quantity:q,hourlyRates:rates});
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
  near(calc('labor_legs_install',4).pricedHours*60,9);near(calc('labor_shelves_adjustable',6).pricedHours*60,45);near(calc('labor_shelves_fixed',13).pricedHours*60,45);
  near(calc('project_design_parts',3).total,15);assert.equal(calc('labor_legs_install',0).total,0);
  assert.deepEqual(first.rules.laborReplacements,clone(s.FC.laborCatalogDefinitions.LABOR_REPLACEMENTS));
 });
 test('existing cabinet facts/cutlist/WYCENA agree with generated labor, including manual replacement suppression',()=>{
  const r=require('./wycena-labor-norms-smoke').fixture(),baseline=clone(r.details()),parts=clone(r.FC.cabinetCutlist.getCabinetCutList(r.cab,'kuchnia'));
  r.FC.catalogSelectors.getQuoteRates=()=>clone(m.labor);
  assert.deepEqual(clone(r.details()),baseline);assert.deepEqual(clone(r.FC.cabinetCutlist.getCabinetCutList(r.cab,'kuchnia')),parts);
  r.cab.laborItems=[{rateId:'labor_mount_hinge',qty:1}];
  const selected=clone(r.details());
  assert.deepEqual(selected,baseline,'Factory assignment cannot change quantity or duplicate the automatic work');
  assert.ok(!selected.some(row=>row.sourceKind==='automatic-suppressed'), 'Factory automatic remains active');
 });
 test('material units/prices and hardware commercial values/quantities/technical replacement behavior come from current code',()=>{
  assert.deepEqual(m.materials,raw.materials);const h=s.FC.hardwareCatalog,tech=s.FC.hardwareTechnicalParams;
  for(const seed of raw.hardware){const item=m.hardware.find(r=>r.id===seed.id);assert.equal(item.catalogPriceGross,seed.catalogPriceGross);assert.equal(item.purchasePriceGross,seed.purchasePriceGross);assert.equal(item.price,h.resolveQuotePrice(item));assert.deepEqual(item.bundleItems,seed.bundleItems);assert.equal(item.hardwareUnit,seed.hardwareUnit);}
  for(const row of raw.technicalParams){const found=m.technicalParams.find(d=>d.category===row.category&&d.key===row.key);assert.ok(found);assert.equal(found.id,tech.normalizeDefinition(row).id);}
  const engine=s.FC.hardwareReplacementEngine;assert.ok(engine);assert.equal(first.runtime.existingProjectsChecked,false);
  const options={definitions:m.technicalParams,suppliers:m.suppliers,defaultVatRate:m.hardwareSettings.defaultVatRate};
  const normalizedRaw=new Map(raw.hardware.map(row=>[row.id,h.normalizeAccessory(row,()=>{throw Error('No ID');},{...m.hardwareSettings,hardwareSuppliers:m.suppliers,hardwareTechnicalParams:m.technicalParams})]));
  const describe=tech.createLegacyDescriber(m.technicalParams),normalizationContext={...m.hardwareSettings,hardwareSuppliers:m.suppliers,hardwareTechnicalParams:m.technicalParams};
  for(const row of raw.hardware)assert.deepEqual(clone(h.normalizeAccessory(row,()=>{throw Error('No ID');},normalizationContext,describe)),clone(normalizedRaw.get(row.id)),'Prepared technical definitions must preserve every field for '+row.id);
  const support=s.FC.hardwareSupportCatalog;
  assert.equal(support.seeds.length,14);
  for(const height of [6,8,10,12.5,15,18,20]){
   const [req]=support.requirements({legs:4,hangers:0,heightCm:height});
   assert.equal(req.catalogItemId,'hw_bivert_axilo_'+height*10);assert.equal(req.qty,4);assert.equal(req.expectedUnit,'szt.');
   const item=m.hardware.find(row=>row.id===req.catalogItemId);assert.equal(item.symbol,req.expectedSymbol);assert.ok(item.price>0&&item.price<10);assert.match(item.note,/opakowanie\/100/);
  }
  assert.equal(support.requirements({legs:4,hangers:0,heightCm:11})[0].catalogItemId,'hw_bivert_axilo_100');
  assert.equal(support.requirements({legs:4,hangers:0,heightCm:30})[0].catalogItemId,'hw_axilo_unconfirmed');
  assert.equal(support.requirements({legs:4,hangers:0})[0].catalogItemId,'hw_axilo_unconfirmed');
  const hanger=support.requirements({legs:0,hangers:2});
  assert.deepEqual(clone(hanger.map(row=>[row.catalogItemId,row.qty]).sort()),[
   ['hw_bivert_camar806_cover_left',1],['hw_bivert_camar806_cover_right',1],['hw_bivert_camar806_left',1],['hw_bivert_camar806_right',1]
  ]);
  assert.equal(Math.round(hanger.reduce((sum,row)=>sum+m.hardware.find(item=>item.id===row.catalogItemId).price*row.qty,0)*100)/100,8.28,'One left/right pair with two matching covers, existing20% markup');
  assert.ok(support.requirements({legs:0,hangers:4}).every(row=>row.qty===2));
  assert.equal(support.requirements({legs:0,hangers:3})[0].sourceIssue,'CABINET_HANGER_SIDES_UNCONFIRMED','An odd manual quantity cannot guess the side of a third hanger');
  // Stronger generator proof: ALL fields of ALL current input records equal the
  // runtime-normalized seed, not only three outputs of a pure comparison.
  // The unchanged engine has its independent exhaustive compatibility suite.
  for(const source of m.hardware)assert.deepEqual(clone(source),clone(normalizedRaw.get(source.id)));
  // Keep the 18 existing products and include the five Simal entries.
  const originalAndOpenings=m.hardware.filter(row=>!s.FC.hardwareDrawerCatalog.specFor(row.id)&&!/^hw_bivert_(?:axilo_|camar806_|blum_|lift_)/.test(row.id)&&!row.id.startsWith('hw_schach_camar816_')&&!row.id.startsWith('hw_gral_lift_duo_')&&!row.id.startsWith('hw_stolmet_lift_duo_')&&!row.id.startsWith('hw_bivert_cargo_')&&!row.id.startsWith('hw_realization_')&&!row.id.startsWith('hw_gtv_'));
  assert.equal(originalAndOpenings.length,21);
  assert.equal(originalAndOpenings.filter(row=>row.supplierId!=='simal').length,16);
  for(const source of originalAndOpenings)for(const candidate of originalAndOpenings){
   const compared=engine.compareItems(source,candidate,options),expected=engine.compareItems(normalizedRaw.get(source.id),candidate,options);
   assert.equal(compared.compatible,expected.compatible);assert.equal(compared.score,expected.score);assert.deepEqual(clone(compared.failures),clone(expected.failures));
  }
 });
 test('real catalog boot over a staged code image preserves protected RAW and can adopt the complete verified bundle',async()=>{
  const {codeGlobalRows}=await import('../sync/global-code-rebuild-plan.mjs'),rows=codeGlobalRows(m,c);rows.fc_materials_v1=rows.fc_sheet_materials_v1;rows.fc_services_v1=rows.fc_quote_rates_v1;
  const before=JSON.stringify(rows),scope={FC:{},console,TextEncoder,crypto:require('node:crypto').webcrypto};scope.window=scope;scope.localStorage={getItem:key=>rows[key]??null,
   setItem(key,value){if(rows[key]!=null&&rows[key]!==String(value))throw Error('LF_LEGACY_BOOT_WRITE_REFUSED');if(rows[key]!=null)rows[key]=String(value);},removeItem(){throw Error('LF_LEGACY_BOOT_WRITE_REFUSED');}};
  vm.createContext(scope);const load=file=>vm.runInContext(fs.readFileSync('js/app/'+file+'.js','utf8'),scope);
  for(const file of ['shared/constants','shared/storage','project/project-export-contract','cloud/global-data-contract','catalog/hardware-technical-params','catalog/hardware-catalog','catalog/hardware-support-catalog','catalog/hardware-lift-catalog','catalog/hardware-cargo-catalog','catalog/hardware-catalog-seed-data','catalog/hardware-drawer-catalog','catalog/hardware-catalog-seeds','catalog/catalog-domain','catalog/catalog-migration','catalog/catalog-storage-policy','pricing/labor-catalog-definitions','pricing/labor-catalog','catalog/catalog-store','settings/program-defaults-store','settings/business-costs-store','settings/company-profile-store'])load(file);
  const contract=scope.FC.globalDataContract;assert.doesNotThrow(()=>contract.validateBundle(contract.capture(scope.localStorage,Object.keys(contract.sources)).model));
  scope.FC.catalogStore.adoptVerified(m);assert.deepEqual(clone(scope.FC.catalogStore.getSheetMaterials()),m.materials);assert.deepEqual(clone(scope.FC.catalogStore.getQuoteRates()),m.labor);assert.deepEqual(clone(scope.FC.catalogStore.getAccessories()),m.hardware);
  assert.equal(Object.values(scope.FC.companyProfile.read().company).some(Boolean),false);assert.equal(JSON.stringify(rows),before);
 });
 test('factory purchase units reach existing untouched materials; explicit prices and supplier edits survive',async()=>{
  const {planPricingFactoryAdditions:plan}=await import('../sync/pricing-factory-additions.mjs');
  const current=clone(m),material=id=>current.materials.find(row=>row.id===id);
  for(const [id,unit,cost] of [['m4','m2',9.65],['m5','mb',6.2],['m7','mb',6.2]]){
   assert.equal(material(id).priceUnit,unit);assert.equal(material(id).purchasePrice,cost);
   delete material(id).purchasePrice;
   if(id!=='m4'){
    delete material(id).pricingMode;
    delete material(id).markupPercent;
    material(id).price=id==='m5'?10:20;
   }
  }
  Object.assign(material('m4'),{manufacturer:'Start',note:'Cena startowa za m² pleców.'});
  Object.assign(material('m7'),{price:0,purchasePrice:0,pricingMode:'manual'});
  for(const [id,cost] of [['strip',19.8],['profile',8.74]]){
   const row=current.hardware.find(row=>row.id==='hw_realization_'+id);
   assert.equal(row.hardwareUnit,'mb');assert.equal(row.purchasePriceGross,cost);
   row.note='Private supplier offer';
  }
  const result=plan({current,candidate:m,contract:c}).model;
  assert.deepEqual(result.hardware,current.hardware);
  assert.deepEqual(result.materials.filter(row=>['m4','m5','m7'].includes(row.id)).map(row=>row.purchasePrice),[9.65,6.2,0]);
  assert.equal(plan({current:result,candidate:m,contract:c}),null);
 });
 test('every technical HEXA/UZ-819 reference is available at its own catalog price and custom exact SKUs still win',async()=>{
  const {planPricingFactoryAdditions:plan}=await import('../sync/pricing-factory-additions.mjs');
  const old=clone(m);
  const sku='UA-HEXA-256-596-20M';
  const factory=old.hardware.find(row=>row.symbol===sku);
  Object.assign(factory,{id:'private_hexa_596',price:30,purchasePriceGross:15,markupPercent:100,priceUserEditedAt:'2026-12-13'});
  const missing='UZ-819480-20';
  old.hardware=old.hardware.filter(row=>row.symbol!==missing);
  const {model,added}=plan({current:old,candidate:m,contract:c});
  assert.equal(model.hardware.filter(row=>row.symbol===sku).length,1);
  assert.deepEqual(model.hardware.find(row=>row.symbol===sku),factory);
  assert.ok(added.hardware.some(id=>model.hardware.find(row=>row.id===id).symbol===missing));
  const design=m.hardware.filter(row=>/^UA-HEXA-|^UZ-819/.test(row.symbol));
  assert.equal(design.length,18);
  for(const row of design){
   assert.ok(row.purchasePriceGross>0&&row.supplierId&&row.priceUpdatedAt&&/https:\/\//.test(row.note));
   assert.ok(row.price>=row.purchasePriceGross);
  }
 });
 test('legacy untouched material cost defaults may be completed, with manual sale and zero VAT preserved',async()=>{
  const {planPricingFactoryAdditions:plan}=await import('../sync/pricing-factory-additions.mjs');
  const old=clone(m);
  const previous=old.materials.find(row=>row.id==='m1');
  Object.assign(previous,{price:280,note:'Cena startowa — sprawdzić przed realną ofertą.'});
  for(const field of ['purchasePrice','purchaseVat','purchaseEstimated','markupPercent','pricingMode'])delete previous[field];
  const custom=old.materials.find(row=>row.id==='m2');
  Object.assign(custom,{pricingMode:'manual',price:1200,purchaseVat:0,priceUserEditedAt:'2026-12-13'});
  const {model}=plan({current:old,candidate:m,contract:c});
  assert.equal(model.materials.find(row=>row.id==='m1').purchasePrice,429.10);
  assert.deepEqual(model.materials.find(row=>row.id==='m2'),custom);
  assert.equal(plan({current:model,candidate:m,contract:c}),null);
 });
 test('Simal gross prices per square metre are estimates, with one markup and preserved manual edits',async()=>{
  const {planPricingFactoryAdditions:plan}=await import('../sync/pricing-factory-additions.mjs');
  const current=clone(m);
  for(const [key,gross,sale] of [['mirror_4',250,375],['shelf_6',250,375],['f1_optiwhite',400,600],['f11_mirror',700,1050],['f11_lacobel',760,1140]]){
   const row=current.hardware.find(r=>r.id==='hw_simal_'+key);
   assert.deepEqual([row.hardwareUnit,row.supplierId,row.priceStatus,row.purchasePriceGross,row.markupPercent,row.price],['m²','simal','review',gross,50,sale]);
   assert.equal(row.supplierPrices.find(p=>p.useForQuote).supplierId,'simal');
   assert.equal(row.starterPrice,true);
  }
  const mirror=current.hardware.find(r=>r.id==='hw_simal_mirror_4');
  const context={...m.hardwareSettings,hardwareSuppliers:m.suppliers,hardwareTechnicalParams:m.technicalParams};
  Object.assign(mirror,clone(s.FC.hardwareCatalog.normalizeAccessory({...mirror,quotePriceGross:431,pricingMode:'manualPrice',priceUserEditedAt:'2026-12-22'},null,context)));
  assert.equal(mirror.price,431);
  current.hardware=current.hardware.filter(r=>r.id!=='hw_simal_shelf_6');
  const result=plan({current,candidate:m,contract:c});
  assert.deepEqual(result.added.hardware,['hw_simal_shelf_6']);
  assert.deepEqual(result.model.hardware.find(r=>r.id===mirror.id),mirror);
  assert.equal(plan({current:result.model,candidate:m,contract:c}),null);
 });
 test('approved pricing additions preserve every existing row and private/zero price; repeated update is a no-op',async()=>{
  const {planPricingFactoryAdditions:plan,matchesApprovedPricingAdditions:matches}=await import('../sync/pricing-factory-additions.mjs');
  const old=clone(m),newLabor=new Set(['project_design_concept','project_design_adaptation','pdf_fridge_unpack','pdf_hood_unpack','pdf_fridge_front_mount','pdf_hood_drawer_adjust','pdf_hob_unpack','pdf_fridge_free_mount','pdf_dishwasher_unpack','labor_channel_install','labor_channel_workshop','labor_handle_layout','labor_handle_install','pdf_tipon_drill','pdf_tipon_insert','pdf_tipon_plate','pdf_lift_other_prepare','pdf_lift_other_mount','pdf_lift_hki_prepare','pdf_lift_hki_mill_partial','pdf_lift_hki_mill_full','pdf_lift_arms','pdf_lift_stabilizer_cut','pdf_lift_stabilizer_mount','pdf_lift_other_pack','pdf_lift_other_rehang','pdf_lift_other_gap_adjust','pdf_cargo_auto_runner','pdf_cargo_auto_catch','pdf_cargo_auto_fit','pdf_cargo_auto_tall_prepare','pdf_cargo_auto_tall_mount']);
  old.materials=old.materials.filter(row=>!/^m_(drawer_bottom_|kitchen_)/.test(row.id));
  old.hardware=old.hardware.filter(row=>!s.FC.hardwareDrawerCatalog.specFor(row.id)&&!row.id.startsWith('hw_bivert_axilo_')&&!row.id.startsWith('hw_bivert_camar806_')&&!row.id.startsWith('hw_bivert_blum_')&&!row.id.startsWith('hw_bivert_lift_')&&!row.id.startsWith('hw_schach_camar816_')&&!row.id.startsWith('hw_gral_lift_duo_')&&!row.id.startsWith('hw_stolmet_lift_duo_')&&!row.id.startsWith('hw_bivert_cargo_')&&!['hw_seed_gtv_hexa_96_black','hw_seed_blum_tipon_long_956a1004'].includes(row.id));
  old.hardware=old.hardware.filter(row=>!row.id.startsWith('hw_realization_')&&!row.id.startsWith('hw_gtv_')&&!row.id.startsWith('hw_simal_'));
  old.suppliers=old.suppliers.filter(row=>row.id!=='simal');
  old.manufacturers=old.manufacturers.filter(name=>name!=='Simal');
  old.labor=old.labor.filter(row=>!newLabor.has(row.id)&&!row.id.startsWith('realization_'));old.suppliers=old.suppliers.filter(row=>!['castorama','mago','bimeb','rik','wip_rumia','mf_akcesoria','intar','belmeb','schachermayer','stolmet'].includes(row.id));
  old.technicalParams.find(row=>row.category==='Zawiasy'&&row.key==='klasa_kata').options=old.technicalParams.find(row=>row.category==='Zawiasy'&&row.key==='klasa_kata').options.filter(value=>value!=='AVENTOS HF środkowy134°');
  old.technicalParams.find(row=>row.category==='Szuflady / prowadnice'&&row.key==='profil_szuflady').options=['M','N','H','niska','średnia','wysoka'];
  old.technicalParams.find(row=>row.category==='Szuflady / prowadnice'&&row.key==='kolor_okucia').options=['biały','szary','antracyt'];
  old.materials[0].price=987;old.materials[0].pricingMode='manual';old.materials[0].priceUserEditedAt='2026-11-23';
  old.materials.push({...clone(m.materials.find(row=>row.id==='m_drawer_bottom_16_white')),price:0,purchasePrice:0,priceUserEditedAt:'2026-11-23'});
  const before=JSON.stringify(old),candidateBefore=JSON.stringify(m),result=plan({current:old,candidate:m,contract:c});
  assert.ok(result);assert.equal(JSON.stringify(old),before);assert.equal(JSON.stringify(m),candidateBefore);
  for(const domain of Object.keys(old).filter(domain=>domain!=='technicalParams'))assert.deepEqual(clone(Array.isArray(old[domain])?result.model[domain].slice(0,old[domain].length):result.model[domain]),old[domain],domain+' existing data');
  for(const [index,row]of old.technicalParams.entries()){const updated=result.model.technicalParams[index];assert.deepEqual({...updated,options:row.options},row);assert.deepEqual(updated.options?.slice(0,row.options?.length),row.options);}
  assert.equal(result.model.materials.find(row=>row.id==='m_drawer_bottom_16_white').price,0);
  for(const id of ['m_drawer_bottom_10_white','m_drawer_bottom_10_grey','m_drawer_bottom_16_grey'])assert.ok(result.added.materials.includes(id));
  assert.ok(result.added.suppliers.includes('simal'));assert.ok(result.added.manufacturers.includes('Simal'));
  assert.equal(result.added.hardware.length,455);assert.ok(result.added.hardware.includes('hw_realization_silicone'));assert.ok(result.added.suppliers.includes('castorama'));for(const id of ['hw_intar_drawer_427212','hw_bivert_drawer_12620','hw_bivert_drawer_13305','hw_bivert_drawer_13963','hw_bivert_drawer_136865','hw_wior_drawer_12212','hw_wior_drawer_12214','hw_bivert_drawer_14536','hw_belmeb_double_450_65_white','hw_belmeb_double_500_65_white','hw_belmeb_double_550_65_white'])assert.ok(result.added.hardware.includes(id));assert.equal(result.added.labor.length,133);assert.ok(result.added.suppliers.includes('mago'));assert.ok(!result.added.suppliers.includes('bimeb'));assert.ok(result.added.suppliers.includes('schachermayer'));assert.ok(result.model.technicalParams.find(row=>row.category==='Zawiasy'&&row.key==='klasa_kata').options.includes('AVENTOS HF środkowy134°'));assert.ok(result.added.suppliers.includes('rik'));assert.ok(result.added.suppliers.includes('belmeb'));assert.ok(result.added.suppliers.includes('wip_rumia'));assert.ok(result.model.technicalParams.find(row=>row.category==='Szuflady / prowadnice'&&row.key==='profil_szuflady').options.includes('A'));
  const withOldSink=clone(result.model),sink=withOldSink.labor.find(row=>row.id==='realization_sink');
  sink.timeBlockHours=0.5;
  assert.equal(plan({current:withOldSink,candidate:m,contract:c}).model.labor.find(row=>row.id===sink.id).timeBlockHours,1);
  sink.priceUserEditedAt='2026-12-01';
  assert.equal(plan({current:withOldSink,candidate:m,contract:c}),null,'A private sink norm is preserved');
  assert.equal(plan({current:result.model,candidate:m,contract:c}),null);
  assert.equal(matches({current:old,remote:result.model,candidate:m,contract:c}),true,'A second installation recognizes only the exact approved additive upgrade');
  const conflicting=clone(result.model);conflicting.materials[0].price=1;
  assert.equal(matches({current:old,remote:conflicting,candidate:m,contract:c}),false,'A competing private price remains a startup conflict');
  const unrelated=clone(result.model);unrelated.company.company.displayName='Different owner company';
  assert.equal(matches({current:old,remote:unrelated,candidate:m,contract:c}),false,'Unrelated global changes cannot masquerade as approved additions');
  assert.equal(JSON.stringify(old),before);assert.equal(JSON.stringify(m),candidateBefore);
  assert.deepEqual(result.model.company,old.company);assert.deepEqual(result.model.stock,old.stock);assert.deepEqual(result.model.hardwareSettings,old.hardwareSettings);
 });
 test('approved norms close missing hourly-rate dependencies without replacing private rate identities or prices',async()=>{
  const {planPricingFactoryAdditions:plan}=await import('../sync/pricing-factory-additions.mjs');
  const fresh=clone(m),ids=new Set(['labor_channel_install','labor_channel_workshop','labor_handle_layout','labor_handle_install','pdf_tipon_drill','pdf_tipon_insert','pdf_tipon_plate','pdf_lift_other_prepare','pdf_lift_other_mount','pdf_lift_hki_prepare','pdf_lift_hki_mill_partial','pdf_lift_hki_mill_full','pdf_lift_arms','pdf_lift_stabilizer_cut','pdf_lift_stabilizer_mount','pdf_lift_other_pack','pdf_lift_other_rehang','pdf_lift_other_gap_adjust','pdf_cargo_auto_runner','pdf_cargo_auto_catch','pdf_cargo_auto_fit','pdf_cargo_auto_tall_prepare','pdf_cargo_auto_tall_mount']);
  fresh.labor=fresh.labor.filter(row=>!ids.has(row.id)&&!['workshop','assembly'].includes(row.rateKey||row.rateCode||row.rateType));
  assert.doesNotThrow(()=>c.validateBundle(fresh));
  const before=JSON.stringify(fresh),result=plan({current:fresh,candidate:m,contract:c});
  assert.equal(JSON.stringify(fresh),before);assert.doesNotThrow(()=>c.validateBundle(result.model));
  assert.equal(result.model.labor.filter(row=>row.systemRate).length,5);
  assert.equal(plan({current:result.model,candidate:m,contract:c}),null);
  const privateRates=clone(fresh);privateRates.labor.push({...clone(m.labor.find(row=>row.rateKey==='assembly')),id:'private-assembly-rate',price:0,name:'Private assembly'});
  const preserved=plan({current:privateRates,candidate:m,contract:c}).model;
  assert.deepEqual(preserved.labor.find(row=>row.id==='private-assembly-rate'),privateRates.labor.at(-1));
  assert.equal(preserved.labor.some(row=>row.id==='labor_rate_assembly'),false);
 });
 for(const [name,fn]of tests){await fn();console.log('PASS '+name);}console.log(`CODE GLOBAL CATALOGS: ${tests.length}/${tests.length} PASS`);
})().catch(error=>{console.error(error.stack||error.code||error.message||'CODE_FACTORY_TEST_FAILED');process.exitCode=1;});
