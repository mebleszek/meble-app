(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const movable=c=>c.type==='stojąca'&&!c.setId&&['standardowa','szuflady','szuflada_drzwi','cargo','uchylne'].includes(c.subType);
  function propose(room,wallId,selected,gap){
    const G=FC.drawingGeometry,draw=room.drawing2d,walls=G.walls(draw),wall=walls.find(w=>w.id===wallId);
    if(!wall||!selected.length||selected.length>18||!Number.isInteger(gap)||gap<0||gap>500)throw Error('Wybierz ścianę, odstęp i od 1 do 18 korpusów.');
    const cabinetIds=new Set(selected),fixed=draw.placements.filter(p=>!cabinetIds.has(p.cabinetId));
    const byId=new Map(draw.placements.map(p=>[p.cabinetId,p]));
    const candidates=room.cabinets.filter(c=>cabinetIds.has(c.id)&&movable(c)).map(cab=>({cab,dimensions:G.size(cab,0,room),original:byId.get(cab.id)}));
    if(candidates.length!==cabinetIds.size||candidates.some(({dimensions,original})=>!dimensions||original&&(original.wallId!==wallId||original.rotation!==0)))
      throw Error('Wybierz proste dolne korpusy z tej ściany lub z listy szafek jeszcze nieustawionych.');
    const obstacles=G.obstacles(draw,walls),fixedItems=FC.drawingCanvas.itemsForRoom({...room,drawing2d:{...draw,placements:fixed}},walls);
    const edgeSources=[...fixedItems.flatMap(item=>item.shape?.boxes||[item.box]),
      ...obstacles.filter(item=>item.o.kind==='radiator').map(item=>item.box)];
    const blockedRanges=edgeSources.map(box=>{
      const start=G.fromPlan(wall,{x:box.left,y:box.top}).along,end=G.fromPlan(wall,{x:box.right,y:box.bottom}).along;
      return [Math.floor(Math.min(start,end)),Math.ceil(Math.max(start,end))];
    });
    const acceptable=placements=>{
      const all=[...fixed,...placements];
      const items=FC.drawingCanvas.itemsForRoom({...room,drawing2d:{...draw,placements:all}},walls);
      const warnings=G.warnings(items,obstacles);
      return !placements.some(p=>warnings.has(p.cabinetId));
    };
    const used=new Set(),variants=[];
    const sorts=[candidates,[...candidates].reverse(),[...candidates].sort((a,b)=>b.dimensions.span-a.dimensions.span)];
    for(const order of sorts)for(const right of [false,true]){
      const placements=[];
      let end=right?wall.length:0;
      for(const {cab,dimensions,original} of order){
        const along=right?end-dimensions.span:end;
        const edges=blockedRanges.map(([start,end])=>right?start-dimensions.span-gap:end+gap);
        for(const {o} of obstacles.filter(item=>item.wall.id===wallId&&item.o.kind!=='radiator'))edges.push(right?o.along-dimensions.span-gap:o.along+o.width+gap);
        const options=[...new Set([along,...edges])].filter(x=>right?x<=along:x>=along).sort((a,b)=>right?b-a:a-b);
        const establish=position=>({cabinetId:cab.id,wallId,along:position,inset:original?.inset||0,elevation:original?.elevation||dimensions.floorOffset,rotation:0,mirrored:!!original?.mirrored});
        const pos=options.find(x=>x>=0&&x+dimensions.span<=wall.length&&acceptable([...placements,establish(x)]));
        if(pos===undefined)break;
        placements.push(establish(pos));end=right?pos-gap:pos+dimensions.span+gap;
      }
      if(placements.length!==order.length)continue;
      const ordered=placements.sort((a,b)=>a.along-b.along),key=JSON.stringify(ordered);
      if(used.has(key))continue;
      used.add(key);variants.push({key,placements:ordered,drawing:{...draw,placements:[...fixed,...ordered]}});
      if(variants.length>=3)return variants;
    }
    return variants;
  }

  function open({walls,wall,room,allowed,save}){
    const {node,field}=FC.drawingEditorControls;
    if(!wall)return;
    const body=node('div',{class:'panel-box-form'}),scroll=node('div',{class:'panel-box-form__scroll'}),panel=node('form',{class:'studio-grid'}),results=node('div',{role:'status'});
    const picks=node('fieldset',{class:'studio-grid'});picks.append(node('legend',{},FC.drawingGeometry.wallName(wall)+' · korpusy do rozstawienia'));
    const placements=new Map(room.drawing2d.placements.map(p=>[p.cabinetId,p]));
    const choices=room.cabinets.filter(c=>movable(c)&&(!placements.has(c.id)||placements.get(c.id).wallId===wall.id&&placements.get(c.id).rotation===0));
    for(const cab of choices){
      const label=node('label',{},`#${room.cabinets.indexOf(cab)+1} · ${cab.name||cab.subType} · ${Math.round(cab.width*10)} mm `);
      const check=node('input',{type:'checkbox',name:'cabinet',value:cab.id});label.prepend(check);picks.append(label);
    }
    const gap=field(panel,'Odstęp między korpusami','gap',0,0);
    panel.prepend(picks);panel.append(node('button',{class:'btn btn-primary',type:'submit'},'Pokaż propozycje'));
    if(!choices.length)panel.replaceChildren(node('p',{},'Dodaj w WYWIADZIE zwykłe dolne korpusy albo wybierz ścianę, na której już stoją.'));
    panel.addEventListener('input',()=>results.replaceChildren());
    panel.onsubmit=event=>{
      event.preventDefault();results.replaceChildren();if(!allowed())return;
      try{
        const options=propose(room,wall.id,new FormData(panel).getAll('cabinet'),Number(gap.value));
        if(!options.length)results.textContent='Na tej ścianie brak układu dla wybranych korpusów i odstępu.';
        for(const [index,entry] of options.entries()){
          const preview=node('fieldset',{class:'studio-grid'});preview.append(node('legend',{},'Wariant '+(index+1)));
          preview.append(...entry.placements.map(p=>node('p',{},`#${room.cabinets.findIndex(c=>c.id===p.cabinetId)+1} · od początku ściany ${p.along} mm`)));
          const choose=node('button',{type:'button',class:'btn btn-success'},'Zastosuj wariant');
          choose.onclick=async()=>{if(!allowed())return;choose.disabled=true;try{if(await save(entry.drawing))FC.panelBox.close();}finally{choose.disabled=false;}};
          preview.append(choose);results.append(preview);
        }
      }catch(error){results.textContent=error.message;}
    };
    scroll.append(node('p',{},'Propozycje rozstawiają wybrane dolne korpusy na obecnej ścianie, z uwzględnieniem korpusów przy sąsiednich ścianach i przeszkód.'),panel,results);
    body.append(scroll);FC.panelBox.open({title:'Propozycje układu',contentNode:body,boxClass:'panel-box--rozrys',dismissOnOverlay:false});
  }
  FC.drawingLayoutSuggestions={propose,open};
})(window);
