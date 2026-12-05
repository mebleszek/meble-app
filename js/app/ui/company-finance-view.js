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
  function renderModel(card,draft,redraw,openRates){
    const s=draft.finance, settings=section(card,'Zespół, składki i czas pracy');
    field(settings,'Rok kalendarzowy (2025–2099)',s,'year',{numeric:true,integer:true,max:2099});
    field(settings,'Liczba osób przy montażu',s,'crew',{numeric:true,integer:true});
    field(settings,'Docelowa marża na robociźnie (%)',s,'margin',{max:99.99});
    field(settings,'VAT sprzedaży stosowany do sugestii (%)',s,'vat',{max:100});
    field(settings,'Typowy VAT zakupu do sprawdzenia przy zleceniu (%)',s,'buyVat',{max:100});
    field(settings,'Typowe odliczenie VAT od zakupu (%)',s,'deduction',{max:100});
    check(settings,'Koszty wspólne i składki właściciela są kompletne',s,'overheadConfirmed');
    for(const w of s.workers){
      const box=section(settings,w.name||'Pracownik');
      field(box,'Osoba lub rola',w,'name',{type:'text'});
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
      button(box,'Usuń z zespołu',()=>{s.workers=s.workers.filter(x=>x!==w);redraw();});
    }
    if(!s.workers.length && calc.options(s.year).workers.length)button(settings,'Wstaw montera i pomocnika ze stawek domyślnych',()=>{s.workers=calc.options(s.year).workers;redraw();});
    button(settings,'Dodaj pracownika',()=>{s.workers.push({name:'Pracownik',cost:'',fte:'100',absence:'',productive:''});redraw();});
    const scenario=section(card,'Próba własnej stawki brutto'), trial={workshop:'',assembly:''};
    field(scenario,'Próbna stawka warsztatowa (zł brutto/h osoby)',trial,'workshop');
    field(scenario,'Próbna stawka montażowa (zł brutto/h ekipy)',trial,'assembly');
    const panel=section(card,'Rentowność i symulacja',true);
    function summary(){
      panel.textContent='';
      const f=calc.calculate(draft), rates=FC.hourlyRatesSettings?.read()||[];
      line(panel,'Nominalny pełny etat w roku',f.nominal==null?'brak roku':f.nominal+' h');
      line(panel,'Płatne godziny zespołu / miesiąc',f.paidHours.toFixed(1)+' h');
      line(panel,'Produktywne godziny zespołu / miesiąc',f.hours.toFixed(1)+' h');
      line(panel,'Koszty wspólne / zatrudnienie',money(f.overhead)+' / '+money(f.payroll));
      line(panel,'Koszty wspólne • stałe / zmienne',money(f.types.fixed)+' / '+money(f.types.variable));
      line(panel,'Do pokrycia miesięcznie po kosztach zleceń',money(f.overhead+f.payroll)+(f.gaps.length?' • niepełne':''));
      const monthly=f.overhead+f.payroll;
      bar(panel,'Zatrudnienie',f.payroll,monthly);
      for(const [name,sum] of f.categories)bar(panel,name,sum,monthly);
      if(f.gaps.length)line(panel,'Uzupełnij',Array.from(new Set(f.gaps)).join(', '));
      const vat=calc.percent(s.vat), crew=calc.value(s.crew);
      for(const [key,label,count] of [['workshop','Warsztat • zł/h osoby',1],['assembly','Montaż • zł/h ekipy',crew]]){
        const rate=rates.find(x=>(x.rateCode||x.rateKey)===key&&x.active!==false);
        const floor=vat===null||f.floor===null||!count?null:f.floor*count*(1+vat/100);
        const goal=f.target===null||!count?null:f.target*count, current=calc.value(rate?.price);
        const status=current===null||floor===null?'':current<floor?' • poniżej kosztu':goal===null?'':current<goal?' • między progiem a celem':' • cel osiągnięty';
        line(panel,label,'próg brutto '+money(floor)+' / cel brutto '+money(goal));
        line(panel,'Obecna stawka brutto',money(current)+status);
        const test=calc.value(trial[key]);
        if(test!==null && floor!==null)line(panel,'Wynik przy stawce próbnej przed podatkiem',money((test-floor)/(1+vat/100))+'/h');
      }
      panel.appendChild(h('p',{class:'muted',text:'Zmień dane w formularzu, aby zobaczyć symulację. Zapisz zachowuje założenia firmy. Cennik zatwierdzasz osobno.'}));
      if(openRates)button(panel,'Otwórz Stawki i przerwy',openRates);
    }
    summary();card.addEventListener('input',summary);card.addEventListener('change',summary);
  }
  FC.financeView={field,check,choices,button,line,bar,section,money,renderModel};
})();
