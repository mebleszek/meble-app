// js/app/ui/wywiad-room-preferences.js
// UI preferencji materiałów i kolorów pokoju w WYWIADZIE.
// Etap 1B: preferencje strefowe bez natywnych pickerów/selectów telefonu.

(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  const FINISH_STANDARDS = ['standard ekonomiczny','standard dobry','standard premium'];
  const BLEND_STANDARDS = ['standardowe','dokładne pod wymiar','minimalne / tylko konieczne'];
  const BACK_MATERIALS = ['HDF 3mm biała','HDF 3mm pod kolor','Płyta 18mm pod kolor','Brak'];
  const EMPTY_OPTION = '— nie ustawiaj —';
  const GLOBAL_OPTION = '— użyj ustawienia globalnego —';

  function text(value){ return String(value == null ? '' : value).trim(); }
  function getApi(){ return ns.roomPreferences || {}; }
  function h(tag, attrs, children){
    const el = document.createElement(tag);
    if(attrs){
      Object.entries(attrs).forEach(([key,value])=>{
        if(value == null || value === false) return;
        if(key === 'class') el.className = value;
        else if(key === 'text') el.textContent = String(value);
        else if(key === 'html') el.innerHTML = String(value);
        else if(value === true) el.setAttribute(key, key);
        else el.setAttribute(key, String(value));
      });
    }
    (children || []).forEach((child)=>{ if(child) el.appendChild(child); });
    return el;
  }

  function getSharedUiState(){
    try{ if(typeof uiState !== 'undefined' && uiState && typeof uiState === 'object') return uiState; }catch(_){ }
    try{ if(window.uiState && typeof window.uiState === 'object') return window.uiState; }catch(_){ }
    return null;
  }

  function getCurrentRoom(){
    try{ const state = getSharedUiState(); return text(state && state.roomType); }catch(_){ return ''; }
  }

  function getRoomLabel(room){
    const key = text(room);
    if(!key) return 'Pomieszczenie';
    try{
      const registry = ns.roomRegistry;
      if(registry && typeof registry.getRoomLabel === 'function') return registry.getRoomLabel(key);
    }catch(_){ }
    return key.charAt(0).toUpperCase() + key.slice(1);
  }

  function getMaterials(){
    try{ if(Array.isArray(materials)) return materials.filter(row=>!ns.cabinetDrawerRequirements?.isBottomCatalogRow?.(row)); }catch(_){ }
    try{ if(ns.catalogStore && typeof ns.catalogStore.getSheetMaterials === 'function') return (ns.catalogStore.getSheetMaterials()||[]).filter(row=>!ns.cabinetDrawerRequirements?.isBottomCatalogRow?.(row)); }catch(_){ }
    return [];
  }

  function unique(list){
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((item)=>{
      const value = text(item);
      if(!value || seen.has(value)) return;
      seen.add(value);
      out.push(value);
    });
    return out;
  }

  function getMaterialTypes(){ return getApi().frontMaterialTypes(getMaterials()); }
  function getMaterialNamesByType(typeValue){
    const type = text(typeValue || 'laminat');
    return unique(getMaterials().filter((row)=> row && text(row.materialType) === type).map((row)=> row && row.name));
  }
  function getBodyMaterialNames(){ return getMaterialNamesByType('laminat'); }

  function optionList(values, emptyLabel){
    const out = [{ value:'', label:emptyLabel || EMPTY_OPTION }];
    unique(values || []).forEach((value)=> out.push({ value, label:value }));
    return out;
  }

  function getChoiceApi(){
    const api = ns.rozrysChoice;
    if(api && typeof api.createChoiceLauncher === 'function' && typeof api.openRozrysChoiceOverlay === 'function' && typeof api.setChoiceLaunchValue === 'function') return api;
    return null;
  }

  function selectedLabel(options, value, emptyLabel){
    const current = text(value);
    const rows = optionList(options, emptyLabel || EMPTY_OPTION);
    const hit = rows.find((row)=> String(row.value) === current);
    return hit ? hit.label : (current || emptyLabel || EMPTY_OPTION);
  }

  function makeChoiceButton(label){
    const api = getChoiceApi();
    if(api){
      const btn = api.createChoiceLauncher(label, '');
      btn.classList.add('wywiad-zone-choice', 'rozrys-choice-launch--options-clean');
      return btn;
    }
    return h('button', { type:'button', class:'rozrys-choice-launch rozrys-choice-launch--options-clean wywiad-zone-choice', text:String(label || '') });
  }

  function setChoiceButtonLabel(btn, label){
    const api = getChoiceApi();
    if(api && typeof api.setChoiceLaunchValue === 'function') return api.setChoiceLaunchValue(btn, label, '');
    btn.textContent = String(label || '');
  }


  function createSaveFooter(sectionTitle, beforeButtons, onSave){
    const api = ns.wywiadRoomAccordionActions;
    if(api && typeof api.createSaveFooter === 'function'){
      return api.createSaveFooter({ sectionTitle, buttonText:'Zapisz zmiany', split:Array.isArray(beforeButtons) && beforeButtons.length > 0, beforeButtons, onSave }).footer;
    }
    const footer = h('div', { class:'wywiad-room-inline-form__footer' + ((Array.isArray(beforeButtons) && beforeButtons.length) ? ' wywiad-room-inline-form__footer--split' : '') });
    (Array.isArray(beforeButtons) ? beforeButtons : []).forEach((btn)=>{ if(btn) footer.appendChild(btn); });
    const saveBtn = h('button', { type:'button', class:'btn btn-success wywiad-room-inline-form__save', text:'Zapisz zmiany', 'aria-label':'Zapisz zmiany — ' + sectionTitle });
    saveBtn.addEventListener('click', onSave);
    footer.appendChild(saveBtn);
    return footer;
  }

  async function openChoice(title, options, value){
    const api = getChoiceApi();
    if(api && typeof api.openRozrysChoiceOverlay === 'function') return api.openRozrysChoiceOverlay({ title, value:String(value || ''), options });
    return null;
  }

  function makeChoiceField(cfg, rootDraft, onChange){
    const wrap = h('div', { class:'wywiad-zone-field' });
    wrap.appendChild(h('div', { class:'wywiad-zone-field__label', text:cfg.label }));
    const getOptions = ()=> unique((typeof cfg.options === 'function' ? cfg.options(rootDraft) : (cfg.options || [])).concat(text(cfg.get(rootDraft)) ? [text(cfg.get(rootDraft))] : []));
    const btn = makeChoiceButton('');
    const sourceMeta = cfg.effective ? h('div', { class:'wywiad-zone-field__source' }) : null;
    const refresh = ()=>{
      const effective = cfg.effective && cfg.effective(rootDraft);
      const value = effective && effective.value ? effective.value : selectedLabel(getOptions(), cfg.get(rootDraft), cfg.emptyLabel || EMPTY_OPTION);
      setChoiceButtonLabel(btn, cfg.format ? cfg.format(value) : value);
      if(sourceMeta){
        sourceMeta.textContent = getApi().preferenceSourceLabel(effective.source);
        sourceMeta.setAttribute('data-preference-source', effective.source);
      }
    };
    btn.setAttribute('aria-label', cfg.title || ('Wybierz: ' + cfg.label));
    btn.addEventListener('click', async ()=>{
      const options = cfg.choices ? cfg.choices() : optionList(getOptions(), cfg.emptyLabel || EMPTY_OPTION);
      const picked = await openChoice(cfg.title || ('Wybierz: ' + cfg.label), options, cfg.get(rootDraft));
      if(picked == null || (!cfg.applySame && String(picked) === String(cfg.get(rootDraft) || ''))) return;
      cfg.set(rootDraft, picked);
      if(typeof cfg.onChange === 'function') cfg.onChange(rootDraft, picked, btn);
      refresh();
      if(typeof onChange === 'function') onChange(rootDraft);
    });
    wrap.appendChild(btn);
    if(sourceMeta) wrap.appendChild(sourceMeta);
    refresh();
    return { wrap, refresh };
  }

  function ensureZone(draft, zoneKey){
    draft.zones = draft.zones && typeof draft.zones === 'object' ? draft.zones : {};
    const api = getApi();
    if(!draft.zones[zoneKey]) draft.zones[zoneKey] = api.normalizeZonePreferences ? api.normalizeZonePreferences(null) : { bodyColor:'', frontMaterial:'', frontColor:'', backMaterial:'', openingSystem:'', bodyPcvMode:'body' };
    return draft.zones[zoneKey];
  }

  function buildZoneCard(zoneKey, draft, refreshers, refreshAll){
    const api = getApi();
    const zonesMeta = api.ROOM_PREFERENCE_ZONES || {};
    const meta = zonesMeta[zoneKey] || { label:zoneKey };
    const zone = ensureZone(draft, zoneKey);
    const card = h('section', { class:'wywiad-zone-card wywiad-zone-card--' + zoneKey });
    card.appendChild(h('div', { class:'wywiad-zone-card__title', text:meta.label || zoneKey }));
    const grid = h('div', { class:'wywiad-zone-grid' });

    const openingOptionsKey = meta.openingOptionsKey || (zoneKey === 'upper' ? 'hanging' : (zoneKey === 'middle' ? 'module' : 'standing'));
    const openingOptions = ()=> ((api.OPENING_OPTIONS || {})[openingOptionsKey] || []);
    const fields = [
      { key:'bodyColor', label:'Korpus', title:'Wybierz korpus — ' + (meta.shortLabel || meta.label), get:()=> zone.bodyColor, set:(d,v)=>{ ensureZone(d, zoneKey).bodyColor = text(v); }, options:getBodyMaterialNames },
      { key:'frontMaterial', label:'Materiał frontu', title:'Wybierz materiał frontu — ' + (meta.shortLabel || meta.label), get:()=> zone.frontMaterial, set:(d,v)=>{ ensureZone(d, zoneKey).frontMaterial = text(v); }, options:getMaterialTypes, onChange:(d)=>{ const z = ensureZone(d, zoneKey); if(!getMaterialNamesByType(api.getEffectiveZonePreference(d, zoneKey, 'frontMaterial', 'laminat').value).includes(text(z.frontColor))) z.frontColor = ''; } },
      { key:'frontColor', label:'Kolor frontu', title:'Wybierz kolor frontu — ' + (meta.shortLabel || meta.label), get:()=> zone.frontColor, set:(d,v)=>{ ensureZone(d, zoneKey).frontColor = text(v); }, options:()=> getMaterialNamesByType(api.getEffectiveZonePreference(draft, zoneKey, 'frontMaterial', 'laminat').value) },
      { key:'backMaterial', label:'Plecy', title:'Wybierz plecy — ' + (meta.shortLabel || meta.label), get:()=> zone.backMaterial, set:(d,v)=>{ ensureZone(d, zoneKey).backMaterial = text(v); }, options:BACK_MATERIALS },
      { key:'openingSystem', label:'Otwieranie', title:'Wybierz otwieranie — ' + (meta.shortLabel || meta.label), get:()=> zone.openingSystem, set:(d,v)=>{ ensureZone(d, zoneKey).openingSystem = text(v); }, options:openingOptions },
      { key:'handleOrientation', label:'Kierunek uchwytów', title:'Wybierz kierunek uchwytów — ' + (meta.shortLabel || meta.label),
        get:()=>zone.handleOrientation || 'horizontal',
        set:(d,v)=>{ ensureZone(d, zoneKey).handleOrientation = v; },
        choices:()=>[{value:'horizontal',label:'Poziomo'},{value:'vertical',label:'Pionowo'}],
        format:value=>value === 'vertical' ? 'Pionowo' : 'Poziomo', applySame:true },
      { key:'bodyPcvMode', label:'PCV korpusu', title:'Wybierz PCV korpusu — ' + (meta.shortLabel || meta.label),
        get:()=>api.getEffectiveZonePreference(draft, zoneKey, 'bodyPcvMode').value,
        set:(d,v)=>{ ensureZone(d, zoneKey).bodyPcvMode = api.pcvOverrideForGlobal(zoneKey, v); },
        choices:()=>api.PCV_OPTIONS, format:api.pcvModeTitle, applySame:true }
    ];
    fields.forEach((cfg)=>{
      if(cfg.key){
        cfg.emptyLabel = GLOBAL_OPTION;
        cfg.effective = (d)=> api.getEffectiveZonePreference(d, zoneKey, cfg.key);
      }
      const field = makeChoiceField(cfg, draft, refreshAll);
      refreshers.push(field.refresh);
      grid.appendChild(field.wrap);
    });
    const palette=h('div',{class:'wywiad-zone-field'});
    grid.appendChild(palette);
    refreshers.push(()=>{
      const frontMaterial=api.getEffectiveZonePreference(draft,zoneKey,'frontMaterial','laminat').value;
      if(frontMaterial!=='lakier'){palette.hidden=true;delete zone.frontLacquer;return;}
      const choice={type:'stojąca',subType:'standardowa',width:60,height:80,frontCount:2,details:{},frontMaterial,frontColor:zone.frontColor,frontLacquer:zone.frontLacquer};
      ns.lacquerPicker?.mount(palette,choice,{},()=>{
        if(choice.frontLacquer)zone.frontLacquer=choice.frontLacquer;
        else delete zone.frontLacquer;
        refreshAll();
      },()=>{
        const form=palette.closest('.wywiad-room-preferences-modal');
        if(form&&!form.isConnected)showPreferencesForm(form);
      });
    });
    const custom = h('div', { class:'wywiad-zone-field' });
    custom.appendChild(h('label', { class:'wywiad-zone-field__label', text:'Kolor PCV korpusu', for:'roomPcvColor_' + zoneKey }));
    const input = h('input', { id:'roomPcvColor_' + zoneKey, type:'text', class:'investor-form-input', 'data-pcv-custom-zone':zoneKey });
    const sourceMeta = h('div', { class:'wywiad-zone-field__source' });
    input.addEventListener('input', ()=>{ ensureZone(draft, zoneKey).bodyPcvCustomColor = String(input.value || ''); });
    custom.appendChild(input); custom.appendChild(sourceMeta); grid.appendChild(custom);
    refreshers.push(()=>{
      const mode = api.getEffectiveZonePreference(draft, zoneKey, 'bodyPcvMode').value;
      const material = api.getEffectiveZonePreference(draft, zoneKey, 'frontMaterial', 'laminat').value;
      custom.hidden = !api.requiresCustomPcv(mode, material);
      custom.style.display = custom.hidden ? 'none' : '';
      const effective = api.getEffectiveZonePreference(draft, zoneKey, 'bodyPcvCustomColor');
      input.value = effective.value;
      sourceMeta.textContent = api.preferenceSourceLabel(effective.source);
    });
    card.appendChild(grid);
    return card;
  }

  function buildPreferencesContent(room, draft){
    const form = h('div', { class:'wywiad-room-inline-form wywiad-room-inline-form--preferences wywiad-room-inline-form--zones' });
    const api = getApi();
    const refreshers = [];

    const summary = h('div', { class:'wywiad-room-shell__stats-line wywiad-room-inline-form__summary' });
    const refreshSummary = ()=>{ summary.innerHTML = '<strong>Materiały i kolory:</strong> ' + escapeHtml(api && typeof api.getSummary === 'function' ? api.getSummary(draft) : 'Brak zapisanych preferencji.'); };
    form.appendChild(summary);

    const note = h('div', { class:'wywiad-room-inline-form__note muted xs', text:'Strefy pokoju mają pierwszeństwo przed globalnymi domyślnymi z trybiku. Istniejące szafki nie są zmieniane w tym etapie.' });
    form.appendChild(note);

    const bulkBtn = h('button', { type:'button', class:'btn wywiad-room-inline-form__bulk', text:'Zastosuj do istniejących szafek i elementów wykończenia' });
    bulkBtn.addEventListener('click', ()=>{
      try{
        if(ns.wywiadRoomPreferencesBulk && typeof ns.wywiadRoomPreferencesBulk.open === 'function') ns.wywiadRoomPreferencesBulk.open(room);
      }catch(_){ }
    });
    const bulkAccess = h('div', { class:'wywiad-room-inline-form__bulk-access' }, [bulkBtn, h('div', { class:'muted xs', text:'Zastosowane zostaną zapisane preferencje pomieszczenia.' })]);
    form.appendChild(bulkAccess);

    const general = h('section', { class:'wywiad-zone-card wywiad-zone-card--general' });
    general.appendChild(h('div', { class:'wywiad-zone-card__title', text:'Standardy ogólne pomieszczenia' }));
    const generalGrid = h('div', { class:'wywiad-zone-grid' });
    [
      { key:'finishStandard', label:'Standard wykończenia', title:'Wybierz standard wykończenia', options:FINISH_STANDARDS },
      { key:'blendStandard', label:'Standard blend', title:'Wybierz standard blend', options:BLEND_STANDARDS }
    ].forEach((cfg)=>{
      const field = makeChoiceField({
        label:cfg.label,
        title:cfg.title,
        get:(d)=> d[cfg.key],
        set:(d,v)=>{ d[cfg.key] = text(v); },
        options:cfg.options,
        emptyLabel:GLOBAL_OPTION,
        effective:d=>api.getEffectiveGeneralPreference(d, cfg.key)
      }, draft, ()=>{ refreshSummary(); refreshers.forEach((fn)=>{ try{ fn(); }catch(_){ } }); });
      refreshers.push(field.refresh);
      generalGrid.appendChild(field.wrap);
    });
    for(const [kind,label] of [['countertop','Domyślny blat'],['wall','Domyślny panel ścienny']]){
      const materials=ns.drawingMaterials;
      if(!materials)break;
      const global=materials.programReference(kind);
      const inherited=ns.catalogSelectors?.findSheetMaterial(global);
      const empty=inherited?'Z ustawień programu • '+materials.label(inherited):'— wybierz materiał —';
      const field=makeChoiceField({
        label,title:'Wybierz: '+label.toLowerCase(),emptyLabel:empty,
        get:d=>d.surfaceMaterials?.[kind]||'',
        set:(d,value)=>{(d.surfaceMaterials||={})[kind]=text(value);},
        choices:()=>materials.options(kind,empty,draft.surfaceMaterials?.[kind]),
        format:id=>materials.options(kind,empty,id).find(row=>row.value===id)?.label||empty,
      },draft);
      generalGrid.appendChild(field.wrap);
    }
    if(ns.drawingMaterials){
      const catalog=ns.drawingMaterials;
      const ledValue=d=>d.surfaceMaterials?.led?'catalog:'+d.surfaceMaterials.led:(d.ledPanelMaterialZone||'');
      const ledChoices=()=>[
        {value:'',label:'Jak górne fronty'},
        {value:'lower',label:'Jak dolne fronty'},
        ...catalog.options('led','',draft.surfaceMaterials?.led,true).filter(row=>row.value)
          .map(row=>({value:'catalog:'+row.value,label:row.label})),
      ];
      const led=makeChoiceField({
        label:'Domyślny materiał panelu podszafkowego',emptyLabel:'Jak górne fronty',
        get:ledValue,choices:ledChoices,
        format:value=>ledChoices().find(row=>row.value===value)?.label||'Jak górne fronty',
        set:(d,value)=>{
          const surfaces=d.surfaceMaterials||={};
          delete surfaces.led;
          delete d.ledPanelMaterialZone;
          if(value==='lower')d.ledPanelMaterialZone='lower';
          if(value.startsWith('catalog:'))surfaces.led=value.slice('catalog:'.length);
        },
      },draft);
      generalGrid.appendChild(led.wrap);
    }
    general.appendChild(generalGrid);
    form.appendChild(general);

    const refreshAll = ()=>{
      refreshSummary();
      refreshers.forEach((fn)=>{ try{ fn(); }catch(_){ } });
    };
    const zoneKeys = Array.isArray(api.ZONE_KEYS) ? api.ZONE_KEYS : ['lower','middle','upper'];
    zoneKeys.forEach((zoneKey)=> form.appendChild(buildZoneCard(zoneKey, draft, refreshers, refreshAll)));

    form.appendChild(createSaveFooter('Preferencje materiałów i kolorów', [], ()=>{
      saveDraft(room, draft, ()=>renderSummary(room));
    }));
    refreshAll();
    return form;
  }

  function buildInlineForm(room, draft){
    return buildPreferencesContent(room, draft);
  }

  function saveDraft(room, draft, onSaved){
    const api = getApi();
    if(!api.validatePcvPreferences(draft)) return;
    const next = api.normalizeRoomPreferences(draft);
    if(JSON.stringify(next)===JSON.stringify(api.getRoomPreferences(room))) return onSaved();
    return api.runRoomDraft(room, ()=>api.setRoomPreferencesConfirmed(room, next), onSaved);
  }

  function buildForm(room, draft){
    const form = h('div', { class:'panel-box-form rozrys-panel-form rozrys-panel-form--stock wywiad-room-settings-modal wywiad-room-preferences-modal investor-card-sync' });
    const scroll = h('div', { class:'panel-box-form__scroll wywiad-room-settings-modal__scroll' });
    const intro = h('div', { class:'wywiad-room-settings-modal__intro' });
    intro.appendChild(h('div', { class:'wywiad-room-settings-modal__room', text:getRoomLabel(room) }));
    intro.appendChild(h('div', { class:'wywiad-room-settings-modal__auto wywiad-room-preferences-modal__note', text:'Preferencje są strefowe: dolna/stojące, środkowa/moduły i górna/wiszące.' }));
    scroll.appendChild(intro);
    scroll.appendChild(buildPreferencesContent(room, draft));
    form.appendChild(scroll);

    const footer = h('div', { class:'panel-box-form__footer rozrys-picker-footer rozrys-picker-footer--material wywiad-room-settings-modal__footer' });
    const exitBtn = h('button', { type:'button', class:'btn', text:'Wyjdź' });
    exitBtn.addEventListener('click', ()=> close());
    const saveBtn = h('button', { type:'button', class:'btn btn-success', text:'Zapisz' });
    saveBtn.addEventListener('click', ()=>{
      saveDraft(room, draft, ()=>{
        renderSummary(room);
        try{ if(typeof renderCabinets === 'function') renderCabinets(); }catch(_){ }
        close();
      });
    });
    footer.appendChild(exitBtn);
    footer.appendChild(saveBtn);
    form.appendChild(footer);
    return form;
  }

  function bindTriggerButtons(root){
    const scope = root && root.querySelector ? root : document;
    const btn = scope.getElementById ? scope.getElementById('openRoomPreferencesBtn') : document.getElementById('openRoomPreferencesBtn');
    if(!btn || btn.__wywiadRoomPreferencesBound) return;
    btn.__wywiadRoomPreferencesBound = true;
    btn.addEventListener('click', (event)=>{
      try{ event.preventDefault(); event.stopPropagation(); }catch(_){ }
      open();
    });
  }

  function renderSummary(roomArg){
    const room = text(roomArg || getCurrentRoom());
    const wrap = document.getElementById('roomPreferencesSummary');
    if(!wrap) return;
    const api = getApi();
    const prefs = api && typeof api.getRoomPreferences === 'function' ? api.getRoomPreferences(room) : {};
    wrap.innerHTML = '';
    wrap.appendChild(buildInlineForm(room, prefs));
    bindTriggerButtons(document);
  }

  function escapeHtml(value){
    return String(value == null ? '' : value).replace(/[&<>\"]/g, (ch)=> ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[ch] || ch));
  }

  function open(){
    const room = getCurrentRoom();
    if(!room) return false;
    const api = getApi();
    if(!(ns.panelBox && typeof ns.panelBox.open === 'function')) return false;
    const draft = api && typeof api.getRoomPreferences === 'function' ? api.getRoomPreferences(room) : {};
    const form = buildForm(room, draft);
    return showPreferencesForm(form);
  }
  function showPreferencesForm(form){
    ns.panelBox.open({
      title:'Preferencje materiałów i kolorów',
      contentNode: form,
      width:'860px',
      boxClass:'panel-box--rozrys wywiad-room-settings-box wywiad-room-preferences-box',
      dismissOnOverlay:true,
      dismissOnEsc:true
    });
    return true;
  }

  function close(){
    try{ if(ns.panelBox && typeof ns.panelBox.close === 'function') ns.panelBox.close(); }catch(_){ }
    return true;
  }

  function init(){
    if(typeof document === 'undefined' || !document) return;
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=> bindTriggerButtons(document), { once:true });
    else bindTriggerButtons(document);
  }

  init();

  ns.wywiadRoomPreferences = Object.assign({}, ns.wywiadRoomPreferences || {}, {
    renderSummary,
    buildInlineForm,
    open,
    close
  });
})();
