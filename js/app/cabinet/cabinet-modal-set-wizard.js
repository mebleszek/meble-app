(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  function getValidationApi(){ return (window.FC && window.FC.cabinetModalValidation) || {}; }
  function getDraftApi(){ return (window.FC && window.FC.cabinetModalDraft) || {}; }
  function getFieldsApi(){ return (window.FC && window.FC.cabinetModalFields) || {}; }
  function getModalApi(){ return (window.FC && window.FC.cabinetModal) || {}; }

  function calcTopForSetSafe(room, blende, sumLowerHeights){
    const api = getValidationApi();
    if(api && typeof api.calcTopForSetSafe === 'function') return api.calcTopForSetSafe(room, blende, sumLowerHeights);
    return 0;
  }

  function addFrontSafe(room, front){
    const api = getValidationApi();
    if(api && typeof api.addFrontSafe === 'function') return api.addFrontSafe(room, front);
    projectData[room].fronts = projectData[room].fronts || [];
    projectData[room].fronts.push(front);
    return front;
  }

  function removeFrontsForSetSafe(room, setId){
    const api = getValidationApi();
    if(api && typeof api.removeFrontsForSetSafe === 'function') return api.removeFrontsForSetSafe(room, setId);
    projectData[room].fronts = (projectData[room].fronts || []).filter(function(front){ return String(front && front.setId) !== String(setId); });
  }

  function populateFrontColorsTo(selectEl, typeVal, selected){
    const api = getFieldsApi();
    if(api && typeof api.populateFrontColorsTo === 'function') return api.populateFrontColorsTo(selectEl, typeVal, selected);
    return null;
  }

  function makeDefaultCabinetDraftForRoom(room){
    const api = getDraftApi();
    if(api && typeof api.makeDefaultCabinetDraftForRoom === 'function') return api.makeDefaultCabinetDraftForRoom(room);
    return null;
  }

  function cloneSafe(value){
    try{
      if(ns.utils && typeof ns.utils.clone === 'function') return ns.utils.clone(value);
    }catch(_){ }
    try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return value; }
  }



  function getFrontSourceApi(){ return (window.FC && window.FC.frontMaterialSource) || {}; }

  function getSetFrontSourceOptions(){
    const api = getFrontSourceApi();
    if(api && Array.isArray(api.SOURCE_OPTIONS)) return api.SOURCE_OPTIONS;
    return [
      { v:'lower', t:'Jak strefa dolna / stojące' },
      { v:'middle', t:'Jak strefa środkowa / moduły' },
      { v:'upper', t:'Jak strefa górna / wiszące' },
      { v:'custom', t:'Własny materiał' }
    ];
  }

  function populateSetFrontSourceOptions(){
    const sel = document.getElementById('setFrontSource');
    if(!sel) return;
    const current = sel.value || 'custom';
    sel.innerHTML = '';
    getSetFrontSourceOptions().forEach((entry)=>{
      const opt = document.createElement('option');
      opt.value = entry.v;
      opt.textContent = entry.t;
      if(entry.v === current) opt.selected = true;
      sel.appendChild(opt);
    });
    if(!sel.value) sel.value = current || 'custom';
  }

  function setMaterialFieldsVisible(visible){
    ['setFrontMaterial','setFrontColor'].forEach((id)=>{
      const el = document.getElementById(id);
      const wrap = el ? el.closest('div') : null;
      if(wrap) wrap.style.display = visible ? '' : 'none';
    });
  }

  function updateSetFrontSourceUI(){
    const sourceEl = document.getElementById('setFrontSource');
    const isCustom = !sourceEl || String(sourceEl.value || 'custom') === 'custom';
    setMaterialFieldsVisible(isCustom);
    const hint = document.getElementById('setFrontHint');
    if(hint){
      hint.textContent = isCustom
        ? 'Własny materiał frontu zestawu. Wybierz materiał i kolor.'
        : 'Fronty zestawu pobiorą materiał ze wskazanej strefy pomieszczenia.';
    }
  }

  function getSetFrontSourceSpecFromUI(frontMaterial, frontColor){
    const sourceEl = document.getElementById('setFrontSource');
    const source = sourceEl ? String(sourceEl.value || 'custom') : 'custom';
    return { source, material: frontMaterial || '', color: frontColor || '' };
  }

  function resolveSetFrontMaterial(room, sourceSpec, fallback){
    const api = getFrontSourceApi();
    try{
      if(api && typeof api.resolveSetFront === 'function') return api.resolveSetFront(room, sourceSpec, fallback);
    }catch(_){ }
    return { source:'custom', material:(fallback && fallback.material) || 'laminat', color:(fallback && fallback.color) || '', label:'własny' };
  }

  function serializeSetFrontSource(resolved, sourceSpec){
    const api = getFrontSourceApi();
    try{
      if(api && typeof api.serializeSourceForFront === 'function') return Object.assign({}, api.serializeSourceForFront(resolved), sourceSpec || {});
    }catch(_){ }
    return Object.assign({ source:(resolved && resolved.source) || 'custom', label:(resolved && resolved.label) || '' }, sourceSpec || {});
  }

  function uidSafe(){
    try{
      if(ns.utils && typeof ns.utils.uid === 'function') return ns.utils.uid();
    }catch(_){ }
    return String(Date.now()) + Math.random();
  }

  function showCabinetInfo(title, message){
    try{
      if(ns.infoBox && typeof ns.infoBox.open === 'function'){
        ns.infoBox.open({ title:String(title || 'Informacja'), message:String(message || '') });
        return;
      }
    }catch(_){ }
    try{ console.warn('[cabinetSetWizard]', title, message); }catch(_){ }
  }

  function renderCabinetModalSafe(){
    try{
      const api = getModalApi();
      if(api && typeof api.renderCabinetModal === 'function') return api.renderCabinetModal();
    }catch(_){ }
    try{ if(typeof renderCabinetModal === 'function') return renderCabinetModal(); }catch(_){ }
    return null;
  }

  function closeCabinetModalSafe(){
    try{
      const api = getModalApi();
      if(api && typeof api.closeCabinetModal === 'function') return api.closeCabinetModal();
    }catch(_){ }
    try{ if(typeof closeCabinetModal === 'function') return closeCabinetModal(); }catch(_){ }
    try{ const modal = document.getElementById('cabinetModal'); if(modal) modal.style.display = 'none'; }catch(_){ }
    try{
      document.documentElement.classList.remove('modal-lock');
      document.body.classList.remove('modal-lock');
    }catch(_){ }
    return null;
  }

  function renderCabinetsSafe(){
    try{ if(typeof renderCabinets === 'function') return renderCabinets(); }catch(_){ }
    try{
      if(ns.views && typeof ns.views.renderCabinets === 'function') return ns.views.renderCabinets();
    }catch(_){ }
    return null;
  }

  function openCabinetModalSurface(){
    const modal = document.getElementById('cabinetModal');
    if(modal){
      modal.style.display = 'flex';
      try{
        modal.classList.add('modal-open-guard');
        requestAnimationFrame(function(){
          setTimeout(function(){
            try{ modal.classList.remove('modal-open-guard'); }catch(_){ }
          }, 260);
        });
      }catch(_){ }
    }
    try{
      document.documentElement.classList.add('modal-lock');
      document.body.classList.add('modal-lock');
    }catch(_){ }
  }

  function refreshSetLaunchers(){
    try{
      const launcherApi = window.FC && window.FC.cabinetChoiceLaunchers;
      if(launcherApi && typeof launcherApi.refreshCabinetChoices === 'function') launcherApi.refreshCabinetChoices(document.getElementById('setWizardArea'));
      else {
        if(launcherApi && typeof launcherApi.mountDynamicSelectLaunchers === 'function') launcherApi.mountDynamicSelectLaunchers(document.getElementById('setFrontBlock'));
        if(launcherApi && typeof launcherApi.mountVisibleFallbackLaunchers === 'function') launcherApi.mountVisibleFallbackLaunchers(document.getElementById('setWizardArea'));
      }
    }catch(_){ }
  }

  function syncSetFrontSelectors(opts){
    const cfg = Object.assign({ keepColor:false, selectedColor:'' }, opts || {});
    const matSel = document.getElementById('setFrontMaterial');
    const colSel = document.getElementById('setFrontColor');
    if(!matSel || !colSel) return;

    const requestedColor = cfg.keepColor ? String(colSel.value || '') : String(cfg.selectedColor || '');
    populateFrontColorsTo(colSel, matSel.value || 'laminat', requestedColor);

    if(!colSel.value && colSel.options && colSel.options.length){
      colSel.value = String(colSel.options[0].value || '');
    }

    try{
      colSel.dispatchEvent(new Event('change', { bubbles:true }));
    }catch(_){ }

    updateSetFrontSourceUI();
    refreshSetLaunchers();
  }

  function text(value){ return String(value == null ? '' : value).trim(); }

  function firstLaminatName(){
    try{
      const list = Array.isArray(materials) ? materials : [];
      const hit = list.find(function(mat){ return mat && String(mat.materialType || '') === 'laminat'; });
      return text(hit && hit.name);
    }catch(_){ return ''; }
  }

  function getLowerZoneMaterialDefaults(room){
    const baseLaminat = firstLaminatName();
    const fallback = {
      bodyColor: baseLaminat,
      frontMaterial: 'laminat',
      frontColor: baseLaminat,
      backMaterial: 'HDF 3mm biała',
      openingSystem: 'uchwyt klienta'
    };
    try{
      if(ns.roomPreferences && typeof ns.roomPreferences.resolveZoneDefaults === 'function'){
        return ns.roomPreferences.resolveZoneDefaults(room, 'lower', fallback);
      }
    }catch(_){ }
    return fallback;
  }

  function getSetBaseDraft(room){
    return getLowerZoneMaterialDefaults(room);
  }

  function getSetMaterialsApi(){ return (window.FC && window.FC.cabinetModalSetMaterials) || {}; }

  function populateSetMaterialSelectors(defaults){
    const api = getSetMaterialsApi();
    if(api && typeof api.populateSelectors === 'function') return api.populateSelectors(defaults || {});
    return null;
  }

  function getSetMaterialSpecFromUI(room){
    const base = getSetBaseDraft(room);
    const api = getSetMaterialsApi();
    if(api && typeof api.getSpec === 'function') return api.getSpec(base);
    return {
      bodyColor: String(base.bodyColor || ''),
      backMaterial: String(base.backMaterial || 'HDF 3mm biała'),
      openingSystem: String(base.openingSystem || 'uchwyt klienta')
    };
  }

  function renderSetTiles(){
    const wrap = document.getElementById('setTiles');
    if(!wrap) return;
    wrap.innerHTML = '';

    const PRESET_ICON_VERSION = '20260418_set_preset_icons_v1';
    const presets = [
      {
        id:'A',
        title:'Dół + Dół + Moduł',
        desc:'Dwie dolne szafki obok siebie i moduł na górze.',
        icon:'assets/set-presets/preset-a.svg'
      },
      {
        id:'C',
        title:'Dół + Moduł',
        desc:'Dolna szafka i moduł na całej szerokości.',
        icon:'assets/set-presets/preset-c.svg'
      },
      {
        id:'D',
        title:'Dół + Moduł + Moduł',
        desc:'Dolna szafka, moduł środkowy i górny.',
        icon:'assets/set-presets/preset-d.svg'
      }
    ];

    presets.forEach(function(p){
      const tile = document.createElement('div');
      tile.className = 'mini-tile' + (cabinetModalState.setPreset === p.id ? ' selected' : '');
      tile.setAttribute('data-preset', p.id);
      tile.innerHTML = `
        <div class="mini-head">
          <img src="${p.icon}?v=${PRESET_ICON_VERSION}" class="mini-svg" alt="" aria-hidden="true" />
          <div>
            <div class="mini-title">${p.title}</div>
            <div class="muted-tag xs">Zestaw standardowy</div>
          </div>
        </div>
        <div class="mini-desc">${p.desc}</div>
      `;
      tile.addEventListener('click', function(){
        cabinetModalState.setPreset = p.id;
        renderCabinetModalSafe();
      });
      wrap.appendChild(tile);
    });
  }

  function renderSetParamsUI(presetId){
    const room = uiState.roomType;
    const s = projectData[room].settings;
    const paramsWrap = document.getElementById('setParams');
    const unit = window.FC.cabinetModalFields?.dimensions?.();
    const mm = unit?.name==='mm';
    if(!paramsWrap) return;
    paramsWrap.innerHTML = '';
    if(!presetId){ paramsWrap.style.display='none'; return; }

    paramsWrap.style.display='grid';
    try{ paramsWrap.classList.add('set-param-grid'); }catch(_){ }

    function addInput(id,label,value,extra){
      const d = document.createElement('div');
      d.className = 'set-param-field';
      d.innerHTML = `<label for="${id}" class="set-param-field__label">${mm?label.replace('(cm)','(mm)'):label}</label><input class="set-param-field__control" id="${id}" inputmode="decimal" type="number" value="${unit?.display(value) ?? value}" ${extra || ''}/>`;
      paramsWrap.appendChild(d);
    }
    function addReadonly(id,label,value){
      const d = document.createElement('div');
      d.className = 'set-param-field set-param-field--readonly';
      d.innerHTML = `<label for="${id}" class="set-param-field__label">${label}${mm?' · mm':''}</label><input class="set-param-field__control" id="${id}" type="number" value="${unit?.display(value) ?? value}" disabled />`;
      paramsWrap.appendChild(d);
    }

    const defaultBlende = Number(s.ceilingBlende) || 0;

    if(presetId === 'A'){
      addInput('setW1','Szer. lewa (cm)', 60);
      addInput('setW2','Szer. prawa (cm)', 60);
      addInput('setHBottom','Wys. dolnych (cm)', Number(s.bottomHeight)||82);
      addInput('setDBottom','Głębokość dolnych (cm)', 51);
      addInput('setBlende','Blenda (cm)', defaultBlende);
      addReadonly('setHTopResult','Wys. górnego (wynikowa)', calcTopForSetSafe(room, defaultBlende, Number(s.bottomHeight)||82));
      addReadonly('setDTopResult',mm?'Głęb. górnego (dół − 10 mm)':'Głęb. górnego (dół-1)', Math.max(0, 51-1));
    }

    if(presetId === 'C'){
      addInput('setW','Szerokość (cm)', 60);
      addInput('setHBottom','Wys. dolnego z nogami (cm)', Number(s.bottomHeight)||82);
      addInput('setDBottom','Głębokość dolnego (cm)', 51);
      addInput('setBlende','Blenda (cm)', defaultBlende);
      addReadonly('setHTopResult','Wys. górnego (wynikowa)', calcTopForSetSafe(room, defaultBlende, Number(s.bottomHeight)||82));
      addReadonly('setDTopResult',mm?'Głęb. górnego (dół − 10 mm)':'Głęb. górnego (dół-1)', Math.max(0, 51-1));
    }

    if(presetId === 'D'){
      addInput('setW','Szerokość (cm)', 60);
      addInput('setHBottom','Wys. dolnego z nogami (cm)', Number(s.bottomHeight)||82);
      addInput('setHMiddle','Wys. środkowego (cm)', 100);
      addInput('setDBottom','Głębokość dolnego (cm)', 51);
      addInput('setBlende','Blenda (cm)', defaultBlende);
      addReadonly('setHTopResult','Wys. górnego (wynikowa)', calcTopForSetSafe(room, defaultBlende, (Number(s.bottomHeight)||82) + 100));
      addReadonly('setDTopResult',mm?'Głęb. modułów (dół − 10 mm)':'Głęb. modułów (dół-1)', Math.max(0, 51-1));
    }

    wireSetParamsLiveUpdate(presetId);
  }

  function wireSetParamsLiveUpdate(presetId){
    const room = uiState.roomType;
    const s = projectData[room].settings;
    const unit = window.FC.cabinetModalFields?.dimensions?.();

    function val(id, fallback){
      const el = document.getElementById(id);
      if(!el?.value) return fallback || 0;
      return unit?.read(el.value) ?? Number(el.value);
    }

    function update(){
      const bl = val('setBlende', Number(s.ceilingBlende)||0);

      if(presetId === 'A'){
        const db = val('setDBottom', 51);
        const hB = val('setHBottom', Number(s.bottomHeight)||82);
        const ht = calcTopForSetSafe(room, bl, hB);
        const dt = Math.max(0, Math.round((db - 1) * 10)/10);
        const htEl = document.getElementById('setHTopResult');
        const dtEl = document.getElementById('setDTopResult');
        if(htEl) htEl.value = unit?.display(ht) ?? ht;
        if(dtEl) dtEl.value = unit?.display(dt) ?? dt;
      }

      if(presetId === 'C'){
        const db = val('setDBottom', 51);
        const hB = val('setHBottom', Number(s.bottomHeight)||82);
        const ht = calcTopForSetSafe(room, bl, hB);
        const dt = Math.max(0, Math.round((db - 1) * 10)/10);
        const htEl = document.getElementById('setHTopResult');
        const dtEl = document.getElementById('setDTopResult');
        if(htEl) htEl.value = unit?.display(ht) ?? ht;
        if(dtEl) dtEl.value = unit?.display(dt) ?? dt;
      }

      if(presetId === 'D'){
        const db = val('setDBottom', 51);
        const hb = val('setHBottom', Number(s.bottomHeight)||82);
        const hm = val('setHMiddle', 100);
        const ht = calcTopForSetSafe(room, bl, (hb + hm));
        const dt = Math.max(0, Math.round((db - 1) * 10)/10);
        const htEl = document.getElementById('setHTopResult');
        const dtEl = document.getElementById('setDTopResult');
        if(htEl) htEl.value = unit?.display(ht) ?? ht;
        if(dtEl) dtEl.value = unit?.display(dt) ?? dt;
      }
    }

    ['setDBottom','setBlende','setHBottom','setHMiddle'].forEach(function(id){
      const el = document.getElementById(id);
      if(el) el.addEventListener('input', update);
    });

    update();
  }

  function renderSetWizardMode(opts){
    const isSetEdit = !!(opts && opts.isSetEdit);
    const saveTopBtn = opts && opts.saveTopBtn;
    const setArea = document.getElementById('setWizardArea');
    if(!setArea) return false;

    if(!cabinetModalState.setPreset){
      cabinetModalState.setPreset = 'A';
    }

    setArea.style.display = 'block';
    renderSetTiles();

    if(saveTopBtn){
      saveTopBtn.style.display = 'inline-flex';
      saveTopBtn.disabled = false;
      saveTopBtn.textContent = isSetEdit ? 'Zapisz zmiany' : 'Dodaj';
    }

    if(isSetEdit){
      document.querySelectorAll('#setTiles .mini-tile').forEach(function(tile){
        tile.style.pointerEvents = 'none';
        tile.style.opacity = '0.8';
      });
      if(document.getElementById('setWizardCreate')) document.getElementById('setWizardCreate').textContent = 'Zapisz zmiany';
      if(document.getElementById('setWizardTitle')) document.getElementById('setWizardTitle').textContent = 'Zestaw (edycja)';
      if(document.getElementById('setWizardDesc')) document.getElementById('setWizardDesc').textContent = 'Zmieniasz parametry zestawu. Program przeliczy korpusy i fronty.';
    } else {
      if(document.getElementById('setWizardCreate')) document.getElementById('setWizardCreate').textContent = 'Dodaj';
      if(document.getElementById('setWizardTitle')) document.getElementById('setWizardTitle').textContent = 'Zestaw';
      if(document.getElementById('setWizardDesc')) document.getElementById('setWizardDesc').textContent = 'Wybierz standardowy układ. Program doda kilka korpusów oraz fronty.';
    }

    const hasPreset = !!cabinetModalState.setPreset;
    renderSetParamsUI(cabinetModalState.setPreset);
    if(document.getElementById('setParams')) document.getElementById('setParams').style.display = hasPreset ? 'grid' : 'none';

    const materialBlock = document.getElementById('setMaterialBlock');
    if(materialBlock) materialBlock.style.display = hasPreset ? 'block' : 'none';

    const frontBlock = document.getElementById('setFrontBlock');
    if(frontBlock) frontBlock.style.display = hasPreset ? 'block' : 'none';

    if(hasPreset){
      const cntSel = document.getElementById('setFrontCount');
      const sourceSel = document.getElementById('setFrontSource');
      const matSel = document.getElementById('setFrontMaterial');

      populateSetMaterialSelectors(getSetBaseDraft(uiState.roomType));
      populateSetFrontSourceOptions();
      if(cntSel && !cntSel.value) cntSel.value = '2';
      if(sourceSel && !sourceSel.value) sourceSel.value = 'custom';
      if(matSel && !matSel.value) matSel.value = 'laminat';
      syncSetFrontSelectors({ keepColor:true });

      if(sourceSel){
        sourceSel.onchange = function(){ updateSetFrontSourceUI(); refreshSetLaunchers(); };
      }
      if(matSel){
        matSel.onchange = function(){ syncSetFrontSelectors({ selectedColor:'' }); };
      }
      ['setBodyColor','setBackMaterial','setOpeningSystem'].forEach(function(id){
        const el = document.getElementById(id);
        if(el){
          // Preserve conditional mounting and handle controls.
          const updateBack = id !== 'setBodyColor' ? el.onchange : null;
          el.onchange = function(){ if(updateBack) updateBack.call(this); refreshSetLaunchers(); };
        }
      });

      const hint = document.getElementById('setFrontHint');
      const updateHint = function(){
        if(!hint || !cntSel) return;
        const c = Number(cntSel.value || 1);
        if(c === 1) hint.textContent = 'Powstanie 1 front (na całą szerokość zestawu) o wysokości sumy segmentów.';
        else hint.textContent = 'Powstaną 2 fronty. Dla zestawu A: lewy/prawy. Dla pionów: po 1/2 szerokości każdy.';
      };
      if(cntSel) cntSel.onchange = updateHint;
      updateHint();
      if(!isSetEdit)ns.cabinetFrontServices?.bindSet(projectData[uiState.roomType]);
    }

    refreshSetLaunchers();
    return true;
  }

  function isSetModeActive(){
    const setArea = document.getElementById('setWizardArea');
    return !!((cabinetModalState && cabinetModalState.chosen === 'zestaw') ||
      (cabinetModalState && cabinetModalState.setEditId) ||
      (setArea && setArea.style.display === 'block'));
  }


  function createFrontsForSet(room, presetId, frontCount, frontMaterial, frontColor, dims, setId, setNumber, frontSource){
    frontCount = Number(frontCount || 1);

    if(presetId === 'A'){
      const w1 = Number(dims && dims.w1 || 0);
      const w2 = Number(dims && dims.w2 || 0);
      const totalH = Number(dims && dims.hB || 0) + Number(dims && dims.hTop || 0);
      if(frontCount === 1){
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w1 + w2, height: totalH, note: `Zestaw ${setNumber}: 1 front`, frontMaterialSource: frontSource || null });
      } else {
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w1, height: totalH, note: `Zestaw ${setNumber}: front lewy`, frontMaterialSource: frontSource || null });
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w2, height: totalH, note: `Zestaw ${setNumber}: front prawy`, frontMaterialSource: frontSource || null });
      }
      return;
    }

    if(presetId === 'C'){
      const w = Number(dims && dims.w || 0);
      const totalH = Number(dims && dims.hB || 0) + Number(dims && dims.hTop || 0);
      if(frontCount === 1){
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w, height: totalH, note: `Zestaw ${setNumber}: 1 front`, frontMaterialSource: frontSource || null });
      } else {
        const half = Math.round((w / 2) * 10) / 10;
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: half, height: totalH, note: `Zestaw ${setNumber}: front 1/2`, frontMaterialSource: frontSource || null });
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w - half, height: totalH, note: `Zestaw ${setNumber}: front 2/2`, frontMaterialSource: frontSource || null });
      }
      return;
    }

    if(presetId === 'D'){
      const w = Number(dims && dims.w || 0);
      const totalH = Number(dims && dims.hB || 0) + Number(dims && dims.hM || 0) + Number(dims && dims.hTop || 0);
      if(frontCount === 1){
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w, height: totalH, note: `Zestaw ${setNumber}: 1 front`, frontMaterialSource: frontSource || null });
      } else {
        const half = Math.round((w / 2) * 10) / 10;
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: half, height: totalH, note: `Zestaw ${setNumber}: front 1/2`, frontMaterialSource: frontSource || null });
        addFrontSafe(room, { setId:setId, setNumber:setNumber, material: frontMaterial, color: frontColor, width: w - half, height: totalH, note: `Zestaw ${setNumber}: front 2/2`, frontMaterialSource: frontSource || null });
      }
    }
  }

  function getSetParamsFromUI(presetId){
    const room = uiState.roomType;
    const s = projectData[room].settings;
    const unit = window.FC.cabinetModalFields?.dimensions?.();

    function num(id, fallback){
      const el = document.getElementById(id);
      if(!el?.value) return fallback || 0;
      return unit?.read(el.value) ?? Number(el.value);
    }

    const blende = num('setBlende', Number(s.ceilingBlende)||0);
    const dBottom = num('setDBottom', 51);
    const dModule = Math.max(0, Math.round((dBottom - 1)*10)/10);

    if(presetId === 'A'){
      const w1 = num('setW1', 60);
      const w2 = num('setW2', 60);
      const hB = num('setHBottom', Number(s.bottomHeight)||82);
      const hTop = calcTopForSetSafe(room, blende, hB);
      return { presetId:presetId, w1:w1, w2:w2, hB:hB, hTop:hTop, dBottom:dBottom, dModule:dModule, blende:blende };
    }
    if(presetId === 'C'){
      const w = num('setW', 60);
      const hB = num('setHBottom', Number(s.bottomHeight)||82);
      const hTop = calcTopForSetSafe(room, blende, hB);
      return { presetId:presetId, w:w, hB:hB, hTop:hTop, dBottom:dBottom, dModule:dModule, blende:blende };
    }
    if(presetId === 'D'){
      const w = num('setW', 60);
      const hB = num('setHBottom', Number(s.bottomHeight)||82);
      const hM = num('setHMiddle', 100);
      const hTop = calcTopForSetSafe(room, blende, (hB + hM));
      return { presetId:presetId, w:w, hB:hB, hM:hM, hTop:hTop, dBottom:dBottom, dModule:dModule, blende:blende };
    }
    return null;
  }

  function fillSetParamsUIFromSet(set){
    if(!set) return;
    renderSetParamsUI(set.presetId);

    const p = set.params || {};
    const unit = window.FC.cabinetModalFields?.dimensions?.();
    function setVal(id,v){
      const el = document.getElementById(id);
      if(el && v != null && !el.disabled) el.value = unit?.display(v) ?? v;
    }

    if(set.presetId === 'A'){
      setVal('setW1', p.w1);
      setVal('setW2', p.w2);
      setVal('setHBottom', p.hB);
      setVal('setDBottom', p.dBottom);
      setVal('setBlende', p.blende);
    }
    if(set.presetId === 'C'){
      setVal('setW', p.w);
      setVal('setHBottom', p.hB);
      setVal('setDBottom', p.dBottom);
      setVal('setBlende', p.blende);
    }
    if(set.presetId === 'D'){
      setVal('setW', p.w);
      setVal('setHBottom', p.hB);
      setVal('setHMiddle', p.hM);
      setVal('setDBottom', p.dBottom);
      setVal('setBlende', p.blende);
    }

    const cntSel = document.getElementById('setFrontCount');
    const sourceSel = document.getElementById('setFrontSource');
    const matSel = document.getElementById('setFrontMaterial');
    const colSel = document.getElementById('setFrontColor');
    const bodySel = document.getElementById('setBodyColor');
    const backSel = document.getElementById('setBackMaterial');
    const openingSel = document.getElementById('setOpeningSystem');

    populateSetMaterialSelectors(Object.assign({}, getSetBaseDraft(uiState.roomType), {
      bodyColor: set.bodyColor || '',
      backMaterial: set.backMaterial || '',
      backPosition:set.backPosition||'',
      handleOrientation:ns.cabinetHandles?.get(projectData[uiState.roomType],set)?.orientation||'horizontal',
      openingSystem: set.openingSystem || ''
    }));
    if(bodySel && set.bodyColor) bodySel.value = set.bodyColor;
    if(backSel && set.backMaterial) backSel.value = set.backMaterial;
    if(openingSel && set.openingSystem) openingSel.value = set.openingSystem;

    populateSetFrontSourceOptions();
    if(cntSel && set.frontCount) cntSel.value = String(set.frontCount);
    if(sourceSel){
      const spec = getFrontSourceApi().normalizeSetSource ? getFrontSourceApi().normalizeSetSource(set, { source:'custom' }) : (set.frontSource || { source:'custom' });
      sourceSel.value = String((spec && spec.source) || 'custom');
    }
    if(matSel && set.frontMaterial) matSel.value = set.frontMaterial;
    if(colSel){
      syncSetFrontSelectors({ selectedColor:set.frontColor || '' });
      colSel.value = set.frontColor || colSel.value;
    }
    updateSetFrontSourceUI();

    wireSetParamsLiveUpdate(set.presetId);
    ns.cabinetFrontServices?.bindSet(projectData[uiState.roomType],set);
  }

  function getNextSetNumber(room){
    const arr = projectData[room].sets || [];
    let max = 0;
    arr.forEach(function(set){ if(typeof set.number === 'number') max = Math.max(max, set.number); });
    return max + 1;
  }

  function openSetWizardForEdit(setId){
    setId = String(setId);
    const room = uiState.roomType;
    if(!room) return;
    const list = Array.isArray(projectData[room] && projectData[room].sets) ? projectData[room].sets : [];
    const set = list.find(function(item){ return String(item && item.id) === setId; });
    if(!set){ showCabinetInfo('Brak zestawu', 'Nie znaleziono zestawu do edycji.'); return; }

    const draftApi = getDraftApi();
    if(draftApi && typeof draftApi.beginSetEditState === 'function') draftApi.beginSetEditState(setId, set);
    else {
      cabinetModalState.mode = 'add';
      cabinetModalState.editingId = null;
      cabinetModalState.setEditId = setId;
      cabinetModalState.chosen = 'zestaw';
      cabinetModalState.setPreset = set.presetId;
      cabinetModalState.draft = null;
    }

    renderCabinetModalSafe();
    fillSetParamsUIFromSet(set);
    openCabinetModalSurface();
  }

  function createOrUpdateSetFromWizard(){
    const save=decision=>ns.applicationWrite ? ns.applicationWrite.draftHandler(()=>saveSetDraft(decision))() : saveSetDraft(decision);
    return ns.cabinetModalFinalize.confirmSet?.(save)??save();
  }

  function saveSetDraft(decision){
    try{
      const state = (window.FC && FC.uiState && typeof FC.uiState.get === 'function') ? FC.uiState.get() : (typeof uiState !== 'undefined' ? uiState : {});
      const room = state.roomType || (uiState && uiState.roomType);
      if(!room){ showCabinetInfo('Brak pomieszczenia', 'Wybierz pomieszczenie.'); return false; }

      const presetId =
        ((typeof cabinetModalState !== 'undefined' && cabinetModalState && cabinetModalState.setPreset) ? cabinetModalState.setPreset : null)
        || (document.querySelector('#setTiles .mini-tile.selected') && document.querySelector('#setTiles .mini-tile.selected').getAttribute('data-preset'))
        || (document.querySelector('#setTiles .mini-tile') && document.querySelector('#setTiles .mini-tile').getAttribute('data-preset'))
        || null;

      if(!presetId){
        showCabinetInfo('Brak zestawu', 'Wybierz zestaw.');
        return false;
      }

      if(typeof cabinetModalState !== 'undefined' && cabinetModalState){
        cabinetModalState.setPreset = presetId;
      }

      const params = getSetParamsFromUI(presetId);
      if(!params){ showCabinetInfo('Brak parametrów', 'Brak parametrów zestawu.'); return false; }

      const cntEl = document.getElementById('setFrontCount');
      const matEl = document.getElementById('setFrontMaterial');
      const colEl = document.getElementById('setFrontColor');
      const bodyEl = document.getElementById('setBodyColor');
      const backEl = document.getElementById('setBackMaterial');
      const openingEl = document.getElementById('setOpeningSystem');
      if(!cntEl || !matEl || !colEl || !bodyEl || !backEl || !openingEl){
        showCabinetInfo('Brak pól zestawu', 'Brak pól zestawu (korpus / plecy / otwieranie / fronty). Wybierz preset i spróbuj ponownie.');
        return false;
      }

      const formMaterials = getSetMaterialSpecFromUI(room);
      if(ns.cabinetFrontServices?.complete(null,showCabinetInfo)===false)return false;
      const oldSet=projectData[room]?.sets?.find(s=>s.id===cabinetModalState.setEditId);
      if(oldSet?.handleFitSku&&ns.cabinetModalSetMaterials.handleDraft(room)?.cab.handleFitSku)formMaterials.handleFitSku=oldSet.handleFitSku;
      const setMaterials=ns.cabinetModalFinalize.applyHandleDecision?.(formMaterials,decision)||formMaterials;
      const handles={...(setMaterials.handleOrientation?{handleOrientation:setMaterials.handleOrientation}:{}),...(setMaterials.handleFitSku?{handleFitSku:setMaterials.handleFitSku}:{})};
      if(setMaterials.backMaterial==='18 mm pod kolor korpusu'&&!['internal','external'].includes(setMaterials.backPosition)){showCabinetInfo('Wybierz montaż pleców','Plecy 18 mm wymagają wyboru: wewnętrzne albo zewnętrzne.');return false;}
      const frontCount = setMaterials.frontCount||Number(cntEl.value || 1);
      const customFrontMaterial = matEl.value || 'laminat';
      const customFrontColor = colEl.value || '';
      const frontSourceSpec = getSetFrontSourceSpecFromUI(customFrontMaterial, customFrontColor);
      const resolvedFront = resolveSetFrontMaterial(room, frontSourceSpec, { source:'custom', material:customFrontMaterial, color:customFrontColor });
      const frontMaterial = resolvedFront.material || customFrontMaterial || 'laminat';
      const frontColor = resolvedFront.color || customFrontColor || '';
      const serializedFrontSource = serializeSetFrontSource(resolvedFront, frontSourceSpec);

      const finalize = ns.cabinetModalFinalize;
      if(!finalize.beginCabinetDraft()) return false;
      projectData[room] = projectData[room] || { cabinets:[], settings:{} };
      projectData[room].cabinets = Array.isArray(projectData[room].cabinets) ? projectData[room].cabinets : [];
      projectData[room].sets = Array.isArray(projectData[room].sets) ? projectData[room].sets : [];

      const isEdit = !!(cabinetModalState && cabinetModalState.setEditId);
      const setId = isEdit ? cabinetModalState.setEditId : uidSafe();

      const setNumber=isEdit&&typeof oldSet?.number==='number'?oldSet.number:getNextSetNumber(room);
      if(isEdit)finalize.syncHandleLayout?.(projectData[room],setId,setMaterials,decision);

      const base = makeDefaultCabinetDraftForRoom(room) || {};
      const priorMembers = isEdit ? projectData[room].cabinets.filter(cab=>cab.setId===setId) : [];

      function finalizeCab(cab){
        const out = cab || {};
        out.id = priorMembers.find(cab=>cab.setRole===out.setRole)?.id || uidSafe();
        if(!out.details) out.details = cloneSafe(base.details || {});
        out.bodyColor = setMaterials.bodyColor || out.bodyColor || base.bodyColor;
        out.frontMaterial = frontMaterial || out.frontMaterial || base.frontMaterial || 'laminat';
        if(frontColor){
          out.frontColor = frontColor;
        }else if(!out.frontColor){
          const first = (typeof materials !== 'undefined' && Array.isArray(materials)) ? materials.find(function(m){ return m && m.materialType === out.frontMaterial; }) : null;
          out.frontColor = first ? first.name : '';
        }
        Object.assign(out,handles);
        out.openingSystem = setMaterials.openingSystem || out.openingSystem || base.openingSystem || 'uchwyt klienta';
        ns.cabinetFrontServices?.applySet(out);
        if(out.frontService&&decision?.changes?.frontCount&&decision.changes.frontCount!==Number(cntEl.value))delete out.frontService.sides;
        if(frontMaterial==='lakier'&&frontSourceSpec.source!=='custom'){
          const swatch=ns.roomPreferences?.resolveZoneDefaults?.(room,frontSourceSpec.source,{}).frontLacquer;
          if(swatch)out.frontLacquer=cloneSafe(swatch);
        }
        out.backMaterial = setMaterials.backMaterial || out.backMaterial || base.backMaterial || 'HDF 3mm biała';
        if(setMaterials.backPosition)out.details.backPosition=setMaterials.backPosition;
        out.setId = setId;
        out.setPreset = presetId;
        out.setNumber = setNumber;
        out.setName = `Zestaw ${setNumber}`;
        return out;
      }

      if(isEdit){
        projectData[room].cabinets = projectData[room].cabinets.filter(function(cab){ return cab && cab.setId !== setId; });
        removeFrontsForSetSafe(room, setId);
      }

      const created = [];

      if(presetId === 'A'){
        const cab1 = finalizeCab(Object.assign({}, cloneSafe(base), { type:'stojąca', subType:'standardowa', width:params.w1, height:params.hB, depth:params.dBottom, setRole:'dolny_lewy', frontCount:2 }));
        const cab2 = finalizeCab(Object.assign({}, cloneSafe(base), { type:'stojąca', subType:'standardowa', width:params.w2, height:params.hB, depth:params.dBottom, setRole:'dolny_prawy', frontCount:2 }));
        const top = finalizeCab(Object.assign({}, cloneSafe(base), { type:'moduł', subType:'standardowa', width:(params.w1+params.w2), height:params.hTop, depth:params.dModule, setRole:'gorny_modul', frontCount:0 }));
        created.push(cab1, cab2, top);
        createFrontsForSet(room, 'A', frontCount, frontMaterial, frontColor, {w1:params.w1, w2:params.w2, hB:params.hB, hTop:params.hTop}, setId, setNumber, serializedFrontSource);
      }

      if(presetId === 'C'){
        const bottom = finalizeCab(Object.assign({}, cloneSafe(base), { type:'stojąca', subType:'standardowa', width:params.w, height:params.hB, depth:params.dBottom, setRole:'dolny', frontCount:2 }));
        const top = finalizeCab(Object.assign({}, cloneSafe(base), { type:'moduł', subType:'standardowa', width:params.w, height:params.hTop, depth:params.dModule, setRole:'gorny_modul', frontCount:0 }));
        created.push(bottom, top);
        createFrontsForSet(room, 'C', frontCount, frontMaterial, frontColor, {w:params.w, hB:params.hB, hTop:params.hTop}, setId, setNumber, serializedFrontSource);
      }

      if(presetId === 'D'){
        const bottom = finalizeCab(Object.assign({}, cloneSafe(base), { type:'stojąca', subType:'standardowa', width:params.w, height:params.hB, depth:params.dBottom, setRole:'dolny', frontCount:2 }));
        const middle = finalizeCab(Object.assign({}, cloneSafe(base), { type:'moduł', subType:'standardowa', width:params.w, height:params.hM, depth:params.dModule, setRole:'srodkowy_modul', frontCount:0 }));
        const top = finalizeCab(Object.assign({}, cloneSafe(base), { type:'moduł', subType:'standardowa', width:params.w, height:params.hTop, depth:params.dModule, setRole:'gorny_modul', frontCount:0 }));
        created.push(bottom, middle, top);
        createFrontsForSet(room, 'D', frontCount, frontMaterial, frontColor, {w:params.w, hB:params.hB, hM:params.hM, hTop:params.hTop}, setId, setNumber, serializedFrontSource);
      }

      created.forEach(function(cab){ projectData[room].cabinets.push(cab); });
      try{
        const factsApi = FC.cabinetDerivedFacts || null;
        if(factsApi && typeof factsApi.ensureCabinetFacts === 'function'){
          created.forEach(function(cab){ factsApi.ensureCabinetFacts(room, cab, { recalculate:true }); });
        }
      }catch(_){ }

      const setRecord = { id:setId, presetId:presetId, number:setNumber, params:params, bodyColor:setMaterials.bodyColor, backMaterial:setMaterials.backMaterial,...(setMaterials.backPosition?{backPosition:setMaterials.backPosition}:{}), openingSystem:setMaterials.openingSystem,...handles, frontCount:frontCount, frontMaterial:frontMaterial, frontColor:frontColor, frontSource:serializedFrontSource };
      if(isEdit){
        projectData[room].sets = projectData[room].sets.map(function(set){ return set && set.id === setId ? setRecord : set; });
      } else {
        projectData[room].sets.push(setRecord);
      }

      finalize.persistProjectAndUi();
      const complete = ()=>{ ns.views?.refreshSessionButtons?.(); closeCabinetModalSafe(); renderCabinetsSafe(); };
      if(ns.applicationWrite) ns.applicationWrite.afterCommit(complete);
      else complete();
      return true;
    }catch(e){
      if(ns.applicationWrite) throw e;
      showCabinetInfo('Błąd przy dodawaniu zestawu', String(e && e.message ? e.message : e));
      throw e;
    }
  }

  ns.cabinetModalSetWizard = {
    openSetWizardForEdit,
    renderSetTiles,
    renderSetParamsUI,
    wireSetParamsLiveUpdate,
    renderSetWizardMode,
    isSetModeActive,
    getSetParamsFromUI,
    fillSetParamsUIFromSet,
    getNextSetNumber,
    createOrUpdateSetFromWizard,
    saveSetDraft,
  };
})();
