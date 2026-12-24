(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const currentId = ()=>FC.investorPersistence?.getCurrentInvestorId?.() || '';
  const readInvestor = id=>FC.investorPersistence?.getInvestorById?.(id);
  const empty = ()=>({visits:[],payments:[],cutting:{}});
  const money = amount=>Math.round(amount*100)/100;
  const validNumber = (value, maximum)=>typeof value==='number' && Number.isFinite(value) && value>=0 && value<=maximum;
  const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
  const validId = id=>typeof id==='string' && idPattern.test(id) && !['constructor','__proto__','prototype'].includes(id);
  const flag = item=>typeof item.settled==='boolean';

  function time(value){
    if(typeof value!=='string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
    const [hours, minutes] = value.split(':').map(Number);
    return hours*60 + minutes;
  }

  function validDate(value){
    if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value;
  }

  function visit(item){
    return item && validId(item.id) && flag(item) && validDate(item.date)
      && time(item.finish)>time(item.start) && typeof item.description==='string' && item.description.length<=200
      && typeof item.travel==='boolean' && validNumber(item.driveMinutes,1440) && validNumber(item.km,9999)
      && (item.travel || item.driveMinutes===0 && item.km===0);
  }
  const payment = item=>item && validId(item.id) && flag(item) && validNumber(item.amount,1e8) && item.amount>0;
  const expense = item=>item&&Object.keys(item).length===6&&validId(item.id)&&flag(item)
    &&typeof item.name==='string'&&!!item.name.trim()&&item.name.length<=160
    &&validNumber(item.gross,1e8)&&validNumber(item.vat,100)&&validNumber(item.markup,10000);
  const supply=item=>item&&Object.keys(item).every(key=>['count','gross','vat','km'].includes(key))&&
    (item.count===''||Number.isSafeInteger(item.count)&&validNumber(item.count,999))&&
    (item.gross===''||validNumber(item.gross,1e8))&&(item.vat===''||validNumber(item.vat,100))&&
    (item.km===''||validNumber(item.km,99999))&&(item.km===''||item.gross==='');
  function expenseTotals(item,salesVat=FC.businessCosts?.read()?.finance?.vat??23){
    if(salesVat==='')salesVat=23;
    const net=item.gross/(1+item.vat/100),salesNet=net*(1+item.markup/100);
    return {net:money(net),salesNet:money(salesNet),salesGross:money(salesNet*(1+Number(salesVat)/100)),salesVat:Number(salesVat)};
  }
  function valid(data){
    const rows=(list,check)=>Array.isArray(list) && list.length<=200 && list.every(check)
      && new Set(list.map(item=>item.id)).size===list.length;
    return data && Object.keys(data).every(key=>['visits','payments','cutting','expenses','vehicles','supply'].includes(key))
      && rows(data.visits,visit) && rows(data.payments,payment) && (!Object.hasOwn(data,'expenses')||rows(data.expenses,expense))
      && (!Object.hasOwn(data,'vehicles')||data.vehicles&&Object.keys(data.vehicles).every(key=>['delivery','survey'].includes(key)&&
        (data.vehicles[key]===''||validId(data.vehicles[key]))))
      && (!Object.hasOwn(data,'supply')||data.supply&&Object.keys(data.supply).every(key=>['sheets','accessories'].includes(key)&&supply(data.supply[key])))
      && data.cutting && typeof data.cutting==='object' && !Array.isArray(data.cutting)
      && Object.keys(data.cutting).length<=200
      && Object.entries(data.cutting).every(([id,mode])=>validId(id) && ['own','supplier'].includes(mode));
  }

  function read(id=currentId()){
    const data = readInvestor(id)?.realization;
    if(data===undefined) return empty();
    if(!valid(data)) throw Error('LF_REALIZATION_SETTINGS_INVALID');
    return JSON.parse(JSON.stringify(data));
  }

  function capture(){
    const id=currentId();
    return {id, initial:read(id)};
  }

  async function save(witness, edit){
    const writer = FC.applicationWrite;
    const write = ()=>{
      if(!witness.id || currentId()!==witness.id || writer!==FC.applicationWrite) return false;
      const investor = readInvestor(witness.id);
      if(!investor || JSON.stringify(read(witness.id))!==JSON.stringify(witness.initial)) return false;
      const settings = edit(read(witness.id));
      if(!valid(settings)) return false;
      const saved = FC.investorPersistence.saveInvestorPatch(witness.id,{realization:settings});
      return !!saved && JSON.stringify(saved.realization)===JSON.stringify(settings);
    };
    return writer?.auto ? writer.auto(write) : write();
  }

  function route(){
    const source = FC.investorTransport?.getCurrentTransportContext?.();
    return source && source.durationKnown && !source.isStale
      && [source.transport?.distanceKm,source.transport?.routeDistanceMeters].some(value=>value!=null&&value!=='')
      ? {driveMinutes:Math.round(2*source.rawDurationMin*100)/100,km:Math.round(2*source.oneWayKm*100)/100}
      : {driveMinutes:'',km:''};
  }

  function surveyFacts(data){
    const result = {survey:0,survey_travel:0,survey_km:0,changes:0};
    const roundTime = value=>Math.ceil(value/5)*5;
    for(const row of data.visits){
      if(row.settled) continue;
      result[row.travel?'survey':'changes'] += roundTime(time(row.finish)-time(row.start));
      if(row.travel){
        result.survey_travel += roundTime(row.driveMinutes);
        result.survey_km += row.km;
      }
    }
    return result;
  }

  function paid(data){
    return money(data.payments.reduce((sum,row)=>sum+(row.settled?0:row.amount),0));
  }

  FC.realizationSettings = {read,capture,save,route,time,valid,visit,payment,expense,expenseTotals,paid,surveyFacts,supply};
})();
