// js/app/wycena/wycena-core-labor.js
// Wewnętrzne rozbicie robocizny po szafkach: numery z WYWIADU, normoczas, gabaryt i szczegóły kosztów.
(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const utils = FC.wycenaCoreUtils;
  const source = FC.wycenaCoreSource;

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


  if(!(utils && source)){
    retryWycenaCoreModule('wycenaCoreLabor', 'FC.wycenaCoreUtils/Source');
    return;
  }

  function num(value, fallback){
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }
  function text(value){ return String(value == null ? '' : value).trim(); }
  function slug(value){ return utils && typeof utils.slug === 'function' ? utils.slug(value) : text(value).toLowerCase().replace(/\s+/g, '-'); }
  function cm(value){
    const n = Math.max(0, num(value, 0));
    // Aktualny WYWIAD zapisuje wymiary w cm; zabezpieczenie dla ewentualnych mm w przyszłości.
    return n > 1000 ? n / 10 : n;
  }
  function mmFromCmLike(value){ return Math.round(cm(value) * 10); }

  function roomSettings(roomId){
    const project = source.project() || {};
    return project && project[roomId] && project[roomId].settings || {};
  }

  function heightIncludesLegs(cabinet){
    const det = cabinet && cabinet.details && typeof cabinet.details === 'object' ? cabinet.details : {};
    const raw = det.heightIncludesLegs;
    if(raw === false || raw === 0) return false;
    const txt = text(raw).toLowerCase();
    if(['0','false','nie','no','off'].includes(txt)) return false;
    return true;
  }

  function effectiveLegHeightCm(roomId, cabinet){
    const det = cabinet && cabinet.details && typeof cabinet.details === 'object' ? cabinet.details : {};
    if(det.legHeightCm != null && text(det.legHeightCm) !== '') return cm(det.legHeightCm);
    if(text(cabinet && cabinet.type) !== 'stojąca') return 0;
    return cm(roomSettings(roomId).legHeight);
  }
  function cabinetBodyHeightCm(roomId, cabinet){
    const h = cm(cabinet && cabinet.height);
    return text(cabinet && cabinet.type) === 'stojąca' && heightIncludesLegs(cabinet) ? Math.max(0, h - effectiveLegHeightCm(roomId, cabinet)) : h;
  }
  function cabinetBodyVolumeM3(roomId, cabinet){
    const w = cm(cabinet && cabinet.width);
    const h = cabinetBodyHeightCm(roomId, cabinet);
    const d = cm(cabinet && cabinet.depth);
    return Math.max(0, (w / 100) * (h / 100) * (d / 100));
  }

  function cabinetVolumeM3(cabinet){
    const w = cm(cabinet && cabinet.width);
    const h = cm(cabinet && cabinet.height);
    const d = cm(cabinet && cabinet.depth);
    return Math.max(0, (w / 100) * (h / 100) * (d / 100));
  }
  function cabinetDimensionsLabel(cabinet){
    return [cabinet && cabinet.width, cabinet && cabinet.height, cabinet && cabinet.depth].map((v)=> Number(v) || 0).join(' × ');
  }
  function getRoomCabinets(roomId){
    const project = source.project() || {};
    const room = project && project[roomId];
    return room && Array.isArray(room.cabinets) ? room.cabinets : [];
  }
  function enumerateSelectedCabinets(selectedRooms){
    const rooms = Array.isArray(selectedRooms) ? selectedRooms : [];
    const out = [];
    rooms.forEach((roomId)=>{
      const roomLabel = source.roomLabel(roomId);
      getRoomCabinets(roomId).forEach((cabinet, index)=>{
        out.push({ roomId, roomLabel, cabinet, cabinetNumber:index + 1 });
      });
    });
    return out;
  }
  function catalogRows(){
    try{ return FC.catalogSelectors && typeof FC.catalogSelectors.getQuoteRates === 'function' ? FC.catalogSelectors.getQuoteRates() : []; }
    catch(_){ return []; }
  }
  function laborDefs(){
    const labor = FC.laborCatalog || null;
    const rows = catalogRows();
    return (Array.isArray(rows) ? rows : []).map((row)=> {
      try{ return labor && typeof labor.normalizeDefinition === 'function' ? labor.normalizeDefinition(row) : row; }
      catch(_){ return row; }
    }).filter((row)=> row && row.active !== false);
  }
  function hourlyRates(defs){
    try{ return FC.laborCatalog && typeof FC.laborCatalog.buildHourlyRates === 'function' ? FC.laborCatalog.buildHourlyRates(defs || catalogRows()) : {}; }
    catch(_){ return {}; }
  }
  function calculate(def, ctx){
    try{ return FC.laborCatalog && typeof FC.laborCatalog.calculateDefinition === 'function' ? FC.laborCatalog.calculateDefinition(def, ctx) : null; }
    catch(error){ if(error?.code==='LABOR_TIER_RANGE_INVALID')throw error;return null; }
  }
  function factFor(entry, code){
    const key = text(code);
    if(!key) return null;
    try{
      const api = FC.workQuantityFacts || {};
      const planned=FC.roomQuoteSources?.layoutFact?.(entry?.roomId,entry?.cabinet,key);
      if(planned!==undefined)return planned;
      if(api && typeof api.getCabinetFact === 'function') return api.getCabinetFact(FC.roomQuoteSources?.input(entry?.roomId)||entry?.roomId, entry && entry.cabinet, key) || null;
    }catch(_){ }
    return null;
  }
  function factNumber(fact){
    return fact && fact.available!==false && fact.value!=null && ['number','string'].includes(typeof fact.value) && text(fact.value)!=='' && Number.isFinite(Number(fact.value)) ? Number(fact.value) : null;
  }
  function blockAutomation(components,def,entry,message){
    const warning='STOP: '+message;
    const cmp=componentFromCalc({definition:def,quantity:0,total:0},{allowZero:true,key:slug(`${entry.roomId}_${entry.cabinet.id}_${def.id}_incomplete`),
      sourceId:text(entry.cabinet.id),sourceLabel:cabinetSourceLabel(entry),sourceKind:'automatic-blocked',sourceType:semanticRole(def).sourceType,
      sourceRole:semanticRole(def).sourceRole,quantitySource:def.quantitySource,note:warning,warnings:[warning]});
    components.push(cmp);
  }
  function quantityFromSource(def, entry, fallbackQuantity){
    const code = text(def && def.quantitySource);
    const fallback = Math.max(0, num(fallbackQuantity, 0));
    if(!code) return { quantity:fallback, sourceCode:'', usedSource:false, fact:null, warning:'' };
    const fact = factFor(entry, code);
    if(fact && fact.available !== false){
      const n = factNumber(fact);
      if(n!==null && n>=0) return { quantity:Math.max(0, n), sourceCode:code, usedSource:true, fact, warning:'' };
    }
    return { quantity:0, sourceCode:code, usedSource:false, fact, warning:`Nie potwierdzono źródła ilości ${code}.` };
  }
  function normalizedConditions(def){
    if(!def || !Array.isArray(def.conditions)) return [];
    const labor = FC.laborCatalog || {};
    try{
      if(typeof labor.normalizeConditions === 'function') return labor.normalizeConditions(def.conditions);
    }catch(_){ }
    return def.conditions.map((row)=> {
      const sourceCode = text(row && row.source);
      const minRaw = row && row.min;
      const maxRaw = row && row.max;
      const min = minRaw === '' || minRaw == null ? null : Number(minRaw);
      const max = maxRaw === '' || maxRaw == null ? null : Number(maxRaw);
      if(!sourceCode) return null;
      if((min == null || !Number.isFinite(min)) && (max == null || !Number.isFinite(max))) return null;
      return { source:sourceCode, operator:'range', min:Number.isFinite(min) ? min : null, max:Number.isFinite(max) ? max : null };
    }).filter(Boolean);
  }
  function conditionDisplayValue(fact, value){
    return text(fact && fact.displayValue) || String(value);
  }
  function evaluateConditions(def, entry){
    const conditions = normalizedConditions(def);
    if(!conditions.length) return { matched:true, conditions:[], matchedConditions:[], skippedReason:'' };
    const matched = [];let missing='';
    for(const condition of conditions){
      const sourceCode = text(condition && condition.source);
      const fact = factFor(entry, sourceCode);
      const value=factNumber(fact);
      if(value===null){missing=missing || sourceCode;continue;}
      const min = condition.min == null ? null : Number(condition.min);
      const max = condition.max == null ? null : Number(condition.max);
      const row = {
        source:sourceCode,
        operator:'range',
        min:Number.isFinite(min) ? min : null,
        max:Number.isFinite(max) ? max : null,
        value,
        displayValue:conditionDisplayValue(fact, value),
        label:text(fact.label) || sourceCode
      };
      if(Number.isFinite(min) && value < min){
        return { matched:false, conditions, matchedConditions:matched.concat([row]), skippedReason:`pominięto — warunek ${sourceCode} poza zakresem` };
      }
      if(Number.isFinite(max) && value > max){
        return { matched:false, conditions, matchedConditions:matched.concat([row]), skippedReason:`pominięto — warunek ${sourceCode} poza zakresem` };
      }
      matched.push(row);
    }
    if(missing)return {matched:false,incomplete:true,conditions,matchedConditions:matched,skippedReason:`brak danych warunku ${missing}`};
    return { matched:true, conditions, matchedConditions:matched, skippedReason:'' };
  }
  function conditionNote(meta){
    const rows = meta && Array.isArray(meta.matchedConditions) ? meta.matchedConditions : [];
    if(!rows.length) return '';
    return 'Warunki zastosowania: ' + rows.map((row)=> {
      const min = row.min == null ? '' : String(row.min);
      const max = row.max == null ? '' : String(row.max);
      const range = min || max ? ` [${min || '…'}–${max || '…'}]` : '';
      return `${text(row.label) || text(row.source)} (${text(row.source)}) = ${text(row.displayValue) || row.value}${range}`;
    }).join('; ');
  }
  function conditionWarnings(meta){
    const msg = text(meta && meta.skippedReason);
    return msg ? [msg] : [];
  }
  function conditionOpts(meta){
    return {
      conditions:Array.isArray(meta && meta.conditions) ? meta.conditions : [],
      matchedConditions:Array.isArray(meta && meta.matchedConditions) ? meta.matchedConditions : [],
      skippedReason:text(meta && meta.skippedReason)
    };
  }
  function semanticRole(def){
    if(text(def && def.id)==='labor_delivery_loading')return {sourceType:'delivery',sourceRole:'delivery-loading'};
    const src = text(def && def.quantitySource);
    const id = text(def && def.id);
    if(id === 'labor_hinge_fastening') return {sourceType:'hinges',sourceRole:'hinge-labor'};
    if(id === 'labor_door_pack') return {sourceType:'fronts',sourceRole:'front-labor'};
    const conditions = normalizedConditions(def);
    if(src === 'cabinet.part_count') return { sourceType:'cabinet', sourceRole:'project-design-parts' };
    if(src === 'cabinet.unusual_project_count') return { sourceType:'cabinet', sourceRole:'project-design-unusual' };
    if(src === 'cabinet.count' && conditions.some((row)=> ['cabinet.height_mm','cabinet.body_height_mm','cabinet.body_volume_m3'].includes(text(row && row.source)))) return { sourceType:'cabinet', sourceRole:'cabinet-body-labor' };
    if(src === 'cabinet.count') return { sourceType:'cabinet', sourceRole:'cabinet-body-labor' };
    if(src === 'shelf.count') return { sourceType:'cabinet', sourceRole:'shelf-labor' };
    return { sourceType:'quantity-source', sourceRole:'quantity-source-labor' };
  }
  function sourceNote(meta){
    if(!meta || !text(meta.sourceCode)) return '';
    const fact = meta.fact || {};
    const label = text(fact.label) || text(meta.sourceCode);
    const value = text(fact.displayValue) || String(Number(meta.quantity) || 0);
    const suffix = meta.usedSource ? '' : ' (fallback)';
    return `Źródło ilości: ${label} (${meta.sourceCode}) = ${value}${suffix}`;
  }
  function sourceOpts(meta){
    const fact = meta && meta.fact || {};
    return {
      quantitySource:text(meta && meta.sourceCode),
      quantitySourceLabel:text(fact.label),
      quantitySourceValue:meta ? meta.quantity : 0,
      quantitySourceDisplay:text(fact.displayValue),
      quantitySourceUsed:!!(meta && meta.usedSource),
      quantitySourceWarning:text(meta && meta.warning),
    };
  }
  function componentFromCalc(calc, options){
    const opts = options && typeof options === 'object' ? options : {};
    if(!calc || (!opts.allowZero && !(Number(calc.total) > 0 || Number(calc.pricedHours) > 0 || Number(calc.volumePrice) > 0))) return null;
    const def = calc.definition || {};
    return {
      key:opts.key || slug(`${def.id || def.name || 'labor'}_${opts.suffix || ''}`),
      name:text(opts.name || def.name || 'Robocizna'),
      category:text(def.category || ''),
      price:Number(def.price)||0,
      laborDefinitionId:text(def.id), billingScope:def.billingScope || 'standard', dailyStages:def.dailyStages || 'both',
      quantity:Math.max(0, num(calc.quantity, 0)),
      unit:text(opts.unit || (def.quantityMode && def.quantityMode !== 'none' ? 'szt.' : 'x')),
      rateType:text(def.rateType || ''),
      hourlyRate:Number(calc.hourlyRate) || 0,
      hours:Number(calc.pricedHours) || 0,
      baseHours:Number(calc.quantityHours) || 0,
      timeBlockHours:Number(opts.timeBlockHours != null ? opts.timeBlockHours : def.timeBlockHours) || 0,
      startHours:Number(def.startHours) || 0,
      stepHours:Number(def.stepHours) || 0,
      stepEveryQty:Number(def.stepEveryQty) || 0,
      startQty:Number(def.startQty) || 0,
      pricingMode:text(def.pricingMode || ''),
      ...(def.workStage?{workStage:def.workStage}:{}),
      quantityMode:text(def.quantityMode || 'none'),
      quantityTiers:Array.isArray(def.quantityTiers) ? def.quantityTiers.map((row)=> ({ min:Number(row && row.min) || 0, max:Number(row && row.max) || 0, hours:Number(row && row.hours) || 0, price:Number(row && row.price) || 0 })) : [],
      startPrice:Number(calc.startPrice != null ? calc.startPrice : def.startPrice) || 0,
      includedQty:Number(calc.includedQty != null ? calc.includedQty : def.includedQty) || 0,
      billableQty:Number(calc.billableQty != null ? calc.billableQty : calc.quantity) || 0,
      volumeHours:Number(calc.volumeHours) || 0,
      multiplier:calc.multiplier == null ? 1 : Number(calc.multiplier),
      volumeM3:Number(calc.volumeM3) || 0,
      volumePrice:Number(calc.volumePrice) || 0,
      volumePricePerM3:Number(def.volumePricePerM3) || 0,
      volumeTimeMode:text(def.volumeTimeMode || 'none'),
      volumeTimePerM3:Number(def.volumeTimePerM3) || 0,
      volumeTimeTiers:Array.isArray(def.volumeTimeTiers) ? def.volumeTimeTiers.map((row)=> ({ min:Number(row && row.min) || 0, max:Number(row && row.max) || 0, hours:Number(row && row.hours) || 0, price:Number(row && row.price) || 0 })) : [],
      laborPrice:Number(calc.laborPrice) || 0,
      fixedPrice:Number(calc.fixedPrice) || 0,
      total:Number(calc.total) || 0,
      unitPrice:Number(opts.unitPrice != null ? opts.unitPrice : ((Number(calc.quantity) || 0) > 0 ? (Number(calc.total) || 0) / (Number(calc.quantity) || 1) : (Number(calc.total) || 0))) || 0,
      sourceType:text(opts.sourceType || ''),
      sourceLabel:text(opts.sourceLabel || ''),
      sourceId:text(opts.sourceId || ''),
      sourceRole:text(opts.sourceRole || ''),
      sourceKind:text(opts.sourceKind || ''),
      quantitySource:text(opts.quantitySource || def.quantitySource),
      quantitySourceLabel:text(opts.quantitySourceLabel),
      quantitySourceValue:Number(opts.quantitySourceValue) || 0,
      quantitySourceDisplay:text(opts.quantitySourceDisplay),
      quantitySourceUsed:opts.quantitySourceUsed === true,
      quantitySourceWarning:text(opts.quantitySourceWarning),
      conditions:Array.isArray(opts.conditions) ? opts.conditions : [],
      matchedConditions:Array.isArray(opts.matchedConditions) ? opts.matchedConditions : [],
      skippedReason:text(opts.skippedReason),
      starterPrice:def.starterPrice === true && !text(def.priceUserEditedAt),
      priceUserEditedAt:text(def.priceUserEditedAt),
      note:text(opts.note || ''),
      warnings:Array.isArray(opts.warnings) ? opts.warnings.map(text).filter(Boolean) : [],
    };
  }

  function manualFallbackComponent(item, entry, idx, opts){
    const cab = entry && entry.cabinet || {};
    const qty = Math.max(0, num(item && item.qty, 1));
    const rateId = text(item && (item.rateId || item.id));
    const options = opts && typeof opts === 'object' ? opts : {};
    const warnings = Array.isArray(options.warnings) ? options.warnings.map(text).filter(Boolean) : [];
    return {
      key:slug(`${text(cab && cab.id) || entry.cabinetNumber || 'cab'}_manual_${idx}_${rateId || 'labor'}`),
      name:text(options.name || rateId || 'Czynność ręczna'),
      category:text(options.category || 'Czynności przy szafce'),
      quantity:qty,
      unit:'szt.',
      rateType:text(options.rateType || ''),
      hourlyRate:0,
      hours:0,
      baseHours:0,
      timeBlockHours:0,
      pricingMode:text(options.pricingMode || ''),
      quantityMode:text(options.quantityMode || 'linear'),
      startPrice:0,
      includedQty:0,
      billableQty:qty,
      volumeHours:0,
      multiplier:1,
      volumeM3:Math.max(0, Number(options.volumeM3) || 0),
      volumePrice:0,
      volumePricePerM3:0,
      volumeTimeMode:'none',
      volumeTimePerM3:0,
      laborPrice:0,
      fixedPrice:0,
      total:0,
      unitPrice:0,
      sourceType:'manual-cabinet',
      sourceLabel:cabinetSourceLabel(entry),
      sourceId:text(cab && cab.id),
      sourceRole:'manual-cabinet-labor',
      sourceKind:'manual',
      note:text(options.note || 'Ręczna pozycja przypięta do szafki.'),
      warnings,
    };
  }

  function findDefById(defs, id){
    const needle = text(id);
    if(!needle) return null;
    return (Array.isArray(defs) ? defs : []).find((def)=> def && text(def.id) === needle && def.active !== false) || null;
  }
  function cabinetSourceLabel(entry){
    const number = Number(entry && entry.cabinetNumber) || 0;
    const cab = entry && entry.cabinet || {};
    const typeBits = [text(cab.type), text(cab.subType)].filter(Boolean).join(' / ');
    return [`Szafka #${number || '?'}`, text(entry && entry.roomLabel), typeBits].filter(Boolean).join(' — ');
  }
  function frontPartsForCabinet(roomId, cab){
    try{
      const factsApi = FC.cabinetDerivedFacts || null;
      if(factsApi && typeof factsApi.getCutlist === 'function'){
        const parts = (FC.roomQuoteSources?.enabled() ? FC.roomQuoteSources.cutlist(cab,roomId) : factsApi.getCutlist(roomId, cab, { recalculate:true, persist:false })) || [];
        return (Array.isArray(parts) ? parts : []).filter((part)=> text(part && part.name).toLowerCase() === 'front' || /^\s*front\s*:/i.test(text(part && part.material)));
      }
    }catch(_){ }
    try{
      const hw = FC.frontHardware || {};
      if(hw && typeof hw.getCabinetFrontCutListForMaterials === 'function'){
        return (hw.getCabinetFrontCutListForMaterials(FC.roomQuoteSources?.input(roomId)||roomId, cab) || []).filter((part)=> text(part && part.name).toLowerCase() === 'front');
      }
    }catch(_){ }
    return [];
  }
  function frontPartQty(part){ return Math.max(0, Math.round(num(part && part.qty, 0))); }
  function frontPartsQty(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=> sum + frontPartQty(part), 0);
  }
  function frontPartsNote(parts){
    const rows = (Array.isArray(parts) ? parts : []).map((part)=> {
      const qty = frontPartQty(part);
      if(!(qty > 0)) return '';
      const dims = text(part && part.dims) || [part && part.a, part && part.b].map((v)=> Number(v) || 0).join(' × ');
      return `${qty}× ${dims}`;
    }).filter(Boolean);
    return rows.length ? `Fronty z MATERIAŁ/WYCENA: ${rows.join(', ')}` : '';
  }
  function addFrontLabor(components, entry, defs, rates, volumeM3){
    const def = findDefById(defs, 'labor_mount_front');
    if(!def || replacedLegacyDefinition(def, defs)) return;
    const cab = entry && entry.cabinet || {};
    const cond = evaluateConditions(def, entry);
    if(!cond.matched){if(cond.incomplete)blockAutomation(components,def,entry,cond.skippedReason);return;}
    const parts = frontPartsForCabinet(entry && entry.roomId, cab);
    const meta = quantityFromSource(def, entry, frontPartsQty(parts));
    if(meta.sourceCode&&!meta.usedSource){blockAutomation(components,def,entry,meta.warning);return;}
    if(!(meta.quantity > 0)) return;
    const calc = calculate(def, { quantity:meta.quantity, volumeM3, hourlyRates:rates });
    if(!calc){blockAutomation(components,def,entry,'Brak wyniku kalkulatora');return;}
    const notes = [frontPartsNote(parts) || 'Automatycznie z frontów używanych przez MATERIAŁ/WYCENĘ.', sourceNote(meta), conditionNote(cond)].filter(Boolean);
    const cmp = componentFromCalc(calc, Object.assign({
      suffix:'fronts',
      unit:'szt.',
      name:text(def.name) || 'Montaż frontu / drzwi',
      note:notes.join(' • '),
      sourceType:'fronts',
      sourceLabel:cabinetSourceLabel(entry),
      sourceId:text(cab && cab.id),
      sourceRole:'front-labor',
      sourceKind:'automatic',
      warnings:(meta.warning ? [meta.warning] : []).concat(conditionWarnings(cond))
    }, sourceOpts(meta), conditionOpts(cond)));
    if(cmp) components.push(cmp);
  }
  function hingeRequirementsForCabinet(roomId, cab){
    try{
      const factsApi = FC.roomQuoteSources?.enabled() ? null : FC.cabinetDerivedFacts;
      if(factsApi && typeof factsApi.ensureCabinetFacts === 'function'){
        const res = factsApi.ensureCabinetFacts(roomId, cab, { recalculate:true, persist:false });
        const rows = res && res.cache && res.cache.hardwareRequirements && Array.isArray(res.cache.hardwareRequirements.hinges) ? res.cache.hardwareRequirements.hinges : null;
        if(rows) return rows.filter((req)=> req && req.kind === 'hinge' && (!text(req.hardwareGroup) || text(req.hardwareGroup) === 'hinges'));
      }
    }catch(_){ }
    try{
      const api = FC.cabinetHardwareRequirements || {};
      if(api && typeof api.getHingeRequirementsWithQty === 'function'){
        return (api.getHingeRequirementsWithQty(FC.roomQuoteSources?.input(roomId)||roomId, cab) || []).filter((req)=> req && req.kind === 'hinge' && text(req.hardwareGroup) === 'hinges');
      }
    }catch(_){ }
    return [];
  }
  function hingeSourceLabel(entry, req){
    return [cabinetSourceLabel(entry), text(req && req.doorLabel)].filter(Boolean).join(' — ');
  }
  function hingeRequirementNote(req){
    const bits = [];
    if(text(req && req.label)) bits.push(text(req.label));
    if(text(req && req.ruleId)) bits.push('reguła: ' + text(req.ruleId));
    if(text(req && req.doorLabel)) bits.push(text(req.doorLabel));
    if(num(req && req.frontWidthCm, 0) > 0 && num(req && req.frontHeightCm, 0) > 0) bits.push(`${num(req.frontWidthCm, 0)} × ${num(req.frontHeightCm, 0)} cm`);
    return bits.length ? bits.join(' • ') : 'Automatycznie z centralnych wymagań zawiasów.';
  }
  function hingeRequirementsQty(reqs){
    return (Array.isArray(reqs) ? reqs : []).reduce((sum, req)=> sum + Math.max(0, Math.round(num(req && req.qty, 0))), 0);
  }
  function hingeRequirementsBreakdown(reqs){
    const rows = (Array.isArray(reqs) ? reqs : []).map((req)=> {
      const qty = Math.max(0, Math.round(num(req && req.qty, 0)));
      if(!(qty > 0)) return '';
      const label = text(req && req.doorLabel) || 'Drzwiczki';
      return label + ': ' + qty + ' szt.';
    }).filter(Boolean);
    return rows.length ? 'Rozbicie zawiasów: ' + rows.join('; ') : '';
  }
  function addHingeLabor(components, entry, defs, rates, volumeM3){
    const def = findDefById(defs, 'labor_mount_hinge');
    if(!def || replacedLegacyDefinition(def, defs)) return;
    const cab = entry && entry.cabinet || {};
    const cond = evaluateConditions(def, entry);
    if(!cond.matched){if(cond.incomplete)blockAutomation(components,def,entry,cond.skippedReason);return;}
    const reqs = hingeRequirementsForCabinet(entry && entry.roomId, cab);
    const sourceCode = text(def.quantitySource) || 'hinge.count';
    const totalReq = hingeRequirementsQty(reqs);
    const meta = quantityFromSource(def, entry, totalReq);
    const quantity = Math.max(0, Number(meta.quantity) || 0);
    if(!(quantity > 0)) return;
    const calc = calculate(def, { quantity, volumeM3, hourlyRates:rates });
    const notes = [
      hingeRequirementsBreakdown(reqs),
      sourceNote(meta) || 'Źródło ilości: Liczba zawiasów (hinge.count) = ' + quantity + ' szt.',
      conditionNote(cond),
      'Czynność zawiasów liczona raz na poziomie szafki; lewe/prawe drzwiczki są tylko rozbiciem technicznym.'
    ].filter(Boolean);
    const cmp = componentFromCalc(calc, Object.assign({
      key:slug(`${text(cab && cab.id) || entry.cabinetNumber || 'cab'}_hinges_total`),
      suffix:'hinges_total',
      unit:'szt.',
      name:text(def.name) || 'Montaż zawiasu',
      note:notes.join(' • '),
      sourceType:'hinges',
      sourceLabel:cabinetSourceLabel(entry),
      sourceId:text(cab && cab.id),
      sourceRole:'hinge-labor',
      sourceKind:'automatic',
      warnings:(meta.warning ? [meta.warning] : []).concat(conditionWarnings(cond))
    }, sourceOpts(meta), conditionOpts(cond)));
    if(cmp) components.push(cmp);
  }

  function isApplianceAutomation(def){
    const id = text(def && def.id);
    const sourceCode = text(def && def.quantitySource);
    return ['dishwasher_mount','fridge_mount','oven_mount','hob_mount','hood_under_cabinet_mount','hood_chimney_mount','microwave_mount','washer_mount','dryer_mount','coffee_machine_mount','warming_drawer_mount'].includes(id)
      || sourceCode.indexOf('appliance.') === 0 || sourceCode.startsWith('labor.agd.');
  }

  function isCarryingAutomation(def){
    const id = text(def && def.id);
    const sourceCode = text(def && def.quantitySource);
    return ['labor_carrying_cabinet','labor_carrying_disassembly'].includes(id)
      || sourceCode.indexOf('carrying.') === 0;
  }

  function isProjectAutomation(def){
    const id = text(def && def.id);
    const category = slug(def && def.category);
    const sourceCode = text(def && def.quantitySource);
    const role = text(def && def.sourceRole);
    return category === 'projekt'
      || role.indexOf('project-design') === 0
      || id.indexOf('project_design') === 0
      || sourceCode === 'cabinet.part_count'
      || sourceCode === 'cabinet.unusual_project_count';
  }

  function carryingEvaluation(entry){
    try{
      const factsApi = FC.roomQuoteSources?.enabled() ? null : FC.cabinetDerivedFacts;
      if(factsApi && typeof factsApi.getLogistics === 'function'){
        const ev = factsApi.getLogistics(entry && entry.roomId, entry && entry.cabinet || {}, { recalculate:true, persist:false });
        if(ev) return ev;
      }
    }catch(_){ }
    try{
      const api = FC.carryingLogistics || {};
      if(api && typeof api.evaluateCabinet === 'function') return api.evaluateCabinet(FC.roomQuoteSources?.input(entry?.roomId)||entry?.roomId, entry && entry.cabinet || {});
    }catch(_){ }
    return null;
  }
  function carryingLineNote(ev){
    if(!ev) return '';
    const dims = ev.dimensionsCm || {};
    const lift = ev.liftFits ? 'winda: korpus mieści się — poziomy według reguły cennika' : ('schody/brak dopasowania windy: ' + text(ev.liftReason));
    const orient = ev.liftOrientation && Array.isArray(ev.liftOrientation.doorPair)
      ? `orientacja windy: ${ev.liftOrientation.doorPair.join(' × ')} cm przez drzwi, ${ev.liftOrientation.cabinDepth} cm w głąb windy`
      : '';
    const lines = [
      `Wymiary korpusu: ${num(dims.width, 0)} × ${num(dims.height, 0)} × ${num(dims.depth, 0)} cm`,
      `Waga samego korpusu: ${Math.round((Number(ev.bodyWeightKg) || 0) * 10) / 10} kg`,
      lift,
      orient,
      `Poziomy do naliczenia: ${Number(ev.floorUnits) || 0}`,
      `Liczba osób technicznie potrzebnych: ${Number(ev.peopleCount) || 1}`
    ];
    if(ev.requiresDisassembly){
      const dis = ev.disassembled || {};
      lines.push(`Korpus rozkręcany: sprawdzono ${Number(dis.itemCount) || 0} dużych elementów`);
      lines.push(`Do windy weszło: ${Number(dis.elevatorItemCount) || 0} szt. • po schodach: ${Number(dis.stairsItemCount) || 0} szt.`);
      const stairs = Array.isArray(dis.stairsItems) ? dis.stairsItems.slice(0, 8) : [];
      if(stairs.length){
        lines.push(`Elementy po schodach: ${stairs.map((it)=> `${text(it.name)} ${num(it.aCm,0)} × ${num(it.bCm,0)} cm`).join(', ')}`);
      }
    }
    if(ev.highFronts && Number(ev.highFronts.itemCount) > 0){
      const hf = ev.highFronts || {};
      lines.push(`Wysokie fronty >${Number(hf.thresholdCm) || 200} cm: ${Number(hf.itemCount) || 0} szt. • windą: ${Number(hf.elevatorItemCount) || 0} szt. • po schodach: ${Number(hf.stairsItemCount) || 0} szt.`);
    }
    lines.push('Jedna szafka, również po rozkręceniu. Czas i stawka według reguły cennika; standardowa ekipa obejmuje dwie osoby.');
    return lines.filter(Boolean).join(' • ');
  }
  function highFrontGroupNote(ev, group, modeLabel){
    const hf = ev && ev.highFronts || {};
    const rows = Array.isArray(group && group.items) ? group.items : [];
    const floorUnits = Number(group && group.floorUnits) || 0;
    const people = Number(group && group.peopleCount) || rows.length || 0;
    const location = text(modeLabel) || 'logistyka';
    const lines = [
      `Wysokie fronty powyżej ${Number(hf.thresholdCm) || 200} cm — ${location}: ${rows.length} szt.`,
      `Poziomy do naliczenia: ${floorUnits}`,
      `Osoby technicznie potrzebne: ${people}`,
      'Każdy duży front wymagający osobnego transportu jest jedną jednostką reguły cennika.'
    ];
    if(rows.length){
      lines.push('Fronty: ' + rows.slice(0, 8).map((it)=> {
        const lift = it && it.lift ? ` — ${text(it.lift.reason) || (it.lift.fits ? 'mieści się' : 'nie mieści się')}` : '';
        return `${num(it.aCm,0)} × ${num(it.bCm,0)} cm${lift}`;
      }).join(', '));
    }
    return lines.filter(Boolean).join(' • ');
  }

  function carryingCalc(def,entry,levels,rates,volumeM3,count=1,components=[]){
    const condition=evaluateConditions(def,entry);
    if(!condition.matched){if(condition.incomplete)blockAutomation(components,def,entry,condition.skippedReason);return null;}
    const source=text(def.quantitySource);
    const fact=source&&source!=='carrying.floor_units'?factFor(entry,source):null;
    if(source&&source!=='carrying.floor_units'&&(factNumber(fact)===null||factNumber(fact)<0)){blockAutomation(components,def,entry,'Nie potwierdzono źródła ilości '+source);return null;}
    const quantity=!source?1:source==='carrying.floor_units'?levels:Math.max(0,Number(fact.value)||0);
    const calc=calculate(def,{quantity,volumeM3,hourlyRates:rates});
    if(!calc)return null;
    // Repeat the SAME rule for separate large fronts, never override its formula or rate.
    if(count!==1)for(const key of ['pricedHours','laborPrice','volumePrice','fixedPrice','startPrice','total'])calc[key]*=count;
    if(count!==1&&['perUnit','startPlusUnit'].includes(calc.definition.pricingMode))for(const key of ['quantity','includedQty','billableQty'])calc[key]*=count;
    calc.multiplier*=count;
    return calc;
  }
  function addHighFrontCarryingLabor(components, entry, carryingDef, rates, volumeM3, ev){
    const cab = entry && entry.cabinet || {};
    const hf = ev && ev.highFronts || {};
    if(!carryingDef || !(Number(hf.itemCount) > 0)) return;
    const groups = [];
    if(Number(hf.elevatorItemCount) > 0){
      groups.push({
        key:'lift',
        label:'windą',
        items:Array.isArray(hf.elevatorItems) ? hf.elevatorItems : [],
        count:Number(hf.elevatorItemCount) || 0,
        floorUnits:Number(hf.elevatorFloorUnits) || 0,
        peopleCount:Number(hf.elevatorPeopleCount) || Number(hf.elevatorItemCount) || 0
      });
    }
    if(Number(hf.stairsItemCount) > 0){
      groups.push({
        key:'stairs',
        label:'po schodach',
        items:Array.isArray(hf.stairsItems) ? hf.stairsItems : [],
        count:Number(hf.stairsItemCount) || 0,
        floorUnits:Number(hf.stairsFloorUnits) || 0,
        peopleCount:Number(hf.stairsPeopleCount) || Number(hf.stairsItemCount) || 0
      });
    }
    groups.forEach((group)=> {
      if(!(group.count > 0 && group.floorUnits > 0)) return;
      const calc=carryingCalc(carryingDef,entry,group.floorUnits,rates,volumeM3,group.count,components);
      if(!calc)return;
      const warnings = Array.isArray(ev.warnings) ? ev.warnings.slice() : [];
      const cmp = componentFromCalc(calc, {
        suffix:`carrying_high_fronts_${group.key}`,
        unit:'poziom',
        name:`Wnoszenie wysokich frontów — ${group.label}`,
        note:highFrontGroupNote(ev, group, group.label),
        sourceType:'carrying-fronts',
        sourceLabel:cabinetSourceLabel(entry),
        sourceId:text(cab && cab.id),
        sourceRole:'carrying-high-front-labor',
        sourceKind:'automatic',
        quantitySource:carryingDef.quantitySource,
        quantitySourceLabel:group.key === 'lift' ? 'Poziomy wnoszenia frontów windą' : 'Poziomy wnoszenia frontów po schodach',
        quantitySourceValue:calc.quantity,
        quantitySourceDisplay:`${calc.quantity} poziom(y); liczba frontów: ${group.count}`,
        quantitySourceUsed:true,
        warnings
      });
      if(cmp){
        cmp.carrying = {
          highFronts:true,
          mode:group.key,
          itemCount:group.count,
          quantityPerItem:group.floorUnits,
          peopleCount:group.peopleCount,
          floorUnits:group.floorUnits,
          items:group.items.map((it)=> ({ aCm:it.aCm, bCm:it.bCm, weightKg:it.weightKg, lift:it.lift }))
        };
        components.push(cmp);
      }
    });
  }

  function addCarryingLabor(components, entry, defs, rates, volumeM3){
    if(FC.cabinetCutlist?.hasRealCorpus?.(entry.cabinet)===false)return;
    const cab = entry && entry.cabinet || {};
    const ev = carryingEvaluation(entry);
    if(!ev){for(const def of defs.filter(isCarryingAutomation)){const cond=evaluateConditions(def,entry);if(cond.matched||cond.incomplete)blockAutomation(components,def,entry,'Brak danych wnoszenia');}return;}
    const carryingDef = findDefById(defs, 'labor_carrying_cabinet');
    if(carryingDef && Number(ev.floorUnits) > 0){
      const floorFact = factFor(entry, 'carrying.floor_units') || {};
      const peopleFact = factFor(entry, 'carrying.people_count') || {};
      const itemFact = factFor(entry, 'carrying.stairs_item_count') || {};
      const itemCount = Math.max(0, Number(ev.carryingItemCount) || (ev.requiresDisassembly ? 0 : 1));
      if(itemCount > 0){
        const calc=carryingCalc(carryingDef,entry,Number(ev.floorUnits),rates,volumeM3,1,components);
        if(calc){
        const warnings = Array.isArray(ev.warnings) ? ev.warnings.slice() : [];
        const cmp = componentFromCalc(calc, {
          suffix:'carrying_cabinet',
          unit:'poziom',
          name:text(carryingDef.name) || 'Wnoszenie korpusu / elementów',
          note:carryingLineNote(ev),
          sourceType:'carrying',
          sourceLabel:cabinetSourceLabel(entry),
          sourceId:text(cab && cab.id),
          sourceRole:'carrying-labor',
          sourceKind:'automatic',
          quantitySource:carryingDef.quantitySource,
          quantitySourceLabel:text(floorFact.label) || 'Poziomy wnoszenia',
          quantitySourceValue:calc.quantity,
          quantitySourceDisplay:text(floorFact.displayValue) || `${Number(ev.floorUnits) || 0} poziom(y)`,
          quantitySourceUsed:true,
          warnings
        });
        if(cmp){
          cmp.carrying = {
            bodyWeightKg:ev.bodyWeightKg,
            peopleCount:ev.peopleCount,
            floorUnits:ev.floorUnits,
            liftFits:ev.liftFits,
            requiresDisassembly:ev.requiresDisassembly,
            helperSourceDisplay:text(peopleFact.displayValue),
            carryingItemCount:itemCount,
            carryingItemSourceDisplay:text(itemFact.displayValue)
          };
          components.push(cmp);
        }
      }
    }
    }
    addHighFrontCarryingLabor(components, entry, carryingDef, rates, volumeM3, ev);
    if(ev.requiresDisassembly){
      const disassemblyDef = findDefById(defs, 'labor_carrying_disassembly');
      if(disassemblyDef && evaluateConditions(disassemblyDef,entry).matched){
        const source=disassemblyDef.quantitySource;
        const sourceFact=source?factFor(entry,source):null;
        const calc = calculate(disassemblyDef, { quantity:source?Math.max(0,Number(sourceFact?.value)||0):1, volumeM3, hourlyRates:rates });
        const fact = factFor(entry, 'carrying.requires_disassembly') || {};
        const cmp = componentFromCalc(calc, {
          suffix:'carrying_disassembly',
          unit:'kpl.',
          name:text(disassemblyDef.name) || 'Rozkręcenie i ponowne skręcenie korpusu',
          note:[carryingLineNote(ev), `Próg rozkręcenia: ${ev.disassemblyThresholdKg} kg dla wnoszenia po schodach w całości.`].filter(Boolean).join(' • '),
          sourceType:'carrying',
          sourceLabel:cabinetSourceLabel(entry),
          sourceId:text(cab && cab.id),
          sourceRole:'carrying-disassembly-labor',
          sourceKind:'automatic',
          quantitySource:'carrying.requires_disassembly',
          quantitySourceLabel:text(fact.label) || 'Wymaga rozkręcenia do wnoszenia',
          quantitySourceValue:1,
          quantitySourceDisplay:text(fact.displayValue) || 'tak',
          quantitySourceUsed:true,
          warnings:Array.isArray(ev.warnings) ? ev.warnings.slice() : []
        });
        if(cmp) components.push(cmp);
      }
    }
  }

  // Only the approved LABOR operations define identity here. Names are never identities.
  const laborOperationIds = new Set(['labor_legs_install','labor_hangers_install','labor_hdf_cutouts','labor_nuts_workshop','labor_shelves_adjustable','labor_shelves_fixed','labor_shelves_place','labor_hinge_drill','labor_hinge_layout','labor_hinge_fastening','labor_door_trial','labor_door_pack','labor_door_rehang','labor_door_adjust',...(FC.laborCatalogDefinitions?.PDF_OPERATION_IDS || [])]);
  function operationPeers(def){
    const defaults = FC.laborCatalogDefinitions && FC.laborCatalogDefinitions.DEFAULT_LABOR_DEFINITIONS || [];
    // Two distinct operations may share a quantity source (rehang and adjustment).
    if(laborOperationIds.has(text(def.id))) return [text(def.id)];
    const replacements = FC.laborCatalogDefinitions && FC.laborCatalogDefinitions.LABOR_REPLACEMENTS || {};
    if(replacements[text(def.id)]) return []; // Exact legacy IDs retain their explicit replacement map.
    const source = text(def.quantitySource);
    // Workshop shelf packages can overlap drilling variants, never independent on-site placement.
    if(source === 'shelf.count' && text(def.rateType) === 'workshop') return ['labor_shelves_adjustable','labor_shelves_fixed'];
    const matches = defaults.filter(row=>laborOperationIds.has(text(row.id)) && text(row.quantitySource) === source);
    return matches.map(row=>text(row.id));
  }
  function replacedLegacyDefinition(def, defs){
    const map = FC.laborCatalogDefinitions && FC.laborCatalogDefinitions.LABOR_REPLACEMENTS || {};
    return (map[text(def && def.id)] || []).some(id=>(defs || []).concat(catalogRows()).some(row=>text(row && row.id) === id));
  }

  function autoQuantityDefs(defs, options){
    const opts = options && typeof options === 'object' ? options : {};
    const projectOnly = opts.projectOnly === true;
    const blocked = new Set(['labor_mount_front','labor_mount_hinge','labor_carrying_cabinet','labor_carrying_disassembly']);
    return (Array.isArray(defs) ? defs : []).filter((def)=> {
      if(!(def && def.active !== false && def.isHourlyRate !== true && text(def.quantitySource) && FC.laborCatalog?.isAutomaticDefinition(def))) return false;
      if(/^(transport|realization)\./.test(text(def.quantitySource)) || blocked.has(text(def.id)) || replacedLegacyDefinition(def, defs) || (!opts.applianceOnly && isApplianceAutomation(def)) || isCarryingAutomation(def)) return false;
      if(FC.workQuantitySources?.isRoomSource?.(def.quantitySource))return false;
      if(opts.applianceOnly) return text(def.quantitySource).startsWith('labor.agd.');
      const project = isProjectAutomation(def);
      return projectOnly ? project : !project;
    });
  }
  function addGenericQuantitySourceLabor(components, entry, defs, rates, volumeM3, options){
    const cab = entry && entry.cabinet || {};
    const opts = options && typeof options === 'object' ? options : {};
    const automatic = autoQuantityDefs(defs, opts);
    automatic.forEach((def)=> {
      if(def.quantitySource==='cabinet.count'&&FC.cabinetCutlist?.hasRealCorpus?.(cab)===false)return;
      const cond = evaluateConditions(def, entry);
      if(!cond.matched){if(cond.incomplete)blockAutomation(components,def,entry,cond.skippedReason);return;}
      const meta = quantityFromSource(def, entry, 0);
      if(!meta.usedSource){blockAutomation(components,def,entry,meta.warning);return;}
      if(!(meta.quantity>0))return;
      const role = semanticRole(def);
      const peers = operationPeers(def,defs);
      const overlaps = automatic.filter(row=>evaluateConditions(row,entry).matched && operationPeers(row,defs).some(id=>peers.includes(id)));
      const conflict = overlaps.length>1 && overlaps.some(row=>!laborOperationIds.has(text(row.id)));
      const conflictWarning=conflict?'STOP: konflikt automatycznych norm tej samej pracy: '+overlaps.map(row=>text(row.id)).join(', ')+'. Zachowano definicje; nie naliczono konfliktujących automatów.':'';
      const calcVolumeM3 = (role.sourceRole === 'cabinet-body-labor' || role.sourceRole === 'project-design-unusual') ? cabinetBodyVolumeM3(entry && entry.roomId, cab) : volumeM3;
      const calc = calculate(def, { quantity:conflict ? 0 : meta.quantity, volumeM3:calcVolumeM3, hourlyRates:rates });
      if(!calc){blockAutomation(components,def,entry,'Brak wyniku kalkulatora');return;}
      const cmp = componentFromCalc(calc, Object.assign({
        key:slug(`${entry.roomId}_${cab.id}_${def.id}`),
        suffix:`source_${text(def.id) || text(def.name)}`,
        unit:'szt.',
        name:text(def.name) || 'Czynność',
        note:[sourceNote(meta), meta.fact && meta.fact.source, conditionNote(cond), conflictWarning, text(def.note) || text(opts.note) || 'Automatycznie z wybranego źródła ilości.'].filter(Boolean).join(' • '),
        sourceType:role.sourceType,
        sourceLabel:cabinetSourceLabel(entry),
        sourceId:text(cab && cab.id),
        sourceRole:role.sourceRole,
        sourceKind:conflict ? 'automatic-blocked' : 'automatic',
        allowZero:conflict,
        warnings:(conflict ? [conflictWarning] : []).concat(meta.warning ? [meta.warning] : []).concat(conditionWarnings(cond))
      }, sourceOpts(meta), conditionOpts(cond)));
      if(cmp){if(opts.applianceOnly)cmp.laborCode=text(def.id);components.push(cmp);}
    });
  }


  function buildCabinetProjectLine(entry, defs, rates){
    const cab = entry && entry.cabinet || {};
    const volumeM3 = cabinetVolumeM3(cab);
    const components = [];
    addGenericQuantitySourceLabor(components, entry, defs, rates, volumeM3, {
      projectOnly:true,
      note:'Automatycznie z roli/kategorii Projekt.'
    });
    const total = components.reduce((sum, row)=> sum + (Number(row.total) || 0), 0);
    const hours = components.reduce((sum, row)=> sum + (Number(row.hours) || 0), 0);
    if(!(total > 0) && !components.length) return null;
    const number = Number(entry && entry.cabinetNumber) || 0;
    const name = `Projekt — szafka #${number}${entry.roomLabel ? ' — ' + entry.roomLabel : ''}`;
    return {
      key:slug(`${entry.roomId || 'room'}_${cab.id || number}_project`),
      type:'project-cabinet',
      category:'Projekt i przygotowanie',
      name,
      cabinetNumber:number,
      cabinetId:text(cab && cab.id),
      roomId:text(entry && entry.roomId),
      rooms:text(entry && entry.roomLabel),
      dimensions:cabinetDimensionsLabel(cab),
      volumeM3,
      qty:1,
      unit:'kpl.',
      unitPrice:total,
      total,
      hours,
      details:components,
      note:text(cab.type || '') + (cab.subType ? ' • ' + text(cab.subType) : ''),
    };
  }


  function buildCabinetCarryingLine(entry, defs, rates){
    const cab = entry && entry.cabinet || {};
    const volumeM3 = cabinetVolumeM3(cab);
    const components = [];
    addCarryingLabor(components, entry, defs, rates, volumeM3);
    const total = components.reduce((sum, row)=> sum + (Number(row.total) || 0), 0);
    const hours = components.reduce((sum, row)=> sum + (Number(row.hours) || 0), 0);
    if(!(total > 0) && !components.length) return null;
    const number = Number(entry && entry.cabinetNumber) || 0;
    const name = `Wnoszenie — szafka #${number}${entry.roomLabel ? ' — ' + entry.roomLabel : ''}`;
    return {
      key:slug(`${entry.roomId || 'room'}_${cab.id || number}_carrying`),
      type:'carrying-cabinet',
      category:'Wnoszenie mebli',
      name,
      cabinetNumber:number,
      cabinetId:text(cab && cab.id),
      roomId:text(entry && entry.roomId),
      rooms:text(entry && entry.roomLabel),
      dimensions:cabinetDimensionsLabel(cab),
      volumeM3,
      qty:1,
      unit:'kpl.',
      unitPrice:total,
      total,
      hours,
      details:components,
      note:text(cab.type || '') + (cab.subType ? ' • ' + text(cab.subType) : ''),
    };
  }

  function buildCabinetLaborLine(entry, defs, rates){
    const cab = entry && entry.cabinet || {};
    const volumeM3 = cabinetVolumeM3(cab);
    const components = [];
    const studio=FC.studioFurniture?.isCabinet(cab);
    if(studio){
      let work;
      try{work=FC.studioFurniture.labor(cab.studioFurniture,defs,rates);}
      catch(error){throw FC.wycenaCoreSelection.createQuoteValidationError(error.code,'Sprawdź robociznę w Studio mebli',error.message);}
      for(const row of work){
        const component=componentFromCalc(row.calc,{key:`${cab.id}_${row.id}`,allowZero:true,
          sourceType:'manual-cabinet',sourceLabel:cab.studioFurniture.name,sourceId:cab.id,sourceKind:row.imported?'automatic':'manual'});
        if(component)components.push(component);
      }
    }else{
      addFrontLabor(components, entry, defs, rates, volumeM3);
      addHingeLabor(components, entry, defs, rates, volumeM3);
      addGenericQuantitySourceLabor(components, entry, defs, rates, volumeM3);
    }
    const manual = !studio&&Array.isArray(cab.laborItems) ? cab.laborItems : [];
    manual.forEach((item, idx)=>{
      const rateId = text(item && (item.rateId || item.id));
      const def = (defs || []).find((row)=> text(row && row.id) === rateId) || null;
      const qty = Math.max(0, num(item && item.qty, 1));
      if(def && FC.laborCatalog.isAutomaticDefinition(def))return;
      if(!def){
        const cmp = manualFallbackComponent(item, entry, idx, {
          volumeM3,
          name:rateId || 'Czynność ręczna',
          note:[text(item && item.note), 'Brak pozycji w cenniku robocizny — czynność pokazana bez czasu.'].filter(Boolean).join(' • '),
          warnings:['Brak pozycji w cenniku robocizny.']
        });
        if(cmp) components.push(cmp);
        return;
      }
      const cond = evaluateConditions(def, entry);
      const condWarn = conditionWarnings(cond);
      if(!cond.matched){
        const cmp = manualFallbackComponent(item, entry, idx, {
          volumeM3,
          name:text(def.name) || rateId || 'Czynność ręczna',
          category:text(def.category || 'Czynności przy szafce'),
          rateType:text(def.rateType || ''),
          pricingMode:text(def.pricingMode || ''),
          quantityMode:text(def.quantityMode || 'linear'),
          note:[text(item && item.note), 'Ręczna pozycja przypięta do szafki.', text(cond && cond.skippedReason)].filter(Boolean).join(' • '),
          warnings:condWarn
        });
        if(cmp) components.push(cmp);
        return;
      }
      const calc = calculate(def, { quantity:qty, volumeM3, hourlyRates:rates });
      const manualNote = [text(item && item.note), conditionNote(cond), 'Ręczna pozycja przypięta do szafki.'].filter(Boolean).join(' • ');
      const cmp = componentFromCalc(calc, Object.assign({ key:slug(`${entry.roomId}_${cab.id}_manual_${idx}_${rateId}`), suffix:`manual_${idx}`, unit:'szt.', note:manualNote, sourceType:'manual-cabinet', sourceLabel:cabinetSourceLabel(entry), sourceId:text(cab && cab.id), sourceRole:'manual-cabinet-labor', sourceKind:'manual', allowZero:true, warnings:condWarn }, conditionOpts(cond)));
      if(cmp) components.push(cmp);
    });
    const total = components.reduce((sum, row)=> sum + (Number(row.total) || 0), 0);
    const hours = components.reduce((sum, row)=> sum + (Number(row.hours) || 0), 0);
    if(!(total > 0) && !components.length) return null;
    const number = Number(entry && entry.cabinetNumber) || 0;
    const name = (studio?cab.studioFurniture.name:`Szafka #${number}`)+(entry.roomLabel?' — '+entry.roomLabel:'');
    return {
      key:slug(`${entry.roomId || 'room'}_${cab.id || number}_labor`),
      type:'labor-cabinet',
      category:'Robocizna szafek',
      name,
      cabinetNumber:number,
      cabinetId:text(cab && cab.id),
      roomId:text(entry && entry.roomId),
      rooms:text(entry && entry.roomLabel),
      dimensions:cabinetDimensionsLabel(cab),
      volumeM3,
      qty:1,
      unit:'kpl.',
      unitPrice:total,
      total,
      hours,
      details:components,
      note:text(cab.type || '') + (cab.subType ? ' • ' + text(cab.subType) : ''),
    };
  }

  function collectLines(selectedRooms,build){
    try{
      const factsApi = FC.cabinetDerivedFacts || null;
      if(!FC.roomQuoteSources?.enabled() && factsApi && typeof factsApi.ensureForRooms === 'function') factsApi.ensureForRooms(selectedRooms || [], { persist:false, recalculate:true });
    }catch(_){ }
    const defs=laborDefs(),rates=hourlyRates(defs);
    return enumerateSelectedCabinets(selectedRooms).map(entry=>build(entry,defs,rates)).filter(Boolean);
  }
  function collectCabinetLabor(rooms){return collectLines(rooms,buildCabinetLaborLine);}
  function collectProjectPreparationLines(rooms){return collectLines(rooms,buildCabinetProjectLine);}
  function collectCarryingLines(rooms){return collectLines(rooms,buildCabinetCarryingLine);}

  // The three calculations for a cabinet share its facts within one synchronous read.
  function* layoutLabor(rooms){
    const defs=laborDefs(),rates=hourlyRates(defs);
    const projectLines=[],laborLines=[],carryingLines=[];
    for(const entry of enumerateSelectedCabinets(rooms)){
      const project=buildCabinetProjectLine(entry,defs,rates);
      const labor=buildCabinetLaborLine(entry,defs,rates);
      const carrying=buildCabinetCarryingLine(entry,defs,rates);
      if(project)projectLines.push(project);
      if(labor)laborLines.push(labor);
      if(carrying)carryingLines.push(carrying);
      yield;
    }
    return {projectLines,laborLines,carryingLines};
  }

  function collectApplianceLabor(entry){
    const defs=laborDefs(),components=[];
    addGenericQuantitySourceLabor(components,entry,defs,hourlyRates(defs),0,{applianceOnly:true});
    return components.map(row=>Object.assign({},row,{qty:row.quantity,category:'Montaż AGD',sourceType:'appliance',sourceRole:'appliance-labor',note:'Automat AGD: '+row.laborCode+' • '+row.note}));
  }

  function studioSourceWork(roomId,cabinetId){
    const entry=enumerateSelectedCabinets([roomId]).find(row=>row.cabinet.id===cabinetId);
    if(!entry)throw Error('Nie odnaleziono szafki w potwierdzonym projekcie.');
    const defs=laborDefs();
    const line=buildCabinetLaborLine(entry,defs,hourlyRates(defs));
    const rows=line?.details||[];
    if(rows.some(row=>!row.laborDefinitionId||row.sourceKind==='automatic-blocked'||row.warnings?.length)){
      throw Error('Sprawdź robociznę szafki źródłowej przed przeniesieniem jej norm do Studio.');
    }
    return rows.map(row=>({rateId:row.laborDefinitionId,qty:row.quantity,volumeM3:row.volumeM3}));
  }

  FC.wycenaCoreLabor = {
    evaluateConditions,
    collectApplianceLabor,
    enumerateSelectedCabinets,
    cabinetVolumeM3,
    cabinetBodyHeightCm,
    cabinetBodyVolumeM3,
    collectCabinetLabor,layoutLabor,studioSourceWork,
    collectProjectPreparationLines,
    collectCarryingLines,
  };
})();
