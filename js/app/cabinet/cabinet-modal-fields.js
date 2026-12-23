(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  function getMaterials(){
    try{ return Array.isArray(materials) ? materials.filter(row=>!ns.cabinetDrawerRequirements?.isBottomCatalogRow?.(row)) : []; }catch(_){ return []; }
  }

  function populateSelect(el, options, selected){
    if(!el) return;
    el.innerHTML = '';
    (Array.isArray(options) ? options : []).forEach(function(o){
      const opt = document.createElement('option');
      opt.value = o.v;
      opt.textContent = o.t;
      if(selected === o.v) opt.selected = true;
      el.appendChild(opt);
    });
  }

  function populateFrontColorsTo(selectEl, typeVal, selected){
    if(!selectEl) return;
    selectEl.innerHTML = '';
    getMaterials().filter(function(m){ return m && m.materialType === typeVal; }).forEach(function(m){
      const o = document.createElement('option');
      o.value = m.name;
      o.textContent = m.name;
      if(m.name === selected) o.selected = true;
      selectEl.appendChild(o);
    });
    if(selectEl.options.length === 0){
      const o = document.createElement('option');
      o.value = '';
      o.textContent = '— brak —';
      selectEl.appendChild(o);
    }
  }

  function populateBodyColorsTo(selectEl, selected){
    if(!selectEl) return;
    selectEl.innerHTML = '';
    getMaterials().filter(function(m){ return m && m.materialType === 'laminat'; }).forEach(function(m){
      const o = document.createElement('option');
      o.value = m.name;
      o.textContent = m.name;
      if(m.name === selected) o.selected = true;
      selectEl.appendChild(o);
    });
    if(selectEl.options.length === 0){
      const o = document.createElement('option');
      o.value = '';
      o.textContent = '— brak —';
      selectEl.appendChild(o);
    }
  }

  function populateOpeningOptionsTo(selectEl, typeVal, selected){
    if(!selectEl) return;
    selectEl.innerHTML = '';
    const isHanging = typeVal === 'wisząca';
    const options = isHanging
      ? ['uchwyt klienta','podchwyt','TIP-ON','krawędziowy HEXA GTV','nakładany UZ-819 GTV','korytkowy','UKW']
      : ['uchwyt klienta','TIP-ON','krawędziowy HEXA GTV','nakładany UZ-819 GTV','UKW','korytkowy'];
    options.forEach(function(v){
      const o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      if(v === selected) o.selected = true;
      selectEl.appendChild(o);
    });
  }

  function makeExtraFieldId(prefix, key){
    const rawKey = String(key || '');
    return 'cmExtra' + String(prefix || '') + rawKey.charAt(0).toUpperCase() + rawKey.slice(1);
  }

  function shouldUseCompactNumberField(key, labelText){
    const compactKeys = new Set(['shelves','innerDrawerCount','techShelfCount','blindPart','dishWasherWidth','ovenHeight','fridgeWidth','fridgeNicheHeight','fridgeFreeOption','drawerCount','fridgeFrontCount']);
    if(compactKeys.has(String(key || ''))) return true;
    const label = String(labelText || '').toLowerCase();
    return /(ilość|szt|cm\)|cm$|wysokość|szerokość|głębokość|blenda)/.test(label);
  }

  function appendExtraSelectField(container, cfg){
    if(!container || !cfg) return null;
    const draft = cfg.draft;
    const labelText = String(cfg.labelText || '');
    const key = String(cfg.key || '');
    const options = Array.isArray(cfg.options) ? cfg.options : [];
    const onChangeExtra = cfg.onChangeExtra;
    const onRender = cfg.onRender;

    const div = document.createElement('div');
    div.className = 'cabinet-extra-field cabinet-extra-field--select';
    const selectId = makeExtraFieldId('Select', key);
    div.innerHTML = '<label class="cabinet-extra-field__label" for="' + selectId + '">' + labelText + '</label><select id="' + selectId + '" class="cabinet-choice-source cabinet-extra-field__control" data-launcher-label="' + labelText + '" data-choice-title="Wybierz: ' + labelText + '" data-choice-placeholder="' + labelText + '"></select>';
    const sel = div.querySelector('select');
    try{ sel.classList.add('cabinet-choice-source','set-front-choice-source','cabinet-dynamic-choice-source'); }catch(_){ }
    options.forEach(function(opt){
      const o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      o.disabled = opt.disabled === true;
      sel.appendChild(o);
    });
    sel.value = cfg.selectedValue !== undefined ? cfg.selectedValue : (draft && draft.details && draft.details[key]) ? draft.details[key] : ((options[0] && options[0].v) || '');
    sel.addEventListener('change', function(e){
      draft.details = Object.assign({}, draft.details || {}, { [key]: e.target.value });
      if(typeof onChangeExtra === 'function') onChangeExtra(e.target.value, e);
      if(typeof onRender === 'function') onRender();
    });
    container.appendChild(div);
    return div;
  }

  function shiftDecimal(value,places){
    // Shift the decimal text so a display round-trip also preserves fractions of a millimeter.
    const [digits,exponent='0'] = String(value).toLowerCase().split('e');
    return Number(digits+'e'+(Number(exponent)+places));
  }

  const centimeter = {name:'cm',display:value=>value,read:value=>Number(value)};
  const millimeter = {
    name:'mm',
    display:value=>value==null || value===''?'':shiftDecimal(value,1),
    read:value=>value===''?0:shiftDecimal(value,-1)
  };

  function dimensions(){
    return window.uiState?.activeTab==='rysunek' ? millimeter : centimeter;
  }

  function setDimensionInput(input,value){
    const unit = dimensions();
    input.value = unit.display(value);
    input.step = unit.name==='mm'?'1':'0.1';
    for(const label of input.labels || []){
      const title = label.dataset.dimensionLabel;
      if(title) label.textContent = unit.name==='mm' ? title+' (mm)' : title;
    }
  }

  function appendExtraNumberField(container, cfg){
    if(!container || !cfg) return null;
    const draft = cfg.draft;
    const labelText = String(cfg.labelText || '');
    const key = String(cfg.key || '');
    const fallback = cfg.fallback;
    const onApply = cfg.onApply;
    const compact = shouldUseCompactNumberField(key, labelText);
    const div = document.createElement('div');
    div.className = 'cabinet-extra-field cabinet-extra-field--number' + (compact ? ' cabinet-extra-field--compact' : '');
    const raw = (draft && draft.details && draft.details[key] != null) ? draft.details[key] : fallback;
    const unit = dimensions();
    const millimeters = unit.name==='mm' && labelText.endsWith(' (cm)');
    const label = millimeters ? labelText.replace(/ \(cm\)$/,' (mm)') : labelText;
    const existingShelves = document.getElementById('cmShelves');
    const inputId = cfg.inputId || ((!existingShelves && key === 'shelves') ? 'cmShelves' : '');
    const idAttr = inputId ? ' id="' + inputId + '"' : '';
    div.innerHTML = '<label class="cabinet-extra-field__label">' + label + '</label><input class="cabinet-extra-field__control" type="number"' + idAttr + ' value="' + (millimeters?unit.display(raw):raw) + '" />';
    const inp = div.querySelector('input');
    if(millimeters) inp.inputMode = 'decimal';

    const apply = function(){
      const value = millimeters && inp.value!=='' ? String(unit.read(inp.value)) : inp.value;
      draft.details = Object.assign({}, draft.details || {}, { [key]: value });
      if(typeof onApply === 'function') onApply(value, inp);
    };

    inp.addEventListener('input', apply);
    inp.addEventListener('change', apply);
    container.appendChild(div);
    return div;
  }

  function appendEquipmentDepthField(container,draft,kind,{isNew,onChange}){
    const A=ns.cabinetAppearance;
    const preset=kind&&A?.equipmentDimensions(kind).depth;
    if(!preset)return;
    const details=draft.details ||= {};
    const stored=details.equipmentDepthsMm?.[kind];
    const locked=stored!=null?details.equipmentDepthLocks?.[kind]===true:isNew&&preset.locked;
    if(isNew&&stored==null){
      (details.equipmentDepthsMm ||= {})[kind]=preset.mm;
      if(locked)(details.equipmentDepthLocks ||= {})[kind]=true;
    }
    const unit=dimensions();
    const label=document.createElement('label');
    label.className='cabinet-extra-field cabinet-extra-field--number';
    const title=document.createElement('span');
    title.className='cabinet-extra-field__label';
    title.textContent='Głębokość sprzętu ('+unit.name+')';
    const input=document.createElement('input');
    input.className='cabinet-extra-field__control';
    input.type='number';
    input.step=unit.name==='mm'?'1':'0.1';
    input.min=unit.display(.1);
    input.max=unit.display(A.depthLimit(kind)/10);
    input.required=true;
    input.readOnly=locked;
    input.dataset.equipmentDepth=kind;
    input.value=unit.display(A.equipmentDepth(draft,kind)/10);
    input.addEventListener('change',()=>{
      if(input.readOnly)return;
      if(!input.validity.valid){input.reportValidity();return;}
      (draft.details.equipmentDepthsMm ||= {})[kind]=Math.round(unit.read(input.value)*10);
      onChange?.();
    });
    label.append(title,input);
    if(locked){
      const note=document.createElement('small');
      note.textContent='Wymiar zablokowany we wzorcu';
      label.append(note);
    }
    container.append(label);
  }

  function appendHplOvenFiller(ctx){
    ctx.addSelect('Blenda nad piekarnikiem przy HPL','hplOvenFillerMm',[
      {v:'0',t:'Brak'},{v:'35',t:'35 mm pod płytą grzewczą'}
    ],()=>{
      if(Number(ctx.draft.details.hplOvenFillerMm)===35)ctx.draft.details.ovenOption='klapka_dol';
      ctx.renderCabinetModal();
    });
  }
  ns.cabinetModalFields = {
    appendHplOvenFiller,
    populateSelect,
    populateFrontColorsTo,
    populateBodyColorsTo,
    populateOpeningOptionsTo,
    makeExtraFieldId,
    shouldUseCompactNumberField,
    appendExtraSelectField,
    appendExtraNumberField,
    appendEquipmentDepthField,
    dimensions,
    setDimensionInput,
  };
})();
