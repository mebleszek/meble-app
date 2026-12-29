(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  function normalizeKey(value){
    return String(value == null ? '' : value)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
  }

  function catalogStore(){ return FC.catalogStore || null; }
  function clone(value){
    try{ return FC.utils && typeof FC.utils.clone === 'function' ? FC.utils.clone(value) : JSON.parse(JSON.stringify(value)); }
    catch(_){ return JSON.parse(JSON.stringify(value || null)); }
  }
  let readSnapshot = null;
  function readList(methodName, priceListKey){
    const store = catalogStore();
    if(!store) return [];
    if(typeof store[methodName] === 'function') return store[methodName]();
    if(typeof store.getPriceList === 'function') return store.getPriceList(priceListKey);
    return [];
  }
  function getList(methodName, priceListKey){
    if(!readSnapshot) return readList(methodName, priceListKey);
    if(!readSnapshot.has(methodName)) readSnapshot.set(methodName, {priceListKey, rows:clone(readList(methodName, priceListKey))});
    return clone(readSnapshot.get(methodName).rows);
  }
  // Only a synchronous, read-only calculation may share normalized lists.
  // Compare the full view again before returning; never cache across an await.
  function withReadSnapshot(callback){
    const parent = readSnapshot;
    if(!parent) readSnapshot = new Map();
    try{
      const result = callback();
      if(result && typeof result.then === 'function') throw Error('CATALOG_READ_ASYNC');
      if(!parent) for(const [method, entry] of readSnapshot){
        if(JSON.stringify(readList(method,entry.priceListKey)) !== JSON.stringify(entry.rows)) throw Error('CATALOG_READ_CONFLICT');
      }
      return result;
    }finally{ readSnapshot = parent; }
  }
  function getSheetMaterials(){ return getList('getSheetMaterials', 'materials'); }
  function getAccessories(){ return getList('getAccessories', 'accessories'); }
  function getQuoteRates(){ return getList('getQuoteRates', 'quoteRates'); }
  function getWorkshopServices(){ return getList('getWorkshopServices', 'workshopServices'); }

  function matchByNameOrSymbol(rows, query){
    const key = normalizeKey(query);
    if(!key) return null;
    return (Array.isArray(rows) ? rows : []).find((row)=>{
      const nameKey = normalizeKey(row && row.name);
      const symbolKey = normalizeKey(row && row.symbol);
      return nameKey === key || symbolKey === key;
    }) || null;
  }

  function materialAlias(value){
    const key=normalizeKey(value).replace(/ł/g,'l');
    // Deliberately narrow legacy spelling: same HDF thickness and white colour.
    const match=key.match(/^hdf\s+(?:(bialy|biala|biale)\s+)?(\d+(?:[.,]\d+)?)\s*mm(?:\s+(bialy|biala|biale))?$/);
    return match&&(match[1]||match[3])?'hdf:'+Number(match[2].replace(',','.'))+':white':key;
  }
  function findSheetMaterial(query,rows){
    // Never clone hundreds of unrelated products to return just one match.
    if(readSnapshot&&!Array.isArray(rows)){
      if(!readSnapshot.has('getSheetMaterials'))getSheetMaterials();
      const entry=readSnapshot.get('getSheetMaterials');
      const cache=entry.matches??=new Map();
      const key=typeof query==='object'?JSON.stringify([query?.materialId||query?.id,query?.name]):String(query);
      const group=typeof query==='object'?'object:':'name:';
      if(!cache.has(group+key))cache.set(group+key,findSheetMaterial(query,entry.rows));
      const match=cache.get(group+key);
      return match?clone(match):null;
    }
    const list=Array.isArray(rows)?rows:getSheetMaterials();
    const id=typeof query==='object'?String(query?.materialId||query?.id||''):String(query||'');
    const byId=list.filter(row=>String(row.id)===id);
    if(byId.length)return byId.length===1?byId[0]:null;
    const key=materialAlias(typeof query==='object'?query?.name:query);
    const matches=list.filter(row=>[row.name,row.symbol,...(Array.isArray(row.aliases)?row.aliases:[])].some(value=>value&&materialAlias(value)===key));
    return matches.length===1?matches[0]:null;
  }
  function materialFormat(query){
    const row=findSheetMaterial(query);
    return row&&Number(row.sheetWidthMm)>0&&Number(row.sheetHeightMm)>0&&['laminat','hdf','blat','splashback'].includes(String(row.materialType).toLowerCase())?{
      width:Number(row.sheetWidthMm)||2800,height:Number(row.sheetHeightMm)||2070,
      thickness:Number(row.thicknessMm)||(String(row.materialType).toLowerCase()==='hdf'?3:18),hasGrain:!!row.hasGrain,materialId:row.id,
    }:null;
  }
  function findAccessory(query){ return matchByNameOrSymbol(getAccessories(), query); }
  function findQuoteRate(query){ return matchByNameOrSymbol(getQuoteRates(), query); }
  function findWorkshopService(query){ return matchByNameOrSymbol(getWorkshopServices(), query); }

  function getFurnitureCatalogSnapshot(){
    return {
      sheetMaterials: clone(getSheetMaterials()),
      accessories: clone(getAccessories()),
      quoteRates: clone(getQuoteRates()),
    };
  }

  function getWorkshopCatalogSnapshot(){
    return {
      workshopServices: clone(getWorkshopServices()),
    };
  }

  FC.catalogSelectors = {
    withReadSnapshot,
    normalizeKey,
    getSheetMaterials,
    getAccessories,
    getQuoteRates,
    getWorkshopServices,
    findSheetMaterial, materialFormat, materialAlias,
    findAccessory,
    findQuoteRate,
    findWorkshopService,
    getFurnitureCatalogSnapshot,
    getWorkshopCatalogSnapshot,
  };
})();
