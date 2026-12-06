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
    return {year, crew:2, margin:'', vat:23, buyVat:23, deduction:'', overheadConfirmed:false, workers};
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
    let hours=0, paidHours=0, payroll=0, overhead=0, overheadGross=0, overheadDeduction=0, unconfiguredVAT=false;
    const categories=new Map(), types={fixed:0,variable:0};
    for(const row of costs.rows){
      if(!row.active || ['job','payroll'].includes(row.allocation)) continue;
      if((row.amountGrossBudget??row.amountNet)==='')continue;
      const amounts=FC.businessCosts.costAmounts(row,s);
      if(!amounts){gaps.push('VAT lub kwota: '+row.name);continue;}
      const period=periods[row.billingPeriod]||1, monthly=amounts.expense/period;
      overheadGross+=amounts.gross/period;overheadDeduction+=amounts.deductible/period;
      unconfiguredVAT||=amounts.unconfigured;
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
    const floor=labor===null?null:labor+shared, goal=percent(s.margin), vat=percent(s.vat)??23;
    const target=floor===null||goal===null||goal>=100||vat===null?null:floor/(1-goal/100)*(1+vat/100);
    return {hours,paidHours,payroll,overhead,overheadGross,overheadDeduction,unconfiguredVAT,nominal,labor,shared,floor,target,gaps,categories,types};
  }
  function purchase(gross,vat,deduction){
    const g=value(gross), v=percent(vat), d=percent(deduction);
    if(g===0) return 0;
    if(g===null || v===null || (v!==0 && d===null)) return null;
    return g-g*v/(100+v)*(d||0)/100;
  }
  function rateBudget(costs,configured=calculate(costs)){
    const settings=costs.finance||options();
    const estimate=configured.floor===null&&!settings.overheadConfirmed
      ?calculate({...costs,finance:{...settings,overheadConfirmed:true}}):configured;
    return {...estimate,estimated:!settings.overheadConfirmed||configured.unconfiguredVAT};
  }
  function purchaseLines(quote){
    const lines=quote.lines||{};
    const goods=[...(lines.materials||[]),...(lines.accessories||[])].filter(row=>row.qty>0);
    const direct=['agdServices','quoteRates','project','carrying'].flatMap(key=>lines[key]||[])
      .filter(row=>row.qty>0&&value(row.purchaseGrossTotal)!==null);
    return [...goods.map(row=>({row,kind:'material'})),...direct.map(row=>({row,kind:'other'}))];
  }
  function fromQuote(quote) {
    const schedule=quote.schedule;
    const base=quote.financeBasis||{};
    const setting=key=>Object.hasOwn(base,key)?base[key]:'';
    const buys=purchaseLines(quote).map(({row,kind})=>({
      name:row.name,kind,plan:value(row.purchaseGrossTotal)??'',actual:'',vat:value(row.purchaseVat)??setting('buyVat')??'',deduction:setting('deduction')??''
    }));
    const time=stage=>schedule?.status==='READY' && value(schedule[stage]?.totalMinutes)!==null ? schedule[stage].totalMinutes/60 : '';
    return {id:quote.id,name:quote.commercial?.versionName||quote.id,investorId:quote.investor?.id||'',rooms:quote.scope?.selectedRooms||[],
      gross:quote.totals?.grand??'', vat:setting('vat'), labor:base.labor??'', shared:base.shared??'', crew:setting('crew'),
      workshop:time('workshop'), assembly:time('assembly'), helper:schedule?(schedule.helperHours??0):'',
      purchases:buys, sales:[], actualSales:[], days:[], actualWorkshop:'', workshopConfirmed:false, purchasesConfirmed:false,
      revenueConfirmed:false, datesConfirmed:false, planConfirmed:false, type:'', closed:'', actualGross:''};
  }
  function planningRates(costs){
    const settings=costs.finance||options(), factory=options(settings.year);
    const example=!settings.workers.length && factory.workers.length>0;
    const workers=example?factory.workers:settings.workers;
    const budget=FC.businessCosts?.withOwnerBudget?.(costs)||costs;
    const rates=calculate({...budget,finance:{...settings,workers,overheadConfirmed:true}});
    return {labor:rates.labor,shared:rates.shared,crew:settings.crew,vat:settings.vat,
      buyVat:percent(settings.buyVat)??23,deduction:settings.deduction??'',overheadConfirmed:settings.overheadConfirmed,
      example,hourly:workers.some(w=>w.payMode==='hourlyNet')};
  }
  function previewBudget(quote,costs){
    const job=fromQuote(quote), assumptions=[];
    const frozen=quote.financeBasis?.planning, rates=frozen||planningRates(costs);
    if(rates.example)assumptions.push('Ekipa przykładowa: monter 33 zł/h i pomocnik 29 zł/h na rękę.');
    if(value(job.labor)===null || value(job.shared)===null){
      if(value(job.labor)===null)job.labor=rates.labor??'';
      if(value(job.shared)===null)job.shared=rates.shared??'';
      assumptions.push(frozen?'Koszt godziny według budżetu z dnia wyceny.':'Symulacja według bieżących ustawień firmy.');
    }
    if(!rates.overheadConfirmed)assumptions.push('Uwzględniono wpisane koszty firmy. Składki właściciela i kompletność kosztów wymagają potwierdzenia.');
    if(rates.hourly)assumptions.push('Koszt etatów według budżetu stawek na rękę.');
    if(value(job.crew)===null)job.crew=rates.crew??'';
    if(percent(job.vat)===null){
      job.vat=percent(rates.vat)??23;
      assumptions.push('Założony VAT sprzedaży: '+job.vat+'%.');
    }
    const lines=purchaseLines(quote);
    const reserved=[];
    let grossBudget=false;
    for(const [i,row] of job.purchases.entries()){
      row.id='purchase-'+(i+1);
      row.source='quote';
      row.vat=percent(row.vat)??percent(rates.buyVat)??23;
      const deduction=percent(row.deduction)??percent(rates.deduction);
      row.deduction=deduction??'';
      if(value(row.plan)===null&&value(lines[i].row.total)!==null){
        row.plan=lines[i].row.total;row.source='reserve';reserved.push(row.name);
      }else if(row.vat>0&&deduction===null&&value(row.plan)>0)grossBudget=true;
    }
    if(reserved.length)assumptions.push('Rezerwa w wysokości ceny sprzedaży pozycji bez ceny zakupu: '+reserved.join(', ')+'.');
    if(grossBudget)assumptions.push('Zakupy bez kompletu danych VAT policzono w kwocie brutto.');
    assumptions.push('Do rozliczenia pozostają rzeczywiste wydatki, w tym dojazdy i usługi zewnętrzne, oraz podatek dochodowy.');
    job.basisVersion=1;job.planConfirmed=true;job.assumptions=assumptions;
    job.purchaseDeduction=percent(rates.deduction)??'';
    job.frozen=quote.meta?.selectedByClient===true&&!quote.meta?.preliminary;
    return {job,plan:result(job),assumptions};
  }
  function prepareJob(quote,costs,existing){
    if(existing?.basisVersion||existing?.frozen)return existing;
    const {job}=previewBudget(quote,costs);
    if(!existing)return job;
    for(const key of ['gross','vat','labor','shared','crew','workshop','assembly','helper']){
      if(value(existing[key])!==null)job[key]=existing[key];
    }
    const existingRows=existing.purchases||[];
    const purchases=existingRows.map(row=>{
      const matches=job.purchases.filter(p=>p.name===row.name&&p.kind===row.kind);
      if(matches.length!==1||existingRows.filter(p=>p.name===row.name&&p.kind===row.kind).length!==1)return {...row};
      const {id,source,plan,vat,deduction}=matches[0];
      return {...row,id:row.id||id,source:row.source||(value(row.plan)===null?source:'manual'),
        plan:value(row.plan)??plan,vat:percent(row.vat)??vat,deduction:percent(row.deduction)??deduction};
    });
    const assigned=new Set(purchases.map(p=>p.id).filter(Boolean));
    let next=1;
    for(const row of purchases)if(!row.id){
      while(assigned.has('legacy-'+next))next++;
      row.id='legacy-'+next++;assigned.add(row.id);
    }
    // Keep prior manual additions and removals.
    return {...existing,...job,frozen:existing.frozen===true,purchases,
      ...Object.fromEntries(['sales','actualSales','days','actualWorkshop','workshopConfirmed','purchasesConfirmed',
        'revenueConfirmed','datesConfirmed','type','closed','actualGross'].map(key=>[key,existing[key]??job[key]]))};
  }
  function invoiceCoverage(job){
    const rows=new Map(job.purchases.filter(row=>row.id).map(row=>[row.id,row]));
    const covered=new Set(),invoices=[],gaps=[];
    for(const invoice of job.invoices||[]){
      if(value(invoice.gross)===null){
        if(invoice.gross!=null&&invoice.gross!=='')gaps.push('Kwota faktury: '+invoice.name);
        continue;
      }
      const ids=invoice.rows, items=ids.map(id=>rows.get(id));
      if(!items.length||new Set(ids).size!==ids.length||items.some((row,i)=>!row||row.extra||covered.has(ids[i])||
        row.kind!==items[0]?.kind||value(row.actual)!==null)){
        gaps.push('Sprawdź pozycje zastępowane przez fakturę: '+invoice.name);continue;
      }
      ids.forEach(id=>covered.add(id));
      invoices.push({...invoice,kind:items[0].kind});
    }
    return {covered,invoices,gaps};
  }
  function result(job,actual=false) {
    const gaps=[], get=(x,label)=>{const n=value(x);if(n===null)gaps.push(label);return n??0;};
    const has=(input)=>input!=null&&String(input).trim()!=='';
    const actualRevenue=actual&&has(job.actualGross);
    const gross=get(actualRevenue?job.actualGross:job.gross,'przychód');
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
    if(!job.planConfirmed&&!job.basisVersion)gaps.push('potwierdzenie planu zakupów');
    const coverage=actual?invoiceCoverage(job):{covered:new Set(),invoices:[],gaps:[]};
    gaps.push(...coverage.gaps);
    let materials=0,other=0,purchaseVAT=0,actualPurchases=coverage.covered.size,plannedPurchases=0,reservePurchases=0,estimatedTax=false;
    function addPurchase(gross,vat,deduction,kind,name){
      const amount=purchase(gross,vat,deduction);
      if(amount===null)gaps.push(name||'zakup');
      else{
        if(kind==='other')other+=amount;else materials+=amount;
        purchaseVAT+=value(gross)-amount;
      }
    }
    for(const row of job.purchases){
      if(coverage.covered.has(row.id)||row.extra&&!actual)continue;
      const useActual=actual&&has(row.actual);
      const reserve=!useActual&&row.source==='reserve';
      const gross=useActual?row.actual:row.plan;
      const vat=(useActual?percent(row.actualVat):null)??percent(row.vat)??(job.basisVersion?23:null);
      const deduction=(useActual?percent(row.actualDeduction):null)??percent(row.deduction)??percent(job.purchaseDeduction);
      if(reserve){reservePurchases++;plannedPurchases++;addPurchase(gross,0,0,row.kind,row.name);continue;}
      if(useActual)actualPurchases++;else if(!row.extra)plannedPurchases++;
      if(job.basisVersion&&value(gross)>0&&vat>0&&deduction===null)estimatedTax=true;
      addPurchase(gross,vat,deduction??(job.basisVersion?0:null),row.kind,row.name);
    }
    for(const invoice of coverage.invoices){
      const vat=percent(invoice.vat)??23, deduction=percent(invoice.deduction)??percent(job.purchaseDeduction);
      if(value(invoice.gross)>0&&vat>0&&deduction===null)estimatedTax=true;
      addPurchase(invoice.gross,vat,deduction??0,invoice.kind,invoice.name);
    }
    const actualWorkshop=actual&&has(job.actualWorkshop);
    const workshop=get(actualWorkshop?job.actualWorkshop:job.workshop,'czas warsztatu');
    const actualAssembly=actual&&(job.datesConfirmed||Boolean(job.days.length&&(job.closed||!job.basisVersion)));
    let assembly=0, crewDifference=0;
    const labor=get(job.labor,'koszt zatrudnienia');
    if(actualAssembly){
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
    const confirmed=actual&&profit!==null&&job.frozen&&!!job.closed&&(
      actualWorkshop&&actualAssembly&&plannedPurchases===0&&!estimatedTax&&(job.revenueConfirmed||actualRevenue));
    return {gaps,profit,confirmed,hours,assembly,workshop,revenue,gross,salesVAT:gross-revenue,materials,other,direct,shared,purchaseVAT,
      actualPurchases,plannedPurchases,reservePurchases,actualWorkshop,actualAssembly,actualRevenue,estimatedTax};
  }
  function monthSummary(jobs,month){
    if(!/^\d{4}-\d{2}$/.test(month.period))return null;
    const payroll=value(month.payroll), overhead=value(month.overhead);
    const rows=jobs.filter(j=>j.frozen && j.closed?.slice(0,7)===month.period).map(j=>result(j,true));
    if(payroll===null || overhead===null || rows.some(r=>r.profit===null))return null;
    return {profit:rows.reduce((sum,r)=>sum+r.revenue-r.materials-r.other,0)-payroll-overhead,
      confirmed:month.complete&&rows.every(r=>r.confirmed)};
  }
  function monthResult(jobs,month){
    const report=monthSummary(jobs,month);
    return report?.confirmed?report.profit:null;
  }
  FC.companyFinance={periods,value,percent,options,annualHours,workerHours,wageBudget,workerCost,calculate,rateBudget,purchase,fromQuote,planningRates,previewBudget,prepareJob,invoiceCoverage,result,monthSummary,monthResult};
})();
