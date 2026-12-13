(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  function getFn(deps, key, fallback){
    return deps && typeof deps[key] === 'function' ? deps[key] : fallback;
  }

  function buildOfferSummary(draft, deps){
    const money = getFn(deps, 'money', (value)=> `${(Number(value)||0).toFixed(2)} PLN`);
    const num = getFn(deps, 'num', (value, fallback)=> {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    });
    const normalizeDraftSelection = getFn(deps, 'normalizeDraftSelection', ()=> ({ selectedRooms:[], materialScope:{ kind:'all', material:'', includeFronts:true, includeCorpus:true } }));
    const buildSelectionSummary = getFn(deps, 'buildSelectionSummary', ()=> ({ scopeText:'Korpusy + fronty' }));
    const data = draft && typeof draft === 'object' ? draft : {};
    const commercial = data.commercial || {};
    const summary = buildSelectionSummary(normalizeDraftSelection(data));
    const parts = [];
    if(String(commercial.versionName || '').trim()) parts.push(`Wersja: ${String(commercial.versionName).trim()}`);
    if(commercial.preliminary) parts.push('Wstępna wycena');
    parts.push(summary.scopeText);
    if(Number(commercial.discountPercent) > 0) parts.push(`Rabat ${Number(commercial.discountPercent).toFixed(2)}%`);
    else if(Number(commercial.discountAmount) > 0) parts.push(`Rabat ${money(commercial.discountAmount)}`);
    if(String(commercial.offerValidity || '').trim()) parts.push(`Ważność: ${String(commercial.offerValidity).trim()}`);
    if(String(commercial.leadTime || '').trim()) parts.push(`Termin: ${String(commercial.leadTime).trim()}`);
    return parts.join(' • ') || 'Brak dodatkowych ustawień oferty';
  }

  function buildSelectionMap(draft, deps){
    const num = getFn(deps, 'num', (value, fallback)=> {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    });
    const out = Object.create(null);
    const rows = Array.isArray(draft && draft.rateSelections) ? draft.rateSelections : [];
    rows.forEach((row)=>{
      const key = String(row && row.rateId || '');
      if(!key) return;
      out[key] = Math.max(0, num(row && row.qty, 0));
    });
    return out;
  }

  function saveRateSelectionRows(selections, deps){
    const patchOfferDraft = getFn(deps, 'patchOfferDraft', ()=> null);
    const num = getFn(deps, 'num', (value, fallback)=> {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    });
    return patchOfferDraft({
      rateSelections: (Array.isArray(selections) ? selections : [])
        .map((row)=> ({ rateId:String(row && row.rateId || ''), qty:Math.max(0, num(row && row.qty, 0)) }))
        .filter((row)=> row.rateId)
    });
  }

  function buildField(labelText, inputNode, full, deps){
    const h = getFn(deps, 'h');
    if(typeof h !== 'function') return null;
    const wrap = h('div', { class:'investor-choice-field quote-offer-field' });
    if(full) wrap.style.gridColumn = '1 / -1';
    wrap.appendChild(h('label', { text:labelText }));
    wrap.appendChild(inputNode);
    return wrap;
  }

  function makeRateSelectionRows(catalog, selectionMap, deps){
    const num = getFn(deps, 'num', (value, fallback)=> {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    });
    return (Array.isArray(catalog) ? catalog : []).map((rate)=> ({
      rateId: String(rate && rate.id || ''),
      qty: Math.max(0, num(selectionMap[String(rate && rate.id || '')], 0)),
    })).filter((row)=> row.rateId);
  }

  function saveSettings(draft, patch, fallback){
    return FC.quoteOfferStore?.saveSettings ? FC.quoteOfferStore.saveSettings(draft,patch) : fallback(patch);
  }

  function reportUnconfirmed(){
    FC.infoBox?.open({title:'Zapis niepotwierdzony',message:'Zachowano wartości formularza. Spróbuj ponownie.',okOnly:true});
  }

  function openDiscounts(h,draft,save){
    const form=h('form',{class:'quote-offer-editor'}),commercial=draft.commercial||{};
    const input=(title,value,max)=>{
      const field=h('input',{class:'investor-form-input',type:'number',min:0,max,step:'0.01',value:value||''});
      const label=h('label',{class:'quote-offer-field',text:title});label.append(field);form.append(label);return field;
    };
    const percent=input('Rabat (%)',commercial.discountPercent,100),amount=input('Rabat kwotowy (zł)',commercial.discountAmount,1e8);
    percent.oninput=()=>{if(Number(percent.value)>0)amount.value='';};
    amount.oninput=()=>{if(Number(amount.value)>0)percent.value='';};
    const status=h('p',{role:'status'}),actions=h('div',{class:'project-panel__actions'});
    const cancel=h('button',{type:'button',class:'btn',text:'Anuluj'}),confirm=h('button',{type:'submit',class:'btn btn-success',text:'Zapisz'});
    cancel.onclick=()=>FC.panelBox.close();actions.append(cancel,confirm);form.append(status,actions);
    form.onsubmit=async event=>{
      event.preventDefault();if(confirm.disabled||!form.reportValidity())return;
      confirm.disabled=cancel.disabled=true;
      try{if(!await save({discountPercent:Number(percent.value),discountAmount:Number(amount.value)}))throw Error();FC.panelBox.close();}
      catch(_){status.textContent='Zapis niepotwierdzony. Zachowano wpisane wartości.';}
      finally{confirm.disabled=cancel.disabled=false;}
    };
    FC.panelBox.open({title:'Rabaty',contentNode:form,width:'480px',boxClass:'panel-box--rozrys',dismissOnOverlay:false,beforeClose:()=>!confirm.disabled});
  }

  function renderPreliminaryToggle(card, ctx, deps){
    const h = getFn(deps, 'h');
    const getOfferDraft = getFn(deps, 'getOfferDraft', ()=> ({}));
    const patchOfferDraft = getFn(deps, 'patchOfferDraft', ()=> null);
    const normalizeDraftSelection = getFn(deps, 'normalizeDraftSelection', ()=> ({ selectedRooms:[], materialScope:{ kind:'all', material:'', includeFronts:true, includeCorpus:true } }));
    const defaultVersionName = getFn(deps, 'defaultVersionName', (preliminary)=> preliminary ? 'Wstępna oferta' : 'Oferta');
    const render = getFn(deps, 'render', ()=> {});
    if(typeof h !== 'function') return;
    const draft = getOfferDraft();
    const commercial = draft && draft.commercial || {};
    const preliminaryWrap = h('div', { class:'quote-offer-preliminary quote-offer-preliminary--topbar' });
    const preliminaryChip = h('label', { class:`rozrys-scope-chip rozrys-scope-chip--room-match quote-preliminary-chip${commercial.preliminary ? ' is-checked' : ''}` });
    const preliminaryInput = h('input', { type:'checkbox' });
    preliminaryInput.checked = !!commercial.preliminary;
    preliminaryInput.addEventListener('change', async()=>{
      const nextPreliminary = !!preliminaryInput.checked;
      const currentVersionName = String(commercial.versionName || '').trim();
      const selection = normalizeDraftSelection(draft);
      const prevDefault = defaultVersionName(!!commercial.preliminary, { selection });
      const nextDefault = defaultVersionName(nextPreliminary, { selection });
      preliminaryInput.disabled=true;
      try{
        if(!await saveSettings(draft,{ commercial:{ preliminary:nextPreliminary, versionName:(!currentVersionName || currentVersionName === prevDefault) ? nextDefault : currentVersionName } },patchOfferDraft))throw Error('SAVE_UNCONFIRMED');
        render(ctx);
      }catch(_){reportUnconfirmed();}
      finally{preliminaryInput.disabled=false;}
    });
    preliminaryChip.appendChild(preliminaryInput);
    preliminaryChip.appendChild(h('span', { text:'Wstępna wycena (bez pomiaru)' }));
    preliminaryWrap.appendChild(preliminaryChip);
    card.appendChild(preliminaryWrap);
  }

  function renderOfferEditor(card, ctx, deps){
    const h = getFn(deps, 'h');
    const getOfferDraft = getFn(deps, 'getOfferDraft', ()=> ({}));
    const patchOfferDraft = getFn(deps, 'patchOfferDraft', ()=> null);
    const normalizeDraftSelection = getFn(deps, 'normalizeDraftSelection', ()=> ({ selectedRooms:[], materialScope:{ kind:'all', material:'', includeFronts:true, includeCorpus:true } }));
    const defaultVersionName = getFn(deps, 'defaultVersionName', (preliminary)=> preliminary ? 'Wstępna oferta' : 'Oferta');
    const buildOfferSummaryFn = getFn(deps, 'buildOfferSummary', (draftArg)=> buildOfferSummary(draftArg, deps));
    const buildFieldFn = getFn(deps, 'buildField', (label, inputNode, full)=> buildField(label, inputNode, full, deps));
    const render = getFn(deps, 'render', ()=> {});
    const getIsOpen = getFn(deps, 'getIsOpen', ()=> false);
    const setIsOpen = getFn(deps, 'setIsOpen', ()=> {});
    if(typeof h !== 'function') return;

    const draft = getOfferDraft();
    const commercial = draft && draft.commercial || {};
    const isOpen = !!getIsOpen();

    const section = h('section', { class:`quote-offer-accordion rozrys-material-accordion${isOpen ? ' is-open' : ''}`, style:'margin-top:12px;' });
    const head = h('div', { class:'quote-offer-accordion__head' });
    const trigger = h('button', { class:'rozrys-material-accordion__trigger quote-offer-accordion__trigger', type:'button' });
    const titleBox = h('div', { class:'rozrys-material-accordion__title quote-offer-accordion__titlebox' });
    titleBox.appendChild(h('div', { class:'rozrys-material-accordion__title-line1', text:'Ustawienia oferty do nowej wyceny' }));
    titleBox.appendChild(h('div', { class:'rozrys-material-accordion__title-line2 quote-offer-accordion__summary-line', text:buildOfferSummaryFn(draft) }));
    const chevron = h('span', { class:`rozrys-material-accordion__chevron${isOpen ? ' is-open' : ''}`, html:'&#9662;', 'aria-hidden':'true' });
    trigger.appendChild(titleBox);
    trigger.appendChild(chevron);
    trigger.addEventListener('click', ()=>{
      setIsOpen(!isOpen);
      render(ctx);
    });
    head.appendChild(trigger);
    const headRow = h('div', { class:'quote-offer-accordion__head-row rozrys-material-accordion__grain-row' });
    headRow.appendChild(h('span', { class:'rozrys-pill is-raw quote-selection-info-pill', text:'Wpływa na kolejną wersję oferty' }));
    head.appendChild(headRow);
    section.appendChild(head);

    if(isOpen){
      const body = h('div', { class:'quote-offer-accordion__body rozrys-material-accordion__body' });
      const selection = normalizeDraftSelection(draft);
      const versionInput = h('input', { class:'investor-form-input', type:'text', value:String(commercial.versionName || defaultVersionName(!!commercial.preliminary, { selection }) || '') });
      const saveCommercial = async(patch)=>{
        try{if(!await saveSettings(draft,{commercial:patch},patchOfferDraft))throw Error('SAVE_UNCONFIRMED');}
        catch(_){reportUnconfirmed();}
      };
      const syncVersionName = ()=> saveCommercial({ versionName:String(versionInput.value || '').trim() || defaultVersionName(!!commercial.preliminary, { selection:normalizeDraftSelection(getOfferDraft()) }) });
      versionInput.addEventListener('focus', ()=>{ try{ versionInput.setSelectionRange(0, String(versionInput.value || '').length); }catch(_){ try{ versionInput.select(); }catch(__){} } });
      versionInput.addEventListener('pointerup', (ev)=>{ try{ ev.preventDefault(); }catch(_){ } try{ versionInput.setSelectionRange(0, String(versionInput.value || '').length); }catch(_){ try{ versionInput.select(); }catch(__){} } });
      versionInput.addEventListener('change', syncVersionName);
      const versionField = buildFieldFn('Nazwa wersji oferty', versionInput, true);
      if(versionField) body.appendChild(versionField);


      const breakChip=h('label',{class:'rozrys-scope-chip rozrys-scope-chip--room-match'+(commercial.billBreaks!==false?' is-checked':'')});
      const breakInput=h('input',{type:'checkbox'});breakInput.checked=commercial.billBreaks!==false;breakInput.dataset.billBreaks='true';
      breakChip.appendChild(breakInput);breakChip.appendChild(h('span',{text:'Naliczaj klientowi koszt przerw'}));
      let storedBreakChoice=commercial.billBreaks!==false;
      breakInput.addEventListener('change',async()=>{
        const choice=breakInput.checked;breakInput.disabled=true;
        const persist=()=>{const active=getOfferDraft();
          if(active.projectId!==draft.projectId||active.investorId!==draft.investorId||(active.commercial?.billBreaks!==false)!==storedBreakChoice)return false;
          return !!patchOfferDraft({commercial:{billBreaks:choice}});
        };
        try{const result=await (FC.quoteOfferStore?.commitSettings ? FC.quoteOfferStore.commitSettings(draft,persist) : persist());if(!result)throw Error('SAVE_UNCONFIRMED');storedBreakChoice=choice;breakChip.classList.toggle('is-checked',choice);render(ctx);}
        catch(_){FC.infoBox?.open({title:'Zapis niepotwierdzony',message:'Nie potwierdzono zmiany kosztu przerw. Zachowano wybór w formularzu; spróbuj ponownie.',okOnly:true});}
        finally{breakInput.disabled=false;}
      });
      body.appendChild(breakChip);
      body.appendChild(h('p',{class:'muted',text:'Przerwy wynikają z reguły cennika i długości każdego dnia. Wyłączenie kosztu nie skraca harmonogramu.'}));
      if(FC.realizationSettings){
        const label=h('label',{class:'rozrys-scope-chip rozrys-scope-chip--room-match'});
        const input=h('input',{type:'checkbox'});input.checked=commercial.toolsDaily===true;
        label.classList.toggle('is-checked',input.checked);
        input.addEventListener('change',async ()=>{
          const chosen=input.checked;input.disabled=true;
          try{
            if(!await saveSettings(draft,{commercial:{toolsDaily:chosen}},patchOfferDraft))throw Error('SAVE_UNCONFIRMED');
            label.classList.toggle('is-checked',chosen);
          }catch(error){input.checked=!chosen;reportUnconfirmed();}
          finally{input.disabled=false;}
        });
        label.append(input,h('span',{text:'Codziennie zabieramy narzędzia'}));
        body.appendChild(label);
      }
      const tools=h('div',{class:'grid-2 quote-offer-grid'});
      const discounts=h('button',{type:'button',class:'btn',text:'Rabaty'});
      discounts.onclick=()=>openDiscounts(h,getOfferDraft(),async patch=>{
        const ok=await saveSettings(draft,{commercial:patch},patchOfferDraft);
        if(ok)render(ctx);return ok;
      });
      tools.appendChild(discounts);
      if(FC.realizationVisitView){
        const expenses=h('button',{type:'button',class:'btn',text:'Koszty dodatkowe'});
        expenses.onclick=()=>FC.realizationVisitView.open(h);tools.appendChild(expenses);
        const supply=h('button',{type:'button',class:'btn',text:'Dostawy z hurtowni'});
        supply.onclick=()=>FC.realizationVisitView.openSupplierDeliveries(h);tools.appendChild(supply);
      }
      body.appendChild(tools);
      const grid = h('div', { class:'grid-2 quote-offer-grid', style:'margin-top:14px' });
      const validityInput = h('input', { class:'investor-form-input', type:'text', value:String(commercial.offerValidity || '') });
      const leadTimeInput = h('input', { class:'investor-form-input', type:'text', value:String(commercial.leadTime || '') });
      const deliveryInput = h('textarea', { class:'investor-form-input investor-form-textarea quote-offer-textarea' });
      deliveryInput.value = String(commercial.deliveryTerms || '');
      const noteInput = h('textarea', { class:'investor-form-input investor-form-textarea quote-offer-textarea' });
      noteInput.value = String(commercial.customerNote || '');

      function syncCommercial(){
        const nextCommercial = {
          offerValidity: String(validityInput.value || '').trim(),
          leadTime: String(leadTimeInput.value || '').trim(),
          deliveryTerms: String(deliveryInput.value || '').trim(),
          customerNote: String(noteInput.value || '').trim(),
        };
        void saveCommercial(nextCommercial);
      }

      [validityInput, leadTimeInput].forEach((input)=>{
        input.addEventListener('change', syncCommercial);
      });
      [deliveryInput, noteInput].forEach((input)=>{
        input.addEventListener('change', syncCommercial);
      });

      [
        buildFieldFn('Ważność oferty', validityInput),
        buildFieldFn('Termin realizacji', leadTimeInput),
        buildFieldFn('Warunki montażu / transportu', deliveryInput, true),
        buildFieldFn('Notatka dla klienta', noteInput, true),
      ].filter(Boolean).forEach((field)=> grid.appendChild(field));
      body.appendChild(grid);
      section.appendChild(body);
    }

    card.appendChild(section);
  }

  FC.wycenaTabEditor = Object.assign({}, FC.wycenaTabEditor || {}, {
    buildOfferSummary,
    buildSelectionMap,
    saveRateSelectionRows,
    buildField,
    makeRateSelectionRows,
    renderPreliminaryToggle,
    renderOfferEditor,
  });
})();
