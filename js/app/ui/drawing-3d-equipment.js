(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const steel=[.67,.71,.73], graphite=[.29,.34,.37], glass=[.15,.22,.26];
  const dark=[.16,.19,.20], silver=[.79,.82,.83], display=[.64,.85,.85];
  const palette={steel,graphite,glass,dark,silver,display};
  const finishes=style=>style==='contrast'?{body:graphite,front:[.38,.43,.46]}:{body:steel,front:silver};
  const onCounter=kind=>kind==='sink'||kind==='hob'||kind==='gas-hob';
  const round=(x,y,rx,ry)=>Array.from({length:12},(_,i)=>{
    const angle=i*Math.PI/6;
    return [x+rx*Math.cos(angle),y+ry*Math.sin(angle)];
  });

  function vertical(slab,kind,style,depth=285){
    const metal=finishes(style).front;
    switch(kind){
      case 'hood':
      case 'under-hood':
      case 'hood-chimney':
      case 'hood-island': {
        const chimney=kind==='hood-chimney'||kind==='hood-island';
        const rear=-Math.min(130,depth);
        if(chimney)slab(.37,.63,.36,1,rear,rear/2,metal);
        slab(.03,.97,.16,chimney?.38:.86,rear,6,metal);
        slab(.03,.97,.09,.19,rear,kind==='hood'?16:6,dark);
        for(const x of [.18,.31,.44,.57])slab(x,x+.08,.22,.30,6,7,graphite);
        slab(.82,.91,.26,.38,6,9,display);
        break;
      }
      case 'washer':
      case 'dryer':
        slab(.01,.99,.02,.99,0,6,metal);
        slab(.02,.98,.79,.98,6,8,graphite);
        slab(.10,.29,.86,.92,8,10,silver);
        slab.disk(.54,.87,.045,.045,10,metal);
        slab.disk(.50,.45,.32,.26,9,steel);
        slab.disk(.50,.45,.265,.215,10,glass);
        slab(.65,.75,.43,.49,10,17,metal);
        if(kind==='dryer')for(const x of [.66,.74,.82])slab(x,x+.045,.10,.14,6,7,dark);
        break;
      case 'coffee-machine':
        slab(.01,.99,.02,.99,0,6,metal);
        slab(.02,.98,.69,.985,6,8,graphite);
        slab(.36,.64,.78,.89,8,10,display);
        slab(.20,.80,.14,.67,6,8,dark);
        for(const x of [.44,.56])slab(x,x+.05,.53,.63,8,32,metal);
        slab(.18,.82,.13,.20,8,41,graphite);
        for(const x of [.26,.37,.48,.59,.70])slab(x,x+.025,.18,.20,41,42,metal);
        break;
      case 'warming-drawer':
        slab(.01,.99,.025,.97,0,14,metal);
        slab(.08,.92,.72,.90,14,17,graphite);
        slab(.16,.84,.71,.84,17,28,silver);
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
      box(.03,.03,.94,.94,0,2,graphite);
      for(const [x,y,w,d] of [[.03,.03,.94,.10],[.03,.83,.94,.14],[.03,.13,.11,.70],[.85,.13,.12,.70]])
        box(x,y,w,d,2,14,metal);
      ring(.50,.47,.045,.055,2,4,metal);
      box(.70,.07,.07,.07,14,120,metal);
      box(.47,.07,.30,.055,115,128,metal);
      box(.47,.07,.052,.055,101,115,metal);
      return;
    }
    const gas=kind==='gas-hob',tint=gas?metal:glass;
    box(.02,.02,.96,.96,0,5,tint);
    for(const [x,y,r] of [[.27,.28,.13],[.72,.28,.15],[.27,.70,.15],[.72,.70,.11]]){
      const ry=Math.min(.17,r*width/depth);
      ring(x,y,r,ry,5,gas?11:6,gas?dark:graphite);
      ring(x,y,r*.84,ry*.84,gas?11:6,gas?17:7,gas?graphite:tint);
      if(gas){
        box(x-.17,y-.015,.34,.03,16,24,dark);
        box(x-.013,y-.16,.026,.32,16,24,dark);
      }
    }
    box(.39,.90,.22,.017,5,7,gas?dark:display);
  }

  FC.drawing3dEquipment={palette,finishes,onCounter,round,vertical,horizontal};
})(window);
