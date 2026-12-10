(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const radians=degrees=>degrees*Math.PI/180;
  function transform(point,hinge,angle){
    const x=point.x-hinge.x,y=point.y-hinge.y,c=Math.cos(angle),s=Math.sin(angle);
    return {x:hinge.x+x*c-y*s,y:hinge.y+x*s+y*c};
  }
  function vertices(mesh,row,degrees){
    const {origin,far,outside}=row,side=(far.x-origin.x)*(outside.y-origin.y)-(far.y-origin.y)*(outside.x-origin.x);
    const angle=radians(degrees*(side<0?-1:1)),points=[];
    for(let i=row.start;i<row.end;i+=6)points.push(transform({x:mesh[i],y:mesh[i+2]},origin,angle));
    return points;
  }
  function overlaps(points,box){
    const axes=[['x','left','right'],['y','top','bottom']];
    return axes.every(([axis,start,end])=>{
      const positions=points.map(point=>point[axis]);
      return Math.max(...positions)>box[start]+1&&Math.min(...positions)<box[end]-1;
    });
  }
  function limits(mesh,row,blockers,max){
    // Sample the movement through the selected angle, including every integer degree.
    for(let value=1;value<=max;value++){
      const points=vertices(mesh,row,value);
      const blocker=blockers.find(b=>row.bottom<b.high&&b.low<row.top&&overlaps(points,b.box));
      if(blocker)return {value,label:blocker.label};
    }
    return null;
  }
  function blockers(options,except){
    const G=FC.drawingGeometry;
    const cabinets=options.items.filter(item=>item!==except).flatMap(item=>(item.shape?.boxes||[item.box]).map(box=>({box,label:item.label,
      low:G.bottom(item.p,item.dimensions),high:item.p.elevation+item.dimensions.height})));
    const obstacles=options.obstacles.filter(row=>row.o.kind==='radiator').map(({box,label,o})=>({box,label,low:o.elevation,high:o.elevation+o.height}));
    const walls=options.walls.filter(wall=>wall.id!==except.wall.id).map(wall=>({box:G.planBox(wall,{along:0,inset:-30},{span:wall.length,depth:30}),
      low:0,high:wall.height,label:G.wallName(wall)}));
    return [...cabinets,...obstacles,...walls];
  }
  function confirmedAngle(roomId,cabinet){
    try{
      const items=FC.catalogSelectors.getAccessories();
      const rows=FC.wycenaCoreLines.studioSourceHardware(roomId,cabinet.id).filter(r=>r.hardwareRequirement?.kind==='hinge'&&r.hardwareRequirement?.hardwareGroup==='hinges');
      const ids=[...new Set(rows.map(r=>r.resolvedHardwareItemId))];
      if(ids.length!==1||!ids[0]||rows.some(row=>row.warnings?.length))return null;
      const matches=items.filter(item=>item.id===ids[0]);
      if(matches.length!==1)return null;
      const {technicalParams:params,symbol}=matches[0];
      const raw=params?.kat_rzeczywisty??params?.kat_otwarcia;
      const angle=Number(raw?.value??raw);
      return Number.isInteger(angle)&&angle>=1&&angle<=180?{angle,symbol}:null;
    }catch(_){return null;}
  }

  function controls(scene,options,update){
    const {node}=FC.drawingEditorControls,box=node('div');
    const select=node('select',{'aria-label':'Front do sprawdzenia'});
    const slider=node('input',{type:'range',min:1,max:180,value:90,step:1,'aria-label':'Kąt otwarcia w stopniach'});
    const button=node('button',{type:'button'});
    const status=node('output',{role:'status'});
    const settings=new Map(),proofs=new Map(),opened=new Map();
    scene.motions.forEach(({item},i)=>select.append(node('option',{value:i},`#${item.number} · ${item.label} · front ${scene.motions.slice(0,i+1).filter(row=>row.item===item).length}`)));
    function setting(index){
      if(settings.has(index))return settings.get(index);
      const row=scene.motions[index];
      if(!proofs.has(row.item))proofs.set(row.item,confirmedAngle(options.roomId,row.item.cabinet));
      const proof=proofs.get(row.item);
      const max=proof?.angle??180;
      const value={proof,max,target:Math.min(90,max),sight:limits(scene.mesh,row,blockers(options,row.item),max)};
      settings.set(index,value);
      return value;
    }
    function render(){
      const index=Number(select.value);
      select.disabled=slider.disabled=button.disabled=!scene.motions.length;
      if(!scene.motions.length){button.textContent='Otwórz front';status.textContent='Brak zwykłych frontów drzwiowych do sprawdzenia.';return;}
      const {proof,max,target,sight}=setting(index),angle=opened.get(index)||0;
      slider.max=max;
      slider.value=target;
      button.textContent=angle?'Zamknij front':'Otwórz front';
      const source=proof?(proof.symbol||'zawias z cennika'):'Kąt poglądowy · brak potwierdzonego kąta zawiasu';
      status.textContent=`Otwarcie ${angle}° · ustawiony kąt ${target}° · ${source}${sight?' · możliwy styk od '+sight.value+'° z '+sight.label:''}`;
    }
    function apply(){
      const mesh=scene.mesh.slice();
      for(const [index,angle] of opened){
        const row=scene.motions[index];
        vertices(scene.mesh,row,angle).forEach(({x,y},i)=>{const offset=row.start+i*6;mesh[offset]=x;mesh[offset+2]=y;});
      }
      update(mesh);
      render();
    }
    function toggle(index){
      if(index<0||!scene.motions[index])return;
      select.value=String(index);
      if(opened.has(index))opened.delete(index);
      else opened.set(index,setting(index).target);
      apply();
    }
    slider.oninput=()=>{
      const index=Number(select.value),value=Number(slider.value);
      setting(index).target=value;
      if(opened.has(index)){opened.set(index,value);apply();}
      else render();
    };
    button.onclick=()=>toggle(Number(select.value));
    select.onchange=render;
    box.append(select,slider,button,status,node('p',{},'Kliknij front lub szafkę, aby otworzyć albo zamknąć. Tor ruchu jest poglądowy.'));
    render();
    return {box,toggleHit(item,offset){
      const current=Number(select.value);
      let index=scene.motions.findIndex(row=>row.item===item&&offset>=row.start&&offset<row.end);
      if(index<0)index=scene.motions.findIndex((row,i)=>row.item===item&&opened.has(i));
      if(index<0&&scene.motions[current]?.item===item)index=current;
      if(index<0)index=scene.motions.findIndex(row=>row.item===item);
      toggle(index);
    }};
  }
  FC.drawing3dMotion={controls,vertices,limits};
})(window);
