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

  FC.drawing3dEquipment={palette,finishes,onCounter,round,vertical,horizontal};
})(window);
