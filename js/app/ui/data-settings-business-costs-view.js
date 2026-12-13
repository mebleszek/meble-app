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
    head.appendChild(h('strong', { text:rowTitle(row) }));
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
    view.choices(grid,'Okres',row,'billingPeriod',Object.entries({monthly:'Miesiąc',quarterly:'Kwartał',halfYear:'Półrocze',yearly:'Rok',once:'Jednorazowo'}),()=>refresh(true));
    if(row.billingPeriod==='once')view.field(grid,'Miesiąc ujęcia wydatku',row,'month',{type:'month',change:refresh});
    row.costType ??= 'fixed'; row.allocation ??= 'firm';
    view.choices(grid,'Charakter kosztu',row,'costType',[['fixed','Stały'],['variable','Zmienny']],refresh);
    if(row.allocation==='job')grid.appendChild(h('p',{class:'muted',text:'Dawny koszt przy zleceniu. Można go pobrać w WYCENIE w oknie Koszty dodatkowe. Pozostaje poza kosztami wspólnymi.'}));
    else view.choices(grid,'Rozliczenie',row,'allocation',[['firm','Koszt wspólny'],['payroll','Uwzględniony w koszcie pracownika']],refresh);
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

  function render(scroll,openRates){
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
      cancelBtn.addEventListener('click', ()=> render(scroll,openRates));
      saveBtn.addEventListener('click',async()=>{
        if(![...card.querySelectorAll('input')].every(input=>input.reportValidity?.()!==false)) return;
        saveBtn.disabled=true;
        try{
          const error=FC.financeJobsView.validate(draft);
          if(error) throw Error(error);
          const save=()=>{
            if(JSON.stringify(FC.businessCosts.read())!==source) throw Error('Koszty zmieniły się podczas edycji. Otwórz ponownie aktualne dane.');
            FC.financeJobsView.checkNew(draft,JSON.parse(source));
            if(!FC.businessCosts.write(draft)) throw Error('Nie potwierdzono zapisu.');
            return true;
          };
          await (FC.applicationWrite ? FC.applicationWrite.globals(save) : save());
          render(scroll,openRates);dom.info?.('Zapisano','Dane finansowe zostały zapisane.');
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
      drawn=true;
      scroll.scrollTop=top;
      pristine??=JSON.stringify(draft);
    }
    draw();
  }

  FC.dataSettingsBusinessCostsView = { render };
})();
