// CLOUD-3 internal boundary. Not registered in application startup; no storage side effects.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const fail=(code,path='')=>{const e=Error(code);e.code=code;e.path=path;throw e;};
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.prototype.toString.call(v)==='[object Object]';
  const string=(v,p)=>{if(typeof v!=='string'||v.length>65536||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(v))fail('GLOBAL_VALUE_INVALID',p);
    if(/AIza[\w-]{30,}|ya29\.|-----BEGIN [\w ]*PRIVATE KEY-----/.test(v))fail('GLOBAL_SECRET_FORBIDDEN',p);};
  const number=(v,p)=>{if(typeof v!=='number'||!Number.isFinite(v))fail('GLOBAL_VALUE_INVALID',p);};
  const boolean=(v,p)=>{if(typeof v!=='boolean')fail('GLOBAL_VALUE_INVALID',p);};
  const positive=(v,p)=>{number(v,p);if(v<=0)fail('GLOBAL_VALUE_INVALID',p);};
  const nonnegative=(v,p)=>{number(v,p);if(v<0)fail('GLOBAL_VALUE_INVALID',p);};
  const integer=(v,p)=>{nonnegative(v,p);if(!Number.isSafeInteger(v))fail('GLOBAL_VALUE_INVALID',p);};
  const id=(v,p)=>{string(v,p);if(!v.trim()||v.length>256||/[\u0000-\u001f]/.test(v)||['__proto__','constructor','prototype'].includes(v))fail('GLOBAL_ID_INVALID',p);};
  const date=(v,p)=>{string(v,p);if(v!==''&&!Number.isFinite(Date.parse(v)))fail('GLOBAL_DATE_INVALID',p);};
  const choice=(...values)=>(v,p)=>{if(!values.includes(v))fail('GLOBAL_VALUE_INVALID',p);};
  const nullable=fn=>(v,p)=>{if(v!==null)fn(v,p);};
  const list=fn=>(v,p)=>{if(!Array.isArray(v)||v.length>4096)fail('GLOBAL_VALUE_INVALID',p);v.forEach((x,i)=>fn(x,p+'['+i+']'));};
  function shape(fields,required=[]){return (v,p)=>{
    if(!object(v))fail('GLOBAL_VALUE_INVALID',p);
    for(const k of Object.keys(v))if(!Object.hasOwn(fields,k))fail('GLOBAL_UNKNOWN_FIELD',p);
    for(const k of required)if(!Object.hasOwn(v,k))fail('GLOBAL_REQUIRED_FIELD',p+'.'+k);
    for(const [k,fn]of Object.entries(fields))if(Object.hasOwn(v,k))fn(v[k],p+'.'+k);
  };}
  const fields=(names,fn)=>Object.fromEntries(names.split(' ').filter(Boolean).map(k=>[k,fn]));
  const common={...fields('id',id),...fields('name note',string),price:nonnegative,starterPrice:boolean,priceUserEditedAt:date};
  const kitchenProfile=shape({...fields('body front back top panel opening drawers upper',id),banks:integer,dishwasher:integer,
    ...fields('cargo nerka magic_corner sorter rack led glass lift cutlery servo pantry pantryLed',boolean)});
  const kitchenDesigner=shape({...fields('economy standard comfort premium',kitchenProfile),
    ...fields('worktop clearance gap doorWidth drawerWidth minimumDrawer corner returnCorner',integer),order:list(id)});
  const materialShape=shape({...common,...fields('materialType manufacturer symbol',string),priceUnit:choice('sheet','m2','mb','piece'),hasGrain:boolean,edgeWastePercent:nonnegative,...fields('purchasePrice markupPercent ownCutMarkupPercent',nonnegative),purchaseVat:nonnegative,purchaseEstimated:boolean,priceUpdatedAt:date,pricingMode:choice('manual','markup'),aliases:list(string),billingIncrement:choice('m2','half-sheet','sheet'),...fields('sheetWidthMm sheetHeightMm',(v,p)=>{integer(v,p);positive(v,p);}),thicknessMm:positive},['id','name','materialType','price','priceUnit']);
  const material=(value,path)=>{materialShape(value,path);if(value.purchaseVat>100)fail('GLOBAL_VALUE_INVALID',path+'.purchaseVat');if(Object.hasOwn(value,'sheetWidthMm')!==Object.hasOwn(value,'sheetHeightMm'))fail('GLOBAL_REQUIRED_FIELD',path+'.sheetFormat');if(value.pricingMode==='markup'){if(!Object.hasOwn(value,'purchasePrice'))fail('GLOBAL_REQUIRED_FIELD',path+'.purchasePrice');if(value.price!==Math.round(value.purchasePrice*(1+(value.markupPercent||0)/100)*100)/100)fail('GLOBAL_VALUE_INVALID',path+'.price');}};
  const supplierPrice=shape({supplierId:id,...fields('catalogPriceNet catalogPriceGross',nonnegative),enteredPriceType:choice('net','gross',''),priceDate:date,priceStatus:string,useForQuote:boolean},['supplierId']);
  const paramValue=shape({value:(v,p)=>{if(typeof v==='boolean')return;string(v,p);},from:(v,p)=>{if(v!=='')number(v,p);},to:(v,p)=>{if(v!=='')number(v,p);}});
  const hardware=shape({...common,sharedExpense:boolean,...fields('manufacturer symbol hardwareCategory hardwareType hardwareUnit hardwareSystem series drawerProfile hardwareColor hardwareUsage technicalNote supplierId priceSource quoteBase pricingMode priceStatus status bundleCostMode',string),
    ...fields('vatRate catalogPriceNet catalogPriceGross purchasePriceNet purchasePriceGross purchasePrice quotePriceNet quotePriceGross bundleComponentsCatalogGross bundleComponentsPurchaseGross manualBaseGross',nonnegative),
    ...fields('supplierDiscountPercent markupPercent marginGross effectiveMarkupPercent',number),...fields('drawerLengthMm drawerLoadKg',(v,p)=>{if(v!=='')nonnegative(v,p);}),...fields('drawerReinforced hardwareTypeAuto',boolean),priceUpdatedAt:date,
    supplierPrices:list(supplierPrice),bundleItems:list(shape({itemId:id,qty:positive},['itemId','qty'])),
    technicalParams:(v,p)=>{if(!object(v))fail('GLOBAL_VALUE_INVALID',p);Object.values(v).forEach(x=>paramValue(x,p));}
  },['id','name','hardwareCategory','hardwareUnit','price']);
  const tier=shape({min:nullable(number),max:nullable(number),hours:nonnegative,price:nonnegative},['min','max','hours','price']);
  const labor=shape({...common,billingScope:choice('standard','room','quote','day'),dailyStages:choice('workshop','assembly','both'),workStage:choice('workshop','assembly','helper'),automationMode:choice('manual','automatic'),unitPriceSource:choice('fuel','manual'),...fields('category label usage rateKey rateCode rateType pricingMode quantityMode quantitySource volumeTimeMode',string),
    ...fields('isHourlyRate systemRate nonDeletable active internalOnly',boolean),
    ...fields('minimumLevels liftLevels disassemblyWeightKg breakAfterHours workdayHours startPrice includedQty timeBlockHours defaultMultiplier startHours startQty stepEveryQty stepHours volumePricePerM3 volumeTimePerM3 fixedPrice',nonnegative),
    ...fields('supplierCutPurchaseGross supplierCutPurchaseVat',(v,p)=>{if(v!=='')nonnegative(v,p);}),
    ...fields('cartridgeCoverageM',nonnegative),
    ...fields('customTime billTime',boolean),
    conditions:list(shape({source:string,operator:choice('range'),min:nullable(number),max:nullable(number)},['source','operator','min','max'])),quantityTiers:list(tier),volumeTimeTiers:list(tier)
  },['id','name','price']);
  const definition=shape({...fields('id',id),...fields('category key label unit legacyField',string),fieldType:choice('text','boolean','numberRange'),options:list(string),...fields('keyFeature typePart active',boolean),compareMode:string,order:number},['id','category','key','fieldType']);
  const zone=shape(fields('bodyColor frontMaterial frontColor backMaterial openingSystem bodyPcvMode bodyPcvCustomColor',string));
  const preference=(v,p)=>{if(v===null)return;const s=v?.kind==='system'?{kind:choice('system'),systemKey:id}:{kind:choice('box'),runnerType:id,manufacturer:id,runnerSeries:id};shape(s,Object.keys(s))(v,p);};
  const updated=shape({updatedAt:date});
  const decimal=(v,p)=>{if(v==='')return;if(typeof v==='number'){nonnegative(v,p);return;}string(v,p);if(!/^\d+(?:[.,]\d+)?$/.test(v))fail('GLOBAL_VALUE_INVALID',p);};
  const worker=shape({id,name:string,employment:choice('employee','external'),payMode:choice('total','parts','hourlyNet'),...fields('cost fte absence productive grossPay employerCharges otherPay netHourly hourlyCost',decimal)},['name','cost','fte','absence','productive']);
  const finance=shape({year:integer,crew:integer,margin:decimal,vat:decimal,buyVat:decimal,deduction:decimal,overheadConfirmed:boolean,ownerBudgetReviewed:boolean,workers:list(worker),
    rateCrews:list(shape({rateId:id,workerIds:list(id)},['rateId','workerIds'])),
    staffPeriods:list(shape({period:string,crew:integer,workers:list(worker),rateCrews:list(shape({rateId:id,workerIds:list(id)},['rateId','workerIds']))},['period','crew','workers'])),
    payrollParameters:list(shape({year:integer,...fields('minimum employeeSocial health tax taxCredit taxExpense taxLimit employer',decimal)},['year'])),
    months:list(shape({period:string,payroll:decimal,overhead:decimal,paidHours:decimal,productiveHours:decimal,workedDays:decimal,complete:boolean},['period','payroll','overhead','complete']))},['year','crew','margin','vat','overheadConfirmed','workers']);
  const teamMember=shape({id,name:string,hourly:nonnegative,external:boolean},['name','hourly']);
  const workBasis=shape({
    ...fields('workshopSize workshopInternal assemblySize assemblyInternal helperSize helperInternal',integer),
    ...fields('workshopHourly workshopExternalHourly assemblyHourly assemblyExternalHourly helperHourly helperExternalHourly',decimal),
    assemblyTeam:list(teamMember),
    segments:list(shape({stage:choice('workshop','assembly'),time:nonnegative,size:integer,internal:integer,hourly:decimal,externalHourly:nonnegative},['stage','time','size','internal','hourly','externalHourly']))
  });
  const job=shape({id,investorId:id,rooms:list(id),...fields('name type closed',string),
    ...fields('gross actualGross incomeTax vat labor shared crew workshop assembly helper actualWorkshop actualHelper purchaseDeduction',decimal),
    basisVersion:choice(1),assumptions:list(string),workBasis,
    ...fields('workshopConfirmed purchasesConfirmed datesConfirmed assemblyNotPerformed revenueConfirmed planConfirmed frozen separateStages',boolean),
    stages:list(shape({kind:choice('measurement','design','transport','carrying','other'),group:choice('workshop','assembly'),
      hours:nonnegative,name:string,actual:decimal,actualPeople:decimal,actualCost:decimal,external:boolean},['kind','group','hours'])),
    purchases:list(shape({id,name:string,kind:choice('material','other'),source:choice('quote','reserve','manual'),extra:boolean,estimated:boolean,
      sku:string,unit:string,quantity:positive,importedLots:list(shape({quantity:positive,gross:nonnegative,vat:nonnegative,number:string},['quantity','gross','vat','number'])),
      catalogId:id,stockIds:list(id),stockLots:list(shape({id,quantity:positive,economic:nonnegative,estimated:boolean},['id','quantity','economic','estimated'])),
      stockSuggestion:shape({order:nonnegative,packMm:positive,packs:integer,cutsMm:list(positive),keepRemnants:boolean},['order','packMm','packs']),
      ...fields('plan planEconomic actual vat deduction actualVat actualDeduction',decimal)},['name','kind','plan','actual','vat','deduction'])),
    invoices:list(shape({id,name:string,rows:list(id),...fields('gross vat deduction',decimal)},['id','name','rows','gross','vat','deduction'])),
    sales:list(shape({gross:decimal,vat:decimal},['gross','vat'])),
    actualSales:list(shape({gross:decimal,vat:decimal},['gross','vat'])),
    days:list(shape({date:string,hours:decimal,people:decimal,team:list(teamMember),automaticTeam:boolean},['date','hours','people']))},
    ['id','investorId','rooms','sales','purchases','days']);
  const vehicleCosts=list(shape({name:string,gross:decimal,vat:decimal,months:list(shape({period:string,gross:decimal,vat:decimal},['period','gross','vat']))},['name','gross','vat','months']));
  const vehicle=shape({id,name:string,fuel:string,...fields('litres price multiplier km fuelVat deduction',decimal),maintenance:vehicleCosts},['id','name','maintenance']);
  const schemas={
    materials:material,hardware,
    manufacturers:string,categories:string,
    suppliers:shape({id,name:string,defaultDiscountPercent:number,active:boolean},['id','name']),
    types:shape({id,name:string,allowedCategories:list(string),active:boolean},['id','name','allowedCategories']),
    technicalParams:definition,
    hardwareSettings:shape({defaultSupplierId:id,...fields('defaultVatRate defaultMarkupPercent',number),...fields('defaultQuoteBase defaultPricingMode',string),
      subcontractors:list(shape({id,name:string,unit:choice('m2','szt','order','%'),net:nullable(number),vat:nonnegative,markup:nonnegative,source:string,threshold:positive},
        ['id','name','unit','net','vat','markup','source']))}),
    labor,workshopServices:labor,
    stock:shape({id,material:id,width:positive,height:positive,qty:integer,thicknessMm:positive,unitEconomic:nonnegative,
      stockType:choice('sheet','worktop','led','strip','edging','hardware','other'),origin:choice('unknown','warehouse','charged')},['id','material','width','height','qty']),
    programDefaults:(v,p)=>{if(v?.version===1){shape({version:choice(1),materials:shape(fields('bodyColor frontMaterial frontColor backMaterial',string)),hardware:shape(fields('hingesManufacturer drawerSystemManufacturer drawerSystemKey liftManufacturer slidingSystemManufacturer cargoManufacturer accessoriesManufacturer',string))},['version','materials','hardware'])(v,p);return;}shape({version:choice(2),kitchenDesigner,general:shape(fields('finishStandard blendStandard countertopMaterialId',string)),zones:shape({lower:zone,middle:zone,upper:zone},['lower','middle','upper']),hardware:shape({...fields('hingesManufacturer drawerSystemManufacturer drawerSystemKey liftManufacturer slidingSystemManufacturer cargoManufacturer accessoriesManufacturer',string),drawerPreference:preference}),studioFurniture:(rows,path)=>{if(!FC.studioFurniture)fail('GLOBAL_DEPENDENCY_UNAVAILABLE',path);FC.studioFurniture.validateLibrary(rows);}},['version','general','zones','hardware'])(v,p);},
    company:shape({company:shape(fields('displayName legalName ownerName nip regon addressLine postalCode city country phone email website notes',string)),transport:shape({provider:string,profile:string,billingMode:choice('one_way','round_trip'),roundingKm:nonnegative,minimumBillableKm:nonnegative,...fields('minimumTravelMin roundingTravelMin fuelLitersPer100Km fuelPricePerLiter vehicleCostMultiplier',nonnegative),attribution:string,
      vehicles:list(vehicle),vehicleDefaults:shape(fields('delivery survey',string)),
      procurement:shape({rates:shape({sheets:nonnegative,accessories:nonnegative},['sheets','accessories']),
        sources:list(shape({materialId:id,supplierId:id},['materialId','supplierId']))},['rates','sources'])}),meta:updated},['company','transport']),
    businessCosts:shape({rows:list(shape({id,seriesId:id,...fields('category name amountNet amountGrossBudget paymentDay note month effectiveFrom',string),vatRate:nonnegative,billingPeriod:choice('monthly','quarterly','halfYear','yearly','once'),active:boolean,deductible:decimal,allocation:choice('firm','job','payroll','vehicle'),costType:choice('fixed','variable'),rollup:choice('consumables')},['id','name'])),meta:updated,finance,jobs:list(job),
      invoiceRegister:list(shape({key:string,supplier:string,number:string,date:string,
        lines:list(shape({id,sku:string,name:string,unit:string,quantity:positive,gross:nonnegative,vat:nonnegative,
          receipt:shape({stockId:id,quantity:positive,gross:nonnegative,economic:nonnegative,date:string},['stockId','quantity','gross','economic','date']),
          assignments:list(shape({jobId:id,purchaseId:id,quantity:positive},['jobId','purchaseId','quantity']))},['id','sku','name','unit','quantity','gross','vat','assignments']))},['key','supplier','number','date','lines'])),
      equipment:list(shape({id,name:string,group:choice('stationary','portable'),owned:boolean,rateId:string,...fields('years count renewGross resaleGross vat deduction rateHours serviceGross serviceVat',decimal),
        months:list(shape({period:string,gross:decimal,vat:decimal},['period','gross','vat']))},['id','name','group','owned','years','count','months']))},['rows'])
  };
  const single=new Set(['hardwareSettings','programDefaults','company','businessCosts']);
  const dictionary=new Set(['manufacturers','categories']);
  const sources={materials:['fc_sheet_materials_v1','fc_materials_v1'],hardware:['fc_accessories_v1'],manufacturers:['fc_hardware_manufacturers_v1'],suppliers:['fc_hardware_suppliers_v1','hardwareSuppliers'],categories:['fc_hardware_categories_v1','hardwareCategories'],types:['fc_hardware_types_v1','hardwareTypes'],technicalParams:['fc_hardware_technical_params_v1','hardwareTechnicalParams'],hardwareSettings:['fc_hardware_settings_v1','hardwareSettings'],labor:['fc_quote_rates_v1','fc_services_v1'],workshopServices:['fc_workshop_services_v1'],stock:['fc_sheets_v1'],programDefaults:['fc_program_defaults_v1'],company:['fc_company_profile_v1'],businessCosts:['fc_business_costs_v1']};
  // Schema metadata only: keep diagnostic names tied to this static contract.
  Object.values(sources).forEach(Object.freeze);Object.freeze(sources);
  function aliasConflictMetadata(error){
    try{
      const domain=error?.code==='GLOBAL_ALIAS_CONFLICT'&&typeof error.path==='string'?error.path:null;
      if(domain&&Object.hasOwn(sources,domain)&&sources[domain].length===2)return {domain,keys:[...sources[domain]]};
    }catch(_){}
    return {domain:'UNKNOWN',keys:[]};
  }
  const validateBundle=model=>{if(!object(model)||Object.keys(schemas).some(d=>!Object.hasOwn(model,d)))fail('GLOBAL_BUNDLE_INCOMPLETE');return validate(model);};
  const canonical=v=>{if(!FC.projectExportContract?.canonical)fail('GLOBAL_DEPENDENCY_UNAVAILABLE');return FC.projectExportContract.canonical(v);};
  const clone=v=>JSON.parse(canonical(v));
  const sha=async bytes=>{if(!globalThis.crypto?.subtle)fail('GLOBAL_HASH_UNAVAILABLE');const x=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,'0')).join('');};
  const encode=v=>new TextEncoder().encode(canonical(v));
  function validate(model){
    if(!object(model)||!Object.keys(model).length)fail('GLOBAL_SCOPE_INVALID');
    for(const d of Object.keys(model)){
      if(!Object.hasOwn(schemas,d))fail('GLOBAL_DOMAIN_UNSUPPORTED');
      const rows=single.has(d)?[model[d]]:model[d];if(!Array.isArray(rows))fail('GLOBAL_VALUE_INVALID',d);
      const ids=new Set();for(const row of rows){schemas[d](row,d);const key=single.has(d)?'singleton':dictionary.has(d)?row:row.id;id(key,d);if(ids.has(key))fail('GLOBAL_DUPLICATE_ID',d);ids.add(key);}
    }
    if(model.businessCosts?.jobs){
      const ids=model.businessCosts.jobs.map(x=>x.id);
      if(new Set(ids).size!==ids.length)fail('GLOBAL_DUPLICATE_ID','businessCosts.jobs');
      for(const row of model.businessCosts.jobs){
        const purchases=new Map(),claimed=new Set(),invoiceIds=new Set();
        for(const item of row.purchases){
          if(!item.id)continue;
          if(purchases.has(item.id))fail('GLOBAL_DUPLICATE_ID','businessCosts.purchases');
          purchases.set(item.id,item);
        }
        for(const invoice of row.invoices||[]){
          if(invoiceIds.has(invoice.id))fail('GLOBAL_DUPLICATE_ID','businessCosts.invoices');
          invoiceIds.add(invoice.id);
          if(invoice.gross==='')continue;
          let kind;
          if(!invoice.rows.length)fail('GLOBAL_REFERENCE_MISSING','businessCosts.invoices');
          for(const id of invoice.rows){
            const item=purchases.get(id);
            if(!item||item.extra)fail('GLOBAL_REFERENCE_MISSING','businessCosts.invoices');
            if(claimed.has(id)||item.actual!==''||kind&&kind!==item.kind)fail('GLOBAL_REFERENCE_CONFLICT','businessCosts.invoices');
            kind=item.kind;claimed.add(id);
          }
        }
      }
    }
    const requireDomain=d=>{if(!Object.hasOwn(model,d))fail('GLOBAL_DEPENDENCY_MISSING',d);return model[d];};
    const reference=(d,key,field='id')=>{if(key&&!requireDomain(d).some(r=>(typeof r==='string'?r:r[field])===key))fail('GLOBAL_REFERENCE_MISSING',d);};
    for(const row of model.hardware||[]){
      if(row.manufacturer)reference('manufacturers',row.manufacturer);reference('categories',row.hardwareCategory);
      if(row.supplierId)reference('suppliers',row.supplierId);
      for(const p of row.supplierPrices||[])reference('suppliers',p.supplierId);
      if((row.supplierPrices||[]).filter(p=>p.useForQuote).length>1)fail('GLOBAL_REFERENCE_CONFLICT','hardware.supplierPrices');
      for(const part of row.bundleItems||[]){if(part.itemId===row.id)fail('GLOBAL_REFERENCE_CONFLICT','hardware.bundleItems');reference('hardware',part.itemId);}
      for(const [key,val]of Object.entries(row.technicalParams||{})){
        const def=requireDomain('technicalParams').find(d=>d.key===key&&d.category===row.hardwareCategory);if(!def)fail('GLOBAL_REFERENCE_MISSING','hardware.technicalParams');
        if(def.fieldType==='numberRange'){shape({from:(v,p)=>{if(v!=='')number(v,p);},to:(v,p)=>{if(v!=='')number(v,p);}},['from','to'])(val,'hardware.technicalParams');if(val.from!==''&&val.to!==''&&val.from>val.to)fail('GLOBAL_VALUE_INVALID');}
        else {shape({value:def.fieldType==='boolean'?(v,p)=>{if(v!=='')boolean(v,p);}:string},['value'])(val,'hardware.technicalParams');if(def.fieldType==='text'&&val.value!==''&&def.options?.length&&!def.options.includes(val.value))fail('GLOBAL_VALUE_INVALID');}
      }
    }
    for(const r of model.hardware||[]){
      for(const [field,values]of Object.entries({hardwareUnit:['szt.','kpl.','mb','m²','zestaw'],quoteBase:['catalogGross','purchaseGross','manualGross'],pricingMode:['markup','manualPrice'],bundleCostMode:['ownPrice','components'],status:['active','hidden','archived'],priceStatus:['current','review','old','archived']}))if(Object.hasOwn(r,field))choice(...values)(r[field],'hardware.'+field);
      for(const p of r.supplierPrices||[])if(Object.hasOwn(p,'priceStatus'))choice('current','review','old','archived')(p.priceStatus,'hardware.supplierPrices.priceStatus');
    }
    for(const r of model.technicalParams||[])if(Object.hasOwn(r,'compareMode'))choice('equal','withinRange','rangeOverlap','minGte','ignore')(r.compareMode,'technicalParams.compareMode');
    for(const r of [...(model.labor||[]),...(model.workshopServices||[])]){
      if(Object.hasOwn(r,'pricingMode'))choice('fixed','perUnit','startPlusUnit','time','timeTiers','timeStartStep','advanced')(r.pricingMode,'labor.pricingMode');
      if(Object.hasOwn(r,'quantityMode'))choice('none','linear','tiers','startStep')(r.quantityMode,'labor.quantityMode');
    }
    // A recursive bundle would change pricing semantics; refuse instead of repairing.
    const visit=(key,stack)=>{if(stack.has(key))fail('GLOBAL_REFERENCE_CONFLICT','hardware.bundleItems');const row=model.hardware?.find(r=>r.id===key);for(const part of row?.bundleItems||[])visit(part.itemId,new Set([...stack,key]));};
    (model.hardware||[]).forEach(r=>visit(r.id,new Set()));
    for(const r of model.types||[])for(const category of r.allowedCategories)reference('categories',category);
    const defKeys=new Set();for(const d of model.technicalParams||[]){const k=canonical([d.category,d.key]);if(defKeys.has(k))fail('GLOBAL_DUPLICATE_ID','technicalParams');defKeys.add(k);}
    if(model.hardwareSettings?.defaultSupplierId)reference('suppliers',model.hardwareSettings.defaultSupplierId);
    const hourly=(model.labor||[]).filter(r=>r.isHourlyRate||r.systemRate||r.category==='Stawki godzinowe'),codes=new Set();
    for(const r of hourly){const key=r.rateKey||r.rateCode||r.rateType;if(!key||codes.has(key))fail('GLOBAL_REFERENCE_CONFLICT','labor.rateCode');codes.add(key);}
    for(const r of model.labor||[])if(!hourly.includes(r)&&r.rateType&&r.pricingMode!=='fixed'&&!codes.has(r.rateType))fail('GLOBAL_REFERENCE_MISSING','labor.rateType');
    const dependencies=[];
    for(const d of model.technicalParams||[])if(!requireDomain('categories').includes(d.category))dependencies.push({kind:'unusedParameterCategory',value:d.category,requirement:'dictionary entry required before using this category'});
    for(const row of model.stock||[])dependencies.push({kind:'productionMaterialKey',value:row.material,requirement:'bind using project material resolver before calculation'});
    if(model.programDefaults)dependencies.push({kind:'programDefaults',requirement:'resolve material names and built-in drawer systems against destination runtime'});
    return {dependencies,warnings:['Restored data is not proof of identical WYCENA; global grain/rotation Issue #47 and project/quote coverage remain separate.']};
  }
  // Strict RAW capture is explicit; never enumerate storage or invoke normalizers/setters.
  function capture(storage,domains){
    if(!storage||typeof storage.getItem!=='function'||!Array.isArray(domains)||new Set(domains).size!==domains.length)fail('GLOBAL_SCOPE_INVALID');
    const evidence=new Map(),model={};
    const read=key=>{try{const raw=storage.getItem(key);evidence.set(key,raw);return raw;}catch(_){fail('GLOBAL_STORAGE_UNAVAILABLE');}};
    const parse=raw=>{try{return JSON.parse(raw);}catch(_){fail('GLOBAL_STORAGE_INVALID');}};
    if(read('fc_edit_session_v1')!==null)fail('GLOBAL_EDIT_SESSION_ACTIVE');
    for(const d of domains){
      if(!Object.hasOwn(sources,d))fail('GLOBAL_DOMAIN_UNSUPPORTED');
      const [primary,alias]=sources[d],raw=read(primary),old=alias?read(alias):null;
      if(raw===null&&old===null)fail('GLOBAL_SOURCE_MISSING',d);
      const value=parse(raw===null?old:raw);
      if(raw!==null&&old!==null&&canonical(value)!==canonical(parse(old)))fail('GLOBAL_ALIAS_CONFLICT',d);
      if(d==='company'){
        // This single known non-business credential is intentionally local-only.
        if(!object(value.transport))fail('GLOBAL_VALUE_INVALID','company.transport');
        if(Object.hasOwn(value.transport,'apiKey')&&typeof value.transport.apiKey!=='string')fail('GLOBAL_VALUE_INVALID','company.transport');
        delete value.transport.apiKey;
      }
      model[d]=d==='stock'?(shape({sheets:list(schemas.stock)},['sheets'])(value,'stock'),value.sheets):value;
    }
    const diagnostic=validate(model);
    return {model:clone(model),...diagnostic,assertUnchanged(){for(const [key,raw]of evidence){let now;try{now=storage.getItem(key);}catch(_){fail('GLOBAL_STORAGE_UNAVAILABLE');}if(now!==raw)fail('GLOBAL_SOURCE_CHANGED');}}};
  }
  const MAX_RECORD_BYTES=131072,MAX_DIRECTORY_BYTES=131072,MAX_RECORDS=1024,MAX_TOTAL_BYTES=33554432;
  // Only new workbook IDs opt in. Keep legacy hashes, row order and individual IDs
  // intact. The first row supplies a unique record ID (validated before packing).
  const imported=row=>typeof row?.id==='string'&&row.id.startsWith('matpack_');
  function materialRecords(rows,ownerUid){
    const records=[];
    let batch=null,size=0;
    for(const row of rows){
      if(!imported(row)){batch=null;records.push(row);continue;}
      const length=encode(row).length;
      if(!batch||batch.length===50||size+1+length>MAX_RECORD_BYTES){
        batch=[];
        size=encode({version:1,ownerUid,domain:'materials',recordId:row.id,value:[]}).length;
        if(size+length>MAX_RECORD_BYTES){records.push(row);batch=null;continue;}
        records.push(batch);
      }
      size+=length+(batch.length?1:0);
      batch.push(row);
    }
    return records;
  }
  async function pack(ownerUid,model){
    id(ownerUid);const diagnostic=validate(model),directory={},records=[];let total=0;
    for(const d of Object.keys(model).sort()){
      directory[d]=[];
      // Keep old singleton bytes intact. Changed jobs are separate immutable records.
      const splitJobs=d==='businessCosts' && model[d].jobs?.length;
      const entries=d==='materials'?materialRecords(model[d],ownerUid):
        splitJobs?[{...model[d],jobs:[]},...model[d].jobs]:single.has(d)?[model[d]]:model[d];
      for(const [index,value] of entries.entries()){
        const recordId=d==='materials'&&Array.isArray(value)?value[0].id:
          splitJobs && index>0?'job:'+value.id:single.has(d)?'singleton':dictionary.has(d)?value:value.id;
        const envelope={version:1,ownerUid,domain:d,recordId,value},bytes=encode(envelope);
        if(bytes.length>MAX_RECORD_BYTES)fail('GLOBAL_RECORD_TOO_LARGE',d);total+=bytes.length;
        const hash=await sha(bytes);records.push({ownerUid,version:1,domain:d,recordId,hash,json:canonical(envelope),byteLength:bytes.length});directory[d].push({id:recordId,hash});
      }
    }
    if(records.length>MAX_RECORDS||total>MAX_TOTAL_BYTES||encode(directory).length>MAX_DIRECTORY_BYTES)fail('GLOBAL_SIZE_LIMIT');
    return {ownerUid,directory:clone(directory),directoryJson:canonical(directory),directoryHash:await sha(encode(directory)),records,...diagnostic};
  }
  async function unpack(ownerUid,directory,records){
    if(!object(directory)||!Array.isArray(records)||records.length>MAX_RECORDS||encode(directory).length>MAX_DIRECTORY_BYTES)fail('GLOBAL_DIRECTORY_INVALID');
    const model={},byHash=new Map();for(const r of records){if(byHash.has(r.hash))fail('GLOBAL_DUPLICATE_ID');byHash.set(r.hash,r);}
    let count=0,total=0;
    for(const [d,entries]of Object.entries(directory)){
      if(!Object.hasOwn(schemas,d)||!Array.isArray(entries)||(single.has(d)&&d!=='businessCosts'&&entries.length!==1))fail('GLOBAL_DIRECTORY_INVALID');
      const values=[];for(const ref of entries){shape({id,hash:hashValue},['id','hash'])(ref,'directory');const r=byHash.get(ref.hash);if(!r)fail('GLOBAL_RECORD_MISSING');
        shape({ownerUid:id,version:choice(1),domain:string,recordId:id,hash:hashValue,json:(v,p)=>{if(typeof v!=='string')fail('GLOBAL_VALUE_INVALID',p);},byteLength:integer},['ownerUid','version','domain','recordId','hash','json','byteLength'])(r,'record');
        if(r.ownerUid!==ownerUid||r.domain!==d||r.recordId!==ref.id)fail('GLOBAL_OWNER_INVALID');
        // Record JSON can exceed the normal business string length.
        const bytes=new TextEncoder().encode(r.json);total+=bytes.length;
        if(bytes.length>MAX_RECORD_BYTES||bytes.length!==r.byteLength||await sha(bytes)!==ref.hash)fail('GLOBAL_INTEGRITY_INVALID');
        let e;try{e=JSON.parse(r.json);}catch(_){fail('GLOBAL_RECORD_INVALID');}
        shape({version:choice(1),ownerUid:id,domain:string,recordId:id,value:()=>{}},['version','ownerUid','domain','recordId','value'])(e,'record');
        if(canonical(e)!==r.json||e.ownerUid!==ownerUid||e.domain!==d||e.recordId!==ref.id)fail('GLOBAL_OWNER_INVALID');
        if(d==='materials'&&Array.isArray(e.value)){
          if(!e.value.length||e.value.length>50||e.value[0]?.id!==ref.id||!e.value.every(imported))fail('GLOBAL_DIRECTORY_INVALID');
          values.push(...e.value);
        }else values.push(e.value);
        count++;
      }
      if(d==='businessCosts'&&entries.length>1){
        if(entries[0].id!=='singleton'||!Array.isArray(values[0]?.jobs)||values[0].jobs.length)fail('GLOBAL_DIRECTORY_INVALID');
        model[d]={...values[0],jobs:values.slice(1)};
      }else model[d]=single.has(d)?values[0]:values;
    }
    if(count!==records.length||total>MAX_TOTAL_BYTES)fail('GLOBAL_DIRECTORY_INVALID');const diagnostic=validate(model);
    const packed=await pack(ownerUid,model);if(packed.directoryJson!==canonical(directory))fail('GLOBAL_DIRECTORY_INVALID');return {model:clone(model),...diagnostic};
  }
  function hashValue(v,p){if(typeof v!=='string'||! /^[a-f0-9]{64}$/.test(v))fail('GLOBAL_HASH_INVALID',p);}
  FC.globalDataContract={validate,validateBundle,capture,pack,unpack,canonical,sha,encode,fail,clone,id,hashValue,shape,integer,schemas,sources,aliasConflictMetadata,single,dictionary,MAX_RECORD_BYTES,MAX_DIRECTORY_BYTES,MAX_RECORDS,MAX_TOTAL_BYTES};
})();
