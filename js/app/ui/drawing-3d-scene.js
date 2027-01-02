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
    const doorsAndWindows=openings.filter(o=>['door','passage','window'].includes(o.kind)).map(o=>({kind:o.kind,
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
    if(wall.slope){
      const cross=rect(0,0,wall.length,wall.slope.run).map(({x,y})=>vertex(FC.drawingGeometry.toPlan(wall,x,y),FC.surveyMath.level(wall,x,y)));
      push(mesh,[0,1,2,0,2,3].map(i=>cross[i]),[.95,.95,.93],1);
    }
    return {mesh,origin:[wall.x,0,wall.y],normal:[-wall.dy,0,wall.dx]};
  }
  function colors(){
    const context=root.document.createElement('canvas').getContext('2d'), cache=new Map();
    return (name,fallback)=>{
      if(!name||!context)return fallback;
      if(!cache.has(name)){
        const material=FC.catalogSelectors?.findSheetMaterial?.(name);
        const value=FC.drawingCanvas.cabinetFinish({frontColor:material?.name||name}).color;
        if(!value){cache.set(name,null);return fallback;}
        context.fillStyle='#000000';
        context.fillStyle=value;
        const hex=/^#([0-9a-f]{6})$/i.exec(context.fillStyle);
        cache.set(name,hex?hex[1].match(/../g).map(c=>parseInt(c,16)/255):null);
      }
      return cache.get(name)||fallback;
    };
  }
  const ovenKinds=new Set(['tall','compact','microwave']);
  const E=FC.drawing3dEquipment;
  const {steel,graphite,dark}=E.palette;
  const {finishes}=E;
  function frontVolume(mesh,edge,offset=0){
    const [b,a]=edge, width=Math.hypot(b.x-a.x,b.y-a.y);
    if(!width)return null;
    const normal={x:(a.y-b.y)/width,y:(b.x-a.x)/width};
    const point=(ratio,depth)=>{
      depth+=offset;
      const p=interpolate(a,b,ratio);
      return {x:p.x+normal.x*depth,y:p.y+normal.y*depth};
    };
    const slab=(from,to,bottom,top,back,front,color)=>{
      if(to<=from||top<=bottom||back>=front)return;
      prism(mesh,[point(from,back),point(to,back),point(to,front),point(from,front)],bottom,top,color);
    };
    slab.disk=(x,y,rx,ry,depth,color,segments)=>{
      const center=vertex(point(x,depth),y);
      const rim=E.round(x,y,rx,ry,segments).map(([ratio,height])=>vertex(point(ratio,depth),height));
      rim.forEach((v,i)=>push(mesh,[center,v,rim[(i+1)%rim.length]],color,1));
    };
    slab.rim=(x,y,rx,ry,back,front,color)=>{
      for(const depth of [back,front])slab.disk(x,y,rx,ry,depth,color,32);
      const circle=E.round(x,y,rx,ry,32);
      const at=([u,v],z)=>vertex(point(u,z),v);
      circle.forEach((p,i)=>{
        const q=circle[(i+1)%circle.length];
        push(mesh,[at(p,back),at(q,back),at(q,front),at(p,back),at(q,front),at(p,front)],color,.85);
      });
    };
    slab.point=point;
    slab.profile=(start,end,outline,at,color,radius,shades)=>{
      const positions=radius?[start,start+radius,end-radius,end]:[start,end];
      const rings=positions.map((along,index)=>outline.map(({x,y})=>
        at(point,along,radius&&(index===0||index===3)?x*.88:x,y)));
      for(let j=1;j<rings.length;j++){
        for(let i=0;i<outline.length;i++){
          const next=(i+1)%outline.length, a=rings[j-1], b=rings[j];
          const shade=shades?shades[i]:j===2?.76+.22*(i/outline.length):.73;
          push(mesh,[a[i],a[next],b[i],b[i],a[next],b[next]],color,shade);
        }
      }
      for(const endIndex of [0,rings.length-1]){
        const ring=rings[endIndex];
        for(const triangle of triangles(outline)){
          push(mesh,triangle.map(p=>ring[outline.indexOf(p)]),color,.74);
        }
      }
    };
    return slab;
  }
  function scaledFront(slab,from,to,bottom,top,mirror=false,offset=0){
    const x=t=>from+(to-from)*(mirror?1-t:t), y=t=>bottom+(top-bottom)*t;
    const panel=(l,r,b,t,back,front,color)=>slab(x(mirror?r:l),x(mirror?l:r),y(b),y(t),back+offset,front+offset,color);
    panel.height=top-bottom;
    panel.rim=(u,v,rx,ry,back,front,color)=>slab.rim(x(u),y(v),(to-from)*rx,(top-bottom)*ry,back,front,color);
    panel.disk=(u,v,rx,ry,depth,color,segments)=>slab.disk(x(u),y(v),(to-from)*rx,(top-bottom)*ry,depth,color,segments);
    panel.xyz=(point,u,v,depth)=>vertex(point(x(u),depth),y(v));
    panel.profile=slab.profile;
    return panel;
  }
  function purchasedHandle(panel,front,result,mirrored,depth,thickness){
    if(!result||result.issue||result.kind==='ukw')return;
    const {model,orientation,center,cross,kind,edge}=result, vertical=orientation==='vertical';
    const color=[.13,.14,.15];
    const start=center-model.length/2,end=center+model.length/2;
    const coords=(along,across)=>{
      const x=vertical?across:along,y=vertical?along:across;
      return [mirrored?1-x/front.width:x/front.width,1-y/front.height];
    };
    if(kind==='uz'){
      const box=(from,to,back,outside)=>{
        const [u0,v0]=coords(from,cross-4.25),[u1,v1]=coords(to,cross+4.25);
        panel(Math.min(u0,u1),Math.max(u0,u1),Math.min(v0,v1),Math.max(v0,v1),back,outside,color);
      };
      const span=FC.cabinetHandles.mountedSpan(model);
      for(const screw of [center-span/2,center+span/2])box(screw-4.25,screw+4.25,depth,depth+21);
      const bar=[{x:-3,y:21},{x:3,y:21},{x:4.25,y:22.25},{x:4.25,y:26.25},
        {x:3,y:27.5},{x:-3,y:27.5},{x:-4.25,y:26.25},{x:-4.25,y:22.25}];
      panel.profile(start,end,bar,(point,along,across,outside)=>
        panel.xyz(point,...coords(along,cross+across),depth+outside),color,2);
      return;
    }
    const sign=edge==='top'||edge==='left'?1:-1;
    const seatedEdge=vertical&&front.paired?cross+2*sign:cross;
    const overlap=Math.max(depth+4,40);
    const profile=[
      [15,-1.7],[15,0],[-.25,0],[-.25,overlap-8],[.25,overlap-5],[1.75,overlap-2],
      [4.5,overlap-.4],[7,overlap],[7.3,overlap-1.6],[5.3,overlap-2],[3,overlap-3.5],
      [.8,overlap-6],[-1.85,overlap-8],[-1.85,-1.7]
    ].map(([x,y])=>({x,y}));
    // Round the two exposed tips, keeping the full catalogue length at the mounting edge.
    const radius=4;
    panel.profile(start,end,profile,(point,along,across,outside)=>{
      const rise=Math.max(0,outside-overlap+radius);
      const trim=radius-Math.sqrt(Math.max(0,radius*radius-rise*rise));
      const u=along===start?start+trim:along===end?end-trim:along;
      return panel.xyz(point,...coords(u,seatedEdge+sign*across),depth-thickness+outside);
    },color,radius,[.7,.74,.72,.84,1,1.35,1.65,1.23,.9,.82,.95,1.3,1.1,.8]);
  }
  function frontThickness(c,part){
    const material=FC.catalogSelectors?.findSheetMaterial?.(part.color||c.frontColor);
    const thickness=Number(material?.thicknessMm??material?.thickness);
    return thickness>=10&&thickness<=35?thickness:18;
  }
  // Visual J section in the front finish, entirely inside the original panel envelope.
  function milledFace(panel,height,back,front,color,part,cut,mirror){
    if(cut?.issue){panel(0,1,0,1,back,front,color);return;}
    const vertical=cut?.orientation==='vertical';
    const span=vertical?part.width:height,depth=front-back,lip=Math.min(24,span/3);
    let a=0,b=1;
    if(cut){
      const axis=vertical?part.height:part.width;
      a=Math.max(0,(cut.center-cut.model.length/2)/axis);
      b=Math.min(1,(cut.center+cut.model.length/2)/axis);
      if(!vertical&&mirror)[a,b]=[1-b,1-a];
      if(vertical){
        if(a>0)panel(0,1,1-a,1,back,front,color);
        if(b<1)panel(0,1,0,1-b,back,front,color);
      }else{
        if(a>0)panel(0,a,0,1,back,front,color);
        if(b<1)panel(b,1,0,1,back,front,color);
      }
    }
    const profile=[[0,0],[.28,0],[.28,.6],[.34,.78],[.52,.88],[.7,.8],
      [.81,.61],[.81,.38],[.94,.38],[1,.44],[1,span/lip],[0,span/lip]];
    panel.profile(a,b,profile.map(([x,y])=>({x,y})),(point,along,x,y)=>{
      const t=y*lip/span;
      const u=vertical?((cut.edge==='left')!==!!mirror?t:1-t):along;
      const v=vertical?1-along:cut?.edge==='bottom'?t:1-t;
      return panel.xyz(point,u,v,back+x*depth);
    },color,0,
      [1,.51,.55,.63,.79,.91,.85,1,.95,.89,.72,.82]);
  }
  function hardware(slab,c,kind,mirrored,depth,style){
    const opening=FC.cabinetAppearance.opening(c);
    if(opening==='mill')return;
    if(!opening||!['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel'].includes(kind))return;
    const color=style==='contrast'?dark:graphite;
    if(opening==='channel'&&c.details?.channelOrientation==='vertical'){
      const x=mirrored?.03:.93;
      slab(x,x+.04,.08,.92,depth,depth+4,color);
      return;
    }
    if(opening==='channel'||opening==='edge'){
      const y=kind==='flap'?.025:.93;
      slab(.05,.95,y,y+.045,depth,depth+4,color);
      return;
    }
    const y=kind==='flap'?.20:.78;
    for(const x of [.34,.62])slab(x,x+.04,y-.025,y+.025,depth,depth+15,color);
    slab(.32,.68,y-.025,y+.025,depth+15,depth+22,color);
  }
  function cabinetFeet(mesh,edges,depth,bounds,floor,low,setback){
    const foot=32,side=42;
    const placed=new Set(), tint=[.25,.31,.33];
    for(const edge of edges){
      let slab=frontVolume(mesh,edge);
      const width=Math.hypot(edge[0].x-edge[1].x,edge[0].y-edge[1].y);
      if(!slab||width<foot*2||depth<foot)continue;
      const covered=p=>bounds.some(r=>p.x>=r.left-.001&&p.x<=r.right+.001&&p.y>=r.top-.001&&p.y<=r.bottom+.001);
      if(!covered(slab.point(.5,-1))&&covered(slab.point(.5,1)))slab=frontVolume(mesh,[edge[1],edge[0]]);
      const margin=Math.min(side,(width-foot*2)/3);
      const offset=Math.min(setback,depth-foot);
      for(const x of [margin,width-margin-foot])for(const near of [-offset,-Math.max(offset+foot,depth-side)]){
        const far=near-foot;
        const left=x/width,right=(x+foot)/width;
        const footprint=[slab.point(left,far),slab.point(right,far),slab.point(right,near),slab.point(left,near)];
        const fits=footprint.every(covered);
        const id=footprint.map(p=>Math.round(p.x)+','+Math.round(p.y)).sort().join(';');
        if(fits&&!placed.has(id)){placed.add(id);prism(mesh,footprint,floor,low,tint);}
      }
    }
  }
  function cabinet(mesh,item,room,color,appearance,shared=false,kitchen=true,details){
    const {p,dimensions,shape,box,wall,cabinet:c}=item;
    const A=FC.cabinetAppearance,G=FC.drawingGeometry;
    const floor=G.bottom(p,dimensions),high=p.elevation+dimensions.height;
    if(FC.studioFurniture?.isCabinet(c)){
      const model=c.studioFurniture,width=FC.studioFurniture.bounds(model).x;
      const slab=frontVolume(mesh,G.frontLine(wall,p,dimensions));
      if(slab)E.studioMesh(push,mesh,model,(x,y,z)=>vertex(slab.point((p.mirrored?width-x:x)/width,-y),floor+z),color,null,null,details?.decor);
      return;
    }
    const low=Math.min(high-1,floor+A.legsMm(c,room));
    const variant=A.variant(c), looseFridge=c.subType==='lodowkowa'&&variant==='wolnostojaca';
    const dishwasher=c.subType==='zmywarkowa';
    const platform=looseFridge&&c.details.fridgeFreeOption==='podest';
    const surround=looseFridge&&c.details.fridgeFreeOption==='obudowa';
    const style=kind=>appearance[A.applianceKey(kind)];
    const cabinetStyle=appearance[A.key(c)];
    const direct=G.frontLine(wall,p,dimensions), fronts=shape?.fronts||[direct];
    const H=FC.cabinetHandles, parts=H?.panelParts(c,room,high)||A.pieces(c,room);
    const handleFamily=H?.series(H.openingCabinet(c).openingSystem), handleLayout=H?.get(room,c);
    const body=looseFridge&&!platform&&!surround?finishes(style('free-fridge')).body:
      dishwasher?finishes(style('dishwasher')).body:color(c.bodyColor||c.frontColor,[.64,.71,.70]);
    const decor=details?.decor,boardSlab=slab=>decor?decor.wrap(slab,c):slab;
    const frontSlab=boardSlab(frontVolume(mesh,direct)),bodyStart=mesh.length;
    const displayCase=E.displayCase(mesh,c,details?.marks,p.mirrored);
    if(FC.dishRack?.is(c))FC.dishRack.draw(c,frontVolume(mesh,direct),low);
    const depth=p.rotation%2?dimensions.span:dimensions.depth;
    const kick=Math.min(A.dishwasherKickMm,high-floor-1);
    const builtInFridge=c.subType==='lodowkowa'&&!looseFridge;
    const mount=E.hoodMount(c,p,depth,low,high,appearance,details?.panels);
    if(dishwasher){
      E.dishwasherFrame(frontSlab,{floor,high,kick,rear:Math.min(0,6-A.equipmentDepth(c,'dishwasher',appearance)),setback:A.legSetbackMm,tint:body});
    }else if(platform){
      const middle=(low+high)/2;
      frontSlab(0,1,low,middle,-depth,0,body,'body.bottom','flat');
      frontSlab(0,1,middle,high,-depth,0,body,'body.top','flat');
    }else if(builtInFridge||surround){
      const unitDepth=A.equipmentDepth(c,surround?'free-fridge':'built-in-fridge',appearance);
      const clear=Math.min(18,depth/4);
      const edge=clear/Math.max(1,c.width*10);
      frontSlab(0,edge,low,high,-depth,0,body,'body.side.left','side');
      frontSlab(1-edge,1,low,high,-depth,0,body,'body.side.right','side');
      frontSlab(edge,1-edge,low,low+Math.min(clear,high-low),-depth,0,body,'body.bottom','flat');
      frontSlab(edge,1-edge,high-Math.min(clear,high-low),high,-depth,0,body,'body.top','flat');
      E.fridgeInterior(frontSlab,parts,edge,low,high,clear,Math.min(unitDepth,depth),surround?finishes(style('free-fridge')).body:steel);
    }else if(looseFridge){
      E.fridgeInterior(frontSlab,parts,0,low,high,0,c.details?.equipmentDepthsMm?.['free-fridge']?A.equipmentDepth(c,'free-fridge',appearance):depth,body);
    }else if(parts.length&&parts.every(part=>ovenKinds.has(part.kind)||part.kind.includes('hood'))){
      // The slot volumes supply the housing using the selected equipment depth.
    }else if(c.subType!=='narozna_l'&&(shared||parts.some(part=>['open','door','flap','drawer','cargo'].includes(part.kind)))){
      E.casework(frontSlab,c,room,{width:p.rotation%2?dimensions.depth:dimensions.span,depth,low:mount?.base??low,high,tint:body,displayCase,
        drawerOnly:parts.every(part=>part.kind==='drawer'||part.kind==='cargo')});
    }else{
      prism(mesh,shape?.outline||box.points||rect(box.left,box.top,box.right,box.bottom),low,high,body);
      decor?.face(bodyStart,frontSlab,c,c.bodyColor);
    }
    if(details&&details.grained(c.bodyColor)&&!looseFridge&&!dishwasher&&!builtInFridge)
      details.marks.push({start:bodyStart,end:mesh.length,grain:[wall.dx,0,wall.dy]});
    if(low>floor)cabinetFeet(mesh,shape?.fronts.length?shape.fronts:[direct],depth,shape?.boxes||[box],floor,low,
      kitchen&&!looseFridge?A.legSetbackMm:42);
    if(c.type==='wisząca'){
      const depth=p.rotation%2?dimensions.span:dimensions.depth;
      for(const x of [.07,.88])frontSlab(x,x+.045,high-35,high-12,-depth-3,-depth,steel);
    }
    if(shared||platform)return;
    const drawers=E.drawerGroups(c,room),faceDrawers=drawers.filter(row=>row.bottom.drawerAssembly.front?.bottomMm===undefined),insideBoxes=[];
    for(const row of drawers.filter(row=>row.bottom.drawerAssembly.front?.bottomMm!==undefined)){
      const {bottomMm,heightMm}=row.bottom.drawerAssembly.front;
      const interior={from:0,to:1,low:low+18+bottomMm,high:Math.min(high,low+18+bottomMm+heightMm),
        length:c.width*10,depth,tint:body,floorTint:color(row.bottom.material,body),front:-20};
      const start=mesh.length,travel=E.drawerBox(frontSlab,row,interior);
      insideBoxes.push({start,end:mesh.length,travel,box:interior.box});
      E.drawerBox(frontSlab,row,{...interior,railsOnly:true});
    }
    let drawerIndex=0;
    const blindView=c.subType==='rogowa_slepa';
    for(const edge of blindView?[direct]:fronts){
      const [b,a]=edge;
      const length=Math.hypot(b.x-a.x,b.y-a.y);
      if(!length)continue;
      const slab=frontVolume(mesh,edge);
      const gap=Math.min(.01,2/length), height=high-low;
      const corner=c.subType==='narozna_l';
      const index=fronts.indexOf(edge);
      // The transformed outline can reverse direction after a mirror.
      // Point the front away from the adjacent occupied rectangle.
      const midpoint=interpolate(a,b,.5);
      const outward={x:midpoint.x+(a.y-b.y)/length,y:midpoint.y+(b.x-a.x)/length};
      const inside=corner&&shape.boxes.some(r=>outward.x>r.left&&outward.x<r.right&&outward.y>r.top&&outward.y<r.bottom);
      const finishSlab=boardSlab(frontVolume(mesh,inside?[a,b]:edge,dishwasher?0:3));
      const partForEdge=parts[1-index];
      const panels=corner?(partForEdge?[{...partForEdge,x:0,y:0,w:1,h:1,width:length}]:[]):parts;
      for(const part of panels.filter(row=>row.kind!=='open'&&(!row.ghost||['hood','under-hood'].includes(row.kind)))){
        if(mount&&part.kind==='drawer'&&part.handleExcluded)continue;
        if(part.kind==='dishwasher'&&parts.some(row=>row.kind==='appliance-front'))continue;
        const x=p.mirrored&&!corner?1-part.x-part.w:part.x;
        const from=Math.max(0,x+gap),to=Math.min(1,x+part.w-gap);
        const overhang=A.faceOverhang(c,part,height);
        const top=overhang?.top?high+overhang.top:Math.min(high,high-part.y*height-2);
        const lower=overhang?low-overhang.bottom:Math.max(part.kind==='dishwasher'?floor+kick:low,high-(part.y+part.h)*height+2);
        const bottom=mount?.drawer&&part.kind==='door'?Math.max(lower,mount.base+2):lower;
        if(to<=from||top<=bottom)continue;
        const paint=FC.lacquerPalette?.paint(c,part);
        const fill=paint?FC.lacquerPalette.channels(paint).map(n=>n/255):color(part.color||c.frontColor,[.85,.88,.86]);
        const panel=scaledFront(finishSlab,from,to,bottom,top);
        const cut=handleFamily==='ukw'&&part.handleKey?H.resolve(c,part,handleLayout):null;
        const isDrawer=part.kind==='drawer'&&!corner&&!part.handleExcluded,boxParts=isDrawer?faceDrawers[drawerIndex++]:null;
        const drawerView={from,to,low:bottom,high:top,length,depth,tint:body,floorTint:color(boxParts?.bottom.material,body)};
        if(boxParts)E.drawerBox(finishSlab,boxParts,{...drawerView,railsOnly:true});
        const start=mesh.length;
        const register=(travel=depth,hinge)=>details?.record(item,part,start,mesh.length,finishSlab,from,to,bottom,top,travel,hinge,
          {kind:part.kind,key:part.handleKey,insideBoxes,box:drawerView.box,depth,length,left:from*length,right:to*length,low:mount?.base??low,high});
        if(part.ghost||Object.hasOwn(A.appliances,part.kind)&&!['built-in-fridge','free-fridge','dishwasher','sink','hob','gas-hob'].includes(part.kind)){
          const lip=3+(handleFamily?frontThickness(c,parts.find(r=>r.kind==='door')||part):18);
          E.device({mesh,item,part,slab,scaledFront,mount,from,to,bottom,top,appearance,details,lip});
          continue;
        }
        if(part.kind==='free-fridge'){
          E.freeFridgeDoor(slab,{from,to,bottom,top,length,metal:finishes(style(part.kind)).front,mirrored:p.mirrored,
            door:parts.length===1?'single':part.y>0?'freezer':'upper'});
          register(0,{depth:19});
          continue;
        }
        if(dishwasher){
          const integrated=part.kind==='appliance-front',metal=finishes(style('dishwasher')).front;
          const mill=integrated&&A.opening(c)==='mill';
          if(mill)milledFace(panel,top-bottom,7,23,fill,part,cut,p.mirrored);
          E.dishwasherDoor(panel,integrated?fill:metal,metal,integrated,mill,()=>{
            if(integrated&&!paint)decor?.face(start,finishSlab,c,part.color||c.frontColor,part.w*length,part.h*height);
          });
          if(integrated&&handleFamily&&part.handleKey)purchasedHandle(panel,part,H.resolve(c,part,handleLayout),p.mirrored,23,16);
          else if(integrated)hardware(panel,c,part.kind,p.mirrored,23,cabinetStyle);
          register(0,{height:Math.min(top-1,Math.max(bottom,floor+kick)),depth:23});
          continue;
        }
        const thickness=handleFamily&&part.handleKey?frontThickness(c,part):18;
        const glazed=displayCase&&['door','flap'].includes(part.kind);
        if(glazed)displayCase.door(finishSlab,from,to,bottom,top,length,thickness);
        else if(A.opening(c)==='mill'&&part.handleKey&&!part.handleExcluded)
          milledFace(panel,top-bottom,0,thickness,fill,part,cut,corner?inside:p.mirrored);
        else finishSlab(from,to,bottom,top,0,thickness,/hob/.test(part.kind)?graphite:fill);
        if(!paint&&!glazed&&!/hob/.test(part.kind))decor?.face(start,finishSlab,c,part.color||c.frontColor,part.w*length,part.h*height);
        if(!paint&&!glazed&&details&&details.grained(part.color||c.frontColor))details.marks.push({start,end:mesh.length,grain:[(b.x-a.x)/length,0,(b.y-a.y)/length]});
        if(handleFamily&&part.handleKey)purchasedHandle(
          scaledFront(finishSlab,x,x+part.w,high-(part.y+part.h)*height,high-part.y*height),
          part,H.resolve(c,part,handleLayout),corner?inside:p.mirrored,thickness,thickness);
        else if(!handleFamily&&part.kind!=='fixed')hardware(panel,c,part.kind,p.mirrored,thickness,cabinetStyle);
        const travel=isDrawer?E.drawerBox(finishSlab,boxParts,drawerView):depth;
        register(travel,builtInFridge?{depth:thickness}:undefined);
      }
    }
  }
  function fixtures(mesh,wall,section,appearance){
    const height=section.elevation+section.height;
    for(const [kind,item] of Object.entries(section.fixtures||{})){
      if(!E.onCounter(kind))continue;
      const {along,inset,width,depth}=item;
      const left=section.along+along,back=section.inset+inset;
      E.horizontal((points,low,high,tint)=>prism(mesh,points,low,high,tint),
        (x,y)=>FC.drawingGeometry.toPlan(wall,left+x,back+y),
        {kind,width,depth,base:height,style:appearance[FC.cabinetAppearance.applianceKey(kind)]});
    }
  }
  function setFronts(mesh,room,walls,items,color,details,ranges){
    const G=FC.drawingGeometry, suppressed=new Set();
    for(const wall of walls){
      for(const {members,fronts,left,top,height} of FC.drawingCanvas.sharedFronts(room,items.filter(item=>item.wall.id===wall.id),wall)){
        const width=fronts.reduce((sum,front)=>sum+Math.round(front.width*10),0);
        const depth=Math.max(...members.map(({p,dimensions})=>p.inset+dimensions.depth));
        const edge=[G.toPlan(wall,left+width,depth),G.toPlan(wall,left,depth)];
        const slab=frontVolume(mesh,edge), high=wall.height-top;
        let x=0;
        const H=FC.cabinetHandles, c=members[0].cabinet, family=H?.series(c.openingSystem);
        const panels=H?.sharedPanels(fronts,height,high)||[],item=members[0],start=mesh.length;
        for(const [index,front] of fronts.entries()){
          const w=Math.round(front.width*10), thickness=family?frontThickness(c,front):18,from=mesh.length;
          const paint=FC.lacquerPalette?.paint(c,front);
          const fill=paint?FC.lacquerPalette.channels(paint).map(n=>n/255):color(front.color,[.85,.88,.86]);
          if(FC.frontServices?.isMill(c)&&panels[index]){
            const panel=scaledFront(slab,(x+1)/width,(x+w-1)/width,high-height+1,high-1);
            milledFace(panel,height-2,0,thickness,fill,panels[index],family==='ukw'?H.resolve(c,panels[index],H.get(room,c)):null,false);
          }else slab((x+1)/width,(x+w-1)/width,high-height+1,high-1,0,thickness,fill);
          if(!paint)details?.decor?.face(from,slab,c,front.color||c.frontColor,w,height);
          if(family)purchasedHandle(scaledFront(slab,x/width,(x+w)/width,high-height,high),panels[index],
            H.resolve(c,panels[index],H.get(room,c)),false,thickness,thickness);
          if(details&&panels[index])details.record(item,panels[index],from,mesh.length,slab,x/width,(x+w)/width,high-height,high,depth);
          x+=w;
        }
        ranges?.push({item,start,end:mesh.length});
        for(const member of members)suppressed.add(member);
      }
    }
    return suppressed;
  }
  function build({walls,items,obstacles,room,surfaces,kitchen=true}){
    const mesh=[],G=FC.drawingGeometry,J=FC.drawingCountertopJoints,color=colors();
    const panels=E.hoodPanels(surfaces,room);
    const grainCache=new Map(),details={panels,decor:FC.drawing3dBoards?.recorder(mesh),marks:[],motions:[],stationary:[],record(item,part,start,end,slab,from,to,bottom,top,depth,hinge,assembly){
      let axis=hinge?.axis||FC.cabinetHandles?.movement(item.cabinet,part,room,item.p.mirrored)?.axis;
      if(!axis)return;
      if(item.shape?.fronts.length===2&&item.cabinet.subType==='narozna_l'){
        const [first,second]=item.shape.fronts,elbow=first.find(p=>second.some(q=>p.x===q.x&&p.y===q.y));
        if(elbow){const p=slab.point(from,0),q=slab.point(to,0);
          axis=Math.hypot(p.x-elbow.x,p.y-elbow.y)>Math.hypot(q.x-elbow.x,q.y-elbow.y)?'left':'right';}
      }
      if(assembly&&item.cabinet.details?.kitchen?.channel&&part.kind==='door'){
        axis='slide';depth=Math.min(depth-20,...assembly.insideBoxes.map(r=>r.travel));
      }
      const a=axis==='right'?to:from,b=a===from?to:from;
      const at=hinge?.depth||0;
      if(assembly&&part.kind==='cargo'){
        const spec=FC.hardwareCargoCatalog?.specs?.find(s=>s.model===item.cabinet.details?.cargoModel&&s.width===Math.round(item.cabinet.width*10));
        if(spec)depth=Math.min(depth,spec.depth);
      }
      this.motions.push({item,start,end,hitStart:hinge?.hitStart,assembly,origin:slab.point(a,at),far:slab.point(b,at),outside:slab.point(a,at+1),
        bottom,top,axis,travel:axis==='slide'?depth:0,pivotHeight:hinge?.height});
    },grained(name){
      if(!grainCache.has(name))grainCache.set(name,FC.catalogSelectors?.findSheetMaterial?.(name)?.hasGrain===true);
      return grainCache.get(name);
    }};
    const appearance=FC.cabinetAppearance.read();
    const mapped=J.resolveAll(surfaces,walls), supports=new Map(walls.map(wall=>[wall.id,wall])), fixturesBlocking=[];
    const wallMeshes=walls.map(wall=>wallMesh(wall,obstacles.filter(item=>item.wall.id===wall.id).map(item=>item.o)));
    const cabinetRanges=[],suppressed=setFronts(mesh,room,walls,items,color,details,cabinetRanges);
    for(const item of items){
      const start=mesh.length;
      cabinet(mesh,item,room,color,appearance,suppressed.has(item),kitchen,details);
      cabinetRanges.push({item,start,end:mesh.length});
    }
    for(const surface of surfaces){
      const material=FC.drawingMaterials.material(surface,room);
      const countertop=surface.kind==='countertop',side=surface.kind==='closing-side';
      const tint=color(material?.name,countertop?[.70,.52,.33]:surface.kind==='led'?[.94,.84,.57]:[.76,.81,.79]);
      const rackPlan=FC.rackPanels?.project(surface,room);
      for(const section of rackPlan?.sections??mapped.get(surface.id).pieces.flatMap(row=>FC.drawingSurfaces.pieces(surface,row))){
        const wall=supports.get(section.wallId);
        if(!wall)continue;
        const {along,inset,length,depth,elevation,height}=section;
        const cross=side||section.returnSide;
        const outline=countertop?J.contour(section,wall):wallBox(wall,along,along+(cross?depth:length),inset,inset+(cross?length:depth));
        if(countertop||side)fixturesBlocking.push({label:countertop?'blat':'bok zamykający',low:elevation,high:elevation+height,
          box:{left:Math.min(...outline.map(p=>p.x)),right:Math.max(...outline.map(p=>p.x)),top:Math.min(...outline.map(p=>p.y)),bottom:Math.max(...outline.map(p=>p.y))}});
        const start=mesh.length;
        if(surface.kind==='led'&&surface.plane!=='vertical'){
          E.ledPanel(mesh,prism,wallBox,wall,section,tint,room);
        }else prism(mesh,outline,elevation,elevation+height,tint);
        const flat=FC.drawingSurfaces.horizontal(surface);
        details.decor?.surface(start,wall,cross||section.stripDepth||section.basePiece?'closing-side':surface.kind,material,flat);
        if(material?.hasGrain)details.marks.push({start,end:mesh.length,grain:flat||cross?[-wall.dy,0,wall.dx]:[wall.dx,0,wall.dy]});
        if(section.rackPart==='rear')prism(mesh,wallBox(wall,along,along+length,inset,inset+16),
          elevation+height,elevation+height+100,[.78,.78,.78]);
        if(surface.kind==='led'&&(!rackPlan||rackPlan.lights.includes(section)))E.panelLight(mesh,prism,wallBox,wall,surface,section,details.marks);
      }
      for(const light of rackPlan?.lights||[])if(light.rackPart==='frame'){
        const wall=supports.get(light.wallId);
        if(wall)E.panelLight(mesh,prism,wallBox,wall,surface,light,details.marks);
      }
      if(countertop)for(const section of surface.sections){
        const wall=supports.get(section.wallId);
        if(wall)fixtures(mesh,wall,section,appearance);
      }
    }
    const contentsEnd=mesh.length;
    for(const {o,wall} of obstacles.filter(item=>item.o.depth))
      prism(mesh,wallBox(wall,o.along,o.along+o.width,6,Math.max(18,o.depth)),o.elevation,o.elevation+o.height,[.90,.92,.93]);
    const points=walls.flatMap(wall=>[G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0)]);
    const axis=(values,minSpan)=>{
      const low=Math.min(...values),high=Math.max(...values),mid=(low+high)/2,half=Math.max(minSpan,high-low)/2;
      return [mid-half,mid+half];
    };
    const extent=(component,axisName)=>points.map(p=>p[axisName]).concat(mesh.filter((_,i)=>i%6===component));
    const [left,right]=axis(extent(0,'x'),900),[near,far]=axis(extent(2,'y'),900);
    const height=Math.max(900,...walls.map(w=>w.height),...items.map(({p,dimensions})=>p.elevation+dimensions.height));
    prism(mesh,rect(left-140,near-140,right+140,far+140),-32,-5,[.78,.82,.81]);
    return {mesh,wallMeshes,contentsEnd,cabinetRanges,boards:details.decor?.boards,textureRoom:room,marks:details.marks,motions:details.motions,stationary:details.stationary,fixturesBlocking,height,center:[(left+right)/2,height*.42,(near+far)/2],
      floor:[left-140,near-140,right+140,far+140],span:Math.hypot(right-left,height,far-near)};
  }
  function sampleSetLayout({preset,opening,handleLayout}){
    const G=FC.drawingGeometry,depth=560;
    const params={w:60,w1:60,w2:60,hB:82,hM:55,hTop:38};
    const width=preset==='A'?1200:600, high=(params.hB+params.hTop+(preset==='D'?params.hM:0))*10;
    const set={id:'preview-set',presetId:preset,number:1,params,frontCount:2};
    const room={sets:[set],settings:{legHeight:10}};
    room.fronts=FC.frontHardware.deriveSetFrontsFromRecord(room,set.id);
    if(handleLayout)room.drawing2d={handleLayouts:{[set.id]:handleLayout}};
    const [wall]=G.walls({walls:[{id:1,length:width,height:high}]});
    const positions=[[0,0,preset==='A'?params.w1:params.w,params.hB,'stojąca']];
    if(preset==='A')positions.push([600,0,params.w2,params.hB,'stojąca']);
    if(preset==='D')positions.push([0,820,params.w,params.hM,'moduł']);
    positions.push([0,high-params.hTop*10,width/10,params.hTop,'moduł']);
    const items=positions.map(([along,elevation,w,height,type],index)=>{
      const c={id:'preview-'+index,setId:set.id,type,subType:'standardowa',width:w,height,depth:depth/10,frontCount:0,openingSystem:opening};
      const dimensions=G.size(c,0,room),p={along,elevation,inset:0,rotation:0,wallId:1};
      return {p,dimensions,box:G.planBox(wall,p,dimensions),wall,cabinet:c};
    });
    return {room,wall,items,width,high,depth};
  }
  function sampleSet(options){
    const {room,wall,items,width,high,depth}=sampleSetLayout(options);
    const mesh=[],color=colors(),{appearance}=options;
    const hidden=setFronts(mesh,room,[wall],items,color);
    for(const item of items)cabinet(mesh,item,room,color,appearance,hidden.has(item));
    return {mesh,wallMeshes:[],center:[width/2,high/2,depth/2],span:Math.hypot(width,high,depth)};
  }
  function sampleSetElevation(options){
    const {room,wall,items,width,high}=sampleSetLayout(options);
    const stage=root.document.createElement('div');
    return FC.drawingCanvas.paint(stage,{room,wall,walls:[wall],items,obstacles:[],surfaces:[],warnings:new Map(),mode:'outline',zoom:100})
      ||root.document.createTextNode(width+' × '+high+' mm');
  }
  function sample({cabinet:c,equipment,kind,preset,appearance,handleLayout,opening}){
    if(preset)return sampleSet({preset,appearance,handleLayout,opening});
    const mesh=[], G=FC.drawingGeometry, A=FC.cabinetAppearance, room={settings:{legHeight:10,bottomHeight:82}};
    if(handleLayout&&c)room.drawing2d={handleLayouts:{[FC.cabinetHandles.owner(c)]:handleLayout}};
    if(equipment){
      const dims=A.equipmentDimensions(equipment,appearance);
      const width=dims.width?.mm||600;
      const dimension=equipment==='warming-drawer'?140:Math.round(width*A.appliances[equipment].aspect);
      const style=appearance[A.applianceKey(equipment)];
      if(E.onCounter(equipment)){
        const depth=dims.depth.mm;
        E.horizontal((points,low,high,tint)=>prism(mesh,points,low,high,tint),(x,y)=>({x,y}),
          {kind:equipment,width,depth,base:0,style});
        return {mesh,wallMeshes:[],center:[width/2,equipment==='sink'?65:12,depth/2],span:Math.hypot(width,depth)};
      }
      const depth=dims.depth.mm;
      const slab=frontVolume(mesh,[{x:width,y:depth},{x:0,y:depth}]);
      if(!equipment.includes('hood'))prism(mesh,rect(0,0,width,depth),0,dimension,finishes(style).body);
      E.vertical(scaledFront(slab,0,1,0,dimension),equipment,style,depth);
      return {mesh,wallMeshes:[],center:[width/2,dimension/2,depth*.69],span:Math.hypot(width,dimension,depth)};
    }
    if(kind&&kind!=='built-in-fridge')c={...c,depth:A.equipmentDepth(c,kind,appearance)/10};
    const [wall]=G.walls({walls:[{id:1,length:Math.round(c.width*10),height:Math.round(c.height*10)}]});
    const dimensions=G.size(c,0,room);
    const p={wallId:1,along:0,inset:0,rotation:0,elevation:dimensions.floorOffset};
    const box=G.planBox(wall,p,dimensions),shape=G.planShape(wall,p,dimensions);
    const marks=[];
    cabinet(mesh,{cabinet:c,wall,p,dimensions,box,shape},room,colors(),appearance,false,true,{marks,grained:()=>false,record(){}});
    const high=p.elevation+dimensions.height;
    return {mesh,marks,wallMeshes:[],center:[(box.left+box.right)/2,high/2,(box.top+box.bottom)/2],
      span:Math.hypot(box.right-box.left,high,box.bottom-box.top)};
  }
  function studioSample(model,selected){
    const mesh=[],ranges=[],{x,y,z}=FC.studioFurniture.bounds(model);
    E.studioMesh(push,mesh,model,(a,b,c)=>[a,c,-b],colors(),selected,ranges);
    return {mesh,ranges,wallMeshes:[],center:[(x||0)/2,(z||0)/2,-(y||0)/2],span:Math.hypot(x||1,y||1,z||1)};
  }
  FC.drawing3dScene={build,sample,triangles,sampleSetElevation,studioSample};
})(window);
