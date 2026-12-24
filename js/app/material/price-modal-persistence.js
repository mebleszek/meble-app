// js/app/material/price-modal-persistence.js
// Walidacja, zapis i usuwanie pozycji katalogów/cenników.
(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const ctx = FC.priceModalContext || {};

  function validateMaterialForm(data){
    if(!String(data && data.name || '').trim()){ ctx.info('Brak nazwy', 'Wprowadź nazwę materiału, zanim go zapiszesz.'); return false; }
    if(!String(data && data.materialType || '').trim()){ ctx.info('Brak typu', 'Wybierz typ materiału.'); return false; }
    if(!String(data && data.manufacturer || '').trim()){ ctx.info('Brak producenta', 'Wybierz producenta dla materiału.'); return false; }
    if(data.purchasePrice==null||!Number.isFinite(data.purchasePrice)||data.purchasePrice<0){ctx.info('Brak ceny zakupu','Wpisz cenę zakupu brutto. Świadome 0 jest dozwolone.');return false;}
    if(data.purchaseVat!==undefined&&(!Number.isFinite(data.purchaseVat)||data.purchaseVat<0||data.purchaseVat>100)){ctx.info('Sprawdź VAT','Wpisz stawkę od 0 do 100%.');return false;}
    if(['laminat','hdf','blat','splashback'].includes(data.materialType)&&!['sheetWidthMm','sheetHeightMm','thicknessMm'].every(key=>Number.isFinite(data[key])&&data[key]>0)){ctx.info('Brak formatu','Wpisz szerokość, długość i grubość materiału.');return false;}
    return true;
  }
  function validateAccessoryForm(data){
    if(!String(data && data.name || '').trim()){ ctx.info('Brak nazwy', 'Wprowadź nazwę akcesorium, zanim je zapiszesz.'); return false; }
    if(!String(data && data.manufacturer || '').trim()){ ctx.info('Brak producenta', 'Wybierz producenta akcesorium.'); return false; }
    if(data.vatRate!==''&&(!Number.isFinite(data.vatRate)||data.vatRate<0||data.vatRate>100)){ctx.info('Sprawdź VAT','Wpisz stawkę od 0 do 100%.');return false;}
    if(!(Number(data.purchasePriceGross)>0||Number(data.catalogPriceGross)>0||Number(data.catalogPriceNet)>0||
      Number(data.bundleComponentsPurchaseGross)>0)){
      ctx.info('Brak ceny zakupu','Uzupełnij cenę dostawcy lub koszt składników zestawu.');return false;
    }
    if(FC.hardwareCatalog && typeof FC.hardwareCatalog.uniqueTypeConflict === 'function'){
      const conflict = FC.hardwareCatalog.uniqueTypeConflict(ctx.currentList(), data, ctx.appUiState() && ctx.appUiState().editingId);
      if(conflict){
        ctx.info('Duplikat wymagań technicznych u producenta', 'Dla tego producenta, kategorii i tych samych cech technicznych używanych do porównania istnieje już pozycja: ' + String(conflict.name || conflict.symbol || conflict.id || '—') + '. Nazwa techniczna jest tylko podglądem; blokada duplikatu opiera się na parametrach oznaczonych „Użyj do porównania”.');
        return false;
      }
    }
    return true;
  }
  function validateServiceForm(data){
    if(data.cartridgeCoverageM!==undefined&&!(data.cartridgeCoverageM>0)){
      ctx.info('Sprawdź wydajność kartusza','Wpisz dodatnią liczbę metrów na kartusz.');return false;
    }
    if(!String(data && data.name || '').trim()){ ctx.info('Brak nazwy', 'Wprowadź nazwę usługi, zanim ją zapiszesz.'); return false; }
    if(!String(data && data.category || '').trim()){ ctx.info('Brak kategorii', 'Wybierz kategorię usługi.'); return false; }
    if((data.supplierCutPurchaseGross!==undefined&&data.supplierCutPurchaseGross!==''&&(!Number.isFinite(data.supplierCutPurchaseGross)||data.supplierCutPurchaseGross<0))||
       (data.supplierCutPurchaseVat!==undefined&&data.supplierCutPurchaseVat!==''&&(!Number.isFinite(data.supplierCutPurchaseVat)||data.supplierCutPurchaseVat<0||data.supplierCutPurchaseVat>100))){
      ctx.info('Sprawdź koszt zakupu', 'Wpisz nieujemną kwotę oraz VAT od 0 do 100%.');return false;
    }
    if(ctx.currentListKind && ctx.currentListKind() === 'quoteRates'){
      const labor = FC.laborCatalog || {};
      const isHourly = data && (data.isHourlyRate === true || (labor.isHourlyRateDefinition && labor.isHourlyRateDefinition(data)));
      if(!isHourly){
        if((data.quantityMode==='tiers'&&!labor.validTiers?.(data.quantityTiers))||
          (data.volumeTimeMode==='tiers'&&!labor.validTiers?.(data.volumeTimeTiers))){
          ctx.info('Sprawdź progi','Zacznij od 0 lub 1. Przedziały muszą się stykać, np. 0–0,5 oraz 0,5+. Przy progach sztuk zachowaj kolejne liczby.');
          return false;
        }
        const factory=labor.isFactoryAutomaticDefinition?.(ctx.currentEditedItem?.())===true;
        const source=String(data.quantitySource||'').trim();
        if(factory && data.automationMode==='manual'){
          ctx.info('Automat fabryczny', 'Nie można zmienić trybu automatu fabrycznego.');
          return false;
        }
        if(factory){
          const id=String(ctx.currentEditedItem?.()?.id||'');
          const canonical=(labor.DEFAULT_LABOR_DEFINITIONS||[]).find(row=>row.id===id);
          if(String(canonical?.quantitySource||'') && !source){
            ctx.info('Brak źródła automatu', 'Automat fabryczny wymaga źródła ilości, również po zmianie formuły.');
            return false;
          }
          if(!String(canonical?.quantitySource||'') && source){
            ctx.info('Niewspierane źródło', 'Ten fabryczny automat ma własny mechanizm naliczania; nie można mu dodać źródła ilości.');
            return false;
          }
        }else if(data.automationMode==='automatic'){
          const api=FC.workQuantitySources;
          const resolved=api?.find?.(source);
          if(!source || !resolved || !api?.canUseAsQuantitySource?.(resolved) || source.startsWith('transport.') || source.startsWith('carrying.')){
            ctx.info('Brak obsługiwanego źródła automatu', 'Wybierz aktywne, liczbowe źródło ilości obsługiwane dla czynności szafki. Źródła transportu i wnoszenia mają własny automat.');
            return false;
          }
        }
        const conditionsApi = ctx.priceModalLaborConditions || null;
        if(conditionsApi && typeof conditionsApi.validate === 'function'){
          const result = conditionsApi.validate();
          if(!result || !result.ok){
            ctx.info('Niekompletny warunek zastosowania', String((result && result.message) || 'Uzupełnij wybrane warunki albo usuń niepełny wiersz.'));
            return false;
          }
        }
        return true;
      }
      const existing = ctx.currentList ? ctx.currentList() : [];
      const editing = ctx.currentEditedItem ? ctx.currentEditedItem() : null;
      const oldCode = editing && labor.isHourlyRateDefinition && labor.isHourlyRateDefinition(editing)
        ? (editing.rateKey || editing.rateCode || editing.rateType)
        : '';
      try{
        if(labor.validateRateProfile){
          const result = labor.validateRateProfile(data, existing.filter((row)=> !editing || String(row.id) !== String(editing.id)), { oldCode });
          if(!result || !result.ok){ ctx.info('Nie można zapisać stawki godzinowej', String((result && result.message) || 'Sprawdź kod techniczny, nazwę i kwotę.')); return false; }
        }
      }catch(err){ ctx.info('Nie można zapisać stawki godzinowej', String(err && err.message ? err.message : 'Sprawdź dane stawki.')); return false; }
    }
    return true;
  }
  function editedTimestamp(){ try{ return new Date().toISOString(); }catch(_){ return String(Date.now()); } }
  function markPriceAsUserEdited(payload){
    return Object.assign({}, payload || {}, { starterPrice:false, priceUserEditedAt:editedTimestamp() });
  }

  function upsertCurrentList(payload){
    const next = ctx.currentList();
    const editingId = ctx.appUiState().editingId;
    if(editingId){
      const idx = next.findIndex((item)=> String(item && item.id) === String(editingId));
      if(idx >= 0){
        next[idx] = Object.assign({}, next[idx], payload, { id:next[idx].id });
        if(ctx.currentListKind()==='materials')for(const key of ['purchasePrice','purchaseVat'])if(!Object.hasOwn(payload,key))delete next[idx][key];
        if(ctx.currentListKind()==='accessories'&&!Object.hasOwn(payload,'manualBaseGross'))delete next[idx].manualBaseGross;
      }
      else next.push(Object.assign({ id:editingId }, payload));
    }else next.push(Object.assign({ id:FC.utils.uid() }, payload));
    return ctx.saveCurrentList(next) === true;
  }

  function saveMaterialFromForm(){
    const data = ctx.getCurrentMaterialDraft(); if(!validateMaterialForm(data)) return false;
    const old=ctx.currentEditedItem?.();
    if(!old||old.purchasePrice!==data.purchasePrice)data.priceUpdatedAt=new Date().toISOString().slice(0,10);
    if(old?.purchaseEstimated&&old.purchasePrice!==data.purchasePrice)data.purchaseEstimated=false;
    data.aliases=Array.from(new Set([...(old?.aliases||[]),...(old&&old.name!==data.name?[old.name]:[])])).filter(Boolean);
    if(!upsertCurrentList(markPriceAsUserEdited(Object.assign({}, data, { price:Number(data.price) || 0, hasGrain:!!data.hasGrain })))) return false;
    const completed=()=>{try{ctx.doClosePriceItemModal({persist:false});ctx.renderPriceModal();try{renderCabinetModal();}catch(_){}}catch(_){try{ctx.info('Zapisano materiał','Zmiany zapisano, ale odświeżenie widoku nie powiodło się. Otwórz ponownie cennik.');}catch(_){}}};
    if(FC.applicationWrite?.afterCommit){ctx.appUiState().editingId=null;ctx.persistUi();FC.applicationWrite.afterCommit(completed);}
    else{ctx.doClosePriceItemModal();ctx.renderPriceModal();try{renderCabinetModal();}catch(_){}}
    return true;
  }
  function saveAccessoryFromForm(){
    const data = ctx.getCurrentAccessoryDraft(); if(!validateAccessoryForm(data)) return false;
    const old=ctx.currentEditedItem?.();
    if(old&&old.priceUpdatedAt===data.priceUpdatedAt&&Number(old.catalogPriceGross)!==Number(data.catalogPriceGross)){
      data.priceUpdatedAt=new Date().toISOString().slice(0,10);
      data.supplierPrices=(data.supplierPrices||[]).map(row=>row.supplierId===data.supplierId?{...row,priceDate:data.priceUpdatedAt}:row);
    }
    let payload = Object.assign({}, data, { price:Number(data.price) || 0 });
    try{
      if(FC.hardwareCatalog && typeof FC.hardwareCatalog.normalizeAccessory === 'function') payload = FC.hardwareCatalog.normalizeAccessory(payload, FC.utils && FC.utils.uid);
    }catch(_){ }
    if(!upsertCurrentList(markPriceAsUserEdited(payload))) return false;
    ctx.doClosePriceItemModal(); ctx.renderPriceModal(); return true;
  }
  function saveServiceFromForm(){
    try{ if(ctx.currentListKind() === 'quoteRates' && FC.wycenaCore && typeof FC.wycenaCore.ensureServiceCatalogInRuntime === 'function') FC.wycenaCore.ensureServiceCatalogInRuntime(); }catch(_){ }
    const data = ctx.getCurrentServiceDraft(); if(!validateServiceForm(data)) return false;
    let payload = markPriceAsUserEdited(Object.assign({}, data, { price:Number(data.price) || 0 }));
    try{
      if(ctx.currentListKind() === 'quoteRates' && FC.laborCatalog && typeof FC.laborCatalog.normalizeDefinition === 'function') payload = FC.laborCatalog.normalizeDefinition(payload);
    }catch(_){ }
    if(!upsertCurrentList(payload)) return false;
    ctx.doClosePriceItemModal(); ctx.renderPriceModal(); return true;
  }
  async function saveActivePriceItem(){
    if(!ctx.runtimeState.itemModalOpen) return false;
    if(!ctx.isItemDirty()) return ctx.requestClosePriceItemModal('exit');
    const ok = await ctx.confirmSave(); if(!ok) return false;
    const formKind = ctx.currentConfig().formKind;
    if(formKind === 'material') return saveMaterialFromForm();
    if(formKind === 'accessory') return saveAccessoryFromForm();
    return saveServiceFromForm();
  }
  async function deletePriceItem(item){
    if(ctx.currentListKind && ctx.currentListKind() === 'quoteRates' && item && item.nonDeletable === true){
      ctx.info('Nie można usunąć stawki', 'Ta stawka jest systemowa albo już używana jako profil godzinowy. Możesz zmienić jej nazwę, kwotę albo odznaczyć „Aktywna”.');
      return false;
    }
    if(ctx.currentListKind && ctx.currentListKind() === 'quoteRates' && FC.laborCatalog && typeof FC.laborCatalog.isDefaultLaborDefinitionRow === 'function' && FC.laborCatalog.isDefaultLaborDefinitionRow(item)){
      ctx.info('Nie można usunąć pozycji startowej', 'To jest domyślna pozycja programu. Żeby jej nie liczyć, ustaw cenę 0 albo odznacz „Aktywna” w edycji pozycji. Dzięki temu program nie odtworzy jej ponownie jako ceny startowej.');
      return false;
    }
    const ok = await ctx.confirmDelete(); if(!ok) return false;
    const next = ctx.currentList().filter((row)=> String(row.id) !== String(item && item.id));
    if(ctx.saveCurrentList(next) !== true) return false;
    if(String(ctx.appUiState().editingId || '') === String(item && item.id || '')) ctx.doClosePriceItemModal();
    ctx.renderPriceModal();
    try{ renderCabinetModal(); }catch(_){ }
    return true;
  }
  function deleteActivePriceItem(){ const item = ctx.currentEditedItem(); if(!item) return false; return deletePriceItem(item); }

  Object.assign(ctx, { saveMaterialFromForm, saveAccessoryFromForm, saveServiceFromForm, saveActivePriceItem, deletePriceItem, deleteActivePriceItem });
})();
