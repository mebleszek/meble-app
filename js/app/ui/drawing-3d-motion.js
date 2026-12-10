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
    const {node}=FC.drawingEditorControls,box=node('div',{class:'drawing-3d-special'});
    const select=node('select',{'aria-label':'Front do sprawdzenia'});
    const slider=node('input',{type:'range',min:0,max:0,value:0,step:1,'aria-label':'Kąt otwarcia w stopniach'});
    const status=node('output',{role:'status'});
    const proofs=new Map();let sight=null;
    scene.motions.forEach(({item},i)=>select.append(node('option',{value:i},`#${item.number} · ${item.label} · front ${scene.motions.slice(0,i+1).filter(row=>row.item===item).length}`)));
    function selectFront(){
      update(scene.mesh);slider.value=0;
      const row=scene.motions[Number(select.value)];
      if(!row){slider.disabled=true;status.textContent='W tym pomieszczeniu brak zwykłych frontów drzwiowych do sprawdzenia.';return;}
      if(!proofs.has(row.item))proofs.set(row.item,confirmedAngle(options.roomId,row.item.cabinet));
      const proof=proofs.get(row.item);
      if(!proof){slider.disabled=true;status.textContent='Brak potwierdzonego kąta konkretnego zawiasu.';return;}
      slider.disabled=false;slider.max=proof.angle;
      sight=limits(scene.mesh,row,blockers(options,row.item),proof.angle);
      status.textContent=`0° / ${proof.angle}° · ${proof.symbol||'zawias z cennika'}${sight?' · możliwy styk od '+sight.value+'° z '+sight.label:''}`;
    }
    slider.oninput=()=>{
      const row=scene.motions[Number(select.value)],value=Number(slider.value),mesh=scene.mesh.slice();
      vertices(scene.mesh,row,value).forEach(({x,y},i)=>{const index=row.start+i*6;mesh[index]=x;mesh[index+2]=y;});
      const proof=proofs.get(row.item),hit=sight&&value>=sight.value;
      status.textContent=`${value}° / ${proof.angle}° · ${hit?'możliwy styk z '+sight.label:proof.symbol||'zawias z cennika'}`;
      update(mesh);
    };
    select.onchange=selectFront;box.append(select,slider,status,node('p',{},'Tor poglądowy wokół krawędzi drzwi. Test obejmuje widoczne korpusy, kaloryfery i ściany.'));
    selectFront();return box;
  }
  FC.drawing3dMotion={controls,vertices,limits};
})(window);
