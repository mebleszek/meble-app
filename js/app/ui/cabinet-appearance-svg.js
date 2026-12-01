(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const ns = 'http://www.w3.org/2000/svg';
  const appliance = new Set(['tall','compact','microwave','dishwasher','free-fridge','built-in-fridge','hood','under-hood']);
  function node(parent,name,attributes){
    const el = root.document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
    if(parent)parent.appendChild(el);
    return el;
  }

  function elevation(group,cab,box,{room,style,showFronts=true}={}){
    const A = FC.cabinetAppearance;
    const choice = style || A.read()[A.key(cab)] || 'technical';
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
    for(const part of A.pieces(cab,room)){
      const x = left+width*part.x, y = top+faceHeight*part.y, w = width*part.w, h = faceHeight*part.h;
      if(w<=0||h<=0)continue;
      const isDevice = appliance.has(part.kind);
      const fill = isDevice ? choice==='contrast'?'#456174':'#b8c5c7'
        : ['blind','open'].includes(part.kind)?'#83909832':choice==='contrast'?'#aabdc750':'none';
      rect(x,y,w,h,fill,{...stroke,'data-cabinet-piece':part.kind});
      if(isDevice){
        if(['tall','compact','microwave'].includes(part.kind)){
          rect(x+w*.12,y+h*.32,w*.76,h*.53,'#344752',{rx:Math.min(w,h)*.07});
          rect(x+w*.58,y+h*.1,w*.26,h*.08,'#f3d9a1');
        }else if(part.kind==='dishwasher'||part.kind.includes('fridge')){
          rect(x+w*.16,y+h*.12,w*.48,h*.035,hardwareColor);
        }else{
          for(const row of [.22,.48,.74])rect(x+w*.29,y+h*row,w*.42,h*.06,hardwareColor);
        }
      }else if(['door','drawer','flap','cargo'].includes(part.kind) && (choice!=='technical'||part.kind==='flap'||part.kind==='cargo')){
        rect(x+w*.34,y+h*(part.kind==='flap' ? .78 : .19),w*.32,Math.min(w*.025,h*.09),hardwareColor);
      }else if(part.kind==='sink'){
        rect(x+w*.24,y+h*.24,w*.52,h*.5,'none',{...stroke,rx:h*.21});
      }else if(['kidney','carousel','corner-l'].includes(part.kind)){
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
  function plan(group,cab,a,b,style){
    const A = FC.cabinetAppearance;
    const choice = style || A.read()[A.key(cab)] || 'technical';
    const mark = node(group,'g',{'pointer-events':'none','data-cabinet-pattern':A.key(cab),'data-cabinet-appearance':choice,'aria-hidden':'true'});
    const point = t => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    const line = (from,to)=>node(mark,'line',{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:'drawing2d-front','vector-effect':'non-scaling-stroke'});
    if(choice==='contrast')line(a,b).style.strokeWidth='3px';
    else if(choice==='handles'){
      const positions = new Map(A.pieces(cab).filter(p=>p.kind==='door'||p.kind==='drawer').map(p=>[p.x,p.w]));
      if(!positions.size)positions.set(0,1);
      for(const [x,w] of positions)line(point(x+w*.32),point(x+w*.68)).style.strokeWidth='3px';
    }
  }
  FC.cabinetAppearanceSvg = {elevation,preview,plan};
})(typeof window !== 'undefined' ? window : globalThis);
