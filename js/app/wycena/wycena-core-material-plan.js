(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const utils = FC.wycenaCoreUtils;
  const catalog = FC.wycenaCoreCatalog;
  const source = FC.wycenaCoreSource;
  const selectionApi = FC.wycenaCoreSelection;

  function retryWycenaCoreModule(apiKey, missingLabel){
    try{
      const state = FC.__wycenaCoreModuleRetries = FC.__wycenaCoreModuleRetries || {};
      const count = state[apiKey] = (Number(state[apiKey]) || 0) + 1;
      if(count > 12){
        try{ console.warn('WYCENA: moduł nie wystartował po ponowieniach', apiKey, missingLabel); }catch(_){}
        return;
      }
      const current = document.currentScript && document.currentScript.getAttribute ? (document.currentScript.getAttribute('src') || '') : '';
      if(!current) return;
      window.setTimeout(function(){
        try{
          if(FC[apiKey]) return;
          const script = document.createElement('script');
          script.defer = true;
          script.async = false;
          script.src = current + (current.indexOf('?') === -1 ? '?' : '&') + 'wycena_dep_retry=' + count + '_' + Date.now();
          document.head.appendChild(script);
        }catch(_){}
      }, Math.min(1200, 80 * count));
    }catch(_){}
  }

  if(!(utils && catalog && source && selectionApi)){
    retryWycenaCoreModule('wycenaCoreMaterialPlan', 'FC.wycenaCoreUtils/Catalog/Source/Selection');
    return;
  }

  function isPartRotationAllowed(part, grainOn, overrides){
    if(part?.grainLocked)return false;
    if(!grainOn) return true;
    if(part && part.ignoreGrain) return true;
    const sig = FC.rozrysPrefs && typeof FC.rozrysPrefs.partSignature === 'function'
      ? FC.rozrysPrefs.partSignature(part)
      : `${part && part.material || ''}||${part && part.name || ''}||${part && part.w || 0}x${part && part.h || 0}`;
    return !!(overrides && overrides[sig]);
  }

  function readRozrysControl(id, fallback){
    try{
      const el = document.getElementById(id);
      return el ? el.value : fallback;
    }catch(_){
      return fallback;
    }
  }

  async function computePlanForMaterial(material, parts, options){
    const assertCurrent=options && options.assertCurrent || (()=>{});
    assertCurrent();
    const projectMode=options && options.pcvMode === 'project';
    const engineOptions=Object.assign({},options,{isPartRotationAllowed,partSignature:FC.rozrysPrefs?.partSignature,loadEdgeStore:FC.rozrysPrefs?.loadEdgeStore});
    const unit = String(readRozrysControl('rozUnit', 'cm') || 'cm');
    const st = {
      material,
      unit,
      boardW: Number(readRozrysControl('rozW', unit === 'mm' ? 2800 : 280)) || (unit === 'mm' ? 2800 : 280),
      boardH: Number(readRozrysControl('rozH', unit === 'mm' ? 2070 : 207)) || (unit === 'mm' ? 2070 : 207),
      kerf: Number(readRozrysControl('rozK', unit === 'mm' ? 4 : 0.4)) || (unit === 'mm' ? 4 : 0.4),
      edgeTrim: Number(readRozrysControl('rozTrim', unit === 'mm' ? 10 : 1)) || (unit === 'mm' ? 10 : 1),
      minScrapW: Number(readRozrysControl('rozMinScrapW', 0)) || 0,
      minScrapH: Number(readRozrysControl('rozMinScrapH', 0)) || 0,
      heur: options?.engineMode==='sync'||typeof Worker!=='function'?'max':'optimax',
      optimaxProfile: String(readRozrysControl('rozHeur', 'max') || 'max'),
      direction: String(readRozrysControl('rozDir', 'start-optimax') || 'start-optimax'),
      edgeSubMm: Math.max(0, Number(readRozrysControl('rozEdgeSub', 0)) || 0),
    };
    const hasGrain = !!(FC.materialHasGrain && typeof FC.materialHasGrain === 'function' ? FC.materialHasGrain(material, typeof materials !== 'undefined' ? materials : []) : false);
    const grainExceptions = FC.rozrysPrefs && typeof FC.rozrysPrefs.getMaterialGrainExceptions === 'function'
      ? FC.rozrysPrefs.getMaterialGrainExceptions(material, (parts || []).map((part)=> FC.rozrysPrefs.partSignature(part)), hasGrain)
      : {};
    st.grain = !!(FC.rozrysPrefs && typeof FC.rozrysPrefs.getMaterialGrainEnabled === 'function' ? FC.rozrysPrefs.getMaterialGrainEnabled(material, hasGrain) : hasGrain);
    st.grainExceptions = grainExceptions || {};
    const mmToUnit = (unitName, mm)=> unitName === 'mm' ? Math.round(Number(mm)||0) : Math.round((Number(mm)||0)/10*10)/10;
    const format = FC.catalogSelectors?.materialFormat?.(material);
    const largest = FC.rozrysStock?.getLargestSheetFormatForMaterial?.(material,Math.round(st.boardW*(unit==='mm'?1:10)),Math.round(st.boardH*(unit==='mm'?1:10)))
      || format || {width:st.boardW*(unit==='mm'?1:10),height:st.boardH*(unit==='mm'?1:10)};
    if(largest && largest.width && largest.height){
      st.boardW = mmToUnit(unit, largest.width);
      st.boardH = mmToUnit(unit, largest.height);
    }
    if(FC.rozrysStock && typeof FC.rozrysStock.getRealHalfStockForMaterial === 'function'){
      const half = FC.rozrysStock.getRealHalfStockForMaterial(material, largest.width || 2800, largest.height || 2070);
      st.realHalfQty = Math.max(0, Number(half && half.qty) || 0);
      st.realHalfBoardW = Math.max(0, Number(half && half.width) || 0);
      st.realHalfBoardH = Math.max(0, Number(half && half.height) || 0);
    }
    if(FC.rozrysStock && typeof FC.rozrysStock.getExactSheetStockForMaterial === 'function'){
      const exact = FC.rozrysStock.getExactSheetStockForMaterial(material, Math.round(Number(largest.width)||2800), Math.round(Number(largest.height)||2070));
      st.stockExactQty = Math.max(0, Number(exact && exact.qty) || 0);
      st.stockFullBoardW = Math.max(0, Number(exact && exact.width) || 0);
      st.stockFullBoardH = Math.max(0, Number(exact && exact.height) || 0);
    }
    st.stockSignature = FC.rozrysStock && typeof FC.rozrysStock.buildStockSignatureForMaterial === 'function'
      ? FC.rozrysStock.buildStockSignatureForMaterial(material)
      : '';
    st.stockPolicy='stock_limit_v4';
    FC.drawingCutParts?.useFullFormat(st,material);
    const cache = !projectMode && !options?.onStudioPlan && FC.rozrysCache && typeof FC.rozrysCache.loadPlanCache === 'function' ? (FC.rozrysCache.loadPlanCache() || {}) : {};
    const cacheKey = !projectMode && !options?.onStudioPlan && FC.rozrysCache && typeof FC.rozrysCache.makePlanCacheKey === 'function'
      ? FC.rozrysCache.makePlanCacheKey(st, parts, { partSignature:FC.rozrysPrefs && FC.rozrysPrefs.partSignature, isPartRotationAllowed, loadEdgeStore:FC.rozrysPrefs && FC.rozrysPrefs.loadEdgeStore })
      : '';
    if(cacheKey && cache[cacheKey] && cache[cacheKey].plan){
      return { plan:cache[cacheKey].plan, source:'cache' };
    }
    const engine=FC.rozrysEngine;
    const optimizerParts=rows=>projectMode?rows.map(FC.projectPcvResolver.withQuantity):rows;
    // Only the synchronous preparation (including PCV validation) sees the
    // prospective cabinets. The worker receives ordinary optimizer parts.
    const launch=fn=>{
      if(!options?.layoutRoom)return fn();
      let result;
      FC.roomQuoteSources.withLayout(options.layoutRoomId,options.layoutRoom,()=>{result=fn();});
      return result;
    };
    const compute=(state,rows)=>engine.computePlanWithCurrentEngine(state,rows,{}, {
      computePlan:(params,items)=>launch(()=>engine.computePlan(params,optimizerParts(items),engineOptions)),
      computePlanPanelProAsync:(params,items,progress,control,panel)=>launch(()=>engine.computePlanPanelProAsync(params,optimizerParts(items),progress,control,panel,engineOptions)),
    });
    let plan=engine?.computePlanWithCurrentEngine?await compute(st,parts):null;
    const orderOnlyPlan=plan;
    assertCurrent();
    if(FC.rozrysStock && typeof FC.rozrysStock.applySheetStockLimit === 'function'){
      plan = await FC.rozrysStock.applySheetStockLimit(material, st, parts, plan, {}, {computePlanWithCurrentEngine:compute,partSignature:projectMode?FC.projectPcvResolver.planKey:FC.rozrysPrefs?.partSignature,isPartRotationAllowed});
      if(plan?.sheets?.some(sheet=>sheet.stockId)&&orderOnlyPlan)plan={...plan,orderOnlyPlan};
    }
    assertCurrent();
    if(projectMode)plan=FC.projectPcvResolver.attachPlanProvenance(plan,parts,Object.assign({},engineOptions,{complete:true}));
    if(cacheKey && plan && FC.rozrysCache && typeof FC.rozrysCache.savePlanCache === 'function'){
      cache[cacheKey] = { ts:Date.now(), plan:utils.clone(plan) };
      FC.rozrysCache.savePlanCache(cache);
    }
    return { plan, source:'generated' };
  }

  function round(value, digits){
    const n = Number(value) || 0;
    const f = Math.pow(10, digits || 2);
    return Math.round(n * f) / f;
  }

  function normalizeUnit(value, materialName){
    const raw = String(value || '').trim().toLowerCase();
    if(['sheet','arkusz','ark.','ark'].includes(raw)) return 'sheet';
    if(['m2','m²'].includes(raw)) return 'm2';
    if(raw === 'mb') return 'mb';
    if(['piece','szt','szt.'].includes(raw)) return 'piece';
    const name = String(materialName || '').toLowerCase();
    if(name.includes('obrze')) return 'mb';
    if(name.includes('hdf') || name.includes('lakier') || name.includes('akryl')) return 'm2';
    if(name.includes('blat')) return 'piece';
    return 'sheet';
  }

  function unitLabel(value){
    if(value === 'sheet') return 'ark.';
    if(value === 'm2') return 'm²';
    if(value === 'mb') return 'mb';
    if(value === 'piece') return 'szt.';
    return String(value || '');
  }

  function priceUnitLabel(value){
    if(value === 'sheet') return 'arkusz';
    if(value === 'm2') return 'm²';
    if(value === 'mb') return 'mb';
    if(value === 'piece') return 'szt.';
    return String(value || '');
  }

  function partDimToMm(part, keyA, keyB){
    const src = part || {};
    const primary = Number(src[keyA]) || 0;
    if(primary > 0) return Math.round(primary);
    const fallback = Number(src[keyB]) || 0;
    if(!(fallback > 0)) return 0;
    // Agregat ROZRYS przekazuje `w/h` w mm. Surowe części MATERIAŁU używają `a/b` w cm.
    // Nie wolno zgadywać po progu 300, bo front 30 cm w agregacie ma dokładnie 300 mm.
    return Math.round(fallback * 10);
  }

  function partAreaM2(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=>{
      const wMm = partDimToMm(part, 'w', 'a');
      const hMm = partDimToMm(part, 'h', 'b');
      const qty = part?.qty==null?1:Math.max(0,Number(part.qty)||0);
      return sum + wMm * hMm * qty;
    }, 0) / 1000000;
  }

  function partCount(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=> sum + (part?.qty==null?1:Math.max(0,Number(part.qty)||0)), 0);
  }

  function getAllMaterialItems(){
    if(FC.catalogSelectors?.getSheetMaterials)return FC.catalogSelectors.getSheetMaterials();
    if(FC.catalogStore?.getSheetMaterials)return FC.catalogStore.getSheetMaterials();
    try{
      if(FC.catalogStore && typeof FC.catalogStore === 'function'){
        const store = FC.catalogStore();
        if(store && typeof store.getMaterials === 'function') return store.getMaterials();
      }
    }catch(_){ }
    try{ return Array.isArray(typeof materials !== 'undefined' ? materials : []) ? materials : []; }catch(_){ return []; }
  }

  function findEdgePriceItem(mode){
    const list = getAllMaterialItems();
    const normalizedMode = mode === 'front' ? 'front' : 'body';
    const isFront = (item)=> {
      const symbol = String(item && item.symbol || '').trim().toLowerCase();
      const name = String(item && item.name || '').trim().toLowerCase();
      return symbol === 'pcv-front' || symbol === 'pcv_front' || name.includes('pod kolor front');
    };
    const isEdge = (item)=> normalizeUnit(item && item.priceUnit, item && item.name) === 'mb' || String(item && item.name || '').toLowerCase().includes('obrze') || String(item && item.name || '').toLowerCase().includes('pcv');
    if(normalizedMode === 'front') return list.find((item)=> isEdge(item) && isFront(item)) || null;
    return list.find((item)=> isEdge(item) && !isFront(item)) || list.find((item)=> isEdge(item)) || null;
  }

  function buildEdgeLine(cfg){
    const mode = cfg && cfg.mode === 'front' ? 'front' : 'body';
    const rawMeters = round(Number(cfg && cfg.rawMeters) || 0, 3);
    const edgeItem = cfg && cfg.priceItem;
    const roomsText = String(cfg && cfg.roomsText || '');
    const missingName = mode === 'front' ? 'PCV pod kolor frontów — brak pozycji w cenniku' : 'Obrzeże PCV standard — brak pozycji w cenniku';
    const fallbackName = mode === 'front' ? 'PCV pod kolor frontów' : 'Obrzeże PCV standard';
    const wastePercent=edgeItem?.edgeWastePercent==null?10:Math.max(0,Number(edgeItem.edgeWastePercent)||0);
    const quotedMeters = round(rawMeters * (1+wastePercent/100), 3);
    const wasteMeters = round(quotedMeters - rawMeters, 3);
    const unitPrice = Number(edgeItem && edgeItem.price) || 0;
    return {
      key: mode === 'front' ? 'pcv_pod_kolor_frontow_zapas_10' : 'pcv_standard_zapas_10',
      type:'material',
      name: edgeItem ? String(edgeItem.name || fallbackName) : missingName,
      qty:quotedMeters,
      ...(Number.isFinite(edgeItem?.purchasePrice) && edgeItem.priceUnit==='mb'?{purchaseGrossTotal:round(quotedMeters*edgeItem.purchasePrice,2)}:{}),
      ...(Number.isFinite(edgeItem?.purchaseVat)?{purchaseVat:edgeItem.purchaseVat}:{}),
      unit:'mb',
      unitPrice,
      total:round(quotedMeters * unitPrice, 2),
      priceUnit:'mb',
      pricingMode:'edge',
      edgePricingMode:mode,
      materialId:String(edgeItem?.id||''),
      priceUpdatedAt:FC.priceReview?.priceDate(edgeItem,'material')||'',
      starterPrice:!!(edgeItem && edgeItem.starterPrice === true && !String(edgeItem.priceUserEditedAt || '').trim()),
      priceUserEditedAt:String(edgeItem && edgeItem.priceUserEditedAt || ''),
      subsection:'Obrzeża',
      rooms:roomsText,
      source:'material-edge-policy',
      edgeRawMeters:rawMeters,
      edgeWastePercent:wastePercent,
      edgeWasteMeters:wasteMeters,
      edgeQuotedMeters:quotedMeters,
      note:`Z elementów: ${rawMeters} mb • zapas +${wastePercent}% • do wyceny: ${quotedMeters} mb po zaokrągleniu metrów zgodnie z regułą PCV`,
      calculation: mode === 'front'
        ? `Cena = realne metry oklein z szafek ustawionych jako PCV pod kolor frontów, tylko dla formatek laminowanych, + ${wastePercent}% zapasu × cena PCV pod kolor frontów za mb z cennika materiałów.`
        : `Cena = realne metry oklein z szafek ustawionych jako PCV pod kolor płyty, tylko dla formatek laminowanych, + ${wastePercent}% zapasu × cena PCV standard za mb z cennika materiałów.`,
      warnings: edgeItem ? [] : ['Brak właściwej pozycji obrzeża w cenniku materiałów.'],
    };
  }

  function collectEdgeMetersFromMaterialSource(selectedRooms, materialScope, options){
    if(options && options.pcvMode === 'project')return FC.materialTabData.collectEdgeMetersForRooms(selectedRooms,Object.assign({},options,{materialScope,persist:false}));
    try{
      const dataApi = FC.materialTabData;
      if(dataApi && typeof dataApi.collectEdgeMetersForRooms === 'function'){
        return dataApi.collectEdgeMetersForRooms(selectedRooms, {
          materialScope,
          persist:false,
        }) || { edgeMeters:0 };
      }
    }catch(_){ }
    return { edgeMeters:0 };
  }

  function materialCalculationText(unit, planSource){
    if(unit === 'sheet') return 'Cena = liczba arkuszy z ROZRYSU × cena za arkusz z cennika materiałów. Korpusy i fronty o tym samym realnym materiale są liczone we wspólnej grupie rozkroju.';
    if(unit === 'm2') return 'Cena = suma powierzchni elementów × cena za m² z cennika materiałów. Dla lakieru/akrylu m² oznacza gotowy front; odwierty pod zawiasy i regulacja są osobnymi czynnościami robocizny.';
    if(unit === 'piece') return 'Cena = liczba całych sztuk × cena za sztukę z cennika.';
    return 'Cena = ilość × cena jednostkowa z cennika materiałów.';
  }

  function productionArea(material,plan,parts){
    const sheets=(plan?.sheets||[]).filter(sheet=>sheet.placements?.length);
    if(!sheets.length||plan.cancelled||plan.workerFailed||plan.unplaced?.length||plan.unsorted?.length||
      sheets.reduce((sum,sheet)=>sum+sheet.placements.filter(item=>!item.unplaced).length,0)!==parts)return null;
    const format=FC.catalogSelectors?.materialFormat?.(material);
    return sheets.reduce((sum,sheet)=>{
      const width=sheet.fullBoardW||plan.meta?.boardW||format?.width;
      const height=sheet.fullBoardH||plan.meta?.boardH||format?.height;
      const fraction=sheet.supplySource==='stock'?1:(sheet.virtualFraction===0.5?0.5:1);
      return sum+width*height*fraction/1e6;
    },0);
  }

  function buildMaterialLine(material, selectedParts, priceItem, planInfo, mode){
    const originalUnit = normalizeUnit(priceItem && priceItem.priceUnit, material);
    const drawn=selectedParts.some(part=>part.drawingSource);
    const whole=FC.drawingCutParts?.isFullProduct(priceItem);
    const priceUnit = whole&&priceItem.materialType==='blat'?'piece':mode==='own'?'m2':mode==='supplier'?'sheet':originalUnit;
    let unitPrice = Number(priceItem && priceItem.price) || 0;
    const drawerPlate=String(priceItem?.id||'').match(/^m_drawer_bottom_(10|16)_(?:white|grey)$/);
    if(partCount(selectedParts)>0&&(!priceItem||!Number.isFinite(Number(priceItem.price))||Number(priceItem.price)<0
      ||Number(priceItem.price)===0&&!priceItem.priceUserEditedAt
      ||drawerPlate&&(Number(priceItem.thicknessMm)!==Number(drawerPlate[1])||!(Number(priceItem.sheetWidthMm)>0&&Number(priceItem.sheetHeightMm)>0)))){
      throw selectionApi.createQuoteValidationError('material_catalog_unresolved','Sprawdź cennik materiałów','Nie potwierdzono ceny lub parametrów materiału: '+material);
    }
    const sourceLabel = (aggregateSource)=> aggregateSource === 'generated' ? 'arkusze z rozkroju wygenerowane do wyceny' : aggregateSource === 'cache' ? 'arkusze z ostatniego rozkroju' : 'brak rozkroju';
    let qty = 0;
    let note = '';
    const sheetMaterial=priceItem&&['laminat','hdf'].includes(String(priceItem.materialType).toLowerCase());
    const billingIncrement=sheetMaterial?(mode==='own'?'m2':mode==='supplier'?(priceItem.billingIncrement==='half-sheet'?'half-sheet':'sheet'):(priceItem.billingIncrement||(priceItem.materialType==='hdf'?'m2':'sheet'))):'exact';
    let billedAreaM2=0,equivalentSheets=0;
    const parts=partCount(selectedParts);
    const billingPlan=planInfo?.plan?.orderOnlyPlan||planInfo?.plan;
    let sheetCount=0;
    if(partCount(selectedParts)===0){qty=0;note='Brak elementów do rozliczenia.';}else if(whole||(sheetMaterial?billingIncrement!=='m2':priceUnit==='sheet')){
      const sheets=(Array.isArray(billingPlan?.sheets)?billingPlan.sheets:[]).filter(sheet=>sheet?.placements?.length);
      sheetCount=sheets.length;
      const placed=sheets.reduce((sum,sheet)=>sum+sheet.placements.length,0);
      if(!billingPlan||billingPlan.workerFailed||billingPlan.unsorted?.length||billingPlan.unplaced?.length||sheets.some(sheet=>sheet.placements.some(row=>row.unplaced))||placed!==partCount(selectedParts))throw selectionApi.createQuoteValidationError('material_layout_incomplete','Niekompletny rozkrój','Nie potwierdzono kompletnego rozkroju materiału: '+material);
      if(whole){
        const format={width:Number(priceItem.sheetWidthMm),height:Number(priceItem.sheetHeightMm)};
        equivalentSheets=sheetCount;
        const unitQuantity=unit=>unit==='m2'?format.width*format.height/1000000:unit==='mb'?Math.max(format.width,format.height)/1000:1;
        qty=sheetCount*unitQuantity(priceUnit);
        billedAreaM2=sheetCount*unitQuantity('m2');
        unitPrice*=unitQuantity(originalUnit)/unitQuantity(priceUnit);
        note=sheetCount+' pełne formaty z ROZRYSU • '+format.width+' × '+format.height+' mm';
      }else{
        // Fractions are assigned only by the real layout/half-format solver.
        const format=FC.rozrysStock?.getLargestSheetFormatForMaterial(material,2800,2070)||FC.catalogSelectors?.materialFormat(material)||{width:2800,height:2070};
        equivalentSheets=sheets.reduce((sum,sheet)=>sum+(FC.rozrysSheetModel?.billableSheetFraction(sheet,format,billingPlan.meta?.trim)|| (sheet.virtualFraction===0.5?0.5:1)),0);
        const billedSheets=billingIncrement==='half-sheet'?Math.ceil(equivalentSheets*2)/2:Math.ceil(equivalentSheets);
        billedAreaM2=billedSheets*format.width*format.height/1000000;
        qty=priceUnit==='m2'?billedAreaM2:billedSheets;
        if(mode==='supplier' && originalUnit==='m2')unitPrice*=format.width*format.height/1000000;
        note=sourceLabel(planInfo?.source)+' • '+billedSheets+' ark. • '+({sheet:'pełny arkusz','half-sheet':'pół arkusza',m2:'pełne m² w górę'}[billingIncrement]||'pełny arkusz');
      }
    }else if(priceUnit==='m2'||sheetMaterial){
      const area=partAreaM2(selectedParts);
      billedAreaM2=mode==='own'?Math.ceil(area*10-1e-9)/10:sheetMaterial?Math.ceil(area):round(area,3);
      const format=FC.rozrysStock?.getLargestSheetFormatForMaterial(material,2800,2070)||FC.catalogSelectors?.materialFormat(material)||{width:2800,height:2070};
      qty=priceUnit==='sheet'?billedAreaM2/(format.width*format.height/1000000):billedAreaM2;
      if(mode==='own'){
        const purchase=priceItem?.purchasePrice;
        if(purchase==null||!Number.isFinite(Number(purchase))||Number(purchase)<0)
          throw selectionApi.createQuoteValidationError('material_purchase_price_required','Uzupełnij cenę zakupu',material);
        unitPrice=Number(purchase)*(1+(priceItem.ownCutMarkupPercent??100)/100)/(originalUnit==='sheet'?format.width*format.height/1000000:1);
      }
      note=`${partCount(selectedParts)} elem. • powierzchnia ${round(area,3)} m² • do wyceny ${round(billedAreaM2,3)} m²`;
    }else if(priceUnit==='piece'){
      qty=partCount(selectedParts)>0?1:0;
      note='Zakup całej sztuki według cennika.';
    }else qty=partCount(selectedParts);
    const area=Number(priceItem?.sheetWidthMm)*Number(priceItem?.sheetHeightMm)/1e6;
    let purchaseQty=originalUnit===priceUnit?qty:null;
    if(originalUnit==='m2'&&billedAreaM2>0)purchaseQty=billedAreaM2;
    if(originalUnit==='sheet'&&priceUnit!=='sheet'&&billedAreaM2>0&&area>0)purchaseQty=billedAreaM2/area;
    if(whole&&originalUnit==='sheet')purchaseQty=sheetCount;
    if(whole&&originalUnit==='mb')purchaseQty=sheetCount*Math.max(priceItem.sheetWidthMm,priceItem.sheetHeightMm)/1000;
    const purchase=priceItem?.purchasePrice;
    const stockProposal=(planInfo?.plan?.sheets||[]).filter(sheet=>sheet.stockId&&sheet.placements?.length);
    if(stockProposal.length)note+=' · rozkrój proponuje z magazynu '+stockProposal.length+' szt.';
    return {
      key:utils.slug(material),
      type:'material',
      name:drawn?FC.drawingMaterials.label(priceItem):material,
      qty,
      unit:unitLabel(priceUnit),
      unitPrice,
      total:round(qty * unitPrice, 2),
      sku:String(priceItem?.symbol||''),
      ...(stockProposal.length?{stockIds:stockProposal.map(sheet=>sheet.stockId)}:{}),
      ...(purchaseQty>0?{purchaseQuantity:purchaseQty,purchaseUnit:unitLabel(originalUnit)}:{}),
      ...(purchaseQty!==null && purchase!=null && purchase!=='' && Number.isFinite(Number(purchase)) ? {purchaseGrossTotal:round(purchaseQty*Number(purchase),2)} : {}),
      ...(Number.isFinite(priceItem?.purchaseVat)?{purchaseVat:priceItem.purchaseVat}:{}),
      ...(priceItem?.purchaseEstimated===true?{purchaseEstimated:true}:{}),
      priceUnit,billingIncrement,materialId:String(priceItem?.id||''),billedAreaM2,equivalentSheets,
      priceUpdatedAt:FC.priceReview?.priceDate(priceItem,'material')||'',
      stockOnly:!!(planInfo?.plan?.sheets?.length&&planInfo.plan.sheets.every(sheet=>sheet.supplySource==='stock')),
      ...(sheetMaterial && mode ? {realization:{mode,parts,sheets:sheetCount,hdf:priceItem.materialType==='hdf',thickness:Number(priceItem.thicknessMm)||0,
        productionAreaM2:productionArea(material,planInfo?.plan,parts)}} : {}),
      pricingMode:priceUnit,
      starterPrice:!!(priceItem && priceItem.starterPrice === true && !String(priceItem.priceUserEditedAt || '').trim()),
      priceUserEditedAt:String(priceItem && priceItem.priceUserEditedAt || ''),
      subsection:priceUnit === 'sheet' ? 'Arkusze / rozkrój' : (priceUnit === 'm2' ? (String(material).toLowerCase().includes('hdf') ? 'Plecy / HDF' : 'm² / gotowe fronty') : 'Sztuki / blaty'),
      rooms:'',
      source:planInfo && planInfo.source,
      note:note+' • '+(mode==='own'?'Tniemy u nas • cena zakupu + '+(priceItem.ownCutMarkupPercent??100)+'%':('cena klienta z cennika: '+(priceItem?.pricingMode==='markup'?'zakup + narzut '+(Number(priceItem.markupPercent)||0)+'%':'ręczna'))),
      calculation:whole?note+' • ilość przeliczona na '+unitLabel(priceUnit)+' × cena z cennika.':(sheetMaterial?('Ilość po zaokrągleniu '+({sheet:'do pełnego arkusza','half-sheet':'do pół arkusza według rzeczywistego rozkroju',m2:'do pełnych m² w górę'}[billingIncrement])+': '+qty+' '+unitLabel(priceUnit)+'. Cena klienta z cennika ('+(priceItem.pricingMode==='markup'?'zakup + narzut':'ręczna')+'). Cena = ilość po przeliczeniu jednostki × cena klienta.'):materialCalculationText(priceUnit, planInfo && planInfo.source)),
      warnings:priceItem?.purchaseEstimated===true?['Cena zakupu jest szacunkiem referencyjnym.']:priceItem?[]:['Brak pozycji materiału w cenniku.'],
    };
  }

  async function collectMaterialLines(aggregate, selectionOverride, options){
    const opts=options||{},assertCurrent=opts.assertCurrent || (()=>{});
    assertCurrent();
    if((aggregate && aggregate.pcvMode === 'project') !== (opts.pcvMode === 'project'))throw FC.projectPcvResolver.error('CALCULATION_MODE_MISMATCH');
    const scope = selectionApi.decodeMaterialScope(selectionOverride);
    const materialsOrdered = source.getScopedMaterials(aggregate, selectionOverride);
    const roomsText = (aggregate && Array.isArray(aggregate.selectedRooms) ? aggregate.selectedRooms : []).map(source.roomLabel).join(', ');
    const verifyAggregate=()=>{
      const check=()=>FC.projectPcvResolver.validateAggregate(aggregate,Object.assign({},opts,{materialScope:scope}));
      return FC.roomQuoteSources?.enabled()&&FC.workQuantityPrepared?.withCalculationRead?FC.workQuantityPrepared.withCalculationRead(check):check();
    };
    const edgeBasis = opts.studioEdgeBasis || (opts.pcvMode === 'project' ? verifyAggregate() : collectEdgeMetersFromMaterialSource(aggregate && aggregate.selectedRooms, scope));
    const lines = [];
    const services=FC.wycenaFrontServices?.plan(edgeBasis?.details,edgeBasis?.project);
    let drawingEdgeMeters=0;
    let materialIndex=0;
    for(const material of materialsOrdered){
      opts.reportProgress?.('Rozkrój '+(++materialIndex)+'/'+materialsOrdered.length);
      if(opts.yieldUI)await opts.yieldUI();
      assertCurrent();
      const group = aggregate && aggregate.groups ? aggregate.groups[material] : null;
      const scoped = FC.rozrysScope && typeof FC.rozrysScope.getGroupPartsForScope === 'function'
        ? FC.rozrysScope.getGroupPartsForScope(group, scope)
        : ((group && group.parts) || group && group.allParts || []);
      const selectedParts=services?services.ordinary(scoped||[]):scoped;
      if(!selectedParts || !selectedParts.length) continue;
      drawingEdgeMeters+=FC.drawingCutParts?.edgeMeters(selectedParts)||0;
      const priceItem = catalog.materialPriceLookup(material);
      if(!priceItem)throw selectionApi.createQuoteValidationError('material_catalog_unresolved','Sprawdź cennik materiałów','Brak jednoznacznej pozycji materiału w cenniku: '+material);
      const priceUnit = normalizeUnit(priceItem && priceItem.priceUnit, material);
      let planInfo = { plan:null, source:'missing' };
      const sheet=['laminat','hdf'].includes(String(priceItem.materialType).toLowerCase());
      const mode=sheet && opts.realization ? opts.realization.cutting[priceItem.id]||'supplier' : '';
      const fullProduct=FC.drawingCutParts?.isFullProduct(priceItem);
      if(opts.onStudioPlan||fullProduct||(sheet ? mode==='supplier'||mode==='own'&&priceItem.materialType==='laminat'||(!mode&&(priceItem.billingIncrement||(priceItem.materialType==='hdf'?'m2':'sheet'))!=='m2') : priceUnit==='sheet')){
        try{ planInfo = await computePlanForMaterial(material, selectedParts,opts); }catch(error){ if(opts.pcvMode === 'project'||opts.onStudioPlan)throw error; }
      }
      if(opts.onStudioPlan){
        const plan=planInfo.plan,sheets=plan?.sheets||[],placed=sheets.flatMap(sheet=>sheet.placements||[]);
        if(!plan||plan.workerFailed||plan.unsorted?.length||plan.unplaced?.length||placed.some(row=>row.unplaced)||placed.length!==partCount(selectedParts)){
          throw selectionApi.createQuoteValidationError('material_layout_incomplete','Niekompletny rozkrój','Nie udało się rozłożyć wszystkich formatek materiału: '+material);
        }
        opts.onStudioPlan(material,plan);
      }
      assertCurrent();
      const line = buildMaterialLine(material, selectedParts, priceItem, planInfo, mode);
      if(mode==='own')line.calculation='Powierzchnia formatek w górę do 0,1 m² × cena zakupu za m² z narzutem '+(priceItem.ownCutMarkupPercent??100)+'%.';
      line.rooms = roomsText;
      lines.push(line);
    }

    if(services)lines.push(...services.finish());
    const edgeSplit = edgeBasis && edgeBasis.edgeMetersByMode ? edgeBasis.edgeMetersByMode : { body:Number(edgeBasis && edgeBasis.edgeMeters) || 0, front:0 };
    const rawBodyEdgeMeters = round((Number(edgeSplit.body)||0)+drawingEdgeMeters,3);
    const rawFrontEdgeMeters = round(Number(edgeSplit.front) || 0, 3);
    if(rawBodyEdgeMeters > 0){
      const priceItem=findEdgePriceItem('body');
      if(opts.studioEdgeBasis&&!priceItem)throw Error('Brak ceny PCV standard w cenniku materiałów.');
      lines.push(buildEdgeLine({ mode:'body', rawMeters:rawBodyEdgeMeters, priceItem, roomsText }));
    }
    if(rawFrontEdgeMeters > 0){
      lines.push(buildEdgeLine({ mode:'front', rawMeters:rawFrontEdgeMeters, priceItem:findEdgePriceItem('front'), roomsText }));
    }
    if(opts.reportProgress){
      opts.reportProgress('Okucia i robocizna');
      if(opts.yieldUI)await opts.yieldUI();
    }
    assertCurrent();
    if(opts.pcvMode === 'project'){
      const after=verifyAggregate();
      if(after.revision!==edgeBasis.revision)throw FC.projectPcvResolver.error('READ_CONFLICT');
    }
    return lines;
  }

  FC.wycenaCoreMaterialPlan = {
    buildMaterialLine,partAreaM2,
    isPartRotationAllowed,
    computePlanForMaterial,
    collectMaterialLines,
    collectEdgeMetersFromMaterialSource,
  };
})();
