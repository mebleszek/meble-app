(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const rect=(x,z,x2,z2)=>[{x,y:z},{x:x2,y:z},{x:x2,y:z2},{x,y:z2}];
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const same=(a,b)=>a.x===b.x&&a.y===b.y;
  const vertex=(point,height)=>[point.x,height,point.y];
  const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

  function cleanOutline(points){
    const outline=points.filter((p,i)=>!same(p,points[(i+points.length-1)%points.length]));
    return outline.filter((p,i)=>cross(outline.at(i-1),p,outline[(i+1)%outline.length])!==0);
  }

  function triangles(points){
    const outline=cleanOutline(points);
    const area=outline.reduce((sum,p,i)=>{
      const q=outline[(i+1)%outline.length];
      return sum+p.x*q.y-p.y*q.x;
    },0);
    const remaining=area<0?outline.reverse():outline, result=[];
    while(remaining.length>=3){
      const ear=remaining.findIndex((b,i)=>{
        const a=remaining.at(i-1),c=remaining[(i+1)%remaining.length];
        return cross(a,b,c)>0&&!remaining.some(p=>p!==a&&p!==b&&p!==c&&cross(a,b,p)>=0&&cross(b,c,p)>=0&&cross(c,a,p)>=0);
      });
      if(ear<0)return [];
      result.push([remaining.at(ear-1),remaining[ear],remaining[(ear+1)%remaining.length]]);
      remaining.splice(ear,1);
    }
    return result;
  }

  function push(mesh,points,color,shade){
    const tinted=color.map(c=>c*shade);
    for(const point of points)mesh.push(...point,...tinted);
  }

  function face(mesh,a,b,low,high,color,shade){
    push(mesh,[vertex(a,low),vertex(b,low),vertex(a,high),vertex(a,high),vertex(b,low),vertex(b,high)],color,shade);
  }

  function prism(mesh,points,low,high,color){
    if(points.length<3||high<=low)return;
    for(const tri of triangles(points)){
      push(mesh,tri.map(p=>vertex(p,high)),color,1);
      push(mesh,tri.map(p=>vertex(p,low)),color,.72);
    }
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      if(!same(a,b))face(mesh,a,b,low,high,color,Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?.93:.82);
    });
  }

  function wallBox(wall,along,end,inset,front){
    return rect(along,inset,end,front).map(p=>FC.drawingGeometry.toPlan(wall,p.x,p.y));
  }

  function wallMesh(wall,openings){
    const mesh=[], limit=(v,max)=>Math.max(0,Math.min(v,max));
    const doorsAndWindows=openings.filter(o=>o.kind==='door'||o.kind==='window').map(o=>({kind:o.kind,
      left:limit(o.along,wall.length),right:limit(o.along+o.width,wall.length),
      bottom:limit(o.elevation,wall.height),top:limit(o.elevation+o.height,wall.height)}));
    const cuts=axis=>[...new Set(axis)].sort((a,b)=>a-b);
    const xs=cuts([0,wall.length,...doorsAndWindows.flatMap(o=>[o.left,o.right])]);
    const ys=cuts([0,wall.height,...doorsAndWindows.flatMap(o=>[o.bottom,o.top])]);
    for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
      const left=xs[i-1],right=xs[i],bottom=ys[j-1],top=ys[j];
      if(!doorsAndWindows.some(o=>o.left<=left&&o.right>=right&&o.bottom<=bottom&&o.top>=top))
        prism(mesh,wallBox(wall,left,right,-65,0),bottom,top,[.92,.94,.93]);
    }
    for(const {left,right,bottom,top,kind} of doorsAndWindows){
      const trim=Math.min(30,(right-left)/2,(top-bottom)/2), frame=[.63,.69,.70];
      for(const [a,b] of [[left,left+trim],[right-trim,right]])prism(mesh,wallBox(wall,a,b,-25,5),bottom,top,frame);
      prism(mesh,wallBox(wall,left+trim,right-trim,-25,5),top-trim,top,frame);
      if(kind==='window')prism(mesh,wallBox(wall,left+trim,right-trim,-25,5),bottom,bottom+trim,frame);
    }
    return {mesh,origin:[wall.x,0,wall.y],normal:[-wall.dy,0,wall.dx]};
  }

  function colors(){
    const context=root.document.createElement('canvas').getContext('2d'), cache=new Map();
    return (name,fallback)=>{
      const value=FC.drawingCanvas.cabinetFinish({frontColor:name}).color;
      if(!value||!context)return fallback;
      if(!cache.has(value)){
        context.fillStyle='#000000';
        context.fillStyle=value;
        const hex=/^#([0-9a-f]{6})$/i.exec(context.fillStyle);
        cache.set(value,hex?hex[1].match(/../g).map(c=>parseInt(c,16)/255):null);
      }
      return cache.get(value)||fallback;
    };
  }

  const ovenKinds=new Set(['tall','compact','microwave']);
  const steel=[.67,.71,.73], graphite=[.29,.34,.37], glass=[.15,.22,.26];
  const dark=[.16,.19,.20], silver=[.79,.82,.83], display=[.64,.85,.85];
  const finishes=style=>style==='contrast'?{body:graphite,front:[.38,.43,.46]}:{body:steel,front:silver};

  function frontVolume(mesh,edge){
    const [b,a]=edge, width=Math.hypot(b.x-a.x,b.y-a.y);
    if(!width)return null;
    const normal={x:(a.y-b.y)/width,y:(b.x-a.x)/width};
    const point=(ratio,depth)=>{
      const p=interpolate(a,b,ratio);
      return {x:p.x+normal.x*depth,y:p.y+normal.y*depth};
    };
    return (from,to,bottom,top,back,front,color)=>{
      if(to<=from||top<=bottom||back>=front)return;
      prism(mesh,[point(from,back),point(to,back),point(to,front),point(from,front)],bottom,top,color);
    };
  }

  function ovenFace(slab,from,to,bottom,top,kind,style){
    const x=t=>from+(to-from)*t, y=t=>bottom+(top-bottom)*t;
    const metal=finishes(style).front, microwave=kind==='microwave';
    const panel=(l,r,b,t,back,front,color)=>slab(x(l),x(r),y(b),y(t),back,front,color);
    panel(0,1,0,1,0,5,dark);
    panel(.02,.98,.79,.98,5,8,metal);
    panel(.38,.62,.84,.93,8,10,display);
    for(const start of [.09,.82])panel(start,start+.09,.83,.94,8,14,graphite);
    panel(.04,microwave?.75:.96,.05,.77,5,8,glass);
    panel(.10,microwave?.69:.90,.12,.60,8,9,[.22,.30,.34]);
    if(microwave)panel(.81,.94,.18,.72,5,9,metal);
    const handleY=microwave?.67:.70;
    for(const start of [.14,.63])panel(start,start+.05,handleY,handleY+.055,8,21,metal);
    panel(.12,.70,handleY,handleY+.055,21,29,metal);
  }

  function cabinet(mesh,item,room,color,appearance){
    const {p,dimensions,shape,box,wall,cabinet:c}=item;
    const A=FC.cabinetAppearance,G=FC.drawingGeometry;
    const floor=G.bottom(p,dimensions),high=p.elevation+dimensions.height;
    const low=Math.min(high-1,floor+A.legsMm(c,room));
    const variant=A.variant(c), looseFridge=c.subType==='lodowkowa'&&variant==='wolnostojaca';
    const dishwasher=c.subType==='zmywarkowa';
    const style=kind=>appearance[A.applianceKey(kind)];
    const body=looseFridge?finishes(style('free-fridge')).body:
      dishwasher?finishes(style('dishwasher')).body:color(c.bodyColor||c.frontColor,[.64,.71,.70]);
    prism(mesh,shape?.outline||rect(box.left,box.top,box.right,box.bottom),low,high,body);
    if(low>floor){
      const support=shape?.boxes[0]||box, step=42;
      if(support.right-support.left>step*3&&support.bottom-support.top>step*3)
        for(const x of [support.left+step,support.right-step-32])for(const y of [support.top+step,support.bottom-step-32])
          prism(mesh,rect(x,y,x+32,y+32),floor,low,[.25,.31,.33]);
    }
    const direct=G.frontLine(wall,p,dimensions), fronts=shape?.fronts||[direct];
    const parts=A.pieces(c,room);
    const blindView=c.subType==='rogowa_slepa';
    for(const edge of blindView?[direct]:fronts){
      const [b,a]=edge;
      const length=Math.hypot(b.x-a.x,b.y-a.y);
      if(!length)continue;
      const slab=frontVolume(mesh,edge);
      const gap=Math.min(.01,2/length), height=high-low;
      const dx=(b.y-a.y)/length, dz=-(b.x-a.x)/length;
      const offset=point=>({x:point.x-1.6*dx,y:point.y-1.6*dz});
      const corner=c.subType==='narozna_l';
      const index=fronts.indexOf(edge);
      const panels=corner?[{...parts[index],x:0,y:0,w:1,h:1}]:parts;
      for(const part of panels.filter(row=>!row.ghost&&row.kind!=='open')){
        const x=p.mirrored&&!corner?1-part.x-part.w:part.x;
        const from=Math.max(0,x+gap),to=Math.min(1,x+part.w-gap);
        const top=Math.min(high,high-part.y*height-2), bottom=Math.max(low,high-(part.y+part.h)*height+2);
        if(to<=from||top<=bottom)continue;
        const fill=color(part.color||c.frontColor,[.85,.88,.86]);
        if(ovenKinds.has(part.kind)){
          ovenFace(slab,from,to,bottom,top,part.kind,style(part.kind));
          continue;
        }
        if(part.kind==='free-fridge'){
          const metal=finishes(style(part.kind)).front;
          slab(from,to,bottom,top,0,15,metal);
          const handle=p.mirrored?.86:.10;
          slab(handle,handle+.026,bottom+.21*(top-bottom),bottom+.63*(top-bottom),15,31,graphite);
          continue;
        }
        if(part.kind==='dishwasher'){
          // The appliance housing and furniture panel occupy distinct depths.
          const metal=finishes(style(part.kind)).front;
          const kick=Math.min(105,height*.14), fascia=Math.min(50,height*.08);
          slab(from,to,bottom,bottom+kick,0,3,dark);
          slab(from,to,top-fascia,top,0,4,metal);
          slab(.79,.90,top-fascia*.73,top-fascia*.28,4,6,display);
          slab(from,to,bottom+kick,top-fascia,0,3,steel);
          continue;
        }
        if(dishwasher&&part.kind==='appliance-front'){
          slab(from,to,bottom,top,7,23,fill);
          continue;
        }
        face(mesh,offset(interpolate(a,b,from)),offset(interpolate(a,b,to)),bottom,top,/hob/.test(part.kind)?graphite:fill,1);
      }
    }
  }

  function fixtures(mesh,wall,section){
    const height=section.elevation+section.height;
    for(const [kind,item] of Object.entries(section.fixtures||{})){
      const {along,inset,width,depth}=item;
      const left=section.along+along,back=section.inset+inset;
      const tint=kind==='sink'?[.68,.74,.75]:[.22,.25,.27];
      prism(mesh,wallBox(wall,left,left+width,back,back+depth),height,height+4,tint);
      const rim=Math.min(20,width/4,depth/4);
      if(kind==='sink')prism(mesh,wallBox(wall,left+rim,left+width-rim,back+rim,back+depth-rim),height+4,height+5,[.39,.46,.48]);
    }
  }

  function build({walls,items,obstacles,room,surfaces}){
    const mesh=[],G=FC.drawingGeometry,J=FC.drawingCountertopJoints,color=colors();
    const appearance=FC.cabinetAppearance.read();
    const mapped=J.resolveAll(surfaces,walls), supports=new Map(walls.map(wall=>[wall.id,wall]));
    const wallMeshes=walls.map(wall=>wallMesh(wall,obstacles.filter(item=>item.wall.id===wall.id).map(item=>item.o)));
    for(const item of items)cabinet(mesh,item,room,color,appearance);
    for(const {o,wall} of obstacles.filter(item=>item.o.kind==='radiator'))
      prism(mesh,wallBox(wall,o.along,o.along+o.width,6,Math.max(18,o.depth)),o.elevation,o.elevation+o.height,[.90,.92,.93]);
    for(const surface of surfaces){
      const materialId=FC.drawingMaterials.reference(surface,room);
      const material=materialId&&FC.catalogSelectors?.findSheetMaterial?.({materialId});
      const countertop=surface.kind==='countertop',side=surface.kind==='closing-side';
      const tint=color(material?.name,countertop?[.70,.52,.33]:surface.kind==='led'?[.94,.84,.57]:[.76,.81,.79]);
      for(const section of mapped.get(surface.id).pieces){
        const wall=supports.get(section.wallId);
        if(!wall)continue;
        const {along,inset,length,depth,elevation,height}=section;
        const outline=countertop?J.contour(section,wall):wallBox(wall,along,along+(side?depth:length),inset,inset+(side?length:depth));
        prism(mesh,outline,elevation,elevation+height,tint);
      }
      if(countertop)for(const section of surface.sections){
        const wall=supports.get(section.wallId);
        if(wall)fixtures(mesh,wall,section);
      }
    }
    const points=walls.flatMap(wall=>[G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0)]);
    const axis=(values,minSpan)=>{
      const low=Math.min(...values),high=Math.max(...values),mid=(low+high)/2,half=Math.max(minSpan,high-low)/2;
      return [mid-half,mid+half];
    };
    const extent=(component,axisName)=>points.map(p=>p[axisName]).concat(mesh.filter((_,i)=>i%6===component));
    const [left,right]=axis(extent(0,'x'),900),[near,far]=axis(extent(2,'y'),900);
    const height=Math.max(900,...walls.map(w=>w.height),...items.map(({p,dimensions})=>p.elevation+dimensions.height));
    prism(mesh,rect(left-140,near-140,right+140,far+140),-32,-5,[.78,.82,.81]);
    return {mesh,wallMeshes,center:[(left+right)/2,height*.42,(near+far)/2],span:Math.hypot(right-left,height,far-near)};
  }

  function sample({cabinet:c,appearance}){
    const mesh=[], G=FC.drawingGeometry, room={settings:{legHeight:10}};
    const [wall]=G.walls({walls:[{id:1,length:Math.round(c.width*10),height:Math.round(c.height*10)}]});
    const dimensions=G.size(c,0,room);
    const p={wallId:1,along:0,inset:0,rotation:0,elevation:dimensions.floorOffset};
    const box=G.planBox(wall,p,dimensions),shape=G.planShape(wall,p,dimensions);
    cabinet(mesh,{cabinet:c,wall,p,dimensions,box,shape},room,colors(),appearance);
    const high=p.elevation+dimensions.height;
    return {mesh,wallMeshes:[],center:[(box.left+box.right)/2,high/2,(box.top+box.bottom)/2],
      span:Math.hypot(box.right-box.left,high,box.bottom-box.top)};
  }

  FC.drawing3dScene={build,sample,triangles};
})(window);
