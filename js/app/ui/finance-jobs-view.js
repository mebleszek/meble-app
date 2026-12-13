(function(){
  'use strict';
  const FC=window.FC, f=FC.companyFinance;
  const {h}=FC.dataSettingsDom;
  const {field,check,choices,line,button,section,money}=FC.financeView;
  function quoteName(q){return q.commercial?.versionName||q.name||q.id;}
  function planFields(parent,j,draw){
    line(parent,'Cena oferty brutto',money(j.gross));
    if(j.frozen||j.basisVersion&&f.result(j).profit!==null){
      const plan=f.result(j);
      line(parent,'Planowany wynik przed podatkiem',money(plan.profit));return;
    }
    field(parent,'VAT sprzedaży (%)',j,'vat',{max:100});
    field(parent,'Plan warsztatu (osobogodziny)',j,'workshop');
    field(parent,'Plan montażu (godziny ekipy)',j,'assembly');
    field(parent,'Planowana liczebność ekipy',j,'crew',{integer:true});
    field(parent,'Dodatkowe osobogodziny pomocnika',j,'helper');
    field(parent,'Koszt zatrudnienia na osobogodzinę (zł)',j,'labor');
    field(parent,'Koszty wspólne na osobogodzinę (zł)',j,'shared');
    for(const row of j.sales){
      field(parent,'Część ceny po rabacie (brutto)',row,'gross');field(parent,'VAT tej części (%)',row,'vat',{max:100});
      button(parent,'Usuń część sprzedaży',()=>{j.sales=j.sales.filter(x=>x!==row);draw();});
    }
    button(parent,'Podziel sprzedaż według VAT',()=>{j.sales.push({gross:'',vat:''});draw();});
    check(parent,'Plan obejmuje wszystkie zakupy i usługi bezpośrednie',j,'planConfirmed');
  }
  function purchaseRows(parent,j,draw,settings){
    const coverage=f.invoiceCoverage(j);
    for(const row of j.purchases){
      const p=section(parent,row.name||'Zakup');
      const prepared=j.frozen||j.basisVersion&&f.value(row.plan)!==null;
      if(!prepared || row.extra){
        field(p,'Nazwa zakupu',row,'name',{type:'text'});
        choices(p,'Rodzaj',row,'kind',[['material','Materiały i okucia'],['other','Usługa lub inny wydatek']]);
        if(!row.extra)field(p,'Planowana cena zakupu brutto (zł)',row,'plan');
        field(p,'VAT zakupu (%)',row,'vat',{max:100}).placeholder='23';
        field(p,'Odliczana część VAT (%)',row,'deduction',{max:100});
        if(!coverage.covered.has(row.id))button(p,'Usuń zakup',()=>{j.purchases=j.purchases.filter(x=>x!==row);draw();});
      }else line(p,row.source==='reserve'?'Rezerwa brutto':row.estimated?'Szacowany zakup brutto':row.source==='manual'?'Plan wpisany ręcznie':'Plan brutto z wyceny',money(f.value(row.plan)));
      if(f.value(row.planEconomic)!==null)line(p,'Planowany koszt po VAT',money(f.value(row.planEconomic)));
      const covered=coverage.covered.has(row.id);
      if(covered)line(p,'Źródło kosztu','Faktura zbiorcza');
      const source=h('p',{class:'finance-result-sources'});
      const describe=()=>{source.textContent=covered?'':f.value(row.actual)!==null?'Z faktury':
        row.source==='reserve'?'Rezerwa z wyceny':row.extra?'Brak wydatku':'Z planu';};
      const actual=field(p,'Rzeczywista kwota brutto (zł) · puste zostawia plan',row,'actual',{change:()=>{
        if(f.value(row.actual)!==null&&f.percent(row.actualDeduction)===null&&f.percent(row.deduction)===null){
          const deduction=f.percent(settings.deduction);
          if(deduction!==null){row.actualDeduction=deduction;actualDeduction.value=deduction;}
        }
        describe();
      }});
      const actualVat=field(p,'Rzeczywisty VAT (%)',row,'actualVat',{max:100});
      actualVat.placeholder=String(f.percent(row.vat)??23);
      const actualDeduction=field(p,'Wyjątek odliczenia VAT (%)',row,'actualDeduction',{max:100});
      actualDeduction.placeholder=String(f.percent(row.deduction)??f.percent(settings.deduction)??'');
      actual.disabled=actualVat.disabled=actualDeduction.disabled=covered;
      describe();p.appendChild(source);
    }
    button(parent,'Dodaj wydatek poza planem',()=>{
      j.purchases.push({id:crypto.randomUUID(),name:'Dodatkowy wydatek',kind:'other',source:'manual',extra:true,plan:'0',actual:'',
        vat:f.percent(settings.buyVat)??23,deduction:f.percent(settings.deduction)??''});draw();
    });
    for(const invoice of j.invoices||[]){
      const detail=section(parent,invoice.name||'Faktura zbiorcza');
      field(detail,'Nazwa lub numer faktury',invoice,'name',{type:'text'});
      field(detail,'Kwota brutto zastępująca wybrane pozycje',invoice,'gross');
      field(detail,'VAT tej części faktury (%)',invoice,'vat',{max:100}).placeholder='23';
      field(detail,'Odliczenie VAT (%)',invoice,'deduction',{max:100}).placeholder=String(j.purchaseDeduction??'');
      detail.appendChild(h('p',{class:'muted',text:'Zaznacz pozycje o tym samym rodzaju kosztu i stawce VAT. Dokument z różnymi stawkami można wpisać w częściach.'}));
      for(const row of j.purchases.filter(row=>row.id&&!row.extra)){
        const selected={checked:invoice.rows.includes(row.id)};
        check(detail,row.name,selected,'checked',()=>{
          invoice.rows=selected.checked?[...invoice.rows,row.id]:invoice.rows.filter(id=>id!==row.id);
        });
        const input=detail.lastElementChild.querySelector('input');
        input.disabled=!selected.checked&&(f.value(row.actual)!==null||(j.invoices||[]).some(other=>other!==invoice&&other.rows.includes(row.id)));
      }
      button(detail,'Usuń fakturę zbiorczą',()=>{j.invoices=j.invoices.filter(x=>x!==invoice);draw();});
    }
    if(j.purchases.some(row=>!row.extra))button(parent,'Dodaj fakturę za kilka pozycji',()=>{
      for(const row of j.purchases)if(!row.id)row.id=crypto.randomUUID();
      (j.invoices??=[]).push({id:crypto.randomUUID(),name:'Faktura zbiorcza',rows:[],gross:'',
        vat:f.percent(settings.buyVat)??23,deduction:f.percent(settings.deduction)??''});
      draw();
    });
  }
  function report(parent,j){
    const planned=f.result(j),r=f.result(j,true);
    parent.textContent='';
    const hasActual=r.actualPurchases>0||r.actualWorkshop||r.actualAssembly||r.actualRevenue;
    const label=resultLabel(r);
    if(planned.profit!==null)FC.financeView.renderStatement(parent,planned,{assumptions:j.assumptions||[],estimated:!j.frozen||planned.reservePurchases>0||planned.estimatedTax});
    if(hasActual&&r.profit!==null)FC.financeView.renderStatement(parent,r,{actual:true,estimated:!r.confirmed});
    const purchases=r.actualPurchases?(r.plannedPurchases?'Zakupy częściowo z faktur':'Zakupy z faktur'):'Zakupy z wyceny';
    const assemblyStatus=r.skippedAssembly?'pominięty':r.actualAssembly?'rzeczywisty':'z wyceny';
    line(parent,label,purchases+' · montaż '+assemblyStatus+' · warsztat '+(r.actualWorkshop?'rzeczywisty':'z wyceny'));
    if(!r.actualAssembly&&j.days.length){
      const done=j.days.reduce((total,d)=>total+(f.value(d.hours)??0)*(f.value(d.people)??0),0);
      line(parent,'Montaż w toku',done.toFixed(1)+' osobogodz. wpisanych · do planu '+Math.max(0,planned.assembly-done).toFixed(1)+' osobogodz.');
    }
    if(r.profit!==null && f.value(j.incomeTax)!==null)line(parent,'Po przypisanym podatku dochodowym',money(r.profit-f.value(j.incomeTax))+(r.confirmed?'':' • szacunek'));
    if(r.gaps.length)line(parent,'Brak danych',Array.from(new Set(r.gaps)).join(', '));
    if(planned.profit!==null && r.profit!==null && hasActual){
      line(parent,'Odchylenie wyniku od planu',money(r.profit-planned.profit));
      line(parent,'Różnica kosztu zakupów i usług',money(r.materials+r.other-planned.materials-planned.other));
      line(parent,'Warsztat • plan / wykonanie',planned.workshop+' / '+r.workshop+' osoboh');
      line(parent,'Montaż • plan / wykonanie',planned.assembly+' / '+r.assembly+' osoboh');
    }
  }
  function resultLabel(r){
    if(r.confirmed)return 'W pełni rozliczone';
    return r.actualPurchases||r.actualWorkshop||r.actualAssembly||r.actualRevenue?'Częściowo według wykonania':'Szacunek';
  }
  function jobForm(card,j,draw,settings){
    const body=section(card,j.name||'Realizacja');
    const summary=h('div',{class:'finance-job-result'});body.appendChild(summary);
    field(body,'Rodzaj pracy',j,'type',{type:'text'});
    planFields(section(body,'Podstawa planu'),j,draw);
    purchaseRows(section(body,'Zakupy i koszty bezpośrednie'),j,draw,settings);
    const actual=section(body,'Wykonanie');
    field(actual,'Przychód końcowy brutto (puste = z oferty)',j,'actualGross');
    for(const row of j.actualSales||[]){
      field(actual,'Końcowa część ceny brutto',row,'gross');field(actual,'Końcowy VAT (%)',row,'vat',{max:100});
      button(actual,'Usuń końcową część sprzedaży',()=>{j.actualSales=j.actualSales.filter(x=>x!==row);draw();});
    }
    button(actual,'Rozbij końcową cenę według VAT',()=>{(j.actualSales??=[]).push({gross:'',vat:''});draw();});
    check(actual,'Potwierdzam końcowy przychód po korektach',j,'revenueConfirmed');
    field(actual,'Warsztat • suma osobogodzin',j,'actualWorkshop');
    if(j.workBasis?.assemblyTeam?.length)line(actual,'Ekipa z wyceny',j.workBasis.assemblyTeam.map(w=>w.name).join(', '));
    for(const d of j.days){
      const block=h('div',{class:'data-settings-cost-grid'});
      field(block,'Dzień montażu',d,'date',{type:'date'});
      const people=field(block,'Osoby na montażu',d,'people',{integer:true});
      if(d.team?.length){
        people.readOnly=true;
        line(block,'Wybrana ekipa',d.team.map(w=>w.name).join(', '));
        button(block,'Zmień skład',()=>{delete d.team;draw();});
      }else if(settings.workers.length){
        const roster=section(block,'Wybierz osoby na ten dzień');
        const selected=settings.workers.map(w=>f.personRate(w,settings.year)).filter(Boolean).map(w=>({...w,checked:false}));
        for(const item of selected)check(roster,item.name+(item.external?' · dorywczo':''),item,'checked');
        button(roster,'Zastosuj skład',()=>{
          const team=selected.filter(w=>w.checked).map(({checked,...member})=>member);
          if(team.length){d.team=team;d.people=team.length;draw();}
        });
      }
      field(block,'Godziny na osobę',d,'hours',{max:24});
      button(block,'Usuń dzień',()=>{j.days=j.days.filter(x=>x!==d);draw();});actual.appendChild(block);
    }
    button(actual,'Dodaj dzień montażu',()=>{
      const last=j.days.at(-1), team=last?.team??j.workBasis?.assemblyTeam;
      j.assemblyNotPerformed=false;
      j.days.push({date:'',people:team?.length??last?.people??j.workBasis?.assemblySize??j.crew,hours:last?.hours??'',
        ...(team?.length?{team:team.map(w=>({...w}))}:{})});
      draw();
    });
    if(j.days.length)check(actual,'Montaż zakończony · użyj wpisanych dni zamiast planu',j,'datesConfirmed');
    else check(actual,'Montażu nie wykonano · rozlicz 0 godzin',j,'assemblyNotPerformed');
    field(actual,'Podatek dochodowy przypisany do zlecenia po rozliczeniu (zł)',j,'incomeTax');
    field(actual,'Data zakończenia',j,'closed',{type:'date'});
    const update=()=>report(summary,j);body.addEventListener('input',update);body.addEventListener('change',update);update();
    if(!j.frozen)button(body,'Zatwierdź plan przyjętej oferty',()=>{
      const q=FC.quoteSnapshotStore.getById(j.id);
      if(!q?.meta?.selectedByClient || q.meta.preliminary){FC.dataSettingsDom.info('Plan niegotowy','Potrzebna jest zaakceptowana oferta.');return;}
      j.frozen=true;draw();
    });
  }
  function validate(draft){
    const s=draft.finance;
    if(!f.annualHours(s.year)||!Number.isInteger(s.crew)||s.crew<1)return 'Sprawdź rok i liczebność ekipy.';
    for(const row of draft.rows){
      const amount=row.amountGrossBudget??row.amountNet;
      if(amount!=='' && f.value(amount)===null)return 'Sprawdź kwotę kosztu: '+row.name;
      if(row.vatRate!==''&&f.percent(row.vatRate)===null)return 'Sprawdź VAT kosztu: '+row.name;
    }
    if(f.value(s.margin)>=100)return 'Marża musi być mniejsza niż 100%.';
    for(const row of draft.rows)if(row.active&&row.billingPeriod==='once'&&!f.isMonth(row.month))return 'Wybierz miesiąc wydatku: '+row.name;
    const periods=(s.months||[]).map(m=>m.period);
    if(periods.some(p=>!f.isMonth(p))||new Set(periods).size!==periods.length)return 'Wybierz osobny miesiąc dla każdego rozliczenia firmy.';
    const ids=new Set();
    for(const j of draft.jobs){
      if(ids.has(j.id))return 'Oferta ma już rozliczenie.';ids.add(j.id);
      const coverage=f.invoiceCoverage(j);
      if(coverage.gaps.length)return coverage.gaps[0];
      if(j.assemblyNotPerformed&&j.days.length)return 'Wybierz dni montażu albo oznacz brak montażu.';
      if(j.days.some(d=>d.team?.length && d.team.length!==Number(d.people)))return 'Skład ekipy i liczba osób różnią się.';
      if(j.days.some(d=>!d.date||!(f.value(d.hours)>0)||!(Number.isInteger(Number(d.people))&&Number(d.people)>0)))return 'Uzupełnij dzień, godziny i osoby na montażu.';
      if(new Set(j.days.map(d=>d.date)).size!==j.days.length)return 'Dzień montażu występuje dwa razy.';
    }
    return '';
  }
  function checkNew(draft,old){
    for(const job of draft.jobs){
      const before=old.jobs?.find(x=>x.id===job.id);
      if(before && (!job.frozen||before.frozen))continue;
      const q=FC.quoteSnapshotStore.getById(job.id);
      if(!q||q.investor?.id!==job.investorId || job.frozen&&(!q.meta?.selectedByClient||q.meta?.preliminary))throw Error('Zmieniła się oferta źródłowa. Sprawdź jej historię.');
      if(job.frozen&&draft.jobs.some(x=>x!==job&&x.frozen&&x.investorId===job.investorId&&x.rooms.some(id=>job.rooms.includes(id))))throw Error('Pomieszczenie ma już rozliczenie. Drugi wariant może być symulacją.');
    }
  }
  function statistics(parent,jobs,period,kind){
    parent.textContent='';
    const filtered=jobs.filter(j=>j.frozen&&j.closed&&(!period||j.closed?.startsWith(period))&&(!kind||j.type===kind));
    const completed=filtered.map(j=>({j,r:f.result(j,true)})).filter(x=>x.r.profit!==null);
    const sum=k=>completed.reduce((a,x)=>a+x.r[k],0),profit=sum('profit'),hours=sum('hours'),revenue=sum('revenue');
    const confirmed=completed.filter(x=>x.r.confirmed).length;
    line(parent,'Potwierdzone / szacunkowe / do uzupełnienia',confirmed+' / '+(completed.length-confirmed)+' / '+(filtered.length-completed.length));
    if(!completed.length)return;
    line(parent,'Zakres wyniku','Zakończone realizacje. Koszty wspólne przypisano według osobogodzin.');
    const scale=Math.max(revenue,revenue-profit,Math.abs(profit));
    FC.financeView.bar(parent,'Przychód bez VAT',revenue,scale);
    FC.financeView.bar(parent,'Koszty przypisane do realizacji',revenue-profit,scale);
    line(parent,'Wynik potwierdzonych realizacji',money(completed.filter(x=>x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    line(parent,'Wynik szacunkowy pozostałych realizacji',money(completed.filter(x=>!x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    for(const [key,title] of [['materials','Materiały i okucia'],['direct','Zatrudnienie'],['shared','Koszty wspólne'],['other','Inne koszty']])
      FC.financeView.bar(parent,title,sum(key),revenue-profit);
    const timeMax=Math.max(sum('workshop'),sum('assembly'),...['workshop','assembly'].map(k=>completed.reduce((total,x)=>total+f.result(x.j)[k],0)));
    for(const [key,title] of [['workshop','Warsztat'],['assembly','Montaż']]){
      const plan=completed.reduce((total,x)=>total+f.result(x.j)[key],0);
      for(const [label,hours] of [['plan',plan],['wykonanie',sum(key)]]){
        line(parent,title+' • '+label,hours.toFixed(1)+' osoboh');
        if(timeMax>0)parent.appendChild(h('meter',{min:0,max:timeMax,value:hours,'aria-label':title+' '+label}));
      }
    }
    line(parent,'Średni zysk na osobogodzinę',money(hours>0?profit/hours:null));
    line(parent,'Marża ważona przychodem',revenue?(100*profit/revenue).toFixed(1)+'%':'brak przychodu');
    const groups=new Map(),months=new Map();
    for(const {j,r} of completed){
      const add=(map,key)=>{const a=map.get(key)||{profit:0,hours:0,revenue:0,n:0};a.profit+=r.profit;a.hours+=r.hours;a.revenue+=r.revenue;a.n++;map.set(key,a);};
      add(groups,j.type||'Bez rodzaju');add(months,j.closed.slice(0,7));
    }
    for(const [name,x] of [...groups].sort((a,b)=>(b[1].profit/(b[1].hours||1))-(a[1].profit/(a[1].hours||1))))line(parent,name+' ('+x.n+')',money(x.hours?x.profit/x.hours:null)+'/osoboh');
    const margins=[...months.values()].filter(x=>x.revenue>0).map(x=>100*x.profit/x.revenue);
    for(const [month,x] of [...months].sort()){
      const margin=x.revenue>0?100*x.profit/x.revenue:null;
      line(parent,month,money(x.profit)+' • '+(margin!==null?margin.toFixed(1)+'%':'brak przychodu'));
      if(margin!==null)parent.appendChild(h('meter',{min:Math.min(0,...margins),max:Math.max(1,...margins),value:margin,'aria-label':'Marża '+month}));
    }
    const chartMax=Math.max(1,...completed.flatMap(({j,r})=>[Math.abs(r.profit),Math.abs(f.result(j).profit??0)]));
    for(const {j,r} of completed.sort((a,b)=>b.r.profit-a.r.profit)){
      const plan=f.result(j);
      line(parent,j.name,resultLabel(r));
      for(const [label,value] of [['Plan',plan.profit],['Wykonanie',r.profit]]){
        line(parent,label,money(value));
        if(value!==null)parent.appendChild(h('meter',{min:-chartMax,max:chartMax,value,'aria-label':j.name+' · '+label}));
      }
    }
  }
  function render(card,draft,draw){
    const jobs=section(card,'Realizacje i historia wyników');
    for(const j of draft.jobs)jobForm(jobs,j,draw,draft.finance);
    const offers=section(jobs,'Rozpocznij rozliczenie zapisanej oferty');
    for(const q of FC.quoteSnapshotStore?.readAll()||[]){
      if(!q.id||q.meta?.offlineUnconfirmed||q.meta?.unsavedDueToStorage||draft.jobs.some(j=>j.id===q.id))continue;
      button(offers,quoteName(q)+(q.meta?.selectedByClient?' • zaakceptowana':' • symulacja'),()=>{
        draft.jobs.push(f.prepareJob(q,draft));draw();
      });
    }
    const closing=section(card,'Wynik miesiąca zakończenia zleceń');
    for(const m of draft.finance.months||[]){
      const month=section(closing,m.period||'Nowy miesiąc');
      field(month,'Miesiąc',m,'period',{type:'month'});
      field(month,'Pełny koszt zatrudnienia w miesiącu (zł)',m,'payroll');
      field(month,'Pozostałe koszty wspólne po odliczeniu VAT (zł)',m,'overhead');
      check(month,'Uwzględniono wszystkie zakończone zlecenia i koszty tego miesiąca',m,'complete');
      const output=h('output');month.appendChild(output);
      const refresh=()=>{
        const result=f.monthSummary(draft.jobs,m);
        output.textContent=result===null?'Rozliczenie niepełne.':'Wynik przed podatkiem dochodowym: '+money(result.profit)+(result.confirmed?' · potwierdzony':' · szacunek');
      };
      card.addEventListener('input',refresh);card.addEventListener('change',refresh);refresh();
      button(month,'Wstaw bieżące założenia kosztów dla tego miesiąca',()=>{
        if(!f.isMonth(m.period)){FC.dataSettingsDom.info('Wybierz miesiąc','Ustaw miesiąc przed pobraniem kosztów.');return;}
        const budget=f.monthBudget(draft,m.period);
        m.payroll=budget.payroll;m.overhead=budget.overhead;m.complete=false;draw();
      });
      button(month,'Usuń rozliczenie miesiąca',()=>{draft.finance.months=draft.finance.months.filter(x=>x!==m);draw();});
    }
    closing.appendChild(h('p',{class:'muted',text:'Przychód i zakupy przypisujemy do miesiąca zakończenia. Odejmujemy koszty całego miesiąca, również w okresie przestoju. Zlecenie w toku trafi do wyniku po zakończeniu.'}));
    button(closing,'Dodaj rozliczenie miesiąca',()=>{(draft.finance.months??=[]).push({period:'',payroll:'',overhead:'',complete:false});draw();});
    const stats=section(card,'Statystyki zleceń'),out=h('div'),filter={period:'',kind:''};
    const update=()=>statistics(out,draft.jobs,filter.period,filter.kind);
    field(stats,'Miesiąc zakończenia',filter,'period',{type:'month',change:update});
    field(stats,'Rodzaj prac',filter,'kind',{type:'text',change:update});
    stats.appendChild(out);update();
    card.addEventListener('input',update);card.addEventListener('change',update);
  }
  FC.financeJobsView={render,validate,checkNew};
})();
