(function(){
  'use strict';
  const FC=window.FC, f=FC.companyFinance;
  const {h}=FC.dataSettingsDom;
  const {field,check,choices,line,button,section,money}=FC.financeView;
  function quoteName(q){return q.commercial?.versionName||q.name||q.id;}
  function planFields(parent,j,draw){
    line(parent,'Cena oferty brutto',money(j.gross));
    if(j.frozen){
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
  function purchaseRows(parent,j,draw){
    for(const row of j.purchases){
      const p=section(parent,row.name||'Zakup');
      if(!j.frozen || row.extra){
        field(p,'Nazwa zakupu',row,'name',{type:'text'});
        choices(p,'Rodzaj',row,'kind',[['material','Materiały i okucia'],['other','Usługa lub inny wydatek']]);
        if(!row.extra)field(p,'Planowana cena zakupu brutto (zł)',row,'plan');
        field(p,'VAT zakupu (%)',row,'vat',{max:100});
        field(p,'Odliczana część VAT (%)',row,'deduction',{max:100});
        button(p,'Usuń zakup',()=>{j.purchases=j.purchases.filter(x=>x!==row);draw();});
      }else line(p,'Plan brutto',money(row.plan));
      field(p,'Rzeczywista kwota zakupu brutto (zł)',row,'actual');
      field(p,'Rzeczywisty VAT (%) • puste dziedziczy plan',row,'actualVat',{max:100});
      field(p,'Rzeczywiste odliczenie (%) • puste dziedziczy plan',row,'actualDeduction',{max:100});
    }
    button(parent,j.frozen?'Dodaj wydatek poza planem':'Dodaj zakup lub usługę',()=>{
      j.purchases.push({name:'Dodatkowy wydatek',kind:'other',extra:!!j.frozen,plan:j.frozen?'0':'',actual:'',vat:'',deduction:''});draw();
    });
  }
  function report(parent,j){
    const planned=f.result(j),r=f.result(j,true);
    parent.textContent='';
    line(parent,'Pozostaje właścicielowi przed podatkiem dochodowym',money(r.profit)+(r.confirmed?' • potwierdzone':' • szacunek'));
    if(r.profit!==null && f.value(j.incomeTax)!==null)line(parent,'Po przypisanym podatku dochodowym',money(r.profit-f.value(j.incomeTax))+(r.confirmed?'':' • szacunek'));
    if(r.gaps.length)line(parent,'Brak danych',Array.from(new Set(r.gaps)).join(', '));
    if(!r.confirmed)line(parent,'Do potwierdzenia',[!j.frozen&&'przyjęcie planu',!j.workshopConfirmed&&'warsztat',!j.datesConfirmed&&'montaż',!j.purchasesConfirmed&&'zakupy',!j.revenueConfirmed&&'przychód',!j.closed&&'zakończenie'].filter(Boolean).join(', '));
    line(parent,'Po materiałach i okuciach',money(r.profit===null?null:r.revenue-r.materials));
    line(parent,'Po zatrudnieniu i kosztach bezpośrednich',money(r.profit===null?null:r.revenue-r.materials-r.other-r.direct));
    if(planned.profit!==null && r.profit!==null){
      line(parent,'Odchylenie wyniku od planu',money(r.profit-planned.profit));
      line(parent,'Różnica kosztu zakupów i usług',money(r.materials+r.other-planned.materials-planned.other));
      line(parent,'Warsztat • plan / wykonanie',planned.workshop+' / '+r.workshop+' osoboh');
      line(parent,'Montaż • plan / wykonanie',planned.assembly+' / '+r.assembly+' osoboh');
    }
  }
  function jobForm(card,j,draw,settings){
    const body=section(card,j.name||'Realizacja');
    field(body,'Rodzaj pracy',j,'type',{type:'text'});
    planFields(section(body,'Podstawa planu'),j,draw);
    purchaseRows(section(body,'Zakupy i koszty bezpośrednie'),j,draw);
    const actual=section(body,'Wykonanie');
    field(actual,'Przychód końcowy brutto (puste = z oferty)',j,'actualGross');
    for(const row of j.actualSales||[]){
      field(actual,'Końcowa część ceny brutto',row,'gross');field(actual,'Końcowy VAT (%)',row,'vat',{max:100});
      button(actual,'Usuń końcową część sprzedaży',()=>{j.actualSales=j.actualSales.filter(x=>x!==row);draw();});
    }
    button(actual,'Rozbij końcową cenę według VAT',()=>{(j.actualSales??=[]).push({gross:'',vat:''});draw();});
    check(actual,'Potwierdzam końcowy przychód po korektach',j,'revenueConfirmed');
    field(actual,'Warsztat • suma osobogodzin',j,'actualWorkshop');
    check(actual,'Czas warsztatu potwierdzony',j,'workshopConfirmed');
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
        const selected=[];
        for(const w of settings.workers){
          const capacity=f.workerHours(w,f.annualHours(settings.year)),cost=f.workerCost(w,settings.year);
          if(!(capacity>0) || cost===null)continue;
          const item={name:w.name,hourly:cost/capacity,checked:false};
          selected.push(item);check(roster,w.name,item,'checked');
        }
        button(roster,'Zastosuj skład',()=>{
          const team=selected.filter(w=>w.checked).map(({name,hourly})=>({name,hourly}));
          if(team.length){d.team=team;d.people=team.length;draw();}
        });
      }
      field(block,'Godziny na osobę',d,'hours',{max:24});
      button(block,'Usuń dzień',()=>{j.days=j.days.filter(x=>x!==d);draw();});actual.appendChild(block);
    }
    button(actual,'Dodaj dzień montażu',()=>{const last=j.days.at(-1);j.days.push({date:'',people:last?.people??j.crew,hours:last?.hours??''});draw();});
    check(actual,'Wprowadzono wszystkie dni montażu',j,'datesConfirmed');
    check(actual,'Potwierdzono wszystkie koszty zakupów i usług',j,'purchasesConfirmed');
    field(actual,'Podatek dochodowy przypisany do zlecenia po rozliczeniu (zł)',j,'incomeTax');
    field(actual,'Data zakończenia',j,'closed',{type:'date'});
    const summary=h('div',{class:'finance-job-result'});body.appendChild(summary);
    const update=()=>report(summary,j);body.addEventListener('input',update);body.addEventListener('change',update);update();
    if(!j.frozen)button(body,'Zatwierdź plan przyjętej oferty',()=>{
      const q=FC.quoteSnapshotStore.getById(j.id);
      if(!q?.meta?.selectedByClient || q.meta.preliminary || f.result(j).profit===null){FC.dataSettingsDom.info('Plan niegotowy','Potrzebna jest zaakceptowana oferta i kompletny plan kosztów.');return;}
      j.frozen=true;draw();
    });
  }
  function validate(draft){
    const s=draft.finance;
    if(!f.annualHours(s.year)||!Number.isInteger(s.crew)||s.crew<1)return 'Sprawdź rok i liczebność ekipy.';
    for(const row of draft.rows){
      const amount=row.amountGrossBudget??row.amountNet;
      if(amount!=='' && f.value(amount)===null)return 'Sprawdź kwotę kosztu: '+row.name;
      if(row.amountGrossBudget==null && f.percent(row.vatRate)===null)return 'Sprawdź VAT kosztu: '+row.name;
    }
    if(f.value(s.margin)>=100)return 'Marża musi być mniejsza niż 100%.';
    const periods=(s.months||[]).map(m=>m.period);
    if(periods.some(p=>!/^\d{4}-\d{2}$/.test(p))||new Set(periods).size!==periods.length)return 'Wybierz osobny miesiąc dla każdego rozliczenia firmy.';
    const ids=new Set();
    for(const j of draft.jobs){
      if(ids.has(j.id))return 'Oferta ma już rozliczenie.';ids.add(j.id);
      if(j.workshopConfirmed&&f.value(j.actualWorkshop)===null)return 'Wpisz potwierdzony czas warsztatu.';
      if(j.purchasesConfirmed&&j.purchases.some(row=>f.value(row.actual)===null))return 'Potwierdzenie zakupów wymaga rzeczywistych kwot, również zera.';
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
    const filtered=jobs.filter(j=>j.frozen&&(!period||j.closed?.startsWith(period))&&(!kind||j.type===kind));
    const completed=filtered.map(j=>({j,r:f.result(j,true)})).filter(x=>x.r.confirmed);
    const sum=k=>completed.reduce((a,x)=>a+x.r[k],0),profit=sum('profit'),hours=sum('hours'),revenue=sum('revenue');
    line(parent,'Potwierdzone / wszystkie w wyborze',completed.length+' / '+filtered.length);
    if(!completed.length)return;
    line(parent,'Zakres wyniku','Ukończone zlecenia z potwierdzonymi danymi. Koszty wspólne przypisano według osobogodzin.');
    const scale=Math.max(revenue,revenue-profit,Math.abs(profit));
    FC.financeView.bar(parent,'Przychód bez VAT',revenue,scale);
    FC.financeView.bar(parent,'Koszty przypisane do realizacji',revenue-profit,scale);
    line(parent,'Wynik zleceń przed podatkiem',money(profit));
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
    for(const {j,r} of completed.sort((a,b)=>b.r.profit-a.r.profit))line(parent,j.name,money(r.profit));
  }
  function render(card,draft,draw){
    const jobs=section(card,'Realizacje i historia wyników');
    for(const j of draft.jobs)jobForm(jobs,j,draw,draft.finance);
    const offers=section(jobs,'Rozpocznij rozliczenie zapisanej oferty');
    for(const q of FC.quoteSnapshotStore?.readAll()||[]){
      if(!q.id||q.meta?.offlineUnconfirmed||q.meta?.unsavedDueToStorage||draft.jobs.some(j=>j.id===q.id))continue;
      button(offers,quoteName(q)+(q.meta?.selectedByClient?' • zaakceptowana':' • symulacja'),()=>{
        draft.jobs.push(f.fromQuote(q));draw();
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
        const amount=f.monthResult(draft.jobs,m);
        output.textContent=amount===null?'Rozliczenie niepełne.':'Wynik przed podatkiem dochodowym: '+money(amount);
      };
      card.addEventListener('input',refresh);card.addEventListener('change',refresh);refresh();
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
