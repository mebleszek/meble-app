// js/app/settings/business-costs-store.js
// Koszty firmy do późniejszego narzutu i kontroli rentowności.

(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const FC = root.FC;
  const STORAGE_KEY = (FC.constants && FC.constants.STORAGE_KEYS && FC.constants.STORAGE_KEYS.businessCosts) || 'fc_business_costs_v1';

  const DEFAULT_ROWS = Object.freeze([
    ['Lokal', 'Czynsz / najem lokalu', {amountNet:'4000', vatRate:0}],
    ['Media', 'Prąd', {amountGrossBudget:'1200'}],
    ['Media', 'Ogrzewanie / gaz', {amountGrossBudget:'1500'}],
    ['Media', 'Woda i kanalizacja', {amountGrossBudget:'100'}],
    ['Media', 'Odpady / wywóz śmieci'],
    ['Administracja', 'Księgowa / biuro rachunkowe', {amountGrossBudget:'200'}],
    ['Bezpieczeństwo', 'Ochrona / monitoring / alarm', {amountGrossBudget:'100'}],
    ['Bezpieczeństwo', 'Ubezpieczenie firmy / lokalu'],
    ['Finanse', 'Bank / terminal / opłaty płatnicze'],
    ['Łączność', 'Telefon i internet'],
    ['Programy', 'Programy, abonamenty, chmura'],
    ['Warsztat', 'Serwis maszyn i narzędzi'],
    ['Warsztat', 'Materiały pomocnicze i eksploatacyjne'],
    ['Transport', 'Samochód — paliwo, serwis, leasing'],
    ['Marketing', 'Reklama / wizytówki / banery'],
    ['Podatki i opłaty', 'Podatki, opłaty urzędowe, koncesje'],
    ['Właściciel', 'Składki właściciela (budżet)', {id:'cost_owner_budget',amountNet:'500',vatRate:0}]
  ]);

  const DEFAULT_BUSINESS_COSTS = Object.freeze({
    rows:DEFAULT_ROWS.map(([category, name, amounts], index)=>({
      id:'cost_' + String(index + 1).padStart(2, '0'),
      category,
      name,
      amountNet:'',
      vatRate:23,
      ...amounts,
      billingPeriod:'monthly',
      paymentDay:'',
      note:'',
      active:true
    })),
    meta:{ updatedAt:'' }
  });

  const EQUIPMENT={stationary:[
    ['Piła formatowa',15],['Piła panelowa',15],['Piła pionowa',15],['Okleiniarka automatyczna',12],['Centrum obróbcze CNC',10],
    ['Wiertarka wielowrzecionowa',15],['Wiertarka stołowa',15],['Frezarka dolnowrzecionowa',15],['Wyrówniarka',15],['Grubościówka',15],
    ['Pilarka taśmowa',15],['Szlifierka szerokotaśmowa',12],['Szlifierka krawędziowa',12],['Tokarka do drewna',15],['Prasa do klejenia',15],
    ['Prasa próżniowa',10],['Ostrzarka',10],['Sprężarka',10],['Odciąg trocin',12],['Instalacja odciągowa',20],
    ['Oczyszczacz powietrza',8],['Stół montażowy',15],['Stół podnośnikowy',15],['Wózek do transportu płyt',15],['Wózek paletowy',10],
    ['Regały magazynowe',20],['Ściski warsztatowe – zestaw',10],['Komputer stacjonarny',6],['Monitor',8],['Drukarka',5],
  ],portable:[
    ['Wkrętarka',5],['Zakrętarka udarowa',5],['Wiertarka',7],['Młotowiertarka',7],['Zagłębiarka',7],['Pilarka tarczowa',7],
    ['Ukośnica',8],['Wyrzynarka',6],['Multitool oscylacyjny',5],['Frezarka górnowrzecionowa',7],['Frezarka krawędziowa',7],['Lamelownica',8],
    ['Frezarka typu Domino',8],['Okleiniarka ręczna',7],['Strug elektryczny',7],['Szlifierka mimośrodowa',5],['Szlifierka taśmowa',6],
    ['Szlifierka kątowa',5],['Opalarka',5],['Gwoździarka',7],['Zszywacz elektryczny',7],['Pistolet do kleju',5],
    ['Pistolet do silikonu',5],['Odkurzacz przemysłowy',7],['Odkurzacz akumulatorowy',5],['Akumulatory',3],['Ładowarki',8],
    ['Laser krzyżowy',5],['Dalmierz laserowy',5],['Detektor przewodów',5],['Wilgotnościomierz',5],['Poziomice',8],['Szyny prowadzące',10],
    ['Szablony wiertarskie',10],['Przyssawki montażowe',5],['Podnośnik do szafek',10],['Narzędzia ręczne – zestaw',10],
    ['Ściski montażowe – zestaw',8],['Walizki i organizery',8],['Przedłużacze',5],['Oświetlenie montażowe',5],['Drabiny i podesty',10],['Laptop',5],['Tablet',5],
  ]};
  function newEquipment({id=uid(),group='portable',name='Nowe narzędzie',years=5}={}){
    return {id,group,name,years,owned:false,count:1,renewGross:'',resaleGross:'',vat:23,deduction:'',rateId:'',rateHours:'',serviceGross:'',serviceVat:23,months:[]};
  }
  function equipmentItems(costs){
    const saved=new Map((costs.equipment||[]).map(row=>[row.id,row]));
    const defaults=Object.entries(EQUIPMENT).flatMap(([group,rows])=>rows.map(([name,years],i)=>{
      const id=`equipment-${group}-${i+1}`,row=saved.get(id)||newEquipment({id,group,name,years});
      saved.delete(id);return row;
    }));
    return defaults.concat([...saved.values()]);
  }

  function text(value){ return String(value == null ? '' : value).trim(); }
  function number(value, fallback){
    const n = Number(String(value == null ? '' : value).replace(',', '.'));
    return Number.isFinite(n) ? n : (Number.isFinite(fallback) ? fallback : 0);
  }
  function money(value){ return Math.round(number(value, 0) * 100) / 100; }
  function deepClone(value){ try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return Object.assign({}, value || {}); } }
  function uid(){ return 'cost_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function getStorage(){ try{ return root.localStorage || null; }catch(_){ return null; } }

  function normalizeRow(row, index){
    const src = row && typeof row === 'object' ? row : {};
    return {
      id:text(src.id) || ('cost_' + String(index + 1).padStart(2, '0')),
      category:text(src.category) || 'Inne',
      name:text(src.name) || 'Koszt firmy',
      amountNet:src.amountNet === '' || src.amountNet == null ? '' : String(src.amountNet),
      ...(src.amountGrossBudget!=null?{amountGrossBudget:String(src.amountGrossBudget)}:{}),
      vatRate:text(src.vatRate)===''?23:Math.max(0, number(src.vatRate, 23)),
      billingPeriod:['quarterly','halfYear','yearly','once'].includes(src.billingPeriod)?src.billingPeriod:'monthly',
      ...(src.month!=null?{month:text(src.month)}:{}),
      ...(src.deductible!==undefined?{deductible:src.deductible}:{}),
      ...(src.allocation?{allocation:src.allocation}:{}),
      ...(src.costType?{costType:src.costType}:{}),
      ...(src.rollup==='consumables'?{rollup:'consumables'}:{}),
      paymentDay:text(src.paymentDay),
      note:text(src.note),
      active:src.active !== false
    };
  }

  function normalizeCosts(input){
    const src = input && typeof input === 'object' ? input : {};
    const rows = Array.isArray(src.rows) ? src.rows : DEFAULT_BUSINESS_COSTS.rows;
    return {
      rows:rows.map(normalizeRow),
      ...(src.finance?{finance:deepClone(src.finance)}:{}),
      ...(src.jobs?{jobs:deepClone(src.jobs)}:{}),
      ...(Array.isArray(src.equipment)?{equipment:deepClone(src.equipment)}:{}),
      meta:{ updatedAt:text(src.meta && src.meta.updatedAt) }
    };
  }

  function hasOwnerCost(rows){
    return rows.some(r=>r.id==='cost_owner_budget' || /właściciel/i.test(r.category+' '+r.name) ||
      (/zus|zdrowotn/i.test(r.name) && r.allocation!=='payroll' && !/pracown/i.test(r.name)));
  }

  // Offer the same factory row to an older, unconfirmed standard profile.
  // This is a draft projection. The normal globals save commits the user's choice.
  function withOwnerBudget(costs){
    if(costs.finance?.ownerBudgetReviewed || costs.finance?.overheadConfirmed || hasOwnerCost(costs.rows) ||
       !costs.rows.some(r=>r.id==='cost_01') || !costs.rows.some(r=>r.id==='cost_16'))return costs;
    const owner=DEFAULT_BUSINESS_COSTS.rows.find(r=>r.id==='cost_owner_budget');
    return {...costs,rows:[...costs.rows,normalizeRow(owner,0)]};
  }

  function read(){
    const storage = getStorage();
    if(!storage) return normalizeCosts(DEFAULT_BUSINESS_COSTS);
    try{
      const raw = storage.getItem(STORAGE_KEY);
      if(!raw) return normalizeCosts(DEFAULT_BUSINESS_COSTS);
      return normalizeCosts(JSON.parse(raw));
    }catch(_){ return normalizeCosts(DEFAULT_BUSINESS_COSTS); }
  }

  function write(input){
    const data = normalizeCosts(input);
    data.meta.updatedAt = new Date().toISOString();
    const storage = getStorage();
    if(!storage) return null;
    try{
      const raw = JSON.stringify(data);
      if(storage.setItem(STORAGE_KEY, raw) === false || storage.getItem(STORAGE_KEY) !== raw) return null;
    }catch(_){ return null; }
    return data;
  }

  function reset(){ return write(deepClone(DEFAULT_BUSINESS_COSTS)); }

  function createBlankRow(){
    return normalizeRow({ id:uid(), category:'Inne', name:'Nowy koszt', amountNet:'', vatRate:23, paymentDay:'', note:'', active:true }, 0);
  }

  function costAmounts(row, finance){
    const decimal=v=>text(v)===''?null:Number(text(v).replace(',','.'));
    const vat=row.allocation==='payroll'?0:(decimal(row.vatRate)??23);
    const enteredGross=row.amountGrossBudget!=null;
    const amount=decimal(enteredGross?row.amountGrossBudget:row.amountNet);
    if(amount===null || !Number.isFinite(amount) || amount<0 || !Number.isFinite(vat) || vat<0 || vat>100)return null;
    const net=enteredGross?amount/(1+vat/100):amount;
    const gross=enteredGross?amount:amount*(1+vat/100);
    const policy=decimal(row.deductible)??decimal(finance?.deduction);
    if(vat>0&&policy!==null&&(!Number.isFinite(policy)||policy<0||policy>100))return null;
    const tax=gross-net, deductible=vat===0?0:tax*(policy??0)/100;
    return {gross,net,tax,deductible,expense:gross-deductible,unconfigured:vat>0&&amount>0&&policy===null};
  }

  function consumableMonths(period){
    if(period)return [period];
    const now=new Date();
    return Array.from({length:12},(_,i)=>{
      const month=new Date(now.getFullYear(),now.getMonth()-i,1,12);
      return month.getFullYear()+'-'+String(month.getMonth()+1).padStart(2,'0');
    });
  }

  function equipmentAmounts(row,finance,period){
    const moneyFor=(amount,vat)=>costAmounts({amountGrossBudget:amount,vatRate:vat,deductible:row.deduction},finance);
    const renew=moneyFor(row.renewGross,row.vat),resale=moneyFor(row.resaleGross===''?0:row.resaleGross,row.vat);
    const annual=moneyFor(row.serviceGross===''?0:row.serviceGross,row.serviceVat);
    const units=Number(row.count),lifetime=Number(row.years)*12;
    if(!renew||!resale||!annual||!Number.isInteger(units)||units<=0||!Number.isFinite(lifetime)||lifetime<=0||resale.gross>renew.gross)return null;
    const reserve=(renew.expense-resale.expense)*units/lifetime;
    const baseline={gross:annual.gross/12,deductible:annual.deductible/12,expense:annual.expense/12,unconfigured:annual.unconfigured};
    const records=new Map((row.months||[]).map(entry=>[entry.period,entry]));
    function at(month){const entry=records.get(month);return entry?moneyFor(entry.gross,entry.vat):baseline;}
    const past=consumableMonths(period);
    const entries=past.map(at);
    if(entries.some(entry=>!entry))return null;
    const avg=field=>entries.reduce((sum,entry)=>sum+entry[field],0)/entries.length;
    const gross=(renew.gross-resale.gross)*units/lifetime+avg('gross');
    const deductible=(renew.deductible-resale.deductible)*units/lifetime+avg('deductible');
    return {reserve,service:avg('expense'),expense:reserve+avg('expense'),gross,deductible,
      unconfigured:renew.unconfigured||resale.unconfigured||entries.some(entry=>entry.unconfigured),purchaseNet:renew.net,resaleNet:resale.net};
  }

  function monthlyTotals(input){
    const data = normalizeCosts(input || read());
    return data.rows.reduce((acc, row)=>{
      if(!row.active || ['job','payroll','vehicle'].includes(row.allocation)||row.billingPeriod==='once') return acc;
      const months = {monthly:1,quarterly:3,halfYear:6,yearly:12}[row.billingPeriod];
      const amounts=costAmounts(row,data.finance);
      if(!amounts)return acc;
      for(const field of ['gross','net','deductible','expense'])acc[field]+=amounts[field]/months;
      if(amounts.unconfigured)acc.netIncomplete=true;
      if(amounts.gross>0)acc.filled += 1;
      return acc;
    }, { net:0, gross:0, deductible:0, expense:0, filled:0, rows:data.rows.length });
  }

  function formatMoney(value){
    try{ return money(value).toLocaleString('pl-PL', { minimumFractionDigits:2, maximumFractionDigits:2 }) + ' zł'; }
    catch(_){ return String(money(value)) + ' zł'; }
  }

  function buildSummary(input){
    const totals = monthlyTotals(input || read());
    return `Miesięcznie brutto ${formatMoney(totals.gross)} · VAT do odliczenia ${formatMoney(totals.deductible)} · koszt ${formatMoney(totals.expense)}`+
      (totals.netIncomplete?' · odliczenie do ustawienia dla części kosztów':'');
  }

  FC.businessCosts = {
    STORAGE_KEY,
    DEFAULT_BUSINESS_COSTS:deepClone(DEFAULT_BUSINESS_COSTS),
    normalizeCosts,withOwnerBudget,hasOwnerCost,
    read,
    write,
    reset,
    createBlankRow,
    monthlyTotals,costAmounts,newEquipment,equipmentItems,equipmentAmounts,consumableMonths,
    buildSummary,
    formatMoney
  };
})();
