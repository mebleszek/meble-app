(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const periods = {monthly:1, quarterly:3, halfYear:6, yearly:12};
  function value(input) {
    if(input == null || String(input).trim() === '') return null;
    const n = Number(String(input).replace(',','.'));
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  function percent(input) {
    const n = value(input);
    return n !== null && n <= 100 ? n : null;
  }
  function options(year = new Date().getFullYear()) {
    const workers=year===2026?['Monter','Pomocnik'].map((name,i)=>({
      name, payMode:'hourlyNet', netHourly:i===0?'33':'29', otherPay:'0',
      cost:'', fte:'100', absence:'208', productive:'80'
    })):[];
    return {year, crew:2, margin:'', vat:'', buyVat:'', deduction:'', overheadConfirmed:false, workers};
  }
  function annualHours(year) {
    if(!Number.isInteger(year) || year < 2025 || year > 2099) return null;
    const day = (m,d)=>new Date(Date.UTC(year,m-1,d));
    // Gregorian Easter for 2000–2099. Easter Monday and Corpus Christi.
    const a=year%19, b=Math.floor(year/100), r=year%100;
    const h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
    const l=(32+2*(b%4)+2*Math.floor(r/4)-h-r%4)%7;
    const pivot=h+l-7*Math.floor((a+11*h+22*l)/451)+114;
    const easter=day(Math.floor(pivot/31),pivot%31+1);
    const holidays=[[1,1],[1,6],[5,1],[5,3],[8,15],[11,1],[11,11],[12,24],[12,25],[12,26]].map(([m,d])=>day(m,d));
    for(const offset of [1,60]) holidays.push(new Date(+easter+offset*86400000));
    let weekdays=0;
    for(let d=day(1,1); d.getUTCFullYear()===year; d.setUTCDate(d.getUTCDate()+1)){
      if(d.getUTCDay()>0 && d.getUTCDay()<6) weekdays++;
    }
    const distinct = new Set(holidays.filter(d=>d.getUTCDay()!==0).map(Number));
    return (weekdays-distinct.size)*8;
  }
  function workerHours(worker,nominal){
    const fte=percent(worker.fte), absence=value(worker.absence), productive=percent(worker.productive);
    if(!nominal || !fte || absence===null || productive===null || absence>nominal*fte/100)return null;
    return (nominal*fte/100-absence)*productive/100/12;
  }
  // Budget for an employment contract in 2026, averaged over the year.
  // Continuous monthly PIT estimate, one job, first tax band, no PPK or relief.
  function wageBudget(w,year){
    const hourly=value(w.netHourly),fte=percent(w.fte),extra=value(w.otherPay);
    if(year!==2026 || !hourly || !fte || extra===null)return null;
    const target=hourly*annualHours(year)*fte/100/12;
    const social=0.0976+0.015+0.0245;
    const afterSocial=Math.max(target/0.91,(target-330)/0.79);
    const gross=Math.ceil(Math.max(4806*fte/100,afterSocial/(1-social))*100)/100;
    if((gross*(1-social)-250)*12>120000)return null;
    const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
    const charges=cents([0.0976,0.065,0.0167,0.0245,0.001].reduce((sum,r)=>sum+cents(gross*r),0));
    return {target:cents(target),gross,charges,total:cents(gross+charges+extra)};
  }
  function workerCost(worker,year){
    if(worker.payMode==='hourlyNet')return wageBudget(worker,year)?.total??null;
    if(worker.payMode!=='parts')return value(worker.cost);
    const parts=[worker.grossPay,worker.employerCharges,worker.otherPay].map(value);
    return parts.includes(null)?null:parts.reduce((sum,n)=>sum+n,0);
  }
  function calculate(costs) {
    costs=FC.businessCosts?.withOwnerBudget?.(costs)||costs;
    const s=costs.finance || options(), nominal=annualHours(s.year), gaps=[];
    let hours=0, paidHours=0, payroll=0, overhead=0;
    const categories=new Map(), types={fixed:0,variable:0};
    for(const row of costs.rows){
      if(!row.active || ['job','payroll'].includes(row.allocation)) continue;
      let expense;
      if(row.amountGrossBudget!=null){
        if(row.amountGrossBudget==='')continue;
        expense=value(row.amountGrossBudget);
      }else{
        if(row.amountNet==='')continue;
        const net=value(row.amountNet), vat=percent(row.vatRate), deductible=percent(row.deductible);
        expense=net===null || vat===null || (vat>0 && deductible===null)?null:net*(1+vat/100*(1-(deductible||0)/100));
      }
      if(expense===null){gaps.push('VAT lub kwota: '+row.name);continue;}
      const monthly=expense/periods[row.billingPeriod];
      types[row.costType==='variable'?'variable':'fixed']+=monthly;
      overhead+=monthly;categories.set(row.category,(categories.get(row.category)||0)+monthly);
    }
    if(!s.overheadConfirmed) gaps.push('potwierdzenie kosztów firmy i składek właściciela');
    if(!s.workers.length || !nominal) gaps.push('zespół i rok');
    for(const w of s.workers){
      const cost=workerCost(w,s.year), capacity=workerHours(w,nominal);
      if(cost===null || capacity===null)gaps.push(w.name||'dane pracownika');
      if(nominal && percent(w.fte)!==null)paidHours+=nominal*percent(w.fte)/100/12;
      if(capacity!==null)hours+=capacity;
      if(cost!==null)payroll+=cost;
    }
    if(hours<=0) gaps.push('produktywne godziny');
    const labor=gaps.length?null:payroll/hours, shared=gaps.length?null:overhead/hours;
    const floor=labor===null?null:labor+shared, goal=percent(s.margin), vat=percent(s.vat);
    const target=floor===null||goal===null||goal>=100||vat===null?null:floor/(1-goal/100)*(1+vat/100);
    return {hours,paidHours,payroll,overhead,nominal,labor,shared,floor,target,gaps,categories,types};
  }
  function purchase(gross,vat,deduction){
    const g=value(gross), v=percent(vat), d=percent(deduction);
    if(g===0) return 0;
    if(g===null || v===null || (v!==0 && d===null)) return null;
    return g-g*v/(100+v)*(d||0)/100;
  }
  function fromQuote(quote) {
    const schedule=quote.schedule;
    const base=quote.financeBasis||{};
    const setting=key=>Object.hasOwn(base,key)?base[key]:'';
    const buys=[...(quote.lines?.materials||[]),...(quote.lines?.accessories||[])].filter(x=>x.qty>0).map(row=>({
      name:row.name,kind:'material',plan:value(row.purchaseGrossTotal)??'',actual:'',vat:value(row.purchaseVat)??setting('buyVat')??'',deduction:setting('deduction')??''
    }));
    const time=stage=>schedule?.status==='READY' && value(schedule[stage]?.totalMinutes)!==null ? schedule[stage].totalMinutes/60 : '';
    return {id:quote.id,name:quote.commercial?.versionName||quote.id,investorId:quote.investor?.id||'',rooms:quote.scope?.selectedRooms||[],
      gross:quote.totals?.grand??'', vat:setting('vat'), labor:base.labor??'', shared:base.shared??'', crew:setting('crew'),
      workshop:time('workshop'), assembly:time('assembly'), helper:schedule?(schedule.helperHours??0):'',
      purchases:buys, sales:[], actualSales:[], days:[], actualWorkshop:'', workshopConfirmed:false, purchasesConfirmed:false,
      revenueConfirmed:false, datesConfirmed:false, planConfirmed:false, type:'', closed:'', actualGross:''};
  }
  // A read-only budget for a quote that lacks confirmed inputs. Never store
  // allowances based on selling prices as purchases in a settlement.
  function planningRates(costs){
    const settings=costs.finance||options(), factory=options(settings.year);
    const example=!settings.workers.length && factory.workers.length>0;
    const workers=example?factory.workers:settings.workers;
    const budget=FC.businessCosts?.withOwnerBudget?.(costs)||costs;
    const rates=calculate({...budget,finance:{...settings,workers,overheadConfirmed:true}});
    return {labor:rates.labor,shared:rates.shared,crew:settings.crew,vat:settings.vat,
      buyVat:settings.buyVat??'',deduction:settings.deduction??'',overheadConfirmed:settings.overheadConfirmed,
      example,hourly:workers.some(w=>w.payMode==='hourlyNet')};
  }
  function previewBudget(quote,costs){
    const job=fromQuote(quote), assumptions=[];
    const frozen=quote.financeBasis?.planning, rates=frozen||planningRates(costs);
    if(rates.example)assumptions.push('Ekipa przykładowa: monter 33 zł/h i pomocnik 29 zł/h na rękę.');
    if(value(job.labor)===null || value(job.shared)===null){
      if(value(job.labor)===null)job.labor=rates.labor;
      if(value(job.shared)===null)job.shared=rates.shared;
      assumptions.push(frozen?'Koszt godziny według budżetu z dnia wyceny.':'Symulacja według bieżących ustawień firmy.');
    }
    if(!rates.overheadConfirmed)assumptions.push('Uwzględniono wpisane koszty firmy. Składki właściciela i kompletność kosztów wymagają potwierdzenia.');
    if(rates.hourly)assumptions.push('Koszt etatów według budżetu stawek na rękę.');
    if(value(job.crew)===null)job.crew=rates.crew;
    if(percent(job.vat)===null){
      job.vat=percent(rates.vat)??23;
      assumptions.push('Założony VAT sprzedaży: '+job.vat+'%.');
    }
    const lines=[...(quote.lines?.materials||[]),...(quote.lines?.accessories||[])].filter(r=>r.qty>0);
    const reserved=[];
    let grossBudget=false;
    for(const [i,row] of job.purchases.entries()){
      if(value(row.plan)===null && value(lines[i].total)>0){
        row.plan=lines[i].total;
        reserved.push(row.name);
      }
      if(percent(row.vat)===null)row.vat=percent(rates.buyVat);
      if(percent(row.deduction)===null)row.deduction=percent(rates.deduction);
      if(percent(row.vat)===null || percent(row.deduction)===null){
        row.deduction=0; row.vat=0; grossBudget=true;
      }
    }
    if(reserved.length)assumptions.push('Rezerwa w wysokości ceny sprzedaży pozycji bez ceny zakupu: '+reserved.join(', ')+'.');
    if(grossBudget)assumptions.push('Zakupy bez kompletu danych VAT policzono w kwocie brutto.');
    assumptions.push('Do rozliczenia pozostają rzeczywiste wydatki, w tym dojazdy i usługi zewnętrzne, oraz podatek dochodowy.');
    return {plan:result({...job,planConfirmed:true}),assumptions};
  }
  function result(job,actual=false) {
    const gaps=[], get=(x,label)=>{const n=value(x);if(n===null)gaps.push(label);return n??0;};
    const gross=get(actual && job.actualGross!==''?job.actualGross:job.gross,'przychód');
    let revenue=0;
    const sales=actual&&job.actualSales?.length?job.actualSales:job.sales;
    if(sales.length){
      let sum=0;
      for(const row of sales){const g=get(row.gross,'sprzedaż brutto'),v=percent(row.vat);if(v===null)gaps.push('VAT sprzedaży');revenue+=g/(1+(v||0)/100);sum+=g;}
      if(Math.abs(sum-gross)>0.005)gaps.push('podział sprzedaży według VAT');
    }else{
      const vat=percent(job.vat);if(vat===null)gaps.push('VAT sprzedaży');
      revenue=gross/(1+(vat||0)/100);
    }
    if(!job.planConfirmed)gaps.push('potwierdzenie planu zakupów');
    let materials=0,other=0;
    for(const row of job.purchases){
      const amount=purchase(actual&&row.actual!==''?row.actual:row.plan,actual&&value(row.actualVat)!==null?row.actualVat:row.vat,actual&&value(row.actualDeduction)!==null?row.actualDeduction:row.deduction);
      if(amount===null)gaps.push(row.name||'zakup');
      else if(row.kind==='other')other+=amount;else materials+=amount;
    }
    const workshop=get(actual&&job.actualWorkshop!==''?job.actualWorkshop:job.workshop,'czas warsztatu');
    let assembly=0, crewDifference=0;
    const labor=get(job.labor,'koszt zatrudnienia');
    if(actual&&(job.days.length||job.datesConfirmed)){
      const seen=new Set();
      for(const day of job.days){
        const hours=get(day.hours,'godziny montażu'), people=get(day.people,'skład ekipy');
        if(!day.date || seen.has(day.date) || hours<=0 || hours>24 || !Number.isInteger(people) || people<1)gaps.push('dni montażu');
        seen.add(day.date);assembly+=hours*people;
        if(day.team?.length){
          if(day.team.length!==people)gaps.push('liczebność wybranej ekipy');
          const crewHourly=day.team.reduce((sum,w)=>sum+get(w.hourly,'koszt osoby na montażu'),0);
          crewDifference+=hours*(crewHourly-people*labor);
        }
      }
    }else assembly=get(job.assembly,'czas montażu')*get(job.crew,'skład ekipy')+get(job.helper,'czas pomocnika');
    const hours=workshop+assembly, direct=labor*hours+crewDifference, shared=get(job.shared,'koszty firmy')*hours;
    const profit=gaps.length?null:revenue-materials-other-direct-shared;
    const confirmed=actual&&profit!==null&&job.workshopConfirmed&&value(job.actualWorkshop)!==null&&job.frozen&&job.purchasesConfirmed&&job.purchases.every(row=>value(row.actual)!==null)&&job.revenueConfirmed&&job.datesConfirmed&&!!job.closed;
    return {gaps,profit,confirmed,hours,assembly,workshop,revenue,materials,other,direct,shared};
  }
  function monthResult(jobs,month){
    const payroll=value(month.payroll), overhead=value(month.overhead);
    const rows=jobs.filter(j=>j.frozen && j.closed?.slice(0,7)===month.period).map(j=>result(j,true));
    if(!month.complete || payroll===null || overhead===null || rows.some(r=>!r.confirmed))return null;
    return rows.reduce((sum,r)=>sum+r.revenue-r.materials-r.other,0)-payroll-overhead;
  }
  FC.companyFinance={periods,value,percent,options,annualHours,workerHours,wageBudget,workerCost,calculate,purchase,fromQuote,planningRates,previewBudget,result,monthResult};
})();
