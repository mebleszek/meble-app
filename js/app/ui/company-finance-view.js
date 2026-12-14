(function(){
  'use strict';
  const FC=window.FC, {h,makeAccordion}=FC.dataSettingsDom;
  const calc=FC.companyFinance, money=n=>n===null?'brak danych':FC.businessCosts.formatMoney(n);
  const staffSelection=new WeakMap();
  function field(parent,label,obj,key,settings={}){
    const input=h('input',{class:'data-settings-form-control',type:settings.type||'number'});
    if(input.type==='number'){input.min=String(settings.min??0);input.step=settings.integer?'1':'any';if(settings.max!=null)input.max=String(settings.max);}
    input.value=obj[key]??'';
    input.addEventListener('input',()=>{
      obj[key]=settings.numeric?input.valueAsNumber:input.value;
      settings.change?.();
    });
    parent.appendChild(h('label',{class:'data-settings-form-field'},[h('span',{text:label}),input]));
    return input;
  }
  function check(parent,label,obj,key,change){
    const input=h('input',{type:'checkbox'});input.checked=!!obj[key];
    input.addEventListener('change',()=>{obj[key]=input.checked;change?.();});
    parent.appendChild(h('label',{class:'data-settings-form-field'},[h('span',{text:label}),input]));
    return input;
  }
  function choices(parent,label,obj,key,items,change){
    const wrap=h('fieldset',{class:'data-settings-cost-row'},[h('legend',{text:label})]);
    const group='finance-'+crypto.randomUUID();
    for(const [code,title] of items){
      const input=h('input',{type:'radio',name:group});input.checked=obj[key]===code;
      input.addEventListener('change',()=>{if(input.checked){obj[key]=code;change?.();}});
      wrap.appendChild(h('label',{},[input,h('span',{text:title})]));
    }
    parent.appendChild(wrap);
  }
  function button(parent,title,fn){
    const b=h('button',{type:'button',class:'btn btn-primary',text:title});b.addEventListener('click',fn);parent.appendChild(b);return b;
  }
  function line(parent,label,v){parent.appendChild(h('p',{},[h('span',{text:label+'  '}),h('strong',{text:v})]));}
  function bar(parent,label,part,total){
    line(parent,label,money(part));
    if(total>0 && part>=0)parent.appendChild(h('meter',{min:0,max:total,value:part,'aria-label':label,style:'width:100%'}));
  }
  function section(parent,title,open=false){
    const body=h('div',{class:'data-settings-cost-group','data-accordion-group':''});
    parent.appendChild(makeAccordion(title,[body],{open}));return body;
  }
  function renderCrews(parent,settings){
    const body=section(parent,'Składy ekip według stawek');
    const rates=(FC.hourlyRatesSettings?.read()||[]).filter(row=>row.active!==false);
    for(const rate of rates){
      const code=rate.rateCode;
      const workers=settings.workers.filter(w=>code!=='helper'||w.employment==='external');
      const box=section(body,rate.name);
      if(!workers.length)line(box,'Skład',code==='helper'?'Najpierw dodaj osobę dorywczą.':'Najpierw dodaj osobę do zespołu.');
      const assigned=()=>settings.rateCrews?.find(row=>row.rateId===code)?.workerIds||[];
      for(const w of workers){
        const value={checked:assigned().includes(w.id)};
        check(box,w.name,value,'checked',()=>{
          const workerIds=value.checked?[...assigned(),w.id]:assigned().filter(id=>id!==w.id);
          settings.rateCrews=(settings.rateCrews||[]).filter(row=>row.rateId!==code);
          if(workerIds.length)settings.rateCrews.push({rateId:code,workerIds});
        });
      }
    }
  }
  function renderModel(card,draft,redraw,openRates){
    const s=draft.finance, settings=section(card,'Zespół, składki i czas pracy');
    settings.closest?.('details')?.setAttribute('data-finance-entry','workers');
    field(settings,'Rok kalendarzowy (2025–2099)',s,'year',{numeric:true,integer:true,max:2099});
    field(settings,'Docelowa marża na robociźnie (%)',s,'margin',{max:99.99});
    field(settings,'VAT sprzedaży stosowany do sugestii (%)',s,'vat',{max:100});
    field(settings,'Domyślny VAT zakupu (%)',s,'buyVat',{max:100}).placeholder='23';
    field(settings,'Domyślna część VAT do odliczenia (%)',s,'deduction',{max:100});
    check(settings,'Koszty wspólne i składki właściciela są kompletne',s,'overheadConfirmed');
    const payroll=section(settings,'Parametry szacunku wynagrodzeń dla wybranego roku');
    let yearParams=s.payrollParameters?.find(row=>row.year===s.year);
    if(!yearParams)button(payroll,'Wpisz parametry dla tego roku',()=>{
      const base=calc.wageParameters(s,s.year);
      (s.payrollParameters??=[]).push({year:s.year,...base});redraw();
    });
    else for(const [key,label,max] of [
      ['minimum','Minimalne wynagrodzenie brutto',null],['employeeSocial','Składki pracownika (%)',100],
      ['health','Składka zdrowotna (%)',100],['tax','Pierwsza stawka PIT (%)',100],['taxCredit','Miesięczne zmniejszenie podatku',null],
      ['taxExpense','Miesięczne koszty uzyskania przychodu',null],['taxLimit','Roczna granica pierwszego progu',null],
      ['employer','Łączne obciążenia pracodawcy (%)',100],
    ])field(payroll,label,yearParams,key,{max});
    const calendar=section(settings,'Skład i wynagrodzenia od wybranego miesiąca');
    const selection=staffSelection.get(draft)||'';
    const staff=s.staffPeriods?.find(row=>row.period===selection)||s;
    const selector={period:staff===s?'':staff.period};
    choices(calendar,'Edytowany skład',selector,'period',[['','Skład początkowy'],
      ...(s.staffPeriods||[]).map(row=>[row.period,'Od '+row.period])],()=>{staffSelection.set(draft,selector.period);redraw();});
    const newPeriod={period:FC.businessCosts.currentMonth()};
    field(calendar,'Nowy skład obowiązuje od',newPeriod,'period',{type:'month'});
    button(calendar,'Skopiuj i zaplanuj zmianę składu',()=>{
      if(!calc.isMonth(newPeriod.period)||s.staffPeriods?.some(row=>row.period===newPeriod.period)){
        FC.dataSettingsDom.info('Sprawdź miesiąc','Wskaż miesiąc bez zapisanej zmiany składu.');return;
      }
      const base=calc.staffForMonth(s,newPeriod.period);
      (s.staffPeriods??=[]).push(JSON.parse(JSON.stringify({period:newPeriod.period,workers:base.workers,crew:base.crew,rateCrews:base.rateCrews})));
      staffSelection.set(draft,newPeriod.period);redraw();
    });
    if(staff!==s)button(calendar,'Usuń wybraną zmianę składu',()=>{
      s.staffPeriods=s.staffPeriods.filter(row=>row!==staff);staffSelection.delete(draft);redraw();
    });
    field(settings,'Domyślna liczebność ekipy bez przypisanego składu',staff,'crew',{numeric:true,integer:true});
    for(const w of staff.workers){
      const box=section(settings,(w.name||'Osoba')+(w.employment==='external'?' · dorywczo':''));
      field(box,'Osoba lub rola',w,'name',{type:'text'});
      const remove=()=>{
        staff.workers=staff.workers.filter(x=>x!==w);
        staff.rateCrews=(staff.rateCrews||[]).map(row=>({...row,workerIds:row.workerIds.filter(id=>id!==w.id)})).filter(row=>row.workerIds.length);
        redraw();
      };
      if(w.employment==='external'){
        field(box,'Pełny koszt godziny dorywczej (zł)',w,'hourlyCost');
        box.appendChild(h('p',{class:'muted',text:'Koszt trafia do robót, przy których pracuje ta osoba.'}));
        button(box,'Usuń z zespołu',remove);
        continue;
      }
      w.payMode??='total';
      choices(box,'Koszt zatrudnienia',w,'payMode',[['total','Łącznie z listy płac'],['parts','Wynagrodzenie i obciążenia osobno'],['hourlyNet','Stawka na rękę za płatną godzinę (szacunek)']],redraw);
      if(w.payMode==='parts'){
        field(box,'Wynagrodzenie miesięczne brutto (zł)',w,'grossPay');
        field(box,'Składki i obciążenia opłacane przez pracodawcę (zł)',w,'employerCharges');
        field(box,'Pozostałe koszty pracodawcy (zł, również 0)',w,'otherPay');
      }else if(w.payMode==='hourlyNet'){
        field(box,'Łączna stawka na rękę (zł/h)',w,'netHourly');
        field(box,'Pozostałe koszty pracodawcy (zł, również 0)',w,'otherPay');
        const detail=h('p',{});box.appendChild(detail);
        function showBudget(){
          const b=calc.wageBudget(w,s.year,s);
          detail.textContent=b?'Średnio na miesiąc: wypłata docelowa '+money(b.target)+', brutto '+money(b.gross)+', składki pracodawcy '+money(b.charges)+', łącznie '+money(b.total)+'.':'Sprawdź parametry roku, stawkę i etat lub podaj koszt z listy płac.';
        }
        showBudget();card.addEventListener('input',showBudget);
        box.appendChild(h('p',{class:'muted',text:'Szacunek na podstawie parametrów wybranego roku dla pierwszego progu PIT. Urlop i produktywność wpływają na koszt godziny zlecenia.'}));
      }else field(box,'Pełny miesięczny koszt zatrudnienia (zł)',w,'cost');
      field(box,'Wymiar etatu (%)',w,'fte',{max:100});
      field(box,'Urlop i inne nieobecności rocznie (h)',w,'absence');
      field(box,'Czas dostępny na zlecenia po nieobecnościach (%)',w,'productive',{max:100});
      button(box,'Usuń z zespołu',remove);
    }
    if(!staff.workers.some(w=>w.employment!=='external')&&calc.options(s.year).workers.length)button(settings,'Wstaw montera i pomocnika ze stawek domyślnych',()=>{staff.workers.push(...calc.options(s.year).workers);redraw();});
    button(settings,'Dodaj pracownika',()=>{staff.workers.push({id:crypto.randomUUID(),name:'Pracownik',cost:'',fte:'100',absence:'',productive:''});redraw();});
    button(settings,'Dodaj osobę dorywczą',()=>{
      staff.workers.push({id:crypto.randomUUID(),employment:'external',name:'Pomoc dorywcza',hourlyCost:'',cost:'',fte:'',absence:'',productive:''});
      redraw();
    });
    renderCrews(settings,staff);
    const scenario=section(card,'Próba własnej stawki brutto'), trial={workshop:'',assembly:''};
    field(scenario,'Próbna stawka warsztatowa (zł brutto/h osoby)',trial,'workshop');
    field(scenario,'Próbna stawka montażowa (zł brutto/h ekipy)',trial,'assembly');
    const panel=section(card,'Rentowność i symulacja',true);
    function summary(){
      panel.textContent='';
      const f=calc.calculate(draft), rates=FC.hourlyRatesSettings?.read()||[];
      const estimate=calc.rateBudget(draft,f), estimated=estimate.estimated;
      line(panel,'Nominalny pełny etat w roku',f.nominal==null?'brak roku':f.nominal+' h');
      line(panel,'Płatne godziny zespołu / miesiąc',f.paidHours.toFixed(1)+' h');
      line(panel,'Produktywne godziny zespołu / miesiąc',f.hours.toFixed(1)+' h');
      line(panel,'Koszty wspólne brutto do zapłaty',money(f.overheadGross));
      line(panel,'Przyjęty VAT do odliczenia',money(f.overheadDeduction));
      line(panel,'Łącznie do zapłaty z zatrudnieniem',money(f.overheadGross+f.payroll));
      line(panel,'Koszty wspólne / zatrudnienie',money(f.overhead)+' / '+money(f.payroll));
      line(panel,'Koszty wspólne • stałe / zmienne',money(f.types.fixed)+' / '+money(f.types.variable));
      line(panel,'Do pokrycia miesięcznie po kosztach zleceń',money(f.overhead+f.payroll)+(f.gaps.length?' • niepełne':''));
      const monthly=f.overhead+f.payroll;
      bar(panel,'Zatrudnienie',f.payroll,monthly);
      for(const [name,sum] of f.categories)bar(panel,name,sum,monthly);
      if(f.gaps.length)line(panel,'Uzupełnij',Array.from(new Set(f.gaps)).join(', '));
      if(f.unconfiguredVAT)panel.appendChild(h('p',{class:'muted',text:'Nieustalone odliczenie liczymy zachowawczo w kwocie brutto.'}));
      if(estimate.floor!==null){
        line(panel,'Koszt osobogodziny'+(estimated?' · szacunek':''),money(estimate.floor));
        line(panel,'Zatrudnienie na godzinę',money(f.payroll)+' ÷ '+f.hours.toFixed(1)+' h = '+money(estimate.labor));
        line(panel,'Koszty wspólne na godzinę',money(f.overhead)+' ÷ '+f.hours.toFixed(1)+' h = '+money(estimate.shared));
      }
      const vat=calc.percent(s.vat)??23;
      for(const rate of rates.filter(row=>row.active!==false)){
        const key=rate.rateCode||rate.rateKey;
        const {floor,target:goal,team,size}=calc.profileBudget(calc.staffForMonth(s,FC.businessCosts.currentMonth()),estimate,key);
        const current=calc.value(rate.price);
        const status=current===null||floor===null?'':current<floor?' • poniżej kosztu':goal===null?'':current<goal?' • między progiem a celem':' • cel osiągnięty';
        const teamLabel=team?team.map(w=>w.name).join(', '):floor!==null?size+' os. · średni koszt':'uzupełnij skład lub koszt';
        line(panel,rate.name+' · '+teamLabel,'próg brutto '+money(floor)+' / cel brutto '+money(goal)+(estimated&&floor!==null?' · szacunek':''));
        line(panel,'Obecna stawka brutto',money(current)+status);
        const test=calc.value(trial[key]);
        if(test!==null && floor!==null)line(panel,'Wynik przy stawce próbnej przed podatkiem',money((test-floor)/(1+vat/100))+'/h');
      }
      panel.appendChild(h('p',{class:'muted',text:'Zmień dane w formularzu, aby zobaczyć symulację. Zapisz zachowuje założenia firmy. Cennik zatwierdzasz osobno.'}));
      if(openRates)button(panel,'Otwórz Stawki i przerwy',openRates);
    }
    summary();card.addEventListener('input',summary);card.addEventListener('change',summary);
  }
  function renderStatement(container, plan, {assumptions=[], estimated=false, actual=false}={}){
    const money=FC.businessCosts.formatMoney;
    const cents=amount=>Math.round(amount*100);
    const rows=[
      ['Przychód netto (bez VAT)',cents(plan.revenue)],
      ['Materiały i okucia',-cents(plan.materials)],
    ];
    if(plan.other!==0)rows.push(['Pozostałe koszty bezpośrednie',-cents(plan.other)]);
    rows.push(['Koszt zatrudnienia',-cents(plan.direct-(plan.external||0))]);
    if(plan.external>0)rows.push(['Praca dorywcza',-cents(plan.external)]);
    rows.push(['Udział w kosztach firmy',-cents(plan.shared)]);
    const profit=cents(plan.profit);
    const difference=profit-rows.reduce((sum,[,amount])=>sum+amount,0);
    const addRow=(list,label,amount,className,prefix='')=>{
      list.appendChild(h('div',{class:className},[
        h('dt',{text:label}),
        h('dd',{text:(amount<0?'−':prefix)+money(Math.abs(amount)/100)}),
      ]));
    };
    const list=h('dl',{class:'quote-finance-statement'});
    if(Number.isFinite(plan.gross)){
      addRow(list,'Cena dla klienta brutto',cents(plan.gross),'');
      addRow(list,'VAT zawarty w sprzedaży',cents(plan.revenue)-cents(plan.gross),'');
    }
    for(const [label,amount] of rows)addRow(list,label,amount,'');
    if(difference!==0)addRow(list,'Zaokrąglenie',difference,'quote-finance-rounding','+');
    addRow(list,actual?'Wynik wykonania':'Przewidywany wynik',profit,'quote-finance-result');

    container.append(h('h4',{text:actual?'Aktualny wynik zlecenia':'Przewidywany wynik zlecenia'}),list);
    if(plan.revenue>0){
      const share=(plan.profit/plan.revenue).toLocaleString('pl-PL',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
      container.appendChild(h('p',{class:'quote-finance-share',text:'Udział wyniku w przychodzie netto · '+share}));
    }
    container.appendChild(h('p',{class:'muted',text:estimated
      ?'Szacunek przed podatkiem dochodowym i niepotwierdzonymi wydatkami.'
      :'Wynik przed podatkiem dochodowym.'}));

    if(actual)return;
    const calculation=h('details',{class:'quote-finance-calculation'});
    calculation.appendChild(h('summary',{text:'Jak to obliczono?'}));
    const items=h('ul',{});
    if(plan.hours>0){
      const hours=plan.hours.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
      for(const [label,amount] of [[plan.external>0?'Zatrudnienie i praca dorywcza':'Koszt zatrudnienia',plan.direct],['Koszty firmy',plan.shared]]){
        items.appendChild(h('li',{text:`${label} · ${hours} osobogodz. × ${money(amount/plan.hours)}/h ≈ ${money(amount)}`}));
      }
      items.appendChild(h('li',{text:'Wzory pokazują zaokrąglone godziny i stawki. Wynik opiera się na pełnej precyzji kalkulacji.'}));
    }
    for(const assumption of assumptions)items.appendChild(h('li',{text:assumption}));
    if(!items.childElementCount)items.appendChild(h('li',{text:'Od przychodu netto odjęto wszystkie koszty widoczne w rozliczeniu.'}));
    calculation.appendChild(items);
    container.appendChild(calculation);
  }

  function salesBreakdown(completed,quotes){
    const result={count:0,materials:0,work:0};
    for(const {j,r} of completed){
      const quote=quotes.get(j.id),totals=quote?.totals;
      if(!(totals?.subtotal>0))continue;
      const amounts=keys=>keys.reduce((sum,key)=>sum+(totals[key]||0),0);
      const materialSales=amounts(['materials','accessories']);
      const ownRateSales=(quote.lines?.quoteRates||[]).filter(row=>row.total>0&&row.hours>0&&
        !row.purchaseGrossTotal&&row.sourceType!=='transport').reduce((sum,row)=>sum+row.total,0);
      const laborSales=amounts(['labor','project','carrying','services'])+ownRateSales;
      if(materialSales+laborSales>totals.subtotal+0.01)continue;
      const proportion=r.revenue/totals.subtotal;
      result.materials+=materialSales*proportion-r.materials;
      result.work+=laborSales*proportion-r.direct;
      result.count++;
    }
    return result;
  }
  function statistics(parent,jobs,filter,closedPeriods,quotes,resultLabel){
    const f=calc;
    parent.textContent='';
    const filtered=jobs.filter(j=>j.frozen&&j.closed&&(!filter.period||j.closed.startsWith(filter.period))&&
      (!filter.start||j.closed>=filter.start)&&(!filter.end||j.closed<=filter.end)&&(!filter.kind||j.type===filter.kind));
    const planAndActual=filtered.map(j=>({j,r:f.result(j,true),p:f.result(j)}));
    const completed=planAndActual.filter(x=>x.r.profit!==null);
    const sum=k=>completed.reduce((a,x)=>a+x.r[k],0),profit=sum('profit'),hours=sum('hours'),revenue=sum('revenue');
    const confirmed=completed.filter(x=>x.r.confirmed).length;
    line(parent,'Potwierdzone / szacunkowe / do uzupełnienia',confirmed+' / '+(completed.length-confirmed)+' / '+(filtered.length-completed.length));
    const closedMonths=(closedPeriods||[]).filter(m=>{
      if(filter.kind||!f.isMonth(m.period)||filter.period&&m.period!==filter.period)return false;
      const last=new Date(Date.UTC(Number(m.period.slice(0,4)),Number(m.period.slice(5)),0)).getUTCDate();
      return (!filter.start||m.period+'-01'>=filter.start)&&(!filter.end||m.period+'-'+last<=filter.end);
    });
    if(closedMonths.length){
      const known=closedMonths.map(month=>f.monthSummary(jobs,month)).filter(Boolean);
      line(parent,'Wynik firmy według pełnych miesięcy zakończenia',known.length?money(known.reduce((sum,row)=>sum+row.profit,0)):'brak danych');
      line(parent,'Potwierdzone miesiące',known.filter(row=>row.confirmed).length+' / '+closedMonths.length);
    }
    for(const [key,title,actualKey] of [['workshop','Warsztat','actualWorkshop'],['siteHours','Montaż','actualAssembly'],['helperHours','Pomoc dorywcza','actualHelper']]){
      const group=key==='siteHours'?'assembly':key;
      const measured=planAndActual.filter(x=>x.r[actualKey]&&(!x.j.separateStages||
        !(x.j.stages||[]).some(stage=>stage.group===group&&f.value(stage.actual)===null)));
      if(key==='helperHours'&&!measured.length)continue;
      const plan=measured.reduce((total,x)=>total+x.p[key],0),actual=measured.reduce((total,x)=>total+x.r[key],0);
      line(parent,title+' · zmierzony czas',measured.length+' / '+filtered.length+' · '+plan.toFixed(1)+' → '+actual.toFixed(1)+' osoboh');
      if(Math.max(plan,actual)>0)for(const [label,hours] of [['plan',plan],['wykonanie',actual]])
        parent.appendChild(h('meter',{min:0,max:Math.max(plan,actual),value:hours,'aria-label':title+' '+label}));
    }
    if(filtered.length){
      const cover=predicate=>planAndActual.filter(predicate).length+' / '+filtered.length;
      line(parent,'Potwierdzony przychód',cover(x=>x.r.revenueMeasured));
      line(parent,'Zakupy w pełni rozliczone',cover(x=>x.r.purchasesComplete));
      line(parent,'Montaż z imiennym składem',cover(x=>x.r.actualAssembly&&x.j.days.length&&x.j.days.every(day=>day.team?.length===Number(day.people))));
    }
    const utilized=closedMonths.filter(m=>f.value(m.paidHours)>0&&f.value(m.productiveHours)!==null&&f.value(m.productiveHours)<=f.value(m.paidHours));
    if(utilized.length){
      const total=key=>utilized.reduce((sum,m)=>sum+f.value(m[key]),0);
      line(parent,'Wykorzystanie płatnych godzin',total('productiveHours')+' / '+total('paidHours')+' h · '+
        (100*total('productiveHours')/total('paidHours')).toFixed(1)+'% · miesiące '+utilized.length+' / '+closedMonths.length);
    }
    if(!completed.length)return;
    const pairs=completed.filter(({p})=>p.profit!==null);
    if(pairs.length){
      const delta=key=>pairs.reduce((sum,{p,r})=>sum+r[key]-p[key],0);
      const detail=section(parent,'Co zmieniło wynik względem planu');
      line(detail,'Porównywalne zlecenia',pairs.length+' / '+filtered.length+' · braki pozostają według planu');
      line(detail,'Zmiana przychodu netto',money(delta('revenue')));
      line(detail,'Wpływ kosztu materiałów i okuć',money(-delta('materials')));
      line(detail,'Wpływ innych wydatków',money(-delta('other')));
      line(detail,'Wpływ kosztu pracy',money(-delta('direct')));
      line(detail,'Wpływ kosztów wspólnych',money(-delta('shared')));
      line(detail,'Razem względem planu',money(delta('profit')));
    }
    line(parent,'Zakres wyniku','Zakończone realizacje. Koszty wspólne przypisano według osobogodzin.');
    const scale=Math.max(revenue,revenue-profit,Math.abs(profit));
    bar(parent,'Przychód bez VAT',revenue,scale);
    bar(parent,'Koszty przypisane do realizacji',revenue-profit,scale);
    line(parent,'Wynik potwierdzonych realizacji',money(completed.filter(x=>x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    line(parent,'Wynik szacunkowy pozostałych realizacji',money(completed.filter(x=>!x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    for(const [key,title] of [['materials','Materiały i okucia'],['direct','Zatrudnienie'],['shared','Koszty wspólne'],['other','Inne koszty']])
      bar(parent,title,sum(key),revenue-profit);
    line(parent,'Średni zysk na osobogodzinę',money(hours>0?profit/hours:null));
    line(parent,'Marża ważona przychodem',revenue?(100*profit/revenue).toFixed(1)+'%':'brak przychodu');
    const contributions=salesBreakdown(completed,quotes);
    if(contributions.count){
      line(parent,'Nadwyżka na materiałach i okuciach',money(contributions.materials));
      line(parent,'Nadwyżka na robociźnie',money(contributions.work));
      line(parent,'Podstawa podziału przychodu',contributions.count+' / '+completed.length+
        ' realizacji · proporcje zapisanej oferty po rabacie · przed kosztami wspólnymi');
    }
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
    const chartMax=Math.max(1,...completed.flatMap(({r,p})=>[Math.abs(r.profit),Math.abs(p.profit??0)]));
    for(const {j,r,p:plan} of completed.sort((a,b)=>b.r.profit-a.r.profit)){
      line(parent,j.name,resultLabel(r));
      for(const [label,value] of [['Plan',plan.profit],['Wykonanie',r.profit]]){
        line(parent,label,money(value));
        if(value!==null)parent.appendChild(h('meter',{min:-chartMax,max:chartMax,value,'aria-label':j.name+' · '+label}));
      }
    }
  }
  function renderCapacity(scroll){
    const costs=FC.businessCosts.read(),settings=calc.staffForMonth(costs.finance||calc.options()),budget=calc.calculate(costs);
    const baseWorkers=(settings.workers||[]).filter(worker=>worker.employment!=='external');
    const crew=baseWorkers.map(worker=>({role:'both',hours:calc.workerHours(worker,budget.nominal)??'',productivity:100}));
    const defaultSize=calc.crewFor(settings,'assembly')?.length||settings.crew||2;
    const roles=[['workshop','Warsztat'],['assembly','Montaż'],['both','Warsztat i montaż']];
    const person=(role,hours,percent)=>({workshop:role!=='assembly',assembly:role!=='workshop',hours:Number(hours),productivity:Number(percent)/100});
    const queue=(costs.jobs||[]).filter(job=>job.frozen&&!job.closed).flatMap(job=>{
      const estimate=calc.result(job);
      const purchase=estimate.materials+estimate.other;
      return estimate.profit===null?[]:[{workshop:estimate.workshop,assembly:calc.value(job.assembly)||0,net:estimate.revenue,purchases:purchase+estimate.external}];
    });
    const scenario={newCount:1,hours:120,productivity:80,employmentCost:'',additionalCost:0,role:'workshop',days:20,
      stations:1,newStations:1,machineHours:8,crewSize:defaultSize,newCrewSize:defaultSize,
      assemblyTeams:1,newAssemblyTeams:1,assemblyHours:8,
      manual:false,demand:'',workshop:'',assembly:'',net:'',purchases:'',availableDay:0};
    scroll.innerHTML='';
    const card=h('section',{class:'data-settings-card data-settings-costs-card'});scroll.appendChild(card);
    card.appendChild(h('h3',{text:'Symulator rozwoju firmy'}));
    const assumptions=section(card,'Założenia porównania',true);
    field(assumptions,'Dni pracy w porównywanym miesiącu',scenario,'days',{integer:true,min:1,max:31});
    field(assumptions,'Osób na ekipę montażową obecnie',scenario,'crewSize',{integer:true,min:1,max:20});
    field(assumptions,'Osób na ekipę w wariancie',scenario,'newCrewSize',{integer:true,min:1,max:20});
    field(assumptions,'Równoległe ekipy montażowe obecnie',scenario,'assemblyTeams',{integer:true,max:10});
    field(assumptions,'Równoległe ekipy montażowe w wariancie',scenario,'newAssemblyTeams',{integer:true,max:10});
    field(assumptions,'Godziny montażu jednej ekipy dziennie',scenario,'assemblyHours',{max:24});
    field(assumptions,'Stanowiska produkcyjne obecnie',scenario,'stations',{integer:true,max:20});
    field(assumptions,'Stanowiska produkcyjne w wariancie',scenario,'newStations',{integer:true,max:20});
    field(assumptions,'Godziny pracy stanowiska dziennie',scenario,'machineHours',{max:24});
    const roster=section(card,'Dostępność obecnej załogi');
    line(roster,'Zmiany tylko do porównania','Początkowe godziny już uwzględniają produktywność z kosztów firmy. Przydział ról możesz zmienić na czas symulacji.');
    for(const [i,entry] of crew.entries()){
      const detail=section(roster,baseWorkers[i].name||'Osoba '+(i+1));
      choices(detail,'Dostępne zadania',entry,'role',roles,update);
      field(detail,'Dostępne osobogodziny w miesiącu',entry,'hours',{max:744});
      field(detail,'Wydajność względem założeń (%)',entry,'productivity',{max:100});
    }
    const workers=section(card,'Zatrudnienie w wariancie',true);
    field(workers,'Dodatkowe osoby',scenario,'newCount',{integer:true,max:30});
    field(workers,'Dostępne godziny jednej nowej osoby',scenario,'hours',{max:744});
    field(workers,'Wydajność nowej osoby (%)',scenario,'productivity',{max:100});
    field(workers,'Miesięczny koszt pracodawcy na osobę (zł)',scenario,'employmentCost');
    field(workers,'Dodatkowe miesięczne koszty narzędzi i stanowisk (zł)',scenario,'additionalCost');
    choices(workers,'Zadania nowych osób',scenario,'role',roles,update);
    const demand=section(card,'Prace do wykonania');
    demand.appendChild(h('p',{text:'Przyjęte roboty z dostępną kalkulacją: '+queue.length}));
    const missing=(costs.jobs||[]).filter(job=>job.frozen&&!job.closed).length-queue.length;
    if(missing)line(demand,'Pominięte roboty bez pełnego planu',String(missing));
    line(demand,'Podstawa porównania','Pełne plany otwartych robót. Montaż po produkcji zaczyna się najwcześniej następnego dnia. Każdy montaż prowadzi jedna ekipa.');
    const manual=h('div');check(demand,'Użyj ręcznego scenariusza zamówień',scenario,'manual',()=>{manual.hidden=!scenario.manual;update();});
    manual.hidden=true;demand.appendChild(manual);
    field(manual,'Liczba robót',scenario,'demand',{integer:true,max:100});
    field(manual,'Warsztat jednej roboty (osobogodziny)',scenario,'workshop');
    field(manual,'Montaż jednej roboty (godziny ekipy)',scenario,'assembly');
    field(manual,'Przychód netto jednej roboty (zł)',scenario,'net');
    field(manual,'Materiały i bezpośrednie zakupy jednej roboty (zł)',scenario,'purchases');
    field(demand,'Dni do gotowości materiałów i projektu',scenario,'availableDay',{integer:true,max:365});
    const output=section(card,'Porównanie miesiąca',true);
    function update(){
      output.replaceChildren();
      const read=key=>calc.value(scenario[key]);
      const days=read('days'),crewSize=read('crewSize'),newCrewSize=read('newCrewSize'),newCount=read('newCount');
      const invalid=[...card.querySelectorAll('input[type=number]')].some(input=>!input.closest('[hidden]')&&!input.validity.valid);
      if(invalid||![days,crewSize,newCrewSize,newCount,read('stations'),read('newStations'),read('assemblyTeams'),read('newAssemblyTeams'),read('availableDay')].every(Number.isInteger)||
        [read('machineHours'),read('assemblyHours'),...(newCount?[read('hours'),read('productivity')]:[])].includes(null)||
        crew.some(w=>calc.value(w.hours)===null||calc.percent(w.productivity)===null)){
        line(output,'Sprawdź założenia','Uzupełnij godziny, wydajność i liczebność. Wpisz 0, jeśli zasób jest niedostępny.');return;
      }
      const manualValues=['workshop','assembly','net','purchases'].map(read);
      if(scenario.manual&&(!Number.isInteger(read('demand'))||read('demand')>100||manualValues.includes(null))){
        output.appendChild(h('p',{text:'Uzupełnij liczbę robót, czas, przychód i zakupy.'}));return;
      }
      const jobs=scenario.manual?Array.from({length:read('demand')},()=>Object.fromEntries(['workshop','assembly','net','purchases'].map((key,i)=>[key,manualValues[i]]))):queue;
      const current=crew.map(w=>person(w.role,w.hours,w.productivity));
      const additions=Array.from({length:newCount},()=>person(scenario.role,read('hours'),read('productivity')));
      const addedCost=(newCount&&read('employmentCost')===null)||read('additionalCost')===null?null:
        (read('employmentCost')??0)*newCount+read('additionalCost');
      const month={days,machineHours:read('machineHours')||0,assemblyHours:read('assemblyHours')||0,
        jobs:jobs.map(job=>({...job,availableDay:read('availableDay')||0}))};
      const alternatives=[['Obecnie',current,crewSize,read('stations'),read('assemblyTeams'),0],
        ['Wariant',current.concat(additions),newCrewSize,read('newStations'),read('newAssemblyTeams'),addedCost]];
      const totals=[];
      const estimate=calc.rateBudget(costs,budget);
      if(estimate.estimated)line(output,'Szacunek','Sprawdź założenia kosztów firmy i odliczenia VAT.');
      for(const [label,people,size,positions,assemblyTeams,extra] of alternatives){
        const box=section(output,label,true),result=calc.simulateCapacity({...month,workers:people,crewSize:size,stations:positions,assemblyTeams});
        line(box,'Roboty ukończone / w kolejce',result.finished+' / '+result.queued);
        line(box,'Warsztat / montaż',result.workshop.toFixed(1)+' osobogodz. / '+result.mounting.toFixed(1)+' h ekip');
        line(box,'Dni z równoległą pracą',result.daysWithOverlap);line(box,'Ograniczenie',result.bottleneck);
        line(box,'Przychód netto',money(result.revenue));line(box,'Dodatkowe koszty',money(extra));
        const complete=estimate.floor!==null&&extra!==null;
        const profit=complete?result.revenue-result.directPurchases-estimate.payroll-estimate.overhead-extra:null;
        line(box,'Zakupy i pomoc zewnętrzna',money(result.directPurchases));
        line(box,'Wynik przed podatkiem',complete?money(profit):'uzupełnij koszty i dostępność');
        const capacity=people.reduce((sum,person)=>sum+person.hours*person.productivity,0),margin=calc.percent(settings.margin);
        const target=complete&&capacity>0&&margin!==null&&margin<100?
          (estimate.payroll+estimate.overhead+extra)/capacity*(1+(calc.percent(settings.vat)??23)/100)/(1-margin/100):null;
        line(box,'Dostępne godziny po korekcie wydajności',capacity.toFixed(1));
        if(target!==null)line(box,'Średnia stawka brutto przy pełnym wykorzystaniu czasu',money(target)+' / osobogodz. · '+money(target*size)+' / h ekipy');
        totals.push({...result,profit});
      }
      const [base,variant]=totals;
      line(output,'Zmiana liczby ukończonych robót',String(variant.finished-base.finished));
      line(output,'Zmiana przychodu netto',money(variant.revenue-base.revenue));
      if(base.profit!==null&&variant.profit!==null)line(output,'Zmiana wyniku przed podatkiem',money(variant.profit-base.profit));
    }
    card.addEventListener('input',update);update();
  }
  FC.financeView={field,check,choices,button,line,bar,section,money,renderModel,renderStatement,renderCapacity,statistics};
})();
