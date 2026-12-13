// js/app/ui/data-settings-business-costs-view.js
// Widok kosztów firmy w trybiku.

(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const FC = root.FC;
  const dom = FC.dataSettingsDom || {};
  const h = dom.h;

  function text(value){ return String(value == null ? '' : value).trim(); }

  function makeInput(label, value, onInput, opts){
    const options = opts || {};
    const wrap = h('label', { class:'data-settings-form-field' });
    wrap.appendChild(h('span', { class:'data-settings-form-label', text:label }));
    const input = h(options.multiline ? 'textarea' : 'input', { class:'data-settings-form-control', value:value == null ? '' : value });
    if(options.type) input.setAttribute('type', options.type);
    if(options.inputmode) input.setAttribute('inputmode', options.inputmode);
    if(options.multiline) input.textContent = value == null ? '' : String(value);
    input.addEventListener('input', ()=> onInput(input.value));
    wrap.appendChild(input);
    return wrap;
  }

  function rowTitle(row){
    const gross=row.amountGrossBudget!=null;
    const value=gross?row.amountGrossBudget:row.amountNet;
    const amount = value ? (' • ' + value + (gross?' zł do zapłaty':' zł netto')) : '';
    return (row.name || 'Koszt firmy') + amount;
  }

  function renderRow(row, draft, refresh, refreshers){
    const card = h('div', { class:'data-settings-cost-row' });
    const head = h('div', { class:'data-settings-cost-row__head' });
    const active = h('button', { type:'button', class:'btn btn-sm ' + (row.active ? 'btn-success' : 'btn-primary'), text:row.active ? 'Aktywny' : 'Wyłączony' });
    active.addEventListener('click', ()=>{ row.active = !row.active; refresh(true); });
    const remove = h('button', { type:'button', class:'btn btn-sm btn-danger', text:'Usuń' });
    remove.addEventListener('click', ()=>{ draft.rows = draft.rows.filter((item)=> item.id !== row.id); refresh(true); });
    remove.disabled=draft.rows.some(item=>item.seriesId===row.id);
    head.appendChild(h('strong',{text:rowTitle(row)+(row.effectiveFrom?' · od '+row.effectiveFrom:'')}));
    const actions = h('div', { class:'data-settings-cost-row__actions' }, [active, remove]);
    head.appendChild(actions);
    card.appendChild(head);

    const grid = h('div', { class:'data-settings-cost-grid' });
    grid.appendChild(makeInput('Nazwa kosztu', row.name, (val)=>{ row.name = text(val); refresh(); }));
    grid.appendChild(makeInput('Kategoria', row.category, (val)=>{ row.category = text(val); refresh(); }));
    const amounts=()=>FC.businessCosts.costAmounts(row,draft.finance);
    const gross=row.amountGrossBudget??(amounts()?String(Math.round(amounts().gross*100)/100):'');
    const amount=makeInput('Kwota brutto z dokumentu za okres (zł)',gross,val=>{
      row.amountGrossBudget=val;refresh();
    },{inputmode:'decimal'});
    grid.appendChild(amount);
    const vat=makeInput('VAT zakupu (%)',row.vatRate,val=>{
      row.vatRate=val;
      if(row.amountGrossBudget==null&&gross!=='')row.amountGrossBudget=amount.querySelector('input').value;
      refresh();
    },{inputmode:'decimal'});
    grid.appendChild(vat);
    grid.appendChild(makeInput('Dzień płatności', row.paymentDay, (val)=>{ row.paymentDay = text(val); refresh(); }, { inputmode:'numeric' }));
    grid.appendChild(makeInput('Notatka', row.note, (val)=>{ row.note = text(val); refresh(); }, { multiline:true }));
    const view=FC.financeView;
    const periods={monthly:'Miesiąc',quarterly:'Kwartał',halfYear:'Półrocze',yearly:'Rok'};
    if(!row.effectiveFrom&&!remove.disabled)periods.once='Jednorazowo';
    view.choices(grid,'Okres',row,'billingPeriod',Object.entries(periods),()=>refresh(true));
    if(row.effectiveFrom)view.field(grid,'Obowiązuje od miesiąca',row,'effectiveFrom',{type:'month',change:refresh});
    if(row.billingPeriod==='once')view.field(grid,'Miesiąc ujęcia wydatku',row,'month',{type:'month',change:refresh});
    row.costType ??= 'fixed'; row.allocation ??= 'firm';
    view.choices(grid,'Charakter kosztu',row,'costType',[['fixed','Stały'],['variable','Zmienny']],refresh);
    if(row.allocation==='job')grid.appendChild(h('p',{class:'muted',text:'Dawny koszt przy zleceniu. Można go pobrać w WYCENIE w oknie Koszty dodatkowe. Pozostaje poza kosztami wspólnymi.'}));
    else view.choices(grid,'Rozliczenie',row,'allocation',[['firm','Koszt wspólny'],['payroll','Uwzględniony w koszcie pracownika'],['vehicle','Uwzględniony w koszcie kilometra']],refresh);
    const deduction=view.field(grid,'Odliczenie VAT (%) · puste dziedziczy ustawienie firmy',row,'deductible',{max:100,change:refresh});
    const summary=h('p',{class:'finance-cost-totals'});
    function update(){
      const current=amounts();
      deduction.placeholder=String(draft.finance.deduction??'');
      summary.textContent=current?'Brutto '+view.money(current.gross)+' · netto '+view.money(current.net)+
        ' · VAT do odliczenia '+view.money(current.deductible)+' · koszt '+view.money(current.expense)+
        (current.unconfigured?' · odliczenie do ustawienia':''):'Wpisz kwotę dokumentu.';
    }
    update();refreshers.push(update);
    card.appendChild(summary);
    card.appendChild(grid);
    if(row.billingPeriod!=='once')view.button(card,'Zaplanuj zmianę od miesiąca',()=>{
      const seriesId=row.seriesId||row.id, seed=FC.businessCosts.createBlankRow(), effectiveFrom=FC.businessCosts.currentMonth();
      if(draft.rows.some(item=>item.seriesId===seriesId&&item.effectiveFrom===effectiveFrom)){
        dom.info?.('Zmiana już istnieje','Zmień miesiąc na obecnym wpisie albo edytuj istniejącą zmianę.');
        return;
      }
      draft.rows.push({...row,id:seed.id,seriesId,effectiveFrom});refresh(true);
    });
    return card;
  }

  function groupRows(rows){
    const map = new Map();
    (rows || []).forEach((row)=>{
      const key = text(row.category) || 'Inne';
      if(!map.has(key)) map.set(key, []);
      map.get(key).push(row);
    });
    return Array.from(map.entries());
  }

  function render(scroll,openRates,entry){
    if(!(scroll && h && FC.businessCosts)) return;
    let draft = FC.businessCosts.normalizeCosts(FC.businessCosts.read());
    const source=JSON.stringify(draft);
    draft=FC.businessCosts.withOwnerBudget(draft);
    draft.finance ??= FC.companyFinance.options();
    draft.finance.workers=FC.companyFinance.workersWithIds(draft.finance.workers);
    draft.finance.ownerBudgetReviewed=true;
    draft.jobs ??= [];
    draft.jobs=draft.jobs.map(job=>{
      const offer=FC.quoteSnapshotStore?.getById(job.id);
      return offer?.investor?.id===job.investorId?FC.companyFinance.prepareJob(offer,draft,job):job;
    });
    let pristine, drawn=false;
    const openPaths=new WeakMap();
    function draw(){
      const open=new Set(Array.from(scroll.querySelectorAll('details[open]'),el=>openPaths.get(el)));
      const top=scroll.scrollTop;
      scroll.innerHTML = '';

      const card = h('section', { class:'data-settings-card data-settings-costs-card data-settings-defaults-card', 'data-finance-accordions':'', 'data-accordion-group':'' });
      const titleRow = h('div', { class:'data-settings-card-title-row' }, [h('h3', { text:'Koszty firmy' })]);
      const msg = 'Koszty wspólne, zatrudnienie i realizacje stolarni. Sugerowane stawki są kwotami brutto.';
      if(FC.helpRegistry && typeof FC.helpRegistry.createTrigger === 'function') titleRow.appendChild(FC.helpRegistry.createTrigger({ key:'dataSettings.businessCosts.card', title:'Koszty firmy', message:msg, scope:'dataSettings', className:'info-trigger data-settings-card-info', stop:false }));
      card.appendChild(titleRow);

      const summary = h('div', { class:'data-settings-defaults-summary muted', text:FC.businessCosts.buildSummary(draft) });
      card.appendChild(summary);
      const refreshers=[];


      function refresh(full){
        summary.textContent = FC.businessCosts.buildSummary(draft);
        for(const update of refreshers)update();
        if(full) draw();
      }
      card.addEventListener('input',()=>refresh());

      const addRow = h('button', { type:'button', class:'btn btn-primary', text:'Dodaj koszt' });
      addRow.addEventListener('click', ()=>{ draft.rows.push(FC.businessCosts.createBlankRow()); draw(); });
      card.appendChild(addRow);
      if(!FC.businessCosts.hasOwnerCost(draft.rows))FC.financeView.button(card,'Dodaj składki właściciela',()=>{
        draft.rows.push({...FC.businessCosts.createBlankRow(),category:'Właściciel',name:'Składki właściciela (budżet)',amountNet:'500',vatRate:0});
        draw();
      });

      groupRows(draft.rows).forEach(([category, rows])=>{
        const body = h('div', { class:'data-settings-cost-group' });
        rows.forEach((row)=> body.appendChild(renderRow(row, draft, refresh, refreshers)));
        card.appendChild(dom.makeAccordion ? dom.makeAccordion(category, [body], { open:false, sub:String(rows.length) }) : body);
      });

      FC.financeView.renderModel(card,draft,draw,openRates && (async()=>{
        if(JSON.stringify(draft)!==pristine && !await dom.ask({title:'Otworzyć cennik?',message:'Niezapisana symulacja zostanie zamknięta. Stawki odczytają ostatnie zapisane koszty.'}))return;
        openRates();
      }));
      FC.financeJobsView.render(card,draft,draw);
      const actions = h('div', { class:'data-settings-actions data-settings-defaults-actions' });
      const resetBtn = h('button', { type:'button', class:'btn btn-danger', text:'Przywróć listę' });
      const cancelBtn = h('button', { type:'button', class:'btn btn-primary', text:'Anuluj zmiany' });
      const saveBtn = h('button', { type:'button', class:'btn btn-success', text:'Zapisz' });
      resetBtn.addEventListener('click', ()=>{ draft.rows = FC.businessCosts.normalizeCosts(FC.businessCosts.DEFAULT_BUSINESS_COSTS).rows; draw(); });
      cancelBtn.addEventListener('click', ()=> render(scroll,openRates,entry));
      saveBtn.addEventListener('click',async()=>{
        if(![...card.querySelectorAll('input')].every(input=>input.reportValidity?.()!==false)) return;
        saveBtn.disabled=true;
        try{
          const error=FC.financeJobsView.validate(draft);
          if(error) throw Error(error);
          const save=()=>{
            if(JSON.stringify(FC.businessCosts.read())!==source) throw Error('Koszty zmieniły się podczas edycji. Otwórz ponownie aktualne dane.');
            FC.financeJobsView.checkNew(draft,JSON.parse(source));
            if(draft.pendingStock?.length||draft.pendingReceipts?.length){
              if(!FC.applicationWrite||!FC.magazyn?.applyUsage)throw Error('Nie można potwierdzić wspólnego zapisu magazynu i rozliczenia.');
              FC.magazyn.applyUsage(draft.pendingStock||[],draft.pendingReceipts||[]);
            }
            if(!FC.businessCosts.write(draft)) throw Error('Nie potwierdzono zapisu.');
            return true;
          };
          await (FC.applicationWrite ? FC.applicationWrite.globals(save) : save());
          render(scroll,openRates,entry);dom.info?.('Zapisano','Dane finansowe zostały zapisane.');
        }catch(error){dom.info?.('Nie zapisano',String(error.message||error));}
        finally{saveBtn.disabled=false;}
      });
      actions.appendChild(resetBtn);
      actions.appendChild(cancelBtn);
      actions.appendChild(saveBtn);
      card.appendChild(actions);
      scroll.appendChild(card);
      const visited=new Map();
      for(const el of card.querySelectorAll('details')){
        const summary=el.querySelector(':scope > summary');
        const label=summary?.querySelector('.data-settings-accordion__title')?.textContent||'';
        let ancestor=el.parentNode;
        while(ancestor&&ancestor.tagName!=='DETAILS')ancestor=ancestor.parentNode;
        const parent=openPaths.get(ancestor)||'';
        const group=parent+'/'+label, occurrence=(visited.get(group)||0)+1;
        visited.set(group,occurrence);const key=group+'#'+occurrence;openPaths.set(el,key);
        if(drawn)el.open=open.has(key);
        el.classList.toggle('is-open',el.open);
        summary?.setAttribute('aria-expanded',String(Boolean(el.open)));
      }
      const target=!drawn&&entry&&card.querySelector?.('[data-finance-entry="'+entry+'"]');
      drawn=true;
      if(target){
        for(const detail of card.querySelectorAll('details[open]'))if(detail.parentNode===target.parentNode)detail.open=false;
        target.open=true;
        target.querySelector?.('summary')?.setAttribute('aria-expanded','true');
        scroll.scrollTop=top+target.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      }else scroll.scrollTop=top;
      pristine??=JSON.stringify(draft);
    }
    draw();
  }

  function renderEquipment(scroll){
    const store=FC.businessCosts,view=FC.financeView;
    const read=store.read(),baseline=JSON.stringify(read),rows=store.equipmentItems(read),ownedOnly={show:false};
    const rateChoices=[['','Koszt wspólny'],...(FC.hourlyRatesSettings?.read()||[]).filter(row=>row.active!==false)
      .map(row=>[row.rateKey||row.rateCode||row.rateType,row.name])];
    function draw(){
      const top=scroll.scrollTop,open=new Set([...scroll.querySelectorAll('details[open][data-equipment]')].map(el=>el.dataset.equipment));
      scroll.innerHTML='';
      const card=h('section',{class:'data-settings-card data-settings-costs-card','data-finance-accordions':'','data-accordion-group':''});
      card.appendChild(h('h3',{text:'Maszyny i narzędzia'}));
      card.appendChild(h('p',{class:'muted',text:'Rezerwa obejmuje przyszłą wymianę wyposażenia. Przenieś tutaj jego koszty serwisu z Kosztów firmy, aby były uwzględnione raz.'}));
      const filter=view.check(card,'Pokaż tylko posiadane',ownedOnly,'show');filter?.addEventListener('change',draw);
      const summary=h('p',{class:'finance-cost-totals'});card.appendChild(summary);
      const outputs=[];
      function refresh(){
        const valid=rows.filter(row=>row.owned).map(row=>store.equipmentAmounts(row,read.finance));
        const reserve=valid.reduce((sum,row)=>sum+(row?.reserve||0),0),service=valid.reduce((sum,row)=>sum+(row?.service||0),0);
        summary.textContent='Miesięcznie · rezerwa '+view.money(reserve)+' · serwis '+view.money(service)+
          ' · razem '+view.money(reserve+service)+(valid.includes(null)?' · uzupełnij dane posiadanego sprzętu':'');
        for(const update of outputs)update();
      }
      for(const [group,title] of [['stationary','Sprzęt warsztatowy stacjonarny'],['portable','Elektronarzędzia i sprzęt ręczny']]){
        const block=view.section(card,title,true);
        for(const row of rows.filter(row=>row.group===group&&(!ownedOnly.show||row.owned))){
          const item=view.section(block,row.name,open.has(row.id));
          item.closest('details').dataset.equipment=row.id;
          view.check(item,'Posiadam',row,'owned')?.addEventListener('change',draw);
          if(!row.owned)continue;
          view.field(item,'Nazwa',row,'name',{type:'text'});view.field(item,'Liczba sztuk',row,'count',{min:1,integer:true});
          view.field(item,'Okres eksploatacji (lata)',row,'years',{min:0.01});
          view.field(item,'Wymiana brutto za sztukę (zł)',row,'renewGross');
          view.field(item,'Odsprzedaż brutto za sztukę (zł)',row,'resaleGross');
          view.field(item,'VAT sprzętu (%)',row,'vat',{max:100});
          view.field(item,'Odliczenie VAT (%) · puste dziedziczy firmę',row,'deduction',{max:100});
          view.field(item,'Budżet roczny brutto na serwis całej pozycji (zł)',row,'serviceGross');
          view.field(item,'VAT serwisu (%)',row,'serviceVat',{max:100});
          view.choices(item,'Przypisz do stawki',row,'rateId',rateChoices,draw);
          if(row.rateId)view.field(item,'Planowane rozliczane godziny tej stawki w miesiącu',row,'rateHours',{min:0.01});
          const totals=h('p',{class:'finance-cost-totals'});item.appendChild(totals);
          outputs.push(()=>{
            const amounts=store.equipmentAmounts(row,read.finance);
            totals.textContent=amounts?'Wymiana netto '+view.money(amounts.purchaseNet)+' · odsprzedaż netto '+view.money(amounts.resaleNet)+
              ' · rezerwa '+view.money(amounts.reserve)+'/mies. · serwis '+view.money(amounts.service)+'/mies.':
              'Uzupełnij cenę, liczbę sztuk, okres używania i poprawne dane VAT.';
          });
          const service=view.section(item,'Rzeczywisty serwis według miesięcy');
          for(const month of row.months){
            const form=h('div',{class:'data-settings-form-grid'});service.appendChild(form);
            view.field(form,'Miesiąc',month,'period',{type:'month'});view.field(form,'Łączny koszt brutto (zł)',month,'gross');
            view.field(form,'VAT (%)',month,'vat',{max:100});
            view.button(form,'Usuń wiersz',()=>{row.months=row.months.filter(entry=>entry!==month);draw();});
          }
          view.button(service,'Dodaj miesiąc serwisu',()=>{row.months.push({period:'',gross:'',vat:row.serviceVat});draw();});
        }
        view.button(block,'Dodaj sprzęt',()=>{const row=store.newEquipment({group});row.owned=true;rows.push(row);draw();});
      }
      const actions=h('div',{class:'data-settings-actions'});card.appendChild(actions);
      view.button(actions,'Anuluj zmiany',()=>renderEquipment(scroll));
      const save=view.button(actions,'Zapisz',async()=>{
        if(![...card.querySelectorAll('input')].every(input=>input.reportValidity?.()!==false))return;
        if(rows.some(row=>row.owned&&(!row.name.trim()||new Set(row.months.map(entry=>entry.period)).size!==row.months.length||
          row.months.some(entry=>!FC.companyFinance.isMonth(entry.period)||FC.companyFinance.value(entry.gross)===null)))){
          dom.info?.('Sprawdź wyposażenie','Każdy wpis serwisu wymaga innego miesiąca i kwoty.');return;
        }
        save.disabled=true;
        try{
          const commit=()=>{
            if(JSON.stringify(store.read())!==baseline)throw Error('Koszty zmieniły się podczas edycji. Otwórz ponownie aktualne dane.');
            if(!store.write({...read,equipment:rows}))throw Error('Nie potwierdzono zapisu.');
            return true;
          };
          if(!await (FC.applicationWrite?.globals?FC.applicationWrite.globals(commit):commit()))throw Error('Nie potwierdzono zapisu.');
          renderEquipment(scroll);
        }catch(error){dom.info?.('Nie zapisano wyposażenia',error.message);}
        finally{save.disabled=false;}
      });
      card.addEventListener('input',refresh);refresh();scroll.appendChild(card);scroll.scrollTop=top;
    }
    draw();
  }

  function renderConsumables(scroll){
    const store=FC.businessCosts,view=FC.financeView,read=store.read(),baseline=JSON.stringify(read);
    const all=read.rows,category='Materiały eksploatacyjne',entry={name:'Taśmy i drobnica (zakup zbiorczy)'};
    const names=[entry.name,'Taśma żółta','Taśma Washi Delicate','Taśma niebieska','Markery, ołówki i długopisy',
      'Ściereczki, ręczniki i czyściwa','Rękawice i worki na odpady','Materiały ścierne i ostrza','Sprzątanie warsztatu',
      'Konfirmaty, kołki i zwykłe wkręty','Zaślepki, podpórki i odbojniki','Klipsy cokołu','Własna pozycja'];
    function draw(){
      const top=scroll.scrollTop;scroll.innerHTML='';
      const card=h('section',{class:'data-settings-card data-settings-costs-card','data-finance-accordions':'','data-accordion-group':''});
      card.appendChild(h('h3',{text:category}));
      card.appendChild(h('p',{class:'muted',text:'Taśmy i drobnica obciążają koszty wspólne. Jeśli wpisujesz zbiorczy dokument, uwzględnij zawarte w nim zakupy tylko w tym dokumencie. Folia i czyścik są w cenniku akcesoriów i trafiają bezpośrednio do wyceny.'}));
      const total=h('p',{class:'finance-cost-totals'});card.appendChild(total);
      const rows=all.filter(row=>row.rollup==='consumables');
      const periods=store.consumableMonths();
      function refresh(){
        const amounts=rows.filter(row=>row.active&&periods.includes(row.month)).map(row=>store.costAmounts(row,read.finance));
        const sum=amounts.reduce((value,item)=>value+(item?.expense||0),0);
        total.textContent='Na podstawie zapisanych wydatków z 12 miesięcy · '+view.money(sum/12)+' na miesiąc.';
      }
      const add=h('div',{class:'data-settings-form-grid'});card.appendChild(add);
      view.choices(add,'Rodzaj wydatku',entry,'name',names.map(name=>[name,name]));
      view.button(add,'Dodaj zakup',()=>{
        all.push({...store.createBlankRow(),category,name:entry.name==='Własna pozycja'?'Nowy materiał':entry.name,
          month:periods[0],rollup:'consumables',billingPeriod:'once',costType:'variable'});draw();
      });
      for(const row of rows){
        const panel=view.section(card,(row.month||'Miesiąc do uzupełnienia')+' · '+row.name);
        view.field(panel,'Nazwa wydatku',row,'name',{type:'text'});
        view.field(panel,'Miesiąc zakupu',row,'month',{type:'month'});
        view.field(panel,'Kwota dokumentu brutto (zł)',row,'amountGrossBudget');
        view.field(panel,'VAT zakupu (%)',row,'vatRate',{max:100});
        view.field(panel,'Odliczenie VAT (%) · puste dziedziczy firmę',row,'deductible',{max:100});
        view.check(panel,'Uwzględnij zakup',row,'active',refresh);
      }
      const actions=h('div',{class:'data-settings-actions'});card.appendChild(actions);
      view.button(actions,'Anuluj zmiany',()=>renderConsumables(scroll));
      const save=view.button(actions,'Zapisz',async()=>{
        if(rows.some(row=>row.active&&(!row.name.trim()||!FC.companyFinance.isMonth(row.month)||!store.costAmounts(row,read.finance)))){
          dom.info?.('Sprawdź zakupy','Uzupełnij nazwę, miesiąc, kwotę i poprawne dane VAT.');return;
        }
        save.disabled=true;
        try{
          const commit=()=>{
            if(JSON.stringify(store.read())!==baseline)throw Error('Koszty zmieniły się podczas edycji. Otwórz ponownie aktualne dane.');
            return Boolean(store.write(read));
          };
          if(!await (FC.applicationWrite?.globals?FC.applicationWrite.globals(commit):commit()))throw Error('Nie potwierdzono zapisu.');
          renderConsumables(scroll);
        }catch(error){dom.info?.('Nie zapisano zakupów',error.message);}
        finally{save.disabled=false;}
      });
      card.addEventListener('input',refresh);refresh();scroll.appendChild(card);scroll.scrollTop=top;
    }
    draw();
  }

  FC.dataSettingsBusinessCostsView = { render,renderEquipment,renderConsumables };
})();
