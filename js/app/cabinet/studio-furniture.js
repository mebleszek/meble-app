(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const subtype='mebel_niestandardowy';
  const categories=Object.freeze(['Stoły','Biurka','Regały','Szafy','Garderoby','Komody','Szafki','Biblioteczki',
    'Meble RTV','Kuchnie','Łazienki','Przedpokoje','Witryny','Kredensy','Bufety','Konsole','Ławki','Siedziska',
    'Łóżka','Zagłówki','Stoliki','Szafki nocne','Półki','Organizery','Kontenerki','Wyspy','Barki','Zabudowy wnęk',
    'Zabudowy pod schodami','Zabudowy pod skosem','Spiżarnie','Meble do pralni','Meble warsztatowe','Meble biurowe',
    'Meble dziecięce','Meble sklepowe','Recepcje','Ekspozytory','Meble modułowe','Meble wolnostojące','Inne']);
  const edgeKeys=['w1','w2','h1','h2'];
  const planes=['xy','xz','yz'];
  const dimensions=['x','y','z'];
  const fail=(code,message)=>{throw Object.assign(Error(message),{code});};
  const invalid=message=>fail('STUDIO_INVALID_MODEL',message);
  const isCabinet=cab=>cab?.subType===subtype;
  const id=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(value)&&!['constructor','prototype','__proto__'].includes(value);
  const name=value=>typeof value==='string'&&value.trim().length>0&&value.length<=160;
  const mm=(value,min)=>Number.isSafeInteger(value)&&value>=min&&value<=20000;
  const closed=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)
    &&keys.every(key=>Object.hasOwn(value,key))&&Object.keys(value).length===keys.length;

  function size(part){
    const {plane,a,b,thickness}=part;
    if(plane==='xy')return {x:a,y:b,z:thickness};
    if(plane==='xz')return {x:a,y:thickness,z:b};
    return {x:thickness,y:a,z:b};
  }

  function validate(model){
    if(!closed(model,['id','name','category','parts','connections','operations','noWork'])||!id(model.id)||!name(model.name)){
      invalid('Podaj nazwę mebla.');
    }
    if(!categories.includes(model.category))invalid('Wybierz kategorię mebla.');
    if(!Array.isArray(model.parts)||!model.parts.length||model.parts.length>100)invalid('Dodaj od 1 do 100 formatek.');
    const ids=new Set();
    for(const part of model.parts){
      if(!closed(part,['id','name','x','y','z','a','b','thickness','plane','materialId','grain','edges'])
        ||!id(part.id)||ids.has(part.id)||!name(part.name)||!id(part.materialId)||!planes.includes(part.plane)
        ||!dimensions.every(axis=>mm(part[axis],0))||![part.a,part.b,part.thickness].every(n=>mm(n,1))
        ||!['default','horizontal','vertical','none'].includes(part.grain)||!closed(part.edges,edgeKeys)
        ||!edgeKeys.every(key=>typeof part.edges[key]==='boolean'))invalid('Sprawdź dane formatki: '+(part?.name||'bez nazwy')+'.');
      ids.add(part.id);
    }
    const solids=model.parts.map(part=>({part,lens:size(part)}));
    for(const [index,left] of solids.entries()){
      const overlap=solids.slice(index+1).find(right=>dimensions.every(axis=>left.part[axis]<right.part[axis]+right.lens[axis]
        &&right.part[axis]<left.part[axis]+left.lens[axis]));
      if(overlap)invalid('Formatki „'+left.part.name+'” i „'+overlap.part.name+'” przecinają się.');
    }
    for(const [key,endpoints] of [['connections',['from','to']],['operations',['partId']]]){
      if(!Array.isArray(model[key])||model[key].length>200)invalid('Sprawdź liczbę połączeń i czynności.');
      const unique=new Set();
      const assignments=new Set();
      for(const row of model[key]){
        if(!closed(row,['id','rateId','qty',...endpoints])||!id(row.id)||unique.has(row.id)||!id(row.rateId)
          ||!Number.isFinite(row.qty)||!(row.qty>0&&row.qty<=10000)||!endpoints.every(field=>ids.has(row[field]))||row.from===row.to&&key==='connections'){
          invalid('Sprawdź wybrane formatki, pozycję cennika i ilość.');
        }
        unique.add(row.id);
        const assignment=[row.rateId,...endpoints.map(field=>row[field]).sort()].join('/');
        if(assignments.has(assignment))invalid('Ta czynność jest już przypisana do wybranych formatek. Zmień jej ilość.');
        assignments.add(assignment);
      }
    }
    if(typeof model.noWork!=='boolean'||(model.noWork&&(model.connections.length||model.operations.length)))invalid('Sprawdź zakres robocizny.');
    return model;
  }

  function bounds(model){
    const box={x:0,y:0,z:0};
    for(const part of model.parts){
      const extents=size(part);
      for(const axis of dimensions)box[axis]=Math.max(box[axis],part[axis]+extents[axis]);
    }
    return box;
  }

  function toCabinet(model,ownerId,previous){
    const {x,y,z}=bounds(validate(model));
    return {...previous,id:ownerId,type:'stojąca',subType:subtype,width:x/10,height:z/10,depth:y/10,
      frontCount:0,backMaterial:'brak',bodyPcvMode:'body',details:{legHeightCm:0},studioFurniture:model};
  }

  function validateCabinet(cab){
    const expected=toCabinet(cab.studioFurniture,cab.id);
    if(cab.setId||cab.type!==expected.type||cab.frontCount!==0||['width','height','depth'].some(key=>cab[key]!==expected[key])){
      invalid('Wymiary mebla muszą odpowiadać formatkom Studio.');
    }
  }

  function cutParts(model,{requireMaterials=true}={}){
    const materials=FC.catalogSelectors?.getSheetMaterials?.()||[];
    return validate(model).parts.map(part=>{
      const matching=materials.filter(row=>row.id===part.materialId);
      const catalog=matching.length===1?matching[0]:null;
      if(requireMaterials&&(!catalog||Number(catalog.thicknessMm)!==part.thickness||!catalog.sheetWidthMm||!catalog.sheetHeightMm)){
        fail('STUDIO_MATERIAL_UNCONFIRMED','Sprawdź materiał i grubość formatki „'+part.name+'” w Studio mebli.');
      }
      if(requireMaterials&&catalog.materialType!=='laminat'&&Object.values(part.edges).some(Boolean)){
        fail('STUDIO_EDGE_UNCONFIRMED','Sprawdź PCV formatki „'+part.name+'”. Obecny cennik PCV obsługuje laminat.');
      }
      return {name:part.name,qty:1,a:part.a/10,b:part.b/10,dims:part.a+' × '+part.b+' mm',
        material:catalog?.name||part.materialId,materialThicknessMm:part.thickness,studioMaterialId:part.materialId,
        studioEdges:part.edges,studioGrain:part.grain,partRoleIds:['studio.'+part.id]};
    });
  }

  function laborDefinitions(rows=FC.catalogSelectors?.getQuoteRates?.()||[]){
    const api=FC.laborCatalog;
    return rows.map(row=>api.normalizeDefinition(row)).filter(row=>row.active!==false&&!row.isHourlyRate
      &&!api.isAutomaticDefinition(row)&&!row.conditions?.length&&(row.billingScope||'standard')==='standard');
  }

  function labor(model,defs,rateTable){
    validate(model);
    if(!model.noWork&&!model.connections.length&&!model.operations.length){
      fail('STUDIO_LABOR_UNCONFIRMED','Dodaj połączenie lub czynność dla „'+model.name+'” albo potwierdź brak dodatkowych prac.');
    }
    const api=FC.laborCatalog,available=laborDefinitions(defs),rates=rateTable||api.buildHourlyRates(defs||FC.catalogSelectors.getQuoteRates());
    const {x,y,z}=bounds(model),volumeM3=x*y*z/1e9;
    return [...model.connections,...model.operations].map(row=>{
      const matches=available.filter(def=>def.id===row.rateId);
      if(matches.length!==1)fail('STUDIO_LABOR_UNCONFIRMED','Sprawdź pozycję cennika „'+row.rateId+'” dla „'+model.name+'”.');
      const calc=api.calculateDefinition(matches[0],{quantity:row.qty,volumeM3,hourlyRates:rates});
      if(!calc||!Number.isFinite(calc.total)||!Number.isFinite(calc.pricedHours)){
        fail('STUDIO_LABOR_UNCONFIRMED','Brak pełnej stawki dla czynności „'+matches[0].name+'”.');
      }
      return {id:row.id,calc};
    });
  }

  function copy(model,newId){
    const out=JSON.parse(JSON.stringify(model)),map=new Map(out.parts.map(part=>[part.id,newId()]));
    out.id=newId();
    for(const part of out.parts)part.id=map.get(part.id);
    out.connections=out.connections.map(row=>({...row,id:newId(),from:map.get(row.from),to:map.get(row.to)}));
    out.operations=out.operations.map(row=>({...row,id:newId(),partId:map.get(row.partId)}));
    return out;
  }

  function validateLibrary(rows){
    if(!Array.isArray(rows)||new Set(rows.map(row=>row?.id)).size!==rows.length)invalid('Sprawdź bibliotekę Studio mebli.');
    rows.forEach(validate);
    // Biblioteka jest częścią jednego synchronizowanego rekordu ustawień, którego limit wynosi 128 KiB.
    if(new TextEncoder().encode(JSON.stringify(rows)).length>112*1024)invalid('Biblioteka przekracza rozmiar synchronizowanego rekordu.');
    return rows;
  }

  FC.studioFurniture={subtype,categories,planes,edgeKeys,isCabinet,validate,validateCabinet,validateLibrary,bounds,size,
    toCabinet,cutParts,laborDefinitions,labor,copy};
})(typeof window!=='undefined'?window:globalThis);
