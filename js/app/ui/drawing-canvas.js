(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const doc = root.document;
  const svgNS = 'http://www.w3.org/2000/svg';
  let frontClipSequence = 0;
  const labels = root.ResizeObserver ? new root.ResizeObserver(entries=>{
    for(const {target} of entries){
      if(!target.isConnected){labels.unobserve(target);continue;}
      const scale = target.getScreenCTM()?.a;
      if(scale>0) target.style.setProperty('--drawing2d-label-size',12/scale+'px');
    }
  }) : null;
  function svg(name, attrs, parent, text){
    const node = doc.createElementNS(svgNS,name);
    for(const [attr,value] of Object.entries(attrs)) node.setAttribute(attr,value);
    if(text) node.textContent = text;
    if(parent) parent.appendChild(node);
    return node;
  }
  function line(parent,x1,y1,x2,y2,kind){
    return svg('line',{x1,y1,x2,y2,class:kind},parent);
  }
  function label(parent,x,y,text,kind='drawing2d-label'){
    return svg('text',{x,y,class:kind,'text-anchor':'middle'},parent,text);
  }
  function dimension(node){
    node.setAttribute('data-drawing-layer','dimensions');
    return node;
  }
  function planWall(canvas,wall){
    const G = FC.drawingGeometry;
    const start = G.toPlan(wall,0,0), end = G.toPlan(wall,wall.length,0);
    line(canvas,start.x,start.y,end.x,end.y,'drawing2d-wall');
    const midpoint = G.toPlan(wall,wall.length/2,-115);
    const caption = label(canvas,midpoint.x,midpoint.y,G.wallName(wall));
    dimension(svg('tspan',{},caption,` · ${wall.length} mm`));
    if(!wall.dx) caption.setAttribute('transform',`rotate(-90 ${midpoint.x} ${midpoint.y})`);
  }
  function elevationWall(canvas,wall){
    svg('rect',{x:0,y:0,width:wall.length,height:wall.height,class:'drawing2d-elevation-wall'},canvas);
    const markings=dimension(svg('g',{},canvas));
    line(markings,0,wall.height+80,wall.length,wall.height+80,'drawing2d-dimension');
    line(markings,0,wall.height+42,0,wall.height+115,'drawing2d-dimension');
    line(markings,wall.length,wall.height+42,wall.length,wall.height+115,'drawing2d-dimension');
    label(markings,wall.length/2,wall.height+142,`${wall.length} mm`);
    const caption=label(canvas,wall.length/2,-65,FC.drawingGeometry.wallName(wall));
    dimension(svg('tspan',{},caption,` · wysokość ${wall.height} mm`));
  }
  function itemBox(item,wall){
    if(!wall) return item.box;
    const {p,dimensions:d} = item, floor = wall.height-p.elevation;
    return {left:p.along,right:p.along+d.span,top:floor-d.height,bottom:floor};
  }
  function obstacleBox(item,elevation){
    const {o,wall} = item;
    if(elevation){
      const bottom = wall.height-o.elevation;
      return {left:o.along,right:o.along+o.width,top:bottom-o.height,bottom};
    }
    if(o.depth) return item.box;
    // Opening marker in the plan. Its display width does not enter collision checks.
    return FC.drawingGeometry.planBox(wall,{along:o.along,inset:-32},{span:o.width,depth:64});
  }
  function obstacle(canvas,item,elevation,{selectedObstacle,warnings}){
    const {o,wall,label:name} = item, box = obstacleBox(item,elevation);
    const {left,right,top,bottom} = box, alert = warnings.get(o.id)||[];
    const group = svg('g',{class:`drawing2d-obstacle drawing2d-obstacle-${o.kind}${alert.length?' has-warning':''}${selectedObstacle===o.id?' is-selected':''}`,
      'data-obstacle':o.id,role:'button',tabindex:0,'aria-pressed':selectedObstacle===o.id,
      'aria-label':`${name} · ${FC.drawingGeometry.wallName(wall)}`},canvas);
    if(FC.drawingGeometry.isConnection(o))group.setAttribute('data-drawing-layer','utilities');
    if(FC.drawingGeometry.isConnection(o))return FC.drawingEditorControls.connectionSymbol(svg,group,o,(left+right)/2,(top+bottom)/2,alert.length||selectedObstacle===o.id);
    if(box.points)svg('polygon',{points:box.points.map(p=>p.x+','+p.y).join(' '),class:'drawing2d-obstacle-face'},group);
    else svg('rect',{x:left,y:top,width:right-left,height:bottom-top,class:'drawing2d-obstacle-face'},group);
    if(o.kind==='window'){
      if(elevation || !wall.dx) line(group,(left+right)/2,top,(left+right)/2,bottom,'drawing2d-obstacle-detail');
      else line(group,left,(top+bottom)/2,right,(top+bottom)/2,'drawing2d-obstacle-detail');
    }
    if(o.kind==='radiator' && elevation){
      for(const fraction of [.2,.4,.6,.8]){
        const x = left+(right-left)*fraction;
        line(group,x,top,x,bottom,'drawing2d-obstacle-detail');
      }
    }
    if(elevation && o.width>=300 && o.height>=160){
      label(group,(left+right)/2,(top+bottom)/2+16,name,'drawing2d-label');
    }
    svg('title',{},group,[name,`${o.width} × ${o.height} mm`,...alert].join(' · '));
  }
  function surface(cabinet){
    const paint=FC.lacquerPalette?.paint(cabinet);
    if(paint)return {color:paint,wood:false};
    const name = String(cabinet.frontColor||cabinet.bodyColor||'');
    const wood = /dąb|dęb|orzech|sosn|jesion|buk|olcha|brzoz|oak|walnut/i.test(name);
    if(root.CSS?.supports('color',name) && name!=='transparent') return {color:name,wood};
    const palette = [
      [/bia[łl]|alabast|white/i,'#fbfaf5'],[/czarn|antracyt|grafit|black/i,'#495255'],
      [/szar|beton|gr[ae]y/i,'#bcc3c3'],[/sza[łl]wi|ziel|oliwk|green/i,'#a4b694'],
      [/be[żz]|piask|krem/i,'#e2d0b3'],[/dąb|dęb|oak|jesion|sosn|buk|brzoz/i,'#d9b589'],
      [/orzech|walnut/i,'#ae8865']
    ];
    return {color:palette.find(([pattern])=>pattern.test(name))?.[1],wood};
  }
  function cornerElevation(item,room){
    if(item.cabinet.subType!=='narozna_l'||item.shape?.fronts.length!==2)return null;
    const G=FC.drawingGeometry, H=FC.cabinetHandles, parts=H?.panelParts(item.cabinet,room,item.p.elevation+item.dimensions.height)||FC.cabinetAppearance.pieces(item.cabinet,room);
    return item.shape.fronts.flatMap((points,index)=>{
      const part=parts[1-index];
      if(!part)return [];
      const [a,b]=points.map(point=>G.fromPlan(item.wall,point));
      if(a.inset!==b.inset)return [];
      const along=(a.along+b.along)/2;
      const outside=G.toPlan(item.wall,along,a.inset+1);
      if(item.shape.boxes.some(box=>outside.x>box.left&&outside.x<box.right&&outside.y>box.top&&outside.y<box.bottom))return [];
      const width=item.dimensions.span;
      return [{...part,x:(Math.min(a.along,b.along)-item.p.along)/width,w:Math.abs(a.along-b.along)/width,displayMirrored:a.along<b.along}];
    });
  }
  function cabinet(canvas,item,wall,{selected,warnings,mode,room,appearance,sharedMembers}){
    const {p,cabinet:c,dimensions,wall:ownWall} = item;
    const {left,right,top,bottom} = itemBox(item,wall);
    const classes = ['drawing2d-cabinet','drawing2d-cabinet-'+(c.type==='wisząca'?'upper':c.type==='moduł'?'middle':'lower')];
    if(warnings.has(p.cabinetId)) classes.push('has-warning');
    if(selected === p.cabinetId) classes.push('is-selected');
    const group = svg('g',{class:classes.join(' '),'data-cabinet':p.cabinetId,'data-drawing-layer':FC.drawingEditorControls.cabinetLayer(c),role:'button',tabindex:0,
      'aria-label':item.label,'aria-pressed':selected===p.cabinetId},canvas);
    const {color,wood} = surface(c);
    if(mode!=='outline' && color) group.style.setProperty('--drawing2d-fill',color);
    const footprint = !wall && (item.shape||item.box.points)
      ? ['polygon',{points:(item.shape?.outline||item.box.points).map(({x,y})=>x+','+y).join(' ')}]
      : ['rect',{x:left,y:top,width:right-left,height:bottom-top}];
    if(FC.studioFurniture?.isCabinet(c)&&wall&&p.rotation===0){
      FC.studioFurnitureView.elevation(group,c.studioFurniture,{left,right,top,bottom,mode,mirrored:p.mirrored,svg,surface});
      return;
    }
    if(FC.studioFurniture?.isCabinet(c)&&!wall){
      FC.studioFurnitureView.plan(group,c.studioFurniture,item,{mode,svg,surface});
      return;
    }
    svg(footprint[0],{...footprint[1],class:'drawing2d-cabinet-face'},group);
    if(mode==='texture' && wood){
      svg(footprint[0],{...footprint[1],fill:'url(#drawing2d-grain)',class:'drawing2d-cabinet-grain','pointer-events':'none'},group);
    }
    if(!wall){
      const fronts=item.shape?.fronts || [FC.drawingGeometry.frontLine(ownWall,p,dimensions)];
      for(const [index,[a,b]] of fronts.entries()){
        line(group,a.x,a.y,b.x,b.y,'drawing2d-front');
        if(!sharedMembers?.has(p.cabinetId)||!FC.cabinetHandles?.series(c.openingSystem))FC.cabinetAppearanceSvg?.plan(group,c,a,b,appearance?.[FC.cabinetAppearance.key(c)],room,
          {top:p.elevation+dimensions.height,mirrored:p.mirrored,cornerPart:c.subType==='narozna_l'?1-index:undefined});
      }
    }else{
      const parts=cornerElevation(item,room);
      FC.cabinetAppearanceSvg?.elevation(group,c,{left,right,top,bottom},{room,style:appearance?.[FC.cabinetAppearance.key(c)],
        showFronts:(parts!==null||p.rotation===0)&&!sharedMembers?.has(p.cabinetId),mirrored:parts===null&&p.mirrored,parts,floorTop:p.elevation+dimensions.height,showDirection:true,
        frontFill:mode==='outline'?null:part=>FC.lacquerPalette?.paint(c,part)||surface({frontColor:part.color}).color});
    }
    if(right-left>=350 && bottom-top>=180){
      dimension(label(group,(left+right)/2,(top+bottom)/2+16,`${dimensions.span} mm`,'drawing2d-cabinet-label'));
    }
    const number=label(group,(left+right)/2,top+Math.min(97,(bottom-top)/3),'#'+item.number,'drawing2d-cabinet-label');
    number.setAttribute('data-drawing-layer','numbers');
    svg('title',{},group,[item.label,...(warnings.get(p.cabinetId)||[])].join(' '));
  }
  function sharedFronts(room,visible,wall){
    if(!wall)return [];
    return (room?.sets||[]).flatMap(set=>{
      if(!['A','C','D'].includes(set.presetId))return [];
      const members=visible.filter(row=>row.cabinet.setId===set.id);
      if(members.length!==({A:3,C:2,D:3})[set.presetId]||members.some(row=>row.p.rotation!==0||row.p.mirrored))return [];
      const fronts=(room.fronts||[]).filter(f=>f.setId===set.id);
      if(!fronts.length)return [];
      const boxes=members.map(row=>itemBox(row,wall)), left=Math.min(...boxes.map(b=>b.left)), right=Math.max(...boxes.map(b=>b.right));
      const top=Math.min(...boxes.map(b=>b.top)),bottom=Math.max(...boxes.map(b=>b.bottom));
      const width=fronts.reduce((sum,row)=>sum+Math.round(row.width*10),0),height=Math.round(fronts[0].height*10);
      const square=boxes.reduce((sum,b)=>sum+(b.right-b.left)*(b.bottom-b.top),0);
      if(right-left!==width||bottom-top!==height||width*height!==square||
        boxes.some((box,index)=>boxes.slice(index+1).some(other=>FC.drawingGeometry.overlapBox(box,other))))return [];
      return [{members,boxes,fronts,left,top,height:height-Math.max(...members.map(({cabinet})=>FC.cabinetAppearance.legsMm(cabinet,room)))}];
    });
  }
  function paintShared(canvas,groups,mode,room,wall){
    for(const {members,boxes,fronts,top,height,left} of groups){
      const byLayer = new Map();
      members.forEach(({cabinet},index)=>{
        const layer = FC.drawingEditorControls.cabinetLayer(cabinet);
        if(!byLayer.has(layer))byLayer.set(layer,[]);
        byLayer.get(layer).push(boxes[index]);
      });
      const defs = svg('defs',{},canvas);
      const id = 'drawing2d-shared-front-'+ ++frontClipSequence;
      const face = svg('g',{id},defs);
      let x=left;
      const H=FC.cabinetHandles, c=members[0].cabinet;
      const panels=H?.sharedPanels(fronts,height,wall.height-top);
      for(const [index,front] of fronts.entries()){
        const width=Math.round(front.width*10);
        const rect=svg('rect',{x,y:top,width,height,class:'drawing2d-cabinet-face'},face);
        const color=FC.lacquerPalette?.paint(c,front)||surface({frontColor:front.color}).color;
        if(mode!=='outline'&&color)rect.style.setProperty('--drawing2d-fill',color);
        if(panels&&H.series(c.openingSystem))FC.cabinetAppearanceSvg.handle(face,c,panels[index],{x,y:top,w:width,h:height},H.get(room,c));
        if(c.openingSystem===FC.frontServices?.full&&FC.frontServices)svg('line',{x1:x,x2:x+width,y1:top+10,y2:top+10,stroke:'#46545e','stroke-width':6},face);
        if(panels)FC.cabinetAppearanceSvg.direction(face,H.movement(c,panels[index],room),x,top,width,height);
        x+=width;
      }
      for(const [layer,rectangles] of byLayer){
        const clipId = id+'-'+layer;
        const clip = svg('clipPath',{id:clipId},defs);
        for(const box of rectangles)svg('rect',{x:box.left,y:box.top,width:box.right-box.left,height:box.bottom-box.top},clip);
        svg('use',{href:'#'+id,'clip-path':'url(#'+clipId+')','data-shared-front':members[0].cabinet.setId,
          'data-drawing-layer':layer,'pointer-events':'none'},canvas);
      }
    }
  }
  function counterHandles(canvas,{sections,walls,visibleWall,items,surfaces,mode,save}){
    const G=FC.drawingGeometry;
    for(const [index,section] of sections.entries()){
      const wall=walls.find(row=>row.id===section.wallId);
      if(!wall||visibleWall&&visibleWall.id!==wall.id)continue;
      const group=svg('g',{class:'drawing2d-counter-handles'},canvas);
      const project=(x,y)=>visibleWall?{x,y:wall.height-section.elevation-section.height}:G.toPlan(wall,x,y);
      const markers=visibleWall?['left','right']:['left','right','front'];
      const inset=section.inset,front=inset+section.depth,end=section.along+section.length;
      const targets=items.filter(item=>item.p.wallId===wall.id).flatMap(item=>{
        const {p,dimensions}=item;
        return [p.along,p.along+dimensions.span].flatMap(x=>[p.inset,p.inset+dimensions.depth].map(y=>[x,y]));
      });
      for(const row of surfaces.flatMap(surface=>surface.sections).filter(row=>row.wallId===wall.id)){
        for(const x of [row.along,row.along+row.length])
          for(const y of [row.inset,row.inset+row.depth])targets.push([x,y]);
      }
      targets.push([0,inset],[wall.length,inset]);
      for(const edge of markers){
        const x=edge==='left'?section.along:edge==='right'?end:(section.along+end)/2;
        const y=edge==='front'?front:(inset+front)/2;
        const p=project(x,y);
        const title={left:'Lewy koniec blatu',right:'Prawy koniec blatu',front:'Przednia krawędź blatu'}[edge];
        const handle=svg('circle',{cx:p.x,cy:p.y,r:34,'data-counter-handle':edge,'aria-label':title},group);
        svg('title',{},handle,title);
        let drag;
        handle.addEventListener('pointerdown',event=>{
          if(event.button!==0||!event.isPrimary)return;
          event.stopPropagation();
          event.preventDefault();
          const inverse=canvas.getScreenCTM()?.inverse();
          if(!inverse)return;
          drag={id:event.pointerId,inverse,events:new AbortController()};
          const options={capture:true,signal:drag.events.signal};
          root.addEventListener('pointermove',move,options);
          root.addEventListener('pointerup',finish,options);
          root.addEventListener('pointercancel',finish,options);
          handle.setPointerCapture(event.pointerId);
        });
        function move(event){
          if(drag?.id!==event.pointerId)return;
          if(!canvas.isConnected){finish(event);return;}
          event.stopPropagation();
          const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(drag.inverse);
          const local=visibleWall?{along:point.x,inset:y}:G.fromPlan(wall,point);
          const axis=edge==='front'?1:0, raw=axis?local.inset:local.along;
          const tolerance=Math.hypot(drag.inverse.a,drag.inverse.b)*14;
          const choices=mode==='off'?[]:targets.filter(([along,depth])=>mode!=='corner'||visibleWall||
            Math.abs(axis?along-local.along:depth-local.inset)<=tolerance);
          const snap=choices.reduce((best,candidate)=>Math.abs(candidate[axis]-raw)<Math.abs((best?.[axis]??raw+tolerance)-raw)?candidate:best,null);
          const min=edge==='front'?inset+1:edge==='left'?0:section.along+1;
          const max=edge==='front'?Number.MAX_SAFE_INTEGER:edge==='left'?end-1:wall.length;
          const position=Math.max(min,Math.min(max,Math.round(snap?.[axis]??raw)));
          const next={...section};
          if(edge==='front')next.depth=position-inset;
          else if(edge==='right')next.length=position-section.along;
          else{next.along=position;next.length=end-position;}
          drag.next=next;
          group.querySelector('.drawing2d-counter-guide')?.remove();
          const guide=svg('g',{class:'drawing2d-counter-guide','pointer-events':'none'},group);
          const fixed=axis?project(x,inset):project(edge==='left'?end:section.along,y);
          const moving=axis?project(x,position):project(position,y);
          line(guide,fixed.x,fixed.y,moving.x,moving.y,'drawing2d-preview-line');
          if(snap){
            const target=project(...snap);
            svg('circle',{cx:target.x,cy:target.y,r:22,class:'drawing2d-counter-snap'},guide);
          }
          label(guide,(fixed.x+moving.x)/2,(fixed.y+moving.y)/2-52,(axis?next.depth:next.length)+' mm');
          handle.setAttribute('cx',moving.x);handle.setAttribute('cy',moving.y);
        }
        function finish(event){
          if(drag?.id!==event.pointerId)return;
          event.stopPropagation();
          const {events,next}=drag;
          drag=null;events.abort();
          group.querySelector('.drawing2d-counter-guide')?.remove();
          handle.setAttribute('cx',p.x);handle.setAttribute('cy',p.y);
          if(next&&event.type==='pointerup'&&canvas.isConnected)save(index,next);
        }
      }
    }
  }
  function editCounterEdges(piece,walls,input){
    const {node}=FC.drawingEditorControls,J=FC.drawingCountertopJoints,G=FC.drawingGeometry;
    const wall=walls.find(row=>row.id===piece.wallId);
    const dialog=node('dialog',{class:'drawing2d-counter-pcv','aria-label':'Okleina PCV blatu'});
    const form=node('form',{method:'dialog'});
    const choices=node('fieldset');
    const outline=svg('svg',{viewBox:`${piece.along-40} ${piece.inset-60} ${piece.length+80} ${piece.depth+100}`,'aria-label':'Obrys po montażu'},form);
    const edges=J.pcvEdges(piece,wall),labels={rear:'Tylna · od ściany',right:'Prawa',front:'Przednia',left:'Lewa',
      joinStart:'Linia połączenia przy lewym końcu',joinEnd:'Linia połączenia przy prawym końcu'};
    const length=segments=>segments.reduce((sum,segment)=>sum+J.lineLength(segment),0);
    const selected=JSON.parse(input.value),total=node('output',{role:'status'});
    const refresh=()=>{
      const mm=Object.entries(edges).reduce((sum,[key,segments])=>sum+(selected[key]?length(segments):0),0);
      total.textContent='Razem: '+(mm/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' mb';
    };
    for(const [key,segments] of Object.entries(edges)){
      const path=segments.map(segment=>segment.map(p=>G.fromPlan(wall,p)).map(({along,inset},i)=>(i?'L':'M')+along+','+inset).join(' ')).join(' ');
      const edge=svg('path',{d:path,class:'drawing2d-pcv-edge',role:'button',tabindex:0},outline);
      const checkbox=node('input',{type:'checkbox'});
      const heading=labels[key]+' · '+Math.round(length(segments))+' mm';
      edge.setAttribute('aria-label',heading);
      checkbox.checked=!!selected[key];
      const label=node('label',{},heading);label.prepend(checkbox);choices.append(label);
      function toggleState(){
        selected[key]=checkbox.checked;
        edge.setAttribute('aria-pressed',String(checkbox.checked));
        refresh();
      }
      checkbox.addEventListener('change',toggleState);
      const toggle=()=>{checkbox.checked=!checkbox.checked;toggleState();};
      edge.addEventListener('click',toggle);
      edge.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();toggle();}});
      toggleState();
    }
    const save=node('button',{value:'save'},'Zapisz');
    const cancel=node('button',{value:'cancel'},'Anuluj');
    choices.prepend(node('legend',{},'Krawędzie po montażu · '+G.wallName(wall)));
    form.prepend(node('h3',{},'Okleina PCV'));
    form.append(choices,total,cancel,save);
    dialog.append(form);root.document.body.append(dialog);
    dialog.addEventListener('close',()=>{
      if(dialog.returnValue==='save')input.value=JSON.stringify(selected);
      dialog.remove();
    });
    dialog.showModal();
  }
  function surfaceBoxes({walls,wall,surfaces=[],room}){
    const G = FC.drawingGeometry, byWall = new Map(walls.map(row=>[row.id,row]));
    const resolved=FC.drawingCountertopJoints.resolveAll(surfaces,walls);
    return surfaces.flatMap(surface=>(surface.kind==='countertop'
      ? resolved.get(surface.id).pieces
      : FC.rackPanels?.project(surface,room)?.sections??(wall?surface.sections:surface.sections.flatMap(row=>FC.drawingSurfaces.pieces(surface,row)))).flatMap(section=>{
      const support = byWall.get(section.wallId);
      if(!support || (wall && wall.id!==section.wallId)) return [];
      const cross=surface.kind==='closing-side'||section.returnSide;
      const box = wall ? {left:section.along,right:section.along+(cross?section.depth:section.length),
        top:wall.height-section.elevation-section.height,bottom:wall.height-section.elevation}
        : G.planBox(support,section,{span:cross?section.depth:section.length,depth:cross?section.length:section.depth});
      return [{surface,section,box,support}];
    }));
  }
  function paintSurfaces(canvas,options){
    const M = FC.drawingSurfaces;
    const rows = surfaceBoxes(options);
    for(const {surface,section,box,support} of rows){
      const {left,right,top,bottom} = box;
      const name = ({rear:'Zaślepka tylna',side:'Zaślepka boczna'})[section.rackPart]||M.names[surface.kind], width = right-left, height = bottom-top;
      const nameAndWall = name+' · '+FC.drawingGeometry.wallName(support);
      const styleKind=M.isFittingPart(surface.kind)?'wall':surface.kind;
      const layer=styleKind==='wall'&&surface.kind!=='wall'&&surface.kind!=='panel'?'finishes':styleKind;
      const alerts=options.warnings?.get(surface.id)||[];
      const attributes = {'data-drawing-layer':layer,class:`drawing2d-surface drawing2d-surface-${styleKind}${surface.id===options.selectedSurface?' is-selected':''}${alerts.length?' has-warning':''}`};
      if(surface.preview) attributes.class += ' is-preview';
      else Object.assign(attributes,{'data-surface':surface.id,role:'button',tabindex:0,
        'aria-label':nameAndWall,'aria-pressed':surface.id===options.selectedSurface});
      const group = svg('g',FC.drawingMaterials?.decorate2d(attributes,surface,options,FC.drawingCanvas.cabinetFinish)||attributes,canvas);
      if(!options.wall&&surface.kind==='countertop'){
        const points=FC.drawingCountertopJoints.contour(section,support).map(p=>p.x+','+p.y).join(' ');
        svg('polygon',{points,class:'drawing2d-surface-face'},group);
      }else if(box.points)svg('polygon',{points:box.points.map(p=>p.x+','+p.y).join(' '),class:'drawing2d-surface-face'},group);
      else {
        const face=svg('rect',{x:left,y:top,width,height,class:'drawing2d-surface-face'},group);
        if(options.wall&&surface.kind==='plinth'&&!surface.preview){
          face.style.fill='var(--surface-fill,#dce3e3)';
          face.style.fillOpacity='1';
        }
      }
      if(alerts.length)svg('title',{},group,alerts.join(' '));
      if(options.wall && width>=350 && height>=150) label(group,(left+right)/2,(top+bottom)/2,name);
      const flat=M.horizontal(surface),size=`${section.length} × ${flat?section.depth:section.height} mm`;
      const allowance=FC.cutAllowance?.note(section.cutAllowance,FC.cutAllowance.drawingLabels(flat));
      if(allowance&&!section.basePiece){
        const cross=surface.kind==='closing-side'||section.returnSide;
        const points=options.wall
          ? [{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}]
          : FC.drawingCountertopJoints.contour(cross?{...section,length:section.depth,depth:section.length,frontStart:0,frontEnd:0}
            :{frontStart:0,frontEnd:0,...section},support);
        const edgePoints=cross&&!options.wall?{start:[0,1],end:[3,2],near:[0,3],far:[1,2]}:{start:[0,3],end:[1,2],near:[0,1],far:[3,2]};
        for(const [edge,mm] of Object.entries(section.cutAllowance)){
          if((edge==='near'||edge==='far')&&!!options.wall===flat)continue;
          const [a,b]=edgePoints[edge].map(i=>points[i]);
          const marker=dimension(line(group,a.x,a.y,b.x,b.y,'drawing2d-cut-allowance-edge'));
          marker.setAttribute('data-cut-allowance-edge',edge);
        }
      }
      const templates=surface.work?.templates?.join(' • ');
      if(surface.id===options.selectedSurface){
        dimension(label(group,(left+right)/2,(top+bottom)/2,size));
        if(templates)label(group,(left+right)/2,(top+bottom)/2+48,'Szablony: '+templates);
      }
      svg('title',{},group,[nameAndWall,size,templates].filter(Boolean).join(' · '));
    }
    if(!options.wall){
      for(const row of options.surfaces||[]){
        if(row.kind!=='countertop')continue;
        for(const section of row.sections){
          const wall=options.walls.find(candidate=>candidate.id===section.wallId);
          if(!wall)continue;
          for(const [kind,fixture] of Object.entries(section.fixtures||{})){
            const start=FC.drawingGeometry.toPlan(wall,section.along+fixture.along,section.inset+fixture.inset);
            const angle=Math.atan2(wall.dy,wall.dx)*180/Math.PI;
            const layer=svg('g',{'pointer-events':'none','data-drawing-layer':'countertop','data-fixture-confirmed':fixture.confirmed,
              transform:`translate(${start.x} ${start.y}) rotate(${angle})`},canvas);
            FC.cabinetAppearanceSvg.appliance(layer,kind,{x:0,y:0,w:fixture.width,h:fixture.depth},'technical');
          }
        }
      }
    }
    if(options.wall) return;
    const resolved=FC.drawingCountertopJoints.resolveAll(options.surfaces||[],options.walls);
    for(const surface of options.surfaces||[]){
      if(surface.kind!=='countertop')continue;
      for(const joint of resolved.get(surface.id).joints){
        const title=FC.drawingCountertopJoints.modes[joint.mode]+' • '+Math.round(joint.length)+' mm';
        const attrs={'data-drawing-layer':'countertop'};
        if(!surface.preview)Object.assign(attrs,{'data-counter-joint':surface.id+'|'+joint.id,role:'button',tabindex:0,'aria-label':title});
        const target=svg('g',attrs,canvas);
        const points=joint.seam.map(p=>p.x+','+p.y).join(' ');
        svg('polyline',{points,class:'drawing2d-surface-seam'+(joint.mode==='profile'?' is-profile':'')},target);
        if(!surface.preview){
          svg('polyline',{points,class:'drawing2d-joint-hit'},target);
          svg('title',{},target,title);
        }
      }
    }
  }
  function frame({walls,items,obstacles,wall,preview,surfaces,room}){
    const corners = [
      ...items.filter(item=>!wall || item.p.wallId===wall.id).map(item=>itemBox(item,wall)),
      ...obstacles.filter(item=>!wall || item.o.wallId===wall.id).map(item=>obstacleBox(item,wall)),
      ...surfaceBoxes({walls,wall,surfaces,room}).map(row=>row.box)
    ];
    if(wall){
      corners.push({left:0,top:0,right:wall.length,bottom:wall.height+120});
    }else{
      for(const row of preview ? [...walls,preview.wall] : walls){
        const end = FC.drawingGeometry.toPlan(row,row.length,0);
        corners.push({left:Math.min(row.x,end.x),top:Math.min(row.y,end.y),right:Math.max(row.x,end.x),bottom:Math.max(row.y,end.y)});
      }
    }
    const left = Math.min(...corners.map(box=>box.left))-250;
    const top = Math.min(...corners.map(box=>box.top))-250;
    const width = Math.max(850,Math.max(...corners.map(box=>box.right))-left+250);
    const height = Math.max(750,Math.max(...corners.map(box=>box.bottom))-top+250);
    return [left,top,width,height];
  }
  function paintPreview(canvas,preview){
    canvas.querySelector('.drawing2d-wall-preview')?.remove();
    if(!preview) return;
    const {wall,hasLength,side} = preview;
    const G = FC.drawingGeometry;
    const start = G.toPlan(wall,0,0), end = G.toPlan(wall,wall.length,0);
    const group = svg('g',{class:'drawing2d-wall-preview','aria-hidden':'true'},canvas);
    line(group,start.x,start.y,end.x,end.y,'drawing2d-preview-line');
    const anchor = side==='left' ? end : start;
    if(side!=='first') svg('rect',{x:anchor.x-32,y:anchor.y-32,width:64,height:64,class:'drawing2d-join'},group);
    const tip = side==='left' ? start : end;
    const sign = side==='left' ? -1 : 1, dx = wall.dx*sign, dy = wall.dy*sign;
    svg('polygon',{points:`${tip.x},${tip.y} ${tip.x-95*dx-45*dy},${tip.y-95*dy+45*dx} ${tip.x-95*dx+45*dy},${tip.y-95*dy-45*dx}`,
      class:'drawing2d-preview-arrow'},group);
    const mid = G.toPlan(wall,wall.length/2,-115);
    const caption = label(group,mid.x,mid.y,hasLength?G.wallName(wall.id):'Wpisz długość');
    if(hasLength)dimension(svg('tspan',{},caption,` · ${wall.length} mm`));
    if(!wall.dx) caption.setAttribute('transform',`rotate(-90 ${mid.x} ${mid.y})`);
  }
  function paint(stage,options){
    const {walls,wall,items,obstacles,mode,zoom,preview} = options;
    if(!walls.length && !preview) return null;
    const visible = wall ? items.filter(item=>item.p.wallId===wall.id) : items;
    const visibleObstacles = wall ? obstacles.filter(item=>item.o.wallId===wall.id) : obstacles;
    const canvas = svg('svg',{class:`drawing2d-canvas drawing2d-${mode}`,viewBox:frame(options).join(' '),
      'aria-label':wall?'Widok · '+FC.drawingGeometry.wallName(wall):'Rzut pomieszczenia z góry'},stage);
    canvas.style.width = zoom+'%';
    canvas.style.height = Math.round(470*zoom/100)+'px';
    if(mode==='texture'){
      const pattern = svg('pattern',{id:'drawing2d-grain',width:42,height:145,patternUnits:'userSpaceOnUse'},svg('defs',{},canvas));
      svg('path',{d:'M 7,-5 Q 18,24 8,66 T 7,150 M 26,-5 Q 16,33 32,77 T 26,150',fill:'none',stroke:'#654928','stroke-width':3,opacity:.25},pattern);
    }
    if(wall) elevationWall(canvas,wall);
    else walls.forEach(row=>planWall(canvas,row));
    const sharedWalls=wall?[wall]:walls;
    const shared=sharedWalls.flatMap(row=>sharedFronts(options.room,visible.filter(item=>item.wall.id===row.id),row));
    const sharedMembers=new Set(shared.flatMap(row=>row.members.map(item=>item.p.cabinetId)));
    for(const item of visible) cabinet(canvas,item,wall,{...options,sharedMembers});
    if(wall)paintShared(canvas,shared,mode,options.room,wall);
    else for(const {members,fronts,left,top,height} of shared){
      const {cabinet:c,wall}=members[0], H=FC.cabinetHandles;
      if(!H?.series(c.openingSystem))continue;
      const w=fronts.reduce((length,front)=>length+Math.round(front.width*10),0);
      const depth=Math.max(...members.map(({p,dimensions})=>p.inset+dimensions.depth));
      const [a,b]=[left+w,left].map(along=>FC.drawingGeometry.toPlan(wall,along,depth));
      const group=svg('g',{'pointer-events':'none','data-drawing-layer':FC.drawingEditorControls.cabinetLayer(c)},canvas);
      FC.cabinetAppearanceSvg.plan(group,c,a,b,undefined,options.room,
        {shared:H.sharedPanels(fronts,height,wall.height-top),top:wall.height-top});
    }
    paintSurfaces(canvas,options);
    for(const item of visibleObstacles) obstacle(canvas,item,wall,options);
    paintPreview(canvas,preview);
    labels?.observe(canvas);
    if(options.editor||options.measurement)FC.surveyView?.paint(canvas,options);
    return canvas;
  }
  function itemsForRoom(room,walls){
    const G=FC.drawingGeometry;
    const byId=new Map((room.cabinets||[]).map(cab=>[cab.id,cab])), byWall=new Map(walls.map(row=>[row.id,row]));
    return (room.drawing2d?.placements||[]).flatMap(p=>{
      const cabinet=byId.get(p.cabinetId), raw=byWall.get(p.wallId),wall=raw&&G.guide(raw);
      const dimensions=cabinet&&G.size(cabinet,p.rotation,room);
      if(!wall||!dimensions)return [];
      const label=cabinet.name||[cabinet.type,cabinet.subType,Math.round(Number(cabinet.width)*10)+' mm'].filter(Boolean).join(' · ');
      return [{p,cabinet,wall,dimensions,box:G.planBox(wall,p,dimensions),shape:G.planShape(wall,p,dimensions),label,number:room.cabinets.indexOf(cabinet)+1}];
    });
  }
  function printInstallation(room,name,hiddenLayers){
    const drawing=room.drawing2d;
    if(!drawing?.walls.length)return false;
    const G=FC.drawingGeometry,M=FC.drawingSurfaces;
    const walls=G.walls(drawing), items=itemsForRoom(room,walls), obstacles=G.obstacles(drawing,walls);
    const surfaces=drawing.surfaces||[], warnings=G.warnings(items,obstacles), sheets=[];
    for(const row of surfaces)if(row.kind==='countertop')warnings.set(row.id,M.countertopWarnings(row,walls,items,obstacles,surfaces));
    const rootElement=doc.createElement('main');
    function element(parent,tag,value){
      const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el;
    }
    for(const wall of [null,...walls]){
      const page=element(rootElement,'section','');
      element(page,'h1','Dokumentacja montażowa · '+name);
      element(page,'h2',wall?G.wallName(wall):'Rzut z góry');
      const canvas=paint(page,{walls,wall,items,obstacles,room,appearance:FC.cabinetAppearance.read(),surfaces,warnings,mode:'outline',zoom:100});
      canvas.removeAttribute('style');if(hiddenLayers?.has('opening'))FC.drawingEditorControls.setLayer(canvas,'opening',false);
      if(wall){
        sheets.splice(0,sheets.length,...items.filter(row=>row.wall.id===wall.id).map(({p,dimensions,cabinet,label})=>
          [label,p.along,G.bottom(p,dimensions),dimensions.span+' × '+dimensions.depth+' × '+dimensions.height,p.inset,
            p.rotation*90+'°'+(p.mirrored?' · lustro':''),cabinet.openingSystem||'']));
        for(const row of surfaces)for(const section of row.sections.filter(s=>s.wallId===wall.id)){
          const flat=M.horizontal(row);
          const description=M.names[row.kind]+(FC.cutAllowance?.note(section.cutAllowance,FC.cutAllowance.drawingLabels(flat))
            ?' · '+FC.cutAllowance.note(section.cutAllowance,FC.cutAllowance.drawingLabels(flat)):'');
          sheets.push([description,section.along,section.elevation,section.length+' × '+section.depth+' × '+section.height,section.inset,'','']);
          for(const [kind,f] of Object.entries(section.fixtures||{})){
            sheets.push([kind==='sink'?'Zlew':kind==='gas-hob'?'Płyta gazowa':'Płyta elektryczna',section.along+f.along,
              section.elevation+section.height,f.width+' × '+f.depth,section.inset+f.inset,f.confirmed?'Wycięcie potwierdzone':'Propozycja wycięcia','']);
          }
        }
        for(const {o,label} of obstacles.filter(entry=>entry.wall.id===wall.id))
          sheets.push([label,o.along,o.elevation,G.isConnection(o)?'środek':o.width+' × '+o.height,o.depth||'','','']);
        const table=element(page,'table',''),head=element(element(table,'thead',''),'tr',''),body=element(table,'tbody','');
        for(const caption of ['Element','Od początku [mm]','Od podłogi [mm]','Wymiary [mm]','Od ściany [mm]','Ustawienie','Otwieranie'])element(head,'th',caption);
        for(const row of sheets){
          const tr=element(body,'tr','');
          for(const value of row)element(tr,'td',value);
        }
      }else{
        const alerts=[...new Set([...warnings.values()].flat())];
        if(alerts.length){
          element(page,'h3','Uwagi do sprawdzenia');
          const ul=element(page,'ul','');
          for(const warning of alerts)element(ul,'li',warning);
        }
      }
    }
    return FC.quotePdf.openPrintView(`<!doctype html><html lang="pl"><meta charset="utf-8"><title>Dokumentacja montażowa</title>
      <style>@page{size:A4 landscape;margin:12mm}body{font:10pt Arial,sans-serif;color:#14282e}
      section+section{break-before:page}h1{font-size:17pt;margin:0 0 6pt}h2{font-size:13pt;margin:0}
      svg.drawing2d-canvas{display:block;width:100%;height:105mm;--drawing2d-label-size:85px}
      svg text{font:bold var(--drawing2d-label-size) Arial;fill:#162f38}svg line{stroke:#31434d;stroke-width:2;vector-effect:non-scaling-stroke}
      .drawing2d-wall{stroke-width:3}[data-opening-direction]{stroke:#627780;stroke-width:.75}.drawing2d-elevation-wall,.drawing2d-cabinet-face{fill:#fff;stroke:#39515c;stroke-width:2;vector-effect:non-scaling-stroke}
      .drawing2d-obstacle-face{fill:#e9f1f3;stroke:#39515c;stroke-width:2;vector-effect:non-scaling-stroke}
      .drawing2d-surface-face{fill:#7771;stroke:#39515c;stroke-width:2;vector-effect:non-scaling-stroke}
      .drawing2d-cut-allowance-edge,.has-warning .drawing2d-surface-face{stroke:#873d27;stroke-dasharray:6 4}
      table{border-collapse:collapse;width:100%;font-size:9pt}thead{display:table-header-group}
      th,td{border-bottom:1px solid #9aafb4;text-align:left;padding:3px 4px}tr{break-inside:avoid}
      </style>${rootElement.outerHTML}</html>`);
  }
  FC.drawingCanvas = {editCounterEdges,counterHandles,paint,frame,paintPreview,itemsForRoom,printInstallation,cabinetFinish:surface,sharedFronts,cornerElevation,itemBox};
})(window);
