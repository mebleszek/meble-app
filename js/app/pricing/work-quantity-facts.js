// js/app/pricing/work-quantity-facts.js
// Read-only adapter: istniejąca szafka z WYWIADU -> nazwane źródła danych do czynności i wyceny.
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
  function round(value, digits){
    const d = Math.max(0, Math.round(Number(digits) || 0));
    const m = Math.pow(10, d);
    return Math.round((Number(value) || 0) * m) / m;
  }
  function clone(value){
    try{ if(FC.utils && typeof FC.utils.clone === 'function') return FC.utils.clone(value); }catch(_){ }
    try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return value; }
  }
  function details(cabinet){
    return cabinet && cabinet.details && typeof cabinet.details === 'object' ? cabinet.details : {};
  }
  function cmLike(value){
    const n = Math.max(0, number(value, 0));
    // Aktualny WYWIAD trzyma cm; zabezpieczenie pod przyszłe mm.
    return n > 1000 ? n / 10 : n;
  }
  function mmFromCmLike(value){ return Math.round(cmLike(value) * 10); }
  function volumeM3(cabinet){
    const w = cmLike(cabinet && cabinet.width);
    const h = cmLike(cabinet && cabinet.height);
    const d = cmLike(cabinet && cabinet.depth);
    return (w > 0 && h > 0 && d > 0) ? round((w / 100) * (h / 100) * (d / 100), 4) : 0;
  }

  function roomSettings(roomId){
    if(roomId&&typeof roomId==='object')return roomId.settings||{};
    const key = text(roomId);
    try{ if(key && root.projectData && root.projectData[key] && root.projectData[key].settings) return root.projectData[key].settings || {}; }catch(_){ }
    try{ if(key && FC.projectData && FC.projectData[key] && FC.projectData[key].settings) return FC.projectData[key].settings || {}; }catch(_){ }
    return {};
  }
  function isStandingCabinet(cabinet){
    return text(cabinet && cabinet.type) === 'stojąca';
  }

  function heightIncludesLegs(cabinet){
    const raw = details(cabinet).heightIncludesLegs;
    if(raw === false || raw === 0) return false;
    const txt = text(raw).toLowerCase();
    if(['0','false','nie','no','off'].includes(txt)) return false;
    return true;
  }

  function effectiveLegHeightCm(roomId, cabinet){
    const det = details(cabinet);
    if(det.legHeightCm != null && text(det.legHeightCm) !== '') return cmLike(det.legHeightCm);
    if(!isStandingCabinet(cabinet)) return 0;
    return cmLike(roomSettings(roomId).legHeight);
  }
  function bodyHeightCm(roomId, cabinet){
    const h = cmLike(cabinet && cabinet.height);
    if(isStandingCabinet(cabinet) && heightIncludesLegs(cabinet)) return Math.max(0, h - effectiveLegHeightCm(roomId, cabinet));
    return h;
  }
  function bodyVolumeM3(roomId, cabinet){
    const w = cmLike(cabinet && cabinet.width);
    const h = bodyHeightCm(roomId, cabinet);
    const d = cmLike(cabinet && cabinet.depth);
    return (w > 0 && h > 0 && d > 0) ? round((w / 100) * (h / 100) * (d / 100), 4) : 0;
  }


  function getCabinetCutListParts(roomId, cabinet){
    try{
      const factsApi = FC.cabinetDerivedFacts || null;
      if(typeof roomId!=='object' && factsApi && typeof factsApi.getCutlist === 'function' && !(typeof factsApi.isComputing === 'function' && factsApi.isComputing())){
        const parts = factsApi.getCutlist(roomId, cabinet || {}, { recalculate:true, persist:false });
        if(Array.isArray(parts)) return parts;
      }
    }catch(_){ }
    try{
      if(FC.cabinetCutlist && typeof FC.cabinetCutlist.getCabinetCutList === 'function'){
        return FC.cabinetCutlist.getCabinetCutList(cabinet || {}, roomId);
      }
    }catch(_){ }
    try{
      if(typeof root.getCabinetCutList === 'function') return root.getCabinetCutList(cabinet || {}, roomId);
    }catch(_){ }
    return null;
  }
  function isMaterialPart(part){
    return (Number(part && part.a) || 0) > 0 && (Number(part && part.b) || 0) > 0;
  }
  function materialPartCountFromParts(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=> {
      if(!isMaterialPart(part)) return sum;
      return sum + Math.max(0, Math.round(number(part && part.qty, 0)));
    }, 0);
  }
  function isUnusualProject(cabinet){
    const det = details(cabinet);
    const raw = det.projectUnusual != null ? det.projectUnusual : det.unusualProject;
    if(raw === true || raw === 1) return true;
    const txt = text(raw).toLowerCase();
    return ['1','true','tak','yes','on'].includes(txt);
  }


  function sourceInfo(code){
    try{
      const api = FC.workQuantitySources;
      return api && typeof api.find === 'function' ? api.find(code) : null;
    }catch(_){ return null; }
  }
  function makeFact(code, value, options){
    const src = sourceInfo(code) || { code, label:code, unit:'—', status:'system', calculation:'' };
    const opts = options && typeof options === 'object' ? options : {};
    const hasValue = opts.hasValue !== false && value !== undefined && value !== null && value !== '';
    return {
      code,
      label:text(src.label) || code,
      unit:text(src.unit || '—') || '—',
      group:text(src.group || 'Inne') || 'Inne',
      sourceStatus:text(src.status || 'system') || 'system',
      calculation:text(src.calculation),
      value:hasValue ? value : null,
      displayValue:hasValue ? text(opts.displayValue != null ? opts.displayValue : value) : text(opts.emptyText || 'brak'),
      available:!!hasValue,
      source:text(opts.source || 'cabinet'),
      warning:text(opts.warning || '')
    };
  }
  function frontHardware(){ return FC.frontHardware || {}; }
  function hardwareRequirements(){ return FC.cabinetHardwareRequirements || {}; }
  function drawerRequirements(){ return FC.cabinetDrawerRequirements || {}; }
  function applianceRules(){ return FC.laborApplianceRules || {}; }

  function getFrontParts(roomId, cabinet){
    try{
      if(FC.studioFurniture?.isCabinet(cabinet))return getCabinetCutListParts(roomId,cabinet)?.filter(part=>part.studioPartKind==='front')||null;
      const hw = frontHardware();
      if(hw && typeof hw.getCabinetFrontCutListForMaterials === 'function'){
        const safeCabinet = clone(cabinet || {});
        return (hw.getCabinetFrontCutListForMaterials(roomId, safeCabinet))
          .filter((part)=> text(part && part.name).toLowerCase() === 'front');
      }
    }catch(_){ }
    return null;
  }
  function frontQty(part){ return Math.max(0, Math.round(number(part && part.qty, 0))); }
  function frontCountFromParts(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=> sum + frontQty(part), 0);
  }
  function frontCountFallback(cabinet){
    const n = Math.max(0, Math.round(number(cabinet && cabinet.frontCount, 0)));
    return n;
  }
  function frontDimensionsFromParts(parts){
    const rows = [];
    (Array.isArray(parts) ? parts : []).forEach((part)=> {
      const qty = frontQty(part);
      if(!(qty > 0)) return;
      const dims = text(part && part.dims) || [part && part.a, part && part.b].map((v)=> number(v, 0)).join(' × ');
      rows.push(`${qty} × ${dims}`);
    });
    return rows.join(', ');
  }
  function frontAreaM2(parts){
    return round((Array.isArray(parts) ? parts : []).reduce((sum, part)=> {
      const qty = frontQty(part);
      const a = cmLike(part && part.a);
      const b = cmLike(part && part.b);
      return sum + (qty > 0 && a > 0 && b > 0 ? qty * (a / 100) * (b / 100) : 0);
    }, 0), 4);
  }

  function getHingeRows(roomId, cabinet){
    try{
      const api = hardwareRequirements();
      if(api && typeof api.getHingeRequirementsWithQty === 'function'){
        const safeCabinet = clone(cabinet || {});
        return (api.getHingeRequirementsWithQty(roomId, safeCabinet))
          .filter((req)=> req && req.kind === 'hinge');
      }
    }catch(_){ }
    return null;
  }
  function hingeCount(rows){
    return (Array.isArray(rows) ? rows : []).reduce((sum, req)=> sum + Math.max(0, Math.round(number(req && req.qty, 0))), 0);
  }
  function hingeRequirementLabel(rows){
    const labels = [];
    (Array.isArray(rows) ? rows : []).forEach((req)=> {
      const qty = Math.max(0, Math.round(number(req && req.qty, 0)));
      const label = text(req && (req.doorLabel ? `${req.doorLabel}: ${req.label || ''}` : req.label));
      if(qty > 0 && label) labels.push(`${qty} × ${label}`);
    });
    return labels.join(', ');
  }

  function shelfCount(cabinet){
    if(['stojąca','moduł'].includes(text(cabinet && cabinet.type)) && text(cabinet && cabinet.subType) === 'szuflady') return 0;
    const d = details(cabinet);
    const candidates = [d.shelves, d.shelfCount, cabinet && cabinet.shelves, cabinet && cabinet.shelfCount];
    for(const value of candidates){
      const n = Math.max(0, Math.floor(number(value, 0)));
      if(value != null && text(value) !== '') return n;
    }
    return 0;
  }
  function getDrawerRows(roomId, cabinet){
    try{
      const api = drawerRequirements();
      if(api && typeof api.getDrawerRequirementsWithQty === 'function'){
        const safeCabinet = clone(cabinet || {});
        return (api.getDrawerRequirementsWithQty(roomId, safeCabinet))
          .filter((req)=> req && req.kind === 'drawer');
      }
      if(api && typeof api.getDrawerRequirements === 'function'){
        const safeCabinet = clone(cabinet || {});
        return (api.getDrawerRequirements(roomId, safeCabinet))
          .filter((req)=> req && req.kind === 'drawer');
      }
    }catch(_){ }
    return null;
  }
  function drawerCount(rows){
    return (Array.isArray(rows) ? rows : []).reduce((sum, req)=> sum + Math.max(0, Math.round(number(req && req.qty, 0))), 0);
  }
  function drawerRequirementLabel(rows){
    const api = drawerRequirements();
    try{
      if(api && typeof api.labelDrawerRequirements === 'function') return text(api.labelDrawerRequirements(rows || []));
    }catch(_){ }
    const labels = [];
    (Array.isArray(rows) ? rows : []).forEach((req)=> {
      const qty = Math.max(0, Math.round(number(req && req.qty, 0)));
      const label = text(req && req.label);
      if(qty > 0 && label) labels.push(`${qty} × ${label}`);
    });
    return labels.join(', ');
  }
  function cabinetZone(cabinet){
    const type = text(cabinet && cabinet.type);
    if(type === 'stojąca') return 'dolna';
    if(type === 'wisząca') return 'górna';
    if(type === 'moduł') return 'moduł';
    return type || 'inne';
  }
  function cabinetKind(cabinet){
    return [text(cabinet && cabinet.type), text(cabinet && cabinet.subType)].filter(Boolean).join(' / ') || 'szafka';
  }
  function applianceInfo(cabinet){
    try{
      const api = applianceRules();
      if(api && typeof api.getApplianceForCabinet === 'function') return api.getApplianceForCabinet(cabinet) || null;
    }catch(_){ }
    return null;
  }
  function mountedApplianceInfo(cabinet){
    const appliance = applianceInfo(cabinet);
    if(!appliance) return null;
    try{
      const api = applianceRules();
      if(api && typeof api.isMountingEnabled === 'function' && !api.isMountingEnabled(cabinet)) return null;
    }catch(_){ }
    return appliance;
  }
  function applianceCountByCode(cabinet, code){
    const appliance = mountedApplianceInfo(cabinet);
    const match = appliance && text(appliance.code) === text(code);
    return { appliance, qty:match ? 1 : 0 };
  }

  function carryingEvaluation(roomId, cabinet){
    try{
      const api = FC.carryingLogistics || {};
      if(api && typeof api.evaluateCabinet === 'function') return api.evaluateCabinet(roomId, cabinet || {});
    }catch(_){ }
    return null;
  }
  function carryingDisplay(ev){
    try{
      const api = FC.carryingLogistics || {};
      if(api && typeof api.labelForEvaluation === 'function') return api.labelForEvaluation(ev || {});
    }catch(_){ }
    return '';
  }

  function openingFact(code,key,roomId,cabinet,cache){
    const mode=text(cabinet?.openingSystem).toLowerCase();
    const relevant=key==='handleQty'?['uchwyt klienta','krawędziowy hexa gtv','nakładany uz-819 gtv'].includes(mode):mode==='tip-on';
    const info=relevant?hardwareRequirements().getOpeningInfo?.(roomId,cabinet,cache.frontParts):{ok:true,[key]:0};
    return makeFact(code,info?.ok?info[key]:null,{hasValue:!!info?.ok,source:'rzeczywiste fronty i wybrane otwieranie',warning:info?.ok?'':info?.code||'OPENING_REQUIREMENT_UNAVAILABLE'});
  }
  const FACT_CALCULATORS = {
    'opening.handle_count':(roomId,cabinet,cache)=>openingFact('opening.handle_count','handleQty',roomId,cabinet,cache),
    'opening.tipon_count':(roomId,cabinet,cache)=>openingFact('opening.tipon_count','tiponQty',roomId,cabinet,cache),
    'opening.channel_count':(roomId,cabinet)=>{
      const channel=text(cabinet && cabinet.openingSystem).toLowerCase()==='korytkowy';
      const info=hardwareRequirements().getChannelInfo?.(cabinet);
      return makeFact('opening.channel_count',!channel?0:info?.ok?info.count:null,{hasValue:!channel||!!info?.ok,source:'wybrane korytko płytowe',warning:channel&&!info?.ok?'Nie potwierdzono kierunku lub wymiaru korytka.':''});
    },
    'cabinet.count':(roomId, cabinet)=> makeFact('cabinet.count', cabinet && typeof cabinet === 'object' ? 1 : 0, { displayValue:cabinet ? '1' : '0', source:'typ szafki' }),
    'cabinet.width_mm':(roomId, cabinet)=> makeFact('cabinet.width_mm', mmFromCmLike(cabinet && cabinet.width), { displayValue:`${mmFromCmLike(cabinet && cabinet.width)} mm`, source:'pole szerokości' }),
    'cabinet.height_mm':(roomId, cabinet)=> makeFact('cabinet.height_mm', mmFromCmLike(cabinet && cabinet.height), { displayValue:`${mmFromCmLike(cabinet && cabinet.height)} mm`, source:'pole wysokości całkowitej' }),
    'cabinet.body_height_mm':(roomId, cabinet)=> makeFact('cabinet.body_height_mm', Math.round(bodyHeightCm(roomId, cabinet) * 10), { displayValue:`${Math.round(bodyHeightCm(roomId, cabinet) * 10)} mm`, source:isStandingCabinet(cabinet) && heightIncludesLegs(cabinet) ? 'wysokość minus nóżki/cokół' : 'wysokość korpusu bez odejmowania nóg' }),
    'cabinet.depth_mm':(roomId, cabinet)=> makeFact('cabinet.depth_mm', mmFromCmLike(cabinet && cabinet.depth), { displayValue:`${mmFromCmLike(cabinet && cabinet.depth)} mm`, source:'pole głębokości' }),
    'cabinet.volume_m3':(roomId, cabinet)=> makeFact('cabinet.volume_m3', volumeM3(cabinet), { displayValue:`${volumeM3(cabinet).toFixed(4)} m³`, source:'wymiary całkowite szafki' }),
    'cabinet.body_volume_m3':(roomId, cabinet)=> makeFact('cabinet.body_volume_m3', bodyVolumeM3(roomId, cabinet), { displayValue:`${bodyVolumeM3(roomId, cabinet).toFixed(4)} m³`, source:isStandingCabinet(cabinet) ? 'szer. × wysokość bez nóg × głęb.' : 'szer. × wys. × głęb.' }),
    'cabinet.part_count':(roomId, cabinet)=> {
      const parts=getCabinetCutListParts(roomId,cabinet),qty=materialPartCountFromParts(parts);
      return makeFact('cabinet.part_count', qty, { hasValue:Array.isArray(parts), displayValue:`${qty} szt.`, source:'formatki korpusu + fronty + HDF' });
    },
    'cabinet.unusual_project_count':(roomId, cabinet)=> {
      const qty = isUnusualProject(cabinet) ? 1 : 0;
      return makeFact('cabinet.unusual_project_count', qty, { displayValue:qty ? 'tak' : 'nie', source:'ptaszek Nietypowy projekt' });
    },
    'cabinet.weight_kg':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const kg = ev ? Number(ev.bodyWeightKg) || 0 : 0;
      return makeFact('cabinet.weight_kg', kg, { hasValue:kg > 0, displayValue:`${round(kg, 1)} kg`, source:'formatki korpusu', warning:ev && ev.warnings && ev.warnings.length ? ev.warnings.join(' • ') : '' });
    },
    'carrying.floor_units':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const value = ev ? Number(ev.floorUnits) || 0 : 0;
      return makeFact('carrying.floor_units', value, { hasValue:value > 0, displayValue:`${value} poziom(y)`, source:carryingDisplay(ev) || 'dane inwestora + winda' });
    },
    'carrying.people_count':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const value = ev ? Number(ev.peopleCount) || 0 : 0;
      return makeFact('carrying.people_count', value, { hasValue:value > 0, displayValue:`${value} os.`, source:ev ? `${round(ev.bodyWeightKg, 1)} kg korpusu` : 'waga korpusu' });
    },
    'carrying.stairs_item_count':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const value = ev ? Number(ev.requiresDisassembly ? ev.disassembled?.stairsItemCount : ev.carryingItemCount) || 0 : 0;
      return makeFact('carrying.stairs_item_count', value, { hasValue:value > 0, displayValue:`${value} szt.`, source:ev && ev.requiresDisassembly ? 'rozkręcony korpus: elementy niewchodzące do windy' : 'korpus w całości' });
    },
    'carrying.requires_disassembly':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const value = ev && ev.requiresDisassembly ? 1 : 0;
      return makeFact('carrying.requires_disassembly', value, { displayValue:value ? 'tak' : 'nie', source:ev ? carryingDisplay(ev) : 'waga/winda/piętro' });
    },
    'carrying.lift_fits':(roomId, cabinet)=> {
      const ev = carryingEvaluation(roomId, cabinet);
      const value = ev && ev.liftFits ? 1 : 0;
      return makeFact('carrying.lift_fits', value, { displayValue:value ? 'tak' : 'nie', source:ev ? ev.liftReason : 'wymiary windy' });
    },
    'cabinet.zone':(roomId, cabinet)=> makeFact('cabinet.zone', cabinetZone(cabinet), { source:'typ szafki' }),
    'cabinet.kind':(roomId, cabinet)=> makeFact('cabinet.kind', cabinetKind(cabinet), { source:'typ i wariant szafki' }),
    'front.count':(roomId, cabinet, cache)=> {
      const parts = cache.frontParts;
      const qty = frontCountFromParts(parts);
      return makeFact('front.count', qty, { hasValue:Array.isArray(parts), displayValue:`${qty} szt.`, source:'fronty z materiałów/wyceny' });
    },
    'front.dimensions':(roomId, cabinet, cache)=> {
      const label = frontDimensionsFromParts(cache.frontParts || []);
      return makeFact('front.dimensions', label, { hasValue:!!label, source:'fronty z materiałów/wyceny' });
    },
    'front.area_m2':(roomId, cabinet, cache)=> {
      const area = frontAreaM2(cache.frontParts || []);
      return makeFact('front.area_m2', area, { hasValue:area > 0, displayValue:`${area.toFixed(4)} m²`, source:'wymiary frontów' });
    },
    'hinge.count':(roomId, cabinet, cache)=> {
      const qty = hingeCount(cache.hingeRows || []);
      return makeFact('hinge.count', qty, { hasValue:Array.isArray(cache.hingeRows), displayValue:`${qty} szt.`, source:'wymagania zawiasów' });
    },
    'hinge.requirement':(roomId, cabinet, cache)=> {
      const label = hingeRequirementLabel(cache.hingeRows || []);
      return makeFact('hinge.requirement', label, { hasValue:!!label, source:'wymagania zawiasów' });
    },
    'shelf.count':(roomId, cabinet)=> {
      if(FC.studioFurniture?.isCabinet(cabinet)){
        const qty=cabinet.studioFurniture.parts.filter(part=>part.shelf||part.role?.startsWith('shelf-')).length;
        return makeFact('shelf.count',qty,{displayValue:`${qty} szt.`,source:'fizyczne półki Studio mebli'});
      }
      const parts = getCabinetCutListParts(roomId, cabinet);
      const qty = Array.isArray(parts)&&parts.length ? parts.filter(part=>text(part.name) === 'Półka').reduce((sum, part)=>sum + Math.max(0, number(part.qty, 0)), 0) : shelfCount(cabinet);
      return makeFact('shelf.count', qty, { displayValue:`${qty} szt.`, source:'efektywne półki z MATERIAŁU' });
    },
    'drawer.count':(roomId, cabinet, cache)=> {
      const rows = cache.drawerRows || [];
      const qty = drawerCount(rows);
      const label = drawerRequirementLabel(rows);
      return makeFact('drawer.count', qty, { hasValue:Array.isArray(cache.drawerRows), displayValue:`${qty} szt.`, source:label ? `wymagania szuflad/prowadnic: ${label}` : 'wymagania szuflad/prowadnic' });
    },
    'appliance.count':(roomId, cabinet)=> {
      const appliance = mountedApplianceInfo(cabinet);
      const qty = appliance ? 1 : 0;
      return makeFact('appliance.count', qty, { displayValue:`${qty} szt.`, source:'typ AGD + montaż' });
    },
    'appliance.type':(roomId, cabinet)=> {
      const appliance = mountedApplianceInfo(cabinet);
      return makeFact('appliance.type', appliance && (appliance.label || appliance.serviceName), { hasValue:!!appliance, source:'typ AGD + montaż' });
    },
    'appliance.dishwasher.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'dishwasher');
      return makeFact('appliance.dishwasher.count', data.qty, { displayValue:`${data.qty} szt.`, source:'zmywarka + montaż AGD' });
    },
    'appliance.fridge.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'fridge');
      return makeFact('appliance.fridge.count', data.qty, { displayValue:`${data.qty} szt.`, source:'lodówka + montaż AGD' });
    },
    'appliance.oven.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'oven');
      return makeFact('appliance.oven.count', data.qty, { displayValue:`${data.qty} szt.`, source:'piekarnik + montaż AGD' });
    },
    'appliance.hob.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'hob');
      return makeFact('appliance.hob.count', data.qty, { displayValue:`${data.qty} szt.`, source:'płyta + montaż AGD' });
    },
    'appliance.hood_under_cabinet.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'hood_under_cabinet');
      return makeFact('appliance.hood_under_cabinet.count', data.qty, { displayValue:`${data.qty} szt.`, source:'okap podszafkowy/teleskopowy + montaż AGD' });
    },
    'appliance.hood_chimney.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'hood_chimney');
      return makeFact('appliance.hood_chimney.count', data.qty, { displayValue:`${data.qty} szt.`, source:'okap kominowy/wyspowy + montaż AGD' });
    },
    'appliance.microwave.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'microwave');
      return makeFact('appliance.microwave.count', data.qty, { displayValue:`${data.qty} szt.`, source:'mikrofala + montaż AGD' });
    },
    'appliance.washer.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'washer');
      return makeFact('appliance.washer.count', data.qty, { displayValue:`${data.qty} szt.`, source:'pralka + montaż AGD' });
    },
    'appliance.dryer.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'dryer');
      return makeFact('appliance.dryer.count', data.qty, { displayValue:`${data.qty} szt.`, source:'suszarka + montaż AGD' });
    },
    'appliance.coffee_machine.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'coffee_machine');
      return makeFact('appliance.coffee_machine.count', data.qty, { displayValue:`${data.qty} szt.`, source:'ekspres + montaż AGD' });
    },
    'appliance.warming_drawer.count':(roomId, cabinet)=> {
      const data = applianceCountByCode(cabinet, 'warming_drawer');
      return makeFact('appliance.warming_drawer.count', data.qty, { displayValue:`${data.qty} szt.`, source:'podgrzewacz szufladowy + montaż AGD' });
    }
  };

  function doorLaborFacts(roomId, cabinet, cache){
    const rows = cache.hingeRows || getHingeRows(roomId, cabinet);
    const all = hingeCount(rows);
    if(!Array.isArray(rows))return {available:false,known:false};
    // Group split spring/plain requirements back onto their original door first.
    const doors = new Map();
    let unknown = false;
    const det=details(cabinet),hingedLift=text(cabinet.subType)==='uchylne'&&text(det.flapVendor || 'blum')==='blum'&&text(det.flapKind)==='HK-XS';
    rows.filter(req=>!req.auxiliaryForLift||hingedLift).forEach(req=>{
      if(!(Number(req.qty) > 0)) return;
      const key = req.auxiliaryForLift&&hingedLift&&frontCountFromParts(cache.frontParts || [])===1?'lift-front':text(req.doorKey);
      if(!key){unknown = true;return;}
      doors.set(key,(doors.get(key)||0)+Number(req.qty));
    });
    const doorHinges = [...doors.values()].reduce((a,b)=>a+b,0);
    const own = text(details(cabinet).hingeDrilling || 'workshop') === 'workshop';
    const isDoor = text(cabinet.subType)!=='uchylne'||hingedLift;
    return {available:true,all,doors,doorHinges: isDoor ? doorHinges : 0,doorCount:isDoor ? doors.size : 0,
      extra:own && isDoor ? [...doors.values()].reduce((sum,n)=>sum+Math.max(0,n-2),0) : 0,
      drill:own ? all : 0,known:!unknown};
  }
  const LABOR_SOURCE_LABELS = {
    'leg.count':'Liczba nóżek', 'hanger.count':'Liczba zawieszek',
    'hdf.cutout_count':'Otwory HDF i podcięcia boków', 'nut.workshop_count':'Kompletne NUT-y we własnym warsztacie',
    'shelf.adjustable_count':'Półki regulowane', 'shelf.fixed_count':'Półki nieregulowane',
    'hinge.drill_count':'Puszki wiercone w warsztacie', 'hinge.extra_drill_count':'Trzeci i kolejne zawiasy per front',
    'hinge.fitting_count':'Zawiasy i prowadniki — operacje', 'hinge.door_hinge_count':'Zawiasy frontów drzwiowych',
    'hinge.door_count':'Fronty drzwiowe na zawiasach', 'hinge.door_cycle_count':'Fronty drzwiowe + ich zawiasy'
  };
  Object.keys(LABOR_SOURCE_LABELS).forEach(code=>{
    FACT_CALCULATORS[code] = (roomId, cabinet, cache)=>{
      const supports = hardwareRequirements().supportQuantities;
      const q = typeof supports === 'function' ? supports(cabinet) : null;
      let value = null, warning = '', source = 'centralne wymagania szafki';
      if(code === 'leg.count') value = q ? q.legs : null;
      else if(code === 'hanger.count') value = q ? q.hangers : null;
      else if(code === 'hdf.cutout_count' || code === 'nut.workshop_count'){
        const standard = q && q.hanging && q.hdf && ['standardowa','standard'].includes(text(cabinet.subType));
        value = !q?null:standard ? (code === 'hdf.cutout_count' ? 4 : 2) : 0;
        source = 'zatwierdzony standard wiszącej szafki HDF: 2 otwory + 2 podcięcia, 2 własne NUT-y';
      }else if(code.startsWith('shelf.')){
        const shelf = FACT_CALCULATORS['shelf.count'](roomId,cabinet,cache);
        const adjustable = text(details(cabinet).shelfType || 'adjustable') === 'adjustable';
        value = (code === 'shelf.adjustable_count') === adjustable ? shelf.value : 0;
        source = shelf.source + (adjustable ? '; 12 otworów/półkę' : '; 4 otwory/półkę');
      }else{
        const h = doorLaborFacts(roomId,cabinet,cache);
        const values = {'hinge.drill_count':h.drill,'hinge.extra_drill_count':h.extra,'hinge.fitting_count':FC.hardwareLiftCatalog?.hingeFittingCount(roomId,cabinet)??h.all*2,
          'hinge.door_hinge_count':h.doorHinges,'hinge.door_count':h.doorCount,'hinge.door_cycle_count':h.doorHinges+h.doorCount};
        value = h.available===false?null:values[code];
        if(!h.known && ['hinge.extra_drill_count','hinge.door_hinge_count','hinge.door_count','hinge.door_cycle_count'].includes(code)){
          value = null;warning = 'STOP: centralne wymagania nie identyfikują poszczególnych frontów.';
        }
        source = 'centralne wymagania zawiasów: ' + [...h.doors].map(([key,n])=>key+': '+n).join('; ');
      }
      return makeFact(code,value,{hasValue:value != null,displayValue:value == null ? 'brak danych' : value+' szt.',source,warning});
    };
  });

  // New operation quantities reuse the same typed requirement rows as MATERIAL.
  (FC.laborCatalogDefinitions?.PDF_QUANTITY_SOURCES || []).forEach(({code})=>{
    FACT_CALCULATORS[code]=(roomId,cabinet,cache)=>{
      const q=hardwareRequirements().supportQuantities?.(cabinet),standing=text(cabinet.type)==='stojąca';
      const rows=cache.drawerRows || [],n={system_external:0,system_inner:0,box_ball_external:0,box_under_external:0,box_inner:0,box:0,inner:0,runners:0,front_catches:0,box_runners:0,under_catches:0,under_holes:0};
      let unknown=!Array.isArray(cache.drawerRows);
      for(const row of rows){
        if(!(Number(row.qty)>0))continue;
        const derivedUsage=row.explicit?'':({front_drawers:'frontowa',sink_front_drawer:'frontowa',oven_drawer:'frontowa',under_counter_front_drawers:'frontowa',inner_drawers:'wewnętrzna',sink_inner_drawers:'zlewowa',under_counter_inner_drawers:'wewnętrzna'})[row.source];
        const t=row.technical || {},usage=text(t.usage || t.sourceUsage || derivedUsage),inner=['wewnętrzna','zlewowa'].includes(usage),external=usage==='frontowa',count=Number(row.qty);
        const system=t.drawerKind==='system',box=t.drawerKind==='box',under=t.runnerType==='undermount',ball=['ball','roller'].includes(t.runnerType);
        if((!inner&&!external)||(!system&&!box)||(box&&!under&&!ball)){unknown=true;continue;}
        n.runners+=2*count;
        if(system){n[inner?'system_inner':'system_external']+=count;if(external)n.front_catches+=2*count;}
        if(box){n.box+=count;if(inner)n.box_inner+=count;else n[under?'box_under_external':'box_ball_external']+=count;
          if(under){n.under_catches+=2*count;n.under_holes+=2*count;}else n.box_runners+=2*count;}
        if(inner)n.inner+=count;
      }
      n.batch=rows.some(r=>Number(r.qty)>0)?1:0;n.external_batch=n.system_external+n.box_ball_external+n.box_under_external>0?1:0;
      n.system_batch=n.system_external+n.system_inner>0?1:0;n.under_batch=n.under_holes>0?1:0;n.inner_system_batch=n.system_inner>0?1:0;
      const site={cabinet:1,standing:standing?1:0,hanging_hdf:q?.hanging&&q.hdf?1:0,hanging_18:q?.hanging&&!q.hdf&&/18/.test(text(cabinet.backMaterial))?1:0,hangers:q?.hanging?q.hangers:0};
      site.rail_anchors=site.hanging_hdf*2;site.wall_points=site.hanging_18*2;
      site.standing_level=standing&&q?.legs>0?1:0;site.legs=site.standing_level?q.legs:0;site.hanging_level=q?.hanging&&q.hangers>0?1:0;
      const agd={};
      for(const key of ['dishwasher','oven','microwave'])agd[key]=FACT_CALCULATORS['appliance.'+key+'.count'](roomId,cabinet,cache).value;
      agd.dishwasher_fronts=agd.dishwasher?frontCountFromParts(cache.frontParts || []) || frontCountFallback(cabinet):0;
      const workshop={hood:['okap','okap_podszafkowy','okap_teleskopowy'].includes(text(cabinet.subType))?1:0};
      const lift=cache.liftFacts||(cache.liftFacts=FC.hardwareLiftCatalog?.laborFacts(roomId,cabinet,frontCountFromParts(cache.frontParts || []))||{}),cargo=cache.cargoFacts||(cache.cargoFacts=FC.hardwareCargoCatalog?.laborFacts(roomId,cabinet)||{});
      const drawer=code.startsWith('labor.drawer.'),value=drawer?(unknown?null:n[code.slice(13)]):code.startsWith('labor.agd.')?agd[code.slice(10)]:code.startsWith('labor.workshop.')?workshop[code.slice(15)]:code.startsWith('labor.lift.')?lift[code.slice(11)]:code.startsWith('labor.cargo.')?cargo[code.slice(12)]:site[code.slice(11)];
      return makeFact(code,value,{hasValue:value!=null,source:'centralne wymagania szafki i szuflad',warning:/^labor\.(lift|cargo)\./.test(code)&&value==null?'STOP: brak potwierdzonego kompletu okuć lub frontów.':drawer&&unknown?'STOP: brak jednoznacznego rodzaju szuflady, prowadnic lub frontu; zachowano dane bez zgadywania normy.':''});
    };
  });

  function buildCache(roomId, cabinet){
    return {
      frontParts:getFrontParts(roomId, cabinet),
      hingeRows:getHingeRows(roomId, cabinet),
      drawerRows:getDrawerRows(roomId, cabinet)
    };
  }
  function derivedWorkFacts(roomId, cabinet){
    try{
      const api = FC.cabinetDerivedFacts || null;
      if(typeof roomId==='object' || !api || typeof api.getWorkFacts !== 'function') return null;
      if(typeof api.isComputing === 'function' && api.isComputing()) return null;
      return api.getWorkFacts(roomId, cabinet || {}, { recalculate:true, persist:false });
    }catch(_){ return null; }
  }
  function getSourceList(){
    try{
      const api = FC.workQuantitySources;
      return api && typeof api.list === 'function' ? api.list().filter(row=>!row.code.startsWith('realization.')) : [];
    }catch(_){ return []; }
  }
  function calculateFact(source,roomId,cabinet,cache){
      const code = text(source && source.code);
      const calc = FACT_CALCULATORS[code];
      if(typeof calc === 'function'){
        try{ return calc(roomId, cabinet || {}, cache); }
        catch(error){ return makeFact(code, null, { hasValue:false, warning:error && error.message ? error.message : String(error) }); }
      }
      return makeFact(code, null, { hasValue:false, emptyText:'niepodpięte', source:'planowane' });
  }
  function getCabinetFacts(roomId, cabinet){
    const derived = derivedWorkFacts(roomId, cabinet);
    if(Array.isArray(derived)) return derived;
    const calculate=(room=roomId,cab=cabinet)=>{const sources=getSourceList(),cache=buildCache(room,cab||{});return sources.map(source=>calculateFact(source,room,cab,cache));};
    return typeof roomId==='object'&&FC.workQuantityPrepared ? FC.workQuantityPrepared.read(roomId,cabinet,calculate) : calculate();
  }
  function getCabinetFact(roomId, cabinet, code){
    const key = text(code);
    if(typeof roomId==='object'&&FC.workQuantityPrepared?.canPrepare(roomId,cabinet))return getCabinetFacts(roomId,cabinet).find(fact=>fact&&fact.code===key)||null;
    const derived=derivedWorkFacts(roomId,cabinet);
    if(Array.isArray(derived))return derived.find(fact=>fact&&fact.code===key)||null;
    const source=FC.workQuantitySources?.find ? FC.workQuantitySources.find(key) : getSourceList().find(row=>text(row&&row.code)===key);
    return source?calculateFact(source,roomId,cabinet,buildCache(roomId,cabinet||{})):null;
  }
  function buildCabinetFactMap(roomId, cabinet){
    return getCabinetFacts(roomId, cabinet).reduce((acc, fact)=> {
      acc[fact.code] = fact;
      return acc;
    }, {});
  }
  function getRawCabinetFactValues(roomId, cabinet){
    return getCabinetFacts(roomId, cabinet).reduce((acc, fact)=> {
      if(fact && fact.available) acc[fact.code] = fact.value;
      return acc;
    }, {});
  }

  FC.workQuantityFacts = {
    getCabinetFacts,
    listCabinetFacts:getCabinetFacts,
    getCabinetFact,
    buildCabinetFactMap,
    getRawCabinetFactValues,
    _debug:{ clone, volumeM3, frontAreaM2, shelfCount, drawerCount, getDrawerRows, carryingEvaluation }
  };
})();
