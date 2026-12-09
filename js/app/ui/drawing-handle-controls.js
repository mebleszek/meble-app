(function(root){
  'use strict';
  const FC=root.FC;
  const svg=(parent,name,attrs)=>{
    const node=root.document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    parent.append(node);
    return node;
  };

  function frontsFor(item,items,wall,room,hiddenLayers){
    const H=FC.cabinetHandles, R=FC.drawingCanvas, c=item.cabinet;
    const top=item.p.elevation+item.dimensions.height;
    const shared=R.sharedFronts(room,items.filter(row=>row.wall.id===wall.id),wall)
      .find(row=>row.members.includes(item));
    if(shared){
      if(shared.members.some(({cabinet})=>hiddenLayers.has(FC.drawingEditorControls.cabinetLayer(cabinet))))return null;
      const {fronts,left,top,height,members}=shared;
      let x=left;
      const panels=H.sharedPanels(fronts,height,wall.height-top).map(front=>{
        const row={front,box:{x,y:top,w:front.width,h:height}};
        x+=front.width;
        return row;
      });
      return {cab:members[0].cabinet,panels};
    }
    if(hiddenLayers.has(FC.drawingEditorControls.cabinetLayer(c)))return null;
    const {left,right,top:y,bottom}=R.itemBox(item,wall);
    const corner=R.cornerElevation(item,room);
    if(corner===null&&item.p.rotation!==0)return null;
    const parts=corner||H.panelParts(c,room,top);
    const width=right-left,height=H.measurements(c,room,top).height;
    const mirrored=corner===null&&item.p.mirrored;
    const panels=parts.filter(part=>part.handleKey).map(front=>({front,box:{
      x:left+width*(mirrored?1-front.x-front.w:front.x),y:y+height*front.y,w:width*front.w,h:height*front.h,mirrored:front.displayMirrored??mirrored
    }}));
    return {cab:c,panels};
  }

  function create(){
    let active;
    function mount({form,canvas,item,items,wall,room,drawing,hiddenLayers,preview3d,busy,refresh,save}){
      const H=FC.cabinetHandles, {node}=FC.drawingEditorControls;
      const position=form?.dataset.drawingForm==='position';
      const context=position&&canvas&&item&&wall&&!preview3d&&frontsFor(item,items,wall,room,hiddenLayers);
      if(!context||!H.series(H.openingCabinet(context.cab).openingSystem)||!context.panels.length){
        active=null;
        return;
      }
      const {cab,panels}=context, owner=H.owner(cab);
      const baseline=JSON.stringify(H.get(room,cab));
      const signature=JSON.stringify([owner,wall.id,baseline,cab.openingSystem,panels]);
      if(active?.signature!==signature)active=null;
      const makeButton=(label,action)=>{
        const el=node('button',{type:'button'},label);
        el.onclick=()=>{if(!busy())action();};
        return el;
      };
      const extras=form.querySelector('.drawing2d-form-extras');
      if(!active){
        const layout=H.get(room,cab);
        const opposite=layout.orientation==='vertical'?'horizontal':'vertical';
        const alternate={...layout,orientation:opposite};
        const fronts=panels.map(row=>row.front);
        if(!H.orphaned(layout,fronts).length&&fronts.some(front=>H.resolve(cab,front,layout).issue)
          &&fronts.every(front=>!H.resolve(cab,front,alternate).issue)){
          extras.append(makeButton(opposite==='vertical'?'Ustaw uchwyty pionowo':'Ustaw uchwyty poziomo',()=>{
            save({...drawing,handleLayouts:{...drawing.handleLayouts,[owner]:alternate}},()=>{active=null;});
          }));
        }
        extras.append(makeButton('Korekta położenia uchwytów',()=>{
          active={signature,baseline,draft:structuredClone(H.get(room,cab))};
          refresh();
        }));
        return;
      }
      const draft=active.draft, family=H.series(H.openingCabinet(cab).openingSystem);
      canvas.querySelectorAll('[data-handle-owner]').forEach(node=>{
        if(node.dataset.handleOwner===owner)node.setAttribute('visibility','hidden');
      });
      const overlay=svg(canvas,'g',{'data-handle-editor':'true'});
      const controls=node('fieldset',{class:'drawing2d-handle-settings'});
      controls.append(node('legend',{},'Korekta położenia uchwytów'),node('p',{},H.titles[family]));
      form.querySelector('[type=submit]').disabled=true;
      const orientation=node('div',{class:'drawing2d-handle-actions',role:'group','aria-label':'Orientacja uchwytów'});
      for(const axis of H.orientations){
        const el=makeButton(axis==='horizontal'?'Poziomy':'Pionowy',()=>{draft.orientation=axis;refresh();});
        el.setAttribute('aria-pressed',String((draft.orientation||'horizontal')===axis));
        el.disabled=panels.every(({front})=>front.kind==='drawer'||front.kind==='flap');
        orientation.append(el);
      }
      controls.append(orientation);
      const missing=H.orphaned(draft,panels.map(row=>row.front));
      if(missing.length&&cab.subType!=='narozna_l'){
        controls.append(node('p',{role:'status'},H.message('OPENING_HANDLE_OVERRIDE_CONFLICT')),makeButton('Usuń korekty nieistniejących frontów',()=>{
          for(const key of missing)delete draft.overrides[key];
          if(!Object.keys(draft.overrides).length)delete draft.overrides;
          refresh();
        }));
      }

      function store(front,placement,sku,center){
        const overrides=draft.overrides||={};
        overrides[front.handleKey]={center,series:family,orientation:placement.orientation,edge:placement.edge,topology:front.topology,...(sku?{sku}:{})};
      }

      for(const [index,{front,box}] of panels.entries()){
        const result=H.resolve(cab,front,draft);
        const placement=result.issue?result.model&&result.proposal:result;
        const section=node('div',{class:'drawing2d-handle-front'});
        section.append(node('strong',{},'Front '+(index+1)),node('p',{role:'status'},H.status(result)));
        if(!front.paired&&['door','corner-l','carousel','flap','built-in-fridge'].includes(front.kind)){
          const flap=front.kind==='flap';
          const hinge=node('select',{'aria-label':'Strona zawiasów · front '+(index+1)});
          for(const [value,name] of flap?[['top','Góra'],['bottom','Dół']]:[['left','Lewa'],['right','Prawa']]){
            hinge.append(node('option',{value},name));
          }
          hinge.value=draft.hinges?.[front.handleKey]||(flap?'top':front.hinge);
          hinge.onchange=()=>{
            (draft.hinges||={})[front.handleKey]=hinge.value;
            refresh();
          };
          section.append(hinge);
        }
        const restore=makeButton('Przywróć automatyczne położenie',()=>{
          delete draft.overrides?.[front.handleKey];
          if(draft.overrides&&!Object.keys(draft.overrides).length)delete draft.overrides;
          refresh();
        });
        restore.disabled=!draft.overrides?.[front.handleKey];
        if(placement){
          const sizes=node('select',{'aria-label':'Długość uchwytu · front '+(index+1)});
          sizes.append(node('option',{value:''},'Rozmiar automatyczny'));
          for(const row of H.catalog[family]){
            const check=H.resolve(cab,front,draft,row.sku);
            if(check.issue&&!check.model)continue;
            sizes.append(node('option',{value:row.sku},row.length+' mm · '+row.sku));
          }
          sizes.value=draft.overrides?.[front.handleKey]?.sku||'';
          sizes.onchange=()=>{
            const next=H.resolve(cab,front,draft,sizes.value||null);
            const fit=next.issue?next.model&&next.proposal:next;
            if(!fit)return;
            const center=Math.max(fit.range[0],Math.min(fit.range[1],placement.center));
            store(front,fit,sizes.value,center);
            refresh();
          };
          section.append(sizes);
          const offset=node('input',{type:'number',step:'any',min:placement.range[0],max:placement.range[1],
            value:placement.center,'aria-label':'Położenie środka · front '+(index+1)+' (mm)'});
          offset.onchange=()=>{
            if(!offset.validity.valid||!Number.isFinite(offset.valueAsNumber))return;
            store(front,placement,sizes.value,offset.valueAsNumber);
            refresh();
          };
          section.append(node('label',{},placement.orientation==='vertical'?'Środek od góry (mm)':'Środek od lewej (mm)'),offset);
          if(result.issue)section.append(makeButton('Użyj proponowanego położenia',()=>{
            store(front,placement,sizes.value,placement.center);refresh();
          }));
          wireDrag(overlay,canvas,box,front,placement,result,offset,center=>{
            store(front,placement,sizes.value,center);
            refresh();
          });
        }
        section.append(restore);
        controls.append(section);
      }
      const actions=node('div',{class:'drawing2d-handle-actions'});
      const apply=makeButton('Zastosuj',()=>{
        const layouts={...drawing.handleLayouts};
        if((draft.orientation||'horizontal')===(cab.handleOrientation||'horizontal')&&!draft.overrides&&!draft.hinges)delete layouts[owner];
        else layouts[owner]=structuredClone(draft);
        if(JSON.stringify(layouts)===JSON.stringify(drawing.handleLayouts||{})){
          active=null;refresh();return;
        }
        save({...drawing,handleLayouts:layouts},()=>{active=null;});
      });
      apply.classList.add('drawing2d-primary');
      apply.disabled=(missing.length>0&&cab.subType!=='narozna_l')||panels.some(({front})=>H.resolve(cab,front,draft).issue);
      actions.append(makeButton('Anuluj',()=>{active=null;refresh();}),apply);
      controls.append(actions);
      extras.after(controls);
      form.onsubmit=event=>{event.preventDefault();event.stopPropagation();};
    }
    return {mount,dirty:()=>!!active&&JSON.stringify(active.draft)!==active.baseline};
  }

  function wireDrag(parent,canvas,box,front,placement,result,field,save){
    const vertical=placement.orientation==='vertical';
    const scale=vertical?box.h/front.height:box.w/front.width;
    const sign=!vertical&&box.mirrored?-1:1;
    const start=vertical?box.y:box.x+(sign<0?box.w:0);
    const cross=vertical?box.x+(box.mirrored?1-placement.x/front.width:placement.x/front.width)*box.w:
      box.y+placement.y/front.height*box.h;
    const line=(from,to,attrs)=>svg(parent,'line',vertical?
      {x1:cross,y1:from,x2:cross,y2:to,...attrs}:{x1:from,y1:cross,x2:to,y2:cross,...attrs});
    const along=n=>start+sign*n*scale;
    const [min,max]=placement.range;
    line(along(min),along(max),{stroke:'#097a70','stroke-width':1.5,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke',
      'pointer-events':'none'});
    const half=result.model.length/2;
    const grip=line(along(placement.center-half),along(placement.center+half),{
      stroke:'#115e58','stroke-width':5,'stroke-linecap':'round','vector-effect':'non-scaling-stroke',
      'data-handle-drag':front.handleKey,'aria-hidden':'true'});
    grip.style.touchAction='none';
    grip.style.cursor=vertical?'ns-resize':'ew-resize';
    const hit=svg(parent,'rect',{fill:'transparent','data-handle-touch':front.handleKey,'aria-hidden':'true'});
    const pad=13/Math.max(.001,canvas.getScreenCTM()?.a||1);
    function hitBounds(center){
      const a=along(center-half),b=along(center+half);
      const axis0=vertical?box.y:box.x,axis1=axis0+(vertical?box.h:box.w);
      const cross0=vertical?box.x:box.y,crossSize=vertical?box.w:box.h;
      const width=Math.min(crossSize,2*pad);
      const left=Math.max(cross0,Math.min(cross0+crossSize-width,cross-pad));
      const from=Math.max(axis0,Math.min(a,b)-pad),to=Math.min(axis1,Math.max(a,b)+pad);
      return vertical?{x:left,y:from,width,height:to-from}:{x:from,y:left,width:to-from,height:width};
    }
    hit.style.touchAction='none';
    hit.style.cursor=grip.style.cursor;
    let drag;
    const coordinate=(event,inverse)=>{
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse);
      return vertical?point.y:point.x;
    };
    const move=center=>{
      grip.setAttribute(vertical?'y1':'x1',along(center-half));
      grip.setAttribute(vertical?'y2':'x2',along(center+half));
      for(const [key,value] of Object.entries(hitBounds(center)))hit.setAttribute(key,value);
    };
    move(placement.center);
    hit.addEventListener('pointerdown',event=>{
      if(drag||event.button!==0||!event.isPrimary)return;
      const inverse=canvas.getScreenCTM()?.inverse();
      if(!inverse)return;
      event.preventDefault();
      event.stopPropagation();
      const listeners=new AbortController();
      drag={id:event.pointerId,from:coordinate(event,inverse),center:placement.center,inverse,listeners};
      const options={capture:true,signal:listeners.signal};
      root.addEventListener('pointermove',onMove,options);
      root.addEventListener('pointerup',finish,options);
      root.addEventListener('pointercancel',finish,options);
      hit.setPointerCapture(event.pointerId);
      grip.setAttribute('stroke','#607a79');
    });
    function onMove(event){
      if(drag?.id!==event.pointerId)return;
      if(!canvas.isConnected){finish(event);return;}
      event.stopPropagation();
      const next=placement.center+(coordinate(event,drag.inverse)-drag.from)/scale*sign;
      drag.center=Math.round(Math.max(min,Math.min(max,next))*1000)/1000;
      move(drag.center);
      field.value=drag.center;
    }
    function finish(event){
      if(drag?.id!==event.pointerId)return;
      event.stopPropagation();
      const {center,listeners}=drag;
      listeners.abort();
      drag=null;
      if(canvas.isConnected&&event.type==='pointerup'&&center!==placement.center){save(center);return;}
      grip.setAttribute('stroke','#115e58');
      move(placement.center);
      field.value=placement.center;
    }
    hit.onclick=event=>event.stopPropagation();
  }

  FC.drawingHandleControls={create};
})(window);
