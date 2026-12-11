(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const movable=c=>c.type==='stojąca'&&!c.setId&&['standardowa','szuflady','szuflada_drzwi','cargo','uchylne'].includes(c.subType);
  function propose(room,wallIds,selected,gap){
    const G=FC.drawingGeometry,draw=room.drawing2d,walls=G.walls(draw);
    const scope=new Set([wallIds].flat()),chosen=walls.filter(w=>scope.has(w.id));
    if(!chosen.length||chosen.length!==scope.size||!selected.length||selected.length>18||!Number.isInteger(gap)||gap<0||gap>500)throw Error('Wybierz ściany, odstęp i od 1 do 18 korpusów.');
    const cabinetIds=new Set(selected),fixed=draw.placements.filter(p=>!cabinetIds.has(p.cabinetId));
    const byId=new Map(draw.placements.map(p=>[p.cabinetId,p]));
    const candidates=room.cabinets.filter(c=>cabinetIds.has(c.id)&&movable(c)).map(cab=>({cab,dimensions:G.size(cab,0,room),original:byId.get(cab.id)}));
    if(candidates.length!==cabinetIds.size||candidates.some(({dimensions,original})=>!dimensions||original&&(!scope.has(original.wallId)||original.rotation!==0)))
      throw Error('Wybierz proste dolne korpusy z wybranych ścian lub szafki jeszcze nieustawione.');
    const obstacles=G.obstacles(draw,walls),fixedItems=FC.drawingCanvas.itemsForRoom({...room,drawing2d:{...draw,placements:fixed}},walls);
    const edgeSources=[...fixedItems.flatMap(item=>item.shape?.boxes||[item.box]),
      ...obstacles.filter(item=>item.o.kind==='radiator').map(item=>item.box)];
    const rangesFor=(wall,boxes)=>boxes.map(box=>{
      const start=G.fromPlan(wall,{x:box.left,y:box.top}).along,end=G.fromPlan(wall,{x:box.right,y:box.bottom}).along;
      return [Math.floor(Math.min(start,end)),Math.ceil(Math.max(start,end))];
    });
    const acceptable=placements=>{
      const all=[...fixed,...placements];
      const items=FC.drawingCanvas.itemsForRoom({...room,drawing2d:{...draw,placements:all}},walls);
      const warnings=G.warnings(items,obstacles);
      return !placements.some(p=>warnings.has(p.cabinetId));
    };
    const fixedRanges=new Map(chosen.map(wall=>[wall.id,rangesFor(wall,edgeSources)]));
    const used=new Set(),variants=[];
    const sorts=[candidates,[...candidates].reverse(),[...candidates].sort((a,b)=>b.dimensions.span-a.dimensions.span)];
    for(const order of sorts)for(const right of [false,true]){
      const placements=[],boxes=[],ends=new Map(chosen.map(wall=>[wall.id,right?wall.length:0]));
      let budget=420;
      function search(index){
        if(index===order.length){
          const ordered=[...placements].sort((a,b)=>a.wallId-b.wallId||a.along-b.along),key=JSON.stringify(ordered);
          if(!used.has(key)){used.add(key);variants.push({key,placements:ordered,drawing:{...draw,placements:[...fixed,...ordered]}});}
          return;
        }
        if(budget<=0||variants.length>=3)return;
        const {cab,dimensions,original}=order[index];
        for(const wall of right?[...chosen].reverse():chosen){
          const end=ends.get(wall.id),along=right?end-dimensions.span:end;
          const blocked=[...fixedRanges.get(wall.id),...rangesFor(wall,boxes)];
          for(const {o} of obstacles)if(o.wallId===wall.id&&o.kind!=='radiator')blocked.push([o.along,o.along+o.width]);
          const edges=blocked.map(([start,stop])=>right?start-dimensions.span-gap:stop+gap);
          const offsets=[...new Set([along,...edges])].filter(x=>x>=0&&x+dimensions.span<=wall.length&&(right?x<=along:x>=along))
            .sort((a,b)=>right?b-a:a-b);
          for(const position of offsets){
            if(--budget<0||variants.length>=3)return;
            const placement={cabinetId:cab.id,wallId:wall.id,along:position,inset:original?.inset||0,
              elevation:original?.elevation??dimensions.floorOffset,rotation:0,mirrored:!!original?.mirrored};
            if(!acceptable([...placements,placement]))continue;
            placements.push(placement);boxes.push(G.planBox(wall,placement,dimensions));
            ends.set(wall.id,right?position-gap:position+dimensions.span+gap);
            search(index+1);
            ends.set(wall.id,end);boxes.pop();placements.pop();
          }
        }
      }
      search(0);
      if(variants.length>=3)break;
    }
    return variants;
  }

  function open({walls,wall,room,allowed,save}){
    const {node,field}=FC.drawingEditorControls;
    if(!walls.length)return;
    const body=node('div',{class:'panel-box-form'}),scroll=node('div',{class:'panel-box-form__scroll'}),panel=node('form',{class:'studio-grid'}),results=node('div',{role:'status'});
    const wallPicks=node('fieldset',{class:'studio-grid'}),picks=node('fieldset',{class:'studio-grid'});
    wallPicks.append(node('legend',{},'Ściany do zabudowy'));
    picks.append(node('legend',{},'Korpusy do rozstawienia'));
    for(const entry of walls){
      const label=node('label',{},FC.drawingGeometry.wallName(entry)),check=node('input',{type:'checkbox',name:'wall',value:entry.id});
      check.checked=entry.id===(wall||walls[0]).id;label.prepend(check);wallPicks.append(label);
    }
    const placements=new Map(room.drawing2d.placements.map(p=>[p.cabinetId,p]));
    const choices=room.cabinets.filter(c=>movable(c)&&(!placements.has(c.id)||placements.get(c.id).rotation===0));
    for(const cab of choices){
      const label=node('label',{},`#${room.cabinets.indexOf(cab)+1} · ${cab.name||cab.subType} · ${Math.round(cab.width*10)} mm `);
      const check=node('input',{type:'checkbox',name:'cabinet',value:cab.id});label.prepend(check);picks.append(label);
    }
    const gap=field(panel,'Odstęp między korpusami','gap',0,0);
    panel.prepend(wallPicks,picks);panel.append(node('button',{class:'btn btn-primary',type:'submit'},'Pokaż propozycje'));
    if(!choices.length)panel.replaceChildren(node('p',{},'Dodaj w WYWIADZIE zwykłe dolne korpusy albo wybierz ścianę, na której już stoją.'));
    panel.addEventListener('input',()=>results.replaceChildren());
    panel.onsubmit=event=>{
      event.preventDefault();results.replaceChildren();if(!allowed())return;
      try{
        const data=new FormData(panel);
        const options=propose(room,data.getAll('wall').map(Number),data.getAll('cabinet'),Number(gap.value));
        if(!options.length)results.textContent='Brak układu dla wybranych ścian, korpusów i odstępu.';
        for(const [index,entry] of options.entries()){
          const preview=node('fieldset',{class:'studio-grid'});preview.append(node('legend',{},'Wariant '+(index+1)));
          preview.append(...entry.placements.map(p=>node('p',{},`#${room.cabinets.findIndex(c=>c.id===p.cabinetId)+1} · ${FC.drawingGeometry.wallName(walls.find(w=>w.id===p.wallId))} · ${p.along} mm od początku`)));
          const choose=node('button',{type:'button',class:'btn btn-success'},'Zastosuj wariant');
          choose.onclick=async()=>{if(!allowed())return;choose.disabled=true;try{if(await save(entry.drawing))FC.panelBox.close();}finally{choose.disabled=false;}};
          preview.append(choose);results.append(preview);
        }
      }catch(error){results.textContent=error.message;}
    };
    scroll.append(panel,results);
    body.append(scroll);FC.panelBox.open({title:'Propozycje układu',contentNode:body,boxClass:'panel-box--rozrys',dismissOnOverlay:false});
  }
  FC.drawingLayoutSuggestions={propose,open};
})(window);
