(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const groupCache=new WeakMap(),layoutCache=new WeakMap();
  function hinges(row,room){
    const c=row.item.cabinet,a=row.assembly,d=c.details||{},k=d.kitchen||{};
    if(!groupCache.has(row)){
      // The costing helper normalizes stale overrides. Only give it a detached cabinet.
      const api=FC.cabinetHardwareRequirements;
      const requirements=api?.getHingeRequirementsWithQty?.(room,structuredClone(c))||[];
      // Cut lists start with the lower front. The 3D view starts at the top.
      const index=Math.max(0,Number(a.key?.split('-').at(-1)||1)-1);
      const fridge=a.kind==='built-in-fridge',pair=!fridge&&c.frontCount===2;
      const i=fridge&&Number(d.fridgeFrontCount||2)===2?1-index:index;
      const list=[];
      for(const r of requirements){
        if(r.kind!=='hinge'||(r.doorIndex!=null&&i!==r.doorIndex))continue;
        const params=r.technicalParams||{};
        const qty=Number(r.qty);
        if(!Number.isSafeInteger(qty)||qty<1||qty>64)continue;
        const count=pair&&r.doorIndex==null?Math.floor((qty+1-i)/2):qty;
        const black=/czarn|ony[xk]|obsydian/i.test([r.label,params.kolor?.value,params.wykonczenie?.value].join(' '))||
          !!(k.straight&&d.layoutExtra?.kind==='glass');
        for(let n=0;n<count;n++)list.push({
          straight:!!r.kitchenStraight||params.forma_prowadnika?.value==='prosty',
          black,gtv:/gtv/i.test(r.kitchenProducer||r.label),
          plain:params.hamulec?.value===false||/plain/.test(r.typeId)
        });
      }
      groupCache.set(row,list);
    }
    return groupCache.get(row);
  }
  function drawer(g,box,model,z,{cutlery,sorter,top,inner=false,linked=false}={}){
    const {dark,steel,pearl,titanium,ink,nickel}=FC.fittingShapes.palette;
    const {left,right,front,rear,bottom,sideT}=box,high=Math.min(box.top,top||box.top);
    const length=front-rear,paint=model==='legrabox'?dark:model==='merivobox'?titanium:pearl;
    if(length<40||right-left<36||high-bottom<8)return;
    const moving=g.shift(0,0,z);
    if(box.system){
      FC.fittingModels.runners(g.shift(0,0,front),left+5,right-5,z,length,bottom-25);
      for(const side of [-1,1]){
        const face=moving.group(([x,y,d])=>[(side<0?left:right)-x*side,y,d]);
        const h=high-bottom,cap=model==='legrabox'?9:model==='merivobox'?17:14;
        face.box(-1,sideT+1,bottom-9,high+.3,rear,front,paint);
        face.box(-1,cap,high,high+2,rear,front,nickel);
        face.box(-1.6,0,bottom-5,bottom+1,rear,front,ink);
        if(linked)face.box(-1,sideT+3,bottom-8,high,front,3,paint);
        if(h>60){
          const line=high-Math.min(42,h*.34);
          if(model==='merivobox')face.box(-4,0,line,line+11,rear+2,front-3,steel);
          if(model==='axis_pro')face.box(-2,0,high-10,high-5,rear+4,front-6,titanium);
          if(model==='tandembox_antaro'&&h>110){
            face.box(-2,0,bottom+77,high-6,rear,front,dark);
            face.box(-6,0,high-19,high-9,rear,front,nickel);
          }
          face.box(-2.2,-1, bottom+10,bottom+31,front-51,front-10,model==='legrabox'?ink:titanium);
          face.box(-2.8,-2,bottom+18,bottom+21,front-44,front-18,nickel);
        }
      }
      if(inner) moving.box(left,right,bottom-9,Math.min(high,bottom+82),front-4,front+4,paint);
    }
    const l=left+sideT+8,w=right-left-2*(sideT+8);
    if(w<80)return;
    if(cutlery){
      const width=Math.min(w,cutlery.width-70);
      FC.fittingModels.tray(moving.shift(l+(w-width)/2,bottom+1,front-8),width,Math.min(length-32,490),Math.min(45,high-bottom-3));
    }
    if(sorter)FC.fittingModels.bins(moving.shift(l,bottom+1,front-12),w,Math.min(335,top-bottom-40),Math.min(395,length-34));
  }
  function frame(mesh,row){
    const {origin,far,outside,axis,assembly:a}=row;
    const sign=axis==='right'?-1:1,span=a.right-a.left;
    const x=(far.x-origin.x)*sign/span,y=(far.y-origin.y)*sign/span;
    const offset=sign===1?a.left:a.right;
    return FC.fittingShapes.shapes(mesh,([u,h,z])=>[origin.x+(u-offset)*x+(outside.x-origin.x)*z,h,
      origin.y+(u-offset)*y+(outside.y-origin.y)*z]);
  }
  // An old project may specify a layout with no approved matching SKU at this depth.
  // Show only its occupied space. Never substitute another product or add a cut part.
  function envelopes(body,row,room,w,h,depth,z){
    if(!layoutCache.has(row))layoutCache.set(row,FC.cabinetInnerDrawers?.layout(room,structuredClone(row.item.cabinet)));
    const layout=layoutCache.get(row);
    if(!layout?.ok)return;
    const shell=body.shift(0,0,z),{titanium,lining}=FC.fittingShapes.palette;
    for(const {bottomMm,heightMm} of layout.fronts.slice(row.assembly.insideBoxes.length)){
      const y=18+bottomMm,top=Math.min(y+heightMm*.55,h-20),rear=30-depth;
      shell.box(32,w-32,y,y+12,rear,-3,lining);
      for(const x of [32,w-44])shell.box(x,x+12,y+12,top,rear,-3,titanium);
      shell.box(44,w-44,y+12,top,rear,rear+12,titanium);
    }
  }
  function draw(mesh,row,room,t,first,info){
    const a=row.assembly;
    if(!a||t<=0||!['door','built-in-fridge','drawer','flap','cargo'].includes(a.kind))return;
    const c=row.item.cabinet,d=c.details||{},k=d.kitchen||{},extra=d.layoutExtra;
    const M=FC.fittingModels,g=frame(mesh,row),w=a.length,h=a.high-a.low,depth=a.depth;
    const body=g.shift(0,a.low,-3),angle=t*Math.PI/2,z=t*row.travel;
    if(!(w>70&&h>70&&depth>80))return;
    if((a.kind==='door'||a.kind==='built-in-fridge')&&!k.channel){
      const list=hinges(row,room),isRight=row.axis==='right';
      const min=Math.max(row.bottom,a.low),max=Math.min(a.high,row.top),at=Math.min(98,(max-min)*.24);
      list.forEach(({straight,black,gtv,plain},i)=>{
        const level=min+at+(max-min-2*at)*(list.length===1?.5:i/(list.length-1));
        const hinge=g.group(([x,y,z])=>[isRight?a.right-x:a.left+x,y+level,z]);
        M.hinge(hinge,angle,straight,black,gtv,plain);
      });
    }
    if(a.kind==='flap'&&row.axis==='top'&&(d.flapKind||c.subType==='uchylne')){
      const single=FC.frontHardware?.getBlumAventosInfo?.(c,room)?.liftQty===1;
      M.lift(g.shift(a.left,row.top,0),a.right-a.left,row.top-row.bottom,depth,t,single);
    }
    if(a.kind==='drawer'&&a.box){
      drawer(g,a.box,d.drawerModel,z,{top:row.top,cutlery:k.cutlery&&a.key==='drawer-1'&&FC.hardwareCatalogSeeds.cutleryForWidth(c.width),sorter:extra?.kind==='sorter'});
    }
    if(!first)return;
    if(k.channel&&a.insideBoxes.length<Number(d.innerDrawerCount)){
      info.approximate=true;
      envelopes(body,row,room,w,h,depth,z);
    }
    for(const inner of a.insideBoxes){
      if(inner.box)drawer(g.shift(0,0,-3),inner.box,d.innerDrawerModel,k.channel?z:0,{inner:!k.channel,linked:k.channel});
    }
    if(a.kind==='cargo')M.cargo(body,w,h,Math.min(depth-32,row.travel),z,d.cargoModel||'');
    if(k.servo)M.servo(body,w,h,depth-22,t);
    if(extra?.kind==='sorter'&&d.sinkFront!=='szuflada')
      M.bins(body.shift(32,19,-22),w-64,Math.min(h-92,325),Math.min(depth-54,380));
    if(extra?.kind==='rack'){
      const rack=FC.dishRack?.is(c)&&FC.dishRack.selected(c);
      if(rack){
        const tint=FC.dishRack.tint(rack);
        M.rack(body.shift(24,2,-23),w-48,rack.depth-45,tint,false);
        if(rack.levels===2)M.rack(body.shift(24,FC.dishRack.second-24,-7),w-48,225,tint,rack.series!=='white');
      }else{
        M.rack(body.shift(21,25,-20),w-42,depth-50);
        if(/_rack2(?:_nomet)?$/.test(extra.item))M.rack(body.shift(21,h*.51,-20),w-42,depth-50);
      }
    }
    const corner=d.cornerOption||extra?.kind;
    if(c.subType==='rogowa_slepa'&&['nerka','magic_corner'].includes(corner)){
      const flip=a.left<w-a.right;
      M.corner(body.group(([x,y,z])=>[flip?a.right-x:a.left+x,y,z]),corner,a.right-a.left,h,depth,t);
    }
  }
  function build(scene,opened,room){
    const mesh=[],hits=[],seen=new Set(),info={mesh,hits};
    for(const [index,t] of opened){
      const row=scene.motions[index],start=mesh.length;
      try{
        draw(mesh,row,room,t,!seen.has(row.item),info);
      }catch{
        mesh.length=start;
        info.unavailable=true;
      }
      if(t>0)seen.add(row.item);
      if(mesh.length>start)hits.push({start,end:mesh.length,item:row.item,offset:row.start});
    }
    return info;
  }
  FC.drawing3dFittings={build,drawer};
})(window);
