// js/app/settings/company-profile-store.js
// Dane firmy, adres startowy transportu i konfiguracja darmowej integracji OpenRouteService.

(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const FC = root.FC;
  const STORAGE_KEY = (FC.constants && FC.constants.STORAGE_KEYS && FC.constants.STORAGE_KEYS.companyProfile) || 'fc_company_profile_v1';

  const DEFAULT_COMPANY_PROFILE = Object.freeze({
    company:{
      displayName:'Stolarnia Format',
      legalName:'Stolarnia Format Paweł Tadajczyk',
      ownerName:'Paweł Tadajczyk',
      nip:'7281003180',
      regon:'470019679',
      addressLine:'ul. Retkińska 29',
      postalCode:'94-012',
      city:'Łódź',
      country:'Polska',
      phone:'504-094-799',
      email:'biuro@stolarnia.net',
      website:'stolarnia.net',
      notes:'Telefon kontaktowy ustawiony według danych użytkownika programu.'
    },
    transport:{
      provider:'openrouteservice',
      apiKey:'',
      profile:'driving-car',
      billingMode:'round_trip',
      roundingKm:1,
      minimumBillableKm:2,
      minimumTravelMin:5,
      roundingTravelMin:1,
      fuelLitersPer100Km:10,
      fuelPricePerLiter:7,
      vehicleCostMultiplier:2,
      attribution:'© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors'
    },
    meta:{ updatedAt:'' }
  });

  function text(value){ return String(value == null ? '' : value).trim(); }
  function number(value, fallback){
    if(value == null || value === '') return fallback ?? 0;
    const n = Number(String(value).replace(',', '.'));
    return Number.isFinite(n) ? n : (Number.isFinite(fallback) ? fallback : 0);
  }
  function deepClone(value){
    try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return Object.assign({}, value || {}); }
  }
  function getStorage(){ try{ return root.localStorage || null; }catch(_){ return null; } }

  const VEHICLE_COSTS=[['Ubezpieczenie',1800,0],['Przeglądy',300,23],['Naprawy',3500,23],['Opony',1200,23],['Rezerwa na wymianę',6000,0],['Pozostałe',700,23]];
  function defaultVehicles(){
    return [
      {id:'van',name:'Dostawczy',fuel:'ON',litres:10,price:7,multiplier:1,km:20000,fuelVat:23,deduction:'',maintenance:VEHICLE_COSTS.map(([name,gross,vat])=>({name,gross,vat,months:[]}))},
      {id:'car',name:'Osobowy',fuel:'Benzyna',litres:12,price:7,multiplier:2,km:'',fuelVat:23,deduction:'',maintenance:[]},
    ];
  }
  function normalizeVehicle(row){
    const decimal=value=>value==null||text(value)===''?'':Math.max(0,number(value,0));
    const percent=value=>value==null||text(value)===''?'':Math.min(100,decimal(value));
    return {id:text(row.id),name:text(row.name),fuel:text(row.fuel),litres:decimal(row.litres),price:decimal(row.price),multiplier:decimal(row.multiplier),
      km:decimal(row.km),fuelVat:percent(row.fuelVat),deduction:percent(row.deduction),maintenance:(row.maintenance||[]).map(cost=>({name:text(cost.name),
        gross:decimal(cost.gross),vat:percent(cost.vat),months:(cost.months||[]).map(entry=>({period:text(entry.period),gross:decimal(entry.gross),vat:percent(entry.vat)}))}))};
  }

  function vehicleBudget(vehicle,finance,months=FC.businessCosts?.consumableMonths?.()||[]){
    const numeric=value=>value!==''&&value!=null&&Number.isFinite(Number(value))&&Number(value)>=0;
    if(![vehicle.litres,vehicle.price,vehicle.multiplier,vehicle.fuelVat].every(numeric))return {error:'Sprawdź dane paliwa i VAT.'};
    const adjust=(gross,vat)=>{
      const deductible=vehicle.deduction!==''&&vehicle.deduction!=null?vehicle.deduction:finance?.deduction;
      const tax=gross-gross/(1+Number(vat||0)/100);
      return gross-tax*Number(deductible||0)/100;
    };
    let maintenanceGross=0,maintenanceNet=0;
    for(const entry of vehicle.maintenance||[]){
      const budget=Number(entry.gross||0)/12,costs=(entry.months||[]).filter(cost=>numeric(cost.gross));
      if((budget>0&&!numeric(entry.vat))||costs.some(row=>!numeric(row.vat)))return {error:'Sprawdź VAT utrzymania pojazdu.'};
      if(!months.length){maintenanceGross+=budget*12;maintenanceNet+=adjust(budget*12,entry.vat);continue;}
      for(const period of months){
        const actual=costs.filter(cost=>cost.period===period);
        for(const row of actual.length?actual:[{gross:budget,vat:entry.vat}]){
          maintenanceGross+=Number(row.gross||0);maintenanceNet+=adjust(Number(row.gross||0),row.vat);
        }
      }
    }
    if(maintenanceGross>0&&!(vehicle.km>0))return {error:'Podaj przebieg roczny dla kosztów utrzymania.'};
    const fuel=vehicle.litres*vehicle.price*vehicle.multiplier/100;
    const upkeep=vehicle.km>0?maintenanceGross/vehicle.km:0;
    return {id:vehicle.id,name:vehicle.name,fuel,upkeep,gross:fuel+upkeep,expense:adjust(fuel,vehicle.fuelVat)+(vehicle.km>0?maintenanceNet/vehicle.km:0)};
  }
  function vehicleRate(profile,purpose='delivery',selected,finance){
    const transport=profile?.transport,id=selected||transport?.vehicleDefaults?.[purpose];
    if(!id)return null;
    const vehicle=transport?.vehicles?.find(row=>row.id===id);
    return vehicle?vehicleBudget(vehicle,finance):{error:'Wybierz dostępny pojazd.'};
  }
  function procurement(transport){
    const saved=transport?.procurement;
    return {
      rates:{sheets:Math.max(0,number(saved?.rates?.sheets,200)),accessories:Math.max(0,number(saved?.rates?.accessories,50))},
      sources:(saved?.sources||[]).map(row=>({materialId:text(row.materialId),supplierId:text(row.supplierId)})),
    };
  }

  function normalizeCompany(src){
    const source = src && typeof src === 'object' ? src : {};
    const def = DEFAULT_COMPANY_PROFILE.company;
    return {
      // Explicit empty fields are a neutral profile, never another firm's data.
      displayName:text(source.displayName ?? def.displayName),
      legalName:text(source.legalName ?? def.legalName),
      ownerName:text(source.ownerName ?? def.ownerName),
      nip:text(source.nip ?? def.nip),
      regon:text(source.regon ?? def.regon),
      addressLine:text(source.addressLine ?? def.addressLine),
      postalCode:text(source.postalCode ?? def.postalCode),
      city:text(source.city ?? def.city),
      country:text(source.country ?? def.country),
      phone:text(source.phone ?? def.phone),
      email:text(source.email ?? def.email),
      website:text(source.website ?? def.website),
      notes:text(source.notes || '')
    };
  }

  function normalizeTransport(src){
    const source = src && typeof src === 'object' ? src : {};
    const def = DEFAULT_COMPANY_PROFILE.transport;
    const billing = text(source.billingMode || def.billingMode);
    const profile = text(source.profile || def.profile);
    return {
      provider:text(source.provider || def.provider) || 'openrouteservice',
      apiKey:text(source.apiKey || ''),
      profile:['driving-car','driving-hgv'].includes(profile) ? profile : 'driving-car',
      billingMode:['one_way','round_trip'].includes(billing) ? billing : 'round_trip',
      roundingKm:Math.max(0, number(source.roundingKm, def.roundingKm)),
      minimumBillableKm:Math.max(0, number(source.minimumBillableKm, def.minimumBillableKm)),
      minimumTravelMin:Math.max(0, number(source.minimumTravelMin, def.minimumTravelMin)),
      roundingTravelMin:Math.max(0, number(source.roundingTravelMin, def.roundingTravelMin)),
      fuelLitersPer100Km:Math.max(0, number(source.fuelLitersPer100Km, def.fuelLitersPer100Km)),
      fuelPricePerLiter:Math.max(0, number(source.fuelPricePerLiter, def.fuelPricePerLiter)),
      vehicleCostMultiplier:Math.max(0, number(source.vehicleCostMultiplier, def.vehicleCostMultiplier)),
      ...(Array.isArray(source.vehicles)?{vehicles:source.vehicles.map(normalizeVehicle),
        vehicleDefaults:{delivery:text(source.vehicleDefaults?.delivery),survey:text(source.vehicleDefaults?.survey)}}:{}),
      ...(source.procurement?{procurement:procurement(source)}:{}),
      attribution:text(source.attribution || def.attribution)
    };
  }

  function normalizeProfile(input){
    const src = input && typeof input === 'object' ? input : {};
    return {
      company:normalizeCompany(src.company || src),
      transport:normalizeTransport(src.transport),
      meta:{ updatedAt:text(src.meta && src.meta.updatedAt) }
    };
  }

  function read(){
    const storage = getStorage();
    if(!storage) return normalizeProfile(DEFAULT_COMPANY_PROFILE);
    try{
      const raw = storage.getItem(STORAGE_KEY);
      if(!raw) return normalizeProfile(DEFAULT_COMPANY_PROFILE);
      return normalizeProfile(JSON.parse(raw));
    }catch(_){ return normalizeProfile(DEFAULT_COMPANY_PROFILE); }
  }

  function write(input){
    const profile = normalizeProfile(input);
    profile.meta.updatedAt = new Date().toISOString();
    const storage = getStorage();
    if(!storage) return null;
    try{
      const raw = JSON.stringify(profile);
      if(storage.setItem(STORAGE_KEY, raw) === false || storage.getItem(STORAGE_KEY) !== raw) return null;
    }catch(_){ return null; }
    return profile;
  }

  function reset(){ return write(deepClone(DEFAULT_COMPANY_PROFILE)); }

  function companyAddress(profile){
    const c = normalizeProfile(profile || read()).company;
    return [c.addressLine, [c.postalCode, c.city].filter(Boolean).join(' '), c.country].filter(Boolean).join(', ');
  }

  function billingModeLabel(mode){
    return text(mode) === 'one_way' ? 'w jedną stronę' : 'tam i z powrotem';
  }

  function billableDistanceKm(distanceKm, profile){
    const p = normalizeProfile(profile || read());
    const oneWay = Math.max(0, number(distanceKm, 0));
    const adjusted = adjustedOneWay(oneWay, p.transport.minimumBillableKm, p.transport.roundingKm);
    return adjusted * (p.transport.billingMode === 'one_way' ? 1 : 2);
  }

  function adjustedOneWay(value, minimum, step){
    let result = Math.max(0, number(value, 0), number(minimum, 0));
    if(step > 0) result = Math.ceil((result - 1e-9) / step) * step;
    return result;
  }
  function billableTravelMin(minutes, profile){
    const t = normalizeProfile(profile || read()).transport;
    return adjustedOneWay(minutes, t.minimumTravelMin, t.roundingTravelMin);
  }
  function fuelPricePerKm(profile){
    const t = normalizeProfile(profile || read()).transport;
    return t.fuelLitersPer100Km / 100 * t.fuelPricePerLiter * t.vehicleCostMultiplier;
  }

  function buildSummary(profile){
    const p = normalizeProfile(profile || read());
    const c = p.company;
    const t = p.transport;
    const api = t.apiKey ? 'klucz OpenRouteService wpisany' : 'brak klucza OpenRouteService';
    return `${c.displayName || 'Firma'} • ${companyAddress(p) || 'brak adresu'} • ${billingModeLabel(t.billingMode)} • ${api}`;
  }

  FC.companyProfile = {
    STORAGE_KEY,
    DEFAULT_COMPANY_PROFILE:deepClone(DEFAULT_COMPANY_PROFILE),
    normalizeProfile,
    read,
    write,
    reset,
    companyAddress,
    billingModeLabel,
    billableDistanceKm,
    billableTravelMin,
    fuelPricePerKm,defaultVehicles,vehicleBudget,vehicleRate,procurement,
    buildSummary
  };
})();
