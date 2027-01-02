(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  const BACKUP_KEYS = {
    hardwareSuppliers: 'fc_hardware_suppliers_v1',
    hardwareSettings: 'fc_hardware_settings_v1',
    hardwareCategories: 'fc_hardware_categories_v1',
    hardwareTypes: 'fc_hardware_types_v1',
    hardwareTechnicalParams: 'fc_hardware_technical_params_v1',
  };

  const LEGACY_KEYS = {
    hardwareSuppliers: 'hardwareSuppliers',
    hardwareSettings: 'hardwareSettings',
    hardwareCategories: 'hardwareCategories',
    hardwareTypes: 'hardwareTypes',
    hardwareTechnicalParams: 'hardwareTechnicalParams',
  };

  function cloneFallback(value, cloneFn){
    try{ return typeof cloneFn === 'function' ? cloneFn(value) : JSON.parse(JSON.stringify(value)); }
    catch(_){ return value; }
  }

  function hasManagedKey(key){
    return Object.prototype.hasOwnProperty.call(BACKUP_KEYS, String(key || ''));
  }

  function resolveKey(constantsKeys, logicalKey){
    const key = String(logicalKey || '');
    return (constantsKeys && constantsKeys[key]) || BACKUP_KEYS[key] || key;
  }

  function legacyKey(logicalKey){
    return LEGACY_KEYS[String(logicalKey || '')] || '';
  }

  function readRaw(storage, key){
    try{
      if(storage && typeof storage.getRaw === 'function') return storage.getRaw(key);
      if(typeof localStorage !== 'undefined') return localStorage.getItem(key);
    }catch(_){ }
    return null;
  }

  function removeRaw(storage, key){
    try{
      if(storage && typeof storage.removeRaw === 'function') storage.removeRaw(key);
      else if(typeof localStorage !== 'undefined') localStorage.removeItem(key);
    }catch(_){ }
  }

  function parseJson(raw, fallback, cloneFn){
    if(typeof raw !== 'string' || raw === '') return cloneFallback(fallback, cloneFn);
    try{ return JSON.parse(raw); }
    catch(_){ return cloneFallback(fallback, cloneFn); }
  }

  function readJSON(storage, constantsKeys, logicalKey, fallback, cloneFn){
    const primary = resolveKey(constantsKeys, logicalKey);
    const legacy = legacyKey(logicalKey);
    const primaryRaw = readRaw(storage, primary);
    if(primaryRaw != null) return parseJson(primaryRaw, fallback, cloneFn);
    if(legacy && legacy !== primary){
      const legacyRaw = readRaw(storage, legacy);
      if(legacyRaw != null) return parseJson(legacyRaw, fallback, cloneFn);
    }
    return cloneFallback(fallback, cloneFn);
  }

  // Success preserves the data-returning API; failure is explicit and never falls back to a second writer.
  function writeJSON(storage, constantsKeys, logicalKey, value){
    const primary = resolveKey(constantsKeys, logicalKey);
    const legacy = legacyKey(logicalKey);
    try{
      const raw = JSON.stringify(value);
      if(storage && typeof storage.setJSON === 'function'){
        if(storage.setJSON(primary, value) === false) throw new Error('Magazyn odrzucił zapis.');
      }else if(typeof localStorage !== 'undefined'){
        if(localStorage.setItem(primary, raw) === false) throw new Error('Magazyn odrzucił zapis.');
      }
      else throw new Error('Magazyn danych jest niedostępny.');
      if(readRaw(storage, primary) !== raw) throw new Error('Nie potwierdzono zapisanej wartości.');
    }catch(cause){
      const error = new Error('Nie udało się zapisać danych globalnych (' + primary + '). Spróbuj ponownie.');
      error.code = 'GLOBAL_WRITE_FAILED';
      error.key = primary;
      error.cause = cause;
      throw error;
    }
    // LOCAL-FIRST reconciles the settings aliases after this transaction.
    // Removing a populated alias here would look like a second, conflicting change.
    const managed=logicalKey==='hardwareSettings'&&value?.subcontractors&&window.FC?.applicationWrite?.globals;
    if(!managed&&legacy && legacy !== primary && readRaw(storage, legacy) != null) removeRaw(storage, legacy);
    return value;
  }

  FC.catalogStoragePolicy = {
    BACKUP_KEYS,
    LEGACY_KEYS,
    hasManagedKey,
    resolveKey,
    legacyKey,
    readJSON,
    writeJSON,
  };
})();
