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

  function vertical(slab,kind,style,depth,installed=false){
    const metal=finishes(style).front;
    switch(kind){
      case 'hood':
      case 'under-hood':
      case 'hood-chimney':
      case 'hood-island': {
        const chimney=kind==='hood-chimney'||kind==='hood-island';
        const island=kind==='hood-island',telescopic=kind==='hood';
        const rear=-depth, head=chimney?.24:installed?1:.64;
        if(chimney){
          const ductRear=island?rear*.66:rear;
          slab(.32,.68,.20,1,ductRear,ductRear+Math.min(235,depth*.54),metal);
          if(!island)slab(.14,.86,.21,.34,rear,-depth*.36,metal);
          else slab(.035,.965,.245,.31,rear+35,-35,steel);
        }else if(!installed){
          slab(.10,.90,.45,1,rear+8,-35,metal);
        }
        slab(.015,.985,.10,head,rear,0,metal);
        if(telescopic)slab(.015,.985,.10,installed?.94:.38,-depth*.32,26,metal);
        const front=telescopic?26:0;
        const filterBack=rear+depth*.12,filterFront=-depth*.19;
        for(const [left,right] of [[.06,.47],[.53,.94]]){
          slab(left,right,.035,.10,filterBack,filterFront,graphite);
          for(let index=1;index<=5;index++){
            const z=filterBack+(filterFront-filterBack)*index/6;
            slab(left+.015,right-.015,.028,.034,z,z+2,steel);
          }
        }
        for(const x of [.12,.78])slab(x,x+.09,.025,.102,-depth*.16,-depth*.09,[.97,.91,.75]);
        for(const x of [.68,.73,.78,.83])slab(x,x+.025,.12,Math.min(head,.19),front,front+2,graphite);
        break;
      }
      case 'washer':
      case 'dryer':
        slab(.01,.99,.02,.99,0,6,metal);
        const dryer=kind==='dryer';
        slab(.02,.98,.79,.98,6,8,graphite);
        slab(.055,.34,.82,.955,8,10,dryer?steel:silver);
        slab(.09,.30,.84,.86,10,11,dark);
        slab.disk(.48,.88,.054,.04,11,metal,24);
        slab(.67,.92,.85,.93,8,10,display);
        slab.disk(.50,.45,.33,.247,8,graphite,32);
        slab.disk(.50,.45,.304,.227,9,steel,32);
        slab.disk(.50,.45,.26,.194,10,glass,32);
        slab.disk(.48,.46,.217,.162,11,[.20,.28,.31],32);
        slab(.70,.768,.421,.472,11,15,metal);
        if(dryer){
          slab(.59,.93,.055,.15,6,8,graphite);
          for(const y of [.074,.095,.116])slab(.62,.90,y,y+.009,8,9,steel);
        }else{
          slab(.79,.94,.045,.152,6,8,graphite);
          slab(.80,.93,.052,.144,8,9,metal);
        }
        break;
      case 'coffee-machine':
        slab(.01,.99,.02,.99,0,6,metal);
        slab(.02,.98,.69,.985,6,8,graphite);
        slab(.36,.64,.78,.89,8,10,display);
        slab(.20,.80,.14,.67,6,8,dark);
        slab(.22,.26,.19,.64,8,25,steel);
        slab(.74,.78,.19,.64,8,25,steel);
        slab(.40,.60,.53,.64,8,31,graphite);
        for(const x of [.44,.54])slab(x,x+.032,.48,.54,20,31,metal);
        slab(.18,.82,.13,.18,8,41,graphite);
        for(const x of [.26,.37,.48,.59,.70])slab(x,x+.025,.18,.20,41,42,metal);
        break;
      case 'warming-drawer':
        slab(.01,.99,.06,.94,0,12,graphite);
        slab(.02,.98,.08,.80,12,16,metal);
        slab(.03,.97,.85,.925,12,14,metal);
        slab(.16,.84,.78,.82,13,16,dark);
        break;
    }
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
    slab(0,1,low,low+t,rear,0,tint,'body.bottom','flat');
    slab(0,1,high-t,high,rear,0,tint,'body.top','flat');
    slab(0,edge,low+t,high-t,rear,0,tint,'body.side.left','side');
    slab(1-edge,1,low+t,high-t,rear,0,tint,'body.side.right','side');
    if(board>0)slab(edge,1-edge,low+t,high-t,insideRear-board,insideRear,tint,'body.back','body-back');
    const shelves=drawerOnly?0:FC.cabinetCutlist.shelfCount(cab);
    const zone=FC.ovenModule?.isModule(cab)?FC.cabinetCutlist.ovenShelfZone(cab):null;
    const base=zone?high-zone.height:low;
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
    const profile=FC.drawingSurfaces.profile(vertical?{depth:height}:section,surface.work);
    if(!profile.fits)return;
    const center=(vertical?elevation+height:inset+depth)-profile.start-profile.width/2;
    const band=(half,a,b,tint)=>{
      const box=wallBox(wall,along,along+length,vertical?inset+depth+a:center-half,vertical?inset+depth+b:center+half);
      prism(mesh,box,vertical?center-half:elevation-b,vertical?center+half:elevation-a,tint);
    };
    band(profile.flange/2,0,1,[.57,.60,.61]);
    const start=mesh.length;
    band(profile.width/2,1,1.5,[.97,.94,.86]);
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
    dishwasherFrame,dishwasherDoor,freeFridgeDoor,displayCase,batches};
})(window);
