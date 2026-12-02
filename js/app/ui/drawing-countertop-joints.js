(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const modes={left:'Wcinka lewa',right:'Wcinka prawa',miter:'Połączenie po skosie'};
  const key=(first,second)=>first+'-'+second;

  function cornerSections(sections,wall,next){
    const matches=[];
    for(const a of sections.filter(row=>row.wallId===wall.id && !row.inset)){
      for(const b of sections.filter(row=>row.wallId===next.id && !row.inset && row.elevation===a.elevation && row.height===a.height)){
        if(![wall.length,wall.length-b.depth].includes(a.along+a.length)||![0,a.depth].includes(b.along))continue;
        if(a.along>=wall.length-b.depth||b.along+b.length<=a.depth)continue;
        matches.push([a,b]);
      }
    }
    return matches.length===1 ? matches[0] : [];
  }

  function resolve(surface,walls){
    if(walls?.length&&walls[0].dx===undefined)walls=FC.drawingGeometry.walls({walls});
    walls=walls||[];
    const sections=surface.sections||[];
    const cuts=new Map(sections.map(row=>[row,{...row,end:row.along+row.length,frontStart:0,frontEnd:0}]));
    const joints=[];
    if(surface.kind==='countertop'){
      for(let index=1;index<walls.length;index++){
        const wall=walls[index-1],next=walls[index];
        const [a,b]=cornerSections(sections,wall,next);
        if(!a)continue;
        const id=key(wall.id,next.id),choice=surface.connections?.[id];
        const fallback=b.along===0&&a.along+a.length<wall.length?'right':'left';
        const shape=modes[choice?.mode]?choice.mode:fallback;
        const first=cuts.get(a),second=cuts.get(b);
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
    const stepped=new Set(sections.map(row=>row.elevation+row.height)).size>1;
    return {pieces,joints,valid,stepped};
  }

  function retainWork(before,after,walls){
    const stored=before.work?.joints;
    if(before.connections || !stored?.length)return after;
    const current=resolve(after,walls);
    if(!current.stepped)return after;
    const previous=resolve(before,walls).joints;
    if(previous.length!==stored.length)return after;
    const byId=new Map(previous.map((joint,index)=>[joint.id,stored[index].work]));
    const connections=Object.fromEntries(current.joints.filter(joint=>byId.has(joint.id)).map(joint=>
      [joint.id,{mode:joint.mode,work:byId.get(joint.id)}]));
    return {...after,connections,work:{...after.work,joints:[]}};
  }

  function contour(section,wall){
    const {along,inset,length,depth,frontStart,frontEnd}=section;
    return [[along,inset],[along+length,inset],[along+length-frontEnd,inset+depth],[along+frontStart,inset+depth]]
      .map(([x,y])=>FC.drawingGeometry.toPlan(wall,x,y));
  }

  FC.drawingCountertopJoints={resolve,retainWork,contour,modes,key};
})(window);
