(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const geometry=new WeakMap();
  const roles={sink:['Zlew','zlewowa'],dishwasher:['Zmywarka','zmywarkowa'],oven:['Piekarnik / mikrofalówka','piekarnikowa'],
    hob:['Płyta grzewcza',''],fridge:['Lodówka','lodowkowa'],hood:['Okap','okap']};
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
    const list=best.findLast(Boolean).list;
    const remainder=length-list.reduce((n,w)=>n+w,0);
    // Keep a continuous run of worktop even when a measured wall is not a multiple of 50 mm.
    if(list.length&&remainder&&remainder<300){
      const adjusted=Array.from(list);
      let left=remainder;
      for(let i=0;i<list.length&&left;i++){
        const extra=Math.min(left,options.at(-1)-list[i]);
        adjusted[i]+=extra;left-=extra;
      }
      if(!left)return adjusted;
      if(remainder>maxGap&&length>=600&&length<=2*options.at(-1))return [Math.floor(length/2),Math.ceil(length/2)];
    }
    return list;
  }

  function existing(room){
    return Object.fromEntries(Object.entries(roles).map(([role,[,type]])=>[role,type?room.cabinets.filter(c=>c.subType===type&&!c.setId):[]]));
  }

  function makeCabinet(roomId,type,subType,width,options={}){
    // Draft defaults are constant during this synchronous search only.
    const templates=options.templates;
    if(templates&&!templates.has(type))templates.set(type,FC.cabinetModalDraft.buildFreshDraft(roomId,type));
    const draft=templates?structuredClone(templates.get(type)):FC.cabinetModalDraft.buildFreshDraft(roomId,type);
    Object.assign(draft,{id:FC.utils.uid(),width:width/10});
    Object.assign(draft.details,options.details);
    FC.cabinetFronts.applySubTypeRules(roomId,draft,subType);
    if(subType==='lodowkowa')Object.assign(draft.details,options.details);
    if(options.height)draft.height=options.height/10;
    if(subType==='standardowa')draft.frontCount=width<=500?1:2;
    return draft;
  }

  function junctions(walls,ids){
    return walls.flatMap((a,i)=>{
      const b=walls[(i+1)%walls.length];
      return ids.has(a.id)&&ids.has(b.id)&&Math.hypot(a.x+a.dx*a.length-b.x,a.y+a.dy*a.length-b.y)<.01&&
        a.dx*b.dy-a.dy*b.dx>.98?[[a,b]]:[];
    });
  }

  function proposal(roomId,room,options,wallOrder,reverse,joints,mask,preferredWidth,shiftCooking=false,zones={}){
    const draftFor=(type,sub,width,details)=>makeCabinet(roomId,type,sub,width,{...details,templates:options.templates});
    const thickness=options.thickness||mm(room.settings?.counterThickness,38);
    if(options.thickness)room={...room,settings:{...room.settings,counterThickness:thickness/10}};
    const G=FC.drawingGeometry,S=FC.drawingSurfaces,draw=room.drawing2d;
    const walls=G.walls(draw),obstacles=G.obstacles(draw,walls),selected=new Set(wallOrder.map(w=>w.id));
    const cabinets=[...room.cabinets],placements=[...draw.placements],newCabinets=[],added=[],tops=[],notes=[],towers=new Set();
    const arranged=()=>({...room,cabinets,drawing2d:{...draw,placements}});
    const items=()=>FC.drawingCanvas.itemsForRoom(arranged(),walls);
    const appliance=existing(room),locations={};
    const existingSurfaces=draw.surfaces||[];
    const upperBase=mm(room.settings?.bottomHeight,820)+mm(room.settings?.counterThickness,38)+mm(room.settings?.gapHeight,550);
    const surfaceBoxes=existingSurfaces.flatMap(surface=>surface.sections.map(row=>({row,box:G.planBox(walls.find(w=>w.id===row.wallId),row,{span:row.length,depth:row.depth})})));
    const ranges=new Map(wallOrder.map(w=>[w.id,{start:0,end:w.length,upperStart:0,upperEnd:w.length}]));
    const points=kind=>obstacles.map(({o})=>o).filter(o=>selected.has(o.wallId)&&o.kind===kind);
    const drains=[...points('drain'),...points('cold'),...points('hot')],sockets=[...points('socket'),...points('power')];
    const distance=(wallId,x,width)=>Math.min(3000,...sockets.filter(o=>o.wallId===wallId)
      .map(o=>Math.max(0,x-o.along,o.along-x-width)));
    const counterLevel=upperBase-mm(room.settings?.gapHeight,550);
    const socketConflict=(role,wallId,x,width)=>sockets.some(o=>o.wallId===wallId&&o.along>x&&o.along<x+width&&
      (['hob','sink'].includes(role)?o.elevation>=counterLevel&&o.elevation<=upperBase:
        o.elevation<(['fridge','tower'].includes(role)?upperBase+600:counterLevel)));
    const covers=(p,d,cab)=>{
      const legs=FC.cabinetAppearance?.legsMm?.(cab,room)??mm(room.settings?.legHeight,100);
      return drains.every(o=>o.wallId===p.wallId&&!p.rotation&&o.along>=p.along+20&&o.along<=p.along+d.span-20&&
        o.elevation>=G.bottom(p,d)+legs+20&&o.elevation<=p.elevation+d.height-20);
    };
    const cornerGap=options.rules?(options.wideCorner?options.rules.returnCorner:options.rules.corner):0;
    const corners=joints.map(([a,b],i)=>{
      const start=!!(mask&(1<<i)),wall=start?b:a;
      // The adjacent run starts at the finished worktop edge, not at the back of the door.
      const A=G.guide(a),B=G.guide(b),extra=Math.ceil(depth*Math.max(0,-A.dx*B.dx-A.dy*B.dy)/(A.dx*B.dy-A.dy*B.dx));
      if(start)ranges.get(a.id).end-=depth+cornerGap+extra;else ranges.get(b.id).start+=depth+cornerGap+extra;
      return {wall,start};
    });
    const reject=(rank,msg)=>options.diagnostic?.reject(rank,msg)??null;
    if([...ranges.values()].some(r=>r.end<r.start))return reject(0,'Ściana jest zbyt krótka na powrót zabudowy 600 mm.');

    function blocked(wall,inset,reach,low,high,allowance=20){
      const corners=box=>{
        const pts=G.corners(box).map(p=>G.fromPlan(G.guide(wall),p));
        return [Math.min,Math.max].map(fn=>({along:fn(...pts.map(q=>q.along)),inset:fn(...pts.map(q=>q.inset))}));
      };
      const stack=[...items().flatMap(item=>(item.shape?.boxes||[item.box]).map(box=>({box,low:G.bottom(item.p,item.dimensions),high:item.p.elevation+item.dimensions.height,
        space:item.wall.id===wall.id&&item.cabinet.details?.fridgeOption==='wolnostojaca'?allowance:0}))),
        ...surfaceBoxes.map(({row,box})=>({box,low:row.elevation,high:row.elevation+row.height})),
        ...obstacles.filter(({o})=>o.depth).map(({box,o})=>({box,low:o.elevation,high:o.elevation+o.height}))];
      return [...(options.openCorner?.wallId===wall.id?[options.openCorner.interval]:[]),...stack.flatMap(row=>{
        if(!spanOf([low,high],[row.low,row.high]))return [];
        const [a,b]=corners(row.box);
        if(!spanOf([inset,reach],[a.inset,b.inset].sort((a,b)=>a-b)))return [];
        return [[Math.floor(a.along+1e-6)-(row.space||0),Math.ceil(b.along-1e-6)+(row.space||0)]];
      }),...obstacles.filter(({o})=>o.wallId===wall.id&&!G.isConnection(o)&&!o.depth&&spanOf([low,high],[o.elevation,o.elevation+o.height]))
        .map(({o})=>[Math.floor(o.along),Math.ceil(o.along+o.width)])];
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

    function corner({wall,start},upper){
      const cover=upper?upperDepth:depth,range=ranges.get(wall.id);
      const type=upper?'wisząca':'stojąca',atEdge=(x,w)=>start?x<=maxGap:wall.length-x-w<=maxGap;
      const present=items().find(row=>row.wall.id===wall.id&&row.cabinet.type===type&&
        row.cabinet.subType==='rogowa_slepa'&&atEdge(row.p.along,row.dimensions.span)&&
        !row.p.rotation&&draw.placements.includes(row.p));
      if(present){
        const edge=start?present.p.along+present.dimensions.span:wall.length-present.p.along;
        const correct=(G.isFlipped(present.cabinet)!==!!present.p.mirrored)===!start;
        if(!correct||mm(present.cabinet.details?.blindPart,0)+edge-present.dimensions.span<cover){
          // A fixed return may stay, but never extend a new run across the exposed front.
          const pair=joints.find(([a,b])=>(start?b:a).id===wall.id);
          const adjacent=start?pair[0]:pair[1];
          if(!items().some(r=>r.wall.id===adjacent.id&&r.cabinet.type===type&&draw.placements.includes(r.p)&&
              (start?adjacent.length-r.p.along-r.dimensions.span:r.p.along)<=cover+maxGap))return 0;
          notes.push(G.wallName(wall)+' · zachowano istniejący narożnik. Sprawdź stronę otwierania i dostęp do frontu.');
        }
        return edge;
      }
      const pair=corners.filter(row=>row.wall.id===wall.id).length===2;
      const half=Math.floor(wall.length/100)*50;
      const size=pair&&wall.length>=2*(cover+300)&&wall.length<=2*(cover+550)?(start?half:wall.length-half):0;
      const width=size||(upper?810:preferredWidth);
      const along=start?0:wall.length-width;
      if(along<(upper?range.upperStart:range.start)||along+width>(upper?range.upperEnd:range.end))return 0;
      const cab=draftFor(type,'rogowa_slepa',width,{details:{blindPart:cover/10}});
      cab.frontCount=1;
      const d=G.size(cab,0,room),base=upper?upperBase:d?.floorOffset||0;
      if(!d||d.depth>cover||blocked(wall,0,cover,upper?base:0,base+d.height+(upper?0:thickness))
        .some(b=>spanOf(b,[along,along+width])))return 0;
      if(!add(cab,wall,along,base,upper?0:Math.max(0,depth-30-d.depth),G.isFlipped(cab)!==!start))return 0;
      if(!upper)tops.push(cab.id);
      return width;
    }
    for(const [i,joint] of corners.entries())if(!corner(joint,false))
      return reject(1,'Narożnik '+joints[i].map(w=>G.wallName(w)).join(' / ')+' · brak miejsca na szafkę narożną lub niezgodna strona istniejącej szafki.');

    function locate(role,cab,pin,clearance=0){
      const dim=G.size(cab,0,room),elevation=dim?.floorOffset||0;
      if(!dim)return reject(2,'Nie można ustalić wymiarów wybranego sprzętu.');
      let largest=0;
      const required=pin?.wallId||zones[role];
      for(const wall of required?wallOrder.filter(w=>w.id===required):wallOrder){
        const range=ranges.get(wall.id),margins=role==='fridge'?clearance:0;
        const height=role==='tower'?upperBase+600:elevation+dim.height+(role==='fridge'?0:thickness);
        if(height>wall.height)continue;
        const blocks=blocked(wall,0,Math.max(dim.depth,depth),0,height,pin?.along!=null?0:20);
        FC.kitchenPlanner?.supportSpace(blocks,role,cab,locations,cabinets,wall,margins);
        const slots=split([range.start,range.end],blocks);
        const choices=[];
        for(const [start,end] of slots){
          largest=Math.max(largest,end-start-2*margins);
          const reserve=role==='tower'&&options.reserveSide&&pin?.along==null?18:0;
          const near=start+margins+(start===0&&wall.id===walls[0].id?reserve:0);
          const far=end-margins-dim.span-(end===wall.length&&wall.id===walls.at(-1).id?reserve:0);
          if(far<near)continue;
          const preferred=(role==='fridge'||role==='tower')===!reverse?far:near;
          const clamp=x=>Math.max(near,Math.min(far,Math.round(x)));
          const sink=locations.sink,adjacent=role==='dishwasher'&&sink?.wallId===wall.id;
          const edges=adjacent?[sink.along-dim.span,sink.along+G.size(cabinets.find(c=>c.id===sink.cabinetId),0,room).span]:[];
          const targets=[preferred,near,far,...edges];
          const constrained=role==='sink'&&drains.length;
          const center=constrained?Math.round(drains.reduce((sum,o)=>sum+o.along,0)/drains.length-dim.span/2):0;
          if(constrained)targets.push(clamp(center),...drains.flatMap(o=>[clamp(o.along-20),clamp(o.along+20-dim.span)]));
          if(role==='hob'||role==='oven')targets.push(clamp((near+far)/2),near+300,far-300,near+450,far-450,near+500,far-500,near+600,far-600);
          for(const target of new Set(pin?.along!==undefined?[pin.along]:targets)){
            if(target<near||target>far||constrained&&!covers({wallId:wall.id,along:target,elevation},dim,cab))continue;
            const waste=[target-near,far-target].reduce((n,gap)=>n+(gap>maxGap&&gap<300?500:0),0);
            const tall=role==='fridge'||role==='tower';
            const internal=tall&&Math.min(target,wall.length-target-dim.span)>maxGap;
            const cooking=role==='hob'||role==='oven'&&options.hob;
            const margin=Math.min(target-near,far-target);
            const balance=cooking?(shiftCooking?Math.abs(margin-450):Math.abs(near+far-2*target)):0;
            const axisCost=options.axis&&role==='hob'&&![target-near,far-target].some(n=>n>=400&&n<=536)?150:0;
            const cost=axisCost+waste+balance/4+(socketConflict(role,wall.id,target,dim.span)?350:0)+(internal?1200:0)+(adjacent&&!edges.includes(target)?4000:0)+(constrained?Math.abs(target-center):0)
              +(role==='sink'?0:distance(wall.id,target,dim.span)/5)
              +((role==='hob'||role==='oven')&&Math.min(target-near,far-target)<300?250:0)
              +(role==='hob'&&Math.min(target-near,far-target)<100?300:0);
            choices.push({target,cost});
          }
        }
        for(const {target} of choices.sort((a,b)=>a.cost-b.cost)){
          const space=role==='fridge'?0:depth-30-dim.depth;
          if(space<0&&dim.depth>depth)continue;
          const front=G.planBox(wall,{along:target,inset:Math.max(0,space)+dim.depth},{span:dim.span,depth:role==='dishwasher'?dim.height:dim.span});
          const cross=items().some(other=>other.wall.id!==wall.id&&G.bottom(other.p,other.dimensions)<elevation+dim.height&&
            other.p.elevation+other.dimensions.height>elevation&&(other.shape?.boxes||[other.box]).some(box=>G.overlapBox(front,box)));
          if(cross||!add(cab,wall,target,elevation,Math.max(0,space)))continue;
          return placements.at(-1);
        }
      }
      options.diagnostic?.appliance(Object.keys(locations).length,role==='tower'?'Słupek piekarnika':roles[role][0],cab,pin,dim,largest,role==='sink'&&drains.length);
      return null;
    }

    const sequence=drains.length?['sink','dishwasher','fridge','oven','hob']:['fridge','sink','dishwasher','oven','hob'];
    if(reverse&&drains.length&&options.oven?.model==='tower')sequence.splice(2,2,'oven','fridge');
    for(const role of sequence){
      if(!options[role])continue;
      const [,subType]=roles[role],saved=appliance[role].find(c=>draw.placements.some(p=>p.cabinetId===c.id))||appliance[role][0];
      const fixed=saved&&draw.placements.find(p=>p.cabinetId===saved.id);
      if(fixed){
        if(role==='sink'&&!covers(fixed,G.size(saved,fixed.rotation,room),saved))return reject(7,'Odpływ wypada poza istniejącą szafką zlewową.');
        locations[role]=fixed;continue;
      }
      if(role==='hob'&&existingSurfaces.some(s=>s.sections.some(row=>row.fixtures?.hob||row.fixtures?.['gas-hob'])))continue;
      const equipment=options[role],width=equipment.width||600;
      const tower=role==='oven'&&equipment.model==='tower'&&!saved;
      if(role==='hob'&&locations.oven?.cabinetId&&!towers.has(locations.oven.cabinetId)&&appliance.oven.every(c=>c.id!==locations.oven.cabinetId||c.type!=='moduł')&&!equipment.wallId){
        locations.hob=locations.oven;continue;
      }
      const fridge=equipment.model||equipment.prior?.details.fridgeOption||'wolnostojaca', builtIn=role==='fridge'&&fridge==='zabudowa';
      const type=role==='fridge'?{
        height:builtIn?0:equipment.height||2000,details:{fridgeOption:fridge,fridgeWidth:String(width/10),
          ...(builtIn?{requiresFurnitureHinges:equipment.requiresFurnitureHinges??!!FC.cabinetHardwareRequirements?.needsFridgeFurnitureHinges?.(equipment.prior),
            fridgeNicheHeight:String((equipment.niche||1780)/10),fridgeFrontCount:equipment.prior?.details.fridgeFrontCount||'2'}:{})}}:
        role==='dishwasher'?{details:{dishWasherWidth:String(width/10)}}:
        role==='oven'&&!tower?{details:{ovenHeight:equipment.kind==='compact'?'45':'60'}}:{};
      const cab=saved||draftFor('stojąca',tower?'standardowa':subType||'standardowa',width,type);
      if(builtIn&&!saved){
        const dividers=Number(cab.details.techDividerCount)||0;
        cab.height=(mm(cab.details.fridgeNicheHeight,1780)+36+dividers*18+mm(room.settings?.legHeight,0))/10;
      }
      if(!tower&&!saved)FC.layoutOptions.copyMount(cab,equipment.prior);
      let pin=equipment.wallId?equipment:undefined;
      if(!pin&&role==='dishwasher'&&locations.sink&&selected.has(locations.sink.wallId))pin={wallId:locations.sink.wallId};
      const p=locate(tower?'tower':role,cab,pin,role==='fridge'&&!builtIn?20:0);
      if(!p)return null;
      locations[role]=p;
      if(tower){
        const wall=walls.find(w=>w.id===p.wallId),low=p.elevation+mm(cab.height,820);
        const height=Math.min(1200,wall.height-low);
        const ovenModule=FC.layoutOptions.ovenStack(equipment);
        const oven=draftFor('moduł','piekarnikowa',width,{height,details:{ovenModule}});
        const remaining=height-ovenModule.appliances.reduce((n,a)=>n+a.heightMm,0);
        if(remaining<0)return reject(7,'Brakuje wysokości na wybrane sprzęty w słupku.');
        oven.frontCount=remaining?1:0;
        if(!add(oven,wall,p.along,low,p.inset))return reject(7,'Brakuje miejsca nad dolną szafką na piekarnik w słupku.');
        towers.add(cab.id);
      }else if(role!=='fridge')tops.push(cab.id);
    }

    if(towers.size||locations.fridge)FC.kitchenPlanner?.joinTowers({items,locations,added,options,towers,obstacles,ranges,socketConflict});
    if(options.hood){
      const saved=appliance.hood.find(c=>draw.placements.some(p=>p.cabinetId===c.id))||appliance.hood[0];
      const fixed=saved&&draw.placements.find(p=>p.cabinetId===saved.id);
      const hob=locations.hob;
      if(fixed&&hob&&(fixed.wallId!==hob.wallId||fixed.along!==hob.along))
        return reject(8,G.wallName(fixed.wallId,walls)+' · istniejący okap nie jest nad proponowaną płytą.');
      if(!fixed&&hob&&selected.has(hob.wallId)){
        const wall=walls.find(w=>w.id===hob.wallId),base=Math.max(upperBase,mm(room.settings?.bottomHeight,820)+mm(room.settings?.counterThickness,38)+(options.hob?.model==='gas-hob'?750:650));
        const height=Math.min(600,wall.height-base);
        const sliding=(options.hood.model||options.hood.prior?.details?.hoodVariant)==='z_szufladka';
        const details=sliding?{hoodVariant:'z_szufladka',hoodDrawerHeightCm:(options.hood.drawer||mm(options.hood.prior?.details.hoodDrawerHeightCm,40))/10}:{hoodVariant:'podszafkowa'};
        const hood=saved||draftFor('wisząca','okap',options.hood.width||600,{height,details});
        if(!saved)FC.layoutOptions.copyMount(hood,options.hood.prior);
        const center=hob.along+mm(cabinets.find(c=>c.id===hob.cabinetId)?.width,600)/2;
        if(height<300||!add(hood,wall,Math.round(center-mm(hood.width,600)/2),base))return reject(8,G.wallName(wall)+' · brakuje miejsca na okap nad płytą.');
      }else if(!fixed)notes.push('Położenie okapu wymaga określenia miejsca płyty.');
    }

    for(const [i,[a,b]] of joints.entries()){
      const {start}=corners[i];
      const width=corner(corners[i],true);
      if(start||!width)ranges.get(a.id).upperEnd-=upperDepth;
      if(!start||!width)ranges.get(b.id).upperStart+=upperDepth;
    }
    for(const upper of [false,true])for(const wall of wallOrder){
      const sample=draftFor(upper?'wisząca':'stojąca','standardowa',600);
      const measure=G.size(sample,0,room);
      if(!measure)continue;
      const base=upper?upperBase:measure.floorOffset||0;
      if(upper&&wall.height-base<350)continue;
      const height=upper?Math.min(measure.height,wall.height-base):measure.height;
      const r=ranges.get(wall.id),start=upper?r.upperStart:r.start,limit=upper?r.upperEnd:r.end;
      if(limit<=start)continue;
      const floorSpaces=upper?items().filter(item=>item.wall.id===wall.id&&item.cabinet.type==='stojąca'&&item.cabinet.subType!=='lodowkowa'&&!towers.has(item.cabinet.id))
        .map(item=>[item.p.along,item.p.along+item.dimensions.span]).sort((a,b)=>a[0]-b[0]).reduce((groups,[a,b])=>{
          if(groups.at(-1)?.[1]>=a)groups.at(-1)[1]=Math.max(groups.at(-1)[1],b);
          else groups.push([a,b]);return groups;
        },[]):[[start,limit]];
      for(const [a,b] of floorSpaces){
        const scope=[Math.max(start,a),Math.min(limit,b)];if(scope[1]<=scope[0])continue;
        for(let [left,right] of split(scope,blocked(wall,0,upper?upperDepth:depth,upper?base:0,base+height+(upper?0:mm(room.settings?.counterThickness,38))))){
          let along=reverse?right:left;
          if(options.pantry&&!upper&&right-left>=1800&&!newCabinets.some(c=>c.details.kitchen?.pantry)&&
            (left===0||right===wall.length)){
            const x=left===0?0:right-600;
            const tall=draftFor('stojąca','standardowa',600,{height:Math.min(wall.height-100,2150)});
            tall.details.kitchen={pantry:true};
            if(add(tall,wall,x,base,Math.max(0,depth-30-mm(tall.depth,510)))){
              towers.add(tall.id);
              if(left===0)left+=600;else right-=600;
              along=reverse?right:left;
            }
          }
          const reserveCargo=options.cargo&&!upper&&right-left>=600&&!newCabinets.some(c=>c.type==='stojąca'&&c.subType==='standardowa'&&c.width===30&&!c.details.kitchen?.pantry);
          const reserveAxis=options.axis&&!upper&&right-left>=800&&!newCabinets.some(c=>c.type==='stojąca'&&c.subType==='standardowa'&&c.width>=40&&c.width<=50);
          for(const width of reserveCargo?[300,...modules(right-left-300,false)]:reserveAxis?[500,...modules(right-left-500,false)]:modules(right-left,upper)){
            if(reverse)along-=width;
            const cab=draftFor(sample.type,'standardowa',width,{height});
            const inset=upper?0:Math.max(0,depth-30-mm(cab.depth,510));
            if(add(cab,wall,along,base,inset)&&!upper)tops.push(cab.id);
            if(!reverse)along+=width;
          }
        }
      }
    }
    if(!added.length)return reject(9,'Wszystkie odcinki są zajęte lub za krótkie na dodatkową szafkę.');
    const equipmentItems=items();
    for(const [role,p] of Object.entries(locations)){
      const item=equipmentItems.find(row=>row.p===p);
      if(!item||!added.includes(p)||!['dishwasher','oven','fridge'].includes(role))continue;
      const {wall,dimensions:d}=item;
      const opening=G.planBox(wall,{along:p.along,inset:p.inset+d.depth},{span:d.span,depth:role==='dishwasher'?d.height:d.span});
      if(equipmentItems.some(row=>row!==item&&row.wall.id!==wall.id&&G.bottom(row.p,row.dimensions)<p.elevation+d.height&&
        row.p.elevation+row.dimensions.height>p.elevation&&(row.shape?.boxes||[row.box]).some(box=>G.overlapBox(opening,box))))return reject(10,roles[role][0]+' · otwarcie frontu blokuje prostopadła zabudowa.');
    }
    if(options.rules&&!options.wideCorner&&options.rules.returnCorner>cornerGap&&locations.oven){
      const o=locations.oven,edge=ranges.get(o.wallId),w=walls.find(w=>w.id===o.wallId);
      if(edge.start>0&&o.along===edge.start||edge.end<w.length&&o.along+600===edge.end)
        return proposal(roomId,room,{...options,wideCorner:true},wallOrder,reverse,joints,mask,preferredWidth,shiftCooking);
    }
    const surfaces=buildSurfaces(arranged(),walls,tops,locations,options,obstacles,notes,ranges);
    if(!surfaces)return reject(11,'Blat koliduje z przeszkodą lub zabudową. Sprawdź wysokość parapetu i szafek.');
    if(FC.drawingCountertopJoints&&surfaces.some(s=>s.kind==='countertop'&&
      S.countertopWarnings(s,walls,equipmentItems,obstacles,[...existingSurfaces,...surfaces]).length))return reject(12,'Nie udało się połączyć i podeprzeć blatów bez kolizji.');
    const fronts=newCabinets.flatMap(cab=>FC.cabinetFronts.previewFrontsForCabinet(arranged(),cab).map(f=>({...f,id:FC.utils.uid()})));
    const drawing={...draw,placements,surfaces:[...existingSurfaces,...surfaces]};
    FC.projectExportContract.validateDrawing(drawing,cabinets);
    const floors=equipmentItems.filter(it=>it.cabinet.type==='stojąca');
    const sink=locations.sink,dw=locations.dishwasher;
    if(options.rules&&walls.length>=3){
      for(const row of floors)for(const other of floors){
        if(row.wall.id>=other.wall.id||row.wall.dx*other.wall.dx+row.wall.dy*other.wall.dy>-.98)continue;
        const clearance=axis=>{
          const coords=box=>G.corners(box).map(p=>G.fromPlan(row.wall,p)[axis]);
          const a=coords(row.box),b=coords(other.box);
          return Math.max(Math.min(...a),Math.min(...b))-Math.min(Math.max(...a),Math.max(...b));
        };
        const x=clearance('along'),y=clearance('inset');
        if(Math.min(x,y)<0&&Math.max(x,y)<options.rules.clearance)
          return reject(13,'Przejście ma '+Math.round(Math.max(x,y))+' mm. Wymagane '+options.rules.clearance+' mm.');
      }
    }
    const span=p=>equipmentItems.find(it=>it.p===p)?.dimensions.span||0;
    let score=equipmentItems.reduce((sum,it)=>sum+it.dimensions.span*(it.cabinet.type==='stojąca'?1:0.15),0);
    if(sink&&dw&&sink.wallId===dw.wallId&&(sink.along+span(sink)===dw.along||dw.along+span(dw)===sink.along))score+=1200;
    for(const p of [locations.fridge,locations.oven]){
      if(!p||p===locations.oven&&!towers.has(p.cabinetId))continue;
      const length=walls.find(w=>w.id===p.wallId).length;
      if(Math.min(p.along,length-p.along-span(p))>maxGap)score-=850;
    }
    const hob=locations.hob;
    if(hob){
      const section=surfaces.flatMap(s=>s.sections).find(row=>row.cabinetIds.includes(hob.cabinetId));
      if(section){
        const left=hob.along-section.along,right=section.length-left-span(hob);
        score+=Math.min(left,right,500)*2;
        if(Math.min(left,right)<(options.rules?.gap||100))score-=800;
        if(sink?.wallId===hob.wallId){
          const gap=Math.max(hob.along-sink.along-span(sink),sink.along-hob.along-span(hob));
          score-=2*Math.max(0,(options.rules?.worktop||600)-gap);
        }
      }
    }
    score-=surfaces.filter(s=>s.kind==='countertop').reduce((n,s)=>n+s.sections.length*250,0);
    for(const row of floors)if(row.cabinet.subType==='rogowa_slepa'&&row.dimensions.span<1000)score-=160;
    if(sink&&drains.length){
      score-=3*Math.max(...drains.map(o=>Math.abs(o.along-sink.along-span(sink)/2)));
      notes.push((drains.every(o=>o.kind==='drain')?'Odpływ':'Przyłącza wody')+' w szafce zlewowej · '+drains.map(o=>o.along-sink.along+' mm od początku szafki').join(', ')+'.');
    }
    if(sockets.length){
      const powered=[...new Set([locations.fridge,locations.dishwasher,locations.oven,locations.hob].filter(Boolean))];
      for(const [role,p] of Object.entries(locations)){
        if(!socketConflict(towers.has(p.cabinetId)?'tower':role,p.wallId,p.along,span(p)))continue;
        score-=400;
        notes.push(roles[role][0]+' · sprawdź położenie gniazdka w tej strefie.');
      }
      const gaps=powered.map(p=>distance(p.wallId,p.along,span(p)));
      score-=gaps.reduce((sum,gap)=>sum+gap/4,0);
      if(gaps.length)notes.push('Gniazdka do 600 mm wzdłuż ściany · '+gaps.filter(g=>g<=600).length+' z '+gaps.length+' miejsc AGD. Sprawdź dostęp i wysokość.');
    }
    for(const wall of wallOrder){
      const r=ranges.get(wall.id),base=floors.filter(it=>it.wall.id===wall.id);
      for(const [a,b] of split([r.start,r.end],base.map(it=>[it.p.along,it.p.along+it.dimensions.span])))
        if(b-a>maxGap&&b-a<300)score-=500;
    }
    const result={added,cabinets:newCabinets,fronts,drawing,locations,notes,score};
    geometry.set(result,{tops,ranges,thickness,hob:options.hob,materials:options.materials,options});
    return result;
  }

  // Rebuild only the proposed runs. Keep the survey, existing surfaces and linked placements intact.
  function trim(room,base,omit){
    if(!omit.size)return base;
    const plan=geometry.get(base);
    if(!plan||[...omit].some(id=>!base.cabinets.some(c=>c.id===id)))return null;
    const next=structuredClone(base),keep=p=>!omit.has(p.cabinetId);
    next.added=next.added.filter(keep);
    next.cabinets=next.cabinets.filter(c=>!omit.has(c.id));
    next.fronts=[]; // configure regenerates fronts after selecting equipment
    next.drawing.placements=next.drawing.placements.filter(keep);
    if(plan.tops.some(id=>omit.has(id))){
      const G=FC.drawingGeometry,walls=G.walls(next.drawing);
      next.drawing.surfaces=structuredClone(room.drawing2d.surfaces||[]);
      const current={...room,settings:{...room.settings,counterThickness:plan.thickness/10},
        cabinets:[...room.cabinets,...next.cabinets],drawing2d:next.drawing};
      const surfaces=buildSurfaces(current,walls,plan.tops.filter(id=>!omit.has(id)),next.locations,
        plan,G.obstacles(next.drawing,walls),next.notes,plan.ranges);
      if(!surfaces)return null;
      next.drawing.surfaces.push(...surfaces);
    }
    return next;
  }

  function buildSurfaces(room,walls,tops,locations,options,obstacles,notes,ranges){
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
      const range=ranges.get(wall.id),end=last.p.along+last.dimensions.span;
      const along=range.start&&p.along-range.start<=maxGap?depth:p.along;
      const limit=range.end<wall.length&&range.end-end<=maxGap?wall.length-depth:end;
      return {...S.onWall('countertop',wall.id,room),along,length:limit-along,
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
    for(const [index,run] of runs.entries()){
      const eligible=run.filter(row=>row.cabinet.subType!=='zmywarkowa');
      if(!eligible.length)continue;
      const wall=run[0].wall,last=run.at(-1),first=run[0],section=sections[index];
      const front=Math.max(...eligible.map(({p,dimensions})=>p.inset+dimensions.depth));
      const plinth={...S.onWall('plinth',wall.id,room),along:section.along,length:section.length,inset:S.plinthInset(front)};
      const lamina=options.materials?FC.catalogSelectors.findSheetMaterial(eligible[0].cabinet.frontColor,options.materials):FC.catalogSelectors?.findSheetMaterial?.(eligible[0].cabinet.frontColor);
      const materialId=FC.drawingMaterials?.accepts('plinth',lamina)?lamina.id:undefined;
      surfaces.push({id:FC.utils.uid(),kind:'plinth',...(materialId?{materialId}:{}),sections:[plinth]});
      const {start,end}=ranges.get(wall.id),atStart=first.p.along-(start?depth:0),atEnd=(end<wall.length?wall.length-depth:end)-last.p.along-last.dimensions.span;
      for(const [gap,along] of [[atStart,first.p.along-atStart],[atEnd,last.p.along+last.dimensions.span]]){
        if(gap<18||gap>maxGap)continue;
        const kind=along>0&&along+gap<wall.length?'filler':'side-filler';
        const part={...S.onWall('side-filler',wall.id,room),along,length:gap,inset:depth-30-18};
        if(kind==='side-filler'){
          const right=along===0,item=right?first:last;
          Object.assign(part,S.sideFiller(part,item.p.inset+item.dimensions.depth,{baseRight:right}));
        }else if(gap<20)continue;
        if(kind==='filler'){part.elevation=plinth.height;part.height=section.elevation-plinth.height;}
        if(part.height<=0)continue;
        const dimensions={span:gap,depth:part.depth,height:part.height},p={...part,cabinetId:'layout-filler'};
        if(G.warnings([{p,wall,dimensions,box:G.planBox(wall,p,dimensions)},...source],obstacles).has(p.cabinetId))continue;
        surfaces.push({id:FC.utils.uid(),kind,...(materialId?{materialId}:{}),sections:[part]});
      }
    }
    return surfaces;
  }

  function propose(roomId,room,options){
    options={...options,templates:options.templates||new Map()};
    const walls=FC.drawingGeometry.walls(room.drawing2d),ids=new Set(options.walls),selected=walls.filter(w=>ids.has(w.id));
    if(selected.some(w=>!Number.isInteger(w.length)))throw Error('Do rozstawienia szafek podaj długości ścian w pełnych milimetrach.');
    if(!selected.length||selected.length>3)throw Error('Wybierz od jednej do trzech zmierzonych ścian.');
    if(selected.some(wall=>wall.length>12000))throw Error('Wybierz ściany o długości do 12 m.');
    if(FC.drawingGeometry.obstacles(room.drawing2d,walls).some(({o,wall})=>ids.has(wall.id)&&FC.drawingGeometry.isConnection(o)
      &&(o.along>wall.length||o.elevation>wall.height)))throw Error('Popraw punkt instalacji leżący poza ścianą.');
    const frontKeys=new Set(),variants=[];
    const orders=[selected,[...selected].reverse(),[...selected].sort((a,b)=>b.length-a.length)];
    const joints=options.openCorner?[]:junctions(walls,ids),plans=new Set(),recipes=new Map();
    for(const order of orders)for(const reverse of [false,true])for(let mask=0;mask<2**joints.length;mask++){
      const plan=[...order.map(w=>w.id),reverse,mask].join('/');
      if(plans.has(plan))continue;
      plans.add(plan);
      for(const width of joints.length?[1050,900]:[1050]){
        const entry=proposal(roomId,room,options,order,reverse,joints,mask,width);
        if(!entry)continue;
        const key=JSON.stringify(entry.added.map(p=>[p.wallId,p.along,p.elevation,entry.cabinets.find(c=>c.id===p.cabinetId)?.subType,
          p===entry.locations.hob,p===entry.locations.oven]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]));
        if(frontKeys.has(key))continue;
        frontKeys.add(key);variants.push(entry);recipes.set(entry,[order,reverse,joints,mask,width]);
      }
    }
    if(options.hob&&!options.hob.wallId&&variants.length){
      const best=variants.reduce((a,b)=>a.score>b.score?a:b);
      const alternate=proposal(roomId,room,options,...recipes.get(best),true);
      if(alternate?.locations.hob&&alternate.locations.hob.along!==best.locations.hob?.along)variants.push(alternate);
    }
    // Try placing one tall unit at each end. Keep the original, unpinned recipe
    // for subsequent budget searches and let all normal collision checks run.
    const zones=!room.cabinets.length&&FC.kitchenPlanner?.zones(selected,options,joints,room.drawing2d.obstacles);
    if(zones)for(const reverse of [false,true]){
      for(const mask of joints.length?[1,0,3,2]:[0]){
        const row=proposal(roomId,room,options,selected,reverse,joints,mask,1050,false,zones);
        if(row){variants.push(row);break;}
      }
    }
    const distinct=new Map();
    for(const entry of variants.sort((a,b)=>b.score-a.score)){
      const key=JSON.stringify(Object.entries(entry.locations).sort(([a],[b])=>a.localeCompare(b)).map(([role,p])=>[role,p.wallId,p.along]));
      if(!distinct.has(key))distinct.set(key,entry);
    }
    const limit=options.shortlist||3;
    const zone=zones&&[...distinct.values()].find(e=>e.locations.fridge?.wallId===zones.fridge&&e.locations.oven?.wallId===zones.tower);
    const ordered=[...distinct.values()];
    if(zone&&ordered.indexOf(zone)>=limit)ordered.splice(limit-1,0,zone);
    return [...new Set([...ordered,...variants])].slice(0,limit);
  }

  // A shorter run is a separate proposal, never a change to the survey or to a pinned appliance.
  function tryL(roomId,room,options){
    if(options.walls.length!==3||room.drawing2d.placements.length)return [];
    const G=FC.drawingGeometry,walls=G.walls(room.drawing2d),ids=new Set(options.walls);
    const required=new Set(Object.keys(roles).map(key=>options[key]?.wallId).filter(Boolean));
    for(const point of room.drawing2d.obstacles||[]){
      if(['drain','hot','cold'].includes(point.kind)&&options.sink)required.add(point.wallId);
    }
    const pairs=junctions(walls,ids).sort(([a,b],[c,d])=>c.length+d.length-a.length-b.length);
    for(const pair of pairs){
      const use=pair.map(w=>w.id);
      if([...required].some(id=>!use.includes(id)))continue;
      if(options.requiredUpper?.length&&!use.some(id=>options.requiredUpper.includes(id)))continue;
      const candidates=propose(roomId,room,{...options,walls:use,diagnostic:undefined});
      if(!candidates.length)continue;
      const free=G.wallName(options.walls.find(id=>!use.includes(id)),walls);
      for(const row of candidates)row.alternative='Układ L · '+free+' pozostaje wolna. Na trzech ścianach nie znaleziono układu spełniającego wymagania.';
      return candidates;
    }
    return [];
  }
  function open(options){return FC.layoutOptions.open(options,{mm,existing,roles,propose});}
  FC.drawingLayoutSuggestions={propose,open,tryL,trim,junctions,recipe:base=>geometry.get(base)?.options};
})(window);
