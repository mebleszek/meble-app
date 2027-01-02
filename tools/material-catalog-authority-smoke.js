'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {fixture}=require('./project-navigation-blockers-smoke');
const clone=v=>JSON.parse(JSON.stringify(v));
async function main(){
 const r=fixture();for(const file of ['js/app/optimizer/speed-max-sheet-plan.js','js/app/optimizer/speed-max-half-sheet.js','js/app/rozrys/rozrys-sheet-model.js','js/app/rozrys/rozrys-stock.js'])vm.runInContext(fs.readFileSync(file,'utf8'),r.s,{filename:file});const f=r.FC,c=f.catalogStore,a=f.wycenaCoreMaterialPlan,sel=f.catalogSelectors,normalize=c.normalizeMaterialRow;let count=0;
 const hdf=sel.findSheetMaterial('HDF 3mm biała');assert.equal(hdf.id,'m4');assert.equal(sel.findSheetMaterial('HDF biały 3 mm').id,hdf.id);assert.equal(sel.findSheetMaterial('HDF 5mm biała'),null);assert.equal(sel.findSheetMaterial('HDF 3mm biała',[hdf,{...hdf,id:'other'}]),null);count++;
 const manual=normalize({id:'old',materialType:'laminat',name:'Old',price:123,priceUnit:'sheet'});assert.equal(manual.price,123);assert.equal(manual.pricingMode,undefined,'Legacy implicit manual mode stays opt-in metadata');assert.equal(manual.purchasePrice,undefined);assert.equal(manual.sheetWidthMm,undefined);assert.equal(normalize({...manual,price:0}).price,0);assert.equal(normalize({...manual,pricingMode:'markup',purchasePrice:100,markupPercent:20}).price,120);assert.equal(normalize({...manual,pricingMode:'markup',purchasePrice:0,markupPercent:20}).price,0);count++;
 const seeds=c.getSheetMaterials();for(const [id,oldPrice,newPrice]of [['m5',3,7.44],['m7',5,7.44]]){const current=seeds.find(x=>x.id===id),old={...current,price:oldPrice};delete old.pricingMode;delete old.markupPercent;delete old.purchasePrice;delete old.aliases;assert.equal(normalize(old).price,newPrice);assert.equal(normalize({...old,name:old.name+' custom'}).price,oldPrice);assert.equal(normalize({...old,priceUserEditedAt:'2026-11-01'}).price,oldPrice);assert.equal(normalize({...old,price:0}).price,0);assert.equal(normalize({...old,pricingMode:'manual'}).price,oldPrice);}count++;
 for(const thickness of [10,16])for(const color of ['white','grey']){
  const bottom=seeds.find(row=>row.id==='m_drawer_bottom_'+thickness+'_'+color);
  assert.ok(bottom,'Both 10 mm bottom colours must be available');
  const sample=[{w:1000,h:500,qty:1}];
  for(const bad of [{...bottom,price:NaN},{...bottom,price:-1},{...bottom,price:0},{...bottom,thicknessMm:18},{...bottom,sheetWidthMm:0}])assert.throws(()=>a.buildMaterialLine(bottom.name,sample,bad,{}),e=>e.code==='material_catalog_unresolved','Unconfirmed drawer material cannot become a zero-price or wrong-thickness quote');
  assert.equal(a.buildMaterialLine(bottom.name,sample,{...bottom,price:0,priceUserEditedAt:'2026-11-23'},{}).total,0,'An explicitly saved zero price remains an intentional zero');
  assert.equal(bottom.purchasePrice,200);assert.equal(bottom.priceUnit,'sheet');assert.equal(bottom.billingIncrement,'m2');assert.equal(bottom.thicknessMm,thickness);
  assert.equal(sel.materialFormat(bottom.name).thickness,thickness,'ROZRYS uses a separate physical 10 mm material');
  const line=a.buildMaterialLine(bottom.name,[{w:1000,h:500,qty:1}],bottom,{});
  assert.equal(line.billedAreaM2,1,'Keep the existing whole-m² billing rule');
  assert.ok(Math.abs(line.qty-1/(2.8*2.07))<1e-10,'A sheet purchase price is converted to billed m²');
  assert.equal(line.unitPrice,200);
  assert.equal(normalize({...bottom,pricingMode:'manual',price:123,priceUserEditedAt:'2026-11-23'}).price,123,'Never overwrite a private price with a factory starter');
 }
 const projected={id:'m5',materialType:'obrzeże',manufacturer:'Start',symbol:'PCV-STD',name:'Obrzeże PCV standard',price:3,priceUnit:'mb',hasGrain:false,starterPrice:true,priceUserEditedAt:'',note:''};
 const approved=c.applyApprovedMaterialRules([projected]);assert.equal(approved[0].price,7.44);assert.deepEqual(clone(c.applyApprovedMaterialRules(approved)),clone(approved));
 for(const patch of [{note:'custom'},{priceUserEditedAt:'2026-11-01'},{sheetWidthMm:2500},{price:0},{aliases:[]},{markupPercent:0},{pricingMode:'manual'}]){const row={...projected,...patch};assert.equal(c.applyApprovedMaterialRules([row])[0].price,row.price);}
 const privateRow={...projected,id:'synthetic-private-pcv',price:0,starterPrice:false,priceUserEditedAt:'2026-11-01T00:00:00.000Z',note:'PRIVATE LEGACY MUST REMAIN EXACT'};assert.deepEqual(clone(normalize(privateRow)),privateRow);assert.deepEqual(clone(c.applyApprovedMaterialRules([privateRow])),[privateRow]);
 assert.equal(Object.hasOwn(manual,'markupPercent'),false);assert.equal(Object.hasOwn(manual,'aliases'),false);count++;
 const areaParts=[{w:1000,h:100,qty:10}];assert.equal(a.partAreaM2(areaParts),1);assert.equal(a.buildMaterialLine(hdf.name,areaParts,hdf,{}).qty,1);assert.equal(a.buildMaterialLine(hdf.name,[{w:1000001,h:1,qty:1}],hdf,{}).qty,2);assert.equal(a.buildMaterialLine(hdf.name,[{w:1000,h:1000,qty:0}],hdf,{}).qty,0);count++;
 const front=seeds.find(x=>x.materialType==='lakier');assert.equal(a.buildMaterialLine(front.name,[{w:300,h:720,qty:1}],front,{}).qty,.216);count++;
 const mat=seeds.find(x=>x.id==='m1'),small=[{w:500,h:500,qty:1,name:'Bok'}],large=[{w:1500,h:1500,qty:1,name:'Bok'}];
 const smallPlan=await a.computePlanForMaterial(mat.name,small),largePlan=await a.computePlanForMaterial(mat.name,large);
 assert.equal(a.buildMaterialLine(mat.name,small,{...mat,billingIncrement:'half-sheet'},smallPlan).qty,.5);assert.equal(a.buildMaterialLine(mat.name,large,{...mat,billingIncrement:'half-sheet'},largePlan).qty,1);assert.equal(a.buildMaterialLine(mat.name,large,{...mat,billingIncrement:'sheet'},largePlan).qty,1);count++;
 assert.equal(a.buildMaterialLine(mat.name,small,{...mat,priceUnit:'m2',billingIncrement:'sheet'},smallPlan).qty,5.796);assert.equal(a.buildMaterialLine(mat.name,small,{...mat,priceUnit:'sheet',billingIncrement:'m2'},{}).qty,1/5.796);assert.equal(a.buildMaterialLine(mat.name,[],mat,{plan:{sheets:[]}}).qty,0);count++;
 const aggregate=f.rozrysScope.aggregatePartsForProject(['room_k','room_s'],{safeGetProject:()=>r.s.projectData,getRooms:()=>['room_k','room_s'],getCabinetCutList:(_cab,room)=>[{name:'Bok',material:mat.name,a:50,b:50,qty:1}],resolveRozrysPartFromSource:p=>({materialKey:p.material,name:p.name,w:p.a*10,h:p.b*10,qty:p.qty,sourceSig:p.material+'-Bok',direction:'default'})});
 assert.equal(aggregate.materials.length,1);assert.equal(aggregate.groups[mat.name].allParts[0].qty,2);const both=await a.computePlanForMaterial(mat.name,aggregate.groups[mat.name].allParts);assert.equal(a.buildMaterialLine(mat.name,aggregate.groups[mat.name].allParts,mat,both).qty,1);count++;
 assert.throws(()=>a.buildMaterialLine(mat.name,small,mat,{}),/Nie potwierdzono kompletnego/);assert.throws(()=>a.buildMaterialLine(mat.name,small,mat,{plan:{sheets:[],workerFailed:true}}),/Nie potwierdzono kompletnego/);assert.throws(()=>a.buildMaterialLine(mat.name,[...small,...small],mat,smallPlan),/Nie potwierdzono kompletnego/);assert.equal(a.buildMaterialLine(mat.name,[],mat,{plan:{sheets:[{placements:[]}]}}).qty,0);count++;
 assert.throws(()=>normalize({...manual,pricingMode:'markup'}),/MATERIAL_PURCHASE_PRICE_REQUIRED/);count++;
 assert.equal(f.rozrysSheetModel.billableSheetFraction({placements:[{x:0,y:0,w:1300,h:1900}],realHalfBoardW:1400,realHalfBoardH:2070},{width:2800,height:2070},10),.5);count++;
 const legacyHdf={...hdf,name:'HDF biały 3 mm',price:77};delete legacyHdf.sheetWidthMm;delete legacyHdf.sheetHeightMm;delete legacyHdf.thicknessMm;c.savePriceList('materials',seeds.map(x=>x.id==='m4'?legacyHdf:x));assert.equal(sel.findSheetMaterial('HDF 3mm biała').price,77);assert.equal(sel.findSheetMaterial('HDF 3mm biała').billingIncrement,'m2');count++;
 const renamed={...mat,name:'Moja płyta',aliases:[mat.name]};c.savePriceList('materials',c.getSheetMaterials().map(x=>x.id==='m1'?renamed:x));assert.equal(sel.findSheetMaterial(mat.name).id,'m1');assert.equal(sel.findSheetMaterial({materialId:'m1'}).name,'Moja płyta');count++;
 if(!f.globalDataContract)vm.runInContext(fs.readFileSync('js/app/cloud/global-data-contract.js','utf8'),r.s);for(const row of c.getSheetMaterials())f.globalDataContract.schemas.materials(row,'material');const incomplete={...mat,pricingMode:'markup'};delete incomplete.purchasePrice;assert.throws(()=>f.globalDataContract.schemas.materials(incomplete,'material'),/GLOBAL_REQUIRED_FIELD/);assert.throws(()=>f.globalDataContract.schemas.materials({...mat,pricingMode:'markup',purchasePrice:100,markupPercent:20,price:999},'material'),/GLOBAL_VALUE_INVALID/);assert.throws(()=>f.globalDataContract.schemas.materials({...mat,hiddenMaterialHack:1},'material'),/GLOBAL_UNKNOWN_FIELD/);count++;
 const channel={width:60,height:82,openingSystem:'korytkowy',bodyColor:'Moja płyta',details:{channelOrientation:'horizontal'}};
 const extra=(cab,scope)=>f.materialTabData.addChannelEdges({body:0,front:0,total:0},cab,scope);
 assert.equal(extra(channel).body,1.2);
 assert.equal(extra({...channel,details:{channelOrientation:'vertical'}}).total,1.64);
 assert.equal(extra({...channel,bodyPcvMode:'front'}).front,1.2);
 assert.equal(extra(channel,{includeCorpus:false}).total,0,'Front-only selection excludes a board channel');
 assert.equal(extra(channel,{kind:'material',material:'Unrelated'}).total,0,'Other material gets no channel PCV');
 assert.equal(extra({...channel,openingSystem:'podchwyt'}).total,0);
 assert.throws(()=>extra({...channel,details:{channelOrientation:'bad'}}),/Nie potwierdzono PCV korytka/);
 count++;
 const channelQty=f.workQuantityFacts.getCabinetFact({},channel,'opening.channel_count');
 assert.equal(channelQty.value,1);assert.equal(channelQty.available,true);
 const rates={workshop:150,assembly:250};
 for(const [id,hours,price]of [['labor_channel_install',.5,125],['labor_channel_workshop',5/60,12.5]]){
  const row=f.laborCatalogDefinitions.DEFAULT_LABOR_DEFINITIONS.find(row=>row.id===id);
  assert.ok(row,id);const result=f.laborCatalog.calculateDefinition(row,{quantity:channelQty.value,hourlyRates:rates});
  assert.equal(result.pricedHours,hours);assert.equal(result.total,price);
  assert.equal(f.laborCatalog.calculateDefinition(row,{quantity:0,hourlyRates:rates}).total,0);
 }
 count++;
 const fronts=[{name:'Front',qty:2,a:40,b:82}],opening={id:'opening',type:'wisząca',subType:'standardowa',width:80,height:82,depth:36,frontCount:2,details:{}};
 const openingInfo=mode=>f.cabinetHardwareRequirements.getOpeningInfo({},Object.assign({},opening,{openingSystem:mode}),fronts);
 assert.equal(openingInfo('uchwyt klienta').handleQty,2);assert.equal(openingInfo('uchwyt klienta').hexaQty,0);
 assert.equal(openingInfo('krawędziowy HEXA GTV').hexaQty,2);
 assert.equal(openingInfo('TIP-ON').tiponQty,2);assert.equal(openingInfo('TIP-ON').handleQty,0);
 const mixed={...opening,openingSystem:'TIP-ON',drawerRequirements:[{qty:1,technical:{drawerKind:'box',usage:'frontowa'}}]};
 assert.equal(f.cabinetHardwareRequirements.getOpeningInfo({},mixed,[{qty:3,a:60,b:20}]).tiponQty,2,'A drawer excludes only its own door plunger; independent doors retain theirs');
 assert.equal(f.cabinetHardwareRequirements.getOpeningInfo({},mixed,[]).code,'OPENING_FRONTS_UNCONFIRMED','A drawer/front mismatch cannot invent a negative count');
 assert.equal(openingInfo('podchwyt').handleQty,0);assert.equal(openingInfo('korytkowy').handleQty,0);
 assert.equal(openingInfo('nakładany UZ-819 GTV').handleQty,2);
 const H=f.cabinetHandles;
 const routed={...opening,openingSystem:'Frez UKW wybiórczy'};
 const millFace={kind:'door',width:1400,height:800,fromFloor:100,hinge:'left',handleKey:'door-1'};
 assert.equal(H.catalog.ukw.length,H.catalog.hexa.length);
 H.catalog.ukw.forEach((row,index)=>{
   const a=H.resolve(routed,millFace,{},row.sku),b=H.resolve({...opening,openingSystem:H.HEXA},millFace,{},H.catalog.hexa[index].sku);
   assert.equal(a.issue,undefined);assert.equal(a.kind,'ukw');
   assert.equal(a.model.length,b.model.length);assert.equal(a.center,b.center);assert.equal(a.edge,b.edge);
 });
 assert.equal(f.cabinetHardwareRequirements.getOpeningInfo('kuchnia',routed,[{qty:2}]).handleQty,0);
 for(const [axis,d,hexa,uz] of [['horizontal',300,96,129],['horizontal',450,190,161],['horizontal',600,225,225],
  ['horizontal',1210,596,439],['vertical',720,290,129],['vertical',2000,796,225],['horizontal',250,96,undefined]]){
  assert.equal(H.chooseSize('hexa',axis,d)?.model.length,hexa);
  assert.equal(H.chooseSize('uz',axis,d)?.model.length,uz);
 }
 assert.equal(H.chooseSize('hexa','horizontal',300).fallback,true);
 assert.equal(H.chooseSize('hexa','horizontal',288).model.length,50,'Strictly below the lower bound on fallback');
 assert.equal(H.chooseSize('hexa','horizontal',600,row=>row.length!==225).model.length,290);
 const tall={...opening,type:'stojąca',openingSystem:H.HEXA};
 const tallFront={kind:'door',width:600,height:2000,fromFloor:100,hinge:'left',handleKey:'door-1'};
 assert.equal(H.resolve(tall,tallFront).issue,'OPENING_HANDLE_TALL_HEXA');
 assert.equal(H.resolve(tall,tallFront,{orientation:'vertical'}).heightFromFloor,950);
 assert.equal(H.resolve({...tall,openingSystem:H.UZ},tallFront,{orientation:'vertical'}).x,563);
 const door={kind:'door',width:600,height:720,fromFloor:100,hinge:'left',handleKey:'door-1'};
 const uz={...opening,openingSystem:H.UZ};
 assert.equal(H.resolve(uz,door).y,656);
 const low={...uz,type:'stojąca'};
 assert.equal(H.resolve(low,{...door,kind:'drawer'},{orientation:'vertical'}).y,360);
 assert.equal(H.resolve(low,{...door,kind:'flap'},{hinges:{'door-1':'bottom'}}).y,64);
 const left=H.resolve(low,door,{orientation:'vertical',hinges:{'door-1':'right'}});
 assert.equal(left.x,37);
 assert.equal(left.y-H.mountedSpan(left.model)/2,64);
 const placed=H.resolve({...low,openingSystem:H.HEXA},{...door,cornerEnd:'left'});
 assert.equal(placed.range[0],placed.model.length/2+24);
 const override={center:300,orientation:'horizontal',series:'uz',edge:'top',sku:'UZ-819192-20'};
 assert.equal(H.resolve(low,door,{overrides:{'door-1':override}}).x,300);
 assert.equal(H.resolve(low,{...door,width:300},{overrides:{'door-1':override}}).issue,'OPENING_HANDLE_OVERRIDE_CONFLICT');
 assert.equal(H.resolve(low,door,{orientation:'vertical',overrides:{'door-1':override}}).issue,'OPENING_HANDLE_OVERRIDE_CONFLICT');
 const narrow={...opening,width:25,frontCount:1,openingSystem:H.UZ};
 const ready={...opening,id:'ready',openingSystem:H.UZ};
 const hood={...ready,id:'hood',subType:'okap',details:{hoodVariant:'z_szufladka',hoodDrawerHeightCm:4.5}};
 const room={cabinets:[hood,ready,narrow],sets:[],fronts:[],settings:{legHeight:10}};
 for(const cab of room.cabinets)room.fronts.push(...f.cabinetFronts.previewFrontsForCabinet(room,cab).map(front=>({...front,cabId:cab.id})));
 const openingParts=cab=>f.cabinetCutlist.getCabinetCutList(cab,room).filter(part=>part.hardwareRequirement?.kind==='opening');
 {
 const draft={...ready,id:'wall',width:30,height:40,frontCount:2};
 const review=(patch={},data=room)=>H.reviewDraft(data,{...draft,...patch});
 const before=JSON.stringify(room);
 const options=review().options,choice=name=>options.find(row=>row.value===name).changes;
 assert.match(review().title,/150.*290/);
 assert.equal(review({width:58}),null,'Two 290 mm fronts are not narrow');
 assert.equal(review({width:57.9}),null,'One 290 mm front does not satisfy the two-front condition');
 assert.ok(review({width:57.8}).options.some(row=>row.value==='keep'));
 assert.ok(review({width:56,openingSystem:'uchwyt klienta'}).options.some(row=>row.value==='single'));
 assert.equal(choice('single').frontCount,1);
 assert.equal(choice('tip').openingSystem,'TIP-ON');
 assert.equal(choice('turn').handleOrientation,'vertical');
 assert.equal(choice('short').handleFitSku,'UZ-819096-20');
 const milled={width:18,frontMaterial:'lakier',openingSystem:'Frez UKW wybiórczy'};
 const shortCut=review(milled).options.find(row=>row.value==='short');
 assert.equal(shortCut.changes.handleFitSku,'UKW-50');
 assert.equal(openingParts({...draft,...milled,...shortCut.changes}).length,0,'A cut is never a purchased handle');
 assert.deepEqual({...review({width:23}).options.find(row=>row.value==='single').changes},{frontCount:1,handleOrientation:'vertical'});
 assert.equal(review({width:23,height:25}).options.find(row=>row.value==='single').changes.openingSystem,'TIP-ON');
 assert.ok(!review({width:23}).options.some(row=>row.value==='short'),'A 129 mm handle cannot be placed on a 115 mm door');
 assert.ok(!review({frontCount:1,width:20,height:30}).options.some(row=>row.value==='turn'),'Do not propose an impossible turn');
 for(const [key,qty] of [['single',1],['turn',2],['short',2]]){
   const value={...draft,...choice(key)};
   const data={...room,cabinets:[value],fronts:f.cabinetFronts.previewFrontsForCabinet(room,value)};
   const parts=f.cabinetCutlist.getCabinetCutList(value,data).filter(p=>p.hardwareRequirement?.kind==='opening');
   assert.equal(parts[0].hardwareRequirement.expectedSymbol,'UZ-819096-20');
   assert.equal(parts[0].qty,qty);
 }
 const manual={...room,drawing2d:{handleLayouts:{wall:{orientation:'horizontal',overrides:{'door-1':{...override,edge:'bottom'}}}}}};
 assert.ok(review({},manual).options.some(row=>row.value==='turn'&&row.reset));
 assert.equal(manual.drawing2d.handleLayouts.wall.overrides['door-1'].center,300);
 assert.equal(H.get(manual,{...draft,handleOrientation:'vertical'}).orientation,'horizontal','Drawing correction has precedence');
 assert.equal(JSON.stringify(room),before,'Checking suggestions must not persist the draft');
 const shared=H.reviewDraft(room,{...draft,type:'stojąca',setId:'test',height:82},'vertical',{params:{presetId:'C',w:30,hB:82,hTop:130}});
 assert.ok(shared.options.some(row=>row.value==='single')&&shared.options.some(row=>row.value==='keep'));
 }
 const hoodOpening=openingParts(hood);
 const bodyHeight=hood.height-4.5;
 assert.equal(f.cabinetCutlist.getCabinetCutList(hood,room).find(p=>p.name==='Bok').a,bodyHeight);
 assert.equal(f.cabinetCutlist.backGeometry(hood,room).backHeightCm,bodyHeight-.5);
 assert.equal(f.cabinetCutlist.bodyHeightCm({...hood,details:{hoodVariant:'podszafkowa'}},room),hood.height);
 assert.deepEqual(clone(hoodOpening.map(part=>[part.hardwareRequirement.expectedSymbol,part.qty])),[['UZ-819128-20',2]],'The hood pull-out trim is not a furniture front');
 assert.doesNotThrow(()=>f.projectLocalRoomContract.validate(room),'An unresolved handle must not block saving otherwise valid cabinet geometry');
 assert.equal(openingParts(narrow)[0].hardwareRequirement.fitIssue,'OPENING_HANDLE_FIT_UNCONFIRMED');
 assert.equal(openingParts(narrow)[0].qty,0,'An unresolved handle is not purchasable');
 assert.ok(f.cabinetCutlist.getCabinetCutList(narrow,room).some(part=>part.a>0&&part.b>0&&part.name.includes('Front')),'Cutlist retains the actual front');
 const batch=fixture();
 assert.equal(await batch.open(),true);
 const draft=clone(room);
 draft.cabinets.forEach(cab=>{cab.openingSystem='uchwyt klienta';});
 draft.preferences={zones:{upper:{openingSystem:H.UZ}}};
 batch.s.projectData.room_k=draft;
 const saveConfirmed=batch.FC.project.saveConfirmed;
 batch.FC.project.saveConfirmed=(value,options)=>{
  batch.FC.projectLocalRoomContract.validate(value.room_k);
  return saveConfirmed(value,options);
 };
 const bulkSelection=vm.runInContext('({zones:{upper:true},fields:{opening:true}})',batch.s);
 const saved=batch.FC.roomPreferencesBulkApply.apply('room_k',bulkSelection);
 assert.equal(saved.ok,true,JSON.stringify(saved));
 const reopened=fixture(batch.seed()).record().projectData.room_k;
 assert.deepEqual(clone(reopened.cabinets.map(cab=>cab.openingSystem)),[H.UZ,H.UZ,H.UZ]);
 assert.deepEqual(clone(reopened.fronts),draft.fronts,'Changing the handle preserves front dimensions and finishes');
 for(const [id,rate,minutes]of [['labor_handle_layout','assembly',5],['labor_handle_install','assembly',1],['pdf_tipon_drill','workshop',5],['pdf_tipon_insert','workshop',1],['pdf_tipon_plate','assembly',1]]){
  const row=f.laborCatalogDefinitions.DEFAULT_LABOR_DEFINITIONS.find(row=>row.id===id);assert.equal(row.rateType,rate);
  assert.ok(Math.abs(f.laborCatalog.calculateDefinition(row,{quantity:2,hourlyRates:rates}).total-2*minutes/60*rates[rate])<.01);
  assert.equal(f.laborCatalog.calculateDefinition(row,{quantity:0,hourlyRates:rates}).total,0);
 }
 assert.equal(f.laborCatalogDefinitions.LABOR_REPLACEMENTS.pdf_handle_screw[0],'labor_handle_install','Old screw quantities have a separate legacy ID; never reinterpreted as handle quantities');
 for(const [id,price]of [['hw_seed_gtv_hexa_96_black',5.71],['hw_seed_blum_tipon_long_956a1004',17.9]])assert.equal(c.getAccessories().find(row=>row.id===id).purchasePriceGross,price);
 count++;
 // Exercise the real quotation resolver at its hardware boundary with pinned
 // opening requirements. Catalog edits remain live and are not a fit cache.
 const originalParts=f.cabinetCutlist.getCabinetCutList,originalCabs=f.wycenaCoreSource.selectedCabinets;
 const originalRoomSources=f.roomQuoteSources,originalAccessories=c.getAccessories;
 try{
  let req=f.cabinetHardwareRequirements.getOpeningRequirements({},Object.assign({},opening,{openingSystem:'krawędziowy HEXA GTV'}),fronts)[0];
  const priceId='hw_seed_gtv_hexa_96_black';
  assert.equal(req.expectedSymbol,'UA-HEXA-96-20M');
  f.roomQuoteSources={enabled:()=>false,input:room=>room};f.wycenaCoreSource.selectedCabinets=()=>[{roomId:'test',roomLabel:'Kuchnia',cabinet:opening}];
  f.cabinetCutlist.getCabinetCutList=()=>[{a:0,b:0,material:req.label,qty:req.qty,hardwareRequirement:req}];
  const records=originalAccessories.call(c);let reads=0;
  c.getAccessories=()=>{reads++;return records;};
  let lines=f.wycenaCoreLines.collectAccessories(['test']);
  const line=lines.find(row=>row.resolvedHardwareItemId===priceId);
  assert.ok(line);assert.equal(line.qty,2);assert.ok(line.total>0);assert.equal(reads,1,'One coherent catalog snapshot per synchronous calculation');
  const live=records.find(row=>row.id===priceId);live.price=99;live.quotePriceGross=99;live.pricingMode='manualPrice';live.priceUserEditedAt='2026-11-23';
  assert.equal(f.wycenaCoreLines.collectAccessories(['test']).find(row=>row.resolvedHardwareItemId===priceId).total,198,'Next calculation reads current private price');
  live.hardwareUnit='kpl.';assert.throws(()=>f.wycenaCoreLines.collectAccessories(['test']),/konkretnego okucia/,'A changed pricing unit cannot silently reuse a per-handle quantity');live.hardwareUnit='szt.';
  records.push({...live});assert.throws(()=>f.wycenaCoreLines.collectAccessories(['test']),/konkretnego okucia/,'Ambiguous ID cannot choose one price');records.pop();
  live.symbol='another handle';assert.throws(()=>f.wycenaCoreLines.collectAccessories(['test']),/konkretnego okucia/,'Changed SKU under the same ID must not bypass the fit proof');
  req=f.cabinetHardwareRequirements.getOpeningRequirements({}, {...opening,openingSystem:H.UZ},fronts)[0];
  assert.equal(req.expectedSymbol,'UZ-819128-20');
  const pricedUz=records.findIndex(row=>row.symbol===req.expectedSymbol);
  assert.ok(pricedUz>=0&&records[pricedUz].purchasePriceGross>0,'The exact UZ starter is available on a clean profile');
  records.splice(pricedUz,1);
  assert.throws(()=>f.wycenaCoreLines.collectAccessories(['test']),/UZ-819128-20/);
  records.push({...live,id:'confirmed-exact-uz',symbol:req.expectedSymbol});
  assert.equal(f.wycenaCoreLines.collectAccessories(['test']).find(line=>line.resolvedHardwareItemId==='confirmed-exact-uz').total,198);
  f.cabinetCutlist.getCabinetCutList=(cab)=>originalParts(cab,room);
  f.wycenaCoreSource.selectedCabinets=()=>[{roomId:'test',roomLabel:'Kuchnia',cabinet:narrow}];
  assert.throws(()=>f.wycenaCoreLines.collectAccessories(['test']),error=>error.quoteValidation&&error.code==='OPENING_HANDLE_FIT_UNCONFIRMED');
  const narrowSku='UZ-819096-20';
  const vertical=records.findIndex(row=>row.symbol===narrowSku);
  assert.ok(vertical>=0);records.splice(vertical,1);
  records.push({...live,id:'confirmed-vertical-uz',symbol:narrowSku});
  const correctedRoom={...room,drawing2d:{handleLayouts:{[narrow.id]:{orientation:'vertical'}}}};
  f.cabinetCutlist.getCabinetCutList=(cab)=>originalParts(cab,correctedRoom);
  assert.equal(f.wycenaCoreLines.collectAccessories(['test']).find(line=>line.resolvedHardwareItemId==='confirmed-vertical-uz').total,99);
 }finally{f.cabinetCutlist.getCabinetCutList=originalParts;f.wycenaCoreSource.selectedCabinets=originalCabs;f.roomQuoteSources=originalRoomSources;c.getAccessories=originalAccessories;}
 count++;
 const rear={name:'Plecy zewnętrzne 18 mm — PCV dookoła',material:'Laminat korpus 18 mm',backPosition:'external',materialThicknessMm:18,a:60,b:82,qty:1};
 assert.deepEqual(clone(f.materialEdgeStore.defaultEdgesForPart(rear,{})),{w1:true,w2:true,h1:true,h2:true});
 assert.equal(f.materialEdgeStore.edgingMetersForPart(rear,f.materialEdgeStore.defaultEdgesForPart(rear,{})),2.84);
 assert.deepEqual(clone(f.materialEdgeStore.defaultEdgesForPart({...rear,backPosition:'internal'},{})),{w1:false,w2:false,h1:false,h2:false},'Internal backs do not silently inherit external perimeter edging');
 count++;
 const studio=f.studioFurniture,material=f.catalogSelectors.findSheetMaterial('W1100');
 const worktop={id:'blat',name:'Blat',plane:'xy',x:0,y:0,z:732,a:1200,b:600,thickness:18,materialId:material.id,
  grain:'vertical',edges:{w1:true,w2:false,h1:true,h2:false}};
 const book={id:'desk',name:'Biurko 1200',category:'Biurka',parts:[worktop,
  {...worktop,id:'left',name:'Lewy bok',plane:'yz',x:0,y:0,z:0,a:600,b:732},
  {...worktop,id:'right',name:'Prawy bok',plane:'yz',x:1182,y:0,z:0,a:600,b:732}],
  connections:[{id:'connection',from:'left',to:'blat',rateId:'studio-test-join',qty:2}],operations:[],noWork:false};
 const object=studio.toCabinet(book,'desk-room-a');
 assert.deepEqual([object.width,object.height,object.depth],[120,75,60]);
 assert.throws(()=>studio.validate({...book,category:''}),/kategorię/);
 assert.throws(()=>studio.validate({...book,parts:book.parts.concat({...worktop,id:'overlap'})}),/przecinają/);
 const projectRoom={cabinets:[object],fronts:[],sets:[],settings:{},preferences:{}};
 r.s.TextEncoder=TextEncoder;
 for(const path of ['js/app/project/project-export-contract.js','js/app/material/material-part-options.js','js/app/cabinet/studio-cabinet-import.js']){
  vm.runInContext(fs.readFileSync(path,'utf8'),r.s,{filename:path});
 }
 assert.equal(f.projectExportContract.validateBusinessOwnedRoom(projectRoom),true);
 const parts=f.cabinetCutlist.getCabinetCutList(object,projectRoom,{projectId:'test-room',roomId:'test-room'});
 assert.equal(parts.length,3);assert.equal(parts[0].sourceRefs[0].partRoleId,'studio.blat');
 const rotated=f.materialPartOptions.resolvePartForRozrys(parts[0]);
 assert.deepEqual([rotated.w,rotated.h,rotated.grainLocked],[600,1200,true]);
 assert.equal(f.materialEdgeStore.edgingMetersForPart(parts[0],parts[0].studioEdges),1.8);
 const requirements=[{id:'studio-test-join',name:'Łączenie — test',rateType:'workshop',pricingMode:'time',quantityMode:'linear',timeBlockHours:.25,active:true}];
 assert.equal(studio.labor(book,requirements,{workshop:120})[0].calc.total,60);
 assert.throws(()=>studio.labor(book,[],{workshop:120}),{code:'STUDIO_LABOR_UNCONFIRMED'});
 let id=0;const duplicate=studio.copy(book,()=> 'copy-'+(++id));
 assert.notEqual(duplicate.parts[0].id,book.parts[0].id);assert.equal(duplicate.connections[0].to,duplicate.parts[0].id);
 assert.equal(f.programDefaults.writeStudioFurniture([book]).studioFurniture[0].id,'desk');
 assert.equal(f.programDefaults.reset().studioFurniture[0].parts.length,3);
 count++;
 const profile={outline:[[0,0],[1200,0],[1200,400],[1000,600],[0,600]],
  holes:[{x:100,y:100,a:300,b:200},{x:800,y:250,diameter:60}],pcv:[false,false,true,false,false]};
 const shaped={...worktop,profile,allowance:{start:10,end:15,near:3}};
 const sample={...book,parts:[shaped,...book.parts.slice(1)]};
 assert.equal(studio.validate(sample),sample);
 assert.equal(studio.overlap(shaped,{...worktop,id:'inside-cutout',x:200,y:120,a:100,b:100}),false);
 assert.equal(studio.overlap(shaped,{...worktop,id:'inside-slope',x:1170,y:550,a:25,b:20}),false);
 assert.equal(studio.overlap(shaped,{...worktop,id:'overlap-slope',x:1140,y:430,a:40,b:50}),true);
 assert.equal(studio.overlap(shaped,{...worktop,plane:'xz',x:120,y:150,z:700,a:200,b:100}),false);
 assert.equal(studio.overlap(shaped,{...worktop,plane:'xz',x:90,y:150,z:700,a:200,b:100}),true);
 assert.throws(()=>studio.validate({...sample,parts:[{...shaped,profile:{...profile,holes:[{x:1195,y:1,a:10,b:10}]}},...book.parts.slice(1)]}),/Otwory|Otwór/);
 const panel=studio.cutParts(sample)[0];
 assert.ok(Math.abs(f.materialEdgeStore.edgingMetersForPart(panel,panel.studioEdges)-Math.sqrt(.08))<1e-10);
 assert.equal(panel.cutAllowance.end,15);
 const typedFront=studio.cutParts({...sample,parts:[{...shaped,kind:'front'},...sample.parts.slice(1)]})[0];
 assert.equal(f.materialTabData.isFrontPart(typedFront),true);
 assert.equal(f.materialTabData.isFrontPart(panel),false);
 const resized=studio.resize(sample,{x:1600,y:600,z:850});
 assert.equal(resized.parts[0].a,1600);
 assert.equal(resized.parts[0].thickness,18);
 assert.equal(resized.parts[0].id,'blat');
 assert.equal(resized.parts[1].b,832);
 assert.equal(resized.parts.at(-1).x,1582);
 assert.equal(resized.parts[0].profile.holes[1].diameter,60);
 const params={kind:'bookcase',width:1800,depth:350,height:2100,thickness:18,materialId:material.id,bays:3,shelves:2,fronts:0,gap:0,pedestal:0};
 for(const kind of Object.keys(studio.recipes)){
  const recipe={...params,kind,pedestal:400,fronts:['table','drawer','bookcase'].includes(kind)?0:2};
  const pieces=studio.generate(recipe,()=> 'generated-'+(++id));
  assert.equal(studio.validate({...book,parts:pieces,connections:[],recipe}).parts.length,pieces.length);
  assert.deepEqual(clone(studio.bounds({parts:pieces})),{x:recipe.width,y:recipe.depth,z:recipe.height});
 }
 const assigned={...sample,hardware:[{id:'fit1',partId:'blat',sku:'test-hw',qty:2}]};
 const hw={id:'test-hw',status:'active',price:12,hardwareUnit:'szt.'};
 assert.equal(studio.hardwareRows(assigned,[hw])[0].row.qty,2);
 assert.throws(()=>studio.hardwareRows(assigned,[{...hw,status:'inactive'}]),{code:'STUDIO_HARDWARE_UNCONFIRMED'});
 const assignedCopy=studio.copy(assigned,()=> 'copy-'+(++id));
 assert.equal(assignedCopy.hardware[0].partId,assignedCopy.parts[0].id);
 count++;
 const nextId=()=> 'import-'+(++id);
 const imported={...book,connections:[],imports:[{id:'source',label:'Szafka źródłowa',members:studio.importMembers(book.parts),
  work:[{rateId:requirements[0].id,qty:2,volumeM3:.3}]}]};
 assert.equal(studio.labor(imported,requirements,{workshop:120})[0].calc.total,60);
 const moved={...imported,parts:imported.parts.map(part=>({...part,x:part.x+30,y:part.y+80,z:part.z+50}))};
 assert.equal(studio.labor(studio.copy(moved,nextId),requirements,{workshop:150})[0].calc.total,75);
 assert.throws(()=>studio.labor({...moved,parts:[{...moved.parts[0],z:moved.parts[0].z+15},...moved.parts.slice(1)]},requirements,{workshop:120}),{code:'STUDIO_IMPORT_CHANGED'});
 assert.throws(()=>studio.labor({...moved,parts:[{...moved.parts[0],grain:'default'},...moved.parts.slice(1)]},requirements,{workshop:120}),{code:'STUDIO_IMPORT_CHANGED'});
 const upper={...ready,id:'studio-upper',bodyColor:material.name,frontColor:material.name,backMaterial:'HDF 3mm biała',details:{shelves:2}};
 const upperRoom={...room,cabinets:[upper],fronts:f.cabinetFronts.previewFrontsForCabinet(room,upper).map(front=>({...front,cabId:upper.id}))};
 c.savePriceList('materials',c.getSheetMaterials().map(row=>row.id===hdf.id?hdf:row));
 const safeBefore=JSON.stringify(upperRoom),oldGuard=f.projectPcvGuard;
 const options={roomId:'room',projectId:'project',uid:nextId,work:()=>imported.imports[0].work,accessories:()=>[
  {resolvedHardwareItemId:'test-hw',unitPrice:0,priceUserEditedAt:'2026-12-10',qty:2,warnings:['Akcesorium ma 0 zł — sprawdź cenę w katalogu okuć.']}]};
 try{
  f.projectPcvGuard={read:()=>({ok:false,code:'RAM_DIVERGENCE',projectModeRequired:true})};
  assert.throws(()=>f.studioCabinetImport.convert(upper,upperRoom,options),/RAM_DIVERGENCE/);
  f.projectPcvGuard={read:()=>({ok:true,mode:'legacy'})};
  const result=f.studioCabinetImport.convert(upper,upperRoom,options);
  assert.equal(result.assembled,true);
  assert.equal(result.model.imports[0].unresolved,undefined);
  assert.equal(result.model.hardware[0].qty,2);
  const sides=result.model.parts.filter(part=>part.plane==='yz');
  const back=result.model.parts.find(part=>part.materialId===hdf.id);
  assert.equal(sides.length,2);
  assert.ok(sides.every(part=>part.relief?.depth===10));
  assert.ok(sides.every(side=>!studio.overlap(side,back)));
  assert.ok(studio.overlap(sides[0],{...back,y:back.y+1}),'A misplaced back intersects the side outside its groove');
  const raw=f.studioCabinetImport.convert(upper,upperRoom,{...options,assembled:false});
  assert.equal(raw.model.parts.length,result.model.parts.length);
  assert.equal(raw.model.imports,undefined);
  assert.ok(raw.model.parts.every(part=>part.plane==='xy'&&part.z===0));
  assert.equal(JSON.stringify(upperRoom),safeBefore);
  const drawerCab={...upper,id:'studio-drawers',type:'stojąca',subType:'szuflady',width:60,depth:51,height:82,
    openingSystem:'uchwyt klienta',frontCount:3,details:{drawerLayout:'3_equal',drawerBottomColor:'white',innerDrawerType:'brak'}};
  for(const [details,expected] of [
    [{drawerSystem:'systemowe',drawerBrand:'gtv',drawerModel:'axis_pro'},[0,6]],
    [{drawerSystem:'skrzynkowe',drawerRunnerSeries:'TANDEM BLUMOTION',drawerBrand:'blum'},[6,3]]
  ]){
    const cab={...drawerCab,width:details.drawerSystem==='systemowe'?40:60,details:{...drawerCab.details,...details}};
    const source={...upperRoom,cabinets:[cab],fronts:f.cabinetFronts.previewFrontsForCabinet(upperRoom,cab).map(front=>({...front,cabId:cab.id}))};
    const before=JSON.stringify(source);
    const fitted=f.studioCabinetImport.convert(cab,source,options);
    assert.equal(fitted.assembled,true,details.drawerSystem);
    assert.equal(fitted.model.imports[0].unresolved,undefined);
    const parts=fitted.model.parts.filter(part=>/ · szuflada \d/.test(part.name));
    assert.equal(parts.filter(part=>part.plane==='yz').length,expected[0]);
    assert.equal(parts.filter(part=>part.materialId.startsWith('m_drawer_bottom_')).length,expected[1]);
    assert.equal(studio.hardwareRows(fitted.model,[hw])[0].row.qty,2);
    assert.equal(studio.labor({...fitted.model,category:'Szafki'},requirements,{workshop:120})[0].calc.total,60);
    const staged=f.studioCabinetImport.convert(cab,source,{...options,assembled:false});
    const sizes=model=>model.parts.map(part=>[part.materialId,Math.min(part.a,part.b),Math.max(part.a,part.b)].join(':')).sort();
    assert.deepEqual(clone(sizes(fitted.model)),clone(sizes(staged.model)));
    assert.equal(JSON.stringify(source),before);
  }
  const inner={...drawerCab,id:'studio-inner',subType:'standardowa',frontCount:1,
    details:{insideMode:'szuflady_wew',innerDrawerType:'skrzynkowe',innerDrawerBrand:'blum',innerDrawerCount:'2',drawerBottomColor:'white'}};
  const innerRoom={...upperRoom,cabinets:[inner],fronts:f.cabinetFronts.previewFrontsForCabinet(upperRoom,inner).map(front=>({...front,cabId:inner.id}))};
  const copiedInner=f.studioCabinetImport.convert(inner,innerRoom,options);
  assert.equal(copiedInner.assembled,true);
  const innerFronts=copiedInner.model.parts.filter(part=>part.name.startsWith('Front wewnętrzny'));
  assert.equal(innerFronts.length,2);
  assert.ok(innerFronts.every(part=>part.plane==='xz'&&part.y>0&&part.z>0));
  assert.equal(new Set(innerFronts.map(part=>part.z)).size,2);
  assert.equal(copiedInner.model.imports[0].unresolved,undefined);
  vm.runInContext(fs.readFileSync('js/app/ui/drawing-geometry.js','utf8'),r.s);
  const corner={...upper,id:'studio-corner',subType:'narozna_l',width:90,depth:60,details:{gl:60,gp:34,st:90,sp:43,shelves:1}};
  const cornerRoom={...upperRoom,cabinets:[corner],fronts:[]};
  cornerRoom.fronts=f.cabinetFronts.previewFrontsForCabinet(cornerRoom,corner).map(front=>({...front,cabId:corner.id}));
  const copiedCorner=f.studioCabinetImport.convert(corner,cornerRoom,options);
  assert.equal(copiedCorner.assembled,true);
  assert.equal(copiedCorner.model.parts.filter(part=>part.profile).length,3);
  assert.equal(copiedCorner.model.parts.filter(part=>part.kind==='front').length,2);
  const setId='studio-set',bottom={...upper,id:'bottom',setId,setRole:'dolny',setPreset:'C',type:'stojąca',height:82,depth:51};
  const top={...upper,id:'top',setId,setRole:'gorny_modul',setPreset:'C',type:'moduł',height:30,depth:35,frontCount:0};
  const setRoom={...upperRoom,cabinets:[bottom,top],fronts:[],sets:[{id:setId,presetId:'C',
    params:{w:upper.width,hB:82,hTop:30},frontCount:2,frontMaterial:upper.frontMaterial,frontColor:upper.frontColor}]};
  const copiedSet=f.studioCabinetImport.convert(top,setRoom,options);
  assert.equal(copiedSet.assembled,true);
  assert.equal(copiedSet.model.parts.filter(part=>part.kind==='front').length,2);
 }finally{f.projectPcvGuard=oldGuard;}
 count++;
 for(const path of ['js/app/cabinet/studio-furniture-parametric.js','js/app/ui/studio-furniture-tools.js']){
  vm.runInContext(fs.readFileSync(path,'utf8'),r.s,{filename:path});
 }
 const parametric=f.studioParametric,interior=parametric.defaultInterior(3,2);
 const drawerRecipe={...params,kind:'bookcase',width:400,depth:510,height:720,back:'none',
  interior:{...parametric.leaf('drawer-test'),front:'drawers',fronts:2}};
 const drawerModel={...book,connections:[],operations:[],noWork:true,recipe:drawerRecipe,parts:studio.generate(drawerRecipe,nextId)};
 const inserted=f.studioCabinetImport.fitDrawers(drawerModel,'drawer-test',
  {system:'systemowe',brand:'gtv',model:'axis_pro',label:'Axis Pro'},'white','soft',nextId);
 assert.ok(inserted.parts.length>drawerModel.parts.length);
 assert.ok(inserted.hardware.length>0&&inserted.imports[0].work.length>0);
 assert.throws(()=>f.studioCabinetImport.fitDrawers(inserted,'drawer-test',
  {system:'systemowe',brand:'gtv',model:'axis_pro',label:'Axis Pro'},'white','soft',nextId),/już szuflad/);
 interior.second.first.shelves=3;
 const recipe={...params,kind:'bookcase',back:'none',interior};
 const domain={...book,connections:[],noWork:true,recipe,parts:studio.generate(recipe,nextId)};
 assert.equal(studio.validate(domain).parts.length,13);
 assert.deepEqual(clone(domain.parts.filter(x=>x.role.startsWith('shelf-')).map(x=>x.a)),Array(7).fill(576));
 assert.deepEqual(clone(domain.parts.filter(x=>x.role.startsWith('divider-')).map(x=>x.b)),[2064,2064]);
 const pinned={...recipe,width:1200,interior:{id:'pin',axis:'x',fixedMm:400,share:0,first:parametric.leaf('l',1),second:parametric.leaf('r',1)}};
 const before={...domain,recipe:pinned,parts:studio.generate(pinned,nextId)};
 const resizedPinned=studio.resize(before,{x:1400,y:350,z:2100});
 assert.deepEqual(clone(before.parts.filter(x=>x.role.startsWith('shelf-')).map(x=>x.a)),[400,746]);
 assert.deepEqual(clone(resizedPinned.parts.filter(x=>x.role.startsWith('shelf-')).map(x=>x.a)),[400,946]);
 assert.deepEqual(clone(resizedPinned.parts.map(x=>x.id)),clone(before.parts.map(x=>x.id)));
 assert.throws(()=>studio.resize(before,{x:420,y:350,z:2100}),/Podział/);
 const mixedInterior={...pinned.interior,second:{id:'right-vertical',axis:'z',fixedMm:500,share:0,
  first:{...parametric.leaf('drawer-fronts'),front:'drawers',fronts:3},second:{...parametric.leaf('flap'),front:'flap'}}};
 const mixedRecipe={...pinned,interior:mixedInterior,gap:2,crowns:'overlay',back:'external'};
 const mixedModel=studio.validate({...domain,recipe:mixedRecipe,parts:studio.generate(mixedRecipe,nextId)});
 assert.equal(mixedModel.parts.filter(x=>x.kind==='front').length,4);
 assert.equal(mixedModel.parts.find(x=>x.role==='bottom').a,1200);
 assert.equal(mixedModel.parts.find(x=>x.role==='back').a,1200);
 const factsCabinet=studio.toCabinet(mixedModel,'mixed-studio');
 const factsRoom={cabinets:[factsCabinet],fronts:[],settings:{},sets:[]};
 assert.equal(f.workQuantityFacts.getCabinetFact(factsRoom,factsCabinet,'front.count').value,4);
 assert.equal(f.workQuantityFacts.getCabinetFact(factsRoom,factsCabinet,'shelf.count').value,1);
 const slope={...recipe,width:2400,height:1000,topHeightRight:2200,fronts:3};
 const under=studio.validate({...domain,recipe:slope,parts:studio.generate(slope,nextId)});
 assert.equal(under.parts.filter(x=>x.profile).length,3);
 assert.equal(under.parts.some(x=>x.role==='top'),false);
 const desk={...params,kind:'desk',width:1600,depth:700,height:750,pedestal:400,interior:parametric.leaf('pedestal')};
 const deskParts=studio.generate(desk,nextId);
 assert.equal(deskParts.find(x=>x.role==='support').x-400,1182);
 const layout=f.studioFurnitureTools,grouped={...before,groups:[{id:'one',name:'Zespół',partIds:before.parts.map(row=>row.id)}]};
 const copied=studio.copy(grouped,nextId),movedGroup=layout.moveGroup(copied,copied.groups[0],{x:60,y:30,z:10});
 assert.equal(movedGroup.parts[0].x,60);
 assert.notEqual(copied.groups[0].partIds[0],grouped.groups[0].partIds[0]);
 assert.equal(copied.groups[0].partIds[0],movedGroup.parts[0].id);
 assert.deepEqual(clone(layout.mirror(layout.mirror(shaped,'a'),'a')),clone(shaped));
 const localParts=before.parts.map((part,index)=>index?part:{...part,materialId:'local-decor'});
 assert.equal(studio.generate({...pinned,width:1400},nextId,localParts,pinned)[0].materialId,'local-decor');
 count++;
 {
 const galleryEnv=vm.createContext({window:{FC:{}}});
 for(const name of ['decor-sources','material-gallery','lacquer-ncs','lacquer-palette']){
   vm.runInContext(fs.readFileSync('js/app/material/'+name+'.js','utf8'),galleryEnv);
 }
 const colors=galleryEnv.window.FC.lacquerPalette, rows=colors.all();
 assert.equal(rows.length,15000);
 for(const key of ['hex','id'])assert.equal(new Set(rows.map(r=>r[key])).size,15000);
 assert.ok(rows.every(r=>/^#[0-9A-F]{6}$/.test(r.hex)&&colors.get(r.id)===r));
 const blue=colors.search('jasny III niebieski')[0];
 assert.equal(blue.name,'Niebieski jasny III');
 assert.equal(blue.hex,'#92BDE8');
 assert.equal(colors.adjacent(blue,1).name,'Niebieski jasny IV');
 assert.equal(colors.adjacent(blue,-1).name,'Niebieski jasny II');
 assert.equal(colors.search('ZIELEN BUTELKOWA')[0].name,'Zieleń butelkowa');
 assert.equal(colors.search('antracyt')[0].name,'Antracyt');
 for(const input of [blue.hex,'RGB(146, 189, 232)','146 189 232']){
   assert.equal(colors.search(input).length,5);
   assert.equal(colors.search(input)[0],blue);
 }
 assert.equal(colors.hex(colors.parse('NCS S 5000-N').rgb),'#7F7F7F');
 assert.equal(colors.search('s 2030-y50r').length,5);
 for(const bad of ['NCS S 8090-Y','NCS 1020-R30Y','NCS S 3020-N','NCS 5000-N20R','RGB 256 0 0','#XX'])assert.equal(colors.search(bad).length,0,bad);
 assert.equal(colors.parse('RAL 7016').kind,'ral');
 assert.equal(colors.parse('7016').rgb,undefined);
 const groups=Array(9).fill(0), matched=new Set();
 for(let number=1000;number<10000;number++){
   const entry=colors.parse(String(number));
   if(!entry.swatchId)continue;
   const candidates=colors.search('RAL '+number);
   assert.equal(candidates.length,5,number);
   assert.equal(new Set(candidates.map(r=>r.id)).size,5,number);
   assert.equal(candidates[0].id,entry.swatchId,number);
   assert.ok(candidates.every(r=>colors.get(r.id)===r));
   groups[Math.floor(number/1000)-1]++;
   matched.add(entry.swatchId);
 }
 assert.deepEqual(groups,[30,14,25,12,25,37,38,20,15]);
 assert.equal(matched.size,216);
 for(const query of ['7016','RAL7016','ral-7016','  Ral   7016  '])assert.equal(colors.search(query)[0].name,'Antracyt');
 for(const query of ['RAL 0000','RAL 6031','RAL 7017','RAL 9999','RAL 70160','RAL 5012-A','RAL--7016'])assert.equal(colors.search(query).length,0,query);
 for(const code of [2017,6039,9012])assert.equal(colors.search(String(code)).length,5);
 assert.equal(colors.parse('RAL 6038').effect,'fluorescencji');
 assert.equal(colors.parse('RAL 9006').effect,'efektu metalicznego');
 assert.equal(colors.parse('RAL 1036').effect,'efektu perłowego');
 const cabinet={frontMaterial:'lakier',frontColor:'Standard',frontLacquer:blue};
 assert.equal(colors.paint(cabinet),blue.hex);
 assert.equal(colors.paint(cabinet,{material:'akryl'}),null);
 assert.equal(colors.paint({...cabinet,frontMaterial:'laminat'}),null);
 assert.equal(colors.paint({...cabinet,frontLacquer:{hex:'url(x)'}}),null);
 count++;
 const {materialGallery:gallery,decorSources}=galleryEnv.window.FC;
 const oak=Object.freeze({manufacturer:'Egger',symbol:'H1180 ST37 650x38',materialType:'blat',hasGrain:true});
 const sample=gallery.lookup(oak);
 const seed={...oak,id:'seed'};
 galleryEnv.window.FC.catalogStore={getStarterMaterials:()=>[seed]};
 assert.equal(gallery.isStarterCatalog([seed]),true);
 assert.equal(gallery.isStarterCatalog([seed,{...oak,id:'import'}]),false);
 assert.ok(sample.board && sample.grain && sample.height>1000);
 assert.equal(sample.repeatMm,null,'A source image is not a calibrated physical repeat');
 assert.equal(sample.large,gallery.lookup({...oak,materialType:'laminat',symbol:'H1180 ST37'}).large);
 for(const change of [{symbol:'H1180'},{symbol:'H1180 ST7'},{symbol:'H1180 ST370'},{manufacturer:'Other'},{materialType:'hdf'}]){
   assert.equal(gallery.lookup({...oak,...change}),null);
 }
 count++;
 const sw={manufacturer:'Swiss Krono',materialType:'blat',symbol:'D4225 OV 1200'};
 assert.equal(gallery.lookup(sw).large,gallery.lookup({...sw,symbol:'4225 OV',materialType:'laminat'}).large);
 assert.equal(gallery.lookup({...sw,symbol:'U4225 OV'}),null);
 assert.equal(gallery.lookup({...sw,symbol:'4225 OW'}),null);
 assert.match(gallery.lookup({...sw,symbol:'20140 OV'}).large,/20140/);
 const stone={...sw,symbol:'70060 TO',materialType:'laminat'};
 const tile=gallery.lookup(stone);
 assert.equal(tile.large,'assets/decors/d70060-to.webp');
 assert.equal(tile.small,tile.large);
 assert.equal(gallery.lookup({...stone,symbol:'D70060 TO'}).key,tile.key);
 assert.ok(tile.local && !tile.swatch && tile.repeatMm===null);
 const bytes=fs.readFileSync(tile.large);
 assert.equal(bytes.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(bytes.readUInt16LE(26)&16383,tile.width);
 assert.equal(bytes.readUInt16LE(28)&16383,tile.height);
 assert.ok(bytes.length<100000 && tile.width===980 && tile.height===664);
 for(const change of [{symbol:'U70060 TO'},{symbol:'70060 OV'},{materialType:'blat'},{manufacturer:'Other'}]){
   assert.equal(gallery.lookup({...stone,...change}),null);
 }
 const hdf={...sw,symbol:'28-3-24-110',materialType:'hdf'};
 const white=gallery.lookup(hdf);
 assert.ok(white.local && white.swatch && !white.grain && white.repeatMm===null);
 assert.equal(white.small,white.large);
 assert.match(decodeURIComponent(white.small),/^data:image\/svg\+xml,.*fill="white"/);
 for(const change of [{symbol:'28-3-24-111'},{materialType:'laminat'},{manufacturer:'Kronospan'}]){
   assert.equal(gallery.lookup({...hdf,...change}),null);
 }
 count+=2;
 assert.equal(gallery.lookup({...oak,symbol:'W1100',name:'Egger W1100 ST9 Biały'}).code,'W1100 ST9');
 count++;
 for(const key of Object.keys(decorSources)){
   const [brand,code,finish,kind]=key.split(':');
   const src=gallery.lookup({manufacturer:brand==='E'?'EGGER':'SWISS KRONO',symbol:code+' '+finish,materialType:kind||'laminat'});
   assert.equal(src.key,key);
   assert.ok(src.width>0 && src.height>0);
   for(const url of [src.small,src.large]){
     assert.ok(['https://cdn.egger.com','https://sklep.swisskrono.pl'].includes(new URL(url).origin));
   }
 }
 count++;
 }
 console.log('material-catalog-authority smoke: '+count+'/'+count+' PASS');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={main};
