// js/app/catalog/hardware-catalog-import-export.js
// Fasada importu/eksportu katalogu okuć. Właściwe odpowiedzialności są w modułach export/import-parser/import-plan.
(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const exporter = FC.hardwareCatalogExportXlsx || {};
  const parser = FC.hardwareCatalogImportParser || {};
  const planner = FC.hardwareCatalogImportPlan || {};

  const DAYS=90;
  const SHEET='Aktualizacja_cen';
  const headers=['rodzaj','id','dostawca_id','dostawca','producent','symbol','nazwa','jednostka',
    'zakup_brutto','cena_dostawcy_brutto','data_ceny','poprzednia_cena','poprzednia_data','uwaga','zrodlo'];
  const text=value=>String(value??'').trim();
  const money=value=>text(value)===''?null:Number(text(value).replace(',','.').replace(/\s/g,''));
  const today=()=>{
    const d=new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  function isoDay(value){
    const raw=text(value);
    if(/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(raw)){
      const day=raw.slice(0,10),time=Date.parse(day);
      if(Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day)return day;
    }
    // Excel may convert ISO dates typed into a cell to its numeric serial.
    if(/^\d{5}$/.test(raw)){
      const day=new Date((Number(raw)-25569)*86400000).toISOString().slice(0,10);
      if(day>='2000-01-01'&&day<=today())return day;
    }
    return '';
  }
  function priceDate(item,kind){
    if(!item)return '';
    if(item.priceUpdatedAt)return isoDay(item.priceUpdatedAt);
    if(kind!=='material')return '';
    const matches=Array.from(text(item.note).matchAll(/\b(\d{2})\.(\d{2})\.(20\d{2})\b/g));
    return matches.length===1?isoDay(matches[0][3]+'-'+matches[0][2]+'-'+matches[0][1]):'';
  }
  function purchase(item,kind){
    return money(kind==='material'?item?.purchasePrice:item?.bundleCostMode==='components'?
      item.bundleComponentsPurchaseGross:item?.purchasePriceGross);
  }
  function priceStatus(item,kind='hardware',asOf=today()){
    const value=purchase(item,kind);
    if(value===null||!Number.isFinite(value)||value<0||
      kind==='hardware'&&value===0&&!(item.catalogPriceGross>0&&item.supplierDiscountPercent===100))
      return {code:'noPrice',label:'Brak ceny zakupu',tone:'danger'};
    const day=priceDate(item,kind);
    if(!day||day>asOf)return {code:'check',label:'Brak daty ceny',tone:'warning'};
    if((Date.parse(asOf)-Date.parse(day))/86400000>DAYS)return {code:'stale',label:'Stara cena',tone:'warning'};
    return {code:'current',label:'Aktualna cena',tone:'ok'};
  }
  function catalogRows(){
    const store=FC.catalogStore;
    return [
      ...(store?.getSheetMaterials?.()||[]).map(item=>({kind:'material',item})),
      ...(store?.getAccessories?.()||[]).map(item=>({kind:'hardware',item})),
    ];
  }
  function pending(snapshot){
    const rows=catalogRows(),selected=new Map(),unmatched=[];
    const label=row=>text(row.name).toLowerCase();
    if(!snapshot)return {rows:rows.filter(({kind,item})=>priceStatus(item,kind).code!=='current'),unmatched};
    for(const [kind,lines] of [['material',snapshot.lines?.materials],['hardware',snapshot.lines?.accessories]]){
      for(const line of lines||[]){
        if(!(Number(line.qty)>0))continue;
        const id=text(line.catalogId||line.materialId||line.resolvedHardwareItemId);
        const candidates=rows.filter(row=>row.kind===kind);
        const matches=id?candidates.filter(row=>row.item.id===id):
          candidates.filter(row=>label(row.item)===label(line)||
            kind==='hardware'&&label({name:[row.item.manufacturer,row.item.name].filter(Boolean).join(' — ')+(row.item.symbol?' ('+row.item.symbol+')':'')})===label(line)||
            line.key===row.item.id||line.key===FC.wycenaCoreUtils?.slug(row.item.id));
        if(matches.length!==1){
          unmatched.push([kind,line.name,id||line.key||'','Brak jednoznacznego powiązania z cennikiem']);
          continue;
        }
        const row=matches[0],status=priceStatus(row.item,kind);
        const frozenDay=isoDay(line.priceUpdatedAt);
        const old=frozenDay&&priceDate(row.item,kind)!==frozenDay;
        if(status.code!=='current'||old)selected.set(kind+':'+row.item.id,{...row,reason:old?'Cena w ofercie pochodzi z innej daty':status.label});
      }
    }
    return {rows:[...selected.values()],unmatched};
  }
  function listRows(review){
    const suppliers=FC.catalogStore.getHardwareSuppliers();
    return review.rows.map(({kind,item,reason})=>{
      const supplier=kind==='hardware'?suppliers.find(row=>row.id===item.supplierId):null;
      const gross=kind==='material'?purchase(item,kind):money(item.catalogPriceGross);
      const day=priceDate(item,kind);
      return [kind,item.id,supplier?.id||'',supplier?.name||'',item.manufacturer,item.symbol,item.name,
        kind==='hardware'?item.hardwareUnit:item.priceUnit,purchase(item,kind)??'',gross??'',day,gross??'',day,
        reason||priceStatus(item,kind).label,item.note||item.priceSource||''];
    });
  }
  function exportReview(snapshot){
    const review=pending(snapshot);
    const blob=FC.xlsxLite.makeWorkbookBlob({
      [SHEET]:{rows:[headers,...listRows(review)],widths:[12,37,18,24,20,25,48,13,16,24,16,19,18,38,55],freezeTopRow:true},
      ...(review.unmatched.length?{'Brak_powiazania':[['rodzaj','pozycja','id','uwaga'],...review.unmatched]}:{})
    });
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='Ceny-do-sprawdzenia-'+today()+'.xlsx';
    document.body.appendChild(link);link.click();
    setTimeout(()=>{URL.revokeObjectURL(url);link.remove();},0);
  }
  function buildReviewPlan(rows){
    const store=FC.catalogStore,materials=store.getSheetMaterials(),accessories=store.getAccessories();
    const suppliers=store.getHardwareSuppliers(),settings=store.getHardwareSettings(),errors=[],changes=[],seen=new Set();
    const next={materials:materials.slice(),accessories:accessories.slice()};
    for(const row of rows||[]){
      const kind=text(row.rodzaj),id=text(row.id);
      if(!id)continue;
      const key=kind+':'+id,group=kind==='material'?'materials':kind==='hardware'?'accessories':'';
      const index=group?next[group].findIndex(item=>item.id===id):-1;
      if(index<0||seen.has(key)){errors.push('Nieznana lub powtórzona pozycja '+id);continue;}
      seen.add(key);
      const item=next[group][index],gross=money(row.cena_dostawcy_brutto),day=isoDay(row.data_ceny);
      const baseline=money(row.poprzednia_cena),baselineDay=isoDay(row.poprzednia_data);
      if(gross===baseline&&day===baselineDay)continue;
      if(!Number.isFinite(gross)||gross<=0||!day||day>today()){
        errors.push('Podaj dodatnią cenę brutto i prawidłową datę: '+item.name);continue;
      }
      const current=kind==='material'?purchase(item,kind):money(item.catalogPriceGross);
      const unit=kind==='material'?item.priceUnit:item.hardwareUnit;
      if(current!==baseline||priceDate(item,kind)!==baselineDay||text(row.jednostka)!==unit||
        kind==='hardware'&&text(row.dostawca_id)!==text(item.supplierId)){
        errors.push('Cennik lub jednostka zmieniły się od eksportu: '+item.name);continue;
      }
      let updated;
      if(kind==='material'){
        updated=store.normalizeMaterialRow({...item,purchasePrice:gross,purchaseEstimated:false,priceUpdatedAt:day,
          priceUserEditedAt:new Date().toISOString(),starterPrice:false});
      }else{
        const supplier=suppliers.find(s=>s.id===item.supplierId);
        if(!supplier){errors.push('Brak dostawcy: '+item.name);continue;}
        const copy={...item,supplierPrices:(item.supplierPrices||[]).map(row=>({...row}))};
        const priced=FC.hardwareSupplierPriceImport.applySupplierPriceRows([copy],
          [{okucie_id:id,dostawca_id:supplier.id,cena_brutto:gross,data_ceny:day,status_ceny:'current'}],
          suppliers,[],{...settings,defaultVatRate:item.vatRate});
        if(!priced.touchedIds.includes(id)){errors.push('Nie potwierdzono ceny: '+item.name);continue;}
        updated=FC.hardwareCatalog.normalizeAccessory({...copy,starterPrice:false,priceUserEditedAt:new Date().toISOString()},
          null,{...settings,hardwareSuppliers:suppliers,hardwareTechnicalParams:store.getHardwareTechnicalParams()});
      }
      next[group][index]=updated;
      changes.push({kind,id,name:item.name,from:current,to:gross,date:day});
    }
    return {next,changes,errors};
  }
  function applyReview(rows,expected){
    const plan=buildReviewPlan(rows);
    if(plan.errors.length||JSON.stringify(plan.changes)!==JSON.stringify(expected))throw Error('Cennik zmienił się. Ponów podgląd importu.');
    for(const group of ['materials','accessories']){
      const kind=group==='materials'?'material':'hardware';
      if(plan.changes.some(row=>row.kind===kind))FC.catalogStore.savePriceList(group,plan.next[group]);
    }
    return plan.changes.length;
  }
  FC.priceReview={DAYS,SHEET,priceDate,priceStatus,pending,exportReview,buildReviewPlan,applyReview};

  FC.hardwareCatalogImportExport = {
    KIND:exporter.KIND || 'meble-app.hardware-catalog.export',
    VERSION:exporter.VERSION || 8,
    ACCESSORY_COLUMNS:exporter.ACCESSORY_COLUMNS || [],
    SUPPLIER_COLUMNS:exporter.SUPPLIER_COLUMNS || [],
    BUNDLE_COLUMNS:exporter.BUNDLE_COLUMNS || [],
    getSnapshot:exporter.getSnapshot,
    makeExportPayload:exporter.makeExportPayload,
    exportJson:exporter.exportJson,
    exportXlsx:exporter.exportXlsx,
    parseFile:parser.parseFile,
    parseWorkbook:parser.parseWorkbook,
    parseJson:parser.parseJson,
    buildImportPlan:planner.buildImportPlan,
    applyImportPlan:planner.applyImportPlan,
    findRequiredGaps:planner.findRequiredGaps,
    getRequiredChoiceOptions:planner.getRequiredChoiceOptions,
    _debug:Object.assign({}, exporter._debug || {}, parser._debug || {}, planner._debug || {})
  };
})();
