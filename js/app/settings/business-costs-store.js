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

  function monthlyTotals(input){
    const data = normalizeCosts(input || read());
    return data.rows.reduce((acc, row)=>{
      if(!row.active || ['job','payroll'].includes(row.allocation)||row.billingPeriod==='once') return acc;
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
    monthlyTotals,costAmounts,
    buildSummary,
    formatMoney
  };
})();
