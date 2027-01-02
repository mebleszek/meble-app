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
      if(microwave){
        rect(5,6,68,88,glass,3);rect(10,12,56,76,'none',2);
        rect(77,5,18,90,dark,1);rect(80,13,12,11,light,1);
        ellipse(86,48,4.7,6,metal);path('M82 34h8m-8 31h8m-8 11h8');
        rect(66,33,4,38,metal,1);
      }else{
        rect(4,5,92,18,dark,1);
        ellipse(14,14,4,5,metal);ellipse(86,14,4,5,metal);
        rect(43,9,14,8,light,1);
        rect(5,26,90,68,glass,3);rect(10,35,80,54,'none',2);
        handle(11,28,78);path('M20 70H80M22 76H78');
      }
    }else if(kind.endsWith('fridge')){
      const {door,mirrored}=box;
      rect(.5,0,99,100,kind==='free-fridge'?metal:'#e8e4de',1.5);
      if(!door){
        path('M.5 66.667H99.5');
        path('M4 3H96M4 97H96');
      }
      if(kind==='free-fridge'){
        function grip(y,hr,role){
          const height=h*hr/100;
          // Project elevations use millimeters. The standalone sketch uses 1900 mm.
          const mm=door?height:1900*hr/100;
          const {from,to}=FC.cabinetAppearance.freeFridgeGrip(mm,role);
          rect(mirrored?92:5,y+hr*(1-to/mm),2.6,hr*(to-from)/mm,ink,1);
        }
        if(door)grip(0,100,door);
        else {grip(0,100*2/3,'upper');grip(100*2/3,100/3,'freezer');}
      }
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
      for(const [cx,cy,r] of [[26,24,12],[73,24,13],[26,64,14],[73,64,10]]){
        ellipse(cx,cy,r,r,kind==='hob'?metal:glass);
        ellipse(cx,cy,r*.59,r*.59,kind==='hob'?glass:ink);
        if(kind==='gas-hob')path(`M${cx-r-4} ${cy}h${r*2+8}M${cx} ${cy-r-4}v${r*2+8}`);
      }
      if(kind==='gas-hob')for(const cx of [35,45,55,65])ellipse(cx,91,2.1,2.7,ink);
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

  function appliancePreview(kind,style='technical',dimensions){
    const model = FC.cabinetAppearance.appliances[kind];
    if(!model)return null;
    const height=100*(dimensions?.aspect??(kind==='warming-drawer'?140/600:model.aspect));
    const image=node(null,'svg',{viewBox:`-5 -5 110 ${height+10}`,width:72,height:82,
      'aria-hidden':'true',class:'cabinet-pattern-preview'});
    appliance(image,kind,{x:0,y:0,w:100,h:height},style);
    return image;
  }

  function handle(parent,cab,front,box,settings){
    const H=FC.cabinetHandles;
    if(!front.handleKey||!H)return;
    const result=H.resolve(cab,front,settings), {x,y,w,h,mirrored}=box;
    const mark=node(parent,'g',{'data-handle-owner':H.owner(cab)||'', 'data-handle-front':front.handleKey});
    node(mark,'title',{}).textContent=H.status(result);
    const placement=result.issue?result.model&&result.proposal:result;
    if(!placement)return;
    const vertical=placement.orientation==='vertical';
    const scale=vertical?h/front.height:w/front.width;
    const length=result.model.length*scale, cross=result.kind==='hexa'?4.5:8.5;
    const seam=vertical&&result.kind==='hexa'&&front.paired?placement.edge==='right'?-3.5:3.5:0;
    const ratio=(placement.x+seam)/front.width;
    const fx=x+(mirrored?1-ratio:ratio)*w;
    const fy=y+placement.y/front.height*h;
    if(result.kind==='ukw'){
      const ox=vertical?((placement.edge==='left')!==!!mirrored?1:-1)*10*w/front.width:0;
      const oy=vertical?0:(placement.edge==='top'?1:-1)*10*h/front.height;
      node(mark,'line',{x1:fx+ox-(vertical?0:length/2),x2:fx+ox+(vertical?0:length/2),
        y1:fy+oy-(vertical?length/2:0),y2:fy+oy+(vertical?length/2:0),
        stroke:'#46545e','stroke-width':Math.max(3,scale*9),'stroke-linecap':'round','data-opening-system':'ukw',
        'data-handle-orientation':placement.orientation});
      return;
    }
    node(mark,'rect',{x:fx-(vertical?cross:length)/2,y:fy-(vertical?length:cross)/2,width:vertical?cross:length,
      height:vertical?length:cross,rx:Math.min(cross/2,2),fill:result.issue?'#9b6828':'#22282a',
      'data-opening-system':result.kind,'data-handle-sku':result.model.sku,
      'data-handle-orientation':placement.orientation});
  }

  function direction(group,direction,x,y,w,h){
    if(!direction||Math.min(w,h)<25)return;
    const minX=x+3,maxX=x+w-3,minY=y+3,maxY=y+h-3,midX=x+w/2,midY=y+h/2;
    const paths={
      right:[[maxX,minY],[minX,midY],[maxX,maxY]],left:[[minX,minY],[maxX,midY],[minX,maxY]],
      down:[[minX,maxY],[midX,minY],[maxX,maxY]],up:[[minX,minY],[midX,maxY],[maxX,minY]],
      drawer:[[minX,maxY],[maxX,minY]]
    };
    node(group,'path',{d:'M'+paths[direction.mark].map(point=>point.join(' ')).join('L'),
      fill:'none',stroke:'#627780','stroke-width':0.75,'stroke-linecap':'round','stroke-linejoin':'round',
      'vector-effect':'non-scaling-stroke','stroke-dasharray':'4 3',
      'data-drawing-layer':'opening','data-opening-direction':direction.mark,'pointer-events':'none'});
  }

  function elevation(group,cab,box,{room,style,showFronts=true,mirrored=false,frontFill,parts,floorTop,handleLayout,showDirection=false}={}){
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
    const H=FC.cabinetHandles, settings=handleLayout||H?.get(room,cab);
    const panels=parts||H?.panelParts(cab,room,floorTop??height+leg*(includesLegs?0:1))||A.pieces(cab,room);
    for(const part of panels){
      const overhang=A.faceOverhang(cab,part,faceHeight);
      const x = left+width*(mirrored?1-part.x-part.w:part.x), w = width*part.w;
      const y = top+faceHeight*part.y-(overhang?.top||0);
      const h = overhang?faceHeight+overhang.top+overhang.bottom:faceHeight*part.h;
      if(w<=0||h<=0)continue;
      if(Object.hasOwn(A.appliances,part.kind)){
        const preferred = preferences[A.applianceKey(part.kind)];
        const piece = node(mark,'g',{'data-cabinet-piece':part.kind,...(part.ghost?{opacity:.34,'data-appliance-ghost':'true'}:{})});
        if(part.kind!=='built-in-fridge'){
          const door=part.kind==='free-fridge'?(panels.length===1?'single':part.y>0?'freezer':'upper'):undefined;
          appliance(piece,part.kind,{x,y,w,h,door,mirrored},preferred||'technical');
    if(showDirection)direction(mark,H?.movement(cab,part,room,part.displayMirrored??mirrored),x,y,w,h);
          continue;
        }
        if(part.ghost)continue;
      }
      const fill = part.kind==='appliance-front'?(frontFill&&FC.lacquerPalette?.paint(cab,part)||'#e7ecee'):['blind','open'].includes(part.kind)?'#83909832':frontFill?.(part)||(choice==='contrast'?'#aabdc750':'none');
      rect(x,y,w,h,fill,{...stroke,'data-cabinet-piece':part.kind});
      if(cab.details?.layoutExtra?.kind==='glass')rect(x+w*.1,y+h*.06,w*.8,h*.88,'#aacbd8',stroke);
      if(part.kind==='open'){
        const count=FC.cabinetCutlist?.shelfCount?.(cab)||0;
        for(let i=1;i<=count;i++){
          const level=y+h*i/(count+1);
          node(mark,'line',{x1:x,x2:x+w,y1:level,y2:level,...stroke,'data-open-shelf':i});
        }
        continue;
      }
      if(showDirection)direction(mark,H?.movement(cab,part,room,part.displayMirrored??mirrored),x,y,w,h);
      const kind=A.opening(cab);
      if(H?.series(H.openingCabinet(cab).openingSystem))handle(mark,cab,part,{x,y,w,h,mirrored:part.displayMirrored??mirrored},settings);
      else if(kind&&['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel'].includes(part.kind)){
        const attrs={'data-opening-system':kind}, t=Math.min(12,w*.04,h*.09);
        if(kind==='mill'){
          if(!part.handleExcluded)node(mark,'line',{x1:x,x2:x+w,y1:y+t,y2:y+t,...stroke,...attrs});
        }else if(kind==='channel'&&cab.details?.channelOrientation==='vertical')
          rect(mirrored?x:x+w-t,y+h*.08,t,h*.84,hardwareColor,attrs);
        else if(kind==='channel'||kind==='edge')
          rect(x+w*.04,part.kind==='flap'?y+h-t:y,w*.92,t,hardwareColor,attrs);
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
    elevation(image,cab,{left:0,top:0,right:width,bottom:height},{frontFill:part=>FC.lacquerPalette?.paint(cab,part),...options});
    return image;
  }
  function plan(group,cab,a,b,style,room,item){
    const A = FC.cabinetAppearance;
    const choice = style || A.read()[A.key(cab)] || 'technical';
    const mark = node(group,'g',{'pointer-events':'none','data-cabinet-pattern':A.key(cab),'data-cabinet-appearance':choice,'aria-hidden':'true'});
    const point = t => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    const kind=A.opening(cab), length=Math.hypot(b.x-a.x,b.y-a.y);
    const H=FC.cabinetHandles, family=H?.series(H.openingCabinet(cab).openingSystem);
    if(family==='ukw')return;
    if(family&&length){
      const settings=H.get(room,cab), panels=item?.shared||H.panelParts(cab,room,item?.top);
      let sharedX=0;
      for(const front of item?.cornerPart===undefined?panels:[panels[item.cornerPart]]){
        if(!front?.handleKey)continue;
        const from=sharedX;
        if(item?.shared)sharedX+=front.width;
        const handle=H.resolve(cab,front,settings);
        if(handle.issue)continue;
        const vertical=handle.orientation==='vertical';
        const span=vertical?(family==='hexa'?4.5:8.5):handle.model.length;
        const x=item?.shared?(from+handle.x)/length:item?.cornerPart===undefined?front.x+front.w*handle.x/front.width:handle.x/front.width;
        const at=item?.mirrored?x:1-x;
        const start=point(at-span/(2*length)),end=point(at+span/(2*length)),depth=family==='hexa'?20:27.5;
        const dx=(b.y-a.y)/length*depth,dy=(a.x-b.x)/length*depth;
        node(mark,'line',{x1:start.x+dx,y1:start.y+dy,x2:end.x+dx,y2:end.y+dy,stroke:'#22282a','stroke-width':3,
          'data-opening-system':family,'data-handle-sku':handle.model.sku});
      }
      return;
    }
    if(!length||!kind||kind==='mill'||!A.pieces(cab,room).some(p=>['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel'].includes(p.kind)))return;
    const [from,to]=kind==='customer'?[.34,.66]:[.06,.94];
    const p=point(from),q=point(to),offset=kind==='customer'?20:0;
    const x=(b.y-a.y)/length*offset,y=(a.x-b.x)/length*offset;
    node(mark,'line',{x1:p.x+x,y1:p.y+y,x2:q.x+x,y2:q.y+y,'data-opening-system':kind,
      stroke:'#364b55','stroke-width':kind==='channel'?2.4:1.6,'stroke-linecap':'butt',
      'stroke-dasharray':kind==='channel'?'5 2':'none','vector-effect':'non-scaling-stroke'});
  }
  FC.cabinetAppearanceSvg = {elevation,preview,plan,handle,appliancePreview,appliance,direction};
})(typeof window !== 'undefined' ? window : globalThis);
