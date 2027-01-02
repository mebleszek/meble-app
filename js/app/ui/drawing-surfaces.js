(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const names = Object.freeze({countertop:'Blat',led:'Panel podszafkowy',wall:'Panel ścienny',filler:'Blenda',
    'side-filler':'Blenda boczna','top-filler':'Blenda górna',plinth:'Cokół',side:'Bok obcy','closing-side':'Bok zakańczający',
    panel:'Formatka montażowa'});
  const isFittingPart=kind=>['filler','side','panel','side-filler','top-filler','plinth','closing-side'].includes(kind);
  const isBlend=kind=>kind==='side-filler'||kind==='top-filler';
  const keys = ['along','inset','elevation','length','depth','height'];
  const geometry = section=>[section.wallId,...keys.map(key=>section[key])];
  const footprint = surface=>surface?.sections.map(section=>JSON.stringify(geometry(section))).sort();
  const alike = (a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const mm = (value,fallback)=>Math.round(Number(value)*10)||fallback;
  const horizontal = surface=>surface.kind==='countertop'||surface.kind==='led'&&surface.plane!=='vertical';
  const frontClearanceMm = 30;
  // Inset locates the rear of the board. Clips hold it in front of the legs.
  const plinthInset = front=>Math.max(0,front-(FC.cabinetAppearance?.legSetbackMm??70));
  const supportTop = ({p,dim})=>p.elevation+dim.height;

  function onWall(kind,wallId,room,plane){
    const bottom = mm(room.settings?.bottomHeight,820);
    const across = horizontal({kind,plane});
    const height=room.drawing2d?.walls.find(row=>row.id===wallId)?.height;
    if(kind==='side-filler')return {wallId,cabinetIds:[],along:0,inset:0,elevation:0,length:50,depth:18,height:height||2500};
    if(kind==='closing-side')return {wallId,cabinetIds:[],along:0,inset:0,elevation:0,length:600,depth:18,height:bottom};
    if(kind==='top-filler'||kind==='plinth')return {wallId,cabinetIds:[],along:0,inset:0,elevation:kind==='plinth'?0:Math.max(0,(height||2500)-50),
      length:600,depth:18,height:kind==='plinth'?mm(room.settings?.legHeight,100):50};
    return {wallId,cabinetIds:[],along:0,inset:0,elevation:kind==='led'?bottom+550:bottom,
      ...(kind==='led'&&across?{cutAllowance:{near:18}}:{}),length:600,depth:across?(kind==='led'?300:600):18,
      height:across?(kind==='led'?18:mm(room.settings?.counterThickness,38)):(kind==='led'?300:500)};
  }

  function supports(room,ids){
    const G = FC.drawingGeometry, wanted = new Set(ids);
    const cabinets = new Map(room.cabinets.filter(cab=>wanted.has(cab.id)).map(cab=>[cab.id,cab]));
    const groups = new Map();
    for(const p of room.drawing2d.placements){
      const cab = cabinets.get(p.cabinetId), dim = cab && G.size(cab,p.rotation,room);
      if(!dim) continue;
      if(!groups.has(p.wallId)) groups.set(p.wallId,[]);
      groups.get(p.wallId).push({p,dim,cab});
    }
    return room.drawing2d.walls.flatMap(wall=>groups.has(wall.id)?[[wall.id,groups.get(wall.id)]]:[]);
  }

  const panelDepth=(cab,depth)=>depth-(cab.openingSystem==='podchwyt'?18:0);
  function panelExtension(draw,p,width,cab){
    if(cab?.subType==='okap'&&cab.details?.hoodVariant==='z_szufladka')return 0;
    return draw.surfaces?.some(s=>['side-filler','side','closing-side'].includes(s.kind)&&s.sections.some(r=>
      r.wallId===p.wallId&&r.elevation<=p.elevation&&r.elevation+r.height>p.elevation-18&&
      (Math.abs(r.along+(s.kind==='closing-side'?r.depth:r.length)-p.along)<4||Math.abs(r.along-p.along-width)<4)))?15:18;
  }
  function panelFronts(room,previous){
    const draw=room.drawing2d;
    const linked=(d,id)=>d?.surfaces?.some(s=>s.kind==='led'&&horizontal(s)&&s.sections.some(r=>r.cabinetIds.includes(id)));
    for(const cab of room.cabinets||[]){
      if(cab.type!=='wisząca')continue;
      const p=draw.placements.find(row=>row.cabinetId===cab.id);
      const has=p&&linked(draw,cab.id);
      if(!has&&!linked(previous,cab.id))continue;
      const size=has&&FC.drawingGeometry.size(cab,p.rotation,room);
      if(has&&!size)continue;
      const extension=has?panelExtension(draw,p,size.span,cab):0;
      const old=cab.details?.kitchen?.bottomExtension||0;
      if(old===extension)continue;
      ((cab.details??={}).kitchen??={}).bottomExtension=extension;
      for(const front of room.fronts||[])if(front.cabId===cab.id)
        front.height=Math.round(front.height*10+extension-old)/10;
    }
  }
  // Distances measured to the beginning of the groove, from the finished front edge.
  function profile(section,work){
    const depth=section.depth;
    // On the rear cover the groove must also clear the 16 mm support and the HDF spline at 10–13 mm.
    const back=depth-16-(section.rackPart==='rear'?16+2:10);
    const start=({front:10,back,middle:(depth-16)/2,custom:work?.profileOffset})[work?.profilePosition]??10;
    return {start,width:16,flange:20,fits:start>=2&&start+18<=depth};
  }
  // Wall coordinates in mm, shared by the preview, panel machining and profile check.
  function hoodSeat(cab,p,appearance=FC.cabinetAppearance.read()){
    const drawer=cab.details?.hoodVariant==='z_szufladka';
    const span=mm(cab.width,600),body=mm(cab.depth,360);
    const depth=FC.cabinetAppearance.equipmentDepth(cab,drawer?'hood':'under-hood',appearance);
    const width=Math.max(1,drawer?span-4:Math.min(520,span-60));
    const offset=drawer?body-depth:Math.min(18,panelDepth(cab,body)-depth-28);
    return {cabinetId:cab.id,along:p.along+Math.floor((span-width)/2),inset:p.inset+Math.max(0,offset),width,depth,drawer};
  }
  function hoodCutouts(room,row){
    const cuts=[];
    for(const p of room?.drawing2d?.placements||[]){
      if(p.wallId!==row.wallId||p.elevation!==row.elevation+row.height||p.along>=row.along+row.length)continue;
      const cab=room.cabinets?.find(c=>c.id===p.cabinetId);
      if(cab?.subType!=='okap'||p.along+mm(cab.width,600)<=row.along)continue;
      const cut=hoodSeat(cab,p);
      // A telescopic hood needs a U-shaped notch open to the front, with no 2 mm tongues.
      const along=Math.max(row.along,cut.drawer?p.along:cut.along),inset=Math.max(row.inset,cut.inset);
      const width=Math.min(row.along+row.length,cut.drawer?p.along+mm(cab.width,600):cut.along+cut.width)-along;
      const depth=Math.min(row.inset+row.depth,cut.drawer?Infinity:cut.inset+cut.depth)-inset;
      if(width>0&&depth>0)cuts.push({...cut,along,inset,width,depth});
    }
    return cuts;
  }
  function profileConflict(row,work,cut){
    const groove=profile(row,work);
    const front=row.inset+row.depth-groove.start+2,back=front-groove.flange;
    return cut.drawer&&!['back','custom'].includes(work?.profilePosition)||
      back<cut.inset+cut.depth&&front>cut.inset;
  }
  function checkProfile(row,work,room){
    if(!profile(row,work).fits)throw Error('Profil LED z kołnierzem 20 mm wychodzi poza panel. Zmień położenie frezu.');
    if(hoodCutouts(room,row).some(cut=>profileConflict(row,work,cut)))
      throw Error('Profil LED koliduje z zabudową okapu. Sprawdź wymiary lub rozdziel panel.');
  }
  function sideFiller(row,body,options={}){
    const {baseDepth,stripDepth,baseLip,baseRight,...section}=row;
    const lip=options.lip??22;
    const geometry={...section,inset:body+lip-section.depth,lip};
    if(section.length===18)return {...geometry,stripDepth:options.stripDepth??100};
    return {...geometry,baseDepth:options.baseDepth??55,baseLip:options.baseLip??3,baseRight:options.baseRight??section.along===0};
  }
  function pieces(surface,row){
    if(surface.kind!=='side-filler')return [row];
    if(row.stripDepth)return [{...row,inset:row.inset+row.depth-row.stripDepth,depth:row.stripDepth}];
    if(!row.baseDepth)return [row];
    return [row,{...row,along:row.along+(row.baseRight?row.length-row.depth:0),length:row.depth,
      inset:row.inset+row.depth-row.lip+row.baseLip-row.baseDepth,depth:row.baseDepth,basePiece:true}];
  }

  function ledRuns(rows){
    const groups = [], sorted = [...rows].sort((a,b)=>a.p.elevation-b.p.elevation || a.p.along-b.p.along);
    let end = -Infinity;
    for(const row of sorted){
      let run = groups.at(-1);
      if(!run || run[0].p.elevation!==row.p.elevation || row.p.along>end||row.p.inset!==run[0].p.inset||
        panelDepth(row.cab,row.dim.depth)!==panelDepth(run[0].cab,run[0].dim.depth)){
        run = [];
        groups.push(run);
        end = -Infinity;
      }
      run.push(row);
      end = Math.max(end,row.p.along+row.dim.span);
    }
    return groups.sort((a,b)=>a[0].p.along-b[0].p.along || a[0].p.elevation-b[0].p.elevation);
  }

  function countertopRuns(rows){
    const groups = [];
    for(const row of [...rows].sort((a,b)=>a.p.along-b.p.along || supportTop(a)-supportTop(b))){
      const last = groups.at(-1);
      if(last && supportTop(last[0])===supportTop(row))last.push(row);
      else groups.push([row]);
    }
    return groups;
  }

  function finishRuns(rows,kind){
    const height=kind==='top-filler'?supportTop:()=>0;
    const front=row=>kind==='plinth'?row.p.inset+row.dim.depth:0;
    const runs=[];
    let end;
    for(const row of [...rows].sort((a,b)=>height(a)-height(b)||a.p.along-b.p.along)){
      const last=runs.at(-1);
      if(last&&height(last[0])===height(row)&&front(last[0])===front(row)&&row.p.along===end)last.push(row);
      else runs.push([row]);
      end=row.p.along+row.dim.span;
    }
    return runs.sort((a,b)=>a[0].p.along-b[0].p.along);
  }

  function fit(kind,room,ids,plane,legacyDepth=false){
    const groups = supports(room,ids).flatMap(([wallId,rows])=>{
      const runs = kind==='led' ? ledRuns(rows) : kind==='countertop' ? countertopRuns(rows)
        : kind==='top-filler'||kind==='plinth'?finishRuns(rows,kind):[rows];
      return runs.map(run=>[wallId,run]);
    });
    const sections = groups.map(([wallId,rows])=>{
      const section = onWall(kind,wallId,room,plane);
      const along = Math.min(...rows.map(({p})=>p.along));
      const length = Math.max(...rows.map(({p,dim})=>p.along+dim.span))-along;
      const inset = Math.min(...rows.map(({p})=>p.inset));
      const depth = kind==='countertop' && !legacyDepth ? section.depth : Math.max(...rows.map(({p,dim})=>p.inset+dim.depth))-inset;
      const bottom = Math.min(...rows.map(({p})=>p.elevation));
      const top = Math.max(...rows.map(supportTop));
      const cabinetIds=rows.map(({p})=>p.cabinetId);
      if(kind==='top-filler'||kind==='plinth'){
        const wall=room.drawing2d.walls.find(row=>row.id===wallId);
        const front=Math.max(...rows.map(({p,dim})=>p.inset+dim.depth));
        return {...section,cabinetIds,along,length,inset:kind==='plinth'?plinthInset(front):Math.max(0,front-section.depth),
          ...(kind==='top-filler'?{elevation:top,height:Math.max(1,wall.height-top)}:{})};
      }
      if(!horizontal({kind,plane})) return {...section,cabinetIds:rows.map(({p})=>p.cabinetId),along,length,elevation:kind==='led'?bottom:top};
      return {...section,cabinetIds:rows.map(({p})=>p.cabinetId),along,length,inset,depth:kind==='led'?panelDepth(rows[0].cab,depth):depth,
        elevation:kind==='led'?bottom-section.height:top};
    });
    // A perpendicular run starting at the same corner meets the face of the first run.
    if(kind==='countertop'){
      const walls = room.drawing2d.walls;
      for(let i=1;i<walls.length;i++){
        const previous = walls[i-1];
        const back = sections.find(row=>row.wallId===previous.id && !row.inset && row.along+row.length===previous.length);
        const side = back && sections.find(row=>row.wallId===walls[i].id && !row.inset && row.along===0
          && row.elevation===back.elevation && back.length>=row.depth && row.length>back.depth);
        if(!side)continue;
        side.along = back.depth;
        side.length -= back.depth;
      }
    }
    return sections;
  }

  function anchors(surface){
    return [...new Set(surface.sections.flatMap(section=>section.cabinetIds))];
  }

  function carrySupportAllowances(draft,before,previousPlane,room){
    const samePlane=previousPlane===draft.plane;
    const wasPanel=draft.kind==='led'&&horizontal({kind:draft.kind,plane:previousPlane});
    // The automatic suggestion follows a new panel's orientation until edited.
    if(wasPanel&&!draft.id&&!draft.allowanceEdited){
      const expected=onWall(draft.kind,draft.wallId,room,previousPlane).cutAllowance;
      if(before.every(r=>alike(r.cutAllowance,expected)))return true;
    }
    if(!before.some(r=>r.cutAllowance)&&!(wasPanel&&samePlane))return true;
    return samePlane&&carryAllowances(before,draft.sections,draft);
  }

  function carryAllowances(before,after,surface){
    // A wall-edge allowance follows the whole depth of each new panel piece.
    // Never infer how to join different values or distribute end allowances.
    if(surface?.kind==='led'&&horizontal(surface)&&before.length&&after.length
      &&before.every(r=>r.cabinetIds.length&&Object.keys(r.cutAllowance||{}).every(k=>k==='near'))
      &&after.every(r=>r.cabinetIds.length)){
      const sources=after.map(r=>before.filter(old=>old.cabinetIds.some(id=>r.cabinetIds.includes(id))));
      if(before.every(r=>sources.some(group=>group.includes(r)))){
        for(const [index,group] of sources.entries()){
          if(!group.length)continue;
          const near=group[0].cutAllowance?.near;
          if(group.some(r=>r.cutAllowance?.near!==near))return false;
          if(near)after[index].cutAllowance={near};
          else delete after[index].cutAllowance;
        }
        return true;
      }
    }
    const used=new Set();
    for(const section of before.filter(row=>row.cutAllowance)){
      const candidates=after.filter(row=>row.wallId===section.wallId
        && (section.cabinetIds.length?row.cabinetIds.some(id=>section.cabinetIds.includes(id)):row.cabinetIds.length===0));
      const match=candidates.length===1?candidates[0]:before.length===1&&after.length===1?after[0]:null;
      if(!match||used.has(match))return false;
      match.cutAllowance={...section.cutAllowance};
      used.add(match);
    }
    return true;
  }

  function carryFixtures(before,after){
    const assigned=new Set();
    for(const section of before.filter(row=>row.fixtures||row.pcv||row.windowCut||row.windowReturns||row.segmentId)){
      const candidates=after.filter(row=>row.wallId===section.wallId
        && (section.cabinetIds.length?row.cabinetIds.some(id=>section.cabinetIds.includes(id)):row.cabinetIds.length===0));
      const match=candidates.length===1?candidates[0]:null;
      if(!match||assigned.has(match))return false;
      for(const field of ['fixtures','pcv','windowCut','windowReturns','segmentId'])if(section[field])match[field]=structuredClone(section[field]);
      assigned.add(match);
    }
    return true;
  }

  function millimeterExpression(value){
    const source=String(value).trim();
    if(!/^\d+(?:[,.]\d+)?\s*(?:mm|cm)?(?:\s*\+\s*\d+(?:[,.]\d+)?\s*(?:mm|cm)?)*$/i.test(source))
      throw Error('Wpisz wymiar w milimetrach lub sumę wymiarów, np. 386 mm + 0,8 cm + 3 cm.');
    const sum=source.split('+').reduce((total,term)=>total+Number.parseFloat(term.trim().replace(',','.'))*(/cm\s*$/i.test(term)?10:1),0);
    if(!Number.isSafeInteger(Math.round(sum))||Math.abs(sum-Math.round(sum))>1e-8)throw Error('Wynik musi być w pełnych milimetrach.');
    return Math.round(sum);
  }

  function moveCountertop(length,wallLength,edge,distance){
    const along=edge==='right'?wallLength-length-distance:distance;
    if(along<0||along+length>wallLength)throw Error('Odcinek blatu musi mieścić się na ścianie.');
    return {along,right:wallLength-along-length};
  }

  function fitCountertopDepth(item,rear,overhang){
    const G=FC.drawingGeometry;
    const front=Math.max(...(item.shape?.outline||[
      G.toPlan(item.wall,item.p.along,item.p.inset+item.dimensions.depth)
    ]).map(point=>G.fromPlan(item.wall,point).inset));
    const value=front+overhang-rear,depth=Math.abs(value-Math.round(value))<1e-6?Math.round(value):value;
    if(!Number.isSafeInteger(depth)||depth<=0)throw Error('Przednia krawędź blatu musi znajdować się przed tylną.');
    return depth;
  }

  function fitsFixture(row,section,piece=section){
    const along=section.along+row.along,absoluteInset=section.inset+row.inset,back=absoluteInset-piece.inset;
    if(piece.installedEdges){
      const vertices=Object.values(piece.installedEdges).flatMap(points=>points.slice(0,-1));
      const contains=(x,y)=>{
        let inside=false;
        for(const [index,[a,b]] of vertices.entries()){
          const [c,d]=vertices[(index+1)%vertices.length];
          const cross=(x-a)*(d-b)-(y-b)*(c-a);
          if(cross===0&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;
          if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
        }
        return inside;
      };
      const right=along+row.width,front=absoluteInset+row.depth;
      return [along,right].every(x=>[absoluteInset,front].every(y=>contains(x,y)))&&
        !vertices.some(([x,y])=>x>along&&x<right&&y>absoluteInset&&y<front);
    }
    const far=(back+row.depth)/piece.depth;
    return back>=0&&far<=1&&along>=piece.along+far*(piece.frontStart||0)
      && along+row.width<=piece.along+piece.length-far*(piece.frontEnd||0);
  }

  function intersectsCountertop(box,section,wall){
    const G=FC.drawingGeometry;
    const pts=G.corners(box).map(p=>G.fromPlan(wall,p));
    const [a,b]=[Math.min,Math.max].map(fn=>({along:fn(...pts.map(q=>q.along)),inset:fn(...pts.map(q=>q.inset))}));
    const near=Math.max(section.inset,Math.min(a.inset,b.inset));
    const far=Math.min(section.inset+section.depth,Math.max(a.inset,b.inset));
    if(near>=far)return false;
    const at=(near-section.inset)/section.depth;
    const start=section.along+at*section.frontStart,end=section.along+section.length-at*section.frontEnd;
    return Math.max(start,Math.min(a.along,b.along))<Math.min(end,Math.max(a.along,b.along));
  }

  function countertopWarnings(surface,walls,items,obstacles,all){
    const G=FC.drawingGeometry, warnings=[];
    const pieces=FC.drawingCountertopJoints.resolve(surface,walls,all).pieces;
    for(const [index,section] of pieces.entries()){
      const wall=walls.find(row=>row.id===section.wallId);
      if(!wall)continue;
      const prefix=G.wallName(wall)+' · ';
      const supports=items.filter(item=>item.p.elevation+item.dimensions.height===section.elevation&&
        !['wisząca','moduł'].includes(item.cabinet.type)&&
        !['zmywarkowa','lodowkowa'].includes(item.cabinet.subType));
      if(section.cabinetIds.length&&!supports.some(item=>(item.shape?.boxes||[item.box]).some(box=>intersectsCountertop(box,section,wall))))
        warnings.push(prefix+'Blat stracił podparcie na szafkach.');
      for(const {o,box:obstacle} of obstacles){
        if(o.kind==='window'&&o.detail?.intoWindow&&section.windowReturns?.length!==0&&section.wallId===o.wallId&&section.along<o.along+o.width&&o.along<section.along+section.length){
          const {sashL,sashR,frameL,frameR}=o.detail;
          if(Math.min(sashL??Infinity,sashR??Infinity,frameL??Infinity,frameR??Infinity)<=section.elevation+section.height)
            warnings.push(prefix+'Blat koliduje z ramą lub skrzydłem.');
        }
        if(o.elevation>=section.elevation+section.height||section.elevation>=o.elevation+o.height)continue;
        const opening=['window','door','passage'].includes(o.kind)&&o.wallId===section.wallId&&section.inset<=0&&section.inset+section.depth>0
          && section.along<o.along+o.width&&o.along<section.along+section.length;
        if(opening||o.depth&&obstacle&&intersectsCountertop(obstacle,section,wall))
          warnings.push(prefix+'Blat koliduje z przeszkodą: '+G.obstacleNames[o.kind]+'.');
      }
      const source=surface.sections[index];
      for(const extension of source.windowReturns||[]){
        const opening=obstacles.find(({o})=>o.id===extension.obstacleId)?.o;
        if(!opening||opening.wallId!==source.wallId||opening.along!==source.along+extension.along||opening.width!==extension.width||
          opening.detail?.recessL!==extension.left||opening.detail?.recessR!==extension.right)
          warnings.push(prefix+'Dopasuj blat do zmienionej wnęki okna.');
      }
      if(Object.values(source.fixtures||{}).some(row=>!fitsFixture(row,source,section)))
        warnings.push(prefix+'Sprawdź położenie zlewu lub płyty poza blatem.');
    }
    return [...new Set(warnings)];
  }

  function keepCorner(room,sections,before){
    const walls = room.drawing2d.walls;
    const adjusted = sections.map(section=>({...section}));
    for(let i=1;i<walls.length;i++){
      const a = walls[i-1], b = walls[i];
      const left = before.find(row=>row.wallId===a.id && row.along+row.length===a.length);
      const right = left && before.find(row=>row.wallId===b.id && row.along===left.depth && row.elevation===left.elevation);
      const nextLeft = left && adjusted[before.indexOf(left)], nextRight = right && adjusted[before.indexOf(right)];
      if(!left || !right || !nextLeft || !nextRight || right.along!==left.depth) continue;
      if(nextLeft.wallId!==left.wallId || nextRight.wallId!==right.wallId)continue;
      if(left.inset || right.inset || nextLeft.inset || nextRight.inset) continue;
      if(left.elevation!==right.elevation || nextLeft.elevation!==nextRight.elevation
        || left.along+left.length!==a.length || nextLeft.along+nextLeft.length!==a.length || nextLeft.length<nextRight.depth) continue;
      const growth = nextLeft.depth-left.depth;
      if(nextRight.along!==right.along || nextRight.length!==right.length || nextRight.length<=growth) continue;
      nextRight.along += growth;
      nextRight.length -= growth;
    }
    return adjusted;
  }

  function withOffsets(kind,room,sections,plane,before){
    const neutral = fit(kind,room,anchors({sections}),plane);
    const fitted = kind==='countertop' ? keepCorner(room,sections,before || neutral) : sections;
    return fitted.map(section=>{
      const previous = neutral.find(row=>row.wallId===section.wallId && row.cabinetIds.some(id=>section.cabinetIds.includes(id)));
      if(!previous || !section.cabinetIds.length) return section;
      const offsets = Object.fromEntries(keys.map(key=>[key,section[key]-previous[key]]));
      return {...section,offsets};
    });
  }

  function refit(surface,room){
    const ids = anchors(surface);
    const sections = fit(surface.kind,room,ids,surface.plane,surface.kind==='countertop' && surface.frontClearanceMm===undefined);
    if(!sections.length) return null;
    const supported = new Set(sections.flatMap(section=>section.cabinetIds));
    for(const section of sections){
      const previous = surface.sections.find(row=>row.wallId===section.wallId && row.cabinetIds.some(id=>section.cabinetIds.includes(id)))
        || surface.sections.find(row=>row.cabinetIds.some(id=>section.cabinetIds.includes(id)));
      if(previous&&!previous.cutAllowance)delete section.cutAllowance;
      if(previous?.offsets){
        section.offsets = {...previous.offsets};
        if(surface.kind==='countertop'){
          section.offsets.elevation = 0;
          if(previous.wallId!==section.wallId || previous.cabinetIds.length!==section.cabinetIds.length
            || previous.cabinetIds.some(id=>!section.cabinetIds.includes(id))){
            section.offsets.along = 0;
            section.offsets.length = 0;
          }
        }
        for(const key of keys) section[key] += section.offsets[key];
      }else if(surface.kind==='countertop'){
        section.offsets = Object.fromEntries(keys.map(key=>[key,0]));
      }
      if(!keys.every(key=>Number.isSafeInteger(section[key])) || [section.length,section.depth,section.height].some(value=>value<=0)) return null;
    }
    // An unplaced support is still linked so placing it again can pick up the panel.
    for(const id of ids) if(!supported.has(id)) sections[0].cabinetIds.push(id);
    const loose=surface.sections.filter(section=>!section.cabinetIds.length).map(section=>({...section}));
    const next = {...surface,sections:[...sections,...loose]};
    if(!carryAllowances(surface.sections,next.sections,surface)||!carryFixtures(surface.sections,next.sections))return null;
    return surface.kind==='countertop' ? FC.drawingCountertopJoints.retainWork(surface,next,room.drawing2d.walls) : next;
  }

  function changes(before,after,changed){
    if(!before.drawing2d?.surfaces?.length) return [];
    const ids = new Set(changed);
    return before.drawing2d.surfaces.flatMap(surface=>{
      if(!anchors(surface).some(id=>ids.has(id))) return [];
      const a = refit(surface,before), b = refit(surface,after);
      if(!b || alike(footprint(a),footprint(b)) || alike(footprint(surface),footprint(b))) return [];
      return [{before:surface,after:b}];
    });
  }

  function moved(before,next){
    if(!before.drawing2d?.surfaces?.length || !next) return [];
    const a = new Map(before.drawing2d.placements.map(p=>[p.cabinetId,p]));
    const b = new Map(next.placements.map(p=>[p.cabinetId,p]));
    const ids = [...new Set([...a.keys(),...b.keys()])].filter(id=>!alike(a.get(id),b.get(id)));
    return changes(before,{...before,drawing2d:next},ids);
  }

  function differences({before,after},walls){
    const wallName = FC.drawingGeometry.wallName, flat = horizontal(after);
    const labels = {length:'długość',depth:flat?'głębokość':'grubość',height:flat?'grubość':'wysokość',
      along:'początek',inset:'odsunięcie',elevation:'od podłogi'};
    const remaining = [...before.sections], lines = [];
    for(const section of after.sections){
      const index = remaining.findIndex(row=>row.wallId===section.wallId && (row.cabinetIds.some(id=>section.cabinetIds.includes(id))
        || !row.cabinetIds.length && !section.cabinetIds.length));
      const original = index<0 ? null : remaining.splice(index,1)[0];
      const changes = original ? Object.keys(labels).filter(key=>section[key]!==original[key])
        .map(key=>`${labels[key]} ${original[key]} → ${section[key]} mm`).join(', ')
        : `nowy odcinek ${section.length} × ${flat?section.depth:section.height} mm, od podłogi ${section.elevation} mm`;
      if(changes) lines.push(`${names[before.kind]} · ${wallName(section.wallId,walls)} — ${changes}`);
    }
    for(const section of remaining) lines.push(`${names[before.kind]} · ${wallName(section.wallId,walls)} — odcinek znika po dopasowaniu`);
    return lines;
  }

  function ask(proposals,walls){
    if(!proposals.length) return false;
    return FC.confirmBox.ask({title:'Dostosować blaty i panele?',
      messageLines:proposals.flatMap(proposal=>differences(proposal,walls)),
      confirmText:'Tak, dostosuj',cancelText:'Nie, zachowaj',cancelTone:'neutral',dismissOnOverlay:false,dismissOnEsc:false});
  }

  function apply(drawing,proposals){
    const changed = new Map(proposals.map(({after})=>[after.id,after]));
    return {...drawing,surfaces:drawing.surfaces.map(surface=>changed.get(surface.id) || surface)};
  }

  function prune(drawing,ids){
    const surfaces = (drawing.surfaces||[]).map(surface=>{
      const sections = surface.sections.map(section=>{
        const cabinetIds = section.cabinetIds.filter(id=>ids.has(id));
        if(cabinetIds.length===section.cabinetIds.length) return section;
        const {offsets,...geometry} = section;
        return cabinetIds.length ? {...section,cabinetIds} : {...geometry,cabinetIds};
      });
      return sections.some((section,i)=>section!==surface.sections[i]) ? {...surface,sections} : surface;
    });
    return surfaces.some((surface,i)=>surface!==drawing.surfaces[i]) ? {...drawing,surfaces} : drawing;
  }

  function alignBodies(surface,room){
    const drawing = room.drawing2d, byCabinet = new Map();
    for(const section of surface.sections){
      for(const id of section.cabinetIds)byCabinet.set(id,section);
    }
    const cabinets = new Map(room.cabinets.map(cab=>[cab.id,cab]));
    return drawing.placements.map(p=>{
      const section = byCabinet.get(p.cabinetId);
      if(!section)return p;
      const cab = cabinets.get(p.cabinetId), dim = cab && FC.drawingGeometry.size(cab,p.rotation,room);
      if(!dim || section.wallId!==p.wallId || p.rotation!==0)
        throw Error('Przód korpusu musi być skierowany w stronę przedniej krawędzi blatu.');
      const inset = section.inset+section.depth-surface.frontClearanceMm-dim.depth;
      if(inset<0)throw Error('Korpus nie mieści się pod blatem z takim odsunięciem od przedniej krawędzi.');
      return {...p,inset};
    });
  }

  function pruneConnections(drawing){
    const surfaces=drawing.surfaces||[];
    if(!surfaces.some(surface=>Object.values(surface.connections||{}).some(row=>row.target)))return drawing;
    return {...drawing,surfaces:surfaces.map(surface=>{
      if(!surface.connections)return surface;
      const connections=Object.fromEntries(Object.entries(surface.connections).filter(([,row])=>!row.target||
        surface.sections.some(section=>section.segmentId===row.target.first)&&surfaces.find(other=>other.id===row.target.surface)
          ?.sections.some(section=>section.segmentId===row.target.second)));
      return {...surface,connections};
    })};
  }

  FC.drawingSurfaces = {pruneConnections,panelDepth,panelExtension,panelFronts,profile,hoodSeat,hoodCutouts,profileConflict,checkProfile,sideFiller,pieces,names,isFittingPart,isBlend,keys,horizontal,anchors,onWall,fit,refit,carrySupportAllowances,carryAllowances,carryFixtures,withOffsets,changes,moved,ask,apply,prune,frontClearanceMm,plinthInset,alignBodies,fitsFixture,countertopWarnings,millimeterExpression,moveCountertop,fitCountertopDepth};
})(window);
