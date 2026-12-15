(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const profiles={
    economy:['Budżetowa',1,[]],
    standard:['Standardowa',2,[]],
    comfort:['Komfortowa',3,['led']],
    premium:['Premium',Infinity,['led','cargo','lift','nerka','sorter','rack','glass']],
    custom:['Własna',2,[]]
  };
  const names={cargo:'Cargo',nerka:'Nerka',magic_corner:'Magic Corner',sorter:'Segregator odpadów',
    rack:'Ociekarka',led:'Oświetlenie LED',glass:'Witryna',lift:'Podnośniki frontów'};
  const supplements={nerka:'Nerka',magic_corner:'Magic Corner',sorter:'Segregator odpadów',rack:'Ociekarka',glass:'Przeszklenie frontu'};
  const money=n=>n.toLocaleString('pl-PL',{style:'currency',currency:'PLN'});
  function fields(panel,walls,check){
    const {node}=FC.drawingEditorControls;
    const fieldset=(title,parent=panel)=>{
      const el=node('fieldset',{class:'layout-group'});el.append(node('legend',{},title));parent.append(el);return el;
    };
    const main=fieldset('Standard i cena dla klienta');
    function select(parent,label,name,options){
      const wrapper=node('label',{},label),el=node('select',{name});
      for(const [key,value] of Object.entries(options))el.append(node('option',{value:key},value));
      wrapper.append(el);parent.append(wrapper);return el;
    }
    const mode=select(main,'Standard kuchni','standard',{compare:'Porównaj standardy',...Object.fromEntries(Object.entries(profiles).map(([k,v])=>[k,v[0]]))});
    const comparison=select(main,'Porównanie standardów','comparison',{
      auto:'Różne układy',same:'Ten sam układ we wszystkich standardach'
    });
    const showComparison=()=>{comparison.parentElement.hidden=mode.value!=='compare';};
    const price=node('label',{},'Maksymalny budżet brutto (zł)');
    price.append(node('input',{type:'number',inputmode:'decimal',name:'budget',min:'0.01',step:'0.01',placeholder:'Bez limitu'}));
    main.append(price);
    const drawers=select(main,'Szafki szufladowe','drawers',{auto:'Dobierz automatycznie',none:'Bez szuflad',one:'Jedna',two:'Dwie',max:'Maksymalnie dużo'});
    const upper=select(main,'Szafki górne','upper',{standard:'Standardowa wysokość',none:'Bez górnych',ceiling:'Do sufitu',double:'Dwa poziomy'});
    const limit=check(main,'limit-upper','yes','Górne tylko na wybranych ścianach',false);
    const subset=node('div',{class:'drawing-layout-walls'});main.append(subset);
    for(const w of walls)check(subset,'upper-wall',w.id,FC.drawingGeometry.wallName(w),true);
    function showWalls(){limit.disabled=upper.value==='none';subset.hidden=!limit.checked||limit.disabled;}
    limit.onchange=upper.onchange=showWalls;showWalls();
    const items=fieldset('Wyposażenie'),controls={};
    const hint=node('p',{},'W porównaniu zaznaczone pozycje są wymagane w każdym standardzie. Pozostałe dobiera program.');
    items.append(hint);
    for(const [key,title] of Object.entries(names)){
      const box=check(items,'feature',key,title,false);controls[key]=box;
      box.onchange=()=>{
        if(box.checked&&['nerka','magic_corner'].includes(key))controls[key==='nerka'?'magic_corner':'nerka'].checked=false;
        if(mode.value!=='compare')mode.value='custom';
        showComparison();hint.hidden=mode.value!=='compare';
      };
    }
    mode.onchange=()=>{
      showComparison();
      hint.hidden=mode.value!=='compare';
      if(mode.value!=='custom')for(const [key,input] of Object.entries(controls))input.checked=profiles[mode.value]?.[2].includes(key)||false;
    };
    const details=node('details',{class:'layout-prices'});details.append(node('summary',{},'Dopłaty za wyposażenie'));
    const group=fieldset('Brutto za komplet do jednej szafki',details);
    group.append(node('p',{},'Wybierz pozycję z cennika lub wpisz własną dopłatę. Bez ceny wynik będzie częściowy. Witryna oznacza dopłatę za przeszklenie standardowego frontu.'));
    const store=typeof FC.catalogStore==='function'?FC.catalogStore():FC.catalogStore;
    const catalog=(store?.getAccessories?.()||[]).filter(row=>row.status!=='inactive'&&!row.sharedExpense&&row.price>0);
    const patterns={nerka:/nerka|le mans/i,magic_corner:/magic.?corner/i,sorter:/sortownik|segregator|kosz.*(odpad|śmie)/i,rack:/ociekark/i,glass:/przeszklenie|witryna/i};
    for(const [key,title] of Object.entries(supplements)){
      const matches=catalog.filter(row=>patterns[key].test(row.name));
      const price=node('input',{name:'extra-'+key,type:'number',step:'0.01',min:'0.01',placeholder:'Cena w zł',inputmode:'decimal'});
      const label=node('label',{},title);label.append(price);group.append(label);
      if(matches.length){
        const choice=select(group,'Cennik · '+title,'catalog-'+key,{'':'Własna dopłata',...Object.fromEntries(matches.map(r=>[r.id,r.name+' · '+money(Number(r.price))]))});
        choice.onchange=()=>{price.disabled=!!choice.value;};
        if(matches.length===1){choice.selectedIndex=1;choice.onchange();}
      }
    }
    panel.append(details);
  }

  function settings(data,options){
    const standard=data.get('standard'),budget=Number(data.get('budget'))||null,upper=data.get('upper');
    const chosen=data.getAll('feature'),prices={};
    const upperWalls=upper==='none'?[]:data.has('limit-upper')?data.getAll('upper-wall').map(Number).filter(id=>options.walls.includes(id)):options.walls;
    if(upper!=='none'&&!upperWalls.length)throw Error('Zaznacz ścianę na szafki górne spośród ścian do zabudowy.');
    for(const key of Object.keys(supplements)){
      const item=data.get('catalog-'+key),price=Number(data.get('extra-'+key));
      prices[key]=item?{item}:price>0?{price}:{};
    }
    return {standard,sameLayout:data.get('comparison')==='same',upper,upperWalls,budget,chosen,prices,drawers:data.get('drawers')};
  }

  function fullRoom(room,entry){
    return {...room,cabinets:[...room.cabinets,...entry.cabinets],fronts:[...room.fronts,...entry.fronts],drawing2d:entry.drawing};
  }
  function configure(roomId,room,base,settings,standard){
    const G=FC.drawingGeometry,F=FC.cabinetFronts,entry=structuredClone(base);
    const {upperWalls,upper,drawers,chosen,prices}=settings;
    const [title,count,defaults]=profiles[standard];
    const features=new Set([...(settings.standard==='compare'?defaults:[]),...chosen]);
    if(chosen.includes('magic_corner'))features.delete('nerka');
    const done=new Set(),alerts=[],walls=G.walls(entry.drawing),obstacles=G.obstacles(entry.drawing,walls);
    const place=c=>entry.drawing.placements.find(p=>p.cabinetId===c.id);
    const cabinets=()=>fullRoom(room,entry);
    const wall=c=>walls.find(w=>w.id===place(c).wallId);
    const fits=c=>!G.warnings(FC.drawingCanvas.itemsForRoom(cabinets(),walls),obstacles).has(c.id);
    const omit=new Set(entry.cabinets.filter(c=>c.type==='wisząca'&&c.subType!=='okap'&&!upperWalls.includes(place(c).wallId)).map(c=>c.id));
    entry.cabinets=entry.cabinets.filter(c=>!omit.has(c.id));
    entry.drawing.placements=entry.drawing.placements.filter(p=>!omit.has(p.cabinetId));
    entry.added=entry.added.filter(p=>!omit.has(p.cabinetId));
    const uppers=entry.cabinets.filter(c=>c.type==='wisząca'&&c.subType!=='okap');
    const high=[];
    if(upper!=='none'&&!uppers.length&&!room.cabinets.some(c=>c.type==='wisząca'&&upperWalls.includes(place(c)?.wallId)))alerts.push('Brak miejsca na górne szafki na wskazanych ścianach.');
    if(upper==='double'||upper==='ceiling')for(const cab of uppers){
      const p=place(cab),space=wall(cab).height-p.elevation;
      if(space<300)continue;
      const old=cab.height;
      if(upper==='ceiling'){
        cab.height=space/10;
        if(!fits(cab)){cab.height=old;alerts.push('Zabudowę do sufitu ogranicza przeszkoda.');}
        continue;
      }
      if(space<600){alerts.push('Za mało wysokości na drugi poziom.');continue;}
      const bottom=Math.max(300,Math.min(space-300,Math.round(cab.height*10)));
      cab.height=bottom/10;
      const next={...structuredClone(cab),id:FC.utils.uid(),height:(space-bottom)/10};
      const position={...p,cabinetId:next.id,elevation:p.elevation+bottom};
      entry.cabinets.push(next);entry.drawing.placements.push(position);
      if(!fits(next)||!fits(cab)){
        entry.cabinets.pop();entry.drawing.placements.pop();cab.height=old;
        alerts.push('Drugi poziom ogranicza przeszkoda.');continue;
      }
      entry.added.push(position);high.push(next);
    }
    const floor=entry.cabinets.filter(c=>c.type==='stojąca');
    const free=floor.filter(c=>c.subType==='standardowa'&&c.id!==entry.locations.oven?.cabinetId&&c.id!==entry.locations.hob?.cabinetId);
    if(features.has('cargo')){
      for(const cab of [...free].sort((a,b)=>a.width-b.width)){
        const spec=FC.hardwareCargoCatalog.specs.find(s=>!s.tall&&s.width===Math.round(cab.width*10)&&
          FC.hardwareCargoCatalog.select(room,{...cab,subType:'cargo',details:{...cab.details,cargoModel:s.model,shelves:0,innerDrawerCount:0}}).ok);
        if(!spec)continue;
        F.applySubTypeRules(roomId,cab,'cargo');Object.assign(cab.details,{cargoModel:spec.model,shelves:0,innerDrawerCount:0});cab.frontCount=1;
        done.add('cargo');break;
      }
    }
    const eligible=free.filter(c=>c.subType==='standardowa'&&c.width>=30&&c.width<=90)
      .sort((a,b)=>Math.abs(a.width-60)-Math.abs(b.width-60));
    const wanted=({none:0,one:1,two:2,max:Infinity,auto:count})[drawers];
    for(const cab of eligible.slice(0,wanted)){
      F.applySubTypeRules(roomId,cab,'szuflady');cab.frontCount=3;
      Object.assign(cab.details,{drawerLayout:'3_1_2_2',drawerBottomColor:'white',shelves:0,innerDrawerType:'brak',innerDrawerCount:0});
      FC.roomPreferences?.applyDrawerSystemPreferenceToDetails?.(roomId,cab.details,{force:true});
    }
    const drawerCount=eligible.filter(c=>c.subType==='szuflady').length;
    const unavailable=drawers!=='auto'&&wanted>drawerCount&&(wanted!==Infinity||!drawerCount);
    if(unavailable)alerts.push('Brak miejsca na wybraną liczbę szafek szufladowych.');
    function supplement(cab,key){
      if(!features.has(key)||!cab)return;
      cab.details.layoutExtra={kind:key,...prices[key]};done.add(key);
    }
    const system=features.has('magic_corner')?'magic_corner':'nerka';
    if(features.has(system))for(const cab of floor.filter(c=>c.subType==='rogowa_slepa'&&c.width-c.details.blindPart>=45)){
      cab.frontCount=1;cab.details.cornerOption=system;cab.details.shelves=0;supplement(cab,system);
    }
    const sink=entry.locations.sink;
    supplement(floor.find(c=>c.id===sink?.cabinetId),'sorter');
    const normal=uppers.filter(c=>c.subType==='standardowa');
    const rack=normal.find(c=>sink&&place(c).wallId===sink.wallId&&place(c).along<=sink.along+300&&place(c).along+c.width*10>sink.along+300);
    if(rack&&features.has('rack')){supplement(rack,'rack');rack.details.shelves=0;}
    supplement(normal.find(c=>!c.details.layoutExtra),'glass');
    if(features.has('led'))for(const [i,c] of normal.entries()){
      c.details.cabinetLed={bottom:true,supply:i===0,switch:i?'none':'front',partitions:[],traverse:0};done.add('led');
    }
    if(features.has('lift'))for(const cab of [...high,...normal].filter(c=>c.subType==='standardowa'&&!c.details.layoutExtra)){
      const candidate=structuredClone(cab);
      F.applySubTypeRules(roomId,candidate,'uchylne');
      candidate.height=cab.height;candidate.depth=cab.depth;
      const folding=cab.height>60;
      Object.assign(candidate.details,{flapVendor:'blum',flapKind:folding?'HF_top':'HK_top'});candidate.frontCount=folding?2:1;
      if(F.validateAventosForDraft(room,candidate)?.ok){Object.assign(cab,candidate);done.add('lift');}
    }
    for(const key of features)if(!done.has(key))alerts.push(names[key]+' · brak pasującej szafki.');
    const extras=entry.cabinets.map(c=>c.details.layoutExtra).filter(Boolean);
    entry.fronts=entry.cabinets.flatMap(c=>F.previewFrontsForCabinet(cabinets(),c).map(f=>({...f,id:FC.utils.uid()})));
    FC.projectExportContract.validateDrawing(entry.drawing,cabinets().cabinets);
    const added=cabinets().cabinets;
    const required=unavailable||chosen.some(key=>!done.has(key))||alerts.some(t=>/górne|sufitu|poziom/.test(t));
    entry.summary={title,standard,incomplete:required,alerts:[...new Set(alerts)],extras:[...done].map(key=>names[key]),
      drawerCount:added.filter(c=>c.subType==='szuflady'&&c.type==='stojąca').length,
      missing:[...new Set(extras.filter(e=>!e.item&&!e.price).map(e=>supplements[e.kind]))],
      lower:added.filter(c=>c.type==='stojąca').length,upper:added.filter(c=>c.type==='wisząca').length};
    return entry;
  }
  FC.layoutOptions={profiles,names,fields,settings,configure,fullRoom,money};
})(window);
