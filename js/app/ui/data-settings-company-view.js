// js/app/ui/data-settings-company-view.js
// Widok danych firmy i transportu w trybiku.

(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const FC = root.FC;
  const dom = FC.dataSettingsDom || {};
  const h = dom.h;

  function text(value){ return String(value == null ? '' : value).trim(); }

  function makeInputField(label, value, onInput, opts){
    const options = opts || {};
    const wrap = h('label', { class:'data-settings-form-field' });
    wrap.appendChild(h('span', { class:'data-settings-form-label', text:label }));
    const tag = options.multiline ? 'textarea' : 'input';
    const input = h(tag, { class:'data-settings-form-control', value:value == null ? '' : value });
    if(options.type) input.setAttribute('type', options.type);
    if(options.placeholder) input.setAttribute('placeholder', options.placeholder);
    if(options.inputmode) input.setAttribute('inputmode', options.inputmode);
    if(options.autocomplete) input.setAttribute('autocomplete', options.autocomplete);
    if(tag === 'textarea') input.textContent = value == null ? '' : String(value);
    input.addEventListener('input', ()=> onInput(tag === 'textarea' ? input.value : input.value));
    wrap.appendChild(input);
    if(options.hint) wrap.appendChild(h('small', { class:'muted data-settings-form-hint', text:options.hint }));
    return wrap;
  }

  function getChoiceApi(){
    const api = FC.rozrysChoice;
    if(api && typeof api.createChoiceLauncher === 'function' && typeof api.openRozrysChoiceOverlay === 'function' && typeof api.setChoiceLaunchValue === 'function') return api;
    return null;
  }

  function makeChoiceButton(label){
    const api = getChoiceApi();
    if(api){
      const btn = api.createChoiceLauncher(label, '');
      btn.classList.add('data-settings-default-choice', 'rozrys-choice-launch--options-clean');
      return btn;
    }
    const btn = h('button', { type:'button', class:'rozrys-choice-launch rozrys-choice-launch--options-clean data-settings-default-choice' });
    btn.innerHTML = '<span class="rozrys-choice-launch__value"><span class="rozrys-choice-launch__label"></span><span class="rozrys-choice-launch__meta"></span></span><span class="rozrys-choice-launch__arrow">▾</span>';
    const labelEl = btn.querySelector('.rozrys-choice-launch__label');
    if(labelEl) labelEl.textContent = String(label || '');
    return btn;
  }

  function setChoiceButtonLabel(btn, label){
    const api = getChoiceApi();
    if(api) return api.setChoiceLaunchValue(btn, label, '');
    const labelEl = btn && btn.querySelector && btn.querySelector('.rozrys-choice-launch__label');
    if(labelEl) labelEl.textContent = String(label || '');
  }

  function makeChoiceField(label, options, value, onChange){
    const wrap = h('div', { class:'data-settings-default-field' });
    wrap.appendChild(h('div', { class:'data-settings-default-label', text:label }));
    const labelOf = (val)=> (options || []).find((row)=> String(row.value) === String(val || ''))?.label || String(val || '—');
    const btn = makeChoiceButton(labelOf(value));
    btn.addEventListener('click', async ()=>{
      const api = getChoiceApi();
      if(!api) return;
      const picked = await api.openRozrysChoiceOverlay({ title:'Wybierz: ' + label, value:String(value || ''), options });
      if(picked == null || String(picked) === String(value || '')) return;
      value = picked;
      setChoiceButtonLabel(btn, labelOf(value));
      if(typeof onChange === 'function') onChange(value);
    });
    wrap.appendChild(btn);
    return wrap;
  }

  function render(scroll,profileDraft,labelDraft){
    if(!(scroll && h && FC.companyProfile)) return;
    let persistedProfile = FC.companyProfile.normalizeProfile(FC.companyProfile.read());
    let draft = FC.companyProfile.normalizeProfile(profileDraft || persistedProfile);
    scroll.innerHTML = '';

    const card = h('section', { class:'data-settings-card data-settings-company-card' });
    const titleRow = h('div', { class:'data-settings-card-title-row' }, [h('h3', { text:'Dane firmy i transport' })]);
    const infoMessage = 'Tu trzymasz dane firmy, adres startowy trasy i konfigurację darmowego OpenRouteService/OpenStreetMap. Wpisujesz własny darmowy klucz użytkownika ORS; działa w limitach darmowego planu zewnętrznego dostawcy. Google Maps API nie jest używane.';
    if(FC.helpRegistry && typeof FC.helpRegistry.createTrigger === 'function') titleRow.appendChild(FC.helpRegistry.createTrigger({ key:'dataSettings.company.card', title:'Dane firmy i transport', message:infoMessage, scope:'dataSettings', className:'info-trigger data-settings-card-info', stop:false }));
    card.appendChild(titleRow);

    const summary = h('div', { class:'data-settings-defaults-summary muted', text:FC.companyProfile.buildSummary(draft) });
    card.appendChild(summary);
    function refreshSummary(){ summary.textContent = FC.companyProfile.buildSummary(draft); }

    const companyGrid = h('div', { class:'data-settings-form-grid' });
    [
      ['Nazwa robocza', 'displayName'],
      ['Nazwa na dokumentach', 'legalName'],
      ['Właściciel', 'ownerName'],
      ['NIP', 'nip'],
      ['REGON', 'regon'],
      ['Adres firmy', 'addressLine'],
      ['Kod pocztowy', 'postalCode'],
      ['Miasto', 'city'],
      ['Kraj', 'country'],
      ['Telefon kontaktowy', 'phone'],
      ['E-mail', 'email'],
      ['Strona www', 'website']
    ].forEach(([label, key])=>{
      companyGrid.appendChild(makeInputField(label, draft.company[key], (val)=>{ draft.company[key] = text(val); refreshSummary(); }, { type:key === 'email' ? 'email' : 'text' }));
    });
    companyGrid.appendChild(makeInputField('Notatka', draft.company.notes, (val)=>{ draft.company.notes = text(val); refreshSummary(); }, { multiline:true }));

    const transportGrid = h('div', { class:'data-settings-form-grid' });
    transportGrid.appendChild(makeChoiceField('Kilometry do wyceny', [
      { value:'one_way', label:'W jedną stronę' },
      { value:'round_trip', label:'Tam i z powrotem' }
    ], draft.transport.billingMode, (val)=>{ draft.transport.billingMode = val; refreshSummary(); }));
    transportGrid.appendChild(makeChoiceField('Profil trasy', [
      { value:'driving-car', label:'Samochód osobowy / dostawczy lekki' },
      { value:'driving-hgv', label:'Ciężarowy / większy transport' }
    ], draft.transport.profile, (val)=>{ draft.transport.profile = val; refreshSummary(); }));
    transportGrid.appendChild(makeInputField('Zaokrąglaj km w jedną stronę do', draft.transport.roundingKm, (val)=>{ draft.transport.roundingKm = val; refreshSummary(); }, { inputmode:'decimal', hint:'0 = bez zaokrąglania, 1 = do pełnego kilometra.' }));
    transportGrid.appendChild(makeInputField('Minimalna liczba km w jedną stronę', draft.transport.minimumBillableKm, (val)=>{ draft.transport.minimumBillableKm = val; refreshSummary(); }, { inputmode:'decimal' }));
    const priceSummary = h('div', { class:'data-settings-defaults-summary muted' });
    const refreshPrice = ()=>{ priceSummary.textContent = 'Koszt 1 km: ' + FC.companyProfile.fuelPricePerKm(draft).toLocaleString('pl-PL', {minimumFractionDigits:2, maximumFractionDigits:4}) + ' zł/km (paliwo × mnożnik, łącznie z amortyzacją). Dla nieedytowanej pozycji startowej; ręczna stawka cennika ma pierwszeństwo.'; };
    for(const [key,label] of [
      ['minimumTravelMin','Minimalny czas w jedną stronę (min)'],
      ['roundingTravelMin','Zaokrąglaj czas w górę do (min)'],
      ['fuelLitersPer100Km','Zużycie paliwa (l/100 km)'],
      ['fuelPricePerLiter','Cena paliwa (zł/l)'],
      ['vehicleCostMultiplier','Mnożnik kosztu paliwa i amortyzacji']
    ]) transportGrid.appendChild(makeInputField(label, draft.transport[key], val=>{ draft.transport[key]=val; refreshPrice(); refreshSummary(); }, {inputmode:'decimal'}));
    refreshPrice(); transportGrid.appendChild(priceSummary);
    transportGrid.appendChild(makeInputField('Klucz API OpenRouteService', draft.transport.apiKey, (val)=>{ draft.transport.apiKey = text(val); refreshSummary(); }, { type:'password', autocomplete:'off', hint:'Własny darmowy klucz użytkownika OpenRouteService. Darmowy plan ma limity zapytań; bez klucza zostaje ręczne wpisywanie km i przycisk otwierania map.' }));
    transportGrid.appendChild(makeInputField('Atrybucja map', draft.transport.attribution, (val)=>{ draft.transport.attribution = text(val); refreshSummary(); }, { multiline:true }));

    card.appendChild(dom.makeAccordion ? dom.makeAccordion('Dane firmy', [companyGrid], { open:true }) : companyGrid);
    card.appendChild(dom.makeAccordion ? dom.makeAccordion('Transport i trasy', [transportGrid], { open:false, infoMessage:'Adres klienta zostaje przy inwestorze. Tutaj ustawiasz adres startowy firmy, własny klucz ORS oraz zasady przeliczania kilometrów do kosztu transportu. Integracja jest darmowa tylko w limitach OpenRouteService i nie korzysta z Google Maps API.' }) : transportGrid);

    const deviceLabel = FC.localDeviceLabel;
    let persistedLabel = deviceLabel?.read();
    let label = labelDraft ?? persistedLabel;
    let deviceInput;
    if(deviceLabel){
      const field = makeInputField('Nazwa urządzenia', label, value=>{ label = value; }, {
        hint:'Zapisywana na tym urządzeniu. Może być widoczna przy blokadzie projektu.'
      });
      deviceInput = field.querySelector('input');
      deviceInput.maxLength = 64;
      card.appendChild(field);
    }

    const actions = h('div', { class:'data-settings-actions data-settings-defaults-actions' });
    const resetBtn = h('button', { type:'button', class:'btn btn-danger', text:'Przywróć firmę' });
    const cancelBtn = h('button', { type:'button', class:'btn btn-primary', text:'Anuluj zmiany' });
    const saveBtn = h('button', { type:'button', class:'btn btn-success', text:'Zapisz' });
    let saving = false;
    resetBtn.addEventListener('click', ()=> render(scroll,FC.companyProfile.DEFAULT_COMPANY_PROFILE,label));
    cancelBtn.addEventListener('click', ()=> render(scroll));
    const saveCompany = (FC.applicationWrite?.handler||((fn)=>fn))(next=>{
      const saved = FC.companyProfile.write(next);
      if(!saved){ dom.info?.('Nie zapisano danych','Zmiany pozostały w formularzu. Spróbuj ponownie.'); return false; }
      return saved;
    });
    saveBtn.addEventListener('click', async ()=>{
      if(saving) return;
      saving = true;
      for(const control of [saveBtn,resetBtn,cancelBtn]) control.disabled = true;
      const submittedLabel = label;
      const submittedProfile = FC.companyProfile.normalizeProfile(draft);
      try{
        const changed = JSON.stringify(submittedProfile) !== JSON.stringify(persistedProfile);
        if(changed){
          const saved = await saveCompany(submittedProfile);
          if(!saved) return;
          persistedProfile = saved;
        }
        if(deviceLabel && submittedLabel !== persistedLabel){
          try{ persistedLabel = deviceLabel.write(submittedLabel); }
          catch(_){
            const message = changed ? 'Dane firmy zapisano. Nie udało się zapisać nazwy urządzenia.'
              : 'Nazwa urządzenia pozostała w formularzu. Spróbuj ponownie.';
            dom.info?.('Zapis niepełny',message);
            return;
          }
          if(label === submittedLabel){
            label = persistedLabel;
            deviceInput.value = persistedLabel;
          }
        }
        if(JSON.stringify(FC.companyProfile.normalizeProfile(draft)) === JSON.stringify(submittedProfile)) draft = persistedProfile;
        refreshSummary();
        dom.info?.('Zapisano','Ustawienia zapisano na tym urządzeniu.');
      }catch(_){
        dom.info?.('Nie potwierdzono zapisu','Zmiany pozostały w formularzu. Spróbuj ponownie.');
      }finally{
        saving = false;
        for(const control of [saveBtn,resetBtn,cancelBtn]) control.disabled = false;
      }
    });
    actions.appendChild(resetBtn);
    actions.appendChild(cancelBtn);
    actions.appendChild(saveBtn);
    card.appendChild(actions);
    scroll.appendChild(card);
  }

  function renderProcurement(parent,procurement,draw){
    const view=FC.financeView,box=view.section(parent,'Dostawy z hurtowni');
    view.field(box,'Sprzedaż brutto za transport płyt (zł)',procurement.rates,'sheets');
    view.field(box,'Sprzedaż brutto za transport akcesoriów (zł)',procurement.rates,'accessories');
    const materials=(FC.catalogSelectors?.getSheetMaterials?.()||[]).map(row=>({value:row.id,label:row.name}));
    const suppliers=(FC.catalogStore?.getHardwareSuppliers?.()||[]).filter(row=>row.active!==false).map(row=>({value:row.id,label:row.name}));
    const pick=(title,options,value)=>FC.rozrysChoice?.openRozrysChoiceOverlay?.({title,options,value,searchable:true});
    for(const row of procurement.sources){
      const line=h('div',{class:'data-settings-actions'});box.appendChild(line);
      const material=materials.find(item=>item.value===row.materialId)?.label||row.materialId;
      const supplier=suppliers.find(item=>item.value===row.supplierId)?.label||row.supplierId;
      line.appendChild(h('p',{text:material+' · '+supplier}));
      view.button(line,'Zmień dostawcę',async()=>{
        const id=await pick('Dostawca materiału',suppliers,row.supplierId);
        if(id&&id!==row.supplierId){row.supplierId=id;draw();}
      });
      view.button(line,'Usuń powiązanie',()=>{procurement.sources=procurement.sources.filter(item=>item!==row);draw();});
    }
    view.button(box,'Powiąż materiał z dostawcą',async()=>{
      const options=materials.filter(item=>!procurement.sources.some(row=>row.materialId===item.value));
      const materialId=await pick('Materiał z cennika',options,'');
      if(!materialId)return;
      const supplierId=await pick('Dostawca materiału',suppliers,'');
      if(supplierId){procurement.sources.push({materialId,supplierId});draw();}
    });
  }

  function renderVehicles(scroll){
    const company=FC.companyProfile,view=FC.financeView,profile=company.normalizeProfile(company.read()),source=JSON.stringify(profile);
    const transport=profile.transport,finance=FC.businessCosts.read().finance;
    transport.vehicles??=company.defaultVehicles();transport.vehicleDefaults??={delivery:'',survey:''};
    transport.procurement=company.procurement(transport);
    const defaultPeriod=FC.businessCosts.consumableMonths()[0];
    function draw(){
      const top=scroll.scrollTop;scroll.innerHTML='';
      const card=h('section',{class:'data-settings-card data-settings-costs-card','data-finance-accordions':'','data-accordion-group':''});
      card.appendChild(h('h3',{text:'Samochody i transport'}));
      card.appendChild(h('p',{class:'muted',text:'Paliwo i utrzymanie wyliczają koszt kilometra. Wybierz pojazd do pomiarów i dostaw. Dotychczasową podstawę kosztu można zachować.'}));
      renderProcurement(card,transport.procurement,draw);
      for(const [purpose,label] of [['delivery','Domyślny do dostaw i montażu'],['survey','Domyślny do pomiarów']]){
        view.choices(card,label,transport.vehicleDefaults,purpose,[['','Dotychczasowe ustawienia transportu'],...transport.vehicles.map(row=>[row.id,row.name])]);
      }
      for(const vehicle of transport.vehicles){
        const panel=view.section(card,vehicle.name,true);
        const title=h('p',{class:'finance-cost-totals'});panel.appendChild(title);
        const refresh=()=>{
          const cost=company.vehicleBudget(vehicle,finance);
          title.textContent=cost.error||'Paliwo '+view.money(cost.fuel)+'/km · utrzymanie '+view.money(cost.upkeep)+
            '/km · razem brutto '+cost.gross.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:4})+' zł/km · koszt po VAT '+view.money(cost.expense)+'/km';
        };
        view.field(panel,'Nazwa pojazdu',vehicle,'name',{type:'text'});
        view.field(panel,'Rodzaj paliwa',vehicle,'fuel',{type:'text'});
        for(const [key,label,max] of [['litres','Spalanie (l/100 km)'],['price','Cena paliwa (zł/l)'],['multiplier','Mnożnik paliwa'],
          ['fuelVat','VAT paliwa (%)',100],['km','Roczny przebieg (km)'],['deduction','Odliczenie VAT (%) · puste dziedziczy firmę',100]]){
          view.field(panel,label,vehicle,key,{max,change:refresh});
        }
        for(const record of vehicle.maintenance){
          const entry=view.section(panel,record.name);
          view.field(entry,'Nazwa kosztu',record,'name',{type:'text'});
          view.field(entry,'Budżet roczny brutto (zł)',record,'gross',{change:refresh});
          view.field(entry,'VAT (%)',record,'vat',{max:100,change:refresh});
          for(const row of record.months){
            const values=h('div',{class:'data-settings-form-grid'});entry.appendChild(values);
            view.field(values,'Miesiąc wydatku',row,'period',{type:'month',change:refresh});
            view.field(values,'Kwota dokumentu brutto (zł)',row,'gross',{change:refresh});
            view.field(values,'VAT dokumentu (%)',row,'vat',{max:100,change:refresh});
            view.button(values,'Usuń wiersz',()=>{record.months=record.months.filter(item=>item!==row);draw();});
          }
          view.button(entry,'Dodaj wydatek miesięczny',()=>{record.months.push({period:defaultPeriod,gross:'',vat:record.vat});draw();});
          view.button(entry,'Usuń koszt z pojazdu',()=>{vehicle.maintenance=vehicle.maintenance.filter(row=>row!==record);draw();});
        }
        view.button(panel,'Dodaj koszt utrzymania',()=>{vehicle.maintenance.push({name:'Koszt utrzymania',gross:'',vat:23,months:[]});draw();});
        refresh();
      }
      view.button(card,'Dodaj pojazd',()=>{transport.vehicles.push({id:crypto.randomUUID(),name:'Nowy pojazd',fuel:'',litres:'',price:'',multiplier:1,km:'',fuelVat:23,deduction:'',maintenance:[]});draw();});
      const actions=h('div',{class:'data-settings-actions'});card.appendChild(actions);
      view.button(actions,'Anuluj zmiany',()=>renderVehicles(scroll));
      const save=view.button(actions,'Zapisz',async()=>{
        if(![...card.querySelectorAll('input')].every(input=>input.reportValidity?.()!==false))return;
        const chosen=Object.values(transport.vehicleDefaults).filter(Boolean).map(id=>transport.vehicles.find(row=>row.id===id));
        const invalid=chosen.some(row=>!row||company.vehicleBudget(row,finance).error)||transport.vehicles.some(row=>!row.name.trim()||
          row.maintenance.some(cost=>!cost.name.trim()||cost.months.some(entry=>!FC.companyFinance.isMonth(entry.period)||FC.companyFinance.value(entry.gross)===null)));
        if(invalid){dom.info?.('Sprawdź pojazdy','Uzupełnij wybrane pojazdy, koszty, miesiące i przebieg roczny.');return;}
        save.disabled=true;
        try{
          const commit=()=>{
            if(JSON.stringify(company.normalizeProfile(company.read()))!==source)throw Error('Ustawienia zmieniły się podczas edycji. Otwórz ponownie aktualne dane.');
            return Boolean(company.write(profile));
          };
          if(!await (FC.applicationWrite?.globals?FC.applicationWrite.globals(commit):commit()))throw Error('Nie potwierdzono zapisu.');
          renderVehicles(scroll);
        }catch(error){dom.info?.('Nie zapisano pojazdów',error.message);}
        finally{save.disabled=false;}
      });
      scroll.appendChild(card);scroll.scrollTop=top;
    }
    draw();
  }

  FC.dataSettingsCompanyView = { render,renderVehicles };
})();
