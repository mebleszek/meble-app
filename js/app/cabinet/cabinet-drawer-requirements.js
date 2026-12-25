// js/app/cabinet/cabinet-drawer-requirements.js
// Jedno źródło prawdy dla jawnych wymagań szuflad/prowadnic używanych przez WYCENĘ i automaty robocizny.
(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const FC = root.FC;

  function text(value){ return String(value == null ? '' : value).trim(); }
  function number(value, fallback){
    const n = Number(String(value == null ? '' : value).replace(',', '.'));
    return Number.isFinite(n) ? n : fallback;
  }
  function int(value, fallback){ return Math.max(0, Math.floor(number(value, fallback || 0))); }
  function details(cabinet){ return cabinet && cabinet.details && typeof cabinet.details === 'object' ? cabinet.details : {}; }
  function clone(value){
    try{ if(FC.utils && typeof FC.utils.clone === 'function') return FC.utils.clone(value); }catch(_){ }
    try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return value; }
  }
  function typeOf(cabinet){ return text(cabinet && cabinet.type); }
  function subTypeOf(cabinet){ return text(cabinet && cabinet.subType); }
  function isNoDrawerType(value){ return !text(value) || ['brak','none','nie','0','false'].includes(text(value).toLowerCase()); }
  function cleanPositive(value, fallback){
    const n = int(value, fallback || 0);
    return n > 0 ? n : 0;
  }
  function drawerLayoutQty(layout){
    const key = text(layout) || '3_1_2_2';
    if(key.startsWith('ratio:'))return FC.cabinetCutlist.drawerRatios(key)?.length||0;
    if(key === '1_big') return 1;
    if(key === '2_equal') return 2;
    if(key === '3_equal') return 3;
    if(key === '5_equal') return 5;
    if(key === '3_1_2_2') return 3;
    return 3;
  }
  function drawerLayoutLabel(layout){
    const key = text(layout) || '3_1_2_2';
    if(key.startsWith('ratio:'))return key.slice(6);
    if(key === '1_big') return '1 duża';
    if(key === '2_equal') return '2 równe';
    if(key === '3_equal') return '3 równe';
    if(key === '5_equal') return '5 równych';
    return '1 mała + 2 duże';
  }
  function normalizeBrand(value){
    const raw = text(value).toLowerCase();
    if(raw === 'blum') return 'blum';
    if(raw === 'gtv') return 'gtv';
    if(raw === 'rejs') return 'rejs';
    if(raw === 'häfele' || raw === 'hafele') return 'hafele';
    return raw;
  }
  function brandLabel(value){
    const brand = normalizeBrand(value);
    if(brand === 'blum') return 'Blum';
    if(brand === 'gtv') return 'GTV';
    if(brand === 'rejs') return 'Rejs';
    if(brand === 'hafele') return 'Häfele';
    return text(value);
  }
  function normalizeModel(value){
    const raw = text(value).toLowerCase().replace(/[\s\-]+/g, '_');
    if(raw === 'tandembox' || raw === 'tandembox_antaro' || raw === 'antaro') return 'tandembox_antaro';
    if(raw === 'legrabox') return 'legrabox';
    if(raw === 'merivobox') return 'merivobox';
    if(raw === 'metabox') return 'metabox';
    if(raw === 'axis_pro' || raw === 'axispro') return 'axis_pro';
    if(raw === 'rejs_systemowe' || raw === 'rejs') return 'rejs_systemowe';
    return raw;
  }
  function modelLabel(model, brand){
    const m = normalizeModel(model);
    if(m === 'tandembox_antaro') return 'TANDEMBOX Antaro';
    if(m === 'legrabox') return 'LEGRABOX';
    if(m === 'merivobox') return 'MERIVOBOX';
    if(m === 'metabox') return 'METABOX';
    if(m === 'axis_pro') return 'Axis Pro';
    if(m === 'comfort_box_plus')return 'Comfort Box Plus';
    if(m === 'ultra_box')return 'Ultra Box';
    if(m === 'rejs_systemowe') return 'Comfort Box';
    return text(model) || (normalizeBrand(brand) === 'gtv' ? 'Axis Pro' : '');
  }
  function systemKey(system, brand, model){
    const sys = text(system) || 'skrzynkowe';
    const b = normalizeBrand(brand);
    const m = normalizeModel(model);
    if(sys === 'systemowe'){
      if(b === 'blum') return m ? ('blum_' + m) : 'blum_tandembox_antaro';
      if(b === 'gtv' && (!m || m === 'axis_pro')) return 'gtv_axis_pro';
      if(b === 'rejs') return ['comfort_box_plus','ultra_box'].includes(m)?'rejs_'+m:'rejs_systemowe';
      return [b, m].filter(Boolean).join('_') || 'systemowe';
    }
    return 'box_runners';
  }
  function resolvePreferenceOption(roomId){
    try{
      const prefs = FC.roomPreferences;
      if(prefs && typeof prefs.resolveDrawerSystemPreference === 'function') return prefs.resolveDrawerSystemPreference(roomId, '');
    }catch(_){ }
    return null;
  }
  function canonicalSystemTechnical(roomId, raw, prefix){
    const src = raw && typeof raw === 'object' ? raw : {};
    let sys = text(src.system || src.drawerSystem || '');
    let brand = text(src.brand || src.drawerBrand || '');
    let model = text(src.model || src.drawerModel || '');
    let runnerType = text(src.runnerType || src.drawerRunnerType);
    let runnerSeries = text(src.runnerSeries || src.drawerRunnerSeries);
    if(!sys || sys === 'wedlug_preferencji' || sys === 'według_preferencji'){
      const opt = resolvePreferenceOption(roomId);
      if(opt && opt.key){
        sys = opt.drawerSystem || opt.system || sys;
        brand = opt.brand || opt.manufacturer || brand;
        model = opt.model || model;
        runnerType = opt.runnerType || runnerType; runnerSeries = opt.runnerSeries || runnerSeries;
      }
    }
    if(!sys) sys = 'skrzynkowe';
    if(sys==='skrzynkowe'){
      const pref=resolvePreferenceOption(roomId);
      if(!runnerType&&pref?.system==='skrzynkowe'&&pref.runnerType){
        runnerType=pref.runnerType;runnerSeries=pref.runnerSeries;brand=pref.brand||pref.manufacturer;
      }
      if(!runnerType){runnerType='undermount';runnerSeries='TANDEM BLUMOTION';brand='blum';}
    }
    if(sys === 'blum') { sys = 'systemowe'; brand = 'blum'; }
    if(sys === 'gtv') { sys = 'systemowe'; brand = 'gtv'; }
    if(sys === 'rejs') { sys = 'systemowe'; brand = 'rejs'; }
    if(sys === 'systemowe'){
      brand = normalizeBrand(brand || 'blum');
      if(!model){
        if(brand === 'gtv') model = 'axis_pro';
        else if(brand === 'rejs') model = 'rejs_systemowe';
        else model = 'tandembox_antaro';
      }
      model = normalizeModel(model);
    }
    const key = systemKey(sys, brand, model);
    const bLabel = brandLabel(brand);
    const mLabel = modelLabel(model, brand);
    const systemLabel = sys === 'systemowe'
      ? [bLabel, mLabel].filter(Boolean).join(' ')
      : 'Skrzynkowe — same prowadnice';
    return {
      system:sys,
      brand:normalizeBrand(brand),
      model:normalizeModel(model),
      drawerKind: sys === 'systemowe' ? 'system' : 'box',
      drawerSystemKey:key,
      manufacturer:bLabel,
      usage:text(src.usage || src.sourceUsage || 'frontowa'),
      systemLabel,
      materialSpec: sys === 'systemowe' ? 'producer_spec' : 'box_18_bottom_10',
      boxSidesThicknessMm: sys === 'systemowe' ? null : 18,
      boxBottomThicknessMm: sys === 'systemowe' ? null : 10,
      runnerType:sys === 'systemowe' ? '' : runnerType,
      runnerSeries:sys === 'systemowe' ? '' : runnerSeries,
      prefix:text(prefix)
    };
  }
  function row(source, qty, label, technical, extra){
    const n = cleanPositive(qty, 0);
    if(!(n > 0)) return null;
    const tech = Object.assign({}, technical || {});
    const typeId = tech.drawerSystemKey || (tech.drawerKind === 'system' ? 'drawer_system' : 'drawer_box_runners');
    return Object.assign({
      kind:'drawer',
      requirementType:'drawerRunner',
      hardwareGroup:'drawers',
      category:'Szuflady / prowadnice',
      typeId,
      source:text(source) || 'manual_requirement',
      qty:n,
      unit:'szt.',
      label:text(label) || 'Szuflada / prowadnice',
      technical:tech,
      technicalParams:{
        zastosowanie:{ value: text(tech.usage || tech.sourceUsage || 'frontowa') },
        nosnosc_kg:{ from: Number(tech.loadKg) || 30 },
        ...(tech.drawerKind === 'box' && tech.runnerType ? { rodzaj_prowadnicy:{ value:FC.roomPreferences && FC.roomPreferences.runnerTypeTechnicalValue ? FC.roomPreferences.runnerTypeTechnicalValue(tech.runnerType) : tech.runnerType } } : {})
      }
    }, extra && typeof extra === 'object' ? extra : {});
  }
  function explicitRows(cabinet){
    const d = details(cabinet);
    const list = Array.isArray(cabinet && cabinet.drawerRequirements) ? cabinet.drawerRequirements
      : (Array.isArray(d.drawerRequirements) ? d.drawerRequirements : []);
    return list.map((item, index)=> row(
      item && (item.source || item.sourceType || item.kind) || 'manual_requirement',
      item && item.qty,
      item && (item.label || item.name) || `Ręczne wymaganie szuflady #${index + 1}`,
      item && (item.technical || item.params || {}),
      { explicit:true, id:item && item.id ? text(item.id) : `drawer_req_${index + 1}` }
    )).filter(Boolean);
  }
  function addRows(out, maybeRows){
    (Array.isArray(maybeRows) ? maybeRows : []).forEach((item)=> { if(item) out.push(item); });
  }
  function systemTechnical(roomId, d, prefix){
    const p = text(prefix);
    const direct = {
      system:text(d.drawerSystem || ''),
      brand:text(d.drawerBrand || ''),
      model:text(d.drawerModel || ''),
      runnerType:text(d.drawerRunnerType), runnerSeries:text(d.drawerRunnerSeries),
      usage:'frontowa'
    };
    if(p === 'sinkInner'){
      return canonicalSystemTechnical(roomId, {
        system:text(d.sinkInnerDrawerType || ''),
        brand:text(d.sinkInnerDrawerBrand || ''),
        model:text(d.sinkInnerDrawerModel || ''),
        usage:'wewnętrzna'
      }, p);
    }
    if(p === 'inner'){
      return canonicalSystemTechnical(roomId, {
        system:text(d.innerDrawerType || ''),
        brand:text(d.innerDrawerBrand || ''),
        model:text(d.innerDrawerModel || ''),
        usage:'wewnętrzna'
      }, p);
    }
    return canonicalSystemTechnical(roomId, direct, p);
  }
  function derivedRows(roomId, cabinet){
    const out = [];
    const type = typeOf(cabinet);
    const sub = subTypeOf(cabinet);
    const d = details(cabinet);

    if(['stojąca','moduł','wisząca'].includes(type) && sub==='standardowa' && text(d.insideMode)==='szuflady_wew' && !isNoDrawerType(d.innerDrawerType)){
      out.push(row('inner_drawers',d.innerDrawerCount,'Szuflady wewnętrzne',systemTechnical(roomId,d,'inner')));
    }

    if((type === 'stojąca' || type === 'moduł') && sub === 'szuflady'){
      const layout = text(d.drawerLayout) || '3_1_2_2';
      out.push(row('front_drawers', drawerLayoutQty(layout), `Szuflady frontowe — ${drawerLayoutLabel(layout)}`, Object.assign({ drawerLayout:layout }, systemTechnical(roomId, d))));
      if(!isNoDrawerType(d.innerDrawerType)){
        out.push(row('inner_drawers', d.innerDrawerCount, 'Szuflady wewnętrzne', systemTechnical(roomId, d, 'inner')));
      }
    }

    if(type === 'stojąca' && sub === 'zlewowa'){
      if(text(d.sinkFront || 'drzwi') === 'szuflada'){
        out.push(row('sink_front_drawer', 1, 'Szuflada frontowa w szafce zlewowej', systemTechnical(roomId, d)));
      }
      if(text(d.sinkExtra) === 'szuflada_wew'){
        out.push(row('sink_inner_drawers', d.sinkExtraCount || 1, 'Szuflady wewnętrzne w szafce zlewowej', systemTechnical(roomId, d, 'sinkInner')));
      }
    }

    if(type === 'stojąca' && sub === 'piekarnikowa'){
      if(text(d.ovenOption || 'szuflada_dol').indexOf('szuflada') !== -1){
        out.push(row('oven_drawer', 1, 'Szuflada przy piekarniku', systemTechnical(roomId, d)));
      }
    }

    if(type === 'wisząca' && sub === 'dolna_podblatowa'){
      const frontMode = text(d.podFrontMode || (d.subTypeOption && String(d.subTypeOption).indexOf('szuflada') === 0 ? 'szuflady' : 'drzwi')) || 'drzwi';
      if(frontMode === 'szuflady'){
        out.push(row('under_counter_front_drawers', cabinet && cabinet.frontCount, 'Szuflady frontowe w dolnej podblatowej', Object.assign({ drawerLayout:'equal' }, systemTechnical(roomId, d))));
      } else if(text(d.podInsideMode) === 'szuflady_wewn'){
        out.push(row('under_counter_inner_drawers', d.podInnerDrawerCount || 1, 'Szuflady wewnętrzne w dolnej podblatowej', systemTechnical(roomId, d, 'inner')));
      }
    }

    return out.filter(Boolean);
  }
  function getDrawerRequirements(roomId, cabinet){
    if(!cabinet || typeof cabinet !== 'object') return [];
    const explicit = explicitRows(cabinet);
    if(explicit.length) return explicit;
    return derivedRows(roomId, cabinet);
  }
  function hasInnerDrawers(roomId,cabinet){
    return getDrawerRequirements(roomId,cabinet).some(row=>row.qty>0&&row.technical?.usage==='wewnętrzna');
  }
  function countDrawerRequirements(rows){
    return (Array.isArray(rows) ? rows : []).reduce((sum, item)=> sum + cleanPositive(item && item.qty, 0), 0);
  }
  const BOTTOM_COLORS = [
    {v:'white',t:'Białe',materialId:'m_drawer_bottom_10_white',materialName:'Dno szuflad 10 mm białe'},
    {v:'grey',t:'Szare',materialId:'m_drawer_bottom_10_grey',materialName:'Dno szuflad 10 mm szare'}
  ];
  function needsBottomColor(roomId,cabinet){
    let offset=0;
    for(const row of getDrawerRequirements(roomId,cabinet)){
      const index=offset;if(row.technical?.usage==='wewnętrzna')offset+=row.qty;
      if(!(row.qty>0))continue;
      if(row.technical?.drawerKind==='system')return true;
      const selection=FC.cabinetDrawerSelection;
      if(!selection)return true;
      const result=selection.frontsForRequirement(roomId,cabinet,row,index);
      // Unconfirmed dimensions still require a decision; never silently convert
      // unknown drawers to HDF solely to bypass the colour guard.
      if(!result.ok)return true;
      if(result.fronts.some(front=>(front.section||selection.woodenSection({frontHeightMm:front.heightMm,inner:row.technical?.usage==='wewnętrzna'})).bottomThicknessMm!==3))return true;
    }
    return false;
  }
  function bottomMaterial(cabinet,thicknessMm=10){
    const row=BOTTOM_COLORS.find(row=>row.v===details(cabinet).drawerBottomColor);
    return row ? {...row,...(thicknessMm===16?{materialId:row.materialId.replace('_10_','_16_'),materialName:'Płyta szuflad systemowych 16 mm '+(row.v==='white'?'biała':'szara')}:{})} : null;
  }
  function labelDrawerRequirements(rows){
    const labels = [];
    (Array.isArray(rows) ? rows : []).forEach((item)=> {
      const qty = cleanPositive(item && item.qty, 0);
      const label = text(item && item.label);
      if(qty > 0 && label) labels.push(`${qty} × ${label}`);
    });
    return labels.join(', ');
  }
  function cleanDrawerTrash(cabinet){
    if(!cabinet || typeof cabinet !== 'object') return cabinet;
    const cab = cabinet;
    const d = cab.details && typeof cab.details === 'object' ? cab.details : {};
    cab.details = d;
    const type = typeOf(cab);
    const sub = subTypeOf(cab);
    const hasFrontDrawers = ((type === 'stojąca' || type === 'moduł') && sub === 'szuflady')
      || (type === 'stojąca' && sub === 'zlewowa' && text(d.sinkFront || 'drzwi') === 'szuflada')
      || (type === 'stojąca' && sub === 'piekarnikowa' && text(d.ovenOption || 'szuflada_dol').includes('szuflada'))
      || (type === 'wisząca' && sub === 'dolna_podblatowa' && text(d.podFrontMode || (d.subTypeOption && String(d.subTypeOption).startsWith('szuflada') ? 'szuflady' : 'drzwi')) === 'szuflady');
    if(!hasFrontDrawers || d.drawerSystem === 'systemowe'){
      delete d.drawerRunnerType;
      delete d.drawerRunnerSeries;
    }

    delete cab.drawerCount;
    delete cab.drawers;
    delete d.drawerCount;
    delete d.drawers;

    if(!((type === 'stojąca' || type === 'moduł') && sub === 'szuflady')){
      delete d.drawerLayout;
      if(!hasFrontDrawers){
        delete d.drawerSystem;
        delete d.drawerBrand;
        delete d.drawerModel;
      }
      const keepInner = sub==='standardowa'&&text(d.insideMode)==='szuflady_wew'
        || type==='wisząca'&&sub==='dolna_podblatowa'&&text(d.podFrontMode||'drzwi')!=='szuflady'&&text(d.podInsideMode)==='szuflady_wewn';
      if(!keepInner){
        delete d.innerDrawerType;
        delete d.innerDrawerCount;
        delete d.innerDrawerBrand;
        delete d.innerDrawerModel;
      }
    } else {
      if(!d.drawerLayout) d.drawerLayout = '3_1_2_2';
      if(text(d.drawerLayout) === '5_equal' || isNoDrawerType(d.innerDrawerType)){
        d.innerDrawerType = 'brak';
        d.innerDrawerCount = '0';
      }
    }

    if(!(type === 'stojąca' && sub === 'zlewowa')){
      delete d.sinkInnerDrawerType;
      delete d.sinkInnerDrawerBrand;
      delete d.sinkInnerDrawerModel;
      delete d.sinkExtraCount;
    } else {
      if(text(d.sinkFront || 'drzwi') !== 'szuflada'){
        delete d.drawerSystem;
        delete d.drawerBrand;
        delete d.drawerModel;
      }
      if(text(d.sinkExtra) !== 'szuflada_wew'){
        delete d.sinkInnerDrawerType;
        delete d.sinkInnerDrawerBrand;
        delete d.sinkInnerDrawerModel;
        delete d.sinkExtraCount;
      }
    }

    if(!hasFrontDrawers && !(type === 'stojąca' && sub === 'piekarnikowa' && text(d.ovenOption || 'szuflada_dol').indexOf('szuflada') !== -1)){
      if(!(type === 'stojąca' && sub === 'zlewowa' && text(d.sinkFront || 'drzwi') === 'szuflada')){
        delete d.drawerSystem;
        delete d.drawerBrand;
        delete d.drawerModel;
      }
    }

    if(!(type === 'wisząca' && sub === 'dolna_podblatowa' && text(d.podInsideMode) === 'szuflady_wewn')){
      delete d.podInnerDrawerCount;
      delete d.podInsideDrawerCount;
      delete d.podInsideDrawersCount;
    }
    return cab;
  }
  function cleanClone(cabinet){
    const copy = clone(cabinet || {});
    return cleanDrawerTrash(copy);
  }

  FC.cabinetDrawerRequirements = {
    BOTTOM_COLORS:clone(BOTTOM_COLORS),needsBottomColor,bottomMaterial,
    isBottomCatalogRow:row=>BOTTOM_COLORS.some(choice=>choice.materialId===row?.id||choice.materialId.replace('_10_','_16_')===row?.id),
    getDrawerRequirements,
    getDrawerRequirementsWithQty:getDrawerRequirements,
    countDrawerRequirements,hasInnerDrawers,
    labelDrawerRequirements,
    cleanDrawerTrash,
    canonicalSystemTechnical,
    normalizeModel,
    modelLabel,
    cleanClone,
    _debug:{ drawerLayoutQty, explicitRows, derivedRows }
  };
})();
