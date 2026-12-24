(function(){
  const ns = (window.FC = window.FC || {});

  function appendSystemBrandWarning(container){
    const warn = document.createElement('div');
    warn.className = 'muted xs';
    warn.style.marginTop = '6px';
    warn.textContent = 'Ten system wymaga kompletnego wpisu w katalogu okuć. Program zapisze wymaganie i pokaże ostrzeżenie w WYCENIE, jeśli nie znajdzie ceny.';
    container.appendChild(warn);
  }

  const DRAWER_BRAND_OPTIONS = [{v:'blum', t:'BLUM'}, {v:'gtv', t:'GTV'}, {v:'rejs', t:'Rejs'}];
  const DRAWER_MODEL_OPTIONS = {
    blum:[
      {v:'tandembox_antaro', t:'TANDEMBOX Antaro'},
      {v:'legrabox', t:'LEGRABOX'},
      {v:'merivobox', t:'MERIVOBOX'},
      {v:'metabox', t:'METABOX'}
    ],
    gtv:[{v:'axis_pro', t:'Axis Pro'}],
    rejs:[{v:'comfort_box_plus', t:'Comfort Box Plus'},{v:'ultra_box', t:'Ultra Box'}]
  };
  function drawerModelOptions(brand,current){ const rows=DRAWER_MODEL_OPTIONS[String(brand || 'blum')] || DRAWER_MODEL_OPTIONS.blum; return brand==='rejs'&&current==='rejs_systemowe'?[{v:'rejs_systemowe',t:'Comfort Box — zapisany starszy model',disabled:true},...rows]:rows; }
  function ensureDrawerModel(details, brandKey, modelKey){
    const d = details || {};
    const brand = String(d[brandKey] || 'blum');
    const opts = drawerModelOptions(brand,d[modelKey]);
    if(!d[modelKey] || !opts.some((row)=> row.v === d[modelKey])) d[modelKey] = opts[0].v;
  }
  function applyDrawerPreference(ctx, prefix){
    const draft = ctx && ctx.draft;
    const d = draft && draft.details ? draft.details : null;
    if(!d || d.drawerPreferenceApplied) return;
    const room = ctx && ctx.uiState && ctx.uiState.roomType;
    const api = ns.roomPreferences;
    if(!api || typeof api.resolveDrawerSystemPreference !== 'function') return;
    const opt = api.resolveDrawerSystemPreference(room, '');
    if(!opt || !opt.key) return;
    const sysKey = prefix ? (prefix + 'DrawerType') : 'drawerSystem';
    const brandKey = prefix ? (prefix + 'DrawerBrand') : 'drawerBrand';
    const modelKey = prefix ? (prefix + 'DrawerModel') : 'drawerModel';
    const hasManual = !!(d[brandKey] || d[modelKey] || (d[sysKey] && String(d[sysKey]) !== 'skrzynkowe'));
    if(hasManual) return;
    d[sysKey] = opt.drawerSystem || opt.system || 'skrzynkowe';
    if(opt.brand || opt.manufacturer) d[brandKey] = opt.brand || String(opt.manufacturer || '').toLowerCase();
    if(opt.model) d[modelKey] = opt.model;
    if(opt.runnerType){ d.drawerRunnerType = opt.runnerType; d.drawerRunnerSeries = opt.runnerSeries; }
    else if(opt.system === 'systemowe'){ delete d.drawerRunnerType; delete d.drawerRunnerSeries; }
    d.drawerPreferenceApplied = opt.key;
  }



  function getFrontSourceOptions(){
    try{
      const api = ns.frontMaterialSource;
      if(api && Array.isArray(api.SOURCE_OPTIONS)) return api.SOURCE_OPTIONS.map((o)=>({ v:o.v, t:o.t }));
    }catch(_){ }
    return [
      { v:'lower', t:'Jak strefa dolna / stojące' },
      { v:'middle', t:'Jak strefa środkowa / moduły' },
      { v:'upper', t:'Jak strefa górna / wiszące' },
      { v:'custom', t:'Własny materiał' }
    ];
  }

  function getMaterials(){
    try{ return Array.isArray(materials) ? materials.filter(row=>!ns.cabinetDrawerRequirements?.isBottomCatalogRow?.(row)) : []; }catch(_){ return []; }
  }

  function populateMaterialTypeOptions(selectEl, selected){
    if(!selectEl) return;
    const types = [];
    getMaterials().forEach((mat)=>{
      const type = String(mat && mat.materialType || '').trim();
      if(type && !types.includes(type)) types.push(type);
    });
    if(!types.includes('laminat')) types.unshift('laminat');
    selectEl.innerHTML = '';
    types.forEach((type)=>{
      const o = document.createElement('option');
      o.value = type;
      o.textContent = type;
      if(type === selected) o.selected = true;
      selectEl.appendChild(o);
    });
  }

  function populateFrontColorOptions(selectEl, materialType, selected){
    const api = ns.cabinetModalFields;
    try{
      if(api && typeof api.populateFrontColorsTo === 'function'){
        api.populateFrontColorsTo(selectEl, materialType || 'laminat', selected || '');
        return;
      }
    }catch(_){ }
    if(!selectEl) return;
    selectEl.innerHTML = '';
    getMaterials().filter((mat)=> String(mat && mat.materialType || '') === String(materialType || 'laminat')).forEach((mat)=>{
      const o = document.createElement('option');
      o.value = mat.name;
      o.textContent = mat.name;
      if(mat.name === selected) o.selected = true;
      selectEl.appendChild(o);
    });
  }

  function makeFridgeSourceKey(part){ return 'fridgeFrontSource' + part.charAt(0).toUpperCase() + part.slice(1); }
  function makeFridgeCustomMaterialKey(part){ return 'fridgeFrontCustomMaterial' + part.charAt(0).toUpperCase() + part.slice(1); }
  function makeFridgeCustomColorKey(part){ return 'fridgeFrontCustomColor' + part.charAt(0).toUpperCase() + part.slice(1); }

  function ensureFridgeFrontSourceDefaults(draft, isNewDraft){
    const details = Object.assign({}, draft.details || {});
    const fc = String(details.fridgeFrontCount || '2');
    const hasAny = !!(details.fridgeFrontSourceSingle || details.fridgeFrontSourceLower || details.fridgeFrontSourceUpper);
    if(!hasAny && isNewDraft){
      details.fridgeFrontSourceSingle = 'lower';
      details.fridgeFrontSourceLower = 'lower';
      details.fridgeFrontSourceUpper = 'upper';
    }
    ['single','lower','upper'].forEach((part)=>{
      const srcKey = makeFridgeSourceKey(part);
      const matKey = makeFridgeCustomMaterialKey(part);
      const colKey = makeFridgeCustomColorKey(part);
      if(!details[srcKey]) details[srcKey] = hasAny || !isNewDraft ? 'custom' : (part === 'upper' && fc !== '1' ? 'upper' : 'lower');
      if(!details[matKey]) details[matKey] = draft.frontMaterial || 'laminat';
      if(!details[colKey]) details[colKey] = draft.frontColor || '';
    });
    draft.details = details;
  }

  function appendFridgeCustomMaterialFields(ctx, part, labelPrefix){
    const draft = ctx.draft;
    const wrap = document.createElement('div');
    wrap.className = 'grid-2 cabinet-front-source-custom-fields';
    wrap.style.gap = '12px';
    wrap.style.marginBottom = '10px';
    const materialKey = makeFridgeCustomMaterialKey(part);
    const colorKey = makeFridgeCustomColorKey(part);
    const matId = 'cmFridgeFrontCustomMaterial' + part.charAt(0).toUpperCase() + part.slice(1);
    const colId = 'cmFridgeFrontCustomColor' + part.charAt(0).toUpperCase() + part.slice(1);
    wrap.innerHTML = `
      <div class="cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact">
        <label class="cabinet-extra-field__label">${labelPrefix} — materiał własny</label>
        <select id="${matId}" class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="${labelPrefix} — materiał własny" data-choice-title="Wybierz materiał własny" data-choice-placeholder="Materiał własny"></select>
      </div>
      <div class="cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact">
        <label class="cabinet-extra-field__label">${labelPrefix} — kolor własny</label>
        <select id="${colId}" class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="${labelPrefix} — kolor własny" data-choice-title="Wybierz kolor własny" data-choice-placeholder="Kolor własny"></select>
      </div>
    `;
    const matSel = wrap.querySelector('#' + matId);
    const colSel = wrap.querySelector('#' + colId);
    populateMaterialTypeOptions(matSel, draft.details[materialKey] || draft.frontMaterial || 'laminat');
    populateFrontColorOptions(colSel, matSel.value || 'laminat', draft.details[colorKey] || draft.frontColor || '');
    matSel.addEventListener('change', (e)=>{
      draft.details = Object.assign({}, draft.details || {}, { [materialKey]: e.target.value });
      populateFrontColorOptions(colSel, e.target.value, '');
      draft.details[colorKey] = colSel.value || '';
      try{ colSel.dispatchEvent(new Event('change', { bubbles:true })); }catch(_){ }
    });
    colSel.addEventListener('change', (e)=>{
      draft.details = Object.assign({}, draft.details || {}, { [colorKey]: e.target.value });
    });
    ctx.container.appendChild(wrap);
    return wrap;
  }

  function appendFridgeFrontSourceField(ctx, part, label){
    const draft = ctx.draft;
    const key = makeFridgeSourceKey(part);
    const options = getFrontSourceOptions();
    ctx.addSelect(label, key, options, ()=>{ ctx.renderCabinetModal(); });
    const src = String((draft.details && draft.details[key]) || 'custom');
    if(src === 'custom') appendFridgeCustomMaterialFields(ctx, part, label);
  }

  function appendFridgeFurnitureHingeToggle(ctx){
    const draft = ctx.draft;
    const d = draft.details || {};
    const wrap = document.createElement('div');
    wrap.className = 'cabinet-extra-field cabinet-extra-field--compact';
    wrap.style.marginBottom = '10px';
    const chip = document.createElement('label');
    chip.className = 'rozrys-scope-chip cabinet-labor-appliance__choice' + (d.requiresFurnitureHinges ? ' is-checked' : '');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!d.requiresFurnitureHinges;
    const span = document.createElement('span');
    span.textContent = 'Wymaga zawiasów meblowych';
    const apply = () => {
      const next = !!cb.checked;
      draft.details = Object.assign({}, draft.details || {}, { requiresFurnitureHinges: next });
      if(next) chip.classList.add('is-checked');
      else chip.classList.remove('is-checked');
    };
    cb.addEventListener('change', (event)=>{
      try{ event.stopPropagation(); }catch(_){}
      apply();
    });
    chip.addEventListener('click', (event)=>{
      try{ event.stopPropagation(); }catch(_){}
    });
    chip.appendChild(cb);
    chip.appendChild(span);
    wrap.appendChild(chip);
    ctx.container.appendChild(wrap);
  }

  function renderDrawerExtras(ctx){
    const container = ctx.container;
    const draft = ctx.draft;
    const d = ctx.details;
    const addSelect = ctx.addSelect;
    const renderCabinetModal = ctx.renderCabinetModal;

    if(!d.drawerLayout){
      const legacy = String(d.drawerCount || '3');
      if(legacy === '1') d.drawerLayout = '1_big';
      else if(legacy === '2') d.drawerLayout = '2_equal';
      else if(legacy === '3') d.drawerLayout = '3_1_2_2';
      else if(legacy === '5') d.drawerLayout = '5_equal';
      else d.drawerLayout = '3_equal';
    }
    applyDrawerPreference(ctx, '');
    if(!d.drawerSystem) d.drawerSystem = 'skrzynkowe';
    if(!('innerDrawerType' in d)) d.innerDrawerType = 'brak';
    if(!('innerDrawerCount' in d) || d.innerDrawerCount == null) d.innerDrawerCount = '0';

    addSelect('Układ szuflad (fronty)', 'drawerLayout', [
      {v:'1_big', t:'1 duża (1:1)'},
      {v:'3_1_2_2', t:'1 mała + 2 duże (1:2:2)'},
      {v:'2_equal', t:'2 równe (1:1)'},
      {v:'3_equal', t:'3 równe (1:1:1)'},
      {v:'5_equal', t:'5 równych (1:1:1:1:1)'}
    ], () => {
      const lay = String(draft.details?.drawerLayout || '3_1_2_2');
      if(lay === '5_equal'){
        draft.details = Object.assign({}, draft.details || {}, { innerDrawerType: 'brak', innerDrawerCount: '0' });
      } else if(lay === '3_equal'){
        if(String(draft.details?.innerDrawerCount || '') === '0' || !draft.details?.innerDrawerCount) draft.details = Object.assign({}, draft.details || {}, { innerDrawerCount: '3' });
      } else {
        if(String(draft.details?.innerDrawerCount || '') === '0' || !draft.details?.innerDrawerCount) draft.details = Object.assign({}, draft.details || {}, { innerDrawerCount: '2' });
      }
      renderCabinetModal();
    });

    draft.details = Object.assign({}, draft.details || {});
    if(!draft.details.drawerSystem || !['skrzynkowe','systemowe'].includes(String(draft.details.drawerSystem))){
      draft.details.drawerSystem = 'skrzynkowe';
    }
    if(!draft.details.innerDrawerType) draft.details.innerDrawerType = 'brak';
    if(draft.details.innerDrawerType === 'brak'){
      draft.details.innerDrawerCount = '0';
    } else if(!draft.details.innerDrawerCount){
      draft.details.innerDrawerCount = '2';
    }

    addSelect('Typ szuflad (frontowych)', 'drawerSystem', [
      {v:'skrzynkowe', t:'Skrzynkowe'},
      {v:'systemowe', t:'Systemowe'}
    ], ()=>{ renderCabinetModal(); });

    const ds = String((draft.details && draft.details.drawerSystem) ? draft.details.drawerSystem : 'skrzynkowe');
    if(ds === 'systemowe'){
      if(!draft.details.drawerBrand) draft.details.drawerBrand = 'blum';
      ensureDrawerModel(draft.details, 'drawerBrand', 'drawerModel');

      addSelect('Firma systemu', 'drawerBrand', DRAWER_BRAND_OPTIONS, ()=>{ renderCabinetModal(); });

      const br = String(draft.details.drawerBrand || 'blum');
      addSelect('Model systemu', 'drawerModel', drawerModelOptions(br,draft.details.drawerModel));
      if(br !== 'blum') appendSystemBrandWarning(container);
    }

    const lay = String(d.drawerLayout || '3_1_2_2');
    if(lay === '5_equal'){
      draft.details = Object.assign({}, draft.details || {}, { innerDrawerType: 'brak', innerDrawerCount: '0' });
      const note = document.createElement('div');
      note.className = 'muted xs';
      note.style.marginTop = '6px';
      note.textContent = 'Dla układu 5 szuflad nie dodajemy szuflad wewnętrznych.';
      container.appendChild(note);
    } else {
      addSelect('Szuflady wewnętrzne', 'innerDrawerType', [
        {v:'brak', t:'Brak'},
        {v:'skrzynkowe', t:'Skrzynkowe'},
        {v:'blum', t:'Systemowe BLUM'}
      ], () => renderCabinetModal());

      const mode = String((draft.details && draft.details.innerDrawerType) ? draft.details.innerDrawerType : 'brak');
      const max = (lay === '3_equal') ? 3 : 2;
      const def = (lay === '3_equal') ? 3 : 2;

      if(mode !== 'brak'){
        const div = document.createElement('div');
        div.style.marginBottom='10px';
        div.className = 'cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact';
        div.innerHTML = `<label class="cabinet-extra-field__label">Ilość szuflad wewnętrznych (max ${max})</label><select class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="Ilość szuflad wewnętrznych (max ${max})" data-choice-title="Wybierz: Ilość szuflad wewnętrznych" data-choice-placeholder="Ilość szuflad wewnętrznych"></select>`;
        const sel = div.querySelector('select');

        const raw = (draft.details && draft.details.innerDrawerCount != null) ? draft.details.innerDrawerCount : String(def);
        let cur = parseInt(raw || '0', 10);
        if(!Number.isFinite(cur) || cur < 1) cur = def;
        if(cur > max) cur = max;

        sel.innerHTML = Array.from({length:max}, (_,i)=>i+1).map(n=>`<option value="${n}">${n}</option>`).join('');
        sel.value = String(cur);
        sel.addEventListener('change', e => {
          let v = parseInt(e.target.value || '1', 10);
          if(!Number.isFinite(v) || v < 1) v = 1;
          if(v > max) v = max;
          draft.details = Object.assign({}, draft.details || {}, { innerDrawerCount: String(v) });
          renderCabinetModal();
        });
        container.appendChild(div);
      } else {
        const cur = parseInt(d.innerDrawerCount, 10);
        if(!Number.isFinite(cur) || cur <= 0){
          draft.details = Object.assign({}, draft.details || {}, { innerDrawerCount: String(def) });
        }
      }
    }
  }

  function renderSinkExtraDetails(ctx){
    const draft = ctx.draft;
    const d = ctx.details;
    const addSelect = ctx.addSelect;
    const addNumber = ctx.addNumber;

    if(!d.sinkFront) d.sinkFront = 'drzwi';
    if(!d.sinkDoorCount) d.sinkDoorCount = '2';
    if(!d.sinkExtra) d.sinkExtra = 'brak';
    if(d.sinkExtraCount == null) d.sinkExtraCount = 1;
    if(!d.sinkInnerDrawerType) d.sinkInnerDrawerType = 'skrzynkowe';

    addSelect('Front szafki zlewowej', 'sinkFront', [
      {v:'drzwi', t:'Drzwi'},
      {v:'szuflada', t:'Szuflada (1 duży front)'}
    ], () => {
      const curFront = String((draft.details && draft.details.sinkFront) ? draft.details.sinkFront : 'drzwi');
      if(curFront === 'szuflada'){
        draft.frontCount = 1;
      } else {
        const dc = Number((draft.details && draft.details.sinkDoorCount) ? draft.details.sinkDoorCount : 2);
        draft.frontCount = (dc === 1 ? 1 : 2);
      }
    });

    const curFront = String((draft.details && draft.details.sinkFront) ? draft.details.sinkFront : 'drzwi');
    if(curFront === 'drzwi'){
      addSelect('Ilość drzwi', 'sinkDoorCount', [
        {v:'1', t:'1 drzwi'},
        {v:'2', t:'2 drzwi'}
      ], ()=>{
        const dc = Number((draft.details && draft.details.sinkDoorCount) ? draft.details.sinkDoorCount : 2);
        draft.frontCount = (dc === 1 ? 1 : 2);
      });
    } else {
      draft.frontCount = 1;
    }

    if(curFront === 'szuflada'){
      applyDrawerPreference(ctx, '');
      if(!draft.details.drawerSystem) draft.details.drawerSystem = 'skrzynkowe';
      if(!draft.details.drawerBrand) draft.details.drawerBrand = 'blum';
      ensureDrawerModel(draft.details, 'drawerBrand', 'drawerModel');

      addSelect('Typ szuflady (zlewowa)', 'drawerSystem', [
        {v:'skrzynkowe', t:'Skrzynkowe'},
        {v:'systemowe', t:'Systemowe'}
      ], ()=>{ ctx.renderCabinetModal(); });

      const ds = String(draft.details.drawerSystem || 'skrzynkowe');
      if(ds === 'systemowe'){
        addSelect('Firma systemu', 'drawerBrand', DRAWER_BRAND_OPTIONS, ()=>{ ctx.renderCabinetModal(); });

        const br = String(draft.details.drawerBrand || 'blum');
        ensureDrawerModel(draft.details, 'drawerBrand', 'drawerModel');
        addSelect('Model systemu', 'drawerModel', drawerModelOptions(br,draft.details.drawerModel));
        if(br !== 'blum') appendSystemBrandWarning(ctx.container);
      }
    }

    addSelect('Dodatkowo', 'sinkExtra', [
      {v:'brak', t:'Brak'},
      {v:'polka', t:'Półka'},
      {v:'szuflada_wew', t:'Szuflada wewnętrzna'}
    ], ()=>{ ctx.renderCabinetModal(); });

    const extra = String((draft.details && draft.details.sinkExtra) ? draft.details.sinkExtra : 'brak');
    if(extra === 'polka'){
      addNumber('Ilość półek', 'shelves', 1);
    } else if(extra === 'szuflada_wew'){
      addNumber('Ilość szuflad wewnętrznych', 'sinkExtraCount', 1);
      addSelect('Typ szuflad wewnętrznych', 'sinkInnerDrawerType', [
        {v:'skrzynkowe', t:'Skrzynkowe'},
        {v:'systemowe', t:'Systemowe'}
      ], ()=>{ ctx.renderCabinetModal(); });

      const inner = String(draft.details.sinkInnerDrawerType || 'skrzynkowe');
      if(inner === 'systemowe'){
        if(!draft.details.sinkInnerDrawerBrand) draft.details.sinkInnerDrawerBrand = 'blum';
        ensureDrawerModel(draft.details, 'sinkInnerDrawerBrand', 'sinkInnerDrawerModel');
        addSelect('Firma systemu', 'sinkInnerDrawerBrand', DRAWER_BRAND_OPTIONS, ()=>{ ctx.renderCabinetModal(); });
        const br2 = String(draft.details.sinkInnerDrawerBrand || 'blum');
        addSelect('Model systemu', 'sinkInnerDrawerModel', drawerModelOptions(br2,draft.details.sinkInnerDrawerModel));
        if(br2 !== 'blum') appendSystemBrandWarning(ctx.container);
      }
    }
  }

  function renderDishwasherExtraDetails(ctx){
    const draft = ctx.draft;
    const addSelect = ctx.addSelect;
    const mm = window.FC.cabinetModalFields?.dimensions?.().name==='mm';
    addSelect('Szerokość zmywarki', 'dishWasherWidth', [
      {v:'45', t:mm?'450 mm':'45 cm'},
      {v:'60', t:mm?'600 mm':'60 cm'}
    ], ()=>{ ctx.renderCabinetModal(); });
    const leg = Number(ctx.projectData?.[ctx.uiState?.roomType]?.settings?.legHeight) || 0;
    const dw = (draft.details && draft.details.dishWasherWidth) ? draft.details.dishWasherWidth : (String(draft.width || '60'));
    draft.details = Object.assign({}, draft.details || {}, { dishWasherWidth: dw });
    draft.width = Number(dw) || 60;
    const frontH = (Number(draft.height) || 0) - leg;
    const div = (frontH > 74.5) ? Math.max(0, Math.ceil(((frontH - 74.5) / 2) - 1e-9)) : 0;
    draft.details = Object.assign({}, draft.details, { techDividerCount: String(div) });
  }

  function renderFridgeExtraDetails(ctx){
    const draft = ctx.draft;
    const addSelect = ctx.addSelect;
    const mm = window.FC.cabinetModalFields?.dimensions?.().name==='mm';
    const nicheLabel = mm?'Wysokość niszy (mm)':'Wysokość niszy (cm)';
    const grid = document.createElement('div');
    grid.className = 'grid-2';
    grid.style.gap = '12px';
    grid.style.marginBottom = '10px';

    const opt = String((draft.details && draft.details.fridgeOption) ? draft.details.fridgeOption : 'zabudowa');
    const niche = String((draft.details && draft.details.fridgeNicheHeight) ? draft.details.fridgeNicheHeight : '178');
    const freeOpt = String((draft.details && draft.details.fridgeFreeOption) ? draft.details.fridgeFreeOption : 'brak');
    const isNewDraft = !!(ctx.cabinetModalState && ctx.cabinetModalState.mode === 'add' && !ctx.cabinetModalState.editingId);
    ensureFridgeFrontSourceDefaults(draft, isNewDraft);
    grid.innerHTML = `
      <div class="cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact">
        <label class="cabinet-extra-field__label">Typ lodówki</label>
        <select id="cmFridgeOption" class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="Typ lodówki" data-choice-title="Wybierz typ lodówki" data-choice-placeholder="Typ lodówki">
          <option value="zabudowa">W zabudowie</option>
          <option value="wolnostojaca">Wolnostojąca</option>
        </select>
      </div>
      <div id="cmFridgeNicheWrap" class="cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact">
        <label class="cabinet-extra-field__label">${nicheLabel}</label>
        <select id="cmFridgeNiche" class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="${nicheLabel}" data-choice-title="Wybierz wysokość niszy" data-choice-placeholder="${nicheLabel}">
          ${[82,122,158,178,194,204].map(n=>`<option value="${n}">${mm?n*10:n}</option>`).join('')}
        </select>
      </div>
      <div id="cmFridgeFreeWrap" class="cabinet-extra-field cabinet-extra-field--select cabinet-extra-field--compact" style="display:none">
        <label class="cabinet-extra-field__label">Opcja</label>
        <select id="cmFridgeFree" class="cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source" data-launcher-label="Opcja lodówki wolnostojącej" data-choice-title="Wybierz opcję lodówki wolnostojącej" data-choice-placeholder="Opcja lodówki wolnostojącej">
          <option value="brak">Brak</option>
          <option value="podest">Podest</option>
          <option value="obudowa">Obudowa</option>
        </select>
      </div>
    `;
    const fo = grid.querySelector('#cmFridgeOption');
    const fn = grid.querySelector('#cmFridgeNiche');
    const fw = grid.querySelector('#cmFridgeFree');
    const nicheWrap = grid.querySelector('#cmFridgeNicheWrap');
    const freeWrap = grid.querySelector('#cmFridgeFreeWrap');
    fo.value = opt;
    fn.value = niche;
    fw.value = freeOpt;

    function applyFridgeDims(){
      const curOpt = (draft.details && draft.details.fridgeOption) ? draft.details.fridgeOption : fo.value;
      const curFree = (draft.details && draft.details.fridgeFreeOption) ? draft.details.fridgeFreeOption : fw.value;
      const nh = Number((draft.details && draft.details.fridgeNicheHeight) ? draft.details.fridgeNicheHeight : fn.value) || 178;
      const leg = Number(ctx.projectData?.[ctx.uiState?.roomType]?.settings?.legHeight) || 0;
      const bh = Number(ctx.projectData?.[ctx.uiState?.roomType]?.settings?.bottomHeight) || Number(draft.height) || 82;

      if(curOpt === 'zabudowa'){
        const bottomFrontH = Math.max(0, bh - leg);
        const div = (bottomFrontH > 74.5)
          ? Math.max(0, Math.ceil(((bottomFrontH - 74.5) / 2) - 1e-9))
          : 0;
        draft.details = Object.assign({}, draft.details, { techDividerCount: String(div) });
        draft.height = nh + (div * 1.8) + 3.6 + leg;
        return;
      }
      if(curFree === 'podest'){
        draft.width = 60;
        draft.depth = 60;
        draft.height = 3.6 + leg;
      } else if(curFree === 'obudowa'){
        draft.width = 65;
        draft.depth = 59.2;
        draft.height = 207;
      }
    }

    function toggleFridgeUI(){
      const o = (draft.details && draft.details.fridgeOption) ? draft.details.fridgeOption : fo.value;
      const isBuiltIn = (o === 'zabudowa');
      nicheWrap.style.display = isBuiltIn ? 'block' : 'none';
      freeWrap.style.display = isBuiltIn ? 'none' : 'block';
    }

    fo.addEventListener('change', e => {
      draft.details = Object.assign({}, draft.details || {}, { fridgeOption: e.target.value });
      applyFridgeDims();
      ctx.renderCabinetModal();
    });
    fn.addEventListener('change', e => {
      draft.details = Object.assign({}, draft.details || {}, { fridgeNicheHeight: e.target.value });
      applyFridgeDims();
      ctx.renderCabinetModal();
    });
    fw.addEventListener('change', e => {
      draft.details = Object.assign({}, draft.details || {}, { fridgeFreeOption: e.target.value });
      applyFridgeDims();
      ctx.renderCabinetModal();
    });

    ctx.container.appendChild(grid);
    if(opt === 'zabudowa'){
      addSelect('Fronty lodówki (zabudowa)', 'fridgeFrontCount', [
        {v:'1', t:'1 duży front'},
        {v:'2', t:'2 fronty (dolny + górny)'}
      ], ()=>{ ctx.renderCabinetModal(); });
      const fc = String((draft.details && draft.details.fridgeFrontCount) ? draft.details.fridgeFrontCount : '2');
      if(fc === '1'){
        appendFridgeFrontSourceField(ctx, 'single', 'Front lodówki — materiał');
      } else {
        appendFridgeFrontSourceField(ctx, 'lower', 'Dolny front lodówki — materiał');
        appendFridgeFrontSourceField(ctx, 'upper', 'Górny front lodówki — materiał');
      }
      appendFridgeFurnitureHingeToggle(ctx);
    }
    toggleFridgeUI();
    draft.details = Object.assign({}, draft.details || {}, {
      fridgeOption: opt,
      fridgeNicheHeight: niche,
      fridgeFreeOption: freeOpt
    });
    applyFridgeDims();
  }

  function renderOvenExtraDetails(ctx){
    const draft = ctx.draft;
    const addSelect = ctx.addSelect;
    const addNumber = ctx.addNumber;

    addSelect('Opcja piekarnika', 'ovenOption', [
      {v:'szuflada_dol', t:'Szuflada na dole'},
      {v:'szuflada_gora', t:'Szuflada na górze'},
      {v:'klapka_dol', t:'Klapka na dole'},
      {v:'klapka_gora', t:'Klapka na górze'}
    ], () => {
      draft.frontCount = 1;
    });
    addNumber('Wysokość piekarnika (cm)', 'ovenHeight', 60);
    ns.cabinetModalFields.appendHplOvenFiller(ctx);
    addNumber('Przegroda techniczna (szt)', 'techShelfCount', 1);
    const oo = String((draft.details && draft.details.ovenOption) ? draft.details.ovenOption : 'szuflada_dol');
    if(oo.indexOf('szuflada') !== -1){
      applyDrawerPreference(ctx, '');
      if(!draft.details.drawerSystem) draft.details.drawerSystem = 'skrzynkowe';
      if(!draft.details.drawerBrand) draft.details.drawerBrand = 'blum';
      ensureDrawerModel(draft.details, 'drawerBrand', 'drawerModel');
      addSelect('Typ szuflady (piekarnikowa)', 'drawerSystem', [
        {v:'skrzynkowe', t:'Skrzynkowe'},
        {v:'systemowe', t:'Systemowe'}
      ], ()=>{ ctx.renderCabinetModal(); });
      const ds2 = String(draft.details.drawerSystem || 'skrzynkowe');
      if(ds2 === 'systemowe'){
        addSelect('Firma systemu', 'drawerBrand', DRAWER_BRAND_OPTIONS, ()=>{ ctx.renderCabinetModal(); });
        const br = String(draft.details.drawerBrand || 'blum');
        ensureDrawerModel(draft.details, 'drawerBrand', 'drawerModel');
        addSelect('Model systemu', 'drawerModel', drawerModelOptions(br,draft.details.drawerModel));
        if(br !== 'blum') appendSystemBrandWarning(ctx.container);
      }
    }
  }

  ns.cabinetModalStandingSpecials = {
    appendSystemBrandWarning,
    renderDrawerExtras,
    renderSinkExtraDetails,
    renderDishwasherExtraDetails,
    renderFridgeExtraDetails,
    renderOvenExtraDetails
  };
})();
