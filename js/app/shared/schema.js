// js/app/shared/schema.js
// Project schema (defaults + normalization). Loaded before js/app.js

(function(){
  'use strict';
  try{
    window.FC = window.FC || {};
    const utils = window.FC.utils;

    if(!window.FC.schema){
      const CURRENT_SCHEMA_VERSION = 12;

      const DEFAULT_PROJECT = {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        kuchnia: { cabinets: [], fronts: [], sets: [], settings: { roomHeight: 250, bottomHeight: 82, legHeight: 10, counterThickness: 3.8, gapHeight: 60, ceilingBlende: 10 }, preferences: {} },
        szafa: { cabinets: [], fronts: [], sets: [], settings: { roomHeight: 250, bottomHeight: 82, legHeight: 10, counterThickness: 1.8, gapHeight: 0, ceilingBlende: 5 }, preferences: {} },
        pokoj: { cabinets: [], fronts: [], sets: [], settings: { roomHeight: 250, bottomHeight: 82, legHeight: 5, counterThickness: 1.8, gapHeight: 0, ceilingBlende: 0 }, preferences: {} },
        lazienka: { cabinets: [], fronts: [], sets: [], settings: { roomHeight: 220, bottomHeight: 82, legHeight: 15, counterThickness: 2, gapHeight: 0, ceilingBlende: 0 }, preferences: {} }
      };

      const ROOMS = ['kuchnia','szafa','pokoj','lazienka'];

      const DEFAULT_ZONE_PREFERENCES = {
        bodyColor: '',
        frontMaterial: '',
        frontColor: '',
        backMaterial: '',
        openingSystem: ''
      };

      const DEFAULT_ROOM_PREFERENCES = {
        finishStandard: '',
        blendStandard: '',
        zones: {
          lower: { ...DEFAULT_ZONE_PREFERENCES },
          middle: { ...DEFAULT_ZONE_PREFERENCES },
          upper: { ...DEFAULT_ZONE_PREFERENCES }
        },
        hardwareManufacturer: ''
      };

      function text(v){ return String(v == null ? '' : v).trim(); }

      function normalizeZonePreferences(raw, legacy){
        const src = isPlainObject(raw) ? raw : {};
        const legacySrc = isPlainObject(legacy) ? legacy : {};
        return {
          bodyColor: text(src.bodyColor || legacySrc.bodyColor),
          frontMaterial: text(src.frontMaterial || legacySrc.frontMaterial),
          frontColor: text(src.frontColor || legacySrc.frontColor),
          ...(isPlainObject(src.frontLacquer)?{frontLacquer:clone(src.frontLacquer)}:{}),
          backMaterial: text(src.backMaterial || legacySrc.backMaterial),
          ...(['horizontal','vertical'].includes(src.handleOrientation) ? { handleOrientation:src.handleOrientation } : {}),
          openingSystem: text(src.openingSystem || legacySrc.openingSystem)
        };
      }

      function legacyZoneFor(src, zoneKey){
        const legacyOpening = text(src && src.openingSystem);
        if(zoneKey === 'upper') return {
          bodyColor: src && src.bodyColor,
          frontMaterial: src && src.frontMaterial,
          frontColor: src && src.frontColor,
          backMaterial: src && src.backMaterial,
          openingSystem: src && (src.openingSystemHanging || legacyOpening)
        };
        if(zoneKey === 'middle') return {
          bodyColor: src && src.bodyColor,
          frontMaterial: src && src.frontMaterial,
          frontColor: src && src.frontColor,
          backMaterial: src && src.backMaterial,
          openingSystem: src && (src.openingSystemModule || legacyOpening)
        };
        return {
          bodyColor: src && src.bodyColor,
          frontMaterial: src && src.frontMaterial,
          frontColor: src && src.frontColor,
          backMaterial: src && src.backMaterial,
          openingSystem: src && (src.openingSystemStanding || src.openingSystemLower || legacyOpening)
        };
      }

      function normalizeRoomPreferences(raw){
        const external = window.FC && window.FC.roomPreferences;
        if(external && typeof external.normalizeRoomPreferences === 'function') return external.normalizeRoomPreferences(raw);
        const src = isPlainObject(raw) ? raw : {};
        const rawZones = isPlainObject(src.zones) ? src.zones : {};
        return {
          finishStandard: text(src.finishStandard),
          blendStandard: text(src.blendStandard),
          zones: {
            lower: normalizeZonePreferences(rawZones.lower, legacyZoneFor(src, 'lower')),
            middle: normalizeZonePreferences(rawZones.middle, legacyZoneFor(src, 'middle')),
            upper: normalizeZonePreferences(rawZones.upper, legacyZoneFor(src, 'upper'))
          },
          hardwareProducers: (function(){
            const hp = isPlainObject(src.hardwareProducers) ? src.hardwareProducers : (isPlainObject(src.hardware) ? src.hardware : {});
            const legacy = text(src.hardwareManufacturer);
            return {
              hinges: text(hp.hinges || hp.hingesManufacturer || legacy),
              drawers: text(hp.drawers || hp.drawerSystemManufacturer || legacy),
              lifts: text(hp.lifts || hp.liftManufacturer || legacy),
              cargo: text(hp.cargo || hp.cargoManufacturer || legacy),
              accessories: text(hp.accessories || hp.accessoriesManufacturer || legacy)
            };
          })(),
          hardwareManufacturer: text(src.hardwareManufacturer)
        };
      }

      function clone(obj){
        try{ return (utils && utils.clone) ? utils.clone(obj) : JSON.parse(JSON.stringify(obj)); }
        catch(e){ return JSON.parse(JSON.stringify(obj || {})); }
      }
      function isPlainObject(v){
        return (utils && typeof utils.isPlainObject === 'function') ? utils.isPlainObject(v) : (!!v && typeof v === 'object' && !Array.isArray(v) && Object.prototype.toString.call(v) === '[object Object]');
      }
      function num(v, fallback){
        return (utils && typeof utils.num === 'function') ? utils.num(v, fallback) : (Number.isFinite(Number(v)) ? Number(v) : fallback);
      }

      function normalizeRoom(roomRaw, roomDefault){
        const room = isPlainObject(roomRaw) ? roomRaw : {};
        const def = roomDefault;

        const cabinets = Array.isArray(room.cabinets) ? room.cabinets : [];
        const fronts   = Array.isArray(room.fronts)   ? room.fronts   : [];
        const sets     = Array.isArray(room.sets)     ? room.sets     : [];

        const sRaw = isPlainObject(room.settings) ? room.settings : {};
        const sDef = def.settings;
        const preferences = normalizeRoomPreferences(room.preferences || def.preferences || DEFAULT_ROOM_PREFERENCES);

        const settings = {
          roomHeight: num(sRaw.roomHeight, sDef.roomHeight),
          bottomHeight: num(sRaw.bottomHeight, sDef.bottomHeight),
          legHeight: num(sRaw.legHeight, sDef.legHeight),
          counterThickness: num(sRaw.counterThickness, sDef.counterThickness),
          gapHeight: num(sRaw.gapHeight, sDef.gapHeight),
          ceilingBlende: num(sRaw.ceilingBlende, sDef.ceilingBlende),
          ...(['concept','adaptation','documentation'].includes(sRaw.designMode) ? {designMode:sRaw.designMode} : {}),
        };

        const calcTechDividers = (frontH) => {
          const fh = Number(frontH) || 0;
          if(!(fh > 74.5)) return 0;
          return Math.max(0, Math.ceil(((fh - 74.5) / 2) - 1e-9));
        };

        const leg = Number(settings.legHeight) || 0;
        const bottomFrontH = Math.max(0, (Number(settings.bottomHeight) || 0) - leg);

        const normCabinets = cabinets.map((c) => {
          if(!isPlainObject(c)) return c;
          const cab = { ...c };
          const d = isPlainObject(cab.details) ? { ...cab.details } : {};

          if(cab.subType === 'zmywarkowa'){
            const frontH = (Number(cab.height) || 0) - leg;
            d.techDividerCount = String(calcTechDividers(frontH));
            d.shelves = 0;
            cab.frontCount = 1;
          }

          if(cab.subType === 'lodowkowa'){
            const opt = d.fridgeOption ? String(d.fridgeOption) : 'zabudowa';
            if(opt === 'zabudowa'){
              const div = calcTechDividers(bottomFrontH);
              d.techDividerCount = String(div);
              d.shelves = 0;
              const lh = Number(settings.legHeight) || 0;
              const nh = Number(d.fridgeNicheHeight) || 0;
              if(nh > 0){
                cab.height = nh + (div * 1.8) + 3.6 + lh;
              }
            } else {
              d.techDividerCount = '0';
              d.shelves = 0;
            }
          }

          if(cab.subType === 'szuflady'){
            let lay = String(d.drawerLayout || '3_1_2_2');
            d.drawerLayout = lay;
            delete d.drawerCount;
            delete d.drawers;
            if(!d.drawerSystem) d.drawerSystem = 'skrzynkowe';
            if(!d.drawerBrand) d.drawerBrand = 'blum';
            if(!d.drawerModel) d.drawerModel = 'tandembox';
            if(!('innerDrawerType' in d)) d.innerDrawerType = 'brak';
            if(String(d.innerDrawerType || 'brak') === 'brak' || lay === '5_equal'){
              d.innerDrawerType = 'brak';
              d.innerDrawerCount = '0';
            } else if(lay === '3_equal'){
              const n = Math.min(3, Math.max(0, parseInt(d.innerDrawerCount, 10) || 0));
              d.innerDrawerCount = String(n > 0 ? n : 3);
            } else {
              const n = Math.min(2, Math.max(0, parseInt(d.innerDrawerCount, 10) || 0));
              d.innerDrawerCount = String(n > 0 ? n : 2);
            }

            let fc = 3;
            if(lay === '1_big') fc = 1;
            else if(lay === '2_equal') fc = 2;
            else if(lay === '5_equal') fc = 5;
            if(lay.startsWith('ratio:'))fc=window.FC.cabinetCutlist?.drawerRatios?.(lay)?.length??cab.frontCount;
            cab.frontCount = fc;
          }

          return { ...cab, details: d };
        });

        return {
          cabinets: normCabinets,
          fronts: clone(fronts),
          sets: clone(sets),
          settings,
          preferences
        };
      }

      function normalizeProject(raw){
        let data = isPlainObject(raw) ? raw : {};
        let ver = num(data.schemaVersion, 1);
        if (ver < 1) ver = 1;

        const mig = window.FC.migrations || {};
        if (ver < 2 && typeof mig.migrateV1toV2 === 'function') data = mig.migrateV1toV2(data);
        if (ver < 3 && typeof mig.migrateV2toV3 === 'function') data = mig.migrateV2toV3(data);
        if (ver < 4 && typeof mig.migrateV3toV4 === 'function') data = mig.migrateV3toV4(data);
        if (ver < 5 && typeof mig.migrateV4toV5 === 'function') data = mig.migrateV4toV5(data);
        if (ver < 6 && typeof mig.migrateV5toV6 === 'function') data = mig.migrateV5toV6(data);
        if (ver < 7 && typeof mig.migrateV6toV7 === 'function') data = mig.migrateV6toV7(data);
        if (ver < 8 && typeof mig.migrateV7toV8 === 'function') data = mig.migrateV7toV8(data);
        if (ver < 9 && typeof mig.migrateV8toV9 === 'function') data = mig.migrateV8toV9(data);
        if (ver < 10 && typeof mig.migrateV9toV10 === 'function') data = mig.migrateV9toV10(data);
        if (ver < 11 && typeof mig.migrateV10toV11 === 'function') data = mig.migrateV10toV11(data);

        const out = { schemaVersion: CURRENT_SCHEMA_VERSION };
        for (const r of ROOMS){
          out[r] = normalizeRoom(data[r], DEFAULT_PROJECT[r]);
        }
        for (const k of Object.keys(data)){
          if (!(k in out)) out[k] = data[k];
        }
        return out;
      }

      window.FC.schema = {
        CURRENT_SCHEMA_VERSION,
        DEFAULT_PROJECT,
        ROOMS,
        normalizeProject,
        normalizeRoom,
        normalizeRoomPreferences,
        DEFAULT_ROOM_PREFERENCES,
      };
    }
  }catch(_){ }
})();
