(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const SNAPSHOT_STORAGE_VERSION = 7;
  const SNAPSHOT_STORAGE_SCHEMA = 'quote-snapshot-slim-v1';

  function clone(value){
    try{ return FC.utils && typeof FC.utils.clone === 'function' ? FC.utils.clone(value) : JSON.parse(JSON.stringify(value)); }
    catch(_){ return JSON.parse(JSON.stringify(value || null)); }
  }

  function num(value, fallback){
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function perfNow(){
    try{ return performance && typeof performance.now === 'function' ? performance.now() : Date.now(); }
    catch(_){ return Date.now(); }
  }
  function roundMs(value){ return Math.round((Number(value) || 0) * 1000) / 1000; }
  function jsonBytes(value){ try{ return JSON.stringify(value == null ? null : value).length; }catch(_){ return 0; } }

  function currentInvestor(){
    try{ return FC.investors && typeof FC.investors.getById === 'function' && typeof FC.investors.getCurrentId === 'function' ? FC.investors.getById(FC.investors.getCurrentId()) : null; }
    catch(_){ return null; }
  }

  function currentProjectRecord(){
    try{
      if(FC.projectStore && typeof FC.projectStore.getCurrentRecord === 'function'){
        const current = FC.projectStore.getCurrentRecord();
        if(current) return current;
      }
      const inv = currentInvestor();
      return inv && FC.projectStore && typeof FC.projectStore.getByInvestorId === 'function' ? FC.projectStore.getByInvestorId(inv.id) : null;
    }catch(_){ return null; }
  }

  function normalizeWarnings(rows){
    return Array.isArray(rows) ? rows.map((row)=> String(row && row.message || row || '').trim()).filter(Boolean).slice(0, 12) : [];
  }

  function normalizeLine(line){
    const row = line && typeof line === 'object' ? line : {};
    const editedAt = String(row.priceUserEditedAt || row.userEditedAt || '').trim();
    return {
      key: String(row.key || row.id || ''),
      type: String(row.type || ''),
      category: String(row.category || ''),
      subsection: String(row.subsection || '').trim(),
      name: String(row.name || ''),
      qty: Math.max(0, num(row.qty, 0)),
      unit: String(row.unit || ''),
      ...(row.sku?{sku:String(row.sku)}:{}),
      ...(row.catalogId||row.materialId||row.resolvedHardwareItemId?{catalogId:String(row.catalogId||row.materialId||row.resolvedHardwareItemId)}:{}),
      ...(row.priceUpdatedAt?{priceUpdatedAt:String(row.priceUpdatedAt)}:{}),
      ...(row.stockIds?.length?{stockIds:row.stockIds.map(String)}:{}),
      ...(row.stockSuggestion?{stockSuggestion:clone(row.stockSuggestion)}:{}),
      ...(Number.isFinite(row.purchaseQuantity)&&row.purchaseUnit?{purchaseQuantity:row.purchaseQuantity,purchaseUnit:String(row.purchaseUnit)}:{}),
      unitPrice: Math.max(0, num(row.unitPrice, 0)),
      total: Math.max(0, num(row.total, 0)),
      ...(Number.isFinite(row.purchaseGrossTotal)?{purchaseGrossTotal:row.purchaseGrossTotal}:{}),
      ...(Number.isFinite(row.purchaseEconomicTotal)?{purchaseEconomicTotal:row.purchaseEconomicTotal}:{}),
      ...(Number.isFinite(row.purchaseVat)?{purchaseVat:row.purchaseVat}:{}),
      ...(row.purchaseEstimated===true?{purchaseEstimated:true}:{}),
      priceUnit: String(row.priceUnit || '').trim(),
      pricingMode: String(row.pricingMode || '').trim(),
      starterPrice: row.starterPrice === true && !editedAt,
      priceUserEditedAt: editedAt,
      rooms: String(row.rooms || '').trim(),
      note: String(row.note || '').trim(),
      source: String(row.source || '').trim(),
      sourceType: String(row.sourceType || '').trim(),
      sourceLabel: String(row.sourceLabel || '').trim(),
      sourceId: String(row.sourceId || '').trim(),
      sourceRole: String(row.sourceRole || '').trim(),
      sourceKind: String(row.sourceKind || '').trim(),
      billingScope:String(row.billingScope || 'standard'), dailyStages:String(row.dailyStages || 'both'),
      laborDefinitionId:String(row.laborDefinitionId || ''), occurrences:num(row.occurrences,1),workStage:String(row.workStage || ''),
      contributingRooms:Array.isArray(row.contributingRooms)?row.contributingRooms.map(String):[],
      trips:num(row.trips,0),helperHours:num(row.helperHours,0),
      quantitySource: String(row.quantitySource || '').trim(),
      quantitySourceValue: Math.max(0, num(row.quantitySourceValue, 0)),
      quantitySourceDisplay: String(row.quantitySourceDisplay || '').trim(),
      calculation: String(row.calculation || row.calculationNote || '').trim(),
      warnings: normalizeWarnings(row.warnings),
      width: Math.max(0, num(row.width, 0)),
      height: Math.max(0, num(row.height, 0)),
      materialLabel: String(row.materialLabel || '').trim(),
    };
  }


  function normalizeLaborComponent(component){
    const row = component && typeof component === 'object' ? component : {};
    return {
      key:String(row.key || row.id || ''),
      name:String(row.name || ''),
      category:String(row.category || ''),
      quantity:Math.max(0, num(row.quantity, 0)),
      unit:String(row.unit || ''),
      rateType:String(row.rateType || ''),
      ...(row.workStage?{workStage:String(row.workStage)}:{}),
      hourlyRate:Math.max(0, num(row.hourlyRate, 0)),
      hours:Math.max(0, num(row.hours, 0)),
      baseHours:Math.max(0, num(row.baseHours, 0)),
      volumeHours:Math.max(0, num(row.volumeHours, 0)),
      multiplier:Math.max(0, num(row.multiplier, 1)),
      volumeM3:Math.max(0, num(row.volumeM3, 0)),
      volumePrice:Math.max(0, num(row.volumePrice, 0)),
      fixedPrice:Math.max(0, num(row.fixedPrice, 0)),
      unitPrice:Math.max(0, num(row.unitPrice, 0)),
      total:Math.max(0, num(row.total, 0)),
      quantitySource:String(row.quantitySource || '').trim(),
      quantitySourceLabel:String(row.quantitySourceLabel || '').trim(),
      quantitySourceValue:Math.max(0, num(row.quantitySourceValue, 0)),
      quantitySourceDisplay:String(row.quantitySourceDisplay || '').trim(),
      quantitySourceUsed:row.quantitySourceUsed === true,
      quantityMode:String(row.quantityMode || '').trim(),
      timeBlockHours:Math.max(0, num(row.timeBlockHours, 0)),
      startHours:Math.max(0,num(row.startHours,0)),
      startQty:Math.max(0,num(row.startQty,0)),
      stepHours:Math.max(0,num(row.stepHours,0)),
      stepEveryQty:Math.max(0,num(row.stepEveryQty,0)),
      sourceType:String(row.sourceType || '').trim(),
      sourceLabel:String(row.sourceLabel || '').trim(),
      sourceId:String(row.sourceId || '').trim(),
      sourceRole:String(row.sourceRole || '').trim(),
      sourceKind:String(row.sourceKind || '').trim(),
      skippedReason:String(row.skippedReason || '').trim(),
      matchedConditions:Array.isArray(row.matchedConditions) ? row.matchedConditions.map((cond)=> clone(cond)).filter(Boolean) : [],
      note:String(row.note || '').trim(),
      calculation:String(row.calculation || row.calculationNote || '').trim(),
      warnings:normalizeWarnings(row.warnings),
      starterPrice:row.starterPrice === true && !String(row.priceUserEditedAt || row.userEditedAt || '').trim(),
      priceUserEditedAt:String(row.priceUserEditedAt || row.userEditedAt || '').trim(),
    };
  }

  function normalizeLaborLine(line){
    const base = normalizeLine(line);
    const row = line && typeof line === 'object' ? line : {};
    return Object.assign(base, {
      type:String(row.type || base.type || 'labor-cabinet'),
      cabinetNumber:Math.max(0, num(row.cabinetNumber, 0)),
      cabinetId:String(row.cabinetId || '').trim(),
      roomId:String(row.roomId || '').trim(),
      dimensions:String(row.dimensions || '').trim(),
      volumeM3:Math.max(0, num(row.volumeM3, 0)),
      hours:Math.max(0, num(row.hours, 0)),
      details:Array.isArray(row.details) ? row.details.map(normalizeLaborComponent) : [],
    });
  }

  function normalizeLines(rows){
    return Array.isArray(rows) ? rows.map(normalizeLine) : [];
  }
  function normalizeLaborLines(rows){
    return Array.isArray(rows) ? rows.map(normalizeLaborLine) : [];
  }

  function normalizeRoomIds(rows){
    return Array.isArray(rows)
      ? Array.from(new Set(rows.map((item)=> String(item || '').trim()).filter(Boolean)))
      : [];
  }

  function normalizeRoomLabels(rows){
    return Array.isArray(rows)
      ? rows.map((item)=> String(item || '').trim()).filter(Boolean)
      : [];
  }

  function resolveVersionScopeLabels(options){
    const opts = options && typeof options === 'object' ? options : {};
    const roomIds = normalizeRoomIds(opts.roomIds
      || opts.selectedRooms
      || (opts.scope && opts.scope.selectedRooms)
      || (opts.selection && opts.selection.selectedRooms));
    const explicitLabels = normalizeRoomLabels(opts.roomLabels
      || (opts.scope && opts.scope.roomLabels)
      || (opts.selection && opts.selection.roomLabels));
    if(roomIds.length){
      const labels = roomIds.map((roomId, index)=>{
        const explicitLabel = String(explicitLabels[index] || '').trim();
        try{
          if(FC.roomRegistry && typeof FC.roomRegistry.getRoomLabel === 'function'){
            const label = String(FC.roomRegistry.getRoomLabel(roomId) || '').trim();
            if(label && (label !== String(roomId || '').trim() || !explicitLabel)) return label;
          }
        }catch(_){ }
        return explicitLabel || String(roomId || '').trim();
      }).filter(Boolean);
      if(labels.length) return labels;
      return roomIds;
    }
    return explicitLabels;
  }

  function buildVersionScopeSuffix(options){
    const labels = resolveVersionScopeLabels(options);
    return labels.length ? labels.join(' + ') : '';
  }

  function defaultVersionName(preliminary, options){
    const base = preliminary ? 'Wstępna oferta' : 'Oferta';
    const scopeSuffix = buildVersionScopeSuffix(options);
    return scopeSuffix ? `${base} — ${scopeSuffix}` : base;
  }

  function normalizeCommercial(src, options){
    const value = src && typeof src === 'object' ? src : {};
    let discountPercent = Math.max(0, num(value.discountPercent, 0));
    let discountAmount = Math.max(0, num(value.discountAmount, 0));
    if(discountPercent > 0) discountAmount = 0;
    if(discountAmount > 0) discountPercent = 0;
    const preliminary = !!value.preliminary;
    const versionName = String(value.versionName || '').trim() || defaultVersionName(preliminary, options);
    return {
      versionName,
      preliminary,
      discountPercent,
      discountAmount,
      ...(num(value.paidMeasurement,0)>0?{paidMeasurement:num(value.paidMeasurement,0)}:{}),
      offerValidity: String(value.offerValidity || '').trim(),
      leadTime: String(value.leadTime || '').trim(),
      deliveryTerms: String(value.deliveryTerms || '').trim(),
      customerNote: String(value.customerNote || '').trim(),
    };
  }

  function normalizeMaterialScope(value){
    try{
      if(FC.rozrysScope && typeof FC.rozrysScope.encodeMaterialScope === 'function' && typeof FC.rozrysScope.decodeMaterialScope === 'function'){
        return FC.rozrysScope.decodeMaterialScope(FC.rozrysScope.encodeMaterialScope(value || {}));
      }
    }catch(_){ }
    const src = value && typeof value === 'object' ? value : {};
    const includeFronts = src.includeFronts !== false;
    const includeCorpus = src.includeCorpus !== false;
    return {
      kind:(src.kind === 'material' && String(src.material || '').trim()) ? 'material' : 'all',
      material:(src.kind === 'material' && String(src.material || '').trim()) ? String(src.material || '').trim() : '',
      includeFronts: includeFronts || (!includeFronts && !includeCorpus),
      includeCorpus: includeCorpus || (!includeFronts && !includeCorpus),
    };
  }

  function materialScopeMode(scope){
    const src = normalizeMaterialScope(scope);
    if(src.includeFronts && src.includeCorpus) return 'both';
    return src.includeFronts ? 'fronts' : 'corpus';
  }

  function isTransportQuoteLine(row){
    const src = row && typeof row === 'object' ? row : {};
    return String(src.sourceRole || '').trim() === 'transport-distance'
      || String(src.sourceRole || '').trim() === 'transport-travel-time'
      || String(src.sourceType || '').trim() === 'transport'
      || String(src.quantitySource || '').trim() === 'transport.distance_km'
      || String(src.sourceId || '').trim() === 'transport_distance_km';
  }

  function computeTotals(raw, lines, commercial){
    const base = raw && typeof raw === 'object' ? raw : {};
    const quoteLines = Array.isArray(lines.quoteRates) ? lines.quoteRates : [];
    const quoteTransportTotal = quoteLines.filter(isTransportQuoteLine).reduce((sum, row)=> sum + row.total, 0);
    const quoteOtherTotal = quoteLines.filter((row)=> !isTransportQuoteLine(row)).reduce((sum, row)=> sum + row.total, 0);
    const hasBaseTransport = Object.prototype.hasOwnProperty.call(base, 'transport');
    const materials = Math.max(0, num(base.materials, lines.materials.reduce((sum, row)=> sum + row.total, 0)));
    const accessories = Math.max(0, num(base.accessories, lines.accessories.reduce((sum, row)=> sum + row.total, 0)));
    const services = Math.max(0, num(base.services, lines.agdServices.reduce((sum, row)=> sum + row.total, 0)));
    const transport = Math.max(0, hasBaseTransport ? num(base.transport, quoteTransportTotal) : quoteTransportTotal);
    const quoteRates = Math.max(0, hasBaseTransport ? num(base.quoteRates, quoteOtherTotal) : (quoteLines.length ? quoteOtherTotal : num(base.quoteRates, 0)));
    const project = Math.max(0, num(base.project, (Array.isArray(lines.project) ? lines.project : []).reduce((sum, row)=> sum + row.total, 0)));
    const labor = Math.max(0, num(base.labor, (Array.isArray(lines.labor) ? lines.labor : []).reduce((sum, row)=> sum + row.total, 0)));
    const carrying = Math.max(0, num(base.carrying, (Array.isArray(lines.carrying) ? lines.carrying : []).reduce((sum, row)=> sum + row.total, 0)));
    const subtotal = Math.max(0, num(base.subtotal, materials + accessories + project + services + quoteRates + transport + labor + carrying));
    let discount = Math.max(0, num(base.discount, 0));
    if(!(discount > 0)){
      if(commercial.discountPercent > 0) discount = subtotal * (commercial.discountPercent / 100);
      else if(commercial.discountAmount > 0) discount = commercial.discountAmount;
    }
    discount = Math.min(subtotal, Math.max(0, discount));
    const grand = Math.max(0, num(base.grand, subtotal - discount));
    return {
      materials,
      accessories,
      services,
      quoteRates,
      transport,
      project,
      labor,
      carrying,
      subtotal,
      discount,
      grand,
      ...(commercial.paidMeasurement>0?{paidMeasurement:commercial.paidMeasurement,
        amountDue:Math.max(0,Math.round((grand-commercial.paidMeasurement)*100)/100)}:{}),
    };
  }

  function normalizeCalculationRegister(input, lines, commercial){
    try{
      if(FC.quoteCalculationRegister && typeof FC.quoteCalculationRegister.normalizeRegister === 'function' && input && input.lines){
        return FC.quoteCalculationRegister.normalizeRegister(input);
      }
      if(FC.quoteCalculationRegister && typeof FC.quoteCalculationRegister.buildRegister === 'function'){
        return FC.quoteCalculationRegister.buildRegister(lines || {}, commercial || {});
      }
    }catch(_){ }
    return null;
  }

  function buildSnapshot(payload){
    const snapshotStart = perfNow();
    const src = payload && typeof payload === 'object' ? payload : {};
    const investor = src.investor || currentInvestor() || null;
    const projectRecord = src.projectRecord || currentProjectRecord() || null;
    const roomIds = Array.isArray(src.selectedRooms) ? src.selectedRooms.slice() : (src.scope && Array.isArray(src.scope.selectedRooms) ? src.scope.selectedRooms.slice() : []);
    const roomLabels = resolveVersionScopeLabels({ roomIds, roomLabels:Array.isArray(src.roomLabels) ? src.roomLabels.slice() : (src.scope && Array.isArray(src.scope.roomLabels) ? src.scope.roomLabels.slice() : []) });
    const generatedAt = Number(src.generatedAt) > 0 ? Number(src.generatedAt) : Date.now();
    const lines = {
      materials: normalizeLines(src.materialLines || (src.lines && src.lines.materials)),
      elements: normalizeLines(src.elementLines || (src.lines && src.lines.elements)),
      accessories: normalizeLines(src.accessoryLines || (src.lines && src.lines.accessories)),
      agdServices: normalizeLines(src.agdLines || (src.lines && src.lines.agdServices)),
      quoteRates: normalizeLines(src.quoteRateLines || (src.lines && src.lines.quoteRates)),
      project: normalizeLaborLines(src.projectLines || (src.lines && src.lines.project)),
      labor: normalizeLaborLines(src.laborLines || (src.lines && src.lines.labor)),
      carrying: normalizeLaborLines(src.carryingLines || (src.lines && src.lines.carrying)),
    };
    const commercial = normalizeCommercial(src.commercial || {}, { roomIds, roomLabels, scope:{ selectedRooms:roomIds, roomLabels } });
    const calculationRegister = normalizeCalculationRegister(src.calculationRegister || (src.lines && src.lines.calculationRegister), lines, commercial);
    const totals = computeTotals((calculationRegister && calculationRegister.totals) || src.totals || {}, lines, commercial);
    const materialScope = normalizeMaterialScope(src.materialScope || (src.selection && src.selection.materialScope) || (src.scope && src.scope.materialScope));
    const scopeMode = materialScopeMode(materialScope);
    const costs=FC.businessCosts?.read(), finance=FC.companyFinance;
    let financeBasis=src.financeBasis?clone(src.financeBasis):null;
    if(!financeBasis && !src.id && !src.meta?.storageSchema && costs && finance){
      const initial=costs.finance||finance.options(), config=finance.staffForMonth?.(initial)||initial, rates=finance.calculate(costs);
      financeBasis={labor:rates.labor??'',shared:rates.shared??'',crew:config.crew,
        vat:config.vat,buyVat:config.buyVat??'',deduction:config.deduction??'',planning:finance.planningRates(costs)};
    }
    const snapshot = {
      ...(financeBasis?{financeBasis}:{}),
      version: SNAPSHOT_STORAGE_VERSION,
      generatedAt,
      ...(src.schedule ? {schedule:clone(src.schedule)} : {}),
      generatedDate: (()=>{ try{ return new Date(generatedAt).toISOString(); }catch(_){ return ''; } })(),
      investor: investor ? {
        id: String(investor.id || ''),
        kind: String(investor.kind || ''),
        name: String(investor.name || investor.companyName || ''),
        companyName: String(investor.companyName || ''),
        address: String(investor.address || ''),
        city: String(investor.city || ''),
        postalCode: String(investor.postalCode || investor.zip || ''),
        phone: String(investor.phone || ''),
        email: String(investor.email || ''),
      } : null,
      project: projectRecord ? {
        id: String(projectRecord.id || ''),
        investorId: String(projectRecord.investorId || ''),
        title: String(projectRecord.title || ''),
        status: String(projectRecord.status || ''),
      } : null,
      scope: {
        ...(src.sourceProjects?{sourceProjects:clone(src.sourceProjects)}:{}),
        selectedRooms: roomIds,
        roomLabels,
        materialScope: clone(materialScope),
        materialScopeMode: scopeMode,
      },
      lines,
      calculationRegister,
      commercial,
      totals,
      meta: {
        source:'quote-snapshot-slim',
        storageSchema: SNAPSHOT_STORAGE_SCHEMA,
        preliminary: !!commercial.preliminary,
        versionName: commercial.versionName,
        lineCounts: {
          materials: lines.materials.length,
          elements: lines.elements.length,
          accessories: lines.accessories.length,
          agdServices: lines.agdServices.length,
          quoteRates: lines.quoteRates.length,
          project: lines.project.length,
          labor: lines.labor.length,
          calculationRegister: calculationRegister && Array.isArray(calculationRegister.lines) ? calculationRegister.lines.length : 0,
        },
        selectedByClient: !!(src.meta && src.meta.selectedByClient),
        acceptedAt: Number(src.meta && src.meta.acceptedAt) > 0 ? Number(src.meta.acceptedAt) : 0,
        acceptedStage: String(src.meta && src.meta.acceptedStage || ''),
      },
    };
    try{
      if(FC.quoteClientOfferModel && typeof FC.quoteClientOfferModel.buildFromSnapshot === 'function'){
        snapshot.clientOffer = FC.quoteClientOfferModel.buildFromSnapshot(snapshot, { investor, projectRecord });
      }
    }catch(_){ }
    try{
      const elapsed = roundMs(perfNow() - snapshotStart);
      snapshot.meta.performance = Object.assign({}, snapshot.meta.performance || {}, {
        build:'20260618_wycena_boot_dependency_retry_v1',
        snapshotMs:elapsed,
        snapshotSizeBytes:jsonBytes(snapshot),
        calculationRegisterSizeBytes:jsonBytes(calculationRegister),
        laborSizeBytes:jsonBytes(lines.labor),
        quotePerformance:src.diagnostics && src.diagnostics.performance ? clone(src.diagnostics.performance) : null
      });
      if(src.diagnostics && src.diagnostics.performance){
        src.diagnostics.performance.timingsMs.snapshot = elapsed;
        src.diagnostics.performance.sizes.snapshot = snapshot.meta.performance.snapshotSizeBytes;
      }
      if(FC.wycenaDiagnostics && typeof FC.wycenaDiagnostics.recordSnapshotPerformance === 'function') FC.wycenaDiagnostics.recordSnapshotPerformance(snapshot.meta.performance);
    }catch(_){ }
    if(src.pcvMode==='project' || src.__projectPcvCandidate!==undefined){
      if(!FC.projectPcvResolver)throw new Error('Brak walidacji projektowego kandydata WYCENY.');
      FC.projectPcvResolver.validateQuoteCandidate(src);
      FC.projectPcvResolver.carryQuoteProof(src,snapshot);
      FC.projectPcvResolver.validateQuoteCandidate(snapshot);
    }
    return snapshot;
  }

  async function buildFromCore(options){
    if(!(FC.wycenaCore && typeof FC.wycenaCore.collectQuoteData === 'function')) return buildSnapshot({});
    const data = await FC.wycenaCore.collectQuoteData(options);
    return buildSnapshot(data);
  }

  function saveSnapshot(snapshot){
    if((FC.sessionNavigation && !FC.sessionNavigation.canCalculate()) || (FC.session && FC.session.active)){
      throw new Error('Najpierw zakończ edycję projektu. Nie utrwalono oferty.');
    }
    const normalized = buildSnapshot(snapshot);
    if(FC.quoteSnapshotStore && typeof FC.quoteSnapshotStore.save === 'function') return FC.quoteSnapshotStore.save(normalized);
    return normalized;
  }

  FC.quoteSnapshot = {
    buildSnapshot,
    buildFromCore,
    saveSnapshot,
    normalizeCommercial,
    computeTotals,
    normalizeMaterialScope,
    defaultVersionName,
    resolveVersionScopeLabels,
    buildVersionScopeSuffix,
    materialScopeMode,
    SNAPSHOT_STORAGE_VERSION,
    SNAPSHOT_STORAGE_SCHEMA,
  };
})();
