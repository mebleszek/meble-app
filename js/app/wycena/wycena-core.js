(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  function getDeps(){
    return {
      selectionApi: FC.wycenaCoreSelection,
      catalog: FC.wycenaCoreCatalog,
      source: FC.wycenaCoreSource,
      materialPlan: FC.wycenaCoreMaterialPlan,
      offer: FC.wycenaCoreOffer,
      lines: FC.wycenaCoreLines,
      labor: FC.wycenaCoreLabor,
      workPlan: FC.laborWorkPlan,
    };
  }

  function listMissing(deps){
    const out = [];
    if(!deps.selectionApi) out.push('FC.wycenaCoreSelection');
    if(!deps.catalog) out.push('FC.wycenaCoreCatalog');
    if(!deps.source) out.push('FC.wycenaCoreSource');
    if(!deps.materialPlan) out.push('FC.wycenaCoreMaterialPlan');
    if(!deps.offer) out.push('FC.wycenaCoreOffer');
    if(!deps.lines) out.push('FC.wycenaCoreLines');
    if(!deps.labor) out.push('FC.wycenaCoreLabor');
    if(!deps.workPlan) out.push('FC.laborWorkPlan');
    return out;
  }

  function requireDeps(){
    const deps = getDeps();
    const missing = listMissing(deps);
    if(missing.length){
      throw new Error('Brak modułów FC.wycenaCore*: ' + missing.join(', ') + ' — odśwież stronę albo sprawdź kolejność ładowania Wyceny.');
    }
    return deps;
  }

  function normalizeQuoteSelection(selection){
    return requireDeps().selectionApi.normalizeQuoteSelection(selection);
  }

  function decodeSelectedRooms(selection){
    return requireDeps().selectionApi.decodeSelectedRooms(selection);
  }

  function createQuoteValidationError(...args){
    return requireDeps().selectionApi.createQuoteValidationError(...args);
  }

  function validateQuoteSelection(selection){
    return requireDeps().selectionApi.validateQuoteSelection(selection);
  }

  function validateQuoteContent(data){
    return requireDeps().selectionApi.validateQuoteContent(data);
  }

  function perfNow(){
    try{ return performance && typeof performance.now === 'function' ? performance.now() : Date.now(); }
    catch(_){ return Date.now(); }
  }
  function roundMs(value){ return Math.round((Number(value) || 0) * 1000) / 1000; }
  function jsonBytes(value){ try{ return JSON.stringify(value == null ? null : value).length; }catch(_){ return 0; } }
  function cabinetCountForRooms(selectedRooms){
    try{
      const project = FC.wycenaCoreSource && typeof FC.wycenaCoreSource.project === 'function' ? FC.wycenaCoreSource.project() : (window.projectData || {});
      return (Array.isArray(selectedRooms) ? selectedRooms : []).reduce((sum, roomId)=> {
        const list = project && project[roomId] && Array.isArray(project[roomId].cabinets) ? project[roomId].cabinets : [];
        return sum + list.length;
      }, 0);
    }catch(_){ return 0; }
  }
  function recordQuotePerformance(performance){
    try{ if(FC.wycenaDiagnostics && typeof FC.wycenaDiagnostics.recordQuotePerformance === 'function') FC.wycenaDiagnostics.recordQuotePerformance(performance); }catch(_){ }
  }

  async function collectQuoteData(options){
    return calculate(options,null);
  }

  async function estimateLayout(roomId,room,assertCurrent){
    if(!FC.roomQuoteSources||!window.projectData?.[roomId]||roomId!==window.uiState.roomType)throw Error('Otwórz projekt pomieszczenia.');
    const selection={selectedRooms:[roomId],materialScope:{kind:'all',includeCorpus:true,includeFronts:true}};
    return calculate({selection,layoutRoomId:roomId,projectId:FC.projectStore.getCurrentProjectId(),pcvMode:'project',assertCurrent},structuredClone(room));
  }

  async function calculate(options,layoutRoom){
    const nav = layoutRoom?null:FC.sessionNavigation;
    const context = nav && nav.calculationContext ? nav.calculationContext() : null;
    if(!layoutRoom&&((nav && !context) || (FC.session && FC.session.active))){
      throw createQuoteValidationError('active_edit', 'Najpierw zakończ edycję', 'Zapisz lub anuluj edycję przed obliczeniem nowej wyceny.');
    }
    options=FC.projectPcvGuard.calculationOptions(options);
    const facts=layoutRoom?new Map():null;
    const read=fn=>layoutRoom?FC.roomQuoteSources.withLayout(options.layoutRoomId,layoutRoom,fn,facts):fn();
    const totalStart = perfNow();
    const deps = requireDeps();
    const perf = {
      build:'20260618_wycena_boot_dependency_retry_v1',
      generatedAt:new Date().toISOString(),
      timingsMs:{ cabinetFacts:0, materials:0, accessories:0, project:0, labor:0, logisticsCarrying:0, snapshot:0, total:0 },
      counts:{ cabinetCount:0, factCacheReads:0, factCacheHits:0, factRecalculations:0, factMissing:0, factStale:0, factVersion:0, factErrors:0 },
      sizes:{ snapshot:0, calculationRegister:0, labor:0 }
    };
    const calculationOptions=options && options.pcvMode==='project' ? {pcvMode:'project',projectId:options.projectId} : {};
    if(layoutRoom)Object.assign(calculationOptions,{layoutRoom,layoutRoomId:options.layoutRoomId});
    if(options?.engineMode==='sync')calculationOptions.engineMode='sync';
    let roomRevision=null,roomSelection=null;
    const initialDraft=calculationOptions.pcvMode==='project' ? FC.projectPcvResolver.draftSelection() : null;
    const realization=FC.realizationSettings?.capture();
    if(realization)calculationOptions.realization=realization.initial;
    const assertCurrent=()=>{
      if(nav && context)nav.assertCalculationCurrent(context);
      if(roomRevision!==null)FC.roomQuoteSources.assertRevision(roomSelection,roomRevision);
      if(options && options.assertCurrent)options.assertCurrent();
      if(realization && JSON.stringify(FC.realizationSettings.capture())!==JSON.stringify(realization))
        throw createQuoteValidationError('realization_changed','Dane realizacji zmieniły się','Ponów obliczenie na aktualnych danych.');
      if(calculationOptions.pcvMode==='project' && FC.projectPcvResolver.draftSelection()!==initialDraft){
        throw createQuoteValidationError('calculation_scope_changed','Zakres wyceny zmienił się','Ponów obliczenie dla aktualnego zakresu.');
      }
    };
    calculationOptions.assertCurrent=assertCurrent;
    assertCurrent();
    const draft = deps.offer.getOfferDraft();
    const normalizedSelection = deps.selectionApi.validateQuoteSelection(deps.selectionApi.normalizeQuoteSelection((options && options.selection) || (draft && draft.selection)));
    const selectedRooms = deps.selectionApi.decodeSelectedRooms(normalizedSelection);
    if(FC.roomQuoteSources?.enabled()){roomSelection=selectedRooms;roomRevision=FC.roomQuoteSources.revision(selectedRooms);}
    perf.counts.cabinetCount = cabinetCountForRooms(selectedRooms);

    // Each verification gets a fresh synchronous scope. Source proofs and
    // prepared quantities must never be retained across an await.
    const prepared=fn=>FC.roomQuoteSources?.enabled()&&FC.workQuantityPrepared?.withCalculationRead
      ? FC.workQuantityPrepared.withCalculationRead(fn) : fn();
    const readVerified=fn=>read(()=>prepared(()=>FC.roomQuoteSources?.enabled()
      ? FC.projectPcvOverrides.withCalculationRead(fn) : fn()));
    const progress=typeof options?.reportProgress==='function'?options.reportProgress:null;
    const yieldBrowser=async()=>{
      if(window.scheduler?.yield)await window.scheduler.yield();
      else await new Promise(resolve=>window.setTimeout(resolve,0));
    };
    const yieldUI=async()=>{await yieldBrowser();assertCurrent();};
    if(progress){
      calculationOptions.reportProgress=progress;
      progress('Sprawdzam uchwyty');
      await yieldUI();
    }
    readVerified(()=>deps.lines.validateHandles?.(selectedRooms));

    let cabinetFactsSummary = null;
    let sectionStart = perfNow();
    try{
      const factsApi = FC.cabinetDerivedFacts || null;
      if(!layoutRoom&&!FC.roomQuoteSources?.enabled() && factsApi && typeof factsApi.ensureForRooms === 'function') cabinetFactsSummary = factsApi.ensureForRooms(selectedRooms, { persist:false, recalculate:true });
    }catch(_){ }
    perf.timingsMs.cabinetFacts = roundMs(perfNow() - sectionStart);
    if(cabinetFactsSummary){
      perf.counts.factCacheReads = Number(cabinetFactsSummary.cabinetCount) || 0;
      perf.counts.factCacheHits = Number(cabinetFactsSummary.cacheHits) || 0;
      perf.counts.factRecalculations = Number(cabinetFactsSummary.recalculations) || 0;
      perf.counts.factMissing = Number(cabinetFactsSummary.missing) || 0;
      perf.counts.factStale = Number(cabinetFactsSummary.stale) || 0;
      perf.counts.factVersion = Number(cabinetFactsSummary.version) || 0;
      perf.counts.factErrors = Number(cabinetFactsSummary.errors) || 0;
      perf.timingsMs.logisticsCarrying = roundMs(cabinetFactsSummary.timingsMs && cabinetFactsSummary.timingsMs.logistics || 0);
    }

    sectionStart = perfNow();
    // collectMaterialLines verifies the owner immediately after each yield.
    if(layoutRoom||progress)calculationOptions.yieldUI=yieldBrowser;
    if(progress){progress('Materiały');await yieldUI();}
    const aggregate=read(()=>prepared(()=>deps.source.getSelectedAggregate(normalizedSelection,calculationOptions)));
    if(layoutRoom)await yieldUI();
    const materialLines = await deps.materialPlan.collectMaterialLines(aggregate, normalizedSelection,calculationOptions);
    assertCurrent();
    perf.timingsMs.materials = roundMs(perfNow() - sectionStart);

    function* collectRemaining(){
      sectionStart = perfNow();
      // collectMaterialLines has just revalidated the complete project aggregate.
      const elementLines = deps.lines.collectElementLines(normalizedSelection,calculationOptions.pcvMode==='project'?aggregate:null);
      if(layoutRoom)yield;
      let accessoryCatalog;
      const catalogRead=rows=>{accessoryCatalog=rows;};
      const accessoryLines=layoutRoom ? yield* deps.lines.accessorySteps(selectedRooms,catalogRead,null,true)
        : deps.lines.collectAccessories(selectedRooms,catalogRead);
      const agdLines = deps.lines.collectBuiltInAppliances(selectedRooms);
      const deliveryVehicle=FC.quoteOfferStore?.deliveryVehicle?.(draft,normalizedSelection);
      const transport=FC.investorTransport?.getCurrentTransportContext?.(deliveryVehicle);
      const quoteRateLines = deps.offer.collectQuoteRateLines(transport);
      perf.timingsMs.accessories = roundMs(perfNow() - sectionStart);

      sectionStart = perfNow();
      let projectLines,laborLines,carryingLines;
      if(layoutRoom){
        yield;
        ({projectLines,laborLines,carryingLines}=yield* deps.labor.layoutLabor(selectedRooms));
      }else{
        projectLines = deps.labor && typeof deps.labor.collectProjectPreparationLines === 'function' ? deps.labor.collectProjectPreparationLines(selectedRooms) : [];
        perf.timingsMs.project = roundMs(perfNow() - sectionStart);

        sectionStart = perfNow();
        laborLines = deps.labor.collectCabinetLabor(selectedRooms);
        carryingLines = deps.labor && typeof deps.labor.collectCarryingLines === 'function' ? deps.labor.collectCarryingLines(selectedRooms) : [];
      }
      perf.timingsMs.labor = roundMs(perfNow() - sectionStart);

      const catalog=FC.catalogSelectors?.getQuoteRates?.()||[];
      const extra=FC.realizationQuote?.collect({selectedRooms,project:deps.source.project?.(),materialScope:normalizedSelection.materialScope,
        materialLines,accessoryLines,accessoryCatalog,settings:realization?.initial,services:draft.services,transport,stock:catalog,toolsDaily:draft.commercial?.toolsDaily===true,
        packaging:FC.quoteOfferStore?.deliveryPackages?.(draft,normalizedSelection)});
      if(extra){quoteRateLines.push(...extra.work);accessoryLines.push(...extra.bought);}
      const procurement=FC.realizationQuote?.procurementLines?.({materialLines,accessoryLines,accessoryCatalog,settings:realization?.initial});
      if(procurement)quoteRateLines.push(...procurement);
      const workPlan = deps.workPlan.build({selectedRooms,
        collections:{labor:laborLines,project:projectLines,carrying:carryingLines,agdServices:agdLines,quoteRates:quoteRateLines},
        catalog,transport,between:extra?.between,carryDaily:extra?.carryDaily,helperHours:draft.helperHours,
        deliveryTrips:FC.quoteOfferStore?.deliveryTrips?.(draft,normalizedSelection),services:draft.services,
        billBreaks:draft.commercial?.billBreaks!==false,materialScope:normalizedSelection.materialScope});
      return {elementLines,accessoryLines,agdLines,quoteRateLines,projectLines,laborLines,carryingLines,workPlan};
    }
    const steps=collectRemaining();
    const advance=()=>{
      const start=perfNow();
      let result;
      do{result=steps.next();}while(!result.done&&perfNow()-start<20);
      return result;
    };
    const collectCatalogRemaining = ()=> FC.catalogSelectors?.withReadSnapshot
      ? FC.catalogSelectors.withReadSnapshot(advance) : advance();
    const nextChunk=()=>readVerified(collectCatalogRemaining);
    let chunk=nextChunk();
    while(!chunk.done){await yieldUI();chunk=nextChunk();}
    const {elementLines,accessoryLines,agdLines,quoteRateLines,projectLines,laborLines,carryingLines,workPlan}=chunk.value;
    if(progress){progress('Podsumowanie');await yieldUI();}
    const incomplete=[laborLines,projectLines,carryingLines,agdLines,quoteRateLines].flat().flatMap(row=>Array.isArray(row.details)?row.details:[row]).filter(row=>row.sourceKind==='automatic-blocked');
    if(incomplete.length)throw createQuoteValidationError('labor_automation_incomplete','Niekompletna automatyka','Nie zapisano nowej wyceny. Uzupełnij dane lub rozstrzygnij konflikt: '+incomplete.map(row=>row.name).join(', '));
    const commercial = deps.offer.collectCommercialDraft(draft);
    const paid=realization && FC.realizationSettings.paid(realization.initial);
    if(paid>0)commercial.paidMeasurement=paid;
    const calculationRegister = FC.quoteCalculationRegister && typeof FC.quoteCalculationRegister.buildRegister === 'function'
      ? FC.quoteCalculationRegister.buildRegister({
          materials: materialLines,
          accessories: accessoryLines,
          agdServices: agdLines,
          quoteRates: quoteRateLines,
          project: projectLines,
          labor: laborLines,
          carrying: carryingLines,
        }, commercial)
      : null;
    const totals = FC.quoteSnapshot && typeof FC.quoteSnapshot.computeTotals === 'function'
      ? FC.quoteSnapshot.computeTotals((calculationRegister && calculationRegister.totals) || {}, {
          materials: materialLines,
          accessories: accessoryLines,
          agdServices: agdLines,
          quoteRates: quoteRateLines,
          project: projectLines,
          labor: laborLines,
          carrying: carryingLines,
        }, commercial)
      : {
          materials: materialLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          accessories: accessoryLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          services: agdLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          transport: quoteRateLines.filter((row)=> String(row && row.sourceRole || '') === 'transport-distance' || String(row && row.sourceType || '') === 'transport' || String(row && row.quantitySource || '') === 'transport.distance_km' || String(row && row.sourceId || '') === 'transport_distance_km').reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          quoteRates: quoteRateLines.filter((row)=> !(String(row && row.sourceRole || '') === 'transport-distance' || String(row && row.sourceType || '') === 'transport' || String(row && row.quantitySource || '') === 'transport.distance_km' || String(row && row.sourceId || '') === 'transport_distance_km')).reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          project: projectLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          labor: laborLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          carrying: carryingLines.reduce((sum, row)=> sum + (Number(row.total) || 0), 0),
          subtotal: 0,
          discount: 0,
          grand: 0,
        };
    if(!(totals.subtotal > 0)) totals.subtotal = totals.materials + totals.accessories + (totals.project || 0) + totals.services + totals.quoteRates + (totals.transport || 0) + (totals.labor || 0) + (totals.carrying || 0);
    if(!(totals.grand >= 0)) totals.grand = Math.max(0, totals.subtotal - (totals.discount || 0));
    perf.sizes.calculationRegister = jsonBytes(calculationRegister);
    perf.sizes.project = jsonBytes(projectLines);
    perf.sizes.labor = jsonBytes(laborLines);
    perf.sizes.carrying = jsonBytes(carryingLines);
    perf.timingsMs.total = roundMs(perfNow() - totalStart);
    const result = {
      selectedRooms,
      roomLabels: selectedRooms.map(deps.source.roomLabel),
      materialScope: normalizedSelection.materialScope,
      selection: normalizedSelection,
      materialLines,
      elementLines,
      accessoryLines,
      agdLines,
      quoteRateLines,
      projectLines,
      laborLines,
      carryingLines,
      commercial,
      calculationRegister,
      totals,
      diagnostics:{ performance:perf, cabinetFacts:cabinetFactsSummary },
      schedule:workPlan.schedule,
      generatedAt: Date.now(),
    };
    deps.selectionApi.validateQuoteContent(result);
    if(nav && !nav.calculationUnchanged(context)){
      throw createQuoteValidationError('calculation_context_changed', 'Dane projektu zmieniły się', 'Nie zapisano wyceny. Ponów kalkulację na aktualnych danych.');
    }
    assertCurrent();
    if(layoutRoom){
      if(selectedRooms.length!==1||selectedRooms[0]!==options.layoutRoomId)throw Error('Niezgodny zakres pomieszczenia.');
      const missing=[...accessoryLines,...materialLines].filter(line=>line.qty>0&&!(line.unitPrice>0)&&!(line.total>0));
      return {total:totals.grand,missing:missing.map(line=>line.name||line.material)};
    }
    if(FC.roomQuoteSources?.enabled())result.sourceProjects=await FC.roomQuoteSources.references(selectedRooms,options.offlineQuote);
    assertCurrent();
    if(calculationOptions.pcvMode==='project')prepared(()=>FC.projectPcvResolver.registerQuoteCalculation(result,aggregate,
      Object.assign({},calculationOptions,{materialScope:normalizedSelection.materialScope}),initialDraft));
    recordQuotePerformance(perf);
    return result;
  }

  async function buildQuoteSnapshot(options){
    const data = await collectQuoteData(options);
    if(FC.quoteSnapshot && typeof FC.quoteSnapshot.saveSnapshot === 'function') return FC.quoteSnapshot.saveSnapshot(data);
    if(FC.quoteSnapshot && typeof FC.quoteSnapshot.buildSnapshot === 'function') return FC.quoteSnapshot.buildSnapshot(data);
    return data;
  }

  function ensureServiceCatalog(){
    return requireDeps().catalog.ensureServiceCatalog();
  }

  function ensureServiceCatalogInRuntime(){
    return requireDeps().catalog.ensureServiceCatalogInRuntime();
  }

  function collectQuoteRateLines(){
    return requireDeps().offer.collectQuoteRateLines();
  }

  function collectCabinetLabor(selectedRooms){
    return requireDeps().labor.collectCabinetLabor(selectedRooms);
  }

  function collectProjectPreparationLines(selectedRooms){
    const labor = requireDeps().labor;
    return labor && typeof labor.collectProjectPreparationLines === 'function' ? labor.collectProjectPreparationLines(selectedRooms) : [];
  }

  function collectCarryingLines(selectedRooms){
    const labor = requireDeps().labor;
    return labor && typeof labor.collectCarryingLines === 'function' ? labor.collectCarryingLines(selectedRooms) : [];
  }

  function collectCommercialDraft(draft){
    return requireDeps().offer.collectCommercialDraft(draft);
  }

  function collectElementLines(selection){
    return requireDeps().lines.collectElementLines(selection);
  }

  function collectClientPdfDetails(selection){
    return requireDeps().lines.collectClientPdfDetails(selection);
  }

  const api = {
    ensureServiceCatalog,
    ensureServiceCatalogInRuntime,
    normalizeQuoteSelection,
    collectQuoteData,estimateLayout,
    buildQuoteSnapshot,
    collectQuoteRateLines,
    collectCabinetLabor,
    collectProjectPreparationLines,
    collectCarryingLines,
    collectCommercialDraft,
    collectElementLines,
    collectClientPdfDetails,
    validateQuoteSelection,
    validateQuoteContent,
    createQuoteValidationError,
    _debugMissingDeps:function(){ return listMissing(getDeps()); },
  };

  Object.defineProperty(api, 'AGD_SERVICE_DEFAULTS', {
    enumerable: true,
    get:function(){
      const catalog = FC.wycenaCoreCatalog;
      return catalog && catalog.AGD_SERVICE_DEFAULTS ? catalog.AGD_SERVICE_DEFAULTS : [];
    },
  });

  FC.wycenaCore = api;

  try{
    if(FC.wycenaCoreCatalog && typeof FC.wycenaCoreCatalog.ensureServiceCatalogInRuntime === 'function'){
      FC.wycenaCoreCatalog.ensureServiceCatalogInRuntime();
    }
  }catch(_){ }
})();
