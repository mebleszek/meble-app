(function(root){
  'use strict';
  const FC=root.FC;
  const NS='http://www.w3.org/2000/svg';
  const views={front:['x','z'],top:['x','y'],side:['y','z']};
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const rect=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];

  function projection(part,view){
    const [across,up]=views[view],size=FC.studioFurniture.size(part);
    const flat={xy:{top:['x','y']},xz:{front:['x','z']},yz:{side:['y','z']}}[part.plane]?.[view];
    const loops=flat?FC.studioFurniture.outlines(part):[rect(size[across],size[up])];
    return loops.map(loop=>loop.map(([a,b])=>[part[across]+a,-part[up]-b]));
  }
  function pathData(part,view){
    return projection(part,view).map(loop=>'M'+loop.map(point=>point.join(',')).join('L')+'Z').join(' ');
  }
  function render(draft,view,{selected,zoom=1,editing=false}={}){
    const studio=FC.studioFurniture,box=studio.bounds(draft),[across,up]=views[view];
    const svg=document.createElementNS(NS,'svg');
    const width=Math.max(box[across]||1,1),height=Math.max(box[up]||1,1);
    const pad=Math.max(width,height)*.08;
    const visibleWidth=(width+pad*2)/zoom,visibleHeight=(height+pad*2)/zoom;
    svg.setAttribute('viewBox',[(width-visibleWidth)/2,(-height-visibleHeight)/2,visibleWidth,visibleHeight].join(' '));
    svg.setAttribute('role',editing?'group':'img');
    svg.setAttribute('aria-label','Rysunek konstrukcji');
    svg.classList.add('studio-preview-shape');
    const valid=p=>[p.x,p.y,p.z,p.a,p.b,p.thickness].every(n=>Number.isFinite(n)&&n>=0);
    const depth=Object.keys(box).find(key=>key!==across&&key!==up);
    const parts=draft.parts.filter(valid).sort((a,b)=>view==='top'?a[depth]-b[depth]:b[depth]-a[depth]);
    for(const part of parts){
      const el=document.createElementNS(NS,'path');
      el.setAttribute('d',pathData(part,view));
      el.setAttribute('fill-rule','evenodd');
      el.setAttribute('fill',editing?finish(part):'#dce7dc');
      el.setAttribute('stroke','#244341');
      el.setAttribute('vector-effect','non-scaling-stroke');
      if(editing){
        el.dataset.studioPart=part.id;
        el.setAttribute('tabindex','0');
        el.setAttribute('role','button');
        el.setAttribute('aria-label',part.name);
        el.setAttribute('aria-pressed',String(selected===part.id));
      }
      const title=document.createElementNS(NS,'title');
      title.textContent=part.name;el.append(title);svg.append(el);
    }
    return svg;
  }
  function finish(part){
    const material=FC.catalogSelectors?.getSheetMaterials().find(row=>row.id===part.materialId);
    return FC.drawingCanvas?.cabinetFinish({frontColor:material?.name})?.color
      ||{xy:'#dce7dc',xz:'#a6c0b9',yz:'#d7c3a3'}[part.plane];
  }
  function snap(value,span,targets,tolerance){
    const options=targets.flatMap(target=>[target,target-span]).filter(candidate=>candidate>=0&&candidate<=20000);
    const found=options.reduce((best,candidate)=>Math.abs(candidate-value)<Math.abs((best??value+tolerance)-value)?candidate:best,null);
    return clamp(Math.round(found??value),0,20000);
  }

  function attach(svg,draft,view,{select,move,commit,active,snapEnabled}){
    const [across,up]=views[view],axes=[across,up];
    let drag;
    const locate=node=>draft.parts.find(part=>part.id===node?.dataset.studioPart);
    const position=event=>new DOMPoint(event.clientX,event.clientY).matrixTransform(drag.inverse);
    svg.addEventListener('pointerdown',event=>{
      if(drag||!active()||!event.isPrimary||event.button!==0)return;
      const el=event.target.closest('[data-studio-part]'),part=locate(el),matrix=svg.getScreenCTM();
      if(!part||!matrix)return;
      const current=Object.fromEntries(axes.map(axis=>[axis,part[axis]]));
      drag={id:event.pointerId,el,part,current,next:current,inverse:matrix.inverse()};
      drag.start=position(event);
      drag.startClient=[event.clientX,event.clientY];
      svg.setPointerCapture(event.pointerId);
      select(part,false);
    });
    svg.addEventListener('pointermove',event=>{
      if(drag?.id!==event.pointerId)return;
      if(!drag.moved&&Math.hypot(event.clientX-drag.startClient[0],event.clientY-drag.startClient[1])<3)return;
      drag.moved=true;
      const point=position(event);
      const deltas=[point.x-drag.start.x,drag.start.y-point.y];
      const extent=FC.studioFurniture.size(drag.part);
      const tolerance=Math.hypot(drag.inverse.a,drag.inverse.b)*7;
      drag.next=Object.fromEntries(axes.map((axis,i)=>{
        const targets=[0,...draft.parts.filter(p=>p!==drag.part).flatMap(p=>[p[axis],p[axis]+FC.studioFurniture.size(p)[axis]])];
        const raw=drag.current[axis]+deltas[i];
        return [axis,snapEnabled()&&!event.altKey?snap(raw,extent[axis],targets,tolerance):clamp(Math.round(raw),0,20000)];
      }));
      drag.el.setAttribute('d',pathData({...drag.part,...drag.next},view));
      move(drag.part,drag.next);
    });
    const finish=(event,apply)=>{
      if(drag?.id!==event.pointerId)return;
      const {part,next,moved}=drag;drag=null;
      if(apply&&moved)commit(part,next);
      else move(part);
    };
    svg.addEventListener('pointerup',event=>finish(event,true));
    svg.addEventListener('pointercancel',event=>finish(event,false));
    svg.addEventListener('lostpointercapture',event=>finish(event,false));
    svg.addEventListener('keydown',event=>{
      if(!active()||!event.target.matches('[data-studio-part]'))return;
      const part=locate(event.target);
      const change={ArrowLeft:[across,-1],ArrowRight:[across,1],ArrowDown:[up,-1],ArrowUp:[up,1]}[event.key];
      if(!part||(!change&&event.key!=='Enter'&&event.key!==' '))return;
      event.preventDefault();
      select(part,false);
      if(change)commit(part,{[change[0]]:clamp(part[change[0]]+change[1]*(event.shiftKey?10:1),0,20000)},true);
    });
  }

  FC.studioFurnitureInteraction={render,attach,projection};
})(window);
