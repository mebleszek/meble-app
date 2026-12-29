(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const modes={left:'Wcinka lewa',right:'Wcinka prawa',miter:'Połączenie po skosie',
    template:'Wcinka z szablonu',miter45:'45°',butt:'Na styk',profile:'Listwa aluminiowa'};
  const key=(first,second)=>first+'-'+second;
  const externalKey=(first,second,index)=>'with:'+first+':'+second+':'+index;
  const endOf=row=>row.along+row.length;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const lineLength=points=>points.slice(1).reduce((sum,p,i)=>sum+distance(points[i],p),0);
  const equalLevel=(a,b)=>a.elevation===b.elevation&&a.height===b.height;

  function cornerMatch(a,b,wall){
    const outside=wall.length-b.inset, inside=outside-b.depth, front=a.inset+a.depth;
    return [outside,inside].includes(endOf(a))&&[a.inset,front].includes(b.along)
      &&a.along<inside&&endOf(b)>front;
  }

  function corner(first,second,wall,next,choice){
    const a=first.section,b=second.section,G=FC.drawingGeometry;
    const outsideEnd=wall.length-b.inset;
    const fallback=b.along===a.inset&&endOf(a)<outsideEnd?'right':'left';
    // Measure installation on the original rectangular run, with the corner counted once.
    const mountingOffsets=fallback==='left'
      ? [outsideEnd-endOf(a),b.along-(a.inset+a.depth)]
      : [outsideEnd-b.depth-endOf(a),b.along-a.inset];
    const mode=modes[choice?.mode]?choice.mode:fallback;
    const fitted=choice?.fitted??(fallback==='left'?'second':'first');
    const reachesFirst=mode==='left'||['butt','profile','template'].includes(mode)&&fitted==='second';
    const point=(x,y)=>G.toPlan(wall,outsideEnd+x,a.inset+y);
    const inner=point(-b.depth,a.depth);
    let seam, firstLine, secondLine, added=0;
    if(mode==='miter'||mode==='miter45'){
      const depth=mode==='miter'?null:Math.min(a.depth,b.depth);
      const outer=depth===null?point(0,0):point(-b.depth+depth,a.depth-depth);
      seam=[outer,inner];
      firstLine=mode==='miter45'&&a.depth>b.depth?[point(0,0),...seam]:seam;
      secondLine=(mode==='miter45'&&b.depth>a.depth?[point(0,0),...seam]:seam).slice().reverse();
    }else if(reachesFirst){
      added=mode==='template'?30:0;
      const outside=point(0,a.depth-added),tongue=point(-b.depth,a.depth-added);
      seam=added?[outside,tongue,inner]:[outside,inner];
      firstLine=added?[point(0,0),...seam]:[point(0,0),outside];secondLine=[tongue,outside];
    }else{
      added=mode==='template'?30:0;
      const outside=point(-b.depth+added,0),tongue=point(-b.depth+added,a.depth);
      seam=added?[outside,tongue,inner]:[outside,inner];
      firstLine=[outside,tongue];secondLine=added?[inner,tongue,outside,point(0,0)]:[outside,point(0,0)];
    }
    function local(points,owner){
      return points.map(p=>{
        const {along,inset}=G.fromPlan(owner,p);
        return [along,inset];
      });
    }
    // End paths run from the back to the front for both pieces.
    const aPath=local(firstLine,wall),bPath=local(secondLine.slice().reverse(),next);
    return {mode,fitted,seam,paths:[aPath,bPath],mountingOffsets,entry:added,angle:true,
      adjustment:choice?.adjustment??20,height:a.height};
  }

  function straight(first,second,wall,choice){
    const a=first.section,b=second.section,G=FC.drawingGeometry;
    const start=Math.max(a.inset,b.inset),end=Math.min(a.inset+a.depth,b.inset+b.depth);
    if(end<=start)return null;
    const along=endOf(a),mode=['profile','butt'].includes(choice?.mode)?choice.mode:'butt';
    return {mode,fitted:choice?.fitted??'second',seam:[G.toPlan(wall,along,start),G.toPlan(wall,along,end)],
      adjustment:choice?.adjustment??20,angle:false,entry:0,height:a.height};
  }

  const isNew=mode=>['template','miter45','butt','profile'].includes(mode);

  function resolveAll(surfaces,walls){
    if(walls?.length&&walls[0].dx===undefined)walls=FC.drawingGeometry.walls({walls});
    walls=walls||[];
    const byWall=new Map(walls.map((wall,i)=>[wall.id,{wall,i}]));
    const pieces=new Map(), jointLists=new Map(), rows=[];
    for(const surface of surfaces){
      jointLists.set(surface,[]);
      pieces.set(surface,(surface.sections||[]).map(section=>({...section,frontStart:0,frontEnd:0,mountingLength:section.length})));
      if(surface.kind==='countertop')(surface.sections||[]).forEach((section,index)=>rows.push({surface,section,index}));
    }
    const candidates=[];
    for(const first of rows){
      const location=byWall.get(first.section.wallId);
      if(!location)continue;
      for(const second of rows){
        if(first===second||!equalLevel(first.section,second.section))continue;
        const {wall,i}=location;
        const next=walls[i+1];
        const atCorner=second.section.wallId===next?.id&&cornerMatch(first.section,second.section,wall);
        const sameWall=second.section.wallId===wall.id&&endOf(first.section)===second.section.along
          &&Math.max(first.section.inset,second.section.inset)<Math.min(first.section.inset+first.section.depth,second.section.inset+second.section.depth);
        if(atCorner||sameWall)candidates.push({first,second,wall,next,atCorner});
      }
    }
    for(const {first,second,wall,next,atCorner} of candidates){
      if(candidates.some(row=>(row.first===first||row.second===second)&&(row.first!==first||row.second!==second)))continue;
      const internal=first.surface===second.surface;
      const id=internal&&atCorner?key(wall.id,next.id):externalKey(first.section.segmentId??first.index,second.surface.id,second.section.segmentId??second.index);
      const choice=first.surface.connections?.[id];
      const details=atCorner?corner(first,second,wall,next,choice):straight(first,second,wall,choice);
      if(!details)continue;
      if(!choice&&!internal&&atCorner){
        const a=first.section,b=second.section,outside=wall.length-b.inset;
        const physicallyTouch=endOf(a)===outside&&b.along===a.inset+a.depth
          ||endOf(a)===outside-b.depth&&b.along===a.inset;
        const overlap=endOf(a)===outside&&b.along===a.inset;
        if(!physicallyTouch&&!overlap)continue;
      }
      const a=pieces.get(first.surface)[first.index], b=pieces.get(second.surface)[second.index];
      const {paths,mountingOffsets,...fact}=details;
      if(paths){
        a.endPath=paths[0];b.startPath=paths[1];
        a.mountingLength+=mountingOffsets[0];b.mountingLength+=mountingOffsets[1];
      }
      a.joinEnd=details.seam;b.joinStart=details.seam;
      for(const [which,piece] of [['first',a],['second',b]]){
        if(choice&&isNew(details.mode)&&(details.mode==='miter45'||details.fitted===which)){
          const extra=details.adjustment+(details.mode==='template'?30:0);
          piece.joinAllowance=(piece.joinAllowance||0)+extra;
        }
      }
      jointLists.get(first.surface).push({...fact,id,configured:!!choice,work:choice?.work,first:wall.id,second:second.section.wallId,
        firstIndex:first.index,secondIndex:second.index,secondSurface:second.surface.id,
        outer:details.seam[0],inner:details.seam.at(-1),length:lineLength(details.seam)});
    }
    return new Map(surfaces.map(surface=>{
      const result=pieces.get(surface).map(piece=>{
        const paths=localEdges(piece);
        const values=Object.values(paths).flat().map(([along])=>along);
        const along=Math.min(...values),end=Math.max(...values);
        const frontStart=paths.front.at(-1)[0]-along,frontEnd=end-paths.front[0][0];
        return {...piece,along,length:end-along,frontStart,frontEnd,installedEdges:paths};
      });
      return [surface.id,{pieces:result,joints:jointLists.get(surface),
        valid:result.every(row=>row.length>0&&row.installedEdges.front[0][0]>row.installedEdges.front.at(-1)[0]),
        stepped:new Set((surface.sections||[]).map(row=>row.elevation+row.height)).size>1}];
    }));
  }

  function localEdges(section){
    const {along,inset,length,depth}=section,end=along+length;
    const left=section.startPath||[[along,inset],[along+(section.frontStart||0),inset+depth]];
    const right=section.endPath||[[end,inset],[end-(section.frontEnd||0),inset+depth]];
    const rear=[left[0],right[0]];
    if(section.windowReturns?.length){
      const shape=[];
      for(const row of section.windowReturns){
        const x=along+row.along,y=x+row.width;
        shape.push([x,inset],[x,inset-row.left],[y,inset-row.right],[y,inset]);
      }
      rear.splice(1,0,...shape);
      for(let i=rear.length-1;i>0;i--)if(rear[i][0]===rear[i-1][0]&&rear[i][1]===rear[i-1][1])rear.splice(i,1);
    }
    const cut=section.windowCut;
    if(cut){
      const start=along+cut.along,stop=start+cut.width,b=inset+cut.depth;
      if(start>rear[0][0]&&stop<rear[1][0]&&cut.depth<depth)
        rear.splice(1,0,[start,inset],[start,b],[stop,b],[stop,inset]);
    }
    return {rear,right,front:[right.at(-1),left.at(-1)],left:left.slice().reverse()};
  }

  function edges(section,wall){
    const G=FC.drawingGeometry;
    return Object.fromEntries(Object.entries(section.installedEdges||localEdges(section))
      .map(([edge,points])=>[edge,points.map(([x,y])=>G.toPlan(wall,x,y))]));
  }

  function pcvEdges(section,wall){
    const groups={rear:[],right:[],front:[],left:[],joinStart:[],joinEnd:[]};
    const seams=['joinStart','joinEnd'].flatMap(key=>(section[key]||[]).slice(1).map((b,i)=>({key,a:section[key][i],b})));
    for(const [key,points] of Object.entries(edges(section,wall))){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
        if(!den)continue;
        const t=p=>((p.x-a.x)*dx+(p.y-a.y)*dy)/den;
        const collinear=p=>Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)<1e-6;
        const intersections=seams.filter(row=>collinear(row.a)&&collinear(row.b)).flatMap(row=>{
          const values=[t(row.a),t(row.b)];
          const from=Math.max(0,Math.min(...values)),to=Math.min(1,Math.max(...values));
          return to>from?[{key:row.key,from,to}]:[];
        });
        const splits=[...new Set([0,1,...intersections.flatMap(row=>[row.from,row.to])])].sort((a,b)=>a-b);
        const point=value=>({x:a.x+dx*value,y:a.y+dy*value});
        for(let j=1;j<splits.length;j++){
          const from=splits[j-1],to=splits[j];
          const target=intersections.find(row=>from>=row.from&&to<=row.to)?.key||key;
          groups[target].push([point(from),point(to)]);
        }
      }
    }
    return Object.fromEntries(Object.entries(groups).filter(([,segments])=>segments.length));
  }

  function contour(section,wall){
    return Object.values(edges(section,wall)).flatMap(points=>points.slice(0,-1));
  }

  function resolve(surface,walls,all=[surface]){
    return resolveAll(all,walls).get(surface.id);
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

  FC.drawingCountertopJoints={resolve,resolveAll,retainWork,contour,edges,pcvEdges,lineLength,isNew,modes,key,externalKey};
})(window);
