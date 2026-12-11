(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const radians=degrees=>degrees*Math.PI/180;
  function transform(point,hinge,angle){
    const x=point.x-hinge.x,y=point.y-hinge.y,c=Math.cos(angle),s=Math.sin(angle);
    return {x:hinge.x+x*c-y*s,y:hinge.y+x*s+y*c};
  }
  function vertices(mesh,row,value){
    const {origin,far,outside}=row,points=[];
    if(row.travel){
      for(let i=row.start;i<row.end;i+=6)points.push({x:mesh[i]+(outside.x-origin.x)*value,y:mesh[i+2]+(outside.y-origin.y)*value});
      return points;
    }
    if(row.axis==='top'||row.axis==='bottom'){
      const pivot=row.pivotHeight??(row.axis==='top'?row.top:row.bottom),sign=row.axis==='top'?-1:1;
      const nx=outside.x-origin.x,ny=outside.y-origin.y,angle=radians(value)*sign;
      const c=Math.cos(angle),s=Math.sin(angle);
      for(let i=row.start;i<row.end;i+=6){
        const x=mesh[i],y=mesh[i+2],z=mesh[i+1]-pivot,d=(x-origin.x)*nx+(y-origin.y)*ny;
        const shift=d*c+z*s-d;
        points.push({x:x+nx*shift,y:y+ny*shift,height:pivot+z*c-d*s});
      }
      return points;
    }
    const side=(far.x-origin.x)*(outside.y-origin.y)-(far.y-origin.y)*(outside.x-origin.x);
    const angle=radians(value*(side<0?-1:1));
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
    // Sample each millimetre of translation or each degree of rotation.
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
  function controls(scene,options,update,input){
    const opened=new Set(),collisions=new Map();
    let percent=100;
    function apply(){
      const mesh=scene.mesh.slice();
      input.title='';
      for(const index of opened){
        const row=scene.motions[index];
        const distance=(row.travel||90)*percent/100;
        const collision=collisions.get(index);
        if(collision&&distance>=collision.value)input.title='Możliwy styk: '+collision.label;
        vertices(scene.mesh,row,distance).forEach(({x,y,height},i)=>{
          const offset=row.start+i*6;mesh[offset]=x;mesh[offset+2]=y;
          if(height!==undefined)mesh[offset+1]=height;
        });
      }
      update(mesh);
    }
    function toggle(index){
      if(index<0||!scene.motions[index])return;
      if(opened.has(index))opened.delete(index);
      else{
        const row=scene.motions[index];
        if(!collisions.has(index))collisions.set(index,row.axis==='top'||row.axis==='bottom'?null:
          limits(scene.mesh,row,[...blockers(options,row.item),...(scene.fixturesBlocking||[])],row.travel||90));
        opened.add(index);
      }
      apply();
    }
    input.oninput=()=>{
      if(input.value!==''&&input.validity.valid){percent=Number(input.value);apply();}
    };
    input.onchange=()=>{input.value=String(percent);};
    input.oninput();
    return {reset(){if(opened.size){opened.clear();apply();}},toggleHit(item,offset){
      let index=scene.motions.findIndex(row=>row.item===item&&offset>=row.start&&offset<row.end);
      if(index<0)index=scene.motions.findIndex((row,i)=>row.item===item&&opened.has(i));
      if(index<0)index=scene.motions.findIndex(row=>row.item===item);
      toggle(index);
    }};
  }
  FC.drawing3dMotion={controls,vertices,limits};
})(window);
