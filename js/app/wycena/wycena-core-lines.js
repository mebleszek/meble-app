(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const utils = FC.wycenaCoreUtils;
  const catalog = FC.wycenaCoreCatalog;
  const source = FC.wycenaCoreSource;
  const offer = FC.wycenaCoreOffer;
  const selectionApi = FC.wycenaCoreSelection;
  let technicalRead = null;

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

  if(!(utils && catalog && source && offer && selectionApi)){
    retryWycenaCoreModule('wycenaCoreLines', 'FC.wycenaCoreUtils/Catalog/Source/Offer/Selection');
    return;
  }


  function resolvePreferredHardwareProducer(roomId, groupKey, fallback){
    try{
      const prefs = FC.roomPreferences;
      if(prefs && typeof prefs.resolveHardwareProducerPreference === 'function'){
        return String(prefs.resolveHardwareProducerPreference(FC.roomQuoteSources?.input(roomId)||roomId, groupKey, fallback) || '').trim();
      }
    }catch(_){ }
    return String(fallback || '').trim();
  }

  function hardwareGroupFromMaterial(rawMaterial){
    const raw = String(rawMaterial || '').replace(/^Okucia:\s*/i, '').trim().toLowerCase();
    if(/^zawiasy\b/.test(raw) || raw.indexOf('zawias') !== -1) return 'hinges';
    if(/^podnośniki\b|^podnosniki\b/.test(raw) || raw.indexOf('podnośnik') !== -1 || raw.indexOf('podnosnik') !== -1) return 'lifts';
    if(/^szuflady\b|^prowadnice\b/.test(raw) || raw.indexOf('prowadnic') !== -1 || raw.indexOf('szuflad') !== -1) return 'drawers';
    if(/^cargo\b/.test(raw) || raw.indexOf('cargo') !== -1) return 'cargo';
    return 'accessories';
  }

  function displayHardwareNameFromPreferences(rawMaterial, roomId){
    const raw = String(rawMaterial || '').trim();
    const name = raw.replace(/^Okucia:\s*/i, '').trim() || raw;
    const group = hardwareGroupFromMaterial(name);
    if(group === 'hinges'){
      const producer = resolvePreferredHardwareProducer(roomId, 'hinges', 'BLUM');
      return producer ? `zawiasy ${producer}` : name;
    }
    if(group === 'lifts'){
      const producer = resolvePreferredHardwareProducer(roomId, 'lifts', 'BLUM');
      return producer ? `podnośniki ${producer}` : name;
    }
    if(group === 'drawers'){
      const producer = resolvePreferredHardwareProducer(roomId, 'drawers', '');
      return producer ? `${name.replace(/\s+[A-ZŁŚŻŹĆŃÓĘĄÄÖÜÉÈÊ]+$/i, '').trim() || 'szuflady / prowadnice'} ${producer}` : name;
    }
    if(group === 'cargo'){
      const producer = resolvePreferredHardwareProducer(roomId, 'cargo', '');
      return producer ? `cargo ${producer}` : name;
    }
    return name;
  }

  function text(value){ return String(value == null ? '' : value).trim(); }
  function norm(value){
    return text(value).toLowerCase().replace(/ł/g, 'l').replace(/Ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  }
  function moneySource(item){
    const parts = [];
    if(text(item && item.priceSource)) parts.push(text(item.priceSource));
    if(text(item && item.priceUpdatedAt)) parts.push('cena z ' + text(item.priceUpdatedAt));
    return parts.join(' • ');
  }
  function hardwareItemLabel(item){
    const src = item || {};
    const parts = [text(src.manufacturer), text(src.name)].filter(Boolean);
    const name = parts.join(' — ') || text(src.name) || 'Okucie z katalogu';
    return text(src.symbol) ? `${name} (${text(src.symbol)})` : name;
  }
  function getCatalogStore(){
    try{
      if(FC.catalogStore && typeof FC.catalogStore === 'function') return FC.catalogStore();
      if(FC.catalogStore && typeof FC.catalogStore === 'object') return FC.catalogStore;
    }catch(_){ }
    return null;
  }
  function getAccessoryCatalogRows(){
    const store = getCatalogStore();
    try{ if(store && typeof store.getAccessories === 'function') return store.getAccessories(); }catch(_){ }
    try{ return Array.isArray(typeof accessories !== 'undefined' ? accessories : []) ? accessories : []; }catch(_){ return []; }
  }
  function getHardwareTechnicalDefinitions(){
    if(technicalRead) return technicalRead.definitions();
    const store = getCatalogStore();
    try{ if(store && typeof store.getHardwareTechnicalParams === 'function') return store.getHardwareTechnicalParams(); }catch(_){ }
    return FC.hardwareTechnicalParams && FC.hardwareTechnicalParams.DEFAULT_DEFINITIONS || [];
  }
  function normalizeCandidateItem(row, context){
    const src = row || {};context=context&&typeof context==='object'?context:null;
    try{
      if(FC.hardwareCatalog && typeof FC.hardwareCatalog.normalizeAccessory === 'function'){
        return FC.hardwareCatalog.normalizeAccessory(src, ()=> text(src.id) || 'quote_hw_candidate', context || {
          hardwareTechnicalParams:getHardwareTechnicalDefinitions(),
          hardwareSuppliers:[]
        },context?.describeTechnical);
      }
    }catch(_){ }
    return src;
  }
  function categoryMatches(itemCategory, reqCategory){
    const a = norm(itemCategory);
    const b = norm(reqCategory);
    if(!a || !b) return false;
    if(a === b) return true;
    if(b === 'zawiasy') return a.indexOf('zawias') !== -1;
    if(b.indexOf('szuflad') !== -1) return a.indexOf('szuflad') !== -1 || a.indexOf('prowadnic') !== -1;
    if(b.indexOf('podnosnik') !== -1) return a.indexOf('podnosnik') !== -1;
    if(b.indexOf('cargo') !== -1) return a.indexOf('cargo') !== -1;
    return false;
  }
  function requirementText(req){
    const r = req || {};
    const parts = [];
    if(text(r.label)) parts.push(text(r.label));
    if(text(r.ruleId)) parts.push('reguła: ' + text(r.ruleId));
    if(r.technical && text(r.technical.systemLabel)) parts.push('system: ' + text(r.technical.systemLabel));
    return parts.join(' • ');
  }
  function candidateNameFallbackScore(item, req){
    const n = norm([item && item.name, item && item.symbol, item && item.hardwareType].filter(Boolean).join(' '));
    const typeId = norm(req && req.typeId);
    let score = 0;
    if(req && req.kind === 'leg' && /\bnoz(?:ka|ki|ek)\b/.test(n)) score += 10;
    if(req && req.kind === 'hanger' && /zawieszk/.test(n)) score += 10;
    if(typeId.indexOf('110') !== -1 && n.indexOf('110') !== -1) score += 4;
    if(typeId.indexOf('155') !== -1 && n.indexOf('155') !== -1) score += 6;
    if(typeId.indexOf('170') !== -1 && n.indexOf('170') !== -1) score += 6;
    if(typeId.indexOf('parallel') !== -1 && (n.indexOf('rownolegl') !== -1 || n.indexOf('79b9550') !== -1)) score += 8;
    if(typeId.indexOf('fridge') !== -1 && (n.indexOf('lodow') !== -1 || n.indexOf('91k9550') !== -1)) score += 8;
    const label = norm(req && req.label);
    if(label.indexOf('nakladany') !== -1 && n.indexOf('naklad') !== -1) score += 2;
    if(label.indexOf('wpuszczany') !== -1 && n.indexOf('wpuszcz') !== -1) score += 2;
    if(label.indexOf('lodowkowy') !== -1 && n.indexOf('lodow') !== -1) score += 3;
    if(label.indexOf('narozny') !== -1 && (n.indexOf('naroz') !== -1 || n.indexOf('170') !== -1)) score += 3;
    const tech = req && req.technical && typeof req.technical === 'object' ? req.technical : {};
    const group = norm(req && req.hardwareGroup);
    if(group === 'drawers' || typeId.indexOf('drawer') !== -1 || typeId.indexOf('szuflad') !== -1){
      const systemKey = norm(tech.drawerSystemKey || '');
      const model = norm(tech.model || '');
      const manufacturer = norm(tech.manufacturer || tech.brand || '');
      if(manufacturer && n.indexOf(manufacturer) !== -1) score += 6;
      if(systemKey.indexOf('axis') !== -1 && n.indexOf('axis') !== -1) score += 10;
      if(systemKey.indexOf('tandembox') !== -1 && n.indexOf('tandembox') !== -1) score += 10;
      if(systemKey.indexOf('antaro') !== -1 && n.indexOf('antaro') !== -1) score += 6;
      if(model && n.indexOf(model.replace(/_/g, ' ')) !== -1) score += 8;
      if((systemKey.indexOf('box') !== -1 || systemKey.indexOf('runner') !== -1) && (n.indexOf('prowadnic') !== -1 || n.indexOf('movento') !== -1 || n.indexOf('tandem') !== -1)) score += 6;
    }
    return score;
  }

  function paramScalar(params, key){
    const raw = params && params[key];
    if(raw == null) return '';
    if(typeof raw === 'object'){
      if(raw.value != null) return raw.value;
      if(raw.from != null) return raw.from;
      if(raw.to != null) return raw.to;
    }
    return raw;
  }
  function paramFrom(params, key){
    const raw = params && params[key];
    if(raw && typeof raw === 'object') return raw.from != null ? raw.from : raw.value;
    return raw;
  }
  function paramTo(params, key){
    const raw = params && params[key];
    if(raw && typeof raw === 'object') return raw.to != null ? raw.to : '';
    return '';
  }
  function boolParam(params, key){
    const raw = paramScalar(params, key);
    if(raw === true) return true;
    if(raw === false) return false;
    const v = norm(raw);
    return ['1','true','tak','yes','y'].includes(v);
  }
  function numberParam(params, key){
    const n = Number(String(paramFrom(params, key) == null ? '' : paramFrom(params, key)).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  function normalizeKeyText(value){ return norm(value).replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hingeActualAngle(params){ return numberParam(params, 'kat_rzeczywisty') || numberParam(params, 'kat_otwarcia'); }
  function hingeAngleClass(params){ return text(paramScalar(params || {}, 'klasa_kata')); }
  function inferHingeAngleClass(params){
    const p = params || {};
    const overlay = normalizeKeyText(paramScalar(p, 'nalozenie'));
    const plate = normalizeKeyText(paramScalar(p, 'typ_prowadnika') || paramScalar(p, 'prowadnik')) || 'standardowy';
    const angle = hingeActualAngle(p);
    if(overlay === 'rownolegly wpuszczany') return 'równoległy wpuszczany 95°';
    if(overlay === 'lodowkowy nakladany') return 'lodówkowy 95°';
    if(overlay === 'nakladany' && (angle >= 165 || plate === 'specjalny')) return 'narożny 170°';
    if(angle >= 150 && angle < 165) return 'zerowy uskok 155°';
    if(angle >= 80 && angle <= 130) return 'standardowy 90–120°';
    if(angle >= 165) return 'narożny 170°';
    return '';
  }
  function normalizeTechnicalParamsForCompare(category, params){
    const src = params && typeof params === 'object' ? params : {};
    const tech = FC.hardwareTechnicalParams || null;
    if(technicalRead) return technicalRead.normalize(src,category||'Zawiasy');
    try{
      if(tech && typeof tech.normalizeParamValues === 'function') return tech.normalizeParamValues(src, getHardwareTechnicalDefinitions(), category || 'Zawiasy');
    }catch(_){ }
    const out = Object.assign({}, src);
    if(!out.kat_rzeczywisty && out.kat_otwarcia) out.kat_rzeczywisty = out.kat_otwarcia;
    if(!hingeAngleClass(out)){
      const inferred = inferHingeAngleClass(out);
      if(inferred) out.klasa_kata = { value:inferred };
    }
    return out;
  }
  function hingeParamSignature(params){
    const p = normalizeTechnicalParamsForCompare('Zawiasy', params || {});
    return [
      'nalozenie=' + normalizeKeyText(paramScalar(p, 'nalozenie')),
      'klasa_kata=' + normalizeKeyText(hingeAngleClass(p) || inferHingeAngleClass(p)),
      'kat_rzeczywisty=' + text(paramFrom(p, 'kat_rzeczywisty') || paramFrom(p, 'kat_otwarcia')),
      'hamulec=' + (boolParam(p, 'hamulec') ? '1' : '0'),
      'sprezyna=' + (boolParam(p, 'sprezyna') ? '1' : '0'),
      'typ_prowadnika=' + normalizeKeyText(paramScalar(p, 'typ_prowadnika') || paramScalar(p, 'prowadnik')),
      'forma_prowadnika=' + normalizeKeyText(paramScalar(p, 'forma_prowadnika'))
    ].join('|');
  }
  function canonicalHingeTypeIdFromParams(params){
    const p = normalizeTechnicalParamsForCompare('Zawiasy', params || {});
    const overlay = normalizeKeyText(paramScalar(p, 'nalozenie'));
    const cls = normalizeKeyText(hingeAngleClass(p) || inferHingeAngleClass(p));
    const plate = normalizeKeyText(paramScalar(p, 'typ_prowadnika') || paramScalar(p, 'prowadnik')) || 'standardowy';

    // Klasa funkcjonalna zawiasu. Hamulec i sprężyna są dalej porównywane
    // dynamicznie przez parametry `Użyj do porównania`, więc nie mogą decydować
    // o samej klasie 110/155/170/równoległy/lodówkowy.
    if(overlay === 'nakladany' && cls === 'standardowy 90 120' && plate === 'standardowy') return 'hinge_110_overlay';
    if(overlay === 'wpuszczany' && cls === 'standardowy 90 120' && plate === 'standardowy') return 'hinge_110_inset';
    if(overlay === 'nakladany' && cls === 'zerowy uskok 155' && plate === 'standardowy') return 'hinge_155_zero';
    if(overlay === 'nakladany' && cls === 'narozny 170' && plate === 'specjalny') return 'hinge_170_corner';
    if(overlay === 'rownolegly wpuszczany' && cls === 'rownolegly wpuszczany 95' && plate === 'specjalny') return 'hinge_parallel_inset';
    if(overlay === 'lodowkowy nakladany' && cls === 'lodowkowy 95' && (plate === 'lodowkowy' || plate === 'specjalny')) return 'hinge_fridge_overlay';
    return '';
  }
  function isCanonicalHingeTypeId(typeId){
    return ['hinge_110_overlay','hinge_110_inset','hinge_155_zero','hinge_170_corner','hinge_parallel_inset','hinge_fridge_overlay'].includes(text(typeId));
  }
  function hingeCandidateCompatibility(candidate, req){
    if(!(req && req.kind === 'hinge' && text(req.hardwareGroup) === 'hinges')) return { allowed:true, score:0, exact:false };
    const reqType = text(req && req.typeId);
    const reqParams = normalizeTechnicalParamsForCompare('Zawiasy', req && req.technicalParams && typeof req.technicalParams === 'object' ? req.technicalParams : {});
    const candParams = normalizeTechnicalParamsForCompare('Zawiasy', candidate && candidate.technicalParams && typeof candidate.technicalParams === 'object' ? candidate.technicalParams : {});
    const candType = canonicalHingeTypeIdFromParams(candParams);
    const reqTypeFromParams = canonicalHingeTypeIdFromParams(reqParams);
    const requiredType = isCanonicalHingeTypeId(reqType) ? reqType : reqTypeFromParams;

    if(requiredType && candType && candType !== requiredType){
      return { allowed:false, score:-1000, exact:false, reason:'functional-class-mismatch' };
    }

    if(reqType.indexOf('catalog_hinge_') === 0){
      const reqSig = hingeParamSignature(reqParams);
      const candSig = hingeParamSignature(candParams);
      if(reqSig && candSig && reqSig === candSig) return { allowed:true, score:70, exact:true };
      if(candSig) return { allowed:false, score:-1000, exact:false, reason:'catalog-signature-mismatch' };
    }

    const reqClass = normalizeKeyText(hingeAngleClass(reqParams) || inferHingeAngleClass(reqParams));
    const candClass = normalizeKeyText(hingeAngleClass(candParams) || inferHingeAngleClass(candParams));
    if(reqClass && candClass && reqClass !== candClass){
      return { allowed:false, score:-1000, exact:false, reason:'angle-class-mismatch' };
    }

    const reqAngle = hingeActualAngle(reqParams);
    const candAngle = hingeActualAngle(candParams);
    let angleScore = 0;
    let exact = false;
    if(reqAngle > 0 && candAngle > 0){
      const distance = Math.abs(reqAngle - candAngle);
      if(distance === 0){ angleScore += 30; exact = true; }
      else angleScore += Math.max(0, 20 - distance);
    }

    if(reqParams && candParams && hingeParamSignature(reqParams) === hingeParamSignature(candParams)) return { allowed:true, score:80 + angleScore, exact:true };
    return { allowed:true, score:angleScore, exact };
  }

  function technicalStatusForCandidate(item){
    if(technicalRead) return technicalRead.status(item);
    try{
      const api = FC.hardwareTechnicalParams || null;
      if(api && typeof api.evaluateItemTechnicalStatus === 'function') return api.evaluateItemTechnicalStatus(item || {}, getHardwareTechnicalDefinitions());
    }catch(_){ }
    return { ok:true, needsAttention:false, missing:[], code:'unknown' };
  }
  function isTechnicallyUsableCandidate(item, req){
    if(!(req && req.technicalParams && typeof req.technicalParams === 'object')) return true;
    const status = technicalStatusForCandidate(item);
    return !(status && status.needsAttention);
  }

  function itemTechnicalParams(item){ return item && item.technicalParams && typeof item.technicalParams === 'object' ? item.technicalParams : {}; }
  function itemRole(item){ return normalizeKeyText(paramScalar(itemTechnicalParams(item), 'rola_kompletu')); }
  function itemSystem(item){ return normalizeKeyText(paramScalar(itemTechnicalParams(item), 'system_kompatybilnosci')); }
  function hingeDriverTypeFrom(req, hingeItem){
    const reqParams = req && req.technicalParams && typeof req.technicalParams === 'object' ? req.technicalParams : {};
    const hingeParams = itemTechnicalParams(hingeItem);
    return normalizeKeyText(paramScalar(reqParams, 'typ_prowadnika') || paramScalar(reqParams, 'prowadnik') || paramScalar(hingeParams, 'typ_prowadnika') || paramScalar(hingeParams, 'prowadnik'));
  }
  function hingeDriverFormFrom(req, hingeItem){
    const reqParams = req && req.technicalParams && typeof req.technicalParams === 'object' ? req.technicalParams : {};
    const hingeParams = itemTechnicalParams(hingeItem);
    return normalizeKeyText(paramScalar(reqParams, 'forma_prowadnika') || paramScalar(hingeParams, 'forma_prowadnika'));
  }
  function hingeCoverage(item){ return normalizeKeyText(paramScalar(itemTechnicalParams(item), 'pokrycie_prowadnika')); }
  function isCompleteHingeSetItem(item){
    const role = itemRole(item);
    const coverage = hingeCoverage(item);
    if(role === 'komplet zawiasowy') return true;
    if(coverage === 'w komplecie') return true;
    if(role === 'zawias') return false;
    if(coverage === 'osobno') return false;
    return text(item && item.hardwareUnit) === 'kpl.';
  }
  function hingeItemNeedsMountingPlate(item, req){
    if(!(req && req.kind === 'hinge')) return false;
    if(isCompleteHingeSetItem(item)) return false;
    if(hingeCoverage(item) === 'bez prowadnika') return false;
    return true;
  }
  function isMountingPlateItem(item){
    const category = norm(item && (item.hardwareCategory || item.category));
    return category === 'prowadniki' || category.indexOf('prowadnik') !== -1 || itemRole(item) === 'prowadnik';
  }
  function findMountingPlateForHinge(hingeItem, req, catalogRows){
    const plate=FC.hardwareLiftCatalog?.plateRequirement(req);if(plate)return resolveHardwareRequirement(plate,'','',catalogRows);const system = itemSystem(hingeItem);
    const type = hingeDriverTypeFrom(req, hingeItem);
    const form = req.kitchenStraight?'prosty':hingeDriverFormFrom(req, hingeItem);
    const producer = norm(hingeItem && hingeItem.manufacturer);
    if(!producer || !system || !type) return { item:null, warning:'Nie można dobrać osobnego prowadnika: zawias nie ma producenta, systemu kompatybilności albo wymaganego typu prowadnika.' };
    const rows = (catalogRows || getAccessoryCatalogRows().map(normalizeCandidateItem)).filter((item)=>{
      if(!item || text(item.status) === 'inactive') return false;
      if(!isMountingPlateItem(item)) return false;
      if(!isTechnicallyUsableCandidate(item, { technicalParams:{ any:true } })) return false;
      if(norm(item.manufacturer) !== producer) return false;
      const params = itemTechnicalParams(item);
      if(normalizeKeyText(paramScalar(params, 'rola_kompletu')) && normalizeKeyText(paramScalar(params, 'rola_kompletu')) !== 'prowadnik') return false;
      if(normalizeKeyText(paramScalar(params, 'system_kompatybilnosci')) !== system) return false;
      if(normalizeKeyText(paramScalar(params, 'typ_prowadnika')) !== type) return false;
      if(form && normalizeKeyText(paramScalar(params, 'forma_prowadnika')) !== form) return false;
      return true;
    }).sort((a, b)=> (Number(a && a.price) || 0) - (Number(b && b.price) || 0));
    return rows.length ? { item:rows[0] } : { item:null, warning:'Nie znaleziono osobnego prowadnika zgodnego z producentem, systemem, typem i formą prowadnika.' };
  }
  function setPurchaseCost(row,item){
    if(item.symbol)row.sku=String(item.symbol);
    const gross=item.purchasePriceGross;
    if(gross==null || gross==='' || !Number.isFinite(Number(gross)))return;
    row.purchaseGrossTotal=row.qty*Number(gross);
    if(Number.isFinite(item.vatRate))row.purchaseVat=item.vatRate;
  }

  function addAccessoryMapRow(rows, cfg){
    const item = cfg && cfg.item;
    if(!item||item.sharedExpense===true)return null;
    const qty = Math.max(0, Number(cfg.qty == null ? 1 : cfg.qty) || 0);
    if(!(qty > 0)) return null;
    const req = cfg.req || null;
    const rl = text(cfg.roomLabel) || '—';
    const key = utils.slug([cfg.keyPrefix || 'accessory', item.id || item.symbol || item.name, text(req && req.typeId), text(req && req.doorId)].filter(Boolean).join('_'));
    const prev = rows.get(key) || {
      key,
      type:'accessory',
      name:hardwareItemLabel(item),
      qty:0,
      unitPrice:0,
      total:0,
      unit:text(item.hardwareUnit) || 'szt.',
      rooms:new Set(),
      warnings:[],
      noteParts:new Set(),
      hardwareRequirement:req || null,
      resolvedHardwareItemId:text(item.id),
      resolvedHardwareSymbol:text(item.symbol),
    };
    prev.qty += qty;
    prev.rooms.add(rl);
    setPurchaseCost(prev,item);
    prev.name = hardwareItemLabel(item);
    prev.unit = text(item.hardwareUnit) || prev.unit || 'szt.';
    prev.unitPrice = Number(item.price) || prev.unitPrice || 0;
    prev.starterPrice = !!(item.starterPrice === true && !String(item.priceUserEditedAt || '').trim());
    prev.priceUserEditedAt = String(item.priceUserEditedAt || '');
    prev.priceUpdatedAt = String(item.priceUpdatedAt || '');
    const src = moneySource(item);
    if(src) prev.noteParts.add(src);
    if(req) prev.noteParts.add('Wymaganie: ' + requirementText(req));
    if(cfg.note) prev.noteParts.add(text(cfg.note));
    if(!prev.unitPrice) prev.warnings.push('Akcesorium ma 0 zł — sprawdź cenę w katalogu okuć.');
    prev.calculation = cfg.calculation || 'Cena = ilość × cena do wyceny z katalogu okuć.';
    prev.total = prev.qty * prev.unitPrice;
    rows.set(key, prev);
    return prev;
  }

  function compareRequirementParams(candidate, req){
    const tech = FC.hardwareTechnicalParams || null;
    const definitions = getHardwareTechnicalDefinitions();
    const category = text(req && req.category) || text(candidate && candidate.hardwareCategory);
    const rawReqParams = req && req.technicalParams && typeof req.technicalParams === 'object' ? req.technicalParams : {};
    const rawCandParams = candidate && candidate.technicalParams && typeof candidate.technicalParams === 'object' ? candidate.technicalParams : {};
    const reqParams = normalizeTechnicalParamsForCompare(category, rawReqParams);
    const candParams = normalizeTechnicalParamsForCompare(category, rawCandParams);
    const fields = technicalRead ? technicalRead.fields(category) : tech && typeof tech.fieldsForCategory === 'function' ? tech.fieldsForCategory(definitions, category) : [];
    const checks = [];
    let score = 0;
    let required = 0;
    fields.filter((field)=> field && field.active !== false && field.keyFeature !== false && field.compareMode !== 'ignore').forEach((field)=>{
      const reqValue = reqParams[field.key];
      if(!reqValue) return;
      required += 1;
      const candValue = candParams[field.key];
      let ok = false;
      try{ ok = !!(tech && typeof tech.compareParam === 'function' ? tech.compareParam(field, reqValue, candValue) : false); }catch(_){ ok = false; }
      checks.push({ key:field.key, ok, hasCandidate:!!candValue });
      if(ok) score += 10;
      else if(candValue) score -= 12;
      else score -= 4;
    });
    return { score, required, checks, matched:checks.filter((row)=> row.ok).length };
  }
  function resolveHardwareRequirement(req, roomId, rawMaterial, catalogRows){
    const r = req && typeof req === 'object' ? req : null;
    const group = r && text(r.hardwareGroup) ? text(r.hardwareGroup) : hardwareGroupFromMaterial(rawMaterial);
    const preferredProducer = r?.kitchenProducer||resolvePreferredHardwareProducer(roomId, group, group === 'hinges' ? 'BLUM' : '');
    if(r?.drawerFit){
      const fit=r.drawerFit,book=FC.hardwareDrawerCatalog,all=catalogRows||getAccessoryCatalogRows().map(normalizeCandidateItem);
      const candidates=book?.candidates(all).filter(row=>row.productKind===fit.productKind&&row.family===fit.family&&row.motion===fit.motion)||[];
      let selected;
      if(fit.productKind==='runner')selected=candidates.find(row=>row.lengthMm===fit.lengthMm&&row.loadKg===fit.loadKg);
      else if(fit.selectedId){
        if(!fit.panelColor)throw selectionApi.createQuoteValidationError('drawer_material_unconfirmed','Wybierz kolor płyt szuflad','Nie potwierdzono koloru dna i tyłu16 mm.');
        selected=candidates.find(row=>row.id===fit.selectedId&&row.loadKg>=(fit.minLoadKg??0));
      }
      else{
        const result=FC.cabinetDrawerSelection.forFront({...fit,minLoadKg:Number(r.technical?.loadKg)||30,
          candidates:candidates.filter(row=>!row.maxDrawerWidthMm||fit.insideWidthMm<=row.maxDrawerWidthMm)});
        if(result.ok)selected=result.selected;
      }
      if(!selected)throw selectionApi.createQuoteValidationError('drawer_hardware_unresolved','Sprawdź dobór szuflady','Nie potwierdzono kompletnego zestawu dla wymiarów i sposobu otwierania: '+text(r.label));
      return resolveHardwareRequirement({...r,drawerFit:null,catalogItemId:selected.id,expectedManufacturer:selected.manufacturer,expectedSymbol:selected.sku,expectedUnit:'kpl.'},roomId,rawMaterial,all);
    }
    if(r && (r.catalogItemId||r.exactSymbol)){
      const rows=(catalogRows || getAccessoryCatalogRows().map(normalizeCandidateItem)).filter(item=>item && (r.catalogItemId
        ?text(item.id)===text(r.catalogItemId)
        :norm(item.manufacturer)===norm(r.expectedManufacturer)&&text(item.symbol)===text(r.expectedSymbol)
          &&item.active!==false&&!['inactive','hidden','archived'].includes(text(item.status))));
      if(r.sourceIssue||rows.length!==1||['inactive','hidden','archived'].includes(text(rows[0].status))||rows[0].active===false||norm(rows[0].manufacturer)!==norm(r.expectedManufacturer)||text(rows[0].symbol)!==text(r.expectedSymbol)||text(rows[0].hardwareUnit)!==text(r.expectedUnit)||!Number.isFinite(Number(rows[0].price))||Number(rows[0].price)<0||(Number(rows[0].price)===0&&!text(rows[0].priceUserEditedAt)))throw selectionApi.createQuoteValidationError('opening_hardware_unresolved','Sprawdź cennik okuć','Nie potwierdzono konkretnego okucia: '+text(r.label));
      return {item:rows[0],preferredProducer,requirement:r,directSourceId:true};
    }
    if(!r || r.kind === 'none' || r.kind === 'future'){
      return { item:null, preferredProducer, requirement:r, warning:r && r.kind === 'future' ? text(r.reason) : '' };
    }
    const allRows = (catalogRows || getAccessoryCatalogRows().map(normalizeCandidateItem)).filter((item)=>{
      if(!item || text(item.status) === 'inactive') return false;
      if(r.kind === 'leg' || r.kind === 'hanger'){
        const name = norm(item.name);
        return (r.kind === 'leg' ? /\bnoz(?:ka|ki|ek)\b/.test(name) : /zawieszk/.test(name)) && ['szt.','szt'].includes(text(item.hardwareUnit));
      }
      if(!categoryMatches(item.hardwareCategory || item.category, r.category || '')) return false;
      return true;
    });
    const directCandidates = findRequirementSourceCandidates(r, allRows, preferredProducer);
    function pickBestCandidate(rows, opts){
      const cfg = Object.assign({ direct:false }, opts || {});
      let best = null;
      (Array.isArray(rows) ? rows : []).forEach((item)=>{
        if(!isTechnicallyUsableCandidate(item, r)) return;
        const compat = hingeCandidateCompatibility(item, r);
        if(!compat.allowed) return;
        const param = compareRequirementParams(item, r);
        if(r && r.kind === 'hinge' && text(r.hardwareGroup) === 'hinges' && param.required > 0 && param.matched < param.required) return;
        const fallback = candidateNameFallbackScore(item, r);
        const priceBonus = Number(item && item.price) > 0 ? 2 : 0;
        const producerBonus = preferredProducer && norm(item.manufacturer) === norm(preferredProducer) ? 55 : 0;
        const directBonus = cfg.direct ? 8 : 0;
        const score = compat.score + param.score + fallback + priceBonus + producerBonus + directBonus;
        const record = { item, score, param, fallback, compat };
        if(!best || record.score > best.score) best = record;
      });
      return best;
    }
    const preferredRows = preferredProducer ? allRows.filter((item)=> norm(item.manufacturer) === norm(preferredProducer)) : [];
    const preferredBest = pickBestCandidate(preferredRows, { direct:false });
    if(preferredBest && (preferredBest.param.matched > 0 || preferredBest.fallback >= 4 || preferredBest.score > 0)){
      return { item:preferredBest.item, preferredProducer, requirement:r, score:preferredBest.score, preferredProducerMatch:true };
    }
    if(directCandidates && directCandidates.length){
      const directBest = pickBestCandidate(directCandidates, { direct:true });
      if(directBest) return { item:directBest.item, preferredProducer, requirement:r, score:directBest.score, directSourceId:true };
    }
    const best = pickBestCandidate(allRows, { direct:false });
    if(best && (best.param.matched > 0 || best.fallback >= 4 || best.score > 0)){
      return { item:best.item, preferredProducer, requirement:r, score:best.score };
    }
    return { item:null, preferredProducer, requirement:r, warning:'Nie znaleziono konkretnej pozycji katalogu spełniającej wymaganie techniczne.' };
  }


  function isHingeRequirement(req){
    return !!(req && req.kind === 'hinge' && text(req.hardwareGroup) === 'hinges');
  }

  function makeRequirementPart(req){
    const qty = Math.max(0, Math.round(Number(req && req.qty) || 0));
    if(!(qty > 0)) return null;
    const suffix = req && req.doorLabel ? ' — ' + text(req.doorLabel) : '';
    return {
      name:(text(req && req.label) || 'Komplet zawiasowy') + suffix,
      qty,
      a:0,
      b:0,
      dims:'—',
      material:'Okucia: komplet zawiasowy',
      hardwareRequirement:req || null,
      source:'centralHardwareRequirements'
    };
  }

  function collectCentralHingeRequirementParts(roomId, cabinet){
    const api = FC.cabinetHardwareRequirements;
    if(!(api && typeof api.getHingeRequirementsWithQty === 'function')) return null;
    try{
      const rows = api.getHingeRequirementsWithQty(FC.roomQuoteSources?.input(roomId)||roomId, cabinet) || [];
      return (Array.isArray(rows) ? rows : [])
        .filter((req)=> isHingeRequirement(req))
        .map(makeRequirementPart)
        .filter(Boolean);
    }catch(_){ return null; }
  }

  function accessoryCutlist(roomId,cabinet){
    if(!FC.cabinetCutlist?.getCabinetCutList)return [];
    const parts=FC.roomQuoteSources?.enabled()?FC.roomQuoteSources.cutlist(cabinet,roomId):FC.cabinetCutlist.getCabinetCutList(cabinet,roomId);
    return Array.isArray(parts)?parts:[];
  }

  // Inspect the same front geometry and SKU as the priced line. No priced result
  // or catalog view survives the preflight or crosses an asynchronous boundary.
  function validateHandles(selectedRooms){
    const handles=FC.cabinetHandles;
    if(!handles)return;
    const numbers=new Map(),issues=[],symbols=new Map();
    let catalog;
    for(const {roomId,roomLabel,cabinet} of source.selectedCabinets(selectedRooms)){
      const index=(numbers.get(roomId)||0)+1;
      numbers.set(roomId,index);
      if(FC.studioFurniture?.isCabinet(cabinet)||!handles.series(handles.openingCabinet(cabinet)?.openingSystem))continue;
      for(const part of accessoryCutlist(roomId,cabinet)){
        const req=part.hardwareRequirement;
        if(!req||req.kind!=='opening')continue;
        let code=req.fitIssue;
        if(!code&&req.exactSymbol){
          const symbol=text(req.expectedSymbol);
          if(!symbols.has(symbol)){
            catalog??=getAccessoryCatalogRows();
            symbols.set(symbol,catalog.filter(row=>text(row?.symbol)===symbol).map(row=>normalizeCandidateItem(row)));
          }
          try{resolveHardwareRequirement(req,roomId,part.material,symbols.get(symbol));}
          catch(error){if(error.code!=='opening_hardware_unresolved')throw error;code=error.code;}
        }
        if(code)issues.push({code,roomId,roomLabel,cabinetId:cabinet.id,index,label:req.label,
          cabinet:[cabinet.type,cabinet.subType,cabinet.width+' × '+cabinet.height+' cm'].filter(Boolean).join(' · ')});
      }
    }
    if(!issues.length)return;
    const catalogError='opening_hardware_unresolved';
    const messages=issues.map(row=>row.roomLabel+' · Szafka #'+row.index+' · '+row.cabinet+' · '+row.label+'. '+
      (row.code===catalogError?'Brak jednoznacznej pozycji z ceną.':handles.message(row.code)));
    if(issues.some(row=>row.code!==catalogError))messages.push('Otwórz szafkę i wybierz „Dopasuj uchwyty”. W zestawie wybierz „Zapisz zmiany”. W Rysunku możesz też użyć opcji „Korekta położenia uchwytów”.');
    if(issues.some(row=>row.code===catalogError))messages.push('Sprawdź w cenniku okuć symbol, producenta, aktywność, jednostkę i cenę uchwytu.');
    throw selectionApi.createQuoteValidationError(issues[0].code,'Sprawdź uchwyty',messages.join('\n'),{issues});
  }

  function collectAccessoryPartsForCabinet(roomId, cabinet){
    const centralHinges = collectCentralHingeRequirementParts(roomId, cabinet);
    const parts = [];
    if(Array.isArray(centralHinges)) parts.push.apply(parts, centralHinges);

    accessoryCutlist(roomId,cabinet).forEach((part)=>{
      const req = part && part.hardwareRequirement && typeof part.hardwareRequirement === 'object' ? part.hardwareRequirement : null;
      if(Array.isArray(centralHinges) && isHingeRequirement(req)) return;
      parts.push(part);
    });
    return parts;
  }

  function addStudioEquipment(rows,model,catalogRows,roomLabel){
    for(const {row,item} of FC.studioFurniture.hardwareRows(model,catalogRows)){
      addAccessoryMapRow(rows,{item,qty:row.qty,roomLabel,note:model.name});
    }
  }

  function studioEquipment(model){
    const rows=new Map();
    addStudioEquipment(rows,model,getAccessoryCatalogRows().map(row=>normalizeCandidateItem(row)),model.name);
    return Array.from(rows.values());
  }

  function findRequirementSourceCandidates(req, rows, preferredProducer){
    const ids = Array.isArray(req && req.catalogOptionSourceItemIds)
      ? req.catalogOptionSourceItemIds.map(text).filter(Boolean)
      : [];
    if(!ids.length) return null;
    const idSet = new Set(ids);
    const sourceRows = (Array.isArray(rows) ? rows : []).filter((item)=> {
      if(!(item && idSet.has(text(item.id)))) return false;
      const compat = hingeCandidateCompatibility(item, req);
      if(!compat.allowed) return false;
      const param = compareRequirementParams(item, req);
      if(req && req.kind === 'hinge' && text(req.hardwareGroup) === 'hinges' && param.required > 0 && param.matched < param.required) return false;
      return true;
    });
    if(!sourceRows.length) return null;
    const preferred = text(preferredProducer);
    const preferredRows = preferred
      ? sourceRows.filter((item)=> norm(item.manufacturer) === norm(preferred))
      : [];
    const pool = preferredRows.length ? preferredRows : sourceRows;
    return pool.slice().sort((a, b)=> {
      const priceA = Number(a && a.price) || 0;
      const priceB = Number(b && b.price) || 0;
      if((priceB > 0) !== (priceA > 0)) return (priceB > 0 ? 1 : 0) - (priceA > 0 ? 1 : 0);
      if(text(a && a.hardwareUnit) === 'kpl.' && text(b && b.hardwareUnit) !== 'kpl.') return -1;
      if(text(b && b.hardwareUnit) === 'kpl.' && text(a && a.hardwareUnit) !== 'kpl.') return 1;
      return priceA - priceB;
    });
  }

  function collectAccessories(...args){return accessorySteps(...args).next().value;}
  function* accessorySteps(selectedRooms,onCatalogRead,cabinetId,split=false){
    const rows=new Map(),definitions=getHardwareTechnicalDefinitions();
    const snapshot=FC.hardwareTechnicalParams?.createReadSnapshot?.(definitions)||null;
    const read=fn=>{
      const parent=technicalRead;
      try{technicalRead=snapshot;return fn();}finally{technicalRead=parent;}
    };
    const context={hardwareTechnicalParams:definitions,hardwareSuppliers:[],describeTechnical:FC.hardwareTechnicalParams?.createLegacyDescriber?.(definitions)};
    const sourceCatalog = getAccessoryCatalogRows();
    onCatalogRead?.(sourceCatalog);
    const catalogRows = read(()=>sourceCatalog.map(row=>normalizeCandidateItem(row,context)));
    const cabs = source.selectedCabinets(selectedRooms).filter(row=>!cabinetId||row.cabinet.id===cabinetId);
    const append=({ roomId, roomLabel:rl, cabinet })=>{
      const extra=cabinet.details?.layoutExtra,selectedId=FC.hardwareCatalogSeeds?.layoutItemId?.(extra?.item,catalogRows)??extra?.item;
      if(extra){
        const names={nerka:'Nerka',magic_corner:'Magic Corner',sorter:'Segregator odpadów',rack:'Ociekarka',glass:'Przeszklenie frontu'};
        const price=extra.item&&cabinet.subType!=='ociekarka'?0:Number(extra.price)||0;
        const selected=!price&&selectedId&&catalogRows.find(row=>row.id===selectedId&&row.status!=='inactive'&&!row.sharedExpense);
        const simal=extra.item==='hw_simal_f1_optiwhite';
        const k=cabinet.details.kitchen;
        if(simal&&k?.glassShelves){
          const shelf=catalogRows.find(row=>row.id==='hw_simal_shelf_6'&&row.status!=='inactive');
          const area=(cabinet.width-3.6)*(cabinet.depth-2.3)*Number(cabinet.details.shelves)/10000;
          if(area>0)addAccessoryMapRow(rows,{roomLabel:rl,keyPrefix:'accessory',item:shelf||{name:'Półka szklana 6 mm',price:0,hardwareUnit:'m²'},qty:area,note:'Półki witryny'});
        }
        addAccessoryMapRow(rows,{roomLabel:rl,keyPrefix:selected?'accessory':'layout_'+price,
          item:selected||{name:names[extra.kind]+' · dopłata',price,hardwareUnit:'kpl.'},qty:simal?cabinet.width*(cabinet.height+((k?.topExtension||0)+(k?.bottomExtension||0))/10)/10000:1,
          note:'Wyposażenie · '+names[extra.kind],calculation:selected?undefined:'Liczba kompletów × dopłata brutto z projektu.'});
      }
      if(FC.studioFurniture?.isCabinet(cabinet)){
        addStudioEquipment(rows,cabinet.studioFurniture,catalogRows,rl);
        return;
      }
      const parts = collectAccessoryPartsForCabinet(roomId, cabinet);
      parts.forEach((part)=>{
        const a=Number(part?.a)||0,b=Number(part?.b)||0;
        const mat = String(part && (part.material || part.name) || '').trim();
        if(!mat||a>0&&b>0)return;
        const req = part && part.hardwareRequirement && typeof part.hardwareRequirement === 'object' ? part.hardwareRequirement : null;
        if(req?.fitIssue){
          const cabinetLabel = [cabinet.type,cabinet.subType,`${cabinet.width} × ${cabinet.height} cm`].filter(Boolean).join(' · ');
          throw selectionApi.createQuoteValidationError(req.fitIssue,'Sprawdź dopasowanie uchwytu',
            `${rl} · ${cabinetLabel} · ${req.label}. ${FC.cabinetHandles.message(req.fitIssue)}`);
        }
        const resolved = resolveHardwareRequirement(req, roomId, mat, catalogRows);
        const supportRequirement = req && ['leg','hanger'].includes(req.kind);
        const priceItem = resolved.item || (supportRequirement ? null : (catalog.accessoryPriceLookup(mat) || catalog.accessoryPriceLookup(displayHardwareNameFromPreferences(mat, roomId)))) || null;
        const fallbackName = req && text(req.label)
          ? `Wymaganie: ${text(req.label)}${resolved.preferredProducer ? ' — ' + resolved.preferredProducer : ''}`
          : displayHardwareNameFromPreferences(mat, roomId);
        const name = priceItem ? hardwareItemLabel(priceItem) : fallbackName;
        const reqKey = req && (text(req.typeId) || text(req.ruleId) || text(req.label));
        const key = utils.slug(priceItem && (priceItem.id || priceItem.symbol || priceItem.name) || [resolved.preferredProducer, reqKey, name].filter(Boolean).join('_'));
        const qty = Math.max(0, Number(part && part.qty != null ? part.qty : 1) || 0);
        if(!(qty > 0)) return;
        const prev = rows.get(key) || {
          key,
          type:'accessory',
          name,
          qty:0,
          unitPrice:0,
          total:0,
          unit:text(priceItem && priceItem.hardwareUnit) || 'szt.',
          rooms:new Set(),
          warnings:[],
          noteParts:new Set(),
          hardwareRequirement:req || null,
          resolvedHardwareItemId:text(priceItem && priceItem.id),
          resolvedHardwareSymbol:text(priceItem && priceItem.symbol),
        };
        prev.qty += qty;
        prev.rooms.add(rl);
        if(priceItem){
          if(priceItem.sharedExpense===true)prev.sharedExpense=true;
          setPurchaseCost(prev,priceItem);
          prev.name = hardwareItemLabel(priceItem);
          prev.unit = text(priceItem.hardwareUnit) || prev.unit || 'szt.';
          prev.unitPrice = Number(priceItem.price) || prev.unitPrice || 0;
          prev.starterPrice = !!(priceItem.starterPrice === true && !String(priceItem.priceUserEditedAt || '').trim());
          prev.priceUserEditedAt = String(priceItem.priceUserEditedAt || '');
          prev.priceUpdatedAt = String(priceItem.priceUpdatedAt || '');
          const src = moneySource(priceItem);
          if(src) prev.noteParts.add(src);
        }else{
          prev.warnings.push(`Wymagane okucie „${text(req && req.label) || mat}”${resolved.preferredProducer ? ' producent ' + resolved.preferredProducer : ''}, ale nie znaleziono konkretnej pozycji w katalogu okuć.`);
        }
        if(req){
          prev.noteParts.add('Wymaganie: ' + requirementText(req));
          if(resolved.preferredProducer) prev.noteParts.add('Producent z preferencji: ' + resolved.preferredProducer);
        }
        if(!prev.unitPrice) prev.warnings.push('Akcesorium ma 0 zł — sprawdź cenę w katalogu okuć.');
        prev.calculation = req
          ? 'Cena = ilość okuć wymagana przez szafki × cena konkretnej pozycji dobranej z katalogu okuć po producencie i cechach technicznych.'
          : 'Cena = ilość okuć/akcesoriów × cena do wyceny z katalogu okuć.';
        prev.total = prev.qty * prev.unitPrice;
        rows.set(key, prev);
        if(req && isHingeRequirement(req) && priceItem && hingeItemNeedsMountingPlate(priceItem, req)){
          const driver = findMountingPlateForHinge(priceItem, req, catalogRows);
          if(driver && driver.item){
            addAccessoryMapRow(rows, {
              item:driver.item,
              req,
              qty,
              roomLabel:rl,
              keyPrefix:'mounting_plate',
              note:'Prowadnik dobrany jako osobny składnik kompletu zawiasowego po producencie, systemie kompatybilności, typie i formie.',
              calculation:'Cena = liczba kompletów zawiasowych × cena osobnego prowadnika dobranego do zawiasu.'
            });
            prev.noteParts.add('Pokrycie: zawias + osobny prowadnik');
          }else{
            prev.warnings.push(driver && driver.warning ? driver.warning : 'Nie znaleziono osobnego prowadnika do kompletu zawiasowego.');
          }
        }else if(req && isHingeRequirement(req) && priceItem && isCompleteHingeSetItem(priceItem)){
          prev.noteParts.add('Pokrycie: gotowy komplet zawias + prowadnik');
        }
      });
    };
    for(const cab of cabs){
      read(()=>append(cab));
      if(split)yield;
    }
    return Array.from(rows.values()).filter(row=>!row.sharedExpense).map(row=>({...row,rooms:Array.from(row.rooms).join(', '),
      note:Array.from(row.noteParts || []).join(' • '),warnings:Array.from(new Set(row.warnings || [])),
    }));
  }

  function laborDefinitions(){
    try{
      const rows = FC.catalogSelectors && typeof FC.catalogSelectors.getQuoteRates === 'function' ? FC.catalogSelectors.getQuoteRates() : [];
      const labor = FC.laborCatalog || null;
      return (Array.isArray(rows) ? rows : []).map((row)=> {
        try{ return labor && typeof labor.normalizeDefinition === 'function' ? labor.normalizeDefinition(row) : row; }
        catch(_){ return row; }
      }).filter((row)=> row && row.active !== false);
    }catch(_){ return []; }
  }
  function hourlyRatesForLabor(defs){
    try{ return FC.laborCatalog && typeof FC.laborCatalog.buildHourlyRates === 'function' ? FC.laborCatalog.buildHourlyRates(defs || []) : {}; }
    catch(_){ return {}; }
  }
  function findLaborDefinitionById(defs, id){
    const key = text(id);
    if(!key) return null;
    return (Array.isArray(defs) ? defs : []).find((row)=> text(row && row.id) === key) || null;
  }
  function calculateLaborDefinition(def, quantity, rates){
    try{
      if(FC.laborCatalog && typeof FC.laborCatalog.calculateDefinition === 'function'){
        return FC.laborCatalog.calculateDefinition(def, { quantity:Math.max(0, Number(quantity) || 0), volumeM3:0, hourlyRates:rates || {} });
      }
    }catch(error){if(error?.code==='LABOR_TIER_RANGE_INVALID')throw error;}
    return null;
  }
  function rateLabel(rateType){
    try{ return FC.laborCatalog && typeof FC.laborCatalog.getRateLabel === 'function' ? FC.laborCatalog.getRateLabel(rateType) : text(rateType); }
    catch(_){ return text(rateType); }
  }
  function applianceLineFromLaborDefinition(def, appliance, roomLabel, roomId, cabinet, number, rates){
    if(!FC.wycenaCoreLabor.evaluateConditions(def,{roomId,cabinet}).matched)return null;
    const fact=def.quantitySource?FC.workQuantityFacts?.getCabinetFact?.(FC.roomQuoteSources?.input(roomId)||roomId,cabinet,def.quantitySource):null;
    if(def.quantitySource&&(!fact||fact.available===false))return null;
    const calc = calculateLaborDefinition(def, def.quantitySource?Math.max(0,Number(fact.value)||0):1, rates);
    if(!calc || !(Number(calc.quantity)>0)) return null;
    const cab = cabinet || {};
    const cabType = [text(cab.type), text(cab.subType)].filter(Boolean).join(' / ');
    const sourceLabel = [`Szafka #${number || '?'}`, text(roomLabel), cabType].filter(Boolean).join(' — ');
    const total = (Number(calc.total) || 0);
    const key = utils.slug([text(def.id), roomId, cab.id || number].filter(Boolean).join('_'));
    const qty = Math.max(0, Number(calc.quantity) || 1);
    const hours = (Number(calc.pricedHours) || 0);
    const hourlyRate = (Number(calc.hourlyRate) || 0);
    const unitPrice = (total / (qty || 1));
    return {
      key,
      type:'service',
      category:'Montaż AGD',
      name:text(def.name) || text(appliance && appliance.serviceName) || 'Montaż AGD',
      qty:qty || 1,
      unit:'szt.',
      unitPrice,
      total,
      rooms:text(roomLabel),
      sourceType:'appliance',
      sourceLabel,
      sourceId:text(cab && cab.id),
      sourceRole:'appliance-labor',
      sourceKind:'automatic',
      laborCode:text(def.id),
      quantitySource:text(def.quantitySource || appliance && appliance.quantitySource),
      quantitySourceLabel:text(appliance && appliance.label),
      quantitySourceValue:qty || 1,
      quantitySourceDisplay:`${qty || 1} szt.`,
      rateType:text(def.rateType),
      hourlyRate,
      hours,
      baseHours:Number(calc.quantityHours) || 0,
      timeBlockHours:Number(def.timeBlockHours) || 0,
      startHours:def.startHours,startQty:def.startQty,stepHours:def.stepHours,stepEveryQty:def.stepEveryQty,quantityTiers:def.quantityTiers,
      pricingMode:text(def.pricingMode || ''),
      quantityMode:text(def.quantityMode),
      startPrice:Number(calc.startPrice != null ? calc.startPrice : def.startPrice) || 0,
      includedQty:Number(calc.includedQty != null ? calc.includedQty : def.includedQty) || 0,
      billableQty:Number(calc.billableQty != null ? calc.billableQty : calc.quantity) || 0,
      multiplier:calc.multiplier == null ? 1 : Number(calc.multiplier),
      starterPrice:!!(def.starterPrice === true && !text(def.priceUserEditedAt)),
      priceUserEditedAt:text(def.priceUserEditedAt),
      note:[`Automat AGD: ${text(def.id)}`, text(appliance && appliance.label), hours > 0 && hourlyRate > 0 ? `${hours} h × ${hourlyRate} PLN/h (${rateLabel(def.rateType)})` : ''].filter(Boolean).join(' • '),
      calculation:hours > 0 && hourlyRate > 0
        ? `Cena = osobny automat AGD ${text(def.id)}: ${hours} h według formuły cennika × ${hourlyRate} PLN/h.`
        : 'Cena = osobny automat AGD z cennika robocizny/stawki wyceny.',
      warnings:total > 0 ? [] : ['Automat AGD ma 0 zł — sprawdź czas i stawkę w cenniku robocizny.']
    };
  }
  function collectBuiltInAppliances(selectedRooms){
    const rows = [];
    const counters = new Map();
    const defs = laborDefinitions();
    const rates = hourlyRatesForLabor(defs);
    const cabinetNumber = (roomId)=> {
      const key = text(roomId) || 'room';
      const next = (Number(counters.get(key)) || 0) + 1;
      counters.set(key, next);
      return next;
    };
    const addFallback = (name, roomLabel, roomId, cabinet, number)=>{
      const svc = catalog.servicePriceLookup(name);
      if(svc && defs.some(row=>row.id===svc.id)){
        const def=defs.find(row=>row.id===svc.id);
        if(!FC.wycenaCoreLabor?.evaluateConditions?.(def,{roomId,cabinet}).matched)return;
        const line=applianceLineFromLaborDefinition(def,{serviceName:name},roomLabel,roomId,cabinet,number,rates);
        if(line)rows.push(line);return;
      }
      const cab = cabinet || {};
      const cabType = [text(cab.type), text(cab.subType)].filter(Boolean).join(' / ');
      const sourceLabel = [`Szafka #${number || '?'}`, text(roomLabel), cabType].filter(Boolean).join(' — ');
      const key = utils.slug([name, roomId, cab.id || number].filter(Boolean).join('_'));
      const unitPrice = Number(svc && svc.price) || 0;
      rows.push({
        key,
        type:'service',
        category:'Montaż AGD',
        name,
        qty:1,
        unit:'szt.',
        unitPrice,
        total:unitPrice,
        rooms:text(roomLabel),
        sourceType:'appliance',
        sourceLabel,
        sourceId:text(cab && cab.id),
        sourceRole:'appliance-service-fallback',
        starterPrice:!!(svc && svc.starterPrice === true && !String(svc.priceUserEditedAt || '').trim()),
        priceUserEditedAt:String(svc && svc.priceUserEditedAt || ''),
        calculation:'Cena = urządzenie AGD z zaznaczonym montażem × cena usługi AGD z cennika.',
      });
    };
    const addAppliance = (appliance, roomLabel, roomId, cabinet, number)=>{
      const replacements=FC.laborCatalogDefinitions?.LABOR_REPLACEMENTS?.[appliance?.laborCode] || [];
      const all=FC.catalogSelectors?.getQuoteRates?.() || [];
      if(replacements.some(id=>all.some(row=>text(row?.id)===id))){
        const stages=FC.wycenaCoreLabor.collectApplianceLabor({roomId,roomLabel,cabinet,number});
        rows.push(...stages.filter(row=>replacements.includes(row.laborDefinitionId||row.laborCode)));return;
      }
      if(all.some(row=>text(row?.id)===text(appliance?.laborCode)&&row.active===false))return;
      const def = findLaborDefinitionById(defs, appliance && appliance.laborCode);
      if(def){
        const line = applianceLineFromLaborDefinition(def, appliance, roomLabel, roomId, cabinet, number, rates);
        if(line){
          const extras=FC.laborCatalogDefinitions?.APPLIANCE_EXTRAS?.[appliance.laborCode];
          if(extras?.length){
            const stages=FC.wycenaCoreLabor.collectApplianceLabor({roomId,roomLabel,cabinet,number});
            rows.push(...stages.filter(row=>extras.includes(row.laborDefinitionId||row.laborCode)));
          }
          rows.push(line);
        }
        return; // A matched rule (including failed conditions/zero) owns this operation.
      }
      if(appliance && appliance.serviceName) addFallback(appliance.serviceName, roomLabel, roomId, cabinet, number);
    };
    source.selectedCabinets(selectedRooms).forEach(({ roomId, roomLabel:rl, cabinet })=>{
      const number = cabinetNumber(roomId);
      const api = FC.laborApplianceRules;
      if(api && typeof api.isMountingEnabled === 'function' && typeof api.getApplianceForCabinet === 'function'){
        if(!api.isMountingEnabled(cabinet)) return;
        const appliances=api.getAppliancesForCabinet?.(cabinet)||[api.getApplianceForCabinet(cabinet)];
        for(const appliance of appliances){
          if(!appliance?.serviceName||appliance.code==='hob'&&FC.realizationQuote?.gasReplacesCabinet(source.project?.()?.[roomId],cabinet))continue;
          addAppliance(appliance,rl,roomId,cabinet,number);
        }
        return;
      }
      const cab = cabinet || {};
      const sub = String(cab.subType || '');
      const details = cab.details || {};
      if(sub === 'zmywarkowa') addFallback('Montaż zmywarki do zabudowy', rl, roomId, cab, number);
      if(sub === 'lodowkowa' && String(details.fridgeOption || 'zabudowa') === 'zabudowa') addFallback('Montaż lodówki do zabudowy', rl, roomId, cab, number);
      if(sub === 'piekarnikowa') addFallback('Montaż piekarnika do zabudowy', rl, roomId, cab, number);
      if(sub === 'okap') addFallback('Montaż okapu podszafkowego / teleskopowego', rl, roomId, cab, number);
    });
    return rows;
  }

  function collectElementLines(selectionOverride,preparedAggregate){
    const normalizedSelection = selectionApi.normalizeQuoteSelection(selectionOverride);
    const aggregate = preparedAggregate || source.getSelectedAggregate(normalizedSelection);
    const scope = normalizedSelection.materialScope;
    const materialsOrdered = source.getScopedMaterials(aggregate, normalizedSelection);
    const rows = new Map();
    materialsOrdered.forEach((material)=>{
      const group = aggregate && aggregate.groups ? aggregate.groups[material] : null;
      const selectedParts = FC.rozrysScope && typeof FC.rozrysScope.getGroupPartsForScope === 'function'
        ? FC.rozrysScope.getGroupPartsForScope(group, scope)
        : ((group && group.parts) || []);
      let drawingMaterialLabel;
      (Array.isArray(selectedParts) ? selectedParts : []).forEach((part)=>{
        const qty = Math.max(0, Number(part && part.qty != null ? part.qty : 1) || 0);
        if(!(qty > 0)) return;
        const width = Math.max(0, Math.round(Number(part && part.w) || 0));
        const height = Math.max(0, Math.round(Number(part && part.h) || 0));
        const name = String(part && part.name || 'Element').trim() || 'Element';
        if(part.drawingSource && drawingMaterialLabel === undefined){
          const item = catalog.materialPriceLookup(material);
          drawingMaterialLabel = item ? FC.drawingMaterials.label(item) : material;
        }
        const materialLabel = part.drawingSource ? drawingMaterialLabel : material;
        const key = `${material}||${name}||${width}||${height}`;
        const prev = rows.get(key) || {
          key: utils.slug(key),
          type:'element',
          category:'Element',
          name,
          qty:0,
          unit:'szt.',
          unitPrice:0,
          total:0,
          materialLabel:String(materialLabel || '').trim(),
          width,
          height,
          rooms:(aggregate && Array.isArray(aggregate.selectedRooms) ? aggregate.selectedRooms : []).map(source.roomLabel).join(', '),
          note:'',
        };
        prev.qty += qty;
        rows.set(key, prev);
      });
    });
    return Array.from(rows.values()).sort((a,b)=>{
      const an = String(a && a.name || '');
      const bn = String(b && b.name || '');
      const cmp = an.localeCompare(bn, 'pl');
      if(cmp !== 0) return cmp;
      if((Number(b && b.width) || 0) !== (Number(a && a.width) || 0)) return (Number(b && b.width) || 0) - (Number(a && a.width) || 0);
      return (Number(b && b.height) || 0) - (Number(a && a.height) || 0);
    });
  }

  function collectClientPdfDetails(selectionOverride){
    const normalizedSelection = selectionApi.normalizeQuoteSelection(selectionOverride);
    return {
      elements: collectElementLines(normalizedSelection),
      materials: (function(){
        const aggregate = source.getSelectedAggregate(normalizedSelection);
        return source.getScopedMaterials(aggregate, normalizedSelection).map((material)=> ({
          key: utils.slug(material),
          type:'material-summary',
          name:String(material || '').trim(),
        })).filter((row)=> row.name);
      })(),
      accessories: collectAccessories(selectionApi.decodeSelectedRooms(normalizedSelection)),
      services: offer.collectQuoteRateLines(),
      agd: collectBuiltInAppliances(selectionApi.decodeSelectedRooms(normalizedSelection)),
    };
  }

  FC.wycenaCoreLines = {
    collectAccessories,accessorySteps,
    studioSourceHardware:(roomId,cabinetId)=>collectAccessories([roomId],null,cabinetId),
    studioDrawerHardware:parts=>parts.map(({hardwareRequirement:req,material,qty})=>{
      const {item}=resolveHardwareRequirement(req,'',material);
      if(!item?.id)throw Error('Brak potwierdzonego kompletu okuć dla szuflady.');
      return {id:item.id,qty};
    }),
    studioEquipment,
    collectBuiltInAppliances,
    validateHandles,
    collectElementLines,
    collectClientPdfDetails,
  };
})();
