(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const roles={sink:['Zlew','zlewowa'],dishwasher:['Zmywarka','zmywarkowa'],oven:['Piekarnik','piekarnikowa'],
    hob:['Płyta grzewcza',''],fridge:['Lodówka wolnostojąca','lodowkowa'],hood:['Okap','okap']};
  const widths=[300,400,450,500,600,800,900];
  const maxGap=100, depth=600, upperDepth=360;
  const spanOf=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]));
  const mm=(value,fallback)=>Math.round(Number(value)*10)||fallback;

  function split(interval,blocks){
    let end=interval[0];
    const result=[];
    for(const [a,b] of [...blocks,[interval[1],interval[1]]].sort((a,b)=>a[0]-b[0])){
      if(b<=end&&a<end)continue;
      if(a>end)result.push([end,Math.min(a,interval[1])]);
      end=Math.max(end,b);
      if(end>=interval[1])break;
    }
    return result;
  }

  function modules(length,upper){
    const options=upper?widths.filter(w=>w<=800):widths;
    const steps=Math.floor(length/50),best=Array(steps+1).fill(null);best[0]={cost:0,list:[]};
    for(let i=1;i<=steps;i++)for(const width of options){
      const previous=best[i-width/50];
      if(!previous)continue;
      const cost=previous.cost+100+Math.abs(width-600)/10+(width>=800?15:0);
      if(!best[i]||cost<best[i].cost)best[i]={cost,list:[...previous.list,width]};
    }
    return best.findLast(Boolean).list;
  }

  function existing(room){
    return Object.fromEntries(Object.entries(roles).map(([role,[,type]])=>[role,type?room.cabinets.filter(c=>c.subType===type&&!c.setId):[]]));
  }

  function makeCabinet(roomId,type,subType,width,options={}){
    const draft=FC.cabinetModalDraft.buildFreshDraft(roomId,type);
    Object.assign(draft,{id:FC.utils.uid(),width:width/10});
    Object.assign(draft.details,options.details);
    FC.cabinetFronts.applySubTypeRules(roomId,draft,subType);
    if(options.height)draft.height=options.height/10;
    if(subType==='standardowa')draft.frontCount=width<=500?1:2;
    return draft;
  }

  function proposal(roomId,room,options,wallOrder,reverse){
    const G=FC.drawingGeometry,S=FC.drawingSurfaces,draw=room.drawing2d;
    const walls=G.walls(draw),obstacles=G.obstacles(draw,walls),selected=new Set(wallOrder.map(w=>w.id));
    const cabinets=[...room.cabinets],placements=[...draw.placements],newCabinets=[],added=[],tops=[],notes=[],towers=new Set();
    const arranged=()=>({...room,cabinets,drawing2d:{...draw,placements}});
    const items=()=>FC.drawingCanvas.itemsForRoom(arranged(),walls);
    const appliance=existing(room),locations={};
    const existingSurfaces=draw.surfaces||[];
    const upperBase=mm(room.settings?.bottomHeight,820)+mm(room.settings?.counterThickness,38)+mm(room.settings?.gapHeight,550);
    const surfaceBoxes=existingSurfaces.flatMap(surface=>surface.sections.map(row=>({row,box:G.planBox(walls.find(w=>w.id===row.wallId),row,{span:row.length,depth:row.depth})})));
    const ranges=new Map(wallOrder.map(wall=>{
      const i=walls.indexOf(wall),prev=walls[i-1]||(walls.length===4?walls.at(-1):null),next=walls[i+1]||(walls.length===4?walls[0]:null);
      const connects=(a,b)=>a&&b&&a.x+a.dx*a.length===b.x&&a.y+a.dy*a.length===b.y;
      return [wall.id,{start:prev&&selected.has(prev.id)&&connects(prev,wall)?depth:0,
        right:next&&selected.has(next.id)&&connects(wall,next)}];
    }));

    function blocked(wall,inset,reach,low,high){
      const corners=box=>[G.fromPlan(wall,{x:box.left,y:box.top}),G.fromPlan(wall,{x:box.right,y:box.bottom})];
      const stack=[...items().flatMap(item=>(item.shape?.boxes||[item.box]).map(box=>({box,low:G.bottom(item.p,item.dimensions),high:item.p.elevation+item.dimensions.height}))),
        ...surfaceBoxes.map(({row,box})=>({box,low:row.elevation,high:row.elevation+row.height})),
        ...obstacles.filter(({o})=>o.kind==='radiator').map(({box,o})=>({box,low:o.elevation,high:o.elevation+o.height}))];
      return [...stack.flatMap(row=>{
        if(!spanOf([low,high],[row.low,row.high]))return [];
        const [a,b]=corners(row.box);
        if(!spanOf([inset,reach],[a.inset,b.inset].sort((a,b)=>a-b)))return [];
        return [[Math.min(a.along,b.along),Math.max(a.along,b.along)]];
      }),...obstacles.filter(({o})=>o.wallId===wall.id&&o.kind!=='radiator'&&spanOf([low,high],[o.elevation,o.elevation+o.height]))
        .map(({o})=>[o.along,o.along+o.width])];
    }

    function add(cab,wall,along,elevation,inset=0,mirrored=false){
      const dim=G.size(cab,0,room);
      if(!dim||along<0||along+dim.span>wall.length||elevation+dim.height>wall.height)return false;
      const fresh=!cabinets.includes(cab),p={cabinetId:cab.id,wallId:wall.id,along,inset,elevation,rotation:0,mirrored};
      if(fresh)cabinets.push(cab);
      placements.push(p);
      if(G.warnings(items(),obstacles).has(cab.id)){
        placements.pop();if(fresh)cabinets.pop();return false;
      }
      if(fresh)newCabinets.push(cab);
      added.push(p);
      return true;
    }

    // Reserve the inside corner for a real blind-corner cabinet and leave its neighbour a 600 mm return.
    for(const wall of wallOrder){
      const {start,right}=ranges.get(wall.id);
      if(!right||wall.length-start<900)continue;
      const cab=makeCabinet(roomId,'stojąca','rogowa_slepa',900,{details:{blindPart:30}});
      const height=G.size(cab,0,room),base=height.floorOffset||0;
      if(!blocked(wall,0,depth,0,base+height.height).some(b=>spanOf(b,[wall.length-900,wall.length]))&&add(cab,wall,wall.length-900,base,0,true)){
        tops.push(cab.id);
      }
    }

    function locate(role,cab,pin,clearance=0){
      const dim=G.size(cab,0,room),elevation=dim?.floorOffset||0;
      if(!dim)return null;
      const order=pin?.wallId?wallOrder.filter(w=>w.id===pin.wallId):wallOrder;
      for(const wall of order){
        const range=ranges.get(wall.id),margins=role==='fridge'?clearance:0;
        const height=role==='tower'?upperBase+600:elevation+dim.height+38;
        if(height>wall.height)continue;
        const slots=split([range.start,wall.length],blocked(wall,0,Math.max(dim.depth,depth),0,height));
        const ordered=reverse?[...slots].reverse():slots;
        for(const [start,end] of ordered){
          const near=start+margins,far=end-margins-dim.span;
          if(far<near)continue;
          const space=role==='fridge'?0:depth-30-dim.depth;
          if(space<0&&dim.depth>depth)continue;
          const target=pin?.along!==undefined?pin.along:(role==='fridge'||role==='tower')===!reverse?far:near;
          if(target<near||target>far)continue;
          const front=G.planBox(wall,{along:target,inset:Math.max(0,space)+dim.depth},{span:dim.span,depth:role==='dishwasher'?dim.height:dim.span});
          const cross=items().some(other=>other.wall.id!==wall.id&&G.bottom(other.p,other.dimensions)<elevation+dim.height&&
            other.p.elevation+other.dimensions.height>elevation&&(other.shape?.boxes||[other.box]).some(box=>G.overlapBox(front,box)));
          if(cross||!add(cab,wall,target,elevation,Math.max(0,space)))continue;
          return placements.at(-1);
        }
      }
      return null;
    }

    for(const role of ['fridge','sink','dishwasher','oven','hob']){
      if(!options[role])continue;
      const [,subType]=roles[role],saved=appliance[role].find(c=>draw.placements.some(p=>p.cabinetId===c.id))||appliance[role][0];
      const fixed=saved&&draw.placements.find(p=>p.cabinetId===saved.id);
      if(fixed){locations[role]=fixed;continue;}
      if(role==='hob'&&existingSurfaces.some(s=>s.sections.some(row=>row.fixtures?.hob||row.fixtures?.['gas-hob'])))continue;
      const equipment=options[role],width=equipment.width||600;
      const tower=role==='oven'&&equipment.model==='tower'&&!saved;
      if(role==='hob'&&locations.oven?.cabinetId&&!towers.has(locations.oven.cabinetId)&&!equipment.wallId){
        locations.hob=locations.oven;continue;
      }
      const type=role==='fridge'?{height:equipment.height||2000,details:{fridgeOption:'wolnostojaca',fridgeWidth:String(width/10)}}:
        role==='dishwasher'?{details:{dishWasherWidth:String(width/10)}}:{};
      const cab=saved||makeCabinet(roomId,'stojąca',tower?'standardowa':subType||'standardowa',width,type);
      let pin=equipment.wallId?equipment:undefined;
      if(!pin&&role==='dishwasher'&&locations.sink&&selected.has(locations.sink.wallId))pin={wallId:locations.sink.wallId};
      const p=locate(tower?'tower':role,cab,pin,role==='fridge'?20:0);
      if(!p)return null;
      locations[role]=p;
      if(tower){
        const wall=walls.find(w=>w.id===p.wallId),height=Math.min(1200,wall.height-p.elevation-mm(cab.height,820));
        const oven=makeCabinet(roomId,'moduł','piekarnikowa',width,{height,
          details:{ovenModule:{appliances:[{kind:'tall',heightMm:600}],cover:'door'}}});
        if(!add(oven,wall,p.along,p.elevation+mm(cab.height,820),p.inset))return null;
        towers.add(cab.id);
      }else if(role!=='fridge')tops.push(cab.id);
    }

    if(options.hood){
      const saved=appliance.hood.find(c=>draw.placements.some(p=>p.cabinetId===c.id))||appliance.hood[0];
      const fixed=saved&&draw.placements.find(p=>p.cabinetId===saved.id);
      const hob=locations.hob;
      if(!fixed&&hob&&selected.has(hob.wallId)){
        const wall=walls.find(w=>w.id===hob.wallId),base=Math.max(upperBase,mm(room.settings?.bottomHeight,820)+mm(room.settings?.counterThickness,38)+(options.hob?.model==='gas-hob'?750:650));
        const height=Math.min(600,wall.height-base);
        const hood=saved||makeCabinet(roomId,'wisząca','okap',600,{height});
        if(height<300||!add(hood,wall,hob.along,base))return null;
      }else if(!fixed)notes.push('Położenie okapu wymaga określenia miejsca płyty.');
    }

    for(const upper of [false,true])for(const wall of wallOrder){
      const sample=makeCabinet(roomId,upper?'wisząca':'stojąca','standardowa',600);
      const measure=G.size(sample,0,room);
      if(!measure)continue;
      const base=upper?upperBase:measure.floorOffset||0;
      if(upper&&wall.height-base<350)continue;
      const height=upper?Math.min(measure.height,wall.height-base):measure.height;
      const {start,right}=ranges.get(wall.id),limit=wall.length-(upper&&right?upperDepth:0);
      if(limit<=start)continue;
      const floorSpaces=upper?items().filter(item=>item.wall.id===wall.id&&item.cabinet.type==='stojąca'&&item.cabinet.subType!=='lodowkowa'&&!towers.has(item.cabinet.id))
        .map(item=>[item.p.along,item.p.along+item.dimensions.span]).sort((a,b)=>a[0]-b[0]).reduce((groups,[a,b])=>{
          if(groups.at(-1)?.[1]>=a)groups.at(-1)[1]=Math.max(groups.at(-1)[1],b);
          else groups.push([a,b]);return groups;
        },[]):[[start,limit]];
      for(const [a,b] of floorSpaces){
        const scope=[Math.max(start,a),Math.min(limit,b)];if(scope[1]<=scope[0])continue;
        for(const [left,right] of split(scope,blocked(wall,0,upper?upperDepth:depth,upper?base:0,base+height+(upper?0:mm(room.settings?.counterThickness,38))))){
          const offset=reverse?right:left;
          let along=offset;
          for(const width of modules(right-left,upper)){
            if(reverse)along-=width;
            const cab=makeCabinet(roomId,sample.type,'standardowa',width,{height});
            const inset=upper?0:Math.max(0,depth-30-mm(cab.depth,510));
            if(add(cab,wall,along,base,inset)&&!upper)tops.push(cab.id);
            if(!reverse)along+=width;
          }
        }
      }
    }
    if(!added.length)return null;
    const equipmentItems=items();
    for(const [role,p] of Object.entries(locations)){
      const item=equipmentItems.find(row=>row.p===p);
      if(!item||!added.includes(p)||!['dishwasher','oven','fridge'].includes(role))continue;
      const {wall,dimensions:d}=item;
      const opening=G.planBox(wall,{along:p.along,inset:p.inset+d.depth},{span:d.span,depth:role==='dishwasher'?d.height:d.span});
      if(equipmentItems.some(row=>row!==item&&row.wall.id!==wall.id&&G.bottom(row.p,row.dimensions)<p.elevation+d.height&&
        row.p.elevation+row.dimensions.height>p.elevation&&(row.shape?.boxes||[row.box]).some(box=>G.overlapBox(opening,box))))return null;
    }
    const surfaces=buildSurfaces(arranged(),walls,tops,locations,options,obstacles,notes);
    if(!surfaces)return null;
    const fronts=newCabinets.flatMap(cab=>FC.cabinetFronts.previewFrontsForCabinet(arranged(),cab).map(f=>({...f,id:FC.utils.uid()})));
    const drawing={...draw,placements,surfaces:[...existingSurfaces,...surfaces]};
    FC.projectExportContract.validateDrawing(drawing,cabinets);
    return {added,cabinets:newCabinets,fronts,drawing,locations,notes,
      score:added.reduce((total,p)=>total+mm(cabinets.find(c=>c.id===p.cabinetId).width,0),0)};
  }

  function buildSurfaces(room,walls,tops,locations,options,obstacles,notes){
    const S=FC.drawingSurfaces,G=FC.drawingGeometry;
    const source=FC.drawingCanvas.itemsForRoom(room,walls),topsSet=new Set(tops),runs=[];
    for(const row of source.filter(item=>topsSet.has(item.p.cabinetId)).sort((a,b)=>a.wall.id-b.wall.id||a.p.along-b.p.along)){
      const previous=runs.at(-1)?.at(-1);
      if(previous&&previous.wall.id===row.wall.id&&previous.p.along+previous.dimensions.span===row.p.along&&
        previous.p.elevation+previous.dimensions.height===row.p.elevation+row.dimensions.height)runs.at(-1).push(row);
      else runs.push([row]);
    }
    const sections=runs.map(run=>{
      const {wall,p,dimensions}=run[0],last=run.at(-1);
      return {...S.onWall('countertop',wall.id,room),along:p.along,length:last.p.along+last.dimensions.span-p.along,
        inset:0,elevation:p.elevation+dimensions.height,cabinetIds:run.map(row=>row.p.cabinetId),segmentId:FC.utils.uid()};
    });
    const fits=sections.every(section=>{
      const wall=walls.find(w=>w.id===section.wallId),dimensions={span:section.length,depth:section.depth,height:section.height};
      const box=G.planBox(wall,section,dimensions),p={...section,cabinetId:'layout-worktop'};
      return !G.warnings([{p,wall,dimensions,box},...source],obstacles).has(p.cabinetId);
    });
    if(!fits)return null;
    for(const role of ['sink','hob']){
      const p=locations[role],section=sections.find(row=>row.cabinetIds.includes(p?.cabinetId));
      if(!p||!section){if(p&&role==='hob')notes.push('Miejsce na płytę wybierz we Właściwościach istniejącego blatu.');continue;}
      const kind=role==='hob'&&options.hob?.model==='gas-hob'?'gas-hob':role;
      const sizes=FC.cabinetAppearance?.equipmentDimensions(kind)||{};
      const width=sizes.width?.mm||600,height=sizes.depth?.mm||500;
      const along=p.along-section.along+Math.floor((mm(source.find(row=>row.p===p)?.cabinet.width,600)-width)/2);
      const fixture={along,inset:Math.floor((section.depth-height)/2),width,depth:height,confirmed:false};
      if(S.fitsFixture(fixture,section))section.fixtures={...section.fixtures,[kind]:fixture};
      else notes.push(`Sprawdź wymiary wycięcia · ${roles[role][0]}.`);
    }
    const surfaces=[];
    if(sections.length)surfaces.push({id:FC.utils.uid(),kind:'countertop',frontClearanceMm:30,sections:S.withOffsets('countertop',room,sections)});
    for(const run of runs){
      const eligible=run.filter(row=>row.cabinet.subType!=='zmywarkowa');
      if(!eligible.length)continue;
      const wall=run[0].wall,last=run.at(-1),first=run[0],width=last.p.along+last.dimensions.span-first.p.along;
      const normal=S.onWall('plinth',wall.id,room),plinth={...normal,along:first.p.along,length:width,inset:depth-30-70-normal.depth};
      const lamina=FC.catalogSelectors?.findSheetMaterial?.(eligible[0].cabinet.frontColor);
      const materialId=FC.drawingMaterials?.accepts('plinth',lamina)?lamina.id:undefined;
      surfaces.push({id:FC.utils.uid(),kind:'plinth',...(materialId?{materialId}:{}),sections:[plinth]});
      const atStart=first.p.along,atEnd=wall.length-last.p.along-last.dimensions.span;
      for(const [gap,along] of [[atStart,0],[atEnd,wall.length-atEnd]]){
        if(gap<20||gap>maxGap)continue;
        const part={...S.onWall('side-filler',wall.id,room),along,length:gap,inset:depth-30-18};
        const dimensions={span:gap,depth:part.depth,height:part.height},p={...part,cabinetId:'layout-filler'};
        if(G.warnings([{p,wall,dimensions,box:G.planBox(wall,p,dimensions)},...source],obstacles).has(p.cabinetId))continue;
        surfaces.push({id:FC.utils.uid(),kind:'side-filler',...(materialId?{materialId}:{}),sections:[part]});
      }
    }
    return surfaces;
  }

  function propose(roomId,room,options){
    const walls=FC.drawingGeometry.walls(room.drawing2d),ids=new Set(options.walls),selected=walls.filter(w=>ids.has(w.id));
    if(!selected.length||selected.length>3)throw Error('Wybierz od jednej do trzech zmierzonych ścian.');
    if(selected.some(wall=>wall.length>12000))throw Error('Wybierz ściany o długości do 12 m.');
    const frontKeys=new Set(),variants=[];
    const orders=[selected,[...selected].reverse(),[...selected].sort((a,b)=>b.length-a.length)];
    for(const order of orders)for(const reverse of [false,true]){
      const entry=proposal(roomId,room,options,order,reverse);
      if(!entry)continue;
      const key=JSON.stringify(entry.added.map(p=>[p.wallId,p.along,p.elevation,entry.cabinets.find(c=>c.id===p.cabinetId)?.subType])
        .sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]));
      if(frontKeys.has(key))continue;
      frontKeys.add(key);variants.push(entry);
    }
    return variants.sort((a,b)=>b.score-a.score).slice(0,3);
  }

  function preview(room,walls,entry){
    const G=FC.drawingGeometry,NS='http://www.w3.org/2000/svg',svg=root.document.createElementNS(NS,'svg');
    const items=FC.drawingCanvas.itemsForRoom({...room,cabinets:[...room.cabinets,...entry.cabinets],drawing2d:entry.drawing},walls);
    const points=walls.flatMap(wall=>[G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0)]);
    for(const {box} of items)points.push({x:box.left,y:box.top},{x:box.right,y:box.bottom});
    const min=axis=>Math.min(...points.map(p=>p[axis]))-120,max=axis=>Math.max(...points.map(p=>p[axis]))+120;
    svg.setAttribute('viewBox',`${min('x')} ${min('y')} ${max('x')-min('x')} ${max('y')-min('y')}`);
    svg.setAttribute('width','100%');svg.setAttribute('height','180');svg.setAttribute('role','img');svg.setAttribute('aria-label','Rzut wariantu z góry');
    const put=(tag,props)=>{const el=root.document.createElementNS(NS,tag);for(const [k,v] of Object.entries(props))el.setAttribute(k,v);svg.append(el);};
    const line=(a,b,color,width)=>put('line',{x1:a.x,x2:b.x,y1:a.y,y2:b.y,stroke:color,'stroke-width':width});
    for(const wall of walls)line(G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0),'#31464b',18);
    for(const {o,wall} of G.obstacles(entry.drawing,walls))line(G.toPlan(wall,o.along,0),G.toPlan(wall,o.along+o.width,0),'#b67b45',25);
    for(const {box,p,cabinet} of [...items].sort((a,b)=>(a.cabinet.type==='wisząca')-(b.cabinet.type==='wisząca'))){
      const added=entry.added.includes(p);
      put('rect',{x:box.left,y:box.top,width:box.right-box.left,height:box.bottom-box.top,stroke:'#31464b','stroke-width':8,
        fill:added?(cabinet.type==='wisząca'?'#d8efea':'#97cabe'):'#c8c9cb','fill-opacity':cabinet.type==='wisząca'?0.65:1});
    }
    return svg;
  }

  function open({walls,room,roomId,allowed,save}){
    const {node,field}=FC.drawingEditorControls;
    if(!walls.length)return;
    const body=node('div',{class:'panel-box-form drawing-layout'}),scroll=node('div',{class:'panel-box-form__scroll'});
    const panel=node('form',{class:'drawing-layout-form'}),results=node('div',{class:'drawing-layout-results',role:'status'});
    const wallPicks=node('fieldset',{class:'drawing-layout-walls'}),picks=node('fieldset',{class:'drawing-layout-equipment'});
    const rows=existing(room),placed=new Map(room.drawing2d.placements.map(p=>[p.cabinetId,p]));
    wallPicks.append(node('legend',{},'Ściany do zabudowy'));
    picks.append(node('legend',{},'Sprzęty i wyposażenie'));
    const check=(parent,name,value,label,checked)=>{
      const control=node('input',{type:'checkbox',name,value});control.checked=checked;
      const line=node('label',{class:'drawing-layout-check'},label);line.prepend(control);parent.append(line);return control;
    };
    for(const [index,w] of walls.entries())check(wallPicks,'wall',w.id,FC.drawingGeometry.wallName(w),index<3);
    for(const [role,[name]] of Object.entries(roles)){
      const group=node('div',{class:'drawing-layout-appliance'}),known=rows[role].find(c=>placed.has(c.id))||rows[role][0];
      const oldHob=role==='hob'&&room.drawing2d.surfaces?.some(s=>s.sections.some(row=>row.fixtures?.hob||row.fixtures?.['gas-hob']));
      const initial=known||oldHob;
      const activate=check(group,'appliance',role,name+(initial?' · w projekcie':''),!!initial);
      if(!initial){
        const fields=node('div',{class:'drawing-layout-fields'});
        if(role==='dishwasher'){
          const select=node('select',{name:'dishwasher-width','aria-label':'Szerokość zmywarki'});
          for(const width of [450,600])select.append(node('option',{value:width},`${width} mm`));fields.append(select);
        }
        if(role==='fridge'){
          field(fields,'Szerokość lodówki',role+'-width',600,450);
          field(fields,'Wysokość lodówki',role+'-height',2000,1000);
        }
        if(role==='oven'||role==='hob'){
          const select=node('select',{name:role+'-model','aria-label':role==='oven'?'Położenie piekarnika':'Typ płyty'});
          const alternatives=role==='oven'?[['under','Pod blatem'],['tower','W słupku']]:[['hob','Indukcyjna / elektryczna'],['gas-hob','Gazowa']];
          for(const [value,title] of alternatives)select.append(node('option',{value},title));fields.append(select);
        }
        if(role!=='hood'){
          const select=node('select',{name:role+'-wall','aria-label':`Ściana · ${name}`});
          select.append(node('option',{value:''},'Dobierz ścianę'));
          for(const w of walls)select.append(node('option',{value:w.id},FC.drawingGeometry.wallName(w)));
          fields.append(select);field(fields,'Od początku ściany (opcjonalnie)',role+'-along','',0).required=false;
        }
        if(fields.children.length){
          fields.hidden=!activate.checked;
          activate.addEventListener('change',()=>{fields.hidden=!activate.checked;});group.append(fields);
        }
      }
      picks.append(group);
    }
    panel.append(wallPicks,picks,node('button',{class:'btn btn-primary',type:'submit'},'Pokaż propozycje'));
    panel.addEventListener('input',()=>results.replaceChildren());
    panel.onsubmit=event=>{
      event.preventDefault();results.replaceChildren();if(!allowed())return;
      try{
        const data=new FormData(panel),options={walls:data.getAll('wall').map(Number)};
        for(const role of data.getAll('appliance')){
          const wallId=Number(data.get(role+'-wall')),along=data.get(role+'-along');
          if(wallId&&!options.walls.includes(wallId))throw Error('Ściana sprzętu musi być wybrana do zabudowy.');
          if(along&&!wallId)throw Error('Wybierz ścianę dla położenia podanego w milimetrach.');
          options[role]={width:Number(data.get(role+'-width')),height:Number(data.get(role+'-height')),model:data.get(role+'-model'),wallId,
            ...(along?{along:Number(along)}:{})};
        }
        const entries=propose(roomId,room,options);
        if(!entries.length)results.textContent='Brak wariantu mieszczącego zaznaczone sprzęty. Sprawdź ściany, otwory, położenie sprzętów i dostępne miejsce.';
        for(const [index,entry] of entries.entries()){
          const panel=node('fieldset',{class:'drawing-layout-variant'});
          panel.append(node('legend',{},'Wariant '+(index+1)),preview(room,walls,entry));
          const byId=new Map([...room.cabinets,...entry.cabinets].map(c=>[c.id,c]));
          for(const w of walls){
            const parts=entry.added.filter(p=>p.wallId===w.id).sort((a,b)=>a.along-b.along).map(p=>byId.get(p.cabinetId));
            if(parts.length)panel.append(node('p',{},`${FC.drawingGeometry.wallName(w)} · ${parts.map(c=>`${c.type==='wisząca'?'górna':c.subType.replaceAll('_',' ')} ${mm(c.width,0)} mm`).join(', ')}`));
          }
          for(const note of entry.notes)panel.append(node('p',{},note));
          const choose=node('button',{type:'button',class:'btn btn-success'},'Zastosuj wariant');
          choose.onclick=async()=>{if(!allowed())return;choose.disabled=true;try{
            if(await save(entry.drawing,()=>{},undefined,{cabinets:entry.cabinets,fronts:entry.fronts}))FC.panelBox.close();
          }finally{choose.disabled=false;}};
          panel.append(choose);results.append(panel);
        }
        if(entries.length)scroll.scrollTop+=results.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      }catch(error){results.textContent=error.message;}
    };
    scroll.append(panel,results);
    body.append(scroll);FC.panelBox.open({title:'Zaproponuj układ',contentNode:body,boxClass:'panel-box--rozrys',dismissOnOverlay:false});
  }
  FC.drawingLayoutSuggestions={propose,open};
})(window);
