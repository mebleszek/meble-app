(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const steel=[.67,.71,.73], graphite=[.29,.34,.37], glass=[.15,.22,.26];
  const dark=[.16,.19,.20], silver=[.79,.82,.83], display=[.64,.85,.85];
  const palette={steel,graphite,glass,dark,silver,display};
  const finishes=style=>style==='contrast'?{body:graphite,front:[.38,.43,.46]}:{body:steel,front:silver};
  const onCounter=kind=>kind==='sink'||kind==='hob'||kind==='gas-hob';
  const round=(x,y,rx,ry,segments=16)=>Array.from({length:segments},(_,i)=>{
    const angle=i*Math.PI*2/segments;
    return [x+rx*Math.cos(angle),y+ry*Math.sin(angle)];
  });

  // Geometry is closed at rest. The callback marks the first moving triangle, after the fixed shell.
  function vertical(slab,kind,style,depth,move){
    const metal=finishes(style).front;
    if(kind==='hood'||kind==='under-hood'){
      const drawer=kind==='hood';
      const factor=Math.min(1,(drawer?40:5)/slab.height);
      slab(.10,.90,factor,1,-depth+4,-28,graphite);
      hood(slab,drawer,depth,factor,move);
      return;
    }
    if(kind==='hood-chimney'||kind==='hood-island'){
      const island=kind==='hood-island',rear=-depth,ductRear=island?rear*.66:rear;
      slab(.32,.68,.20,1,ductRear,ductRear+Math.min(235,depth*.54),metal);
      if(!island)slab(.14,.86,.21,.34,rear,-depth*.36,metal);
      else slab(.035,.965,.245,.31,rear+35,-35,steel);
      slab(.015,.985,.10,.24,rear,0,metal);
      for(const [left,right] of [[.06,.47],[.53,.94]]){
        slab(left,right,.035,.10,rear*.88,-depth*.19,graphite);
        for(let i=1;i<=5;i++){
          const z=rear*(.88-.69*i/6);
          slab(left+.015,right-.015,.028,.034,z,z+2,steel);
        }
      }
      for(const x of [.12,.78])slab(x,x+.09,.025,.102,-depth*.16,-depth*.09,[.97,.91,.75]);
      for(const x of [.68,.73,.78,.83])slab(x,x+.025,.12,.19,0,2,graphite);
      return;
    }
    if(kind==='tall'||kind==='compact'||kind==='microwave'){
      const microwave=kind==='microwave';
      const left=.06,right=microwave?.68:.94,b=.07,t=microwave?.91:.75;
      const back=Math.min(-6,12-depth);
      slab(.035,.965,.02,.98,back,back+4,dark);
      for(const [l,r,lo,hi] of [[0,left,0,1],[right,1,0,1],[left,right,0,b],[left,right,t,1]])
        slab(l,r,lo,hi,back,6,dark);
      for(const y of microwave?[.12]:[.19,.41]){
        slab(left,right,y,y+.01,back+5,-30,graphite);
        slab(left,right,y,y+.012,-32,-28,steel);
      }
      if(microwave){
        slab(.77,.98,.04,.96,6,9,graphite);
        slab(.80,.95,.75,.88,9,10,display);
        slab.disk(.876,.50,.042,.062,12,metal,24);
        for(const y of [.23,.34,.64])slab(.83,.92,y,y+.034,9,11,metal);
        move?.('left',.025,.73,.045,.952,9);
        slab(.025,.73,.045,.952,6,9,metal);
        slab(.06,.68,.113,.895,9,12,glass);
        slab(.09,.64,.17,.81,12,13,[.22,.30,.34]);
        slab(.666,.708,.30,.68,13,27,metal);
      }else{
        slab(.02,.98,.80,.98,6,9,metal);
        slab(.38,.62,.847,.931,9,10,display);
        for(const x of [.145,.855]){
          slab.disk(x,.89,.053,.054,12,graphite,24);
          slab(x-.004,x+.004,.894,.928,12,13,metal);
        }
        move?.('bottom',.033,.967,.044,.783,9);
        slab(.033,.967,.044,.783,6,9,graphite);
        slab(.083,.917,.097,.655,9,11,glass);
        slab(.125,.875,.135,.578,11,12,[.23,.31,.35]);
        for(const x of [.16,.79])slab(x,x+.05,.71,.752,9,24,metal);
        slab(.11,.89,.71,.752,24,31,metal);
      }
      return;
    }
    if(kind==='washer'||kind==='dryer'){
      const dryer=kind==='dryer';
      slab(.01,.99,.02,.99,0,6,metal);
      slab(.02,.98,.79,.98,6,8,graphite);
      slab(.055,.34,.82,.955,8,10,dryer?steel:silver);
      slab(.09,.30,.84,.86,10,11,dark);
      slab.disk(.48,.88,.054,.04,11,metal,24);
      slab(.67,.92,.85,.93,8,10,display);
      if(dryer){
        slab(.59,.93,.055,.15,6,8,graphite);
        for(const y of [.074,.095,.116])slab(.62,.90,y,y+.009,8,9,steel);
      }else{
        slab(.79,.94,.045,.152,6,8,graphite);
        slab(.80,.93,.052,.144,8,9,metal);
      }
      slab.disk(.50,.45,.31,.23,7,graphite,32);
      slab.disk(.50,.45,.263,.20,8,dark,32);
      slab.disk(.50,.45,.207,.158,9,glass,32);
      move?.('left',.17,.83,.203,.697,12);
      slab.rim(.50,.45,.33,.247,10,32,graphite);
      slab.disk(.50,.45,.304,.227,33,steel,32);
      slab.disk(.50,.45,.26,.194,34,glass,32);
      slab.disk(.48,.46,.217,.162,35,[.20,.28,.31],32);
      slab(.70,.768,.421,.472,34,41,metal);
    }else if(kind==='coffee-machine'||kind==='warming-drawer'){
      const coffee=kind==='coffee-machine',rear=-depth*.8;
      slab(0,1,0,1,0,1,dark);
      move?.('slide',.01,.99,.02,.99,0,depth*.72);
      if(coffee){
        slab(.04,.96,.05,.95,rear,2,graphite);
        slab(.01,.99,.02,.99,2,6,metal);
        slab(.02,.98,.69,.985,6,8,graphite);
        slab(.36,.64,.78,.89,8,10,display);
        slab(.20,.80,.14,.67,6,8,dark);
        slab(.22,.26,.19,.64,8,25,steel);
        slab(.74,.78,.19,.64,8,25,steel);
        slab(.40,.60,.53,.64,8,31,graphite);
        for(const x of [.44,.54])slab(x,x+.032,.48,.54,20,31,metal);
        slab(.18,.82,.13,.18,8,41,graphite);
        for(const x of [.26,.37,.48,.59,.70])slab(x,x+.025,.18,.20,41,42,metal);
      }else{
        slab(.04,.96,.12,.18,rear,2,steel);
        for(const l of [.04,.94])slab(l,l+.02,.18,.82,rear,2,graphite);
        slab(.06,.94,.18,.82,rear,rear+8,graphite);
        slab(.01,.99,.06,.94,2,12,graphite);
        slab(.02,.98,.08,.80,12,16,metal);
        slab(.03,.97,.85,.925,12,14,metal);
        slab(.16,.84,.78,.82,13,16,dark);
      }
    }
  }

  // Distances into the unit are negative. The front at z = 0 is flush with the furniture.
  function hood(slab,drawer,depth,factor,move){
    const black=[.071,.078,.09],trim=[.24,.26,.28],warm=[1,.94,.79];
    const box=(l,r,b,t,z,Z,tint)=>slab(l,r,b*factor,t*factor,z,Z,tint);
    const filter=(front,back,b,h)=>{
      box(.045,.955,b,b+h,back,front,trim);
      box(.065,.935,b-.1*h,b+.03*h,back+3,front-3,dark);
      for(let i=1;i<=14;i++){
        const d=back+(front-back)*i/15;
        box(.07,.93,b-.14*h,b-.08*h,d,d+1,graphite);
      }
      box(.842,.905,b-.20*h,b,back+6,front-6,black);
    };
    if(!drawer){
      box(0,1,.28,1,-depth,0,black);
      filter(-depth*.09,-depth*.74,.095,.20);
      box(.34,.66,.03,.29,-depth*.91,-depth*.83,warm);
      for(let i=0;i<5;i++){
        const z=depth*(.18+i*.105);
        box(.962,.984,0,.33,-z-4,-z+4,steel);
      }
      return;
    }
    box(.012,.988,.32,1,-depth,-19,black);
    filter(-30,-depth*.79,.21,.12);
    box(.13,.87,.16,.34,-depth*.96,-depth*.87,warm);
    const travel=Math.min(245,depth*.75);
    move?.('slide',0,1,0,factor,0,travel);
    box(.017,.983,.055,.16,-travel-18,-16,black);
    filter(-28,-travel-12,.024,.035);
    box(0,1,0,1,-16,-.3,black);
    box(.014,.986,.88,.95,-.6,0,trim);
    for(const x of [.61,.65,.69,.73,.77])box(x,x+.009,.44,.53,-.7,0,silver);
  }

  function hoodPanels(surfaces,room){
    const covered=new Map();
    for(const surface of surfaces){
      if(surface.kind!=='led'||surface.plane==='vertical')continue;
      for(const row of surface.sections)for(const cut of FC.drawingSurfaces.hoodCutouts?.(room,row)||[])
        covered.set(cut.cabinetId,row.height);
    }
    return covered;
  }
  function hoodMount(cab,p,depth,low,high,appearance,panels){
    if(cab.subType!=='okap')return null;
    const A=FC.cabinetAppearance,drawer=A.variant(cab)==='z_szufladka';
    const seat=FC.drawingSurfaces?.hoodSeat?.(cab,p,appearance);
    const width=Number(cab.width)*10,span=seat?.width??width*.9;
    const reach=seat?.depth??A.equipmentDepth(cab,drawer?'hood':'under-hood',appearance);
    const h=Math.min(high-low-1,Math.max(1,(Number(cab.details?.hoodDrawerHeightCm)||A.hoodDrawerDefault)*10));
    const base=drawer?low+h:low,under=low-(panels?.get(cab.id)||0);
    const from=seat?(seat.along-p.along)/width:(width-span)/2/width;
    return {drawer,base,from,to:from+span/width,
      bottom:drawer?low:under-5,top:drawer?base:under,depth:reach,offset:(seat?.inset??p.inset)-p.inset+reach-depth};
  }
  function ledPanel(mesh,prism,wallBox,wall,section,tint,room){
    const {along,length,inset,depth,elevation,height}=section;
    let strips=[[along,along+length,inset,inset+depth]];
    for(const cut of FC.drawingSurfaces.hoodCutouts?.(room,section)||[]){
      strips=strips.flatMap(([l,r,b,t])=>{
        const x=Math.max(l,cut.along),y=Math.min(r,cut.along+cut.width);
        const z=Math.max(b,cut.inset),w=Math.min(t,cut.inset+cut.depth);
        if(x>=y||z>=w)return [[l,r,b,t]];
        return [[l,x,b,t],[y,r,b,t],[x,y,b,z],[x,y,w,t]].filter(([a,b,c,d])=>a<b&&c<d);
      });
    }
    for(const strip of strips)prism(mesh,wallBox(wall,...strip),elevation,elevation+height,tint);
  }
  function device({mesh,item,part,slab,scaledFront,mount,from,to,bottom,top,appearance,details,lip}){
    const {kind}=part,A=FC.cabinetAppearance;
    const mirror=!!item.p.mirrored,hitStart=mesh.length;
    let movement,offset=0;
    if(mount){
      ({from,to,bottom,top}=mount);
      offset=mount.drawer?lip:mount.offset;
      if(!mount.drawer&&top<mount.base)slab(from,to,top,mount.base,offset-mount.depth,offset,dark);
    }
    function move(axis,l,r,b,t,pivot,travel=0){
      const u=x=>from+x*(to-from),v=y=>bottom+y*(top-bottom);
      movement={axis:mirror&&axis==='left'?'right':axis,l:u(mirror?1-r:l),r:u(mirror?1-l:r),
        b:v(b),t:v(t),start:mesh.length,depth:pivot+offset,travel};
    }
    const panel=scaledFront(slab,from,to,bottom,top,mirror,offset);
    if(mount)hood(panel,mount.drawer,mount.depth+(mount.drawer?lip:0),1,move);
    else vertical(panel,kind,appearance[A.applianceKey(kind)],A.equipmentDepth(item.cabinet,kind,appearance),move);
    if(movement){
      const {axis,l,r,b,t,start,depth,travel}=movement;
      details?.record(item,part,start,mesh.length,slab,l,r,b,t,travel,{axis,depth,hitStart},{kind});
    }else if(mount)details?.stationary?.push({item,start:hitStart,end:mesh.length});
  }
  function horizontal(prism,toPlan,{kind,width,depth,base,style}){
    const panel=(points,lo,hi,color)=>prism(points.map(([x,y])=>toPlan(x*width,y*depth)),base+lo,base+hi,color);
    const box=(x,y,w,d,lo,hi,color)=>panel([[x,y],[x+w,y],[x+w,y+d],[x,y+d]],lo,hi,color);
    const ring=(x,y,rx,ry,lo,hi,color)=>panel(round(x,y,rx,ry),lo,hi,color);
    const metal=finishes(style).front;
    if(kind==='sink'){
      // The bowl's interior sits below its rim and above the solid countertop
      // mesh. Its displayed outline follows the saved fixture, not the cutout.
      box(.035,.035,.93,.93,1,3,[.22,.29,.32]);
      for(const [x,y,w,d] of [[.035,.035,.93,.14],[.035,.89,.93,.075],[.035,.175,.075,.715],[.89,.175,.075,.715]])
        box(x,y,w,d,3,14,metal);
      for(const [x,y,w,d] of [[.11,.175,.78,.06],[.11,.832,.78,.058],[.11,.235,.06,.597],[.827,.235,.063,.597]])
        box(x,y,w,d,3,8,[.42,.48,.51]);
      ring(.50,.51,.041,.046,3,4,metal);
      ring(.50,.51,.028,.033,4,5,dark);
      ring(.73,.112,.033,.036,14,18,steel);
      ring(.73,.112,.019,.022,18,150,metal);
      box(.496,.094,.24,.036,141,158,metal);
      ring(.50,.112,.017,.021,131,153,metal);
      return;
    }
    const gas=kind==='gas-hob',tint=gas?metal:glass;
    box(.02,.02,.96,.96,0,5,tint);
    for(const [x,y,r] of [[.26,.24,.116],[.73,.24,.134],[.26,.64,.141],[.73,.64,.102]]){
      const ry=Math.min(.163,r*width/depth);
      ring(x,y,r,ry,5,gas?11:6,gas?dark:graphite);
      ring(x,y,r*.84,ry*.84,gas?11:6,gas?17:7,gas?graphite:tint);
      if(gas){
        box(x-.155,y-.012,.31,.024,16,23,dark);
        box(x-.012,y-.153,.024,.306,16,23,dark);
      }
    }
    if(gas){
      for(const x of [.35,.45,.55,.65]){
        ring(x,.91,.021,.027,5,16,dark);
        box(x-.004,.898,.008,.018,16,17,silver);
      }
    }else{
      box(.39,.90,.22,.012,5,6,display);
    }
  }

  // Keep the glass in the same mesh as its frame for picking and door motion.
  // Only the two translucent triangles are deferred to the glazing pass.
  function displayCase(mesh,cab,marks,mirrored){
    if(cab.details?.layoutExtra?.kind!=='glass')return null;
    const lighting=cab.details.cabinetLed,bodyStart=mesh.length;
    const sides=['left','right'].filter(key=>lighting?.[key]).map(key=>(key==='left')!==!!mirrored);
    function pane(slab,type,points){
      const start=mesh.length;
      for(const index of [0,1,2,2,1,3]){
        const [along,height,depth]=points[index],p=slab.point(along,depth);
        mesh.push(p.x,height,p.y,.74,.87,.91);
      }
      marks.push({start,end:mesh.length,pane:type});
    }
    function door(slab,from,to,bottom,top,length,thickness){
      // Visual aluminium profile, in mm. Only coordinates along the front are fractions.
      const rim=Math.min(20,(to-from)*length/4,(top-bottom)/4),lip=Math.min(2,rim/4);
      const l=from+rim/length,r=to-rim/length,b=bottom+rim,t=top-rim;
      const black=[.10,.115,.125],shine=[.31,.33,.34];
      slab(from,l,bottom,top,0,thickness,black);
      slab(r,to,bottom,top,0,thickness,black);
      slab(l,r,bottom,b,0,thickness,black);
      slab(l,r,t,top,0,thickness,black);
      slab(l-lip/length,l,b,t,thickness,thickness+.25,shine);
      slab(r,r+lip/length,b,t,thickness,thickness+.25,shine);
      slab(l,r,b-lip,b,thickness,thickness+.25,shine);
      slab(l,r,t,t+lip,thickness,thickness+.25,shine);
      const z=thickness-4;
      pane(slab,'door',[[l,b,z],[r,b,z],[l,t,z],[r,t,z]]);
    }
    function shelf(slab,l,r,z,rear){
      if(rear>=-3)return;
      const edge=[.36,.60,.59];
      slab(l,r,z,z+5,-1,0,edge);
      slab(l,r,z+5,z+6,-1,0,[.83,.96,.96]);
      slab(l,r,z,z+6,rear,rear+1,edge);
      pane(slab,'shelf',[[l,z+3,rear],[r,z+3,rear],[l,z+3,0],[r,z+3,0]]);
    }
    function illuminate(slab,width,edge,low,high){
      if(sides.length)marks.push({start:bodyStart,end:mesh.length,low,high,
        lights:sides.map(left=>slab.point(left?edge:1-edge,-38))});
      for(const left of sides){
        const x=left?edge:1-edge,sign=left?1:-1;
        const strip=(w,back,front,color)=>slab(Math.min(x,x+sign*w/width),Math.max(x,x+sign*w/width),low,high,back,front,color);
        strip(.25,-46,-30,silver);
        const start=mesh.length;
        strip(.5,-44,-32,[1,.93,.70]);
        marks.push({start,end:mesh.length,led:true});
      }
    }
    return {door,shelf:cab.details.kitchen?.glassShelves?shelf:null,illuminate};
  }

  function batches(marks,count){
    const solid=[],panes=[];
    let first=0;
    for(const mark of marks||[]){
      if(!mark.pane||mark.end>count*6)continue;
      const begin=mark.start/6;
      if(begin>first)solid.push({first,count:begin-first});
      panes.push({first:begin,count:mark.end/6-begin});
      first=mark.end/6;
    }
    if(first<count)solid.push({first,count:count-first});
    return {solid,panes};
  }

  function casework(slab,cab,room,{width,depth,low,high,tint,drawerOnly,displayCase}){
    const t=Math.min(18,width/4,depth/4,(high-low)/4),edge=t/width;
    const back=FC.cabinetCutlist.backGeometry(cab,room);
    const board=back.ok?back.materialThicknessMm:0;
    const rear=-depth,insideRear=back.ok?-Math.min(depth,back.usableDepthMm):rear;
    const rack=FC.dishRack?.is(cab)&&FC.dishRack.selected(cab),bottom=rack?low:low+t;
    if(!rack)slab(0,1,low,bottom,rear,0,tint,'body.bottom','flat');
    slab(0,1,high-t,high,rear,0,tint,'body.top','flat');
    slab(0,edge,bottom,high-t,rear,0,tint,'body.side.left','side');
    slab(1-edge,1,bottom,high-t,rear,0,tint,'body.side.right','side');
    if(board>0)slab(edge,1-edge,bottom,high-t,insideRear-board,insideRear,tint,'body.back','body-back');
    const shelves=drawerOnly?0:FC.cabinetCutlist.shelfCount(cab);
    const zone=FC.ovenModule?.isModule(cab)?FC.cabinetCutlist.ovenShelfZone(cab):null;
    const base=zone?high-zone.height:rack?low+(rack.levels===2?FC.dishRack.second:26)+75-t:low;
    const shelfT=displayCase?.shelf?6:t;
    const gap=(high-base-2*t-shelves*shelfT)/(shelves+1);
    if(gap>0)for(let i=1;i<=shelves;i++){
      const z=base+t+i*gap+(i-1)*shelfT,rear=insideRear+(zone?.rearGapMm??5);
      if(displayCase?.shelf)displayCase.shelf(slab,edge,1-edge,z,rear);
      else slab(edge,1-edge,z,z+t,rear,0,tint,'body.shelves','flat');
    }
    displayCase?.illuminate(slab,width,edge,low+t,high-t);
  }

  function panelLight(mesh,prism,wallBox,wall,surface,section,marks){
    if(surface.work&&!surface.work.lighting?.enabled)return;
    const {along,length,inset,depth,elevation,height}=section;
    const vertical=surface.plane==='vertical';
    const frame=section.rackPart==='frame';
    const profile=frame?{fits:true,width:10,flange:14,start:2}:FC.drawingSurfaces.profile(vertical?{depth:height}:section,surface.work);
    if(!profile.fits)return;
    const center=(vertical?elevation+height:inset+depth)-profile.start-profile.width/2;
    const band=(half,a,b,tint)=>{
      const box=wallBox(wall,along,along+length,vertical?inset+depth+a:center-half,vertical?inset+depth+b:center+half);
      prism(mesh,box,vertical?center-half:elevation-b,vertical?center+half:elevation-a,tint);
    };
    const face=frame?7-height:1;
    band(profile.flange/2,frame?-height:0,face,[.57,.60,.61]);
    const start=mesh.length;
    band(profile.width/2,face,face+.5,[.97,.94,.86]);
    marks.push({start,end:mesh.length,led:true});
  }

  function drawerGroups(cab,room){
    const groups=new Map();
    for(const row of FC.cabinetCutlist.previewDrawerParts(cab,room)){
      const {source,index,role}=row.drawerAssembly,key=source+':'+index;
      if(!groups.has(key))groups.set(key,{source});
      groups.get(key)[role]=row;
    }
    return Array.from(groups.values()).filter(group=>group.bottom);
  }

  function drawerBox(slab,parts,view){
    const {from,to,low,high,length,depth,tint,floorTint=tint,front=0,railsOnly=false}=view;
    const bottom=parts?.bottom,back=parts?.back,side=parts?.side,cross=parts?.['construction-front'];
    const geometry=bottom?.drawerAssembly.geometry;
    const bottomT=bottom?.materialThicknessMm||10,sideT=side?.materialThicknessMm||10;
    const baseWidth=bottom?bottom.a*10:(to-from)*length-64;
    const width=Math.min((to-from)*length-6,geometry?.outerWidthMm??baseWidth+2*sideT);
    const boxDepth=Math.min(depth-4,bottom?bottom.b*10:depth-28);
    const sideH=Math.min(high-low-4,side?side.b*10:back?back.b*10:high-low-32);
    if(width<=2*sideT||boxDepth<=20||sideH<=bottomT)return depth;
    const mid=(from+to)/2,edge=width/2/length,t=sideT/length;
    const left=mid-edge,right=mid+edge,rear=front-boxDepth,bottomZ=low+(geometry?.bottomRecessMm||0);
    const trim=side?t:0,backT=back?.materialThicknessMm||12;
    const sides=side?tint:steel;
    if(railsOnly){
      if(bottom){
        const rail=5/length,railTop=bottomZ+Math.min(16,sideH);
        slab(left-rail,left,bottomZ,railTop,rear,front,graphite);
        slab(right,right+rail,bottomZ,railTop,rear,front,graphite);
      }
      return;
    }
    view.box={left:left*length,right:right*length,bottom:bottomZ+bottomT,top:low+sideH,front,rear,sideT,system:!side};
    slab(left,right,bottomZ,bottomZ+bottomT,rear,front,floorTint,bottom,'flat');
    slab(left,left+t,low,low+sideH,rear,front,sides,side,'drawer-side');
    slab(right-t,right,low,low+sideH,rear,front,sides,side,'drawer-side');
    slab(left+trim,right-trim,bottomZ+bottomT,Math.min(high,low+(back?back.b*10:sideH)),rear,rear+backT,tint,back,'drawer-back');
    if(cross)slab(left+t,right-t,bottomZ+bottomT,Math.min(high,bottomZ+bottomT+cross.b*10),front-cross.materialThicknessMm,front,tint,cross,'drawer-front');
    return geometry?.lengthMm||boxDepth;
  }

  function dishwasherFrame(slab,{floor,high,kick,rear,setback,tint}){
    const z=floor+kick;
    slab(0,.033,z,high,rear,0,tint);
    slab(.967,1,z,high,rear,0,tint);
    slab(.033,.967,z,z+9,rear,-3,tint);
    slab(.033,.967,high-8,high,rear,0,tint);
    slab(.033,.967,z+9,high-8,rear,rear+5,graphite);
    slab(.028,.972,floor,z,rear,Math.max(rear+1,-setback),dark);
    for(const ratio of [.16,.60]){
      const at=z+(high-z)*ratio;
      slab(.07,.93,at,at+5,rear+16,-19,graphite);
      slab(.07,.93,at+40,at+44,-23,-19,steel);
      for(let i=0;i<11;i++){
        const x=.07+i*.085;
        slab(x,x+.01,at+4,at+43,-23,-19,steel);
      }
    }
  }
  function fridgeInterior(slab,parts,edge,low,high,clear,depth,tint){
    const a=low+clear,b=high-clear,lip=Math.min(24,(b-a)/6),liner=[.91,.94,.96];
    const l=edge+.044,r=1-l;
    slab(edge,l,a,b,-depth,0,tint);
    slab(r,1-edge,a,b,-depth,0,tint);
    slab(l,r,a,a+lip,-depth,0,tint);
    slab(l,r,b-lip,b,-depth,0,tint);
    slab(l,r,a+lip,b-lip,-depth,-depth+lip,liner);
    for(const part of parts){
      const bottom=Math.max(a+lip,high-(part.y+part.h)*(high-low));
      const top=Math.min(b-lip,high-part.y*(high-low));
      const count=Math.max(1,Math.min(7,Math.round((top-bottom)/270)));
      if(part.y>0)slab(l,r,top-12,top,-depth+lip,0,tint);
      for(let i=1;i<count;i++){
        const h=bottom+(top-bottom)*i/count;
        slab(l,r,h,h+6,-depth+lip,-45,liner);
        slab(l,r,h-2,h+8,-46,-38,[.64,.76,.79]);
      }
    }
  }

  function freeFridgeDoor(slab,{from,to,bottom,top,length,metal,mirrored,door}){
    const inset=Math.min(.016,5/length);
    slab(from,to,bottom,top,0,2,graphite);
    slab(from+inset,to-inset,bottom+1,top-1,0,19,metal);
    slab(from,to,bottom+4,top-4,0,13,metal);
    const x=mirrored?.92:.052,grip=FC.cabinetAppearance.freeFridgeGrip(top-bottom,door);
    const thickness=Math.min(.034,20/length),start=bottom+grip.from,end=bottom+grip.to,mount=Math.min(13,(end-start)*.20);
    slab(x,x+thickness,start,start+mount,19,36,graphite);
    slab(x,x+thickness,end-mount,end,19,36,graphite);
    slab(x,x+thickness,start,end,31,40,[.24,.30,.33]);
  }

  function dishwasherDoor(slab,tint,metal,integrated,milled=false,faceDone){
    if(!milled)slab(0,1,0,1,7,23,tint);
    faceDone?.();
    slab(0,1,.95,1,0,4,metal);
    slab(.79,.90,.96,.985,4,6,display);
    if(!integrated)slab(.29,.71,.83,.88,23,36,graphite);
  }

  function studioMesh(push,mesh,model,transform,color,selected,ranges,decor){
    const api=FC.studioFurniture,materials=FC.catalogSelectors?.getSheetMaterials?.()||[];
    for(const part of model.parts){
      if(![part.x,part.y,part.z,part.a,part.b,part.thickness].every(Number.isFinite))continue;
      const start=mesh.length;
      const tint=part.id===selected?[.40,.73,.68]:color(materials.find(row=>row.id===part.materialId)?.name,[.64,.71,.70]);
      const axes=[...part.plane,'xyz'.replace(new RegExp('['+part.plane+']','g'),'')];
      const point=([a,b],offset)=>{
        const values={x:part.x,y:part.y,z:part.z};
        [a,b,offset].forEach((value,i)=>{values[axes[i]]+=value;});
        return transform(values.x,values.y,values.z);
      };
      for(const [a,b,c,d] of api.tiles(part)){
        for(const depth of [0,part.thickness]){
          const vertices=[a,b,c,a,c,d].map(p=>point(p,depth));
          push(mesh,vertices,tint,depth?.68:1);
        }
      }
      for(const outline of api.outlines(part))outline.forEach((a,i)=>{
        const b=outline[(i+1)%outline.length],t=part.thickness;
        push(mesh,[point(a,0),point(b,0),point(a,t),point(a,t),point(b,0),point(b,t)],tint,.80);
      });
      decor?.studio(start,point,part,materials.find(row=>row.id===part.materialId));
      ranges?.push({id:part.id,start,end:mesh.length});
    }
  }
  FC.drawing3dEquipment={panelLight,studioMesh,palette,finishes,onCounter,round,vertical,horizontal,casework,drawerGroups,drawerBox,
    device,hoodMount,hoodPanels,ledPanel,fridgeInterior,
    dishwasherFrame,dishwasherDoor,freeFridgeDoor,displayCase,batches};
})(window);
