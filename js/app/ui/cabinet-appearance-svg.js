(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const ns = 'http://www.w3.org/2000/svg';
  function node(parent,name,attributes){
    const el = root.document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
    if(parent)parent.appendChild(el);
    return el;
  }

  function appliance(group,kind,box,choice){
    const {x,y,w,h} = box;
    const contrast = choice==='contrast';
    const ink = contrast?'#172e40':'#465b66', metal = contrast?'#a3b7c8':'#e0e6e8';
    const glass = contrast?'#142d42':'#344853', dark = '#223641', light = '#e9f4f4';
    const mark = node(group,'g',{'data-appliance-sketch':kind,'data-appliance-style':choice,
      transform:`translate(${x} ${y}) scale(${w/100} ${h/100})`});
    const outline = {stroke:ink,'stroke-width':.85,'vector-effect':'non-scaling-stroke'};
    const rect = (x,y,width,height,fill=metal,rx=2)=>node(mark,'rect',{x,y,width,height,rx,fill,...outline});
    const ellipse = (cx,cy,rx,ry,fill='none')=>node(mark,'ellipse',{cx,cy,rx,ry,fill,...outline});
    const path = (d,fill='none')=>node(mark,'path',{d,fill,...outline,'stroke-linecap':'round','stroke-linejoin':'round'});
    const vents = (left,right,y)=>{for(let i=0;i<3;i++)path(`M${left} ${y+6*i}H${right}`);};
    const handle = (x,y,w)=>rect(x,y,w,Math.min(4,240/w),ink,1);
    if(kind==='tall'||kind==='compact'||kind==='microwave'){
      const microwave = kind==='microwave';
      rect(2,2,96,96);
      rect(4,5,92,18,dark,1);
      ellipse(14,14,4,5,metal);ellipse(86,14,4,5,metal);
      rect(43,9,14,8,light,1);
      rect(7,28,microwave?72:86,64,glass,3);
      rect(13,40,microwave?60:74,40,'none',2);
      if(microwave){rect(81,31,11,44,metal);ellipse(87,84,5,6,metal);path('M84 42h6m-6 10h6m-6 10h6');}
      else {handle(18,30,64);path('M20 70H80M22 76H78');}
    }else if(kind.endsWith('fridge')){
      rect(2,2,96,96,kind==='free-fridge'?metal:'#e8e4de',3);
      path('M7 6H93M97 92H3');
      if(kind==='free-fridge')rect(11,14,4,29,ink,1);
      else handle(43,86,20);
    }else if(kind==='dishwasher'){
      rect(3,2,94,96,'#e7e9e9');
      rect(4,5,92,14,metal);
      handle(33,12,34);ellipse(85,10,3,2,ink);
      rect(8,21,84,66,'none',1);vents(12,88,87);
    }else if(kind==='hood-chimney'||kind==='hood-island'){
      rect(37,3,26,57);
      path(kind==='hood-island'?'M9 55H91L97 81H3Z':'M33 53H67L96 81H4Z',metal);
      rect(4,82,92,11,dark);path('M30 87h10m20 0h10');
    }else if(kind==='hood'||kind==='under-hood'){
      rect(3,kind==='hood'?6:27,94,kind==='hood'?85:64);
      rect(6,56,88,20,dark,1);ellipse(86,40,3,5,ink);
      vents(19,70,62);path('M15 81h14m42 0h14');
    }else if(kind==='hob'||kind==='gas-hob'){
      rect(2,3,96,94,kind==='hob'?glass:metal,4);
      for(const [cx,cy,r] of [[25,27,13],[71,27,16],[25,71,16],[71,71,12]]){
        ellipse(cx,cy,r,r,kind==='hob'?metal:glass);
        ellipse(cx,cy,r*.59,r*.59,kind==='hob'?glass:ink);
        if(kind==='gas-hob')path(`M${cx-r-4} ${cy}h${r*2+8}M${cx} ${cy-r-4}v${r*2+8}`);
      }
      if(kind==='gas-hob')for(const [cx,cy] of [[95,25],[95,42],[95,59],[95,76]])ellipse(cx,cy,2.4,2.4,ink);
      else path('M44 91h12');
    }else if(kind==='sink'){
      rect(3,7,94,86,metal,12);rect(10,15,68,71,'#aabdc4',11);
      ellipse(45,50,5,5,light);ellipse(87,20,3.8,4,light);
      path('M87 19V9Q87 3 81 3H72');
    }else if(kind==='washer'||kind==='dryer'){
      rect(2,2,96,96);rect(4,6,92,14,dark,1);
      ellipse(52,13,5,4,metal);rect(10,9,22,6,metal,1);
      ellipse(50,56,27,22,metal);ellipse(50,56,21,17,glass);
      if(kind==='washer')path('M33 59q8-10 17 0t17 0');
      else {path('M40 43l18 11-18 11Z');vents(72,89,80);}
    }else if(kind==='coffee-machine'){
      rect(2,2,96,96);rect(6,6,88,22,dark);
      rect(43,12,21,9,light);ellipse(79,16,5,5,metal);
      rect(13,32,74,57,glass);path('M43 40v10h15V40M33 81h35');
      path('M40 57h22l-4 18H44ZM62 59q12 0 1 11',light);
    }else if(kind==='warming-drawer'){
      rect(2,5,96,90);handle(25,23,50);path('M8 75H92');
      for(const x of [40,50,60])path(`M${x} 65q5-8 0-17`);
    }
    return mark;
  }

  function appliancePreview(kind,style='technical'){
    const model = FC.cabinetAppearance.appliances[kind];
    if(!model)return null;
    const height=100*model.aspect;
    const image=node(null,'svg',{viewBox:`-5 -5 110 ${height+10}`,width:72,height:82,
      'aria-hidden':'true',class:'cabinet-pattern-preview'});
    appliance(image,kind,{x:0,y:0,w:100,h:height},style);
    return image;
  }

  function opening(cab){
    const system=String(cab.openingSystem||'').trim().toLowerCase();
    if(system.includes('hexa'))return 'hexa';
    if(system==='korytkowy')return 'channel';
    if(system==='uchwyt klienta')return 'customer';
    if(system==='ukw'||system==='podchwyt')return 'edge';
    return '';
  }

  function elevation(group,cab,box,{room,style,showFronts=true,mirrored=false,frontFill,parts}={}){
    const A = FC.cabinetAppearance;
    const preferences = A.read();
    const choice = style || preferences[A.key(cab)] || 'technical';
    const {left,right,top,bottom} = box, width = right-left, height = bottom-top;
    const includesLegs = A.heightIncludesLegs(cab);
    const leg = includesLegs ? Math.min(A.legsMm(cab,room),height) : A.legsMm(cab,room);
    const faceHeight = (includesLegs && cab.type==='stojąca') ? height-leg : height;
    const hardwareColor = choice==='contrast'?'#192d37':'#526571';
    const lineColor = choice==='contrast'?'#182d3b':'#647881';
    const mark = node(group,'g',{'pointer-events':'none','data-cabinet-pattern':A.key(cab),'data-cabinet-appearance':choice,'aria-hidden':'true'});
    const stroke = {stroke:lineColor,'stroke-width':choice==='contrast'?1.5:0.65,'vector-effect':'non-scaling-stroke'};
    if(includesLegs && leg>0){
      group.querySelector('.drawing2d-cabinet-face')?.setAttribute('height',faceHeight);
      group.querySelector('.drawing2d-cabinet-grain')?.setAttribute('height',faceHeight);
    }
    function rect(x,y,w,h,fill,extra={}){
      return node(mark,'rect',{x,y,width:w,height:h,fill,...extra});
    }
    if(leg>0){
      const foot = Math.min(width*.12,40);
      for(const pos of [.13,.87])rect(left+width*pos-foot/2,top+faceHeight,foot,leg,hardwareColor,{'data-cabinet-leg':'true'});
    }
    if(cab.type==='wisząca'){
      const hanger = Math.min(width*.09,faceHeight*.1,27);
      for(const pos of [.09,.91])rect(left+width*pos-hanger/2,top+faceHeight*.04,hanger,hanger,'none',{...stroke,'data-cabinet-hanger':'true',opacity:.68});
    }
    if(!showFronts)return;
    for(const part of parts||A.pieces(cab,room)){
      const x = left+width*(mirrored?1-part.x-part.w:part.x), y = top+faceHeight*part.y, w = width*part.w, h = faceHeight*part.h;
      if(w<=0||h<=0)continue;
      if(Object.hasOwn(A.appliances,part.kind)){
        const preferred = preferences[A.applianceKey(part.kind)];
        const piece = node(mark,'g',{'data-cabinet-piece':part.kind,...(part.ghost?{opacity:.34,'data-appliance-ghost':'true'}:{})});
        appliance(piece,part.kind,{x,y,w,h},preferred||'technical');
        continue;
      }
      const fill = part.kind==='appliance-front'?'#e7ecee':['blind','open'].includes(part.kind)?'#83909832':frontFill?.(part)||(choice==='contrast'?'#aabdc750':'none');
      rect(x,y,w,h,fill,{...stroke,'data-cabinet-piece':part.kind});
      const kind=opening(cab);
      if(kind&&['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel'].includes(part.kind)){
        const attrs={'data-opening-system':kind}, t=Math.min(12,w*.04,h*.09);
        if(kind==='channel'&&cab.details?.channelOrientation==='vertical')
          rect(mirrored?x:x+w-t,y+h*.08,t,h*.84,hardwareColor,attrs);
        else if(kind==='channel'||kind==='edge'||kind==='hexa')
          rect(x+w*.04,part.kind==='flap'?y+h-t:y,w*.92,t,hardwareColor,{...attrs,...(kind==='hexa'?{rx:t/2}:{})});
        else
          rect(x+w*.34,y+h*(part.kind==='flap' ? .78 : .19),w*.32,t,hardwareColor,{...attrs,rx:t/2});
      }
      if(['kidney','carousel','corner-l'].includes(part.kind)){
        node(mark,'ellipse',{cx:x+w*.5,cy:y+h*.5,rx:w*.32,ry:h*.21,fill:'none',...stroke});
      }
    }
  }

  function preview(cab,options){
    const width=Math.round(cab.width*10),height=Math.round(cab.height*10);
    if(!(width>0&&height>0))return null;
    const A = FC.cabinetAppearance, extra = A.heightIncludesLegs(cab) ? 0 : A.legsMm(cab,options?.room);
    const image=node(null,'svg',{viewBox:`-24 -24 ${width+48} ${height+48+extra}`,width:72,height:82,'aria-hidden':'true',class:'cabinet-pattern-preview'});
    node(image,'rect',{x:0,y:0,width,height,class:'drawing2d-cabinet-face',fill:'#f0f3f4'});
    elevation(image,cab,{left:0,top:0,right:width,bottom:height},options);
    return image;
  }
  function plan(group,cab,a,b,style,room){
    const A = FC.cabinetAppearance;
    const choice = style || A.read()[A.key(cab)] || 'technical';
    const mark = node(group,'g',{'pointer-events':'none','data-cabinet-pattern':A.key(cab),'data-cabinet-appearance':choice,'aria-hidden':'true'});
    const point = t => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    const kind=opening(cab), length=Math.hypot(b.x-a.x,b.y-a.y);
    if(!length||!kind||!A.pieces(cab,room).some(p=>['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel'].includes(p.kind)))return;
    const [from,to]=kind==='customer'?[.34,.66]:[.06,.94];
    const p=point(from),q=point(to),offset=kind==='customer'?20:kind==='hexa'?10:0;
    const x=(b.y-a.y)/length*offset,y=(a.x-b.x)/length*offset;
    node(mark,'line',{x1:p.x+x,y1:p.y+y,x2:q.x+x,y2:q.y+y,'data-opening-system':kind,
      stroke:'#364b55','stroke-width':kind==='channel'?2.4:1.6,'stroke-linecap':kind==='hexa'?'round':'butt',
      'stroke-dasharray':kind==='channel'?'5 2':'none','vector-effect':'non-scaling-stroke'});
  }
  FC.cabinetAppearanceSvg = {elevation,preview,plan,appliancePreview,appliance};
})(typeof window !== 'undefined' ? window : globalThis);
