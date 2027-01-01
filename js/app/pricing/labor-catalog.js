// js/app/pricing/labor-catalog.js
// Uniwersalny model definicji robocizny: czas, ilości/pakiety, gabaryt zł/m³ oraz gabarytoczas.
(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  const defs = FC.laborCatalogDefinitions || {};
  const RATE_TYPES = defs.RATE_TYPES || [];
  const USAGE_TYPES = defs.USAGE_TYPES || [];
  const QUANTITY_MODES = defs.QUANTITY_MODES || [];
  const PRICING_MODES = defs.PRICING_MODES || [];
  const DEFAULT_HOURLY_RATES = defs.DEFAULT_HOURLY_RATES || [];
  const DEFAULT_LABOR_DEFINITIONS = defs.DEFAULT_LABOR_DEFINITIONS || [];

  function num(value, fallback){
    const n = Number(String(value == null ? '' : value).replace(',', '.'));
    return Number.isFinite(n) ? n : fallback;
  }
  function text(value){ return String(value == null ? '' : value).trim(); }
  function clone(value){
    try{ return FC.utils && typeof FC.utils.clone === 'function' ? FC.utils.clone(value) : JSON.parse(JSON.stringify(value)); }
    catch(_){ return JSON.parse(JSON.stringify(value || null)); }
  }
  function uid(prefix){
    try{ return FC.utils && typeof FC.utils.uid === 'function' ? FC.utils.uid() : `${prefix || 'labor'}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
    catch(_){ return `${prefix || 'labor'}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
  }


  function normalizeSlug(value){
    return text(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function isLegacyAgdDefinition(row){
    const src = row && typeof row === 'object' ? row : {};
    const id = text(src.id);
    return id === 'hood_mount'; // Known retired system ID; category/name do not prove ownership.
  }


  const DEPRECATED_BODY_LABOR_IDS = new Set(['labor_body_h072','labor_body_h225']);
  function isDeprecatedBodyLaborRow(row){
    const id = text(row && row.id);
    if(DEPRECATED_BODY_LABOR_IDS.has(id)) return true;
    if(id === 'labor_body_h150'){
      const conds = Array.isArray(row && row.conditions) ? row.conditions : [];
      return conds.some((cond)=> text(cond && cond.source) === 'cabinet.height_mm');
    }
    if(id === 'labor_body_h999'){
      const conds = Array.isArray(row && row.conditions) ? row.conditions : [];
      return conds.some((cond)=> text(cond && cond.source) === 'cabinet.height_mm');
    }
    return false; // A private ID is never a system row merely because its name matches.
  }


  const DEFAULT_LABOR_DEFINITION_IDS = new Set((Array.isArray(DEFAULT_LABOR_DEFINITIONS) ? DEFAULT_LABOR_DEFINITIONS : []).map((row)=> text(row && row.id)).filter(Boolean));
  function isDefaultLaborDefinitionId(id){ return DEFAULT_LABOR_DEFINITION_IDS.has(text(id)); }
  function isDefaultLaborDefinitionRow(row){ return !!(row && isDefaultLaborDefinitionId(row.id)); }
  function explicitEditRank(row){
    const src = row && typeof row === 'object' ? row : {};
    if(hasExplicitPriceEdit(src)) return 4;
    if(Number(src.price) > 0) return 3;
    if(src.active === false) return 2;
    return 0;
  }
  function mergeDefaultDefinitionGroup(def, group){
    const rows = Array.isArray(group) ? group.filter(Boolean) : [];
    const canonical = rows.find((row)=> text(row && row.id) === text(def && def.id)) || null;
    const preferred = rows.slice().sort((a,b)=>{
      const scoreA = explicitEditRank(a) + (text(a && a.id) === text(def && def.id) ? 0.5 : 0);
      const scoreB = explicitEditRank(b) + (text(b && b.id) === text(def && def.id) ? 0.5 : 0);
      return scoreB - scoreA;
    })[0] || canonical || def || {};
    const userEdited = rows.some(row=>{
      const unchangedFactoryPrice=row===canonical&&row.starterPrice===true&&Number(row.price)===Number(def.price);
      return hasExplicitPriceEdit(row)||row.active===false||Number(row.price)>0&&!unchangedFactoryPrice;
    });
    const editedAt = rows.map((row)=> text(row && (row.priceUserEditedAt || row.userEditedAt))).filter(Boolean).sort().pop() || text(preferred && preferred.priceUserEditedAt || preferred && preferred.userEditedAt);
    const merged = Object.assign({}, def || {}, canonical || {}, preferred || {}, {
      id:text(def && def.id) || text(preferred && preferred.id),
      starterPrice:userEdited ? false : ((preferred && preferred.starterPrice === true) || (canonical && canonical.starterPrice === true) || (def && def.starterPrice === true)),
      priceUserEditedAt:userEdited ? (editedAt || text(preferred && preferred.priceUserEditedAt || preferred && preferred.userEditedAt) || new Date().toISOString()) : '',
    });
    // An edited historical row must retain its own duration semantics.
    if(def?.customTime===true&&!Object.hasOwn(preferred,'customTime'))delete merged.customTime;
    // Only the exact approved factory upgrade may add the fuel binding to an old row.
    // An absent field on the chosen historical record means manual pricing, including zero.
    if(text(def && def.id)==='transport_distance_km'&&!Object.hasOwn(preferred,'unitPriceSource'))delete merged.unitPriceSource;
    return merged;
  }
  function consolidateDefaultDefinitionDuplicates(list){
    const rows = Array.isArray(list) ? list.slice() : [];
    const defaults = Array.isArray(DEFAULT_LABOR_DEFINITIONS) ? DEFAULT_LABOR_DEFINITIONS : [];
    if(!rows.length || !defaults.length) return rows;
    const used = new Set();
    const replacements = new Map();
    defaults.forEach((def)=>{
      const defId = text(def && def.id);
      const candidates = [];
      rows.forEach((row, idx)=>{
        if(used.has(idx)) return;
        const rowId = text(row && row.id);
        if(defId && rowId === defId) candidates.push({ row, idx });
      });
      if(!candidates.length) return;
      candidates.forEach((item)=> used.add(item.idx));
      const firstIdx = candidates.reduce((min, item)=> Math.min(min, item.idx), rows.length);
      replacements.set(firstIdx, mergeDefaultDefinitionGroup(def, candidates.map((item)=> item.row)));
    });
    const out = [];
    rows.forEach((row, idx)=>{
      if(replacements.has(idx)) out.push(replacements.get(idx));
      if(used.has(idx)) return;
      out.push(row);
    });
    replacements.forEach((row, idx)=>{ if(idx >= rows.length) out.push(row); });
    return out;
  }

  function normalizeRateCode(value){
    return text(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function isValidRateCode(value){
    const raw = text(value);
    return !!raw && raw === normalizeRateCode(raw) && /^[a-z0-9_]+$/.test(raw);
  }
  function isHourlyRateDefinition(row){
    const src = row && typeof row === 'object' ? row : {};
    return src.isHourlyRate === true || text(src.category).toLowerCase() === 'stawki godzinowe' || !!text(src.rateKey || src.rateCode);
  }
  function hourlyRateCodeFromRow(row){
    const src = row && typeof row === 'object' ? row : {};
    let code = normalizeRateCode(src.rateKey || src.rateCode || src.code || src.key || src.rateType);
    if(code) return code;
    const id = text(src.id);
    if(/^labor_rate_[a-z0-9_]+$/.test(id)) return normalizeRateCode(id.replace(/^labor_rate_/, ''));
    return '';
  }
  function normalizeRateProfile(row, fallbackCode){
    const src = row && typeof row === 'object' ? row : {};
    const code = normalizeRateCode(src.rateKey || src.rateCode || src.code || src.key || src.rateType || fallbackCode);
    const base = RATE_TYPES.find((entry)=> entry && entry.key === code) || null;
    const label = text(src.label || src.name) || (base ? base.label : code);
    return {
      code,
      key:code,
      rateKey:code,
      rateCode:code,
      rateType:code,
      id:text(src.id) || (code ? `labor_rate_${code}` : ''),
      label,
      name:text(src.name || src.label) || label,
      price:Math.max(0, num(src.price, base && base.price != null ? base.price : 0)),
      active:src.active !== false,
      system:src.systemRate === true || src.nonDeletable === true || src.system === true || src.isSystem === true || !!(base && base.system),
      systemRate:src.systemRate === true || src.nonDeletable === true || !!(base && base.system),
      nonDeletable:src.nonDeletable === true || src.systemRate === true || !!(base && base.system),
      starterPrice:src.starterPrice === true,
      priceUserEditedAt:text(src.priceUserEditedAt || src.userEditedAt),
      note:text(src.note),
    };
  }
  function hasExplicitPriceEdit(row){
    const src = row && typeof row === 'object' ? row : {};
    return src.starterPrice === false || !!text(src.priceUserEditedAt || src.userEditedAt);
  }
  function defaultHourlyRateForCode(code){
    const key = normalizeRateCode(code);
    return DEFAULT_HOURLY_RATES.find((row)=> normalizeRateCode(row && (row.rateKey || row.rateCode || row.rateType)) === key) || null;
  }
  function dedupeHourlyRateDefinitions(list){
    const input = Array.isArray(list) ? list : [];
    const normalRows = [];
    const groups = new Map();
    const order = [];
    input.forEach((row)=>{
      if(!isHourlyRateDefinition(row)){ normalRows.push(row); return; }
      const code = hourlyRateCodeFromRow(row);
      if(!code){ normalRows.push(row); return; }
      if(!groups.has(code)){ groups.set(code, []); order.push(code); }
      groups.get(code).push(row);
    });
    const mergedHourly = [];
    order.forEach((code)=>{
      const rows = groups.get(code) || [];
      const canonicalId = `labor_rate_${code}`;
      const base = defaultHourlyRateForCode(code);
      const canonical = rows.find((row)=> text(row && row.id) === canonicalId) || null;
      if(base){
        const editedCanonical = canonical && hasExplicitPriceEdit(canonical);
        const singleLegacy = !canonical && rows.length === 1 && hasExplicitPriceEdit(rows[0]);
        const source = canonical || (singleLegacy ? rows[0] : null) || {};
        const keepUserPrice = !!(editedCanonical || singleLegacy);
        mergedHourly.push(Object.assign({}, base, source, {
          id:canonicalId,
          category:'Stawki godzinowe',
          rateKey:code,
          rateCode:code,
          rateType:code,
          price:keepUserPrice ? Math.max(0, num(source.price, base.price)) : Math.max(0, num(base.price, 0)),
          systemRate:true,
          nonDeletable:true,
          starterPrice:keepUserPrice ? false : true,
          priceUserEditedAt:keepUserPrice ? text(source.priceUserEditedAt || source.userEditedAt) : '',
        }));
        return;
      }
      const preferred = rows.find(hasExplicitPriceEdit) || rows[rows.length - 1] || rows[0] || {};
      mergedHourly.push(Object.assign({}, preferred, {
        id:text(preferred.id) || canonicalId,
        category:'Stawki godzinowe',
        rateKey:code,
        rateCode:code,
        rateType:code,
        nonDeletable:true,
      }));
    });
    return mergedHourly.concat(normalRows);
  }
  function buildRateProfiles(list, selectedCode){
    const selected = normalizeRateCode(selectedCode);
    const order = [];
    const byCode = new Map();
    RATE_TYPES.forEach((row)=>{
      const item = normalizeRateProfile({ rateKey:row.key, name:row.label, label:row.label, price:row.price, active:true, systemRate:row.system === true, nonDeletable:row.system === true, id:`labor_rate_${row.key}`, starterPrice:true });
      if(item.code){ byCode.set(item.code, item); order.push(item.code); }
    });
    (Array.isArray(list) ? list : []).forEach((row)=>{
      if(!isHourlyRateDefinition(row)) return;
      const item = normalizeRateProfile(row);
      if(!item.code) return;
      const prev = byCode.get(item.code);
      const next = prev ? Object.assign({}, prev, item, { code:prev.code, key:prev.code, rateKey:prev.code, rateCode:prev.code, rateType:prev.code, system:prev.system || item.system, systemRate:prev.systemRate || item.systemRate, nonDeletable:prev.nonDeletable || item.nonDeletable }) : item;
      byCode.set(item.code, next);
      if(!order.includes(item.code)) order.push(item.code);
    });
    if(selected && !byCode.has(selected)){
      const item = normalizeRateProfile({ rateKey:selected, name:selected, active:false });
      byCode.set(selected, item);
      order.push(selected);
    }
    return order.map((code)=> byCode.get(code)).filter((row)=> row && row.code);
  }
  function findRateProfile(list, code){
    const key = normalizeRateCode(code);
    return buildRateProfiles(list, key).find((row)=> row.code === key) || null;
  }
  function rateProfileOptions(list, selectedCode){
    const selected = normalizeRateCode(selectedCode);
    return buildRateProfiles(list, selected)
      .filter((row)=> row.active !== false || row.code === selected)
      .map((row)=> ({ value:row.code, label:`${row.label || row.name || row.code}${row.price > 0 ? ' — ' + Number(row.price).toFixed(2) + ' zł/h' : ''}`, description:row.note || '' }));
  }
  function validateRateProfile(row, existingList, opts){
    const cfg = opts && typeof opts === 'object' ? opts : {};
    const src = row && typeof row === 'object' ? row : {};
    const rawCode = text(src.rateKey || src.rateCode || src.code || src.key || '');
    const oldCode = normalizeRateCode(cfg.oldCode || src.oldCode);
    const item = normalizeRateProfile(src);
    if(!rawCode) return { ok:false, code:'required', message:'Kod techniczny stawki godzinowej jest wymagany.' };
    if(!isValidRateCode(rawCode)) return { ok:false, code:'format', message:'Kod techniczny stawki może mieć tylko małe litery, cyfry i podkreślenia, bez spacji i polskich znaków.' };
    if(oldCode && item.code !== oldCode) return { ok:false, code:'immutable', message:'Nie można zmienić kodu technicznego istniejącej stawki godzinowej. Utwórz nową stawkę i wyłącz starą.' };
    const duplicate = (Array.isArray(existingList) ? existingList : []).filter(isHourlyRateDefinition).map((entry)=> normalizeRateProfile(entry)).find((entry)=> entry.code === item.code && (!oldCode || entry.code !== oldCode));
    if(duplicate) return { ok:false, code:'duplicate', message:'Taki kod techniczny stawki godzinowej już istnieje.' };
    if(!item.label) return { ok:false, code:'label', message:'Nazwa przyjazna stawki godzinowej jest wymagana.' };
    if(!(item.price > 0)) return { ok:false, code:'price', message:'Kwota stawki godzinowej musi być większa od zera.' };
    return { ok:true, item };
  }

  function isClose(value, target){ return Math.abs((Number(value) || 0) - target) < 0.000001; }
  function normalizeLegacyFortyFiveMinutes(value){
    return num(value, 0);
  }
  function clampTimeBlock(value){
    const n = normalizeLegacyFortyFiveMinutes(value);
    if(isClose(n, 1 / 60)) return 1 / 60;
    if(isClose(n, 1 / 12)) return 1 / 12;
    if(isClose(n, 0.25)) return 0.25;
    if(isClose(n, 0.5)) return 0.5;
    // Compatibility for persisted durations; this is not a new planning option.
    if(isClose(n, 0.75)) return 0.75;
    if(isClose(n, 1)) return 1;
    return 0;
  }
  function formatHoursAsMinutes(value){
    const n = Math.max(0, Number(value) || 0);
    if(!(n > 0)) return 'Brak';
    const minutes = Math.round(n * 60);
    return minutes + ' min';
  }
  function parseDurationHours(value){
    const raw = text(value).toLowerCase();
    if(!raw) return 0;
    if(/min|minute|minut/.test(raw)){
      const minutes = num(raw.replace(/[^0-9,.-]+/g, ''), 0);
      return Math.max(0, minutes / 60);
    }
    return Math.max(0, num(raw, 0));
  }
  function hoursFromGross(amount,rate){
    const gross=Number(amount),hourly=Number(rate);
    return amount!==''&&Number.isFinite(gross)&&gross>0&&Number.isFinite(hourly)&&hourly>0 ? gross/hourly : null;
  }
  function normalizeMode(value, allowed, fallback){
    const raw = text(value) || fallback;
    return allowed.some((row)=> row.key === raw) ? raw : fallback;
  }
  function normalizeQuantitySource(value){
    const raw = text(value);
    return /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/.test(raw) ? raw : '';
  }
  function inferQuantitySource(src){
    return normalizeQuantitySource(src && src.quantitySource);
  }

  function conditionSourceOptions(selectedCode){
    const api = FC.workQuantitySources || {};
    try{ if(typeof api.conditionOptions === 'function') return api.conditionOptions(selectedCode); }catch(_){ }
    return [{ value:'', label:'Wybierz wartość warunku', description:'' }];
  }

  function quantitySourceOptions(selectedCode){
    const api = FC.workQuantitySources || {};
    try{ if(typeof api.quantityOptions === 'function') return api.quantityOptions(selectedCode); }catch(_){ }
    const selected = normalizeQuantitySource(selectedCode);
    const out = [{ value:'', label:'Brak przypisanego źródła', description:'' }];
    try{
      (typeof api.list === 'function' ? api.list() : []).forEach((row)=>{
        if(!row || !row.code || row.status === 'planned' || row.unit === 'tekst') return;
        out.push({ value:row.code, label:`${row.label || row.code} — ${row.code}`, description:row.calculation || '' });
      });
    }catch(_){ }
    if(selected && !out.some((row)=> row.value === selected)) out.push({ value:selected, label:selected, description:'Zapisane wcześniej źródło ilości.' });
    return out;
  }

  function normalizeCondition(row){
    const src = row && typeof row === 'object' ? row : {};
    const source = normalizeQuantitySource(src.source || src.code || src.quantitySource);
    const operator = text(src.operator || 'range') === 'range' ? 'range' : '';
    if(!source || !operator) return null;
    const hasMin = src.min !== undefined && src.min !== null && text(src.min) !== '';
    const hasMax = src.max !== undefined && src.max !== null && text(src.max) !== '';
    if(!hasMin && !hasMax) return null;
    const min = hasMin ? num(src.min, null) : null;
    const max = hasMax ? num(src.max, null) : null;
    if(hasMin && min == null) return null;
    if(hasMax && max == null) return null;
    return {
      source,
      operator:'range',
      min:min == null ? null : min,
      max:max == null ? null : max,
    };
  }

  function normalizeConditions(rows){
    return (Array.isArray(rows) ? rows : []).map(normalizeCondition).filter(Boolean);
  }

  function conditionLabel(condition){
    const row = normalizeCondition(condition);
    if(!row) return '';
    let sourceLabel = row.source;
    try{
      const api = FC.workQuantitySources || {};
      const src = api && typeof api.find === 'function' ? api.find(row.source) : null;
      if(src && src.label) sourceLabel = `${src.label} (${row.source})`;
    }catch(_){ }
    const minText = row.min == null ? 'bez dolnej granicy' : `od ${row.min}`;
    const maxText = row.max == null ? 'bez górnej granicy' : `do ${row.max}`;
    return `${sourceLabel}: ${minText}, ${maxText}`;
  }

  function conditionsToText(rows){
    return (Array.isArray(rows) ? rows : []).map(conditionLabel).filter(Boolean).join(' AND ');
  }
  function normalizeTier(row){
    const src = row && typeof row === 'object' ? row : {};
    const min = src.min==null ? 0 : num(src.min,-1);
    const max = src.max==null ? 0 : num(src.max,-1);
    const hours = Math.max(0, normalizeLegacyFortyFiveMinutes(src.hours));
    const price = Math.max(0, num(src.price, 0));
    return { min, max, hours, price };
  }
  function normalizeTiers(rows){
    return (Array.isArray(rows) ? rows : []).map(normalizeTier).sort((a,b)=>a.min-b.min);
  }
  function validTiers(rows){
    const tiers=normalizeTiers(rows);
    if(!tiers.length||![0,1].includes(tiers[0].min))return false;
    return tiers.every((row,index)=>{
      const previous=tiers[index-1],last=index===tiers.length-1;
      if(row.min<0||row.max<0||(!row.max&&!last)||(row.max>0&&row.max<row.min))return false;
      if(!previous)return true;
      return (!row.max||row.max>previous.max)&&(row.min===previous.max||Number.isInteger(row.min)&&row.min===previous.max+1);
    });
  }
  function parseTierText(value){
    const raw = text(value);
    if(!raw) return [];
    return raw.split(/[;\n]+/).map((chunk)=>{
      const part = text(chunk);
      if(!part) return null;
      const format=part.match(/^(\d+(?:[.,]\d+)?)\s*(?:(\+)\s*|[-–]\s*(\d+(?:[.,]\d+)?)\s*)?=\s*(\d.*)$/);
      const hours=format?normalizeLegacyFortyFiveMinutes(parseDurationHours(format[4])):0;
      if(!format||!(hours>0))return {min:-1,max:-1,hours:0,price:0};
      const min=num(format[1],-1),max=format[2]?0:num(format[3]??format[1],-1);
      return {min,max,hours,price:0};
    }).filter(Boolean);
  }
  function tiersToText(rows){
    return normalizeTiers(rows).map((row,index,tiers)=>
      `${row.max&&index<tiers.length-1?row.min+'-'+row.max:row.min+'+'}=${row.hours > 0 ? formatHoursAsMinutes(row.hours) : Number(row.price || 0)}`).join(';');
  }
  function parseVolumeTierText(value){ return parseTierText(value); }
  function volumeTiersToText(rows){ return tiersToText(rows); }


  function isPricingMode(value){
    const key = text(value);
    return !!key && PRICING_MODES.some((row)=> row && row.key === key);
  }
  function inferPricingMode(src, quantityMode, price){
    const explicit = text(src && src.pricingMode);
    if(isPricingMode(explicit)) return explicit;
    const id = text(src && src.id);
    const category = text(src && src.category).toLowerCase();
    const qSource = text(src && src.quantitySource);
    const startPrice = Math.max(0, num(src && (src.startPrice != null ? src.startPrice : src.basePrice), 0));
    if(id === 'transport_distance_km' || qSource === 'transport.distance_km' || category === 'transport') return startPrice > 0 ? 'startPlusUnit' : (qSource ? 'perUnit' : 'fixed');
    if(Number(src && src.volumePricePerM3) > 0 || Number(src && src.volumeTimePerM3) > 0 || (text(src && src.volumeTimeMode) && text(src && src.volumeTimeMode) !== 'none')) return 'advanced';
    if(quantityMode === 'tiers') return 'timeTiers';
    if(quantityMode === 'startStep') return 'timeStartStep';
    if(Number(src && src.timeBlockHours) > 0) return 'time';
    if(qSource && price > 0) return 'perUnit';
    return 'fixed';
  }
  function pricingModeToQuantityMode(pricingMode, existing){
    if(pricingMode === 'timeTiers') return 'tiers';
    if(pricingMode === 'timeStartStep') return 'startStep';
    if(pricingMode === 'time' || pricingMode === 'perUnit' || pricingMode === 'startPlusUnit') return 'linear';
    if(pricingMode === 'advanced') return normalizeMode(existing, QUANTITY_MODES, 'none');
    return 'none';
  }
  function normalizeDefinition(row){
    const src = row && typeof row === 'object' ? row : {};
    const isHourly = isHourlyRateDefinition(src);
    const rateKey = normalizeRateCode(src.rateKey || src.rateCode);
    const rawRateType = normalizeRateCode(src.rateType || (isHourly ? rateKey : ''));
    const rateType = rawRateType || 'workshop';
    const rawQuantityMode = normalizeMode(src.quantityMode, QUANTITY_MODES, 'none');
    const price = Math.max(0, num(src.price, 0));
    const pricingMode = isHourly ? 'fixed' : inferPricingMode(src, rawQuantityMode, price);
    const quantityMode = isHourly ? 'none' : pricingModeToQuantityMode(pricingMode, rawQuantityMode);
    const volumeTimeMode = pricingMode === 'advanced' ? (text(src.volumeTimeMode) === 'perM3' ? 'perM3' : (text(src.volumeTimeMode) === 'tiers' ? 'tiers' : 'none')) : 'none';
    const volumePricePerM3 = (!isHourly && pricingMode === 'advanced' && volumeTimeMode === 'none') ? Math.max(0, num(src.volumePricePerM3, 0)) : 0;
    const conditions = isHourly ? [] : normalizeConditions(src.conditions);
    return {
      id:text(src.id) || uid('labor'),
      category:text(src.category) || (isHourly ? 'Stawki godzinowe' : 'Inne'),
      name:text(src.name),
      price,
      pricingMode,
      ...(Object.hasOwn(src,'automationMode') ? {automationMode:isFactoryAutomaticDefinition(src)?'automatic':src.automationMode==='automatic'?'automatic':'manual'} : {}),
      startPrice:isHourly ? 0 : Math.max(0, num(src.startPrice != null ? src.startPrice : src.basePrice, 0)),
      includedQty:isHourly ? 0 : Math.max(0, num(src.includedQty != null ? src.includedQty : src.startIncludedQty, 0)),
      ...(Object.hasOwn(src,'billingScope')?{billingScope:['room','quote','day'].includes(src.billingScope)?src.billingScope:'standard'}:{}),
      ...(Object.hasOwn(src,'dailyStages')?{dailyStages:['workshop','assembly','both'].includes(src.dailyStages)?src.dailyStages:'both'}:{}),
      ...(!isHourly&&['workshop','assembly','helper'].includes(src.workStage)?{workStage:src.workStage}:{}),
      ...Object.fromEntries(['minimumLevels','liftLevels','disassemblyWeightKg','breakAfterHours','workdayHours'].filter(key=>Object.hasOwn(src,key)).map(key=>[key,Math.max(0,num(src[key],0))])),
      ...(Object.hasOwn(src,'unitPriceSource')?{unitPriceSource:src.unitPriceSource==='fuel'?'fuel':'manual'}:{}),
      ...(Object.hasOwn(src,'supplierCutPurchaseGross')?{supplierCutPurchaseGross:src.supplierCutPurchaseGross===''?'':Math.max(0,num(src.supplierCutPurchaseGross,0))}:{}),
      ...(Object.hasOwn(src,'supplierCutPurchaseVat')?{supplierCutPurchaseVat:src.supplierCutPurchaseVat===''?'':Math.max(0,Math.min(100,num(src.supplierCutPurchaseVat,23)))}:{}),
      ...(num(src.cartridgeCoverageM,0)>0?{cartridgeCoverageM:num(src.cartridgeCoverageM,0)}:{}),
      usage:normalizeMode(src.usage, USAGE_TYPES, 'universal'),
      rateKey:isHourly ? (rateKey || rateType) : rateKey,
      rateCode:isHourly ? (rateKey || rateType) : rateKey,
      isHourlyRate:!!isHourly,
      systemRate:src.systemRate === true,
      nonDeletable:src.nonDeletable === true,
      rateType,
      timeBlockHours:isHourly ? 0 : (text(src.id)==='labor_daily_break'||pricingMode==='time'&&src.customTime===true ? Math.max(0,num(src.timeBlockHours,0)) : clampTimeBlock(src.timeBlockHours)),
      ...(pricingMode==='time'&&src.customTime===true?{customTime:true}:{}),
      ...(pricingMode==='time'&&src.billTime===false?{billTime:false}:{}),
      defaultMultiplier:isHourly || src.defaultMultiplier == null || text(src.defaultMultiplier) === '' ? 1 : Math.max(0, num(src.defaultMultiplier, 1)),
      quantityMode:isHourly ? 'none' : quantityMode,
      quantitySource:isHourly ? '' : inferQuantitySource(src),
      conditions,
      quantityTiers:isHourly ? [] : normalizeTiers(src.quantityTiers),
      startHours:isHourly ? 0 : clampTimeBlock(src.startHours),
      startQty:isHourly || src.startQty == null || text(src.startQty) === '' ? 1 : Math.max(0, Math.floor(num(src.startQty, 1))),
      stepEveryQty:isHourly ? 1 : Math.max(1, Math.floor(num(src.stepEveryQty, 1))),
      stepHours:isHourly ? 0 : clampTimeBlock(src.stepHours),
      volumePricePerM3:isHourly ? 0 : volumePricePerM3,
      volumeTimeMode:isHourly ? 'none' : volumeTimeMode,
      volumeTimePerM3:isHourly ? 0 : Math.max(0, num(src.volumeTimePerM3, 0)),
      volumeTimeTiers:isHourly ? [] : normalizeTiers(src.volumeTimeTiers),
      fixedPrice:isHourly ? 0 : Math.max(0, num(src.fixedPrice != null ? src.fixedPrice : (['fixed','advanced'].includes(pricingMode) ? price : 0), 0)),
      active:src.active !== false,
      internalOnly:isHourly ? false : src.internalOnly === true,
      note:text(src.note),
      starterPrice:src.starterPrice === true,
      priceUserEditedAt:text(src.priceUserEditedAt || src.userEditedAt),
    };
  }
  // Approved factory corrections. Equality includes every normalized field and editing marker.
  // Unknown fields also refuse an upgrade; existing offers are never read or rewritten here.
  function applyApprovedFactoryRules(rows){
    const sink=DEFAULT_LABOR_DEFINITIONS.find(row=>row.id==='realization_sink');
    const silicone=DEFAULT_LABOR_DEFINITIONS.find(row=>row.id==='realization_silicone');
    const {customTime:unused, ...oldUnderSink} = DEFAULT_LABOR_DEFINITIONS.find(row=>row.id==='realization_sink_under');
    const {customTime:oldTime, ...partition} = DEFAULT_LABOR_DEFINITIONS.find(row=>row.id==='labor_vertical_partition_long');
    const previous=[{...partition,timeBlockHours:0.5,defaultMultiplier:1.25},{...oldUnderSink,timeBlockHours:1,defaultMultiplier:2},{...sink,timeBlockHours:0.5},{...silicone,timeBlockHours:0.5},...DEFAULT_LABOR_DEFINITIONS
      .filter(row=>['realization_read_cut','realization_own_cut'].includes(row.id)).map(row=>({...row,rateType:'specialist'})),
{ id:'labor_carrying_cabinet', category:'Transport i logistyka', name:'Wnoszenie korpusu / elementów', price:0, usage:'universal', rateType:'helper', quantitySource:'carrying.floor_units', pricingMode:'timeStartStep', quantityMode:'startStep', startHours:0.25, startQty:1, stepEveryQty:1, stepHours:0.0833333333, active:true, internalOnly:true, starterPrice:true, note:'Automat wnoszenia. Program liczy: 15 min startu + 5 min za każdy poziom; dla całego korpusu mnoży przez liczbę pomocników, a po rozkręceniu przez liczbę dużych elementów niewchodzących do windy.' },
{ id:'labor_carrying_disassembly', category:'Transport i logistyka', name:'Rozkręcenie i ponowne skręcenie korpusu', price:0, usage:'universal', rateType:'assembly', quantitySource:'carrying.requires_disassembly', timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat uruchamiany tylko gdy korpus jest za ciężki do wnoszenia po schodach w całości. Po rozkręceniu program sprawdza duże elementy i dolicza po schodach tylko te, które nie weszły do windy. Czas startowy: 1 h stawki montażowej.' },
{ id:'transport_distance_km', category:'Transport', name:'Transport do klienta', price:0, usage:'project', rateType:'assembly', quantitySource:'transport.distance_km', quantityMode:'linear', pricingMode:'startPlusUnit', startPrice:0, includedQty:0, active:true, internalOnly:false, starterPrice:true, note:'Kwota startowa + cena za 1 km. Ilość kilometrów wynika z Inwestora i ustawień firmy w trybiku.' },
{id:'labor_daily_break',category:'Organizacja pracy',name:'Przerwa',price:0,usage:'universal',rateType:'workshop',billingScope:'day',dailyStages:'both',quantitySource:'',pricingMode:'time',quantityMode:'linear',timeBlockHours:0.5,active:true,internalOnly:true,starterPrice:true,note:'30 minut raz na dzień pracy, także montażowy, według aktualnej stawki warsztatowej. Czas wchodzi do dostępności dnia przez zwykłą regułę codzienną.'}];
    const stable=value=>JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))));
    return rows.map(row=>{
      if((row.starterPrice!==true && row.id!=='labor_vertical_partition_long')||row.priceUserEditedAt||row.userEditedAt)return row;
      const old=previous.find(value=>value.id===row.id);
      if(!old)return row;
      const normalized=normalizeDefinition(row),before=normalizeDefinition(old);
      if(Object.keys(row).some(key=>!Object.hasOwn(before,key))||stable(normalized)!==stable(before))return row;
      const current=DEFAULT_LABOR_DEFINITIONS.find(value=>value.id===row.id);
      if(row.id==='realization_sink_under'||row.id==='labor_vertical_partition_long') return {...row,defaultMultiplier:1,timeBlockHours:current.timeBlockHours,customTime:true};
      const keys=['rateType','note','minimumLevels','liftLevels','disassemblyWeightKg','breakAfterHours','workdayHours','unitPriceSource',...(['realization_sink','realization_silicone'].includes(row.id)?['timeBlockHours']:[])];
      return {...row,...Object.fromEntries(keys.filter(key=>Object.hasOwn(current,key)).map(key=>[key,current[key]]))};
    });
  }
  function ensureDefaultDefinitions(list){
    const input = applyApprovedFactoryRules(Array.isArray(list) ? list.slice() : []).filter((row)=> !isLegacyAgdDefinition(row) && !isDeprecatedBodyLaborRow(row));
    const rows = dedupeHourlyRateDefinitions(consolidateDefaultDefinitionDuplicates(input));
    const seen = new Set(rows.map((row)=> text(row && row.id)).filter(Boolean));
    DEFAULT_HOURLY_RATES.concat(DEFAULT_LABOR_DEFINITIONS).forEach((row)=>{
      if(seen.has(row.id)) return;
      rows.push(clone(row));
      seen.add(row.id);
    });
    return dedupeHourlyRateDefinitions(consolidateDefaultDefinitionDuplicates(rows));
  }
  function getRateLabel(key){
    const found = RATE_TYPES.find((row)=> row.key === key);
    return found ? found.label : (key || 'Warsztatowa');
  }
  function getUsageLabel(key){
    const found = USAGE_TYPES.find((row)=> row.key === key);
    return found ? found.label : (key || 'Ręcznie');
  }
  function getQuantityModeLabel(key){
    const found = QUANTITY_MODES.find((row)=> row.key === key);
    return found ? found.label : (key || 'Bez ilości');
  }
  function getPricingModeLabel(key){
    const found = PRICING_MODES.find((row)=> row.key === key);
    return found ? found.label : (key || 'Kwota stała');
  }
  function buildHourlyRates(list){
    const rates = {};
    RATE_TYPES.forEach((row)=>{ if(row && row.key) rates[row.key] = Math.max(0, num(row.price, 0)); });
    buildRateProfiles(list).forEach((profile)=>{
      const key = normalizeRateCode(profile.code);
      if(!key) return;
      const price = Math.max(0, num(profile.price, 0));
      rates[key] = price;
    });
    return rates;
  }
  function findTierValue(rows, quantity, valueKey){
    const qty = Math.max(0, Number(quantity) || 0);
    if(!(qty > 0)) return 0;
    const tiers = normalizeTiers(rows);
    if(!validTiers(tiers))throw Object.assign(Error('Popraw w cenniku zakres progów tej czynności.'),
      {code:'LABOR_TIER_RANGE_INVALID',quoteValidation:true,title:'Nieprawidłowe progi robocizny'});
    // Older integer labels such as 1–2 and 3–5 keep their meaning at integers.
    // Positive fractions belong to the first tier whose upper bound covers them.
    const match = tiers.find((row,index)=>index===tiers.length-1||qty<=row.max);
    return match ? Math.max(0, Number(match[valueKey || 'hours']) || 0) : 0;
  }

  function computeQuantityHours(def, quantity){
    const qty = Math.max(0, Number(quantity) || 0);
    if(!(qty > 0)) return 0;
    if(def.quantityMode === 'linear') return Math.max(0, Number(def.timeBlockHours) || 0) * qty;
    if(def.quantityMode === 'tiers') return findTierValue(def.quantityTiers, qty, 'hours');
    if(def.quantityMode === 'startStep'){
      const startQty = Math.max(0, Math.floor(num(def.startQty, 1)));
      const start = Math.max(0, Number(def.startHours) || 0);
      const stepEvery = Math.max(1, Math.floor(Number(def.stepEveryQty) || 1));
      const stepHours = Math.max(0, Number(def.stepHours) || 0);
      const extraQty = Math.max(0, qty - startQty);
      return start + (Math.ceil(extraQty / stepEvery) * stepHours);
    }
    return Math.max(0, Number(def.timeBlockHours) || 0);
  }

  function computeVolumeTime(def, volumeM3){
    const v = Math.max(0, Number(volumeM3) || 0);
    if(!(v > 0)) return 0;
    if(def.volumeTimeMode === 'perM3') return v * Math.max(0, Number(def.volumeTimePerM3) || 0);
    if(def.volumeTimeMode === 'tiers') return findTierValue(def.volumeTimeTiers, v, 'hours');
    return 0;
  }

  function calculateDefinition(row, ctx){
    const def = normalizeDefinition(row);
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    const quantity = Math.max(0, num(c.quantity == null ? 1 : c.quantity, 0));
    const volumeM3 = Math.max(0, Number(c.volumeM3) || 0);
    const rates = c.hourlyRates && typeof c.hourlyRates === 'object' ? c.hourlyRates : {};
    const hourlyRate = Math.max(0, num(rates[def.rateType] == null ? c.hourlyRate : rates[def.rateType], 0));
    const mode = text(def.pricingMode) || 'fixed';
    const unitPrice = def.unitPriceSource==='fuel'&&Number.isFinite(c.vehiclePricePerKm)?c.vehiclePricePerKm:effectiveUnitPrice(def);
    const startPrice = Math.max(0, Number(def.startPrice) || 0);
    const includedQty = Math.max(0, Number(def.includedQty) || 0);

    if(quantity === 0){
      return { definition:def, quantity:0, volumeM3, hourlyRate, quantityHours:0, volumeHours:0, multiplier:1, pricedHours:0, laborPrice:0, volumePrice:0, fixedPrice:0, startPrice:0, unitPrice, includedQty, billableQty:0, total:0 };
    }

    if(mode === 'perUnit'){
      const total = quantity > 0 ? quantity * unitPrice : 0;
      return { definition:def, quantity, volumeM3, hourlyRate:0, quantityHours:0, volumeHours:0, multiplier:1, pricedHours:0, laborPrice:0, volumePrice:0, fixedPrice:0, startPrice:0, unitPrice, includedQty:0, billableQty:quantity, total };
    }
    if(mode === 'startPlusUnit'){
      const billableQty = quantity > 0 ? Math.max(0, quantity - includedQty) : 0;
      const total = quantity > 0 ? startPrice + (billableQty * unitPrice) : 0;
      return { definition:def, quantity, volumeM3, hourlyRate:0, quantityHours:0, volumeHours:0, multiplier:1, pricedHours:0, laborPrice:0, volumePrice:0, fixedPrice:startPrice, startPrice, unitPrice, includedQty, billableQty, total };
    }
    if(mode === 'fixed'){
      const fixedPrice = Math.max(0, Number(def.fixedPrice ?? def.price) || 0);
      return { definition:def, quantity, volumeM3, hourlyRate:0, quantityHours:0, volumeHours:0, multiplier:1, pricedHours:0, laborPrice:0, volumePrice:0, fixedPrice, startPrice:0, unitPrice:fixedPrice, includedQty:0, billableQty:quantity, total:fixedPrice };
    }

    const quantityHours = computeQuantityHours(def, quantity);
    const volumeHours = computeVolumeTime(def, volumeM3);
    const multiplier = Math.max(0, num(c.multiplier == null ? def.defaultMultiplier : c.multiplier, 1));
    const pricedHours = (quantityHours + volumeHours) * multiplier;
    const laborPrice = def.billTime===false ? 0 : pricedHours * hourlyRate;
    const volumePrice = volumeHours > 0 ? 0 : (volumeM3 * Math.max(0, Number(def.volumePricePerM3) || 0));
    const fixedPrice = mode === 'advanced' ? Math.max(0, Number(def.fixedPrice ?? def.price) || 0) : Math.max(0, Number(def.fixedPrice) || 0);
    const total = laborPrice + volumePrice + fixedPrice;
    return {
      definition: def,
      quantity,
      volumeM3,
      hourlyRate,
      quantityHours,
      volumeHours,
      multiplier,
      pricedHours,
      laborPrice,
      volumePrice,
      fixedPrice,
      startPrice:0,
      unitPrice:0,
      includedQty:0,
      billableQty:quantity,
      total,
    };
  }

  function effectiveUnitPrice(row){
    if(row.unitPriceSource !== 'fuel') return Math.max(0,num(row.price,0));
    const company=FC.companyProfile;
    // One visible binding; neither the quote nor the catalog keeps a derived copy.
    if(!company?.fuelPricePerKm)return 0;
    const profile=company.read(),kind=row.id==='realization_survey_km'?'survey':'delivery';
    return company.vehicleRate?.(profile,kind)?.gross??Math.max(0,num(company.fuelPricePerKm(profile),0));
  }
  function ruleParameters(row){
    const defaults={labor_carrying_cabinet:{minimumLevels:1,liftLevels:2},labor_carrying_disassembly:{disassemblyWeightKg:45},labor_daily_break:{breakAfterHours:4,workdayHours:8},
      realization_silicone:{cartridgeCoverageM:25},realization_cutout_seal:{cartridgeCoverageM:25/3}};
    return Object.fromEntries(Object.entries(defaults[row?.id]||{}).map(([key,value])=>[key,row[key]==null?value:Math.max(0,num(row[key],value))]));
  }
  // Factory automation is anchored to approved program IDs, never to editable fields.
  function isFactoryAutomaticDefinition(row){
    const id=text(row && row.id),known=(defs.DEFAULT_LABOR_DEFINITIONS || []).find(d=>text(d.id)===id);
    if(!known)return false;
    const replacements=defs.LABOR_REPLACEMENTS || {};
    return !!text(known.quantitySource)
      || ['room','quote','day'].includes(known.billingScope)
      || Object.prototype.hasOwnProperty.call(replacements,id)
      || Object.values(replacements).some(ids=>Array.isArray(ids)&&ids.includes(id));
  }
  function automationMode(row){
    if(isFactoryAutomaticDefinition(row))return 'factory';
    const mode=text(row && row.automationMode);
    if(mode==='manual'||mode==='automatic')return mode;
    return text(row && row.quantitySource)?'automatic':'manual'; // only legacy unmarked rows
  }
  function isAutomaticDefinition(row){return !!row && automationMode(row)!=='manual';}
  function isManualDefinition(row){return !!row && row.active!==false && row.isHourlyRate!==true && !isAutomaticDefinition(row);}
  function describeDefinition(row){
    const def = normalizeDefinition(row);
    if(def.isHourlyRate) return `${getRateLabel(def.rateKey || def.rateType)} • ${Number(def.price || 0).toFixed(2)} zł/h`;
    const parts = [];
    if(def.unitPriceSource==='fuel') parts.push('Cena z paliwa i mnożnika auta (Ustawienia → Transport i trasy)');
    const displayedPrice=effectiveUnitPrice(def);
    const replacements = defs.LABOR_REPLACEMENTS && defs.LABOR_REPLACEMENTS[def.id];
    if(replacements) parts.push('Starsza definicja operacji; bieżące naliczanie korzysta z odpowiednich automatów.');
    if(def.pricingMode) parts.push(getPricingModeLabel(def.pricingMode));
    if(def.quantitySource) parts.push(`ilość: ${def.quantitySource}`);
    if(def.conditions && def.conditions.length) parts.push(`warunki: ${conditionsToText(def.conditions)}`);
    if(def.pricingMode === 'perUnit') parts.push(`${displayedPrice.toFixed(2)} PLN/jedn.`);
    else if(def.pricingMode === 'startPlusUnit'){
      parts.push(`start ${Number(def.startPrice || 0).toFixed(2)} PLN`);
      if(Number(def.includedQty) > 0) parts.push(`w cenie ${Number(def.includedQty)} jedn.`);
      parts.push(`${displayedPrice.toFixed(2)} PLN/jedn.`);
    }else if(def.pricingMode === 'fixed') parts.push(`kwota ${(def.fixedPrice ?? def.price ?? 0).toFixed(2)} PLN`);
    else{
      if(def.timeBlockHours > 0) parts.push(`${formatHoursAsMinutes(def.timeBlockHours)} × ${getRateLabel(def.rateType)}`);
      if(def.quantityMode && def.quantityMode !== 'none') parts.push(getQuantityModeLabel(def.quantityMode));
      if(def.quantityMode === 'startStep') parts.push(`${formatHoursAsMinutes(def.startHours)} za pierwsze ${def.startQty} szt. + ${formatHoursAsMinutes(def.stepHours)} / rozpoczęte ${def.stepEveryQty} kolejne szt.; zero szt. = zero czasu`);
      if(def.volumePricePerM3 > 0) parts.push(`gabaryt ${def.volumePricePerM3} PLN/m³`);
      if(def.volumeTimeMode && def.volumeTimeMode !== 'none') parts.push(`gabarytoczas: ${def.volumeTimeMode === 'tiers' ? 'progi' : 'h/m³'}`);
      if(def.fixedPrice > 0) parts.push(`kwota stała ${def.fixedPrice.toFixed(2)} PLN`);
    }
    return parts.join(' • ') || `${Number(def.price || 0).toFixed(2)} PLN`;
  }

  FC.laborCatalog = {
    RATE_TYPES,
    USAGE_TYPES,
    QUANTITY_MODES,
    PRICING_MODES,
    DEFAULT_HOURLY_RATES,
    DEFAULT_LABOR_DEFINITIONS,
    normalizeDefinition,
    ensureDefaultDefinitions, applyApprovedFactoryRules,
    buildHourlyRates,
    calculateDefinition, effectiveUnitPrice, ruleParameters,
    describeDefinition,
    isAutomaticDefinition,
    isFactoryAutomaticDefinition, automationMode,
    isManualDefinition,
    parseTierText,
    validTiers,
    hoursFromGross,
    tiersToText,
    parseVolumeTierText,
    volumeTiersToText,
    getRateLabel,
    getUsageLabel,
    getQuantityModeLabel,
    getPricingModeLabel,
    normalizeQuantitySource,
    normalizeCondition,
    normalizeConditions,
    conditionLabel,
    conditionsToText,
    conditionSourceOptions,
    quantitySourceOptions,
    normalizeRateCode,
    isValidRateCode,
    isHourlyRateDefinition,
    normalizeRateProfile,
    formatHoursAsMinutes,
    buildRateProfiles,
    findRateProfile,
    rateProfileOptions,
    validateRateProfile,
    dedupeHourlyRateDefinitions,
    isDefaultLaborDefinitionId,
    isDefaultLaborDefinitionRow,
    _consolidateDefaultDefinitionDuplicates:consolidateDefaultDefinitionDuplicates,
    _isLegacyAgdDefinition:isLegacyAgdDefinition,
  };
})();
