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
      ...(src.effectiveFrom?{effectiveFrom:text(src.effectiveFrom),seriesId:text(src.seriesId)}:{}),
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
      ...(Array.isArray(src.invoiceRegister)?{invoiceRegister:deepClone(src.invoiceRegister)}:{}),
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

  function currentMonth(now=new Date()){
    return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  }

  function rowsForMonth(rows,month){
    if(!rows.some(row=>row.effectiveFrom))return rows;
    month||=currentMonth();
    const revisions=new Map();
    for(const row of rows){
      if(!row.effectiveFrom||row.effectiveFrom>month)continue;
      const current=revisions.get(row.seriesId);
      if(!current||current.effectiveFrom<row.effectiveFrom)revisions.set(row.seriesId,row);
    }
    return rows.filter(row=>!row.effectiveFrom).map(row=>revisions.get(row.id)||row);
  }

  function invoiceRemainder(row){
    if(row.receipt)return {quantity:0,gross:0};
    const assigned=row.assignments.reduce((sum,entry)=>sum+entry.quantity,0);
    const totalCents=Math.round(row.gross*100);
    return {quantity:Math.max(0,Number((row.quantity-assigned).toFixed(9))),
      gross:(totalCents-Math.round(Math.min(1,assigned/row.quantity)*totalCents))/100};
  }

  function invoiceCatalogChange(doc,row,catalog=FC.catalogStore){
    if(!row?.sku||!(row.quantity>0)||!catalog)return null;
    const normalize=value=>String(value||'').trim().normalize('NFKC').toLowerCase();
    const same=(a,b)=>normalize(a)===normalize(b);
    const unit=value=>({sheet:'ark',piece:'szt','m²':'m2'})[normalize(value)]||normalize(value).replace(/\.$/,'');
    const materials=catalog.getSheetMaterials().filter(item=>same(item.symbol,row.sku)&&unit(item.priceUnit)===unit(row.unit));
    const accessories=catalog.getAccessories().filter(item=>same(item.symbol,row.sku)&&unit(item.hardwareUnit)===unit(row.unit));
    if(materials.length+accessories.length!==1)return null;
    const price=row.gross/row.quantity,userEdit={starterPrice:false,priceUserEditedAt:new Date().toISOString()};
    if(materials.length){
      const before=materials[0];
      return {kind:'materials',before,price,previous:before.purchasePrice,
        after:{...before,...userEdit,purchasePrice:price,purchaseVat:row.vat,purchaseEstimated:false}};
    }
    const before=accessories[0];
    const supplier=catalog.getHardwareSuppliers().filter(s=>same(s.name,doc.supplier)||same(s.id,doc.supplier));
    const source=before.supplierPrices?.find(p=>p.supplierId===supplier[0]?.id&&p.useForQuote);
    const discount=1-Number(before.supplierDiscountPercent||0)/100;
    if(supplier.length!==1||!source||!(price>0)||!(discount>0)||Number(before.vatRate)!==row.vat)return null;
    const gross=price/discount,net=gross/(1+row.vat/100);
    const supplierPrices=before.supplierPrices.map(p=>p===source?{...p,catalogPriceGross:gross,catalogPriceNet:net,
      enteredPriceType:'gross',priceDate:doc.date}:p);
    return {kind:'accessories',before,price,previous:before.purchasePriceGross,
      after:{...before,...userEdit,supplierPrices,purchaseEstimated:false}};
  }

  // This is a local exchange format. Recalculate amounts from document
  // line totals and quantities before any call to the existing global writer.
  function prepareInvoiceImport(draft,json,allowCorrections=false){
    const invalid=message=>{throw Error(message);};
    const snapshot=FC.dataBackupHash?.stableStringify||JSON.stringify;
    const key=(value)=>String(value??'').trim();
    const canon=value=>key(value).normalize('NFKC').toLocaleUpperCase('pl');
    const required=(value,label)=>{const s=key(value);if(!s||s.length>240)invalid('Sprawdź pole '+label+'.');return s;};
    const measured=(value,label,max=1e9)=>{
      if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>max)invalid('Sprawdź liczbę w polu '+label+'.');
      return value;
    };
    const list=(value,label)=>{
      if(!Array.isArray(value)||value.length>500)invalid('Sprawdź listę '+label+'.');
      return value;
    };
    const current=new Map((draft.invoiceRegister||[]).map(doc=>[doc.key,doc]));
    const initial=new Map(current), touched=new Set();
    const source=JSON.parse(json);
    if(source?.schema!=='meble-invoices-1')invalid('Wybierz plik rozliczenia w formacie meble-invoices-1.');
    for(const input of list(source.invoices,'faktury')){
      const supplier=required(input?.supplier,'dostawca'),number=required(input.number,'numer'),date=required(input.date,'data');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
        invalid('Nieprawidłowa data faktury '+number+'.');
      const docKey=JSON.stringify([canon(supplier),canon(number),date]);
      if(touched.has(docKey))invalid('Dokument występuje dwa razy w pliku: '+number+'.');
      touched.add(docKey);
      const ids=new Set();
      const lines=list(input.lines,'pozycje').map(row=>{
        const id=required(row?.id,'identyfikator pozycji'),quantity=measured(row.quantity,'ilość');
        if(ids.has(id)||quantity===0)invalid('Sprawdź identyfikator i ilość pozycji faktury '+number+'.');
        ids.add(id);
        const gross=measured(row.gross,'brutto'),vat=measured(row.vat,'VAT',100);
        if(Math.abs(gross*100-Math.round(gross*100))>1e-5)invalid('Kwota brutto musi być podana z dokładnością do grosza.');
        return {id,quantity,gross,vat,sku:key(row.sku),name:required(row.name,'nazwa pozycji'),unit:required(row.unit,'jednostka'),
          assignments:list(row.assignments??[],'przypisania').map(a=>({
            jobId:required(a?.jobId,'ID zlecenia'),purchaseId:required(a.purchaseId,'ID zakupu'),quantity:measured(a.quantity,'przypisana ilość'),
          })).sort((a,b)=>a.jobId.localeCompare(b.jobId)||a.purchaseId.localeCompare(b.purchaseId))};
      });
      if(!lines.length)invalid('Nie znaleziono pozycji faktury '+number+'.');
      lines.sort((a,b)=>a.id.localeCompare(b.id));
      const doc={key:docKey,supplier,number,date,lines};
      const before=initial.get(docKey);
      for(const saved of before?.lines||[]){
        if(!saved.receipt)continue;
        const row=lines.find(item=>item.id===saved.id);
        const {receipt,...original}=saved;
        if(snapshot(row)!==snapshot(original))
          invalid('Pozycja została przyjęta na magazyn. Rozlicz jej korektę osobno: '+saved.name+'.');
        row.receipt=receipt;
      }
      if(before&&snapshot(before)===snapshot(doc))continue;
      if(before&&!allowCorrections)invalid('Dokument '+number+' już wpisano. Potwierdź wymianę dokumentu w podglądzie korekty.');
      current.set(docKey,doc);
    }
    const jobs=deepClone(draft.jobs||[]), byId=new Map(jobs.map(job=>[job.id,job]));
    const balance=[];
    for(const job of jobs)for(const row of job.purchases)delete row.importedLots;
    for(const doc of current.values())for(const row of doc.lines){
      let totalQty=0,cents=0;
      const targets=new Set();
      for(const allocation of row.assignments){
        const job=byId.get(allocation.jobId),purchase=job?.purchases.find(item=>item.id===allocation.purchaseId);
        if(!purchase||!job.frozen||purchase.extra||!(purchase.quantity>0))invalid('Zakup nie jest dostępną pozycją przyjętej oferty: '+allocation.purchaseId+'.');
        if(job.closed&&initial.get(doc.key)!==doc&&!allowCorrections)invalid('Potwierdź korektę zakończonego zlecenia: '+job.name+'.');
        const target=JSON.stringify([job.id,purchase.id]);
        if(targets.has(target)||allocation.quantity<=0||canon(row.unit)!==canon(purchase.unit))invalid('Podwójne przypisanie lub niezgodna jednostka: '+purchase.name+'.');
        if(row.sku&&purchase.sku&&canon(row.sku)!==canon(purchase.sku))invalid('Niezgodne SKU dla zakupu: '+purchase.name+'.');
        if(String(purchase.actual??'').trim()||job.invoices?.some(invoice=>invoice.rows.includes(purchase.id)&&String(invoice.gross??'').trim()))
          invalid('Zakup jest już rozliczony ręcznie: '+purchase.name+'.');
        targets.add(target);totalQty+=allocation.quantity;
        if(totalQty>row.quantity+1e-9)invalid('Przypisana ilość przekracza pozycję faktury: '+row.name+'.');
        const assigned=[...(purchase.importedLots||[]),...(purchase.stockLots||[])].reduce((sum,lot)=>sum+lot.quantity,0)+allocation.quantity;
        if(purchase.stockSuggestion?.cutsMm?.length&&purchase.stockLots?.length){
          const remaining=FC.magazyn.remainingLengthOrder(purchase);
          const billed=(purchase.importedLots||[]).reduce((sum,lot)=>sum+lot.quantity,0);
          if(billed+allocation.quantity>remaining+1e-9)invalid('Faktura przekracza zapotrzebowanie po rozchodzie LED: '+purchase.name+'.');
        }
        if(assigned>purchase.quantity+1e-9&&!(purchase.stockSuggestion?.cutsMm?.length&&
          purchase.stockSuggestion.keepRemnants!==undefined&&purchase.stockLots?.length))
          invalid('Przypisana ilość przekracza plan zakupu: '+purchase.name+'.');
        const totalCents=Math.round(Math.min(1,totalQty/row.quantity)*Math.round(row.gross*100));
        (purchase.importedLots??=[]).push({quantity:allocation.quantity,gross:(totalCents-cents)/100,vat:row.vat,number:doc.number});
        cents=totalCents;
      }
      if(touched.has(doc.key))balance.push({supplier:doc.supplier,date:doc.date,number:doc.number,name:row.name,unit:row.unit,...invoiceRemainder(row)});
    }
    return {jobs,invoiceRegister:[...current.values()],balance};
  }

  function monthlyTotals(input){
    const data = normalizeCosts(input || read());
    const rows=rowsForMonth(data.rows);
    return rows.reduce((acc, row)=>{
      if(!row.active || ['job','payroll','vehicle'].includes(row.allocation)||row.billingPeriod==='once') return acc;
      const months = {monthly:1,quarterly:3,halfYear:6,yearly:12}[row.billingPeriod];
      const amounts=costAmounts(row,data.finance);
      if(!amounts)return acc;
      for(const field of ['gross','net','deductible','expense'])acc[field]+=amounts[field]/months;
      if(amounts.unconfigured)acc.netIncomplete=true;
      if(amounts.gross>0)acc.filled += 1;
      return acc;
    }, { net:0, gross:0, deductible:0, expense:0, filled:0, rows:rows.length });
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
    currentMonth,rowsForMonth,prepareInvoiceImport,invoiceRemainder,invoiceCatalogChange,monthlyTotals,costAmounts,newEquipment,equipmentItems,equipmentAmounts,consumableMonths,
    buildSummary,
    formatMoney
  };
})();
