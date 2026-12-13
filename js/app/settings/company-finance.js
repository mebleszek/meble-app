(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const periods = {monthly:1, quarterly:3, halfYear:6, yearly:12};
  const isMonth=period=>/^\d{4}-(0[1-9]|1[0-2])$/.test(period);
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
      id:i===0?'staff-monter':'staff-pomocnik', name, payMode:'hourlyNet', netHourly:i===0?'33':'29', otherPay:'0',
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
  const defaultPayroll2026=Object.freeze({
    minimum:4806,employeeSocial:13.71,health:9,tax:12,taxCredit:300,taxExpense:250,taxLimit:120000,employer:20.48,
  });
  function wageParameters(settings,year=settings.year){
    return settings.payrollParameters?.find(row=>row.year===year)||(year===2026?defaultPayroll2026:null);
  }
  // Continuous monthly PIT estimate, one job, first tax band, no PPK or relief.
  function wageBudget(w,year,settings={}){
    const hourly=value(w.netHourly),fte=percent(w.fte),extra=value(w.otherPay);
    const nominal=annualHours(year),p=wageParameters(settings,year);
    if(!nominal||!p||!hourly||!fte||extra===null||Object.keys(defaultPayroll2026).some(k=>value(p[k])===null))return null;
    if([p.health,p.tax,p.employeeSocial,p.employer].some(rate=>percent(rate)===null))return null;
    const social=p.employeeSocial/100,health=p.health/100,tax=p.tax/100;
    if(social>=1||health+tax>=1)return null;
    const target=hourly*nominal*fte/100/12;
    const afterSocial=Math.max(target/(1-health),(target-p.taxCredit-p.taxExpense*tax)/(1-health-tax));
    const gross=Math.ceil(Math.max(p.minimum*fte/100,afterSocial/(1-social))*100)/100;
    if((gross*(1-social)-p.taxExpense)*12>p.taxLimit)return null;
    const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
    const charges=p===defaultPayroll2026?cents([0.0976,0.065,0.0167,0.0245,0.001].reduce((sum,r)=>sum+cents(gross*r),0)):cents(gross*p.employer/100);
    return {target:cents(target),gross,charges,total:cents(gross+charges+extra)};
  }
  function workerCost(worker,year,settings){
    if(worker.employment==='external')return null;
    if(worker.payMode==='hourlyNet')return wageBudget(worker,year,settings)?.total??null;
    if(worker.payMode!=='parts')return value(worker.cost);
    const parts=[worker.grossPay,worker.employerCharges,worker.otherPay].map(value);
    return parts.includes(null)?null:parts.reduce((sum,n)=>sum+n,0);
  }
  function workersWithIds(workers){
    const used=new Set(workers.map(w=>w.id).filter(Boolean));
    let next=1;
    return workers.map(w=>{
      if(w.id)return w;
      while(used.has('staff-'+next))next++;
      const id='staff-'+next++;
      used.add(id);
      return {...w,id};
    });
  }
  function crewFor(settings,code){
    const assignment=settings.rateCrews?.find(row=>row.rateId===code);
    if(!assignment)return null;
    const workers=new Map(workersWithIds(settings.workers).map(w=>[w.id,w]));
    return assignment.workerIds.map(id=>workers.get(id));
  }
  function personRate(worker,year,settings){
    if(!worker)return null;
    const external=worker.employment==='external';
    const hours=external?1:workerHours(worker,annualHours(year));
    const cost=external?value(worker.hourlyCost):workerCost(worker,year,settings);
    return hours>0&&cost!==null?{name:worker.name,hourly:cost/hours,...(worker.id?{id:worker.id}:{}),...(external?{external:true}:{})}:null;
  }
  function staffForMonth(settings,period){
    if(!settings.staffPeriods?.length)return settings;
    const dated=settings.staffPeriods.filter(row=>row.period<=(period??FC.businessCosts.currentMonth())).sort((a,b)=>b.period.localeCompare(a.period))[0];
    return dated?{...settings,workers:dated.workers,rateCrews:dated.rateCrews,crew:dated.crew}:settings;
  }
  function calculate(costs,period) {
    costs=FC.businessCosts?.withOwnerBudget?.(costs)||costs;
    const s=staffForMonth(costs.finance||options(),period), nominal=annualHours(s.year), gaps=[];
    let hours=0, paidHours=0, payroll=0, overhead=0, overheadGross=0, overheadDeduction=0, unconfiguredVAT=false;
    const categories=new Map(), types={fixed:0,variable:0};
    const rolling=FC.businessCosts?.consumableMonths?.(period)||[];
    for(const row of FC.businessCosts?.rowsForMonth?.(costs.rows,period)||costs.rows){
      const consumable=row.rollup==='consumables';
      if(!row.active||['job','payroll','vehicle'].includes(row.allocation)||(consumable?!rolling.includes(row.month):row.billingPeriod==='once'))continue;
      if((row.amountGrossBudget??row.amountNet)==='')continue;
      const amounts=FC.businessCosts.costAmounts(row,s);
      if(!amounts){gaps.push('VAT lub kwota: '+row.name);continue;}
      const period=consumable?rolling.length:(periods[row.billingPeriod]||1), monthly=amounts.expense/period;
      overheadGross+=amounts.gross/period;overheadDeduction+=amounts.deductible/period;
      unconfiguredVAT||=amounts.unconfigured;
      types[row.costType==='variable'?'variable':'fixed']+=monthly;
      overhead+=monthly;categories.set(row.category,(categories.get(row.category)||0)+monthly);
    }
    const equipmentRates=Object.create(null),equipmentAssigned=Object.create(null);
    for(const row of costs.equipment||[]){
      if(!row.owned)continue;
      const amounts=FC.businessCosts.equipmentAmounts(row,s,period);
      if(!amounts){gaps.push('Wyposażenie: '+row.name);continue;}
      const group='Maszyny i narzędzia';
      overhead+=amounts.expense;overheadGross+=amounts.gross;overheadDeduction+=amounts.deductible;
      types.fixed+=amounts.expense;unconfiguredVAT||=amounts.unconfigured;
      categories.set(group,(categories.get(group)||0)+amounts.expense);
      const predicted=value(row.rateHours);
      if(row.rateId&&predicted>0){
        equipmentAssigned[row.rateId]=(equipmentAssigned[row.rateId]||0)+amounts.expense;
        equipmentRates[row.rateId]=(equipmentRates[row.rateId]||0)+amounts.expense/predicted;
      }
    }
    if(!s.overheadConfirmed) gaps.push('potwierdzenie kosztów firmy i składek właściciela');
    const employees=s.workers.filter(w=>w.employment!=='external');
    if(!employees.length || !nominal) gaps.push('zespół i rok');
    for(const w of employees){
      const cost=workerCost(w,s.year,s), capacity=workerHours(w,nominal);
      if(cost===null || capacity===null)gaps.push(w.name||'dane pracownika');
      if(nominal && percent(w.fte)!==null)paidHours+=nominal*percent(w.fte)/100/12;
      if(capacity!==null)hours+=capacity;
      if(cost!==null)payroll+=cost;
    }
    if(hours<=0) gaps.push('produktywne godziny');
    const labor=gaps.length?null:payroll/hours, shared=gaps.length?null:overhead/hours;
    const floor=labor===null?null:labor+shared, goal=percent(s.margin), vat=percent(s.vat)??23;
    const target=floor===null||goal===null||goal>=100||vat===null?null:floor/(1-goal/100)*(1+vat/100);
    return {hours,paidHours,payroll,overhead,overheadGross,overheadDeduction,unconfiguredVAT,nominal,labor,shared,floor,target,gaps,categories,types,
      equipmentRates,equipmentAssigned:Object.values(equipmentAssigned).reduce((sum,cost)=>sum+cost,0)};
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
  function profileBudget(settings,estimate,code){
    const crew=crewFor(settings,code);
    const count=code==='specialist_cutting'?2:code==='assembly'?value(settings.crew):1;
    const people=crew?.map(w=>personRate(w,settings.year,settings));
    const assigned=people!=null;
    const team=people?.length&&people.every(Boolean)?people:null;
    const external=team?.filter(w=>w.external).length??0;
    const size=assigned?(team?.length??0):count;
    const internal=assigned?size-external:size;
    const hourly=assigned?(team?team.reduce((sum,w)=>sum+w.hourly,0):null):
      estimate.labor===null||code==='helper'||!size||!['workshop','assembly','specialist','specialist_cutting'].includes(code)?null:estimate.labor*size;
    const common=estimate.shared===null?null:estimate.shared-(estimate.equipmentAssigned||0)/(estimate.hours||1);
    const shared=internal===0?0:common===null?null:common*internal+(estimate.equipmentRates?.[code]||0);
    const cost=hourly===null||shared===null?null:hourly+shared;
    const vat=1+(percent(settings.vat)??23)/100, margin=percent(settings.margin);
    return {assigned,team,size,internal,external,hourly,
      externalHourly:team?.filter(w=>w.external).reduce((sum,w)=>sum+w.hourly,0)??0,
      floor:cost===null?null:cost*vat,target:cost===null||margin===null||margin>=100?null:cost*vat/(1-margin/100)};
  }
  function purchaseLines(quote){
    const lines=quote.lines||{};
    const goods=[...(lines.materials||[]),...(lines.accessories||[])].filter(row=>row.qty>0);
    const direct=['agdServices','quoteRates','project','carrying'].flatMap(key=>lines[key]||[])
      .filter(row=>(row.qty>0||row.sourceType==='supplier-delivery'&&value(row.purchaseGrossTotal)!==null)&&
        (value(row.purchaseGrossTotal)!==null||row.sourceType==='supplier-delivery'||
          ['realization_supplier_cut','realization_supplier_hdf'].includes(row.laborDefinitionId||row.sourceId)));
    return [...goods.map(row=>({row,kind:'material'})),...direct.map(row=>({row,kind:'other'}))];
  }
  function fromQuote(quote) {
    const schedule=quote.schedule;
    const base=quote.financeBasis||{};
    const setting=key=>Object.hasOwn(base,key)?base[key]:'';
    const buys=purchaseLines(quote).map(({row,kind})=>{
      const economic=value(row.purchaseEconomicTotal);
      const gross=value(row.purchaseGrossTotal);
      const quantity=value(row.purchaseQuantity??row.qty),unit=row.purchaseUnit||row.unit;
      return {name:row.name,kind,plan:gross??'',actual:'',
        ...(quantity>0&&unit?{quantity,unit,sku:row.sku||row.symbol||''}:{}),
        ...(row.catalogId?{catalogId:row.catalogId}:{}),...(row.stockIds?.length?{stockIds:row.stockIds}:{}),...(row.stockSuggestion?{stockSuggestion:{...row.stockSuggestion}}:{}),
        ...(economic!==null&&gross!==null&&economic<=gross?{planEconomic:economic}:{}),
        ...(row.purchaseEstimated===true?{estimated:true}:{}),
        vat:value(row.purchaseVat)??setting('buyVat')??'',deduction:setting('deduction')??''};
    });
    const time=stage=>schedule?.status==='READY' && value(schedule[stage]?.totalMinutes)!==null ? schedule[stage].totalMinutes/60 : '';
    return {id:quote.id,name:quote.commercial?.versionName||quote.id,investorId:quote.investor?.id||'',rooms:quote.scope?.selectedRooms||[],
      gross:quote.totals?.grand??'', vat:setting('vat'), labor:base.labor??'', shared:base.shared??'', crew:setting('crew'),
      workshop:time('workshop')===''?'':time('workshop')+(value(schedule.completedMinutes)??0)/60,
      assembly:time('assembly'), helper:schedule?(schedule.helperHours??0):'',
      ...(schedule?.status==='READY'&&schedule.financialStages?.length?{stages:schedule.financialStages.map(row=>({kind:row.kind,group:row.group,hours:row.minutes/60}))}:{}),
      purchases:buys, sales:[], actualSales:[], days:[], actualWorkshop:'', workshopConfirmed:false, purchasesConfirmed:false,
      revenueConfirmed:false, datesConfirmed:false, planConfirmed:false, type:'', closed:'', actualGross:'',actualHelper:''};
  }
  function planningRates(costs){
    const settings=staffForMonth(costs.finance||options()), factory=options(settings.year);
    const example=!settings.workers.length && factory.workers.length>0;
    const workers=example?factory.workers:settings.workers;
    const budget=FC.businessCosts?.withOwnerBudget?.(costs)||costs;
    const rates=calculate({...budget,finance:{...settings,staffPeriods:[],workers,overheadConfirmed:true}});
    const profiles=Object.fromEntries([...new Set(['workshop','assembly','helper','specialist_cutting',...(settings.rateCrews||[]).map(row=>row.rateId)])].map(code=>{
      const budget=profileBudget({...settings,workers},rates,code);
      return [code,{assigned:budget.assigned,hourly:budget.hourly,size:budget.size,internal:budget.internal,externalHourly:budget.externalHourly,team:budget.team}];
    }));
    return {labor:rates.labor,shared:rates.shared,crew:settings.crew,vat:settings.vat,profiles,
      buyVat:percent(settings.buyVat)??23,deduction:settings.deduction??'',overheadConfirmed:settings.overheadConfirmed,
      example,hourly:workers.some(w=>w.payMode==='hourlyNet')};
  }
  function workBasis(quote,profiles){
    if(!profiles)return null;
    const schedule=quote.schedule;
    const workshop=profiles.workshop, assembly=profiles.assembly, helper=profiles.helper;
    const patch={};
    if(workshop?.assigned){
      patch.workshopSize=workshop.size;
      patch.workshopHourly=workshop.hourly??'';
      patch.workshopInternal=workshop.internal;
      patch.workshopExternalHourly=workshop.externalHourly;
    }
    const segments=(schedule?.profileMinutes||[]).flatMap(({stage,code,minutes})=>{
      const crew=Object.hasOwn(profiles,code)?profiles[code]:null;
      return code!==stage&&minutes>0&&(crew?.assigned||code==='specialist_cutting'&&crew)
        ? [{stage,time:minutes/60,size:crew.size,internal:crew.internal,hourly:crew.hourly??'',externalHourly:crew.externalHourly}]
        : [];
    });
    if(segments.length)patch.segments=segments;
    if(assembly?.assigned){
      patch.assemblySize=assembly.size;
      patch.assemblyHourly=assembly.hourly??'';
      patch.assemblyInternal=assembly.internal;
      patch.assemblyExternalHourly=assembly.externalHourly;
      if(assembly.team)patch.assemblyTeam=assembly.team;
    }
    if(helper?.assigned){
      patch.helperHourly=helper.hourly??'';
      patch.helperExternalHourly=helper.externalHourly;
      patch.helperSize=helper.size;
      patch.helperInternal=helper.internal;
    }else if(value(schedule?.helperHours)>0){
      const reserve=value(schedule.rates?.helper);
      patch.helperHourly=reserve??'';
      patch.helperExternalHourly=reserve??0;
      patch.helperSize=1;
      patch.helperInternal=0;
    }
    return Object.keys(patch).length?patch:null;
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
    // Historical snapshots without rate profiles keep their original assumptions.
    const work=workBasis(quote,quote.financeBasis||quote.id?frozen?.profiles:rates.profiles);
    if(work){
      job.workBasis=work;
      if(work.helperSize&&!rates.profiles?.helper?.assigned)assumptions.push(
        'Koszt pomocy dorywczej oszacowano według kwoty brutto z wyceny. Dokładny koszt można ustawić w składzie stawki pomocnika.');
    }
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
      }else if(row.planEconomic==null&&row.vat>0&&deduction===null&&value(row.plan)>0)grossBudget=true;
    }
    if(reserved.length)assumptions.push('Rezerwa w wysokości ceny sprzedaży pozycji bez ceny zakupu: '+reserved.join(', ')+'.');
    if(job.purchases.some(row=>row.estimated))assumptions.push('Pozycje z ceną referencyjną: '+job.purchases.filter(row=>row.estimated).map(row=>row.name).join(', ')+'.');
    if(grossBudget)assumptions.push('Zakupy bez kompletu danych VAT policzono w kwocie brutto.');
    assumptions.push('Do rozliczenia pozostają rzeczywiste wydatki, w tym dojazdy i usługi zewnętrzne, oraz podatek dochodowy.');
    job.basisVersion=1;job.planConfirmed=true;job.assumptions=assumptions;
    job.purchaseDeduction=percent(rates.deduction)??'';
    job.frozen=quote.meta?.selectedByClient===true&&!quote.meta?.preliminary;
    return {job,plan:result(job),assumptions};
  }
  function prepareJob(quote,costs,existing){
    if(existing?.basisVersion||existing?.frozen){
      const planned=fromQuote(quote).purchases;
      const updated=existing.purchases.map(row=>{
        const matches=planned.filter(p=>p.name===row.name&&p.kind===row.kind);
        const p=matches[0];
        return row.id&&!row.quantity&&matches.length===1&&p.quantity>0&&value(p.plan)===value(row.plan)
          ?{...row,quantity:p.quantity,unit:p.unit,sku:p.sku,...(p.catalogId?{catalogId:p.catalogId}:{})}:row;
      });
      return updated.some((row,i)=>row!==existing.purchases[i])?{...existing,purchases:updated}:existing;
    }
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
      ...Object.fromEntries(['sales','actualSales','days','actualWorkshop','actualHelper','workshopConfirmed','purchasesConfirmed',
        'revenueConfirmed','datesConfirmed','type','closed','actualGross'].map(key=>[key,existing[key]??job[key]])),
      ...(existing.assemblyNotPerformed!==undefined?{assemblyNotPerformed:existing.assemblyNotPerformed}:{})};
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
        row.kind!==items[0]?.kind||value(row.actual)!==null||row.importedLots?.length||row.stockLots?.length)){
        gaps.push('Sprawdź pozycje zastępowane przez fakturę: '+invoice.name);continue;
      }
      ids.forEach(id=>covered.add(id));
      invoices.push({...invoice,kind:items[0].kind});
    }
    return {covered,invoices,gaps};
  }
  function laborResult(job,actual,get,has){
    const basis=job.workBasis||{};
    const labor=get(job.labor,'koszt zatrudnienia');
    let hours=0, sharedHours=0, direct=0, external=0;
    function add(time,size,internal,hourly,externalHourly,label){
      if(time===0)return;
      hours+=time*size;
      sharedHours+=time*internal;
      direct+=time*get(hourly,label);
      external+=time*externalHourly;
    }
    const actualWorkshop=actual&&has(job.actualWorkshop);
    function addSegments(stage,time,size,internal,hourly,externalHourly,label){
      for(const row of basis.segments||[]){
        if(row.stage!==stage)continue;
        const segment=Math.min(time,row.time);
        add(segment,row.size,row.internal,row.hourly,row.externalHourly,label);
        time-=segment;
      }
      add(time,size,internal,hourly,externalHourly,label);
    }
    const workshopTime=actualWorkshop?(value(job.workshop)??0):get(job.workshop,'czas warsztatu');
    const workshopSize=basis.workshopSize??1;
    addSegments('workshop',workshopTime,workshopSize,basis.workshopInternal??1,basis.workshopHourly??labor,basis.workshopExternalHourly??0,'koszt ekipy warsztatowej');
    if(actualWorkshop){
      const time=get(job.actualWorkshop,'czas warsztatu');
      const ratio=hours>0?time/hours:0;
      sharedHours=hours>0?sharedHours*ratio:time;
      direct=hours>0?direct*ratio:time*labor;
      external*=ratio;
      hours=time;
    }
    let workshop=hours;
    const days=job.days||[];
    const skippedAssembly=actual&&job.assemblyNotPerformed===true&&!days.length;
    const actualAssembly=actual&&(skippedAssembly||Boolean(days.length&&(job.datesConfirmed||job.closed||!job.basisVersion)));
    if(actualAssembly&&!skippedAssembly){
      const seen=new Set();
      for(const day of days){
        const time=get(day.hours,'godziny montażu'), people=get(day.people,'skład ekipy');
        if(!day.date || seen.has(day.date) || time<=0 || time>24 || !Number.isInteger(people) || people<1)get(null,'dni montażu');
        seen.add(day.date);
        const team=day.team?.length?day.team:basis.assemblyTeam?.length===people?basis.assemblyTeam:null;
        if(team){
          if(team.length!==people)get(null,'liczebność wybranej ekipy');
          const outside=team.filter(w=>w.external);
          const teamHourly=team.reduce((sum,w)=>sum+get(w.hourly,'koszt osoby na montażu'),0);
          const outsideHourly=outside.reduce((sum,w)=>sum+(value(w.hourly)??0),0);
          add(time,people,people-outside.length,teamHourly,outsideHourly,'koszt ekipy montażowej');
        }else add(time,people,people,people*labor,0,'koszt ekipy montażowej');
      }
    }else if(!actualAssembly){
      const size=basis.assemblySize??get(job.crew,'skład ekipy');
      addSegments('assembly',get(job.assembly,'czas montażu'),size,basis.assemblyInternal??size,basis.assemblyHourly??labor*size,
        basis.assemblyExternalHourly??0,'koszt ekipy montażowej');
    }
    const actualHelper=actual&&has(job.actualHelper);
    add(get(actualHelper?job.actualHelper:job.helper,'czas pomocnika'),basis.helperSize??1,basis.helperInternal??1,basis.helperHourly??labor,
      basis.helperExternalHourly??0,'koszt dodatkowego pomocnika');
    let stagesMeasured=0;
    if(actual&&job.separateStages)for(const row of job.stages||[]){
      const shop=row.group==='workshop',groupMeasured=shop?actualWorkshop:actualAssembly;
      const size=shop?basis.workshopSize??1:basis.assemblySize??(value(job.crew)||1);
      const internal=shop?basis.workshopInternal??size:basis.assemblyInternal??size;
      const hourly=shop?basis.workshopHourly??labor*size:basis.assemblyHourly??labor*size;
      const outside=shop?basis.workshopExternalHourly??0:basis.assemblyExternalHourly??0;
      const measured=has(row.actual), span=measured?get(row.actual,'czas etapu'):row.hours;
      const people=measured&&has(row.actualPeople)?get(row.actualPeople,'skład ekipy etapu'):size;
      const cost=measured&&has(row.actualCost)?get(row.actualCost,'koszt wykonania etapu'):null;
      if(measured)stagesMeasured++;
      if(!groupMeasured&&measured)add(-row.hours,size,internal,hourly,outside,'koszt planowanego etapu');
      if(groupMeasured||measured){
        const allExternal=measured&&row.external===true&&cost!==null;
        const included=allExternal?0:Math.min(internal,people);
        add(span,people,included,cost!==null&&span>0?cost/span:hourly*people/size,
          cost!==null&&span>0?cost/span*(allExternal?1:hourly>0?outside/hourly:0):outside*people/size,'koszt etapu');
      }
      if(shop)workshop+=(groupMeasured||measured?span*people:0)-(measured&&!groupMeasured?row.hours*size:0);
    }
    return {hours,workshop,assembly:hours-workshop,direct,external,shared:get(job.shared,'koszty firmy')*sharedHours,
      actualWorkshop,actualAssembly,actualHelper,skippedAssembly,stagesMeasured};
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
      const lots=actual?[...(row.importedLots||[]),...(row.stockLots||[])]:[];
      const useActual=actual&&has(row.actual);
      if(lots.length&&useActual)gaps.push('Zakup rozliczony już z importu: '+row.name);
      const reserve=!useActual&&row.source==='reserve';
      const vat=(useActual?percent(row.actualVat):null)??percent(row.vat)??(job.basisVersion?23:null);
      const deduction=(useActual?percent(row.actualDeduction):null)??percent(row.deduction)??percent(job.purchaseDeduction);
      const remaining=lots.length?1-lots.reduce((sum,lot)=>sum+lot.quantity,0)/(value(row.quantity)||0):1;
      if(lots.length){
        if(!Number.isFinite(remaining)||remaining < -1e-8)gaps.push('Ilość po imporcie: '+row.name);
        for(const lot of lots){
          if(Number.isFinite(lot.economic)){
            if(row.kind==='other')other+=lot.economic;else materials+=lot.economic;
            if(lot.estimated)plannedPurchases++;
            continue;
          }
          if(lot.gross>0&&lot.vat>0&&deduction===null)estimatedTax=true;
          addPurchase(lot.gross,lot.vat,deduction??0,row.kind,row.name);
        }
        actualPurchases++;
        if(remaining<=1e-8)continue;
      }
      const amount=value(useActual?row.actual:row.plan);
      const gross=amount===null?'':amount*remaining;
      if(reserve){reservePurchases++;plannedPurchases++;addPurchase(gross,0,0,row.kind,row.name);continue;}
      const planEconomic=value(row.planEconomic);
      const economic=useActual||planEconomic===null?null:planEconomic*remaining;
      if(economic!==null&&value(gross)!==null&&economic<=value(gross)){
        plannedPurchases++;
        if(row.kind==='other')other+=economic;else materials+=economic;
        purchaseVAT+=value(gross)-economic;
        continue;
      }
      if(useActual)actualPurchases++;else if(!row.extra)plannedPurchases++;
      if(job.basisVersion&&value(gross)>0&&vat>0&&deduction===null)estimatedTax=true;
      addPurchase(gross,vat,deduction??(job.basisVersion?0:null),row.kind,row.name);
    }
    for(const invoice of coverage.invoices){
      const vat=percent(invoice.vat)??23, deduction=percent(invoice.deduction)??percent(job.purchaseDeduction);
      if(value(invoice.gross)>0&&vat>0&&deduction===null)estimatedTax=true;
      addPurchase(invoice.gross,vat,deduction??0,invoice.kind,invoice.name);
    }
    const work=laborResult(job,actual,get,has);
    const {direct,shared,actualWorkshop,actualAssembly}=work;
    const profit=gaps.length?null:revenue-materials-other-direct-shared;
    const confirmed=actual&&profit!==null&&job.frozen&&!!job.closed&&(!job.separateStages||work.stagesMeasured===(job.stages||[]).length)&&(
      actualWorkshop&&actualAssembly&&(!value(job.helper)||work.actualHelper)&&plannedPurchases===0&&!estimatedTax&&(job.revenueConfirmed||actualRevenue));
    return {gaps,profit,confirmed,...work,revenue,gross,salesVAT:gross-revenue,materials,other,purchaseVAT,
      actualPurchases,plannedPurchases,reservePurchases,actualRevenue,estimatedTax};
  }
  function monthSummary(jobs,month){
    if(!isMonth(month.period))return null;
    const payroll=value(month.payroll), overhead=value(month.overhead);
    const rows=jobs.filter(j=>j.frozen && j.closed?.slice(0,7)===month.period).map(j=>result(j,true));
    if(payroll===null || overhead===null || rows.some(r=>r.profit===null))return null;
    return {profit:rows.reduce((sum,r)=>sum+r.revenue-r.materials-r.other-r.external,0)-payroll-overhead,
      confirmed:month.complete&&rows.every(r=>r.confirmed)};
  }
  function monthResult(jobs,month){
    const report=monthSummary(jobs,month);
    return report?.confirmed?report.profit:null;
  }
  function monthBudget(costs,period){
    const year=Number(period.slice(0,4)), finance={...(costs.finance||options(year)),year};
    const baseline=calculate({...costs,finance},period);
    const shared=costs.rows.filter(row=>!row.effectiveFrom&&row.active&&row.billingPeriod==='once'&&row.month===period&&row.rollup!=='consumables'&&!['job','payroll','vehicle'].includes(row.allocation));
    const expenses=shared.map(row=>FC.businessCosts.costAmounts(row,finance));
    const incomplete=shared.some((row,i)=>!expenses[i]&&(row.amountGrossBudget??row.amountNet)!=='');
    const selected=staffForMonth(finance,period);
    const missingPayroll=selected.workers.some(w=>w.employment!=='external'&&workerCost(w,year,selected)===null);
    return {
      payroll:missingPayroll?'':Math.round(baseline.payroll*100)/100,
      overhead:incomplete||baseline.gaps.some(reason=>reason.startsWith('Wyposażenie: '))?'':Math.round((baseline.overhead+expenses.reduce((sum,x)=>sum+(x?.expense??0),0))*100)/100
    };
  }

  function simulateCapacity({workers,jobs,crewSize=2,days=20,stations=1,machineHours=8,assemblyTeams=1,assemblyHours=8}){
    if(!Number.isInteger(crewSize)||crewSize<1||!Number.isInteger(days)||days<1)throw Error('FINANCE_CAPACITY_INVALID');
    const orders=jobs.map(job=>({...job,availableDay:job.availableDay??0,workshopLeft:job.workshop,assemblyLeft:job.assembly,packed:job.workshop===0,done:false}));
    let workshop=0,mounting=0,daysWithOverlap=0;
    for(let day=0;day<days;day++){
      const available=workers.map(worker=>({...worker,remaining:worker.hours/days}));
      const ready=order=>!order.done&&order.availableDay<=day;
      let site=0,shop=0;
      for(const order of orders.filter(order=>ready(order)&&order.packed)){
        while(order.assemblyLeft>1e-8&&site<assemblyTeams*assemblyHours-1e-8){
          const crew=available.filter(worker=>worker.assembly&&worker.remaining>1e-8&&worker.productivity>0)
            .sort((a,b)=>Number(a.workshop)-Number(b.workshop)||b.remaining-a.remaining).slice(0,crewSize);
          if(crew.length<crewSize)break;
          const speed=Math.min(...crew.map(worker=>worker.productivity));
          const duration=Math.min(assemblyTeams*assemblyHours-site,order.assemblyLeft/speed,...crew.map(worker=>worker.remaining));
          for(const worker of crew){worker.remaining-=duration;worker.workedOnSite=true;}
          order.assemblyLeft-=duration*speed;site+=duration;
        }
        if(order.assemblyLeft<=1e-8)order.done=true;
      }
      let machine=stations*machineHours;
      let parallel=false;
      const producers=available.filter(worker=>worker.workshop&&worker.productivity>0)
        .sort((a,b)=>Number(!!a.workedOnSite)-Number(!!b.workedOnSite));
      for(const order of orders.filter(order=>ready(order)&&!order.packed)){
        for(const worker of producers){
          const spent=Math.min(machine,worker.remaining,order.workshopLeft/worker.productivity);
          worker.remaining-=spent;machine-=spent;order.workshopLeft-=spent*worker.productivity;shop+=spent;
          if(spent>0&&!worker.workedOnSite&&site>0)parallel=true;
          if(order.workshopLeft<=1e-8){order.packed=true;break;}
        }
        if(order.packed&&order.assemblyLeft===0)order.done=true;
      }
      workshop+=shop;mounting+=site;if(parallel)daysWithOverlap++;
    }
    const finished=orders.filter(order=>order.done),remaining=orders.filter(order=>!order.done);
    return {finished:finished.length,queued:remaining.length,workshop,mounting,daysWithOverlap,
      revenue:finished.reduce((sum,order)=>sum+order.net,0),directPurchases:finished.reduce((sum,order)=>sum+order.purchases,0),
      bottleneck:!remaining.length?'popyt':remaining.every(order=>order.availableDay>=days)?'termin materiałów':
        remaining.some(order=>order.packed)?'montaż':'warsztat / stanowiska'};
  }
  FC.companyFinance={periods,isMonth,value,percent,options,annualHours,workerHours,wageBudget,wageParameters,workerCost,workersWithIds,crewFor,personRate,staffForMonth,calculate,rateBudget,profileBudget,purchase,fromQuote,planningRates,previewBudget,prepareJob,invoiceCoverage,result,monthSummary,monthResult,monthBudget,simulateCapacity};
})();
