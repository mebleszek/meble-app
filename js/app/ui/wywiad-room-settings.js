(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  const FIELD_DEFS = [
    { key:'roomHeight', label:'Wys. pomieszczenia (cm)', step:'0.1' },
    { key:'bottomHeight', label:'Wys. dołu z nogami (cm)', step:'0.1' },
    { key:'legHeight', label:'Wys. nóżek (cm)', step:'0.1' },
    { key:'counterThickness', label:'Gr. blatu (cm)', step:'0.1' },
    { key:'gapHeight', label:'Odstęp / gap (cm)', step:'0.1' },
    { key:'ceilingBlende', label:'Blenda góra (cm)', step:'0.1' }
  ];

  function getSharedUiState(){
    try{ if(typeof uiState !== 'undefined' && uiState && typeof uiState === 'object') return uiState; }catch(_){ }
    try{ if(window.uiState && typeof window.uiState === 'object') return window.uiState; }catch(_){ }
    return null;
  }

  function getSharedProjectData(){
    try{ if(typeof projectData !== 'undefined' && projectData && typeof projectData === 'object') return projectData; }catch(_){ }
    try{ if(window.projectData && typeof window.projectData === 'object') return window.projectData; }catch(_){ }
    return null;
  }

  function getCurrentRoom(){
    try{
      const state = getSharedUiState();
      return String((state && state.roomType) || '').trim();
    }catch(_){ return ''; }
  }

  function getRoomSettings(room){
    const key = String(room || '').trim();
    if(!key) return null;
    try{
      const project = getSharedProjectData();
      const data = project && project[key];
      if(data && typeof data === 'object') return data.settings || null;
    }catch(_){ }
    return null;
  }

  function getRoomLabel(room){
    const key = String(room || '').trim();
    if(!key) return 'Pomieszczenie';
    try{
      const registry = window.FC && window.FC.roomRegistry;
      if(registry && typeof registry.getRoomLabel === 'function') return registry.getRoomLabel(key);
    }catch(_){ }
    return key.charAt(0).toUpperCase() + key.slice(1);
  }

  function formatNumber(value){
    const n = Number(value);
    if(!Number.isFinite(n)) return '0';
    const rounded = Math.round(n * 10) / 10;
    if(Math.abs(rounded - Math.round(rounded)) < 0.0001) return String(Math.round(rounded));
    return String(rounded).replace('.', ',');
  }

  function drawnHeight(room){
    const range = ns.calc?.drawingHeights?.(getSharedProjectData()?.[room]);
    if(!range) return '';
    return formatNumber(range.min) + (range.max !== range.min ? '–' + formatNumber(range.max) : '');
  }

  function showHeight(input, room, field){
    const height = field.key === 'roomHeight' && drawnHeight(room);
    if(!height) return;
    input.type = 'text';
    input.readOnly = true;
    input.value = height + ' cm · z rysunku';
  }

  function getAutoTopHeight(room, override){
    if(ns.calc?.calculateAvailableTopHeight) return ns.calc.calculateAvailableTopHeight(getSharedProjectData(), room, override);
    const source = override || getRoomSettings(room) || {};
    const h = (Number(source.roomHeight) || 0)
      - (Number(source.bottomHeight) || 0)
      - (Number(source.counterThickness) || 0)
      - (Number(source.gapHeight) || 0)
      - (Number(source.ceilingBlende) || 0);
    return h > 0 ? Math.round(h * 10) / 10 : 0;
  }

  function makeCompactSummary(settings, room){
    const line = document.createElement('div');
    line.className = 'wywiad-room-shell__stats-line';
    line.innerHTML = '<strong>Parametry:</strong> '
      + 'wys. ' + (drawnHeight(room) || formatNumber(settings.roomHeight)) + ' cm'
      + ' • dół ' + formatNumber(settings.bottomHeight) + ' cm'
      + ' • nóżki ' + formatNumber(settings.legHeight) + ' cm'
      + ' • blat ' + formatNumber(settings.counterThickness) + ' cm'
      + ' • gap ' + formatNumber(settings.gapHeight) + ' cm'
      + ' • blenda ' + formatNumber(settings.ceilingBlende) + ' cm';
    return line;
  }


  function createSaveFooter(sectionTitle, onSave){
    const api = ns.wywiadRoomAccordionActions;
    if(api && typeof api.createSaveFooter === 'function'){
      return api.createSaveFooter({ sectionTitle, buttonText:'Zapisz zmiany', onSave }).footer;
    }
    const footer = document.createElement('div');
    footer.className = 'wywiad-room-inline-form__footer';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-success wywiad-room-inline-form__save';
    saveBtn.textContent = 'Zapisz zmiany';
    saveBtn.setAttribute('aria-label', 'Zapisz zmiany — ' + sectionTitle);
    saveBtn.addEventListener('click', onSave);
    footer.appendChild(saveBtn);
    return footer;
  }

  function bindTriggerButtons(root){
    // Etap room_accordion_inline_v1: parametry są edytowane bezpośrednio w akordeonie.
    // Funkcja zostaje jako zgodny kontrakt dla starszych testów i akcji.
    const scope = root && root.querySelector ? root : document;
    const btn = scope.getElementById ? scope.getElementById('openRoomSettingsBtn') : document.getElementById('openRoomSettingsBtn');
    if(!btn || btn.__wywiadRoomSettingsBound) return;
    btn.__wywiadRoomSettingsBound = true;
    btn.addEventListener('click', (event)=>{
      try{ event.preventDefault(); event.stopPropagation(); }catch(_){ }
      open();
    });
  }

  function designOptions(container, settings, onChange){
    const group = document.createElement('fieldset');
    group.className = 'wywiad-room-design';
    const title = document.createElement('legend');
    title.textContent = 'Zakres projektu';
    group.appendChild(title);
    const options = [];
    const selected = ()=>options.find(input=>input.checked)?.value || 'documentation';
    for(const [key, name] of [['concept','Projektowanie od podstaw'],['adaptation','Adaptacja projektu klienta']]){
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = key;
      input.checked = (settings.designMode ?? 'concept') === key;
      options.push(input);
      input.addEventListener('change', ()=>{
        if(input.checked) options.forEach(other=>{ if(other !== input) other.checked = false; });
        onChange?.(selected());
      });
      const caption = document.createElement('span');
      caption.textContent = name;
      label.appendChild(input);
      label.appendChild(caption);
      group.appendChild(label);
    }
    const hint = document.createElement('small');
    hint.textContent = 'Gdy oba pola są puste, wycena obejmuje tylko dokumentację technologiczną. Czas dodatkowego projektu zależy od liczby korpusów.';
    group.appendChild(hint);
    container.appendChild(group);
    return selected;
  }

  function buildInlineControls(room, settings){
    const box = document.createElement('div');
    box.className = 'wywiad-room-inline-form wywiad-room-inline-form--settings';

    const summary = makeCompactSummary(settings, room);
    summary.classList.add('wywiad-room-inline-form__summary');
    box.appendChild(summary);

    const topStat = document.createElement('div');
    topStat.className = 'wywiad-room-inline-form__auto muted xs';
    box.appendChild(topStat);

    const grid = document.createElement('div');
    grid.className = 'grid-2 wywiad-room-settings-modal__grid wywiad-room-inline-form__grid';
    box.appendChild(grid);

    const inputs = {};
    function refreshPreview(){
      const preview = buildPreviewSettings(inputs);
      topStat.innerHTML = 'Auto-wysokość góry: <strong>' + formatNumber(getAutoTopHeight(room, preview)) + ' cm</strong>';
    }

    FIELD_DEFS.forEach((field)=>{
      const fieldEl = document.createElement('div');
      fieldEl.className = 'wywiad-room-settings-modal__field wywiad-room-inline-form__field';

      const label = document.createElement('label');
      label.className = 'wywiad-room-settings-modal__label';
      label.setAttribute('for', 'roomSettingInline_' + field.key);
      label.textContent = field.label;

      const input = document.createElement('input');
      input.type = 'number';
      input.id = 'roomSettingInline_' + field.key;
      input.className = 'investor-form-input wywiad-room-settings-modal__input wywiad-room-inline-form__input';
      input.step = field.step || '0.1';
      input.inputMode = 'decimal';
      input.value = formatNumber(settings[field.key]).replace(',', '.');
      showHeight(input, room, field);
      input.addEventListener('input', refreshPreview);
      input.addEventListener('change', refreshPreview);

      inputs[field.key] = input;
      fieldEl.appendChild(label);
      fieldEl.appendChild(input);
      grid.appendChild(fieldEl);
    });

    const selectedDesign = designOptions(box, settings);
    box.appendChild(createSaveFooter('Parametry pomieszczenia', ()=>{
      const values = buildPreviewSettings(inputs);
      values.designMode = selectedDesign();
      return saveSettings(room, values, ()=>renderSummary(room));
    }));

    refreshPreview();
    return box;
  }

  function renderSummary(roomArg){
    const room = String(roomArg || getCurrentRoom() || '').trim();
    const wrap = document.getElementById('roomSettingsSummary');
    if(!wrap) return;
    wrap.innerHTML = '';
    const settings = getRoomSettings(room);
    if(!settings) return;
    wrap.appendChild(buildInlineControls(room, settings));
    bindTriggerButtons(document);
  }

  function buildPreviewSettings(inputs){
    const preview = {};
    FIELD_DEFS.forEach((field)=>{
      const input = inputs[field.key];
      if(input && !input.readOnly && input.value !== '') preview[field.key] = input.value;
      else if(field.key !== 'roomHeight') preview[field.key] = 0;
    });
    return preview;
  }

  function parseSettingValue(value){
    const raw = String(value == null ? '' : value).replace(',', '.').trim();
    if(raw === '') return 0;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function saveSettings(room, values, onSaved){
    const change = ()=>applySettingsValues(room, values);
    const settings = getRoomSettings(room);
    if(ns.applicationWrite && settings && !Object.keys(changes(room, settings, values)).length){
      onSaved?.();
      return {ok:true, changed:false, project:getSharedProjectData()};
    }
    if(!ns.applicationWrite){
      const result = change();
      if(result.ok) onSaved?.();
      return result;
    }
    return ns.roomPreferences.runRoomDraft(room, change, onSaved);
  }

  function changes(room, settings, values){
    const updates = {};
    if(['concept','adaptation','documentation'].includes(values?.designMode) &&
       values.designMode !== (settings.designMode ?? 'concept')) updates.designMode = values.designMode;
    for(const {key} of FIELD_DEFS){
      if(!values || !Object.prototype.hasOwnProperty.call(values, key)) continue;
      const value = parseSettingValue(values[key]);
      if(key==='roomHeight' && (drawnHeight(room) || value<=0)) continue;
      if(value !== parseSettingValue(settings[key])) updates[key] = value;
    }
    return updates;
  }

  function applySettingsValues(roomArg, values){
    try{
      const room = String(roomArg || getCurrentRoom() || '').trim();
      const project = getSharedProjectData();
      if(!room || !project || !project[room] || !project[room].settings) return { ok:false };
      const updates = changes(room, project[room].settings, values);
      if(!Object.keys(updates).length) return { ok:true, changed:false, project };
      const nextProject = JSON.parse(JSON.stringify(project));
      Object.assign(nextProject[room].settings, updates);
      const api = ns.roomPreferences;
      const result = api && typeof api.saveRoomProjectConfirmed === 'function'
        ? api.saveRoomProjectConfirmed(nextProject) : { ok:false };
      if(result.ok !== true) return result;
      const render = ()=>{
        try{ window.renderTopHeight?.(room); }catch(_){ }
        try{ window.renderCabinets?.(); }catch(_){ }
      };
      if(ns.applicationWrite) ns.applicationWrite.afterCommit(render);
      else render();
      return result;
    }catch(_){
      try{ ns.roomPreferences.notifyRoomSaveFailure(); }catch(_){ }
      return { ok:false };
    }
  }

  function applySetting(field, value){
    if(!FIELD_DEFS.some((definition)=> definition.key === field)) return { ok:false };
    return saveSettings(getCurrentRoom(), { [field]:value });
  }

  function open(){
    const room = getCurrentRoom();
    const settings = getRoomSettings(room);
    if(!room || !settings) return false;
    if(!(ns.panelBox && typeof ns.panelBox.open === 'function')) return false;

    const form = document.createElement('div');
    form.className = 'panel-box-form rozrys-panel-form rozrys-panel-form--stock wywiad-room-settings-modal investor-card-sync';

    const scroll = document.createElement('div');
    scroll.className = 'panel-box-form__scroll wywiad-room-settings-modal__scroll';
    form.appendChild(scroll);

    const intro = document.createElement('div');
    intro.className = 'wywiad-room-settings-modal__intro';

    const roomBadge = document.createElement('div');
    roomBadge.className = 'wywiad-room-settings-modal__room';
    roomBadge.textContent = getRoomLabel(room);

    const topStat = document.createElement('div');
    topStat.className = 'wywiad-room-settings-modal__auto';
    topStat.innerHTML = 'Auto-wysokość góry: <strong>' + formatNumber(getAutoTopHeight(room, settings)) + ' cm</strong>';

    intro.appendChild(roomBadge);
    intro.appendChild(topStat);
    scroll.appendChild(intro);

    const grid = document.createElement('div');
    grid.className = 'grid-2 wywiad-room-settings-modal__grid';
    scroll.appendChild(grid);

    const inputs = {};

    function refreshPreview(){
      const preview = buildPreviewSettings(inputs);
      topStat.innerHTML = 'Auto-wysokość góry: <strong>' + formatNumber(getAutoTopHeight(room, preview)) + ' cm</strong>';
    }

    FIELD_DEFS.forEach((field)=>{
      const fieldEl = document.createElement('div');
      fieldEl.className = 'wywiad-room-settings-modal__field';

      const label = document.createElement('label');
      label.className = 'wywiad-room-settings-modal__label';
      label.setAttribute('for', 'roomSettingModal_' + field.key);
      label.textContent = field.label;

      const input = document.createElement('input');
      input.type = 'number';
      input.id = 'roomSettingModal_' + field.key;
      input.className = 'investor-form-input wywiad-room-settings-modal__input';
      input.step = field.step || '0.1';
      input.inputMode = 'decimal';
      input.value = formatNumber(settings[field.key]).replace(',', '.');
      showHeight(input, room, field);
      input.addEventListener('input', refreshPreview);
      input.addEventListener('change', ()=>{
        saveSettings(room, { [field.key]:input.value }, ()=>renderSummary(room));
        refreshPreview();
      });

      inputs[field.key] = input;
      fieldEl.appendChild(label);
      fieldEl.appendChild(input);
      grid.appendChild(fieldEl);
    });

    designOptions(scroll, settings, designMode=>saveSettings(room, {designMode}, ()=>renderSummary(room)));
    const footer = document.createElement('div');
    footer.className = 'panel-box-form__footer rozrys-picker-footer rozrys-picker-footer--material wywiad-room-settings-modal__footer';
    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'btn';
    exitBtn.textContent = 'Wyjdź';
    exitBtn.addEventListener('click', ()=> close());
    footer.appendChild(exitBtn);
    form.appendChild(footer);

    ns.panelBox.open({
      title:'Parametry pomieszczenia',
      contentNode: form,
      width:'700px',
      boxClass:'panel-box--rozrys wywiad-room-settings-box',
      dismissOnOverlay:true,
      dismissOnEsc:true
    });

    requestAnimationFrame(()=>{
      try{ inputs.roomHeight && inputs.roomHeight.focus(); }catch(_){ }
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

  ns.wywiadRoomSettings = Object.assign({}, ns.wywiadRoomSettings || {}, {
    open,
    close,
    renderSummary,
    getAutoTopHeight,
    applySettingsValues,
    applySetting,
    bindTriggerButtons,
  });
})();
