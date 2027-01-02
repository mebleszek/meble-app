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
    cutlery:'Wkład Rejs na sztućce',servo:'SERVO-DRIVE uno',pantry:'Słupek spiżarniany',pantryLed:'LED w słupku',rack:'Ociekarka',led:'Oświetlenie LED',glass:'Witryna',lift:'Podnośniki frontów'};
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
    select(main,'Dopasowanie blend do ścian','fit',{auto:'Według standardu',straight:'Proste cięcie',comfort:'Trasowanie i szlif',precise:'Dokładne z fazą 15°',uneven:'Nierówności od 5 mm',wave:'Duża fala i ponowne pasowanie'});
    const upper=select(main,'Szafki górne','upper',{auto:'Według standardu',standard:'Standardowa wysokość',none:'Bez górnych',ceiling:'Do sufitu',double:'Dwa poziomy'});
    const limit=check(main,'limit-upper','yes','Górne tylko na wybranych ścianach',false);
    const subset=node('div',{class:'drawing-layout-walls'});main.append(subset);
    for(const w of walls)check(subset,'upper-wall',w.id,FC.drawingGeometry.wallName(w),true);
    function showWalls(){limit.disabled=upper.value==='none';subset.hidden=!limit.checked||limit.disabled;}
    limit.onchange=upper.onchange=showWalls;showWalls();
    const items=fieldset('Wyposażenie');
    items.append(node('p',{},'Automat dobiera wyposażenie do standardu i miejsca. Wymagane pozycje zostają również przy dopasowaniu ceny.'));
    for(const [key,title] of Object.entries(names))select(items,title,'feature-'+key,{auto:'Automatycznie',yes:'Wymagane',no:'Pomiń'});
    const ledPosition=select(items,'Linia LED pod szafkami','profile-position',{front:'Z przodu',middle:'Na środku',back:'Z tyłu'});
    const led=items.querySelector('[name=feature-led]');
    led.onchange=()=>{ledPosition.disabled=led.value==='no';};
    mode.onchange=showComparison;
    const locks=node('details');locks.append(node('summary',{},'Co zachować przy dopasowaniu do budżetu?'));
    for(const [key,title] of Object.entries(FC.kitchenSettings.stages))check(locks,'lock',key,title,false);
    main.append(locks);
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

      }
    }
    panel.append(details);
  }

  function settings(data,options){
    const standard=data.get('standard'),budget=Number(data.get('budget'))||null,upper=data.get('upper');
    const keys=Object.keys(names),chosen=keys.filter(k=>data.get('feature-'+k)==='yes'),prices={};
    if(chosen.includes('magic_corner')&&chosen.includes('nerka'))throw Error('Wybierz jeden system narożny.');
    const excluded=keys.filter(k=>data.get('feature-'+k)==='no');
    const upperWalls=upper==='none'?[]:data.has('limit-upper')?data.getAll('upper-wall').map(Number).filter(id=>options.walls.includes(id)):options.walls;
    if(upper!=='none'&&!upperWalls.length)throw Error('Zaznacz ścianę na szafki górne spośród ścian do zabudowy.');
    for(const key of Object.keys(supplements)){
      const item=data.get('catalog-'+key),price=Number(data.get('extra-'+key));
      prices[key]=item?{item}:price>0?{price}:{};
    }
    return {standard,profilePosition:data.get('profile-position')||'front',fit:data.get('fit'),excluded,locks:data.getAll('lock'),rules:FC.kitchenSettings.read(),sameLayout:data.get('comparison')==='same',upper,upperWalls,budget,chosen,prices,drawers:data.get('drawers')};
  }

  function fullRoom(room,entry){
    return {...room,cabinets:[...room.cabinets,...entry.cabinets],fronts:[...room.fronts,...entry.fronts],drawing2d:entry.drawing};
  }
  // Match a continuous bank at the cooker, respecting the existing minimum above the actual top.
  function alignHood({entry,place,uppers,features,standard,rule,wall,upper}){
    for(const hood of entry.cabinets.filter(c=>c.subType==='okap')){
      const p=place(hood),width=c=>Math.round(c.width*10);
      const top=entry.drawing.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections)
        .find(r=>r.wallId===p.wallId&&r.cabinetIds.includes(entry.locations.hob?.cabinetId));
      if(!top)continue;
      const panel=rule&&(standard!=='economy'||features.has('led'));
      const sliding=hood.details.hoodVariant==='z_szufladka';
      const level=Math.max(p.elevation,top.elevation+top.height+(top.fixtures?.['gas-hob']?750:650)+(panel?18:0)+(sliding?0:5));
      const bank=[hood],others=uppers.filter(c=>place(c).wallId===p.wallId);
      for(const c of bank){
        for(const next of others)if(!bank.includes(next)&&(place(next).along===place(c).along+width(c)||
          place(next).along+width(next)===place(c).along))bank.push(next);
      }
      for(const c of bank){
        const q=place(c);
        q.elevation=level;
        c.height=Math.min(Math.round(c.height*10),wall(c).height-level)/10;
        if(!rule||upper==='standard'&&c===hood)c.height=Math.min(72,(wall(c).height-level)/10);
      }
    }
  }
  function configure(roomId,room,base,settings,standard){
    const G=FC.drawingGeometry,F=FC.cabinetFronts,entry=structuredClone(base);
    const {upperWalls,drawers,chosen,prices,rules}=settings,rule=settings.profile||rules?.[standard];
    const upper=settings.upper==='auto'?(rule?.upper||'standard'):settings.upper;
    const [title,count,defaults]=profiles[standard];
    const automatic=rule?Object.keys(names).filter(k=>rule[k]&&!settings.excluded?.includes(k)):settings.standard==='compare'?defaults:[];
    const features=new Set([...automatic,...chosen]);
    if(chosen.includes('nerka'))features.delete('magic_corner');
    if(chosen.includes('magic_corner'))features.delete('nerka');
    const done=new Set(),alerts=[],walls=G.walls(entry.drawing),obstacles=G.obstacles(entry.drawing,walls);
    const place=c=>entry.drawing.placements.find(p=>p.cabinetId===c.id);
    const cabinets=()=>fullRoom(room,entry);
    const wall=c=>walls.find(w=>w.id===place(c).wallId);
    const fits=c=>!G.warnings(FC.drawingCanvas.itemsForRoom(cabinets(),walls),obstacles).has(c.id);
    const omit=new Set(entry.cabinets.filter(c=>c.type==='wisząca'&&c.subType!=='okap'&&(upper==='none'||!upperWalls.includes(place(c).wallId))).map(c=>c.id));
    entry.cabinets=entry.cabinets.filter(c=>!omit.has(c.id));
    entry.drawing.placements=entry.drawing.placements.filter(p=>!omit.has(p.cabinetId));
    entry.added=entry.added.filter(p=>!omit.has(p.cabinetId));
    const uppers=entry.cabinets.filter(c=>c.type==='wisząca'&&c.subType!=='okap');
    const high=[];
    if(upper!=='none'&&!uppers.length&&!room.cabinets.some(c=>c.type==='wisząca'&&upperWalls.includes(place(c)?.wallId)))alerts.push('Brak miejsca na górne szafki na wskazanych ścianach.');
    const ctx={profilePosition:settings.profilePosition||'front',templates:settings.templates,materials:settings.materials,upperWalls,requiredHood:settings.requiredHood,chosen,fit:settings.fit,entry,roomId,room,place,wall,walls,obstacles,rule,rules,standard,upper,uppers,high,features,done,alerts,fits};
    if(settings.profile&&settings.materials){
      const planned=FC.kitchenStandards.profileTop(settings.materials,rule);
      const old=entry.drawing.surfaces.find(s=>s.kind==='countertop'&&!room.drawing2d.surfaces?.some(existing=>existing.id===s.id));
      const delta=planned&&old?planned.thicknessMm-old.sections[0].height:0;
      if(delta)for(const c of entry.cabinets)if(c.type==='wisząca')place(c).elevation+=delta;
    }
    alignHood(ctx);
    if(entry.cabinets.some(c=>c.subType==='okap'&&c.height-(c.details.hoodDrawerHeightCm||0)<3.6))
      ctx.invalid='Brak miejsca na korpus nad okapem.';
    if(rule)FC.kitchenStandards.sizeUppers(ctx);
    else if(upper==='double'||upper==='ceiling')for(const cab of uppers){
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
    if(rule)FC.kitchenPlanner?.towers({...ctx,omitCaps:settings.omitCaps});
    for(const c of entry.cabinets)if(c.subType==='okap'&&c.details.hoodVariant==='z_szufladka'&&c.details.kitchen)
      c.details.kitchen.topExtension=0;
    const floor=entry.cabinets.filter(c=>c.type==='stojąca');
    const free=floor.filter(c=>c.subType==='standardowa'&&c.id!==entry.locations.oven?.cabinetId&&c.id!==entry.locations.hob?.cabinetId);
    const wanted=({none:0,one:1,two:2,max:Infinity,auto:rule?.banks===99?Infinity:rule?.banks??count})[drawers];
    const drawerFits=c=>c.subType==='standardowa'&&!c.details.kitchen?.pantry&&!c.details.kitchen?.channel&&
      c.width*10>=(rules?.minimumDrawer||300)&&c.width*10<=(rules?.drawerWidth||900)&&
      (rule?.drawers!=='axis_pro'||c.width*10-36<=500);
    const byWidth=(a,b)=>Math.abs(a.width-60)-Math.abs(b.width-60);
    // Reserve a working drawer bank before choosing optional pull-outs.
    const reserve=chosen.includes('cargo')||settings.locks?.includes('cargo')?0:drawers==='auto'?Math.min(wanted,1):wanted;
    const reserved=new Set(free.filter(drawerFits).sort(byWidth).slice(0,reserve));
    const storage=free.filter(c=>!reserved.has(c));
    if(rule)FC.kitchenStandards.storage(ctx,storage);
    if(features.has('cargo')&&!done.has('cargo')){
      for(const cab of storage.sort((a,b)=>a.width-b.width)){
        const spec=FC.hardwareCargoCatalog.specs.find(s=>!s.tall&&s.width===Math.round(cab.width*10)&&
          FC.hardwareCargoCatalog.select(room,{...cab,subType:'cargo',details:{...cab.details,cargoModel:s.model,shelves:0,innerDrawerCount:0}}).ok);
        if(!spec)continue;
        F.applySubTypeRules(roomId,cab,'cargo');Object.assign(cab.details,{cargoModel:spec.model,shelves:0,innerDrawerCount:0});cab.frontCount=1;
        done.add('cargo');break;
      }
    }
    // The base below an oven module is usable even though it carries no worktop.
    const ovenBase=floor.find(c=>c.id===entry.locations.oven?.cabinetId&&c.subType==='standardowa');
    const underOven=ovenBase&&entry.cabinets.some(c=>c.type==='moduł'&&c.subType==='piekarnikowa'&&
      place(c).wallId===place(ovenBase).wallId&&place(c).along===place(ovenBase).along);
    const eligible=free.filter(drawerFits).sort(byWidth);
    if(underOven&&drawerFits(ovenBase))eligible.push(ovenBase);
    for(const cab of eligible.slice(0,wanted)){
      F.applySubTypeRules(roomId,cab,'szuflady');cab.frontCount=3;
      Object.assign(cab.details,{drawerLayout:'3_1_2_2',drawerBottomColor:'white',shelves:0,innerDrawerType:'brak',innerDrawerCount:0});
      FC.roomPreferences?.applyDrawerSystemPreferenceToDetails?.(roomId,cab.details,{force:true});
    }
    const drawerCount=eligible.filter(c=>c.subType==='szuflady').length;
    if(rule?.drawers==='axis_pro'&&wanted&&!drawerCount)alerts.push('Brak szafki o szerokości pasującej do prowadnic Axis Pro.');
    if(rule&&drawers==='auto'&&wanted!==Infinity&&wanted>drawerCount)
      alerts.push('Szafki szufladowe · zmieściło się '+drawerCount+' z '+wanted+'.');
    if(rule&&features.has('cargo')&&!done.has('cargo')&&!chosen.includes('cargo'))alerts.push('Cargo pominięte · brak pasującego miejsca.');
    const unavailable=drawers!=='auto'&&wanted>drawerCount&&(wanted!==Infinity||!drawerCount);
    if(unavailable)alerts.push('Brak miejsca na wybraną liczbę szafek szufladowych.');
    function supplement(cab,key){
      if(!features.has(key)||!cab)return;
      const item=key==='glass'?'hw_simal_f1_optiwhite':'hw_realization_kitchen_'+key;
      cab.details.layoutExtra={kind:key,...(rule&&!prices[key]?.price&&!prices[key]?.item?{item}:prices[key])};done.add(key);
    }
    const system=features.has('magic_corner')?'magic_corner':'nerka';
    if(features.has(system))for(const cab of floor.filter(c=>c.subType==='rogowa_slepa'&&c.width-c.details.blindPart>=45)){
      cab.frontCount=1;cab.details.cornerOption=system;cab.details.shelves=0;supplement(cab,system);
      if(rule&&system==='nerka')break;
    }
    const sink=entry.locations.sink;
    supplement(floor.find(c=>c.id===sink?.cabinetId),'sorter');
    const normal=uppers.filter(c=>c.subType==='standardowa');
    const rack=normal.find(c=>c.details.kitchen?.tier!==2&&sink&&place(c).wallId===sink.wallId&&place(c).along<=sink.along+300&&place(c).along+c.width*10>sink.along+300);
    if(rack&&features.has('rack')&&FC.dishRack.plan(rack,standard,prices.rack,alerts,room))done.add('rack');
    const glass=normal.find(c=>!c.details.layoutExtra&&(!rule||c.width>=40&&c.width<=90&&c.height>=45&&
      ![sink,entry.locations.hob].some(p=>p&&p.wallId===place(c).wallId&&p.along+300>=place(c).along&&p.along+300<place(c).along+c.width*10)));
    supplement(glass,'glass');
    if(rule)FC.kitchenStandards.equip(ctx);
    if(!rule&&features.has('led'))for(const [i,c] of normal.filter(c=>c.subType!=='ociekarka').entries()){
      c.details.cabinetLed={bottom:true,supply:i===0,switch:i?'none':'front',partitions:[],traverse:0};done.add('led');
    }
    if(features.has('lift')&&!rule)for(const cab of [...high,...normal].filter(c=>c.subType==='standardowa'&&!c.details.layoutExtra)){
      const candidate=structuredClone(cab);
      F.applySubTypeRules(roomId,candidate,'uchylne');
      candidate.height=cab.height;candidate.depth=cab.depth;
      const folding=cab.height>60;
      Object.assign(candidate.details,{flapVendor:'blum',flapKind:folding?'HF_top':'HK_top'});candidate.frontCount=folding?2:1;
      if(F.validateAventosForDraft(room,candidate)?.ok){Object.assign(cab,candidate);done.add('lift');}
    }
    for(const key of features)if(!done.has(key)&&(!rule||chosen.includes(key)))alerts.push(names[key]+' · brak pasującej szafki.');
    const extras=entry.cabinets.map(c=>c.details.layoutExtra).filter(Boolean);
    entry.fronts=entry.cabinets.flatMap(c=>F.previewFrontsForCabinet(cabinets(),c).map(f=>({...f,id:FC.utils.uid()})));
    // Try a shorter catalogue handle before giving up on the standard mounting height.
    const H=FC.cabinetHandles,full=cabinets();
    if(H)for(const cab of entry.cabinets){
      const layout=entry.drawing.handleLayouts?.[cab.id];
      if(cab.subType!=='lodowkowa'||cab.details.fridgeOption!=='zabudowa'||layout?.orientation!=='vertical')continue;
      for(const front of H.panelParts(cab,full,H.top(cab,full)).filter(p=>p.handleKey)){
        const initial=H.resolve(cab,front,layout);
        if(initial?.issue!=='OPENING_HANDLE_TALL_HEIGHT'||layout.overrides?.[front.handleKey])continue;
        const fit=H.catalog[initial.kind].slice().reverse().map(m=>H.resolve(cab,front,layout,m.sku))
          .find(x=>x&&!x.issue&&x.heightFromFloor===950);
        if(!fit)continue;
        (layout.overrides??={})[front.handleKey]={center:fit.center,series:fit.kind,orientation:fit.orientation,
          edge:fit.edge,topology:front.topology,sku:fit.model.sku};
        entry.notes.push('Lodówka · dobrano uchwyt '+fit.model.length+' mm ze środkiem 950 mm nad podłogą.');
      }
    }
    FC.projectExportContract.validateDrawing(entry.drawing,full.cabinets);
    const added=cabinets().cabinets;
    entry.invalid=ctx.invalid||FC.kitchenPlanner?.validate(ctx)||'';
    if(!entry.invalid)reviewClearances(ctx);
    if(wanted&&FC.kitchenBudget?.workDrawers&&!FC.kitchenBudget.workDrawers(entry))
      alerts.push('Brak miejsca na szafkę szufladową pod blatem. Szuflady słupka są liczone osobno.');
    const required=!!entry.invalid||!!ctx.review||unavailable||chosen.some(key=>!done.has(key))||alerts.some(t=>/górne|sufitu|drugi poziom/i.test(t));
    entry.summary={title,standard,incomplete:required,alerts:[...new Set(entry.alternative?[entry.alternative,...alerts]:alerts)],extras:[...done].map(key=>names[key]),
      drawerCount:added.filter(c=>c.subType==='szuflady'&&c.type==='stojąca').length,
      missing:[...(ctx.missing||[]),...new Set(extras.filter(e=>!e.item&&!e.price).map(e=>supplements[e.kind]))],
      lower:added.filter(c=>c.type==='stojąca').length,upper:added.filter(c=>c.type==='wisząca').length};
    return entry;
  }
  // Check finished, rather than nominal, clearances. Model-specific openings are warnings.
  function reviewClearances({entry,walls,obstacles,alerts,room}){
    const G=FC.drawingGeometry,all=fullRoom(room,entry),items=FC.drawingCanvas.itemsForRoom(all,walls);
    const parts=kind=>(entry.drawing.surfaces||[]).filter(s=>s.kind===kind).flatMap(s=>s.sections);
    const tops=parts('countertop'),plinths=parts('plinth'),ends=parts('closing-side');
    const locate=key=>items.find(it=>it.p.cabinetId===entry.locations[key]?.cabinetId);
    const refrigerator=locate('fridge');
    if(refrigerator?.cabinet.details.fridgeOption==='wolnostojaca'){
      const {p,dimensions:d}=refrigerator;
      const gap=(from,to)=>Math.max(from-p.along-d.span,p.along-to,0);
      const spaces=[...items.filter(it=>it!==refrigerator&&it.p.wallId===p.wallId&&it.p.elevation<d.height).map(it=>gap(it.p.along,it.p.along+it.dimensions.span)),
        ...ends.filter(s=>s.wallId===p.wallId&&s.elevation<d.height).map(s=>gap(s.along,s.along+s.depth))];
      if(spaces.length)alerts.push('Lodówka · odstęp od najbliższej zabudowy '+Math.min(...spaces)+' mm. Sprawdź wentylację i stronę otwierania według modelu.');
    }
    const dishwasher=locate('dishwasher');
    if(dishwasher&&plinths.some(s=>s.returnSide&&s.wallId===dishwasher.p.wallId&&
      s.along<dishwasher.p.along+dishwasher.dimensions.span&&s.along+s.depth>dishwasher.p.along&&
      s.inset<dishwasher.p.inset+dishwasher.dimensions.depth&&s.inset+s.length>dishwasher.p.inset))
      entry.invalid='Boczny cokół wchodzi we wnękę zmywarki.';
    for(const r of tops){
      const cut=r.fixtures?.sink;
      if(cut&&!cut.confirmed){
        const edge=Math.min(cut.along,r.length-cut.along-cut.width);
        alerts.push('Zlew · do końca odcinka blatu '+edge+' mm. Zweryfikuj wycięcie z szablonem.');
      }
      for(const {o} of obstacles)if(o.kind==='window'&&r.wallId===o.wallId&&r.along<o.along+o.width&&r.along+r.length>o.along){
        alerts.push('Okno · różnica poziomów otworu i blatu '+(o.elevation-r.elevation-r.height)+' mm. Sprawdź parapet, ruch skrzydła i wykończone boki.');
      }
    }
    const hob=locate('hob');
    const opening=it=>G.planBox(it.wall,{along:it.p.along,inset:it.p.inset+it.dimensions.depth},
      {span:it.dimensions.span,depth:it===dishwasher?it.dimensions.height:it.dimensions.depth});
    for(const [item,name] of [[dishwasher,'Zmywarka'],[locate('oven'),'Piekarnik'],[refrigerator,'Lodówka']]){
      if(!item)continue;
      const opposite=it=>it.wall.dx*item.wall.dx+it.wall.dy*item.wall.dy<-.98;
      if(hob&&opposite(hob)&&G.overlapBox(opening(item),opening(hob)))
        alerts.push(name+' naprzeciw płyty · po otwarciu ogranicza miejsce do gotowania.');
      const drawers=items.filter(it=>it.cabinet.subType==='szuflady'&&opposite(it));
      if(drawers.some(it=>G.overlapBox(opening(item),opening(it))))
        alerts.push(name+' · sprawdź jednoczesne otwarcie drzwi i szuflad po drugiej stronie przejścia.');
    }
  }

  // One detached panel for the active drawing. No storage, project property or sync payload.
  let session;
  function open({walls,room,roomId,allowed,save,saveLibrary,getRoom},{mm,existing,roles,propose}){
    const {preview}=FC.layoutComparison;
    const {node,field}=FC.drawingEditorControls;
    if(!walls.length)return;
    if(session?.roomId===roomId&&session.allowed())return session.show();
    session?.discard();
    const body=node('div',{class:'panel-box-form drawing-layout'}),scroll=node('div',{class:'panel-box-form__scroll'});
    const panel=node('form',{class:'drawing-layout-form'}),results=node('div',{class:'drawing-layout-results',role:'status'});
    const library=FC.layoutLibrary.create({roomId,scroll,getRoom,saveLibrary,allowed,save,preview});
    const mode=FC.layoutMode.modes(panel,room);
    const wallPicks=node('fieldset',{class:'drawing-layout-walls'}),picks=node('fieldset',{class:'drawing-layout-equipment'});
    const rows=existing(room),placed=new Map(room.drawing2d.placements.map(p=>[p.cabinetId,p]));
    wallPicks.append(node('legend',{},'Ściany do zabudowy'));
    picks.append(node('legend',{},'Sprzęty i wyposażenie'));
    const check=(parent,name,value,label,checked)=>{
      const control=node('input',{type:'checkbox',name,value});control.checked=checked;
      const line=node('label',{class:'drawing-layout-check'},label);line.prepend(control);parent.append(line);return control;
    };
    for(const [index,w] of walls.entries())check(wallPicks,'wall',w.id,FC.drawingGeometry.wallName(w),index<3);
    if(walls.length>=3)check(wallPicks,'allow-l','yes','Przy projektowaniu od nowa spróbuj układu L, jeśli trzy ściany nie wystarczą',true);
    const points=(room.drawing2d.obstacles||[]).filter(FC.drawingGeometry.isConnection);
    if(points.length)wallPicks.append(node('p',{},points.map(o=>FC.drawingGeometry.obstacleNames[o.kind]+' · '+
      FC.drawingGeometry.wallName(o.wallId,walls)+' · '+o.along+' mm, wys. '+o.elevation+' mm').join(' / ')));
    for(const [role,[name]] of Object.entries(roles)){
      const group=node('div',{class:'drawing-layout-appliance'}),known=rows[role].find(c=>placed.has(c.id))||rows[role][0];
      const oldHob=role==='hob'&&room.drawing2d.surfaces?.some(s=>s.sections.some(row=>row.fixtures?.hob||row.fixtures?.['gas-hob']));
      const initial=known||oldHob;
      const variants={
        fridge:[['wolnostojaca','Lodówka wolnostojąca'],['zabudowa','Lodówka do zabudowy']],
        hood:[['podszafkowa','Okap podszafkowy'],['z_szufladka','Okap wysuwany']],
        hob:[['hob','Płyta indukcyjna / elektryczna'],['gas-hob','Płyta gazowa']]
      }[role];
      const alt=role==='fridge'?known?.details?.fridgeOption==='zabudowa':role==='hood'?known?.details?.hoodVariant==='z_szufladka':
        oldHob&&room.drawing2d.surfaces.some(s=>s.sections.some(row=>row.fixtures?.['gas-hob']));
      const label=(title,present)=>title+(present?' · w projekcie':'');
      const activate=check(group,'appliance',role,label(variants?.[0][1]||name,initial&&!alt),!!initial&&!alt||role==='sink'&&points.some(o=>['drain','hot','cold'].includes(o.kind)));
      const second=variants&&check(group,'appliance',role+':'+variants[1][0],label(variants[1][1],alt),!!alt);
      const enabled=()=>activate.checked||second?.checked;
      const exclusive=()=>{
        if(!second)return;
        if(initial&&!mode.fresh()){
          activate.checked=!alt;second.checked=!!alt;
        }
        activate.disabled=second.disabled=!!initial&&!mode.fresh();
      };
      if(second){
        for(const [a,b] of [[activate,second],[second,activate]])a.addEventListener('change',()=>{if(a.checked)b.checked=false;});
        mode.selector.addEventListener('change',exclusive);exclusive();
      }
      {
        const fields=node('div',{class:'drawing-layout-fields'});
        if(role==='hob'&&!oldHob&&rows.hood.length){
          group.append(node('p',{},'W projekcie jest okap. Sprawdź rodzaj i położenie płyty.'));
          activate.checked=mode.fresh();
          mode.selector.addEventListener('change',()=>{activate.checked=mode.fresh()&&!second.checked;});
        }
        if(role==='dishwasher'){
          if(!known){
            const auto=check(group,'auto-dishwasher','yes','Zmywarka według standardu',true);
            activate.addEventListener('change',()=>{auto.checked=false;});
            auto.onchange=()=>{if(auto.checked){activate.checked=false;fields.hidden=true;for(const el of fields.querySelectorAll('input,select'))el.disabled=true;}};
          }
          const select=node('select',{name:'dishwasher-width','aria-label':'Szerokość zmywarki'});
          for(const width of [450,600])select.append(node('option',{value:width},`${width} mm`));if(known)select.value=String(mm(known.width,450));fields.append(select);
        }
        if(role==='fridge'){
          field(fields,'Szerokość lodówki',role+'-width',mm(known?.width,600),450);
          field(fields,'Wysokość lodówki',role+'-height',alt?2000:mm(known?.height,2000),1000);
          field(fields,'Wysokość niszy lodówki',role+'-niche',mm(known?.details?.fridgeNicheHeight,1780),1000);
          const mount=node('label',{},'Mocowanie frontów lodówki');
          const select=node('select',{name:'fridge-hinges'});
          select.append(node('option',{value:'fixed'},'Nożycowa · fronty na drzwiach lodówki'),
            node('option',{value:'sliding'},'Suwakowa · zawiasy meblowe Blum MODUL'));
          select.value=known&&FC.cabinetHardwareRequirements.needsFridgeFurnitureHinges(known)?'sliding':'fixed';
          mount.append(select);fields.append(mount);
        }
        if(role==='hood'){
          field(fields,'Wysokość szufladki',role+'-drawer',mm(known?.details?.hoodDrawerHeightCm,40),1);
        }
        if(role==='oven'){
          const select=node('select',{name:'oven-model','aria-label':'Położenie piekarnika'});
          select.append(node('option',{value:'under'},'Pod blatem'),node('option',{value:'tower'},'W słupku'));
          const device=node('select',{name:'oven-kind','aria-label':'Sprzęt w szafce piekarnikowej'});
          const kinds=known?.details?.ovenModule?.appliances?.map(a=>a.kind)||[Number(known?.details?.ovenHeight)===45?'compact':'tall'];
          for(const [value,title] of [['tall','Piekarnik 60 cm'],['compact','Piekarnik 45 cm'],['microwave','Sama mikrofalówka'],['tall+microwave','Piekarnik 60 cm i mikrofalówka'],['compact+microwave','Piekarnik 45 cm i mikrofalówka']])
            device.append(node('option',{value},title));
          device.value=['tall','compact','microwave'].filter(k=>kinds.includes(k)).join('+');
          if(known?.type==='moduł')select.value='tower';
          device.onchange=()=>{if(device.value.includes('microwave'))select.value='tower';};
          select.onchange=()=>{if(select.value==='under'&&device.value.includes('microwave'))device.value=device.value.includes('compact')?'compact':'tall';};
          fields.append(device,select);
        }
        if(role!=='hood'){
          const select=node('select',{name:role+'-wall','aria-label':`Ściana · ${name}`});
          select.append(node('option',{value:''},'Dobierz ścianę'));
          for(const w of walls)select.append(node('option',{value:w.id},FC.drawingGeometry.wallName(w)));
          fields.append(select);field(fields,'Od początku ściany (opcjonalnie)',role+'-along','',0).required=false;
        }
        if(fields.children.length){
          const update=()=>{
            fields.hidden=!enabled()||!!initial&&!mode.fresh();
            for(const input of fields.querySelectorAll('input,select')){
              const conditional=input.name==='fridge-height'?!second.checked:['fridge-niche','fridge-hinges','hood-drawer'].includes(input.name)?second.checked:null;
              if(conditional!==null)input.closest('label').hidden=!conditional;
              input.disabled=fields.hidden||conditional===false;
            }
          };
          activate.addEventListener('change',update);second?.addEventListener('change',update);mode.selector.addEventListener('change',update);
          update();group.append(fields);
        }
      }
      picks.append(group);
    }
    panel.append(wallPicks,picks);
    FC.layoutOptions.fields(panel,walls,check);
    let compare;
    let request=0,disposed=false,counter='';
    const progress=()=>counter;
    function report(text){
      if(disposed||counter===text)return;
      counter=text;FC.drawingEditorControls.proposalCount?.();
    }
    const valid=allowed;
    allowed=()=>!disposed&&valid();
    const observer=new MutationObserver(()=>{
      if(!body.isConnected&&!allowed())discard();
    });
    function discard(){
      if(disposed)return;
      report('');disposed=true;request++;
      observer.disconnect();
      compare?.clear();
      library.suspend();
      if(session?.discard===discard)session=null;
    }
    function show(){
      FC.panelBox.open({title:'Zaproponuj układ',contentNode:body,boxClass:'panel-box--rozrys',dismissOnOverlay:false,
        onClose:()=>{compare?.suspend();library.suspend();}});
      if(results.textContent&&!results.hidden)root.requestAnimationFrame(()=>{
        if(!body.isConnected)return;
        compare?.resume();
        scroll.scrollTop+=results.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      });
    }
    const clear=()=>{request++;report('');compare?.clear();compare=null;results.replaceChildren();library.refresh();};
    const reminder=FC.layoutComparison.routeReminder?.();
    if(reminder)panel.append(node('p',{class:'layout-warning'},reminder));
    panel.append(node('button',{class:'btn btn-primary',type:'submit'},'Pokaż propozycje'));
    panel.addEventListener('input',clear);
    panel.onsubmit=async event=>{
      event.preventDefault();
      if(!allowed()){
        results.textContent='Sesja lub pomiar uległy zmianie. Zamknij podgląd i ponownie otwórz projektanta z bieżącego rysunku.';
        scroll.scrollTop=scroll.scrollHeight;return;
      }
      clear();
      try{
        const data=new FormData(panel),options={walls:data.getAll('wall').map(Number)};
        const replace=mode.replace()?structuredClone(room):null;
        const source=replace?FC.layoutMode.measured(room):room;
        const diagnostic=FC.layoutMode.diagnostics(options,walls,source);
        options.diagnostic=diagnostic;
        // Disabled options reflect installed appliances in fill mode. Keep them in the constraints.
        for(const choice of [...panel.querySelectorAll('[name=appliance]:checked')].map(input=>input.value)){
          const [role,variant]=choice.split(':');
          if(options[role])throw Error('Wybierz tylko jeden rodzaj sprzętu w grupie.');
          const wallId=Number(data.get(role+'-wall')),along=data.get(role+'-along');
          if(wallId&&!options.walls.includes(wallId))throw Error('Ściana sprzętu musi być wybrana do zabudowy.');
          if(along&&!wallId)throw Error('Wybierz ścianę dla położenia podanego w milimetrach.');
          const prior=replace&&(rows[role].find(c=>placed.has(c.id))||rows[role][0]);
          options[role]={width:Number(data.get(role+'-width'))||mm(prior?.width,0),height:Number(data.get(role+'-height')),model:variant||({fridge:'wolnostojaca',hood:'podszafkowa',hob:'hob'})[role]||data.get(role+'-model'),wallId,
            ...(role==='oven'&&data.has('oven-kind')?{kind:data.get('oven-kind')}:{}),
            ...(role==='fridge'&&data.has('fridge-niche')?{niche:Number(data.get('fridge-niche'))}:{}),
            ...(role==='fridge'&&data.has('fridge-hinges')?{requiresFurnitureHinges:data.get('fridge-hinges')==='sliding'}:{}),
            ...(role==='hood'&&data.has('hood-drawer')?{drawer:Number(data.get('hood-drawer'))}:{}),
            ...(prior?{prior}:{}),
            ...(along?{along:Number(along)}:{})};
        }
        if(options.hood?.drawer>=600)throw Error('Wysokość szufladki musi być mniejsza od szafki okapu.');
        const settings=FC.layoutOptions.settings(data,options);
        options.cargo=settings.chosen.includes('cargo');
        options.rules=settings.rules;
        options.requiredUpper=data.has('limit-upper')?settings.upperWalls:[];
        settings.replan=mode.fresh();settings.allowL=data.has('allow-l');
        const alternative=settings.replan&&settings.allowL?opts=>FC.drawingLayoutSuggestions.tryL(roomId,source,opts):null;
        const run=request,live=()=>request===run&&allowed();
        const progress=async text=>{
          results.textContent=text;
          await new Promise(resolve=>root.setTimeout(resolve,16));
          return live();
        };
        if(options.hood&&!options.hob&&!source.drawing2d.surfaces?.some(s=>s.sections.some(r=>r.fixtures?.hob||r.fixtures?.['gas-hob'])))
          throw Error('Wybrano okap. Zaznacz też płytę grzewczą i jej rodzaj.');
        if(!await progress('Przygotowuję materiały i pomiar…'))return;
        settings.materials=FC.kitchenSettings.materials();
        settings.requiredHood=!!options.hood;
        if(settings.standard!=='compare')settings.sameLayout=false;
        report(settings.standard==='compare'?'0/'+FC.kitchenSettings.types.length:'0…');
        const keys=settings.standard==='compare'?FC.kitchenSettings.types:[settings.standard];
        settings.byStandard={};settings.templates=new Map();
        const search={...options,templates:settings.templates,cache:new Map()};
        for(const [index,key] of keys.entries()){
          if(!await progress('Układ '+(index+1)+' z '+keys.length+' · '+profiles[key][0]))return;
          Object.assign(settings.byStandard,FC.kitchenStandards.plan({...settings,standard:key},search,
            data.has('auto-dishwasher'),opts=>propose(roomId,source,opts),alternative));
        }
        if(!await progress('Sprawdzam wyposażenie i kolizje…'))return;
        const {best,failures,variants}=FC.kitchenPlanner.select(roomId,source,settings.byStandard,settings);
        settings.selected=best;settings.failures=failures;
        settings.variants=variants;
        const entries=Object.values(best).map(r=>r.base);
        if(!entries.length){
          report('');results.textContent=Object.values(failures)[0]||diagnostic.message();
          scroll.scrollTop+=results.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
          return;
        }
        compare=FC.layoutComparison.create({report,results,scroll,roomId,room:source,walls,save,allowed,preview,replace,library,discard});
        compare.show(entries,settings);
      }catch(error){report('');results.textContent=error.message;}
    };
    library.mount(panel,results,()=>compare?.suspend());
    scroll.append(panel,results);
    body.append(scroll);
    session={roomId,allowed,show,discard,progress};
    observer.observe(root.document.body,{childList:true,subtree:true});
    show();
  }
  function ovenStack(equipment){
    const prior=equipment.prior?.details.ovenModule;
    const kinds=equipment.kind?.split('+');
    const appliances=kinds?kinds.map(kind=>prior?.appliances.find(a=>a.kind===kind)||
      {kind,heightMm:FC.ovenModule.types[kind].heightMm}):prior?.appliances||[{kind:'tall',heightMm:600}];
    return {appliances:structuredClone(appliances),cover:prior?.cover||'door'};
  }
  function copyMount(cab,prior){
    if(prior)for(const key of ['applianceMounting','applianceMountingMode','equipmentDepthsMm','equipmentDepthLocks'])
      if(prior.details?.[key]!=null)cab.details[key]=structuredClone(prior.details[key]);
  }
  FC.layoutOptions={progress:()=>session?.progress()||'',ovenStack,copyMount,open,profiles,names,fields,settings,configure,fullRoom,money};
})(window);
