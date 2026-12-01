(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const keyName = 'fc_cabinet_appearance_v1';
  const types = ['stojąca','moduł','wisząca'];
  const styles = {technical:'Techniczny',handles:'Z uchwytami',contrast:'Kontrastowy'};
  const drawers = {'1_big':[1],'2_equal':[1,1],'3_equal':[1,1,1],'3_1_2_2':[1,2,2],'5_equal':[1,1,1,1,1]};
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
  const applianceKey = kind => 'appliance:'+kind;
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
    if(sub==='okap') return [['W zabudowie',{hoodVariant:'w_zabudowie'}],['Z szufladką',{hoodVariant:'z_szufladka'}],['Podszafkowa',{hoodVariant:'podszafkowa'}]];
    if(sub==='piekarnikowa') return Object.entries(FC.ovenModule.types).map(([kind,row])=>[row.label,{ovenHeight:row.heightMm/10,ovenModule:{appliances:[{kind,heightMm:row.heightMm}],cover:'door'}}]);
    if(sub==='rogowa_slepa') return [['Półki',{cornerOption:'polki',blindPart:30}],['Nerka',{cornerOption:'nerka',blindPart:30}],['Magic Corner',{cornerOption:'magic_corner',blindPart:30}]];
    if(sub==='narozna_l') return [['Półki',{cornerOption:'polki'}],['Karuzela',{cornerOption:'karuzela'}]];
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
      case 'okap': return d.hoodVariant || 'w_zabudowie';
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
          const sample = {type,subType,details,width:60,height:subType==='lodowkowa'?190:subType==='piekarnikowa'?110:78,depth:56,frontCount:frontCount ?? (details.ovenModule?1:2)};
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
    return FC.storage?.setJSON(keyName,clean)===true;
  }

  function legsMm(cab,room){
    if(cab.type!=='stojąca') return 0;
    if(variant(cab)==='wolnostojaca') return 15;
    const ownHeight = String(cab.details?.legHeightCm ?? '').trim();
    const height = Number((ownHeight || room?.settings?.legHeight) ?? 10);
    return Math.max(0,Math.round(height*10)||0);
  }

  function heightIncludesLegs(cab){
    return variant(cab)==='wolnostojaca' ||
      !['0','false','no','nie','off'].includes(String(cab.details?.heightIncludesLegs).trim().toLowerCase());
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
    const doors = (n=count,x=0,w=1,y=0,h=1)=>n>0
      ? Array.from({length:Math.min(2,n)},(_,i)=>panel('door',x+w*i/n,y,w/n,h))
      : [panel('open',x,y,w,h)];
    if(FC.ovenModule.isModule(cab)){
      const model = FC.ovenModule.layout(cab);
      if(model){
        let y = model.remainingMm/model.heightMm;
        const top = y>0 ? (model.cover==='flap' ? [panel('flap',0,0,1,y)] : doors(count,0,1,0,y)) : [];
        return top.concat(model.rows.map(row=>{
          const h = row.heightMm/model.heightMm, next = panel(row.kind,0,y,1,h);
          y += h;
          return next;
        }));
      }
      return doors(0);
    }
    if(type==='szuflady'){
      const actual = FC.cabinetCutlist?.resolveDrawerFrontGeometry(cab,room || {settings:{legHeight:10}});
      return horizontal('drawer',actual?.ok ? actual.panels.map(row=>row.heightMm) : drawers[selected]);
    }
    if(type==='dolna_podblatowa' && selected==='szuflady') return horizontal('drawer',count===2?[1,1]:[1]);
    if(type==='dolna_podblatowa' && selected==='brak') return doors(0);
    if(type==='uchylne') return horizontal('flap',count===2?[1,1]:[1]);
    if(type==='cargo') return [panel('cargo',0,0,1,1)];
    if(type==='zmywarkowa') return [panel('dishwasher',0,0,1,1)];
    if(type==='zlewowa' && selected==='szuflada') return [panel('sink',0,0,1,.26),...horizontal('drawer',[1],0,1,.26,.74)];
    if(type==='zlewowa') return [panel('sink',0,0,1,.26),...doors(count,0,1,.26,.74)];
    if(type==='piekarnikowa'){
      const usable = Number(cab.height) - (heightIncludesLegs(cab)?legsMm(cab,room)/10:0);
      const h = Math.min(1,(Number(d.ovenHeight)||60)/Math.max(1,usable));
      const ovenFirst = d.ovenOption!=='szuflada_gora' && d.ovenOption!=='klapka_gora';
      const cover = String(d.ovenOption||'szuflada_dol').startsWith('klapka') ? 'flap' : 'drawer';
      return [panel(selected,0,ovenFirst?0:1-h,1,h),panel(cover,0,ovenFirst?h:0,1,1-h)];
    }
    if(type==='lodowkowa') return horizontal(selected==='wolnostojaca'?'free-fridge':'built-in-fridge',Number(d.fridgeFrontCount)===1?[1]:[2,1]);
    if(type==='okap'){
      const under = selected==='podszafkowa', drawer = selected==='z_szufladka';
      const frontHeight = under ? .88 : .83;
      return [...(drawer?[panel('drawer',0,0,1,.19),...doors(count,0,1,.19,.64)]:doors(count,0,1,0,frontHeight)),
        panel(under?'under-hood':'hood',0,frontHeight,1,1-frontHeight)];
    }
    if(type==='rogowa_slepa'){
      const blind = Math.min(.85,Math.max(.1,(Number(d.blindPart)||30)/Number(cab.width)));
      const left = d.cornerFlip!=='1' && d.cornerFlip!=='right';
      return [...doors(count,left?blind:0,1-blind),panel(selected==='nerka'?'kidney':selected==='magic_corner'?'cargo':'blind',left?0:1-blind,0,blind,1)];
    }
    if(type==='narozna_l') return [panel('corner-l',0,0,.5,1),panel(selected==='karuzela'?'carousel':'door',.5,0,.5,1)];
    if(type==='plyta'||type==='płyta')return [panel(d.hobType==='gas'?'gas-hob':'hob',0,0,1,1)];
    const alias = String(type||'').replace('ó','o');
    const device = Object.hasOwn(applianceSubTypes,alias) ? applianceSubTypes[alias] : null;
    return device ? [panel(device,0,0,1,1)] : doors();
  }

  FC.cabinetAppearance = {styles,appliances,applianceStyles,applianceKey,catalog,key,variant,read,write,pieces,legsMm,heightIncludesLegs};
})(typeof window !== 'undefined' ? window : globalThis);
