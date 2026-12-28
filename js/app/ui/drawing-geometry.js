(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const turns = [[1,0],[0,1],[-1,0],[0,-1]];
  const quarter = value => (value % 4 + 4) % 4;
  const mm = value => Math.round(Number(value) * 10);
  const defaultWallName = id => String(id<=26 ? String.fromCharCode(64+id) : id);
  function wallShortName(wall,walls){
    if(typeof wall==='number')wall=walls?.find(row=>row.id===wall)||{id:wall};
    return wall.name || defaultWallName(wall.id);
  }
  const wallName = (wall,walls) => 'Ściana '+wallShortName(wall,walls);
  const obstacleNames = Object.freeze({window:'Okno',door:'Futryna',radiator:'Kaloryfer',drain:'Odpływ',socket:'Gniazdko',passage:'Przejście',beam:'Belka',column:'Filar',box:'Obudowa rur',pipe:'Rura',cold:'Zimna woda',hot:'Ciepła woda',valve:'Zawór',meter:'Wodomierz',gas:'Gaz',gasMeter:'Gazomierz',gasValve:'Zawór gazowy',vent:'Kratka',hood:'Kanał okapu',wire:'Przewód',switch:'Włącznik',junction:'Puszka',power:'Siła',other:'Inna przeszkoda'});
  const isConnection=o=>'drain socket cold hot valve meter gas gasMeter gasValve vent hood wire switch junction power'.split(' ').includes(o.kind);
  const bounds = points => ({
    left:Math.min(...points.map(p=>p.x)), right:Math.max(...points.map(p=>p.x)),
    top:Math.min(...points.map(p=>p.y)), bottom:Math.max(...points.map(p=>p.y))
  });

  const degrees=v=>((Math.round(v*100)%36000+36000)%36000)/100;
  const heading=w=>degrees(Math.atan2(w.dy,w.dx)*180/Math.PI);
  const direction=deg=>{
    const a=degrees(deg);
    return a%90===0?turns[a/90]:[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];
  };
  function guide(w){
    if(w.guide!=='square'||w.squareAngle==null)return w;
    const [dx,dy]=direction(w.squareAngle);
    const shift=Math.max(0,w.length*(w.dy*dx-w.dx*dy));
    return {...w,dx,dy,x:w.x-shift*dy,y:w.y+shift*dx};
  }
  function walls(drawing){
    const origin = drawing.walls.findIndex(wall=>wall.id === 1);
    const result = drawing.walls.map((wall,index)=>{
      const [dx,dy] = direction(wall.bearing??((drawing.walls[origin]?.bearing||0)+90*(index-origin)));
      return {...wall, dx, dy, x:0, y:0};
    });
    for(let i=origin+1;i<result.length;i++){
      const previous = result[i-1];
      result[i].x = previous.x + previous.dx * previous.length;
      result[i].y = previous.y + previous.dy * previous.length;
    }
    for(let i=origin-1;i>=0;i--){
      const wall = result[i], next = result[i+1];
      wall.x = next.x - wall.dx * wall.length;
      wall.y = next.y - wall.dy * wall.length;
    }
    for(const w of result)if(w.guide==='square'){
      const base=heading(result[origin]);w.squareAngle=base+Math.round((heading(w)-base)/90)*90;
    }
    return result;
  }

  function toPlan(wall, along, inset){
    return {x:wall.x + along * wall.dx - inset * wall.dy, y:wall.y + along * wall.dy + inset * wall.dx};
  }

  const nextWallId = rows=>Math.max(0,...rows.map(row=>row.id))+1;

  function wallRows(rows,side,next){
    if(side==='edit') return rows.map(row=>row.id===next.id?next:row);
    return side==='left' ? [next,...rows] : [...rows,next];
  }

  function previewWall(rows,side,length,bearing){
    if(!side || side==='edit') return null;
    const hasLength = Number.isFinite(length) && length>0;
    const id = nextWallId(rows);
    const candidate = wallRows(rows,side,{id,bearing,length:hasLength?length:1000});
    return {side,hasLength,wall:walls({walls:candidate}).find(row=>row.id===id)};
  }

  function fromPlan(wall, {x,y}){
    return {along:(x-wall.x)*wall.dx + (y-wall.y)*wall.dy, inset:-(x-wall.x)*wall.dy + (y-wall.y)*wall.dx};
  }

  function floorOffset(cabinet,room){
    const A = FC.cabinetAppearance;
    return A && !A.heightIncludesLegs(cabinet) ? A.legsMm(cabinet,room) : 0;
  }

  const bottom = (p,dimensions)=>p.elevation-(dimensions.floorOffset||0);
  const isFlipped=cabinet=>['1','true','right'].includes(String(cabinet?.details?.cornerFlip).toLowerCase());

  function localShape(cabinet,width,depth){
    const details=cabinet.details||{};
    const rectangle=[[0,0],[width,0],[width,depth],[0,depth]];
    if(cabinet.subType==='narozna_l'){
      const gl=mm(details.gl),gp=mm(details.gp),st=mm(details.st),step=mm(Number(details.sp)+1.8);
      if(gl>0&&gp>0&&gl!==gp&&st===width&&Math.max(gl,gp)===depth&&step>0&&step<st){
        return {outline:[[0,0],[st,0],[st,gp],[step,gp],[step,gl],[0,gl]],
          rectangles:[[[0,0],[step,gl]],[[step,0],[st,gp]]],fronts:[[[st,gp],[step,gp]],[[step,gp],[step,gl]]]};
      }
    }
    const start=cabinet.subType==='rogowa_slepa'?Math.min(width,Math.max(0,mm(details.blindPart)||0)):0;
    return {outline:rectangle,rectangles:[[[0,0],[width,depth]]],fronts:start<width?[[[width,depth],[start,depth]]]:[]};
  }

  function size(cabinet, rotation, room){
    const corner=cabinet.subType==='narozna_l',detail=cabinet.details||{};
    const width = (corner&&mm(detail.st)>0?mm(detail.st):mm(cabinet.width));
    const depth = (corner&&mm(detail.gl)>0&&mm(detail.gp)>0?Math.max(mm(detail.gl),mm(detail.gp)):mm(cabinet.depth)), height = mm(cabinet.height);
    if(![width,depth,height].every(value=>Number.isSafeInteger(value) && value>0)) return null;
    const dimensions = rotation % 2 ? {span:depth,depth:width,height} : {span:width,depth,height};
    if(room)dimensions.floorOffset=floorOffset(cabinet,room);
    if(corner||cabinet.subType==='rogowa_slepa')Object.assign(dimensions,{local:localShape(cabinet,width,depth),width0:width,depth0:depth,handed:isFlipped(cabinet)});
    return dimensions;
  }

  function planShape(wall,p,dimensions){
    if(!dimensions.local)return null;
    const {width0:w,depth0:d,local,handed}=dimensions;
    const flip=handed!==!!p.mirrored;
    const transform=([a,b])=>{
      const x=flip?w-a:a;
      const [along,inset]=[[x,b],[d-b,x],[w-x,d-b],[b,w-x]][quarter(p.rotation)];
      return toPlan(wall,p.along+along,p.inset+inset);
    };
    return {outline:local.outline.map(transform),
      boxes:local.rectangles.map(rect=>footprint(rect[0],rect[1],transform)),fronts:local.fronts.map(line=>line.map(transform))};
  }

  function footprint([a,b],[c,d],transform){
    const outline=[[a,b],[c,b],[c,d],[a,d]].map(transform),box=bounds(outline);
    if(outline[0].x!==outline[1].x&&outline[0].y!==outline[1].y)box.points=outline;
    return box;
  }
  const corners=b=>b.points||[{x:b.left,y:b.top},{x:b.right,y:b.top},{x:b.right,y:b.bottom},{x:b.left,y:b.bottom}];
  function planBox(wall, placement, dimensions){
    const {along,inset} = placement, {span,depth} = dimensions;
    return footprint([along,inset],[along+span,inset+depth],([a,b])=>toPlan(wall,a,b));
  }

  function frontLine(wall, p, {span,depth}){
    const {along:a,inset:b,rotation} = p;
    const corners = [[a,b],[a+span,b],[a+span,b+depth],[a,b+depth]];
    const start = quarter(rotation+2);
    return [corners[start],corners[quarter(start+1)]].map(([x,y])=>toPlan(wall,x,y));
  }

  function elevation(room,cabinet){
    const settings = room.settings || {};
    if(cabinet.type === 'wisząca') return mm((Number(settings.bottomHeight)||90)+(Number(settings.gapHeight)||55));
    if(cabinet.type === 'moduł') return mm(Number(settings.bottomHeight)||90);
    return floorOffset(cabinet,room);
  }

  function closest(value,candidates,tolerance){
    return candidates.reduce((best,candidate)=>Math.abs(candidate-value) < Math.abs(best-value) ? candidate : best,
      candidates.find(candidate=>Math.abs(candidate-value)<=tolerance) ?? value);
  }

  function snapRects(neighbors,wall,p,dimensions,wallView,mode){
    return neighbors.flatMap(({p:neighbor,dimensions:d,box})=>{
      if(wallView) return neighbor.wallId===wall.id
        ? [{x:neighbor.along,y:bottom(neighbor,d),w:d.span,h:d.height+(d.floorOffset||0)}] : [];
      if((mode==='edge'&&neighbor.wallId!==wall.id) ||
         !overlaps(bottom(p,dimensions),p.elevation+dimensions.height,bottom(neighbor,d),neighbor.elevation+d.height)) return [];
      const points=corners(box).map(q=>fromPlan(wall,q)),xs=points.map(q=>q.along),ys=points.map(q=>q.inset);
      const x=Math.min(...xs),y=Math.min(...ys);
      return [{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}];
    });
  }

  function snapCorner(x,y,w,h,boundsX,boundsY,rects,tolerance){
    let result={x,y}, distance=tolerance;
    const consider=(targetX,targetY)=>{
      const delta=Math.hypot(targetX-x,targetY-y);
      if(targetX>=0&&targetY>=0&&delta<=distance){
        result={x:targetX,y:targetY}; distance=delta;
      }
    };
    for(const neighbor of rects){
      for(const offsetX of [0,w])for(const offsetY of [0,h]){
        for(const targetX of [neighbor.x,neighbor.x+neighbor.w])for(const targetY of [neighbor.y,neighbor.y+neighbor.h]){
          const nx=targetX-offsetX,ny=targetY-offsetY;
          if(!overlaps(nx,nx+w,neighbor.x,neighbor.x+neighbor.w)||!overlaps(ny,ny+h,neighbor.y,neighbor.y+neighbor.h))
            consider(nx,ny);
        }
      }
    }
    for(const targetX of boundsX)for(const targetY of boundsY)consider(targetX,targetY);
    return result;
  }

  function snap(p, wall, dimensions, neighbors, mode, tolerance, wallView=false){
    if(mode === 'off') return p;
    const axis=wallView?'elevation':'inset';
    const offset=wallView?(dimensions.floorOffset||0):0;
    const x=p.along,y=p[axis]-offset,w=dimensions.span,h=wallView?dimensions.height+offset:dimensions.depth;
    const boundsX=[0,wall.length-w],boundsY=wallView?[0,wall.height-h]:[0];
    const rects=snapRects(neighbors,wall,p,dimensions,wallView,mode);
    if(mode==='corner'){
      const point=snapCorner(x,y,w,h,boundsX,boundsY,rects,tolerance);
      return {...p,along:point.x,[axis]:point.y+offset};
    }
    const horizontal=[...boundsX],vertical=[...boundsY];
    for(const neighbor of rects){
      if(!wallView||overlaps(y,y+h,neighbor.y,neighbor.y+neighbor.h))horizontal.push(neighbor.x-w,neighbor.x+neighbor.w);
      if(wallView&&overlaps(x,x+w,neighbor.x,neighbor.x+neighbor.w))vertical.push(neighbor.y-h,neighbor.y+neighbor.h);
    }
    return {...p,along:closest(x,horizontal.filter(value=>value>=0),tolerance),
      [axis]:closest(y,vertical.filter(value=>value>=0),tolerance)+offset};
  }

  function obstacles(drawing,walls){
    const byId = new Map(walls.map(wall=>[wall.id,wall]));
    return (drawing.obstacles||[]).flatMap(o=>{
      const wall = byId.get(o.wallId);
      if(!wall) return [];
      const box = planBox(wall,{along:o.along,inset:0},{span:o.width,depth:o.depth||0});
      return [{o,wall,box,label:o.detail?.purpose||obstacleNames[o.kind]}];
    });
  }

  const overlaps = (a,b,c,d)=>Math.min(b,d)>Math.max(a,c);
  function overlapBox(a,b){
    if(!overlaps(a.left,a.right,b.left,b.right)||!overlaps(a.top,a.bottom,b.top,b.bottom))return false;
    if(!a.points&&!b.points)return true;
    const A=corners(a),B=corners(b);
    return [A,B].every(points=>points.slice(0,2).every((p,i)=>{
      const q=points[i+1],dx=q.x-p.x,dy=q.y-p.y;
      const projection=({x,y})=>x*dx+y*dy,aa=A.map(projection),bb=B.map(projection);
      return Math.min(Math.max(...aa),Math.max(...bb))-Math.max(Math.min(...aa),Math.min(...bb))>1e-6;
    }));
  }

  function overlapsObstacle(item,obstacle){
    const {p,dimensions,box} = item, {o,wall} = obstacle;
    if(!overlaps(bottom(p,dimensions),p.elevation+dimensions.height,o.elevation,o.elevation+o.height)) return false;
    return (item.shape?.boxes||[box]).some(part=>{
      if(o.depth) return overlapBox(part,obstacle.box);
      const coords=corners(part).map(q=>fromPlan(wall,q)),xs=coords.map(q=>q.along),ys=coords.map(q=>q.inset);
      const a={along:Math.min(...xs),inset:Math.min(...ys)},b={along:Math.max(...xs),inset:Math.max(...ys)};
      if(!overlaps(Math.min(a.along,b.along),Math.max(a.along,b.along),o.along,o.along+o.width))return false;
      const reachesWall = Math.min(a.inset,b.inset)<=0 && Math.max(a.inset,b.inset)>0;
      return reachesWall || (o.kind==='window' && p.wallId===o.wallId && Math.max(a.inset,b.inset)>0);
    });
  }

  function warnings(items,obstacles=[]){
    const messages = new Map();
    const add = (id,message)=>{
      if(!messages.has(id)) messages.set(id,[]);
      messages.get(id).push(message);
    };
    items.forEach((item,index)=>{
      const {p,wall,dimensions:d,box} = item;
      const excess = Math.max(-p.along,p.along+d.span-wall.length,-bottom(p,d),p.elevation+d.height-wall.height);
      if(wall.slope&&p.elevation+d.height>FC.surveyMath?.clearance(wall,p,d))add(p.cabinetId,'Kolizja ze skosem sufitu.');
      if(excess>0) add(p.cabinetId,`Poza obrysem ściany o ${excess} mm.`);
      if(p.inset<0) add(p.cabinetId,`Za ścianą o ${-p.inset} mm.`);
      for(const other of items.slice(index+1)){
        if(overlapBox(box,other.box) && overlaps(bottom(p,d),p.elevation+d.height,bottom(other.p,other.dimensions),other.p.elevation+other.dimensions.height)
          && (item.shape?.boxes||[box]).some(part=>(other.shape?.boxes||[other.box]).some(otherPart=>overlapBox(part,otherPart)))){
          add(p.cabinetId,`Kolizja z: ${other.label}.`);
          add(other.p.cabinetId,`Kolizja z: ${item.label}.`);
        }
      }
    });
    for(const obstacle of obstacles){
      const {o,wall,label} = obstacle;
      const excess = Math.max(o.along+o.width-wall.length,o.elevation+o.height-wall.height);
      if(excess>0) add(o.id,`Poza obrysem ściany o ${excess} mm.`);
      for(const item of items)if(FC.surveyMath?.sweep(item,obstacle)){
        add(item.p.cabinetId,'Kolizja z otwieranym skrzydłem.');add(o.id,'Kolizja skrzydła z zabudową.');
      }
      if(isConnection(o)){
        for(const item of items){
          const {p,dimensions:d}=item;
          if(p.wallId!==o.wallId||o.along<=p.along||o.along>=p.along+d.span||o.elevation<=bottom(p,d)||o.elevation>=p.elevation+d.height)continue;
          if(['socket','switch','power','junction','vent','meter','gasMeter','valve','gasValve'].includes(o.kind))
            add(o.id,label+' · sprawdź dostęp za zabudową.');
        }
        continue;
      }
      for(const item of items){
        if(!overlapsObstacle(item,obstacle)) continue;
        const blocked = {window:'Zasłonięte okno',door:'Szafka w otworze drzwiowym',radiator:'Kolizja z kaloryferem'}[o.kind]||'Kolizja z przeszkodą';
        add(item.p.cabinetId,`${blocked} · ${wallName(wall)}.`);
        add(o.id,`${label} · kolizja z: ${item.label}.`);
      }
    }
    return messages;
  }

  FC.drawingGeometry = {degrees,heading,guide,corners,walls,wallName,wallShortName,nextWallId,wallRows,previewWall,toPlan,fromPlan,size,planBox,planShape,frontLine,elevation,bottom,snap,warnings,overlapBox,obstacles,obstacleNames,isConnection,isFlipped};
})(window);
