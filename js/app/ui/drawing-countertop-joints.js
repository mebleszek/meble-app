(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const modes={left:'Wcinka lewa',right:'Wcinka prawa',miter:'Połączenie po skosie'};
  const key=(first,second)=>first+'-'+second;

  function resolve(surface,walls){
    if(walls?.length&&walls[0].dx===undefined)walls=FC.drawingGeometry.walls({walls});
    walls=walls||[];
    const sections=surface.sections||[];
    const cuts=new Map(sections.map(row=>[row.wallId,{...row,end:row.along+row.length,frontStart:0,frontEnd:0}]));
    const joints=[];
    if(surface.kind==='countertop'){
      for(let index=1;index<walls.length;index++){
        const wall=walls[index-1],next=walls[index];
        const a=sections.find(row=>row.wallId===wall.id),b=sections.find(row=>row.wallId===next.id);
        if(!a||!b||a.inset||b.inset||a.elevation!==b.elevation||a.height!==b.height)continue;
        if(![wall.length,wall.length-b.depth].includes(a.along+a.length)||![0,a.depth].includes(b.along))continue;
        if(a.along>=wall.length-b.depth||b.along+b.length<=a.depth)continue;
        const id=key(wall.id,next.id),choice=surface.connections?.[id];
        const fallback=b.along===0&&a.along+a.length<wall.length?'right':'left';
        const shape=modes[choice?.mode]?choice.mode:fallback;
        const first=cuts.get(a.wallId),second=cuts.get(b.wallId);
        const G=FC.drawingGeometry;
        const point=offset=>G.toPlan(wall,wall.length+offset[0],offset[1]);
        const inner=point([-b.depth,a.depth]);
        let outer;
        if(shape==='left'){
          first.end=wall.length;
          second.along=a.depth;
          outer=point([0,a.depth]);
        }else if(shape==='right'){
          first.end=wall.length-b.depth;
          second.along=0;
          outer=point([-b.depth,0]);
        }else{
          first.end=wall.length;
          second.along=0;
          first.frontEnd=b.depth;
          second.frontStart=a.depth;
          outer=point([0,0]);
        }
        joints.push({id,mode:shape,configured:!!choice,work:choice?.work,first:a.wallId,second:b.wallId,outer,inner,
          length:Math.hypot(inner.x-outer.x,inner.y-outer.y)});
      }
    }
    const pieces=[...cuts.values()].map(({end,frontStart,frontEnd,...row})=>({
      ...row,length:end-row.along,frontStart,frontEnd,
    }));
    const valid=pieces.every(row=>row.length>row.frontStart+row.frontEnd);
    return {pieces,joints,valid};
  }

  function contour(section,wall){
    const {along,inset,length,depth,frontStart,frontEnd}=section;
    return [[along,inset],[along+length,inset],[along+length-frontEnd,inset+depth],[along+frontStart,inset+depth]]
      .map(([x,y])=>FC.drawingGeometry.toPlan(wall,x,y));
  }

  FC.drawingCountertopJoints={resolve,contour,modes,key};
})(window);
