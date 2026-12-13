(function(){
  'use strict';
  const FC=window.FC, {h,makeAccordion}=FC.dataSettingsDom;
  const calc=FC.companyFinance, money=n=>n===null?'brak danych':FC.businessCosts.formatMoney(n);
  function field(parent,label,obj,key,settings={}){
    const input=h('input',{class:'data-settings-form-control',type:settings.type||'number'});
    if(input.type==='number'){input.min='0';input.step=settings.integer?'1':'any';if(settings.max!=null)input.max=String(settings.max);}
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
    field(settings,'Rok kalendarzowy (2025–2099)',s,'year',{numeric:true,integer:true,max:2099});
    field(settings,'Domyślna liczebność ekipy bez przypisanego składu',s,'crew',{numeric:true,integer:true});
    field(settings,'Docelowa marża na robociźnie (%)',s,'margin',{max:99.99});
    field(settings,'VAT sprzedaży stosowany do sugestii (%)',s,'vat',{max:100});
    field(settings,'Domyślny VAT zakupu (%)',s,'buyVat',{max:100}).placeholder='23';
    field(settings,'Domyślna część VAT do odliczenia (%)',s,'deduction',{max:100});
    check(settings,'Koszty wspólne i składki właściciela są kompletne',s,'overheadConfirmed');
    for(const w of s.workers){
      const box=section(settings,(w.name||'Osoba')+(w.employment==='external'?' · dorywczo':''));
      field(box,'Osoba lub rola',w,'name',{type:'text'});
      const remove=()=>{
        s.workers=s.workers.filter(x=>x!==w);
        s.rateCrews=(s.rateCrews||[]).map(row=>({...row,workerIds:row.workerIds.filter(id=>id!==w.id)})).filter(row=>row.workerIds.length);
        redraw();
      };
      if(w.employment==='external'){
        field(box,'Pełny koszt godziny dorywczej (zł)',w,'hourlyCost');
        box.appendChild(h('p',{class:'muted',text:'Koszt trafia do robót, przy których pracuje ta osoba.'}));
        button(box,'Usuń z zespołu',remove);
        continue;
      }
      w.payMode??='total';
      choices(box,'Koszt zatrudnienia',w,'payMode',[['total','Łącznie z listy płac'],['parts','Wynagrodzenie i obciążenia osobno'],['hourlyNet','Stawka na rękę za płatną godzinę (szacunek 2026)']],redraw);
      if(w.payMode==='parts'){
        field(box,'Wynagrodzenie miesięczne brutto (zł)',w,'grossPay');
        field(box,'Składki i obciążenia opłacane przez pracodawcę (zł)',w,'employerCharges');
        field(box,'Pozostałe koszty pracodawcy (zł, również 0)',w,'otherPay');
      }else if(w.payMode==='hourlyNet'){
        field(box,'Łączna stawka na rękę (zł/h)',w,'netHourly');
        field(box,'Pozostałe koszty pracodawcy (zł, również 0)',w,'otherPay');
        const detail=h('p',{});box.appendChild(detail);
        function showBudget(){
          const b=calc.wageBudget(w,s.year);
          detail.textContent=b?'Średnio na miesiąc: wypłata docelowa '+money(b.target)+', brutto '+money(b.gross)+', składki pracodawcy '+money(b.charges)+', łącznie '+money(b.total)+'.':'Uzupełnij stawkę i etat lub podaj koszt z listy płac.';
        }
        showBudget();card.addEventListener('input',showBudget);
        box.appendChild(h('p',{class:'muted',text:'Szacunek etatu 2026. Minimum 4806 zł brutto na pełen etat, pierwszy próg PIT, KUP 250 zł i PIT-2 300 zł miesięcznie, bez PPK i ulg. Wypadkowe 1,67%. Godziny płatne wynikają z rocznego nominału. Urlop i produktywność wpływają na koszt godziny zlecenia.'}));
      }else field(box,'Pełny miesięczny koszt zatrudnienia (zł)',w,'cost');
      field(box,'Wymiar etatu (%)',w,'fte',{max:100});
      field(box,'Urlop i inne nieobecności rocznie (h)',w,'absence');
      field(box,'Czas dostępny na zlecenia po nieobecnościach (%)',w,'productive',{max:100});
      button(box,'Usuń z zespołu',remove);
    }
    if(!s.workers.some(w=>w.employment!=='external')&&calc.options(s.year).workers.length)button(settings,'Wstaw montera i pomocnika ze stawek domyślnych',()=>{s.workers.push(...calc.options(s.year).workers);redraw();});
    button(settings,'Dodaj pracownika',()=>{s.workers.push({id:crypto.randomUUID(),name:'Pracownik',cost:'',fte:'100',absence:'',productive:''});redraw();});
    button(settings,'Dodaj osobę dorywczą',()=>{
      s.workers.push({id:crypto.randomUUID(),employment:'external',name:'Pomoc dorywcza',hourlyCost:'',cost:'',fte:'',absence:'',productive:''});
      redraw();
    });
    renderCrews(settings,s);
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
        const {floor,target:goal,team,size}=calc.profileBudget(s,estimate,key);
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
      for(const [label,amount] of [['Koszt zatrudnienia',plan.direct],['Koszty firmy',plan.shared]]){
        items.appendChild(h('li',{text:`${label} · ${hours} osobogodz. × ${money(amount/plan.hours)}/h ≈ ${money(amount)}`}));
      }
      items.appendChild(h('li',{text:'Wzory pokazują zaokrąglone godziny i stawki. Wynik opiera się na pełnej precyzji kalkulacji.'}));
    }
    for(const assumption of assumptions)items.appendChild(h('li',{text:assumption}));
    if(!items.childElementCount)items.appendChild(h('li',{text:'Od przychodu netto odjęto wszystkie koszty widoczne w rozliczeniu.'}));
    calculation.appendChild(items);
    container.appendChild(calculation);
  }

  FC.financeView={field,check,choices,button,line,bar,section,money,renderModel,renderStatement};
})();
