(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const keyName = 'fc_cabinet_appearance_v1';
  const types = ['stojąca','moduł','wisząca'];
  const styles = {technical:'Techniczny',handles:'Z uchwytami',contrast:'Kontrastowy'};
  const drawers = {'1_big':[1],'2_equal':[1,1],'3_equal':[1,1,1],'3_1_2_2':[1,2,2],'5_equal':[1,1,1,1,1]};
  const hoodDrawerDefault = 4;
  const appliances = Object.freeze({
    'free-fridge':{label:'Lodówka wolnostojąca',aspect:2.9},
    'built-in-fridge':{label:'Lodówka do zabudowy',aspect:2.9},
    tall:{label:'Piekarnik wysoki',aspect:1},
    compact:{label:'Piekarnik niski',aspect:.75},
    microwave:{label:'Mikrofala do zabudowy',aspect:.65},
    dishwasher:{label:'Zmywarka do zabudowy',aspect:1.28},
    hood:{label:'Okap w zabudowie / teleskopowy',aspect:.29},
    'under-hood':{label:'Okap podszafkowy',aspect:.19},
    'hood-chimney':{label:'Okap kominowy',aspect:.67},
    'hood-island':{label:'Okap wyspowy',aspect:.67},
    hob:{label:'Płyta indukcyjna / ceramiczna',aspect:.81},
    'gas-hob':{label:'Płyta gazowa',aspect:.81},
    sink:{label:'Zlew',aspect:.76},
    washer:{label:'Pralka do zabudowy',aspect:1.34},
    dryer:{label:'Suszarka do zabudowy',aspect:1.34},
    'coffee-machine':{label:'Ekspres do zabudowy',aspect:.75},
    'warming-drawer':{label:'Podgrzewacz szufladowy',aspect:.27}
  });
  const applianceStyles = {technical:'Szkic techniczny',contrast:'Szkic kontrastowy'};
  const dimensionKey = 'dimensions';
  const dimensionNames = {width:'Szerokość',height:'Wysokość',depth:'Głębokość'};
  const legSetbackMm = 70;
  const dishwasherKickMm = 120;
  const deviceDepths = {
    'free-fridge':660,'built-in-fridge':540,tall:550,compact:550,microwave:330,dishwasher:550,
    hood:285,'under-hood':280,'hood-chimney':480,'hood-island':580,washer:540,dryer:570,
    'coffee-machine':380,'warming-drawer':540
  };
  const countertopSizes = {sink:[560,500],hob:[590,520],'gas-hob':[590,520]};
  const depthLimit = kind=>['tall','compact','dishwasher'].includes(kind)?550:3000;
  const applianceKey = kind => 'appliance:'+kind;
  function opening(cab){
    const system=String(cab.openingSystem||'').trim().toLowerCase();
    if(system==='korytkowy')return cab.details?.kitchen?.mill?'mill':'channel';
    if(system==='uchwyt klienta')return 'customer';
    if(system==='ukw')return 'edge';
    if(system==='frez ukw'||system==='frez ukw wybiórczy')return 'mill';
    return '';
  }
  // The cut front already includes extensions. Distribute that excess only in the views.
  function faceOverhang(cab,part,height){
    const k=cab.details?.kitchen;
    if(!k||cab.type!=='wisząca'||part.kind!=='door'||part.y!==0||part.h<=1)return null;
    const extra=Math.round((part.h-1)*height);
    const top=Math.min(extra,k.topExtension||0);
    const bottom=Math.min(extra-top,k.bottomExtension||0);
    return top||bottom?{top,bottom}:null;
  }
  const applianceSubTypes = Object.freeze({
    okap_podszafkowy:'under-hood',okap_teleskopowy:'hood',okap_kominowy:'hood-chimney',okap_wyspowy:'hood-island',
    mikrofalowka:'microwave',pralka:'washer',suszarka:'dryer',ekspres:'coffee-machine',
    ekspres_do_zabudowy:'coffee-machine',podgrzewacz:'warming-drawer',podgrzewacz_szufladowy:'warming-drawer'
  });

  function variants(sub){
    if(sub==='szuflady') return [
      ['1 szuflada',{drawerLayout:'1_big'}],['2 równe',{drawerLayout:'2_equal'}],['3 równe',{drawerLayout:'3_equal'}],
      ['1 mała i 2 duże',{drawerLayout:'3_1_2_2'}],['5 równych',{drawerLayout:'5_equal'}]
    ];
    if(sub==='lodowkowa') return [['Wolnostojąca',{fridgeOption:'wolnostojaca'}],['Do zabudowy',{fridgeOption:'zabudowa',fridgeFrontCount:2}]];
    if(sub==='okap') return [['Z szufladką',{hoodVariant:'z_szufladka',hoodDrawerHeightCm:hoodDrawerDefault}],['Podszafkowy',{hoodVariant:'podszafkowa'}]];
    if(sub==='piekarnikowa') return Object.entries(FC.ovenModule.types).map(([kind,row])=>[row.label,{ovenHeight:row.heightMm/10,ovenModule:{appliances:[{kind,heightMm:row.heightMm}],cover:'door'}}]);
    if(sub==='rogowa_slepa') return [['Półki',{cornerOption:'polki',blindPart:30}],['Nerka',{cornerOption:'nerka',blindPart:30}],['Magic Corner',{cornerOption:'magic_corner',blindPart:30}]];
    if(sub==='narozna_l'){
      const dimensions = {gl:70,gp:36,st:60,sp:33};
      return [['Półki',{...dimensions,cornerOption:'polki'}],['Karuzela',{...dimensions,cornerOption:'karuzela'}]];
    }
    if(sub==='dolna_podblatowa') return [['Drzwi',{podFrontMode:'drzwi'}],['Szuflady',{podFrontMode:'szuflady'}],['Otwarta',{podFrontMode:'brak'}]];
    if(sub==='zlewowa') return [['Drzwi',{sinkFront:'drzwi'}],['Szuflada',{sinkFront:'szuflada'}]];
    if(sub==='zmywarkowa') return [['45 cm',{dishWasherWidth:'45'}],['60 cm',{dishWasherWidth:'60'}]];
    if(sub==='standardowa') return [['1 drzwi',{},1],['2 drzwi',{},2]];
    return [['',{}]];
  }

  function variant(cab){
    const d = cab.details || {};
    switch(cab.subType){
      case 'standardowa': return Number(cab.frontCount)===1 ? '1' : '2';
      case 'szuflady': return Object.hasOwn(drawers,d.drawerLayout) ? d.drawerLayout : '3_1_2_2';
      case 'lodowkowa': return d.fridgeOption==='wolnostojaca' ? 'wolnostojaca' : 'zabudowa';
      case 'okap': return d.hoodVariant==='z_szufladka' ? 'z_szufladka' : 'podszafkowa';
      case 'piekarnikowa': {
        if(cab.type!=='moduł')return Number(d.ovenHeight)>=55 || !d.ovenHeight ? 'tall' : 'compact';
        const appliances = Array.isArray(d.ovenModule?.appliances) ? d.ovenModule.appliances : [];
        return (appliances.find(row=>row.kind!=='microwave') || appliances[0])?.kind || 'tall';
      }
      case 'rogowa_slepa':
      case 'narozna_l': return d.cornerOption || 'polki';
      case 'dolna_podblatowa': return d.podFrontMode || 'drzwi';
      case 'zlewowa': return d.sinkFront || 'drzwi';
      case 'zmywarkowa': return Number(d.dishWasherWidth || cab.width)<50 ? '45' : '60';
      default: return '';
    }
  }
  const key = cab => [cab.type,cab.subType,variant(cab)].join(':');

  function catalog(){
    return types.flatMap(type=>FC.cabinetFronts.getSubTypeOptionsForType(type).flatMap(({v:subType,t:title})=>
      variants(subType).filter(([,d])=>type==='moduł' || d.ovenModule?.appliances[0].kind!=='microwave')
        .filter(([,d])=>type!=='wisząca' || !['nerka','magic_corner','karuzela'].includes(d.cornerOption))
        .map(([name,details,frontCount])=>{
          const sample = {type,subType,details,width:Number(details.dishWasherWidth)||60,
            height:subType==='lodowkowa'?190:subType==='piekarnikowa'?110:78,depth:56,frontCount:frontCount ?? (details.ovenModule?1:2)};
          if(subType==='ociekarka'&&FC.dishRack){sample.depth=36;FC.dishRack.configure(sample,'black');}
          return {key:key(sample),type,name:name?title+' · '+name:title,sample};
        })
    ));
  }

  function read(){
    return FC.storage?.getJSON(keyName,{}) || {};
  }
  function write(value){
    const known = new Map(catalog().map(row=>[row.key,styles]));
    for(const kind of Object.keys(appliances))known.set(applianceKey(kind),applianceStyles);
    const clean = Object.fromEntries(Object.entries(value).filter(([id,style])=>known.has(id)&&Object.hasOwn(known.get(id),style)&&style!=='technical'));
    for(const [preset,values] of Object.entries(value[dimensionKey]||{})){
      if(!known.has(preset)||!values||typeof values!=='object')continue;
      const kind=Object.keys(appliances).find(kind=>applianceKey(kind)===preset);
      for(const field of Object.keys(dimensionNames)){
        const entry=dimensionEntry(values[field],kind&&field==='depth'?depthLimit(kind):3000);
        if(entry){
          clean[dimensionKey] ||= {};
          clean[dimensionKey][preset] ||= {};
          clean[dimensionKey][preset][field]=entry;
        }
      }
    }
    return FC.storage?.setJSON(keyName,clean)===true;
  }

  function dimensionEntry(entry,max=3000){
    const mm=Number(entry?.mm);
    return Number.isInteger(mm)&&mm>0&&mm<=max?{mm,locked:entry.locked===true}:null;
  }

  function presets(preset,appearance=read()){
    return appearance?.[dimensionKey]?.[preset]||{};
  }

  function equipmentDimensions(kind,appearance=read()){
    const values=presets(applianceKey(kind),appearance);
    const countertop=countertopSizes[kind];
    if(countertop)return Object.fromEntries(['width','depth'].map((field,index)=>
      [field,dimensionEntry(values[field])||{mm:countertop[index],locked:false}]));
    const depth=deviceDepths[kind];
    return depth?{depth:dimensionEntry(values.depth,depthLimit(kind))||
      {mm:depth,locked:kind==='dishwasher'}}:{};
  }

  function applianceKind(cab){
    if(cab.subType==='zmywarkowa')return 'dishwasher';
    const option=variant(cab);
    if(cab.subType==='lodowkowa')return option==='wolnostojaca'?'free-fridge':'built-in-fridge';
    if(cab.subType==='piekarnikowa'&&!FC.ovenModule?.isModule(cab))return option==='compact'?'compact':'tall';
    return applianceSubTypes[cab.subType];
  }

  function equipmentDepth(cab,kind,appearance){
    const depth=Number(cab.details?.equipmentDepthsMm?.[kind]);
    return Number.isInteger(depth)&&depth>0?Math.min(depthLimit(kind),depth):equipmentDimensions(kind,appearance).depth?.mm;
  }

  function freeFridgeGrip(height,door){
    const length=Math.min(170,height*.42);
    const gap=Math.min(60,height*.14);
    const from=door==='freezer'?height-gap-length:door==='upper'?gap:(height-length)/2;
    return {from,to:from+length};
  }

  function applyCabinetSize(cab,appearance=read()){
    const selected=presets(key(cab),appearance);
    const locked={};
    for(const field of Object.keys(dimensionNames)){
      const entry=dimensionEntry(selected[field]);
      if(!entry)continue;
      // These controls already govern the front and opening dimensions.
      if(cab.subType==='zmywarkowa'&&field==='width')continue;
      cab[field]=entry.mm/10;
      if(entry.locked)locked[field]=cab[field];
    }
    if(Object.keys(locked).length)cab.details={...cab.details,patternDimensionsLocked:locked};
    else delete cab.details?.patternDimensionsLocked;
  }

  function legsMm(cab,room){
    if(cab.type!=='stojąca' || cab.subType==='zmywarkowa') return 0;
    if(variant(cab)==='wolnostojaca'&&!['podest','obudowa'].includes(cab.details?.fridgeFreeOption))return 0;
    const ownHeight = String(cab.details?.legHeightCm ?? '').trim();
    const height = Number((ownHeight || room?.settings?.legHeight) ?? 10);
    return Math.max(0,Math.round(height*10)||0);
  }

  function heightIncludesLegs(cab){
    return variant(cab)==='wolnostojaca' ||
      !['0','false','no','nie','off'].includes(String(cab.details?.heightIncludesLegs).trim().toLowerCase());
  }

  function fittedFronts(cab,room,kind,{stack=false,x=0,y=0,gap=0}={}){
    const saved = cab.id && room?.fronts?.filter(front=>front.cabId===cab.id);
    const fronts = saved?.length ? saved : FC.cabinetFronts?.previewFrontsForCabinet(room || {settings:{legHeight:10,bottomHeight:82}},cab) || [];
    const height = Number(cab.height) - (cab.type==='stojąca' && heightIncludesLegs(cab)?legsMm(cab,room)/10:0);
    return fronts.map(front=>{
      const piece = {kind,x,y,w:front.width/cab.width,h:front.height/height,color:front.color,material:front.material};
      if(front.frontMaterialSource?.part)piece.fridgePart=front.frontMaterialSource.part;
      if(stack)y += piece.h+gap/10/height;
      else x += piece.w;
      return piece;
    });
  }

  function pieces(cab,room){
    const d = cab.details || {}, type = cab.subType, selected = variant(cab);
    const count = Number(cab.frontCount) || 0;
    const panel = (kind,x,y,w,h)=>({kind,x,y,w,h});
    const horizontal = (kind,weights,x=0,w=1,y=0,h=1)=>{
      const total = weights.reduce((sum,n)=>sum+n,0);
      let end = y;
      return weights.map(weight=>{
        const height = h*weight/total, next = panel(kind,x,end,w,height);
        end += height;
        return next;
      });
    };
    const open = ()=>[panel('open',0,0,1,1)];
    if(FC.ovenModule.isModule(cab)){
      const model = FC.ovenModule.layout(cab);
      if(model){
        let y = model.remainingMm/model.heightMm;
        const top = model.fronts.map(front=>panel(model.cover==='flap'?'flap':'door',
          front.leftMm/model.widthMm,0,front.width*10/model.widthMm,front.height*10/model.heightMm));
        return top.concat(model.rows.map(row=>{
          const h = row.heightMm/model.heightMm, next = panel(row.kind,0,y,1,h);
          y += h;
          return next;
        }));
      }
      return open();
    }
    if(type==='szuflada_drzwi'){
      const fronts=fittedFronts(cab,room,'door');
      if(!fronts.length)return open();
      const [drawer,...doors]=fronts;
      let x=0;
      return [{...drawer,kind:'drawer'},...doors.map(door=>{
        const placed={...door,x,y:drawer.h};
        x+=door.w;
        return placed;
      })];
    }
    if(type==='szuflady'){
      const actual = FC.cabinetCutlist?.resolveDrawerFrontGeometry(cab,room || {settings:{legHeight:10}});
      return actual?.ok ? fittedFronts(cab,room,'drawer',{stack:true,gap:actual.gapMm,y:actual.totalClearanceMm/2/actual.bodyHeightMm}) : horizontal('drawer',drawers[selected]);
    }
    if(type==='dolna_podblatowa' && selected==='szuflady') return fittedFronts(cab,room,'drawer',{stack:true});
    if(type==='dolna_podblatowa' && selected==='brak') return open();
    if(type==='uchylne') return fittedFronts(cab,room,'flap',{stack:true});
    if(type==='cargo') return fittedFronts(cab,room,'cargo');
    if(type==='zmywarkowa') return [panel('dishwasher',0,0,1,1),...fittedFronts(cab,room,'appliance-front')];
    if(type==='zlewowa') return [...fittedFronts(cab,room,selected==='szuflada'?'drawer':'door'),
      {...panel('sink',.09,.025,.82,.22),ghost:true}];
    if(type==='piekarnikowa'){
      const usable = Number(cab.height) - (heightIncludesLegs(cab)?legsMm(cab,room)/10:0);
      const h = Math.min(1,(Number(d.ovenHeight)||60)/Math.max(1,usable));
      const ovenFirst = d.ovenOption!=='szuflada_gora' && d.ovenOption!=='klapka_gora';
      const cover = String(d.ovenOption||'szuflada_dol').startsWith('klapka') ? 'flap' : 'drawer';
      const fronts = fittedFronts(cab,room,cover);
      const frontHeight = fronts[0]?.h || 0;
      const filler=Number(d.hplOvenFillerMm)===35?3.5/Math.max(1,usable):0;
      return [...(filler?[panel('fixed',0,0,1,filler)]:[]),
        panel(selected,0,filler+(ovenFirst?0:frontHeight),1,h),
        ...fronts.map(front=>({...front,y:filler+(ovenFirst?h:0)}))];
    }
    if(type==='lodowkowa'){
      if(selected==='wolnostojaca'){
        if(d.fridgeFreeOption==='podest')return [];
        const side=d.fridgeFreeOption==='obudowa'?Math.min(.2,1.8/cab.width):0;
        const end=side?Math.min(.2,18/(cab.height*10-legsMm(cab,room))):0;
        return horizontal('free-fridge',Number(d.fridgeFrontCount)===1?[1]:[2,1],side,1-2*side,end,1-2*end);
      }
      const fronts = fittedFronts(cab,room,'built-in-fridge').reverse();
      let y = 0;
      return fronts.filter(front=>front.h>0).map(front=>{
        const piece = {...front,x:0,y};
        y += front.h;
        return piece;
      });
    }
    if(type==='okap'){
      const fronts = fittedFronts(cab,room,'door');
      const frontHeight = fronts.length ? Math.max(...fronts.map(front=>front.h)) : 1;
      const drawer = selected==='z_szufladka';
      const hoodHeight = Math.min(frontHeight,.24,16/cab.height);
      return [...fronts,{...panel(drawer?'hood':'under-hood',.05,frontHeight-hoodHeight,.9,hoodHeight),ghost:true},
        ...(drawer && frontHeight<1 ? [{...panel('drawer',0,frontHeight,1,1-frontHeight),handleExcluded:true}] : [])];
    }
    if(type==='rogowa_slepa'){
      const blind = Math.min(1,Math.max(0,(Number(d.blindPart)||0)/Number(cab.width)));
      const left = !['1','true','right'].includes(String(d.cornerFlip).toLowerCase());
      return [...fittedFronts(cab,room,'door',{x:left?blind:0}),{...panel(selected==='nerka'?'kidney':selected==='magic_corner'?'cargo':'blind',left?0:1-blind,0,blind,1),handleExcluded:true}];
    }
    if(type==='narozna_l'){
      const fronts = fittedFronts(cab,room,'door');
      return fronts.map((front,index)=>({...front,kind:index===0?'corner-l':selected==='karuzela'?'carousel':'door',
        x:index===0?0:1-front.w}));
    }
    if(type==='plyta'||type==='płyta')return [panel(d.hobType==='gas'?'gas-hob':'hob',0,0,1,1)];
    const alias = String(type||'').replace('ó','o');
    const device = Object.hasOwn(applianceSubTypes,alias) ? applianceSubTypes[alias] : null;
    return device ? [panel(device,0,0,1,1)] : count>0 ? fittedFronts(cab,room,'door') : open();
  }

  FC.cabinetAppearance = {styles,appliances,applianceStyles,applianceKey,catalog,key,variant,read,write,pieces,opening,legsMm,heightIncludesLegs,hoodDrawerDefault,
    dimensionKey,dimensionNames,dimensionEntry,presets,equipmentDimensions,applianceKind,equipmentDepth,freeFridgeGrip,
    applyCabinetSize,depthLimit,legSetbackMm,dishwasherKickMm,faceOverhang};
})(typeof window !== 'undefined' ? window : globalThis);
