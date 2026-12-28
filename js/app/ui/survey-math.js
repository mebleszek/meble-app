(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},G=FC.drawingGeometry;
  const round=x=>Math.round(x*100)/100;
  const extent=arr=>arr.length?Math.max(...arr)-Math.min(...arr):0;
  const grade=d=>Math.abs(d)<=2?'Zgodne':Math.abs(d)<=5?'Do sprawdzenia':'Istotna rozbieżność';
  function angle(a,b,c){
    if(!(a>0&&b>0&&Math.abs(a-b)<c&&c<a+b))throw Error('Sprawdź długości obu ramion i przekątnej.');
    return Math.acos((a*a+b*b-c*c)/(2*a*b))*180/Math.PI;
  }
  function locate(a,b,c,side){
    angle(a,b,c);
    const x=(a*a+c*c-b*b)/(2*c);
    return {x:round(x),y:round(side*Math.sqrt(Math.max(0,a*a-x*x)))};
  }
  function ends(rows){
    const walls=G.walls({walls:rows}),w=walls.at(-1),p=G.toPlan(w,w.length,0);
    return round(Math.hypot(p.x-walls[0].x,p.y-walls[0].y));
  }
  function corner(walls,i){
    const k=walls.findIndex(w=>w.id===1);
    if(k===i)return null;
    const prev=walls[i+(i<k?1:-1)];
    return G.degrees(180+(i<k?1:-1)*(G.heading(walls[i])-G.heading(prev)));
  }
  function crossing(rows){
    const walls=G.walls({walls:rows});
    const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    return walls.some((a,i)=>walls.slice(i+2).some(c=>{
      const b=G.toPlan(a,a.length,0),d=G.toPlan(c,c.length,0);
      return cross(a,b,c)*cross(a,b,d)<-1e-5&&cross(c,d,a)*cross(c,d,b)<-1e-5;
    }));
  }
  function jog(drawing,id,start,width,depth,sign){
    const rows=drawing.walls,i=rows.findIndex(w=>w.id===id),w=rows[i],g=G.walls(drawing)[i];
    if(![start,width,depth].every(Number.isSafeInteger)||![-1,1].includes(sign))throw Error('Podaj wymiary uskoku w pełnych milimetrach.');
    if(!(start>0&&width>0&&depth>0&&start+width<w.length))throw Error('Oba końce uskoku muszą leżeć wewnątrz ściany.');
    if(drawing.placements.some(p=>p.wallId===id)||drawing.surfaces?.some(s=>s.sections.some(r=>r.wallId===id))||
      drawing.obstacles?.some(o=>o.wallId===id)||drawing.survey?.readings.some(r=>r.wallId===id)||w.slope||
      drawing.survey?.lines?.length||drawing.survey?.notes?.some(r=>r.wallId===id))
      throw Error('Podziel ścianę przed dodaniem obiektów i pomiarów. Zachowano wszystkie dane.');
    let n=G.nextWallId(rows);
    const part=(length,turn)=>({id:n++,length:round(length),height:w.height,bearing:G.degrees(G.heading(g)+turn)});
    const split=[{...w,length:start},part(depth,sign*90),part(width,0),part(depth,-sign*90),part(w.length-width-start,0)];
    if(i<rows.findIndex(w=>w.id===1)){
      split[4]={...w,length:split[4].length};split[0]={id:n-1,length:start,height:w.height,bearing:G.heading(g)};
    }
    const result=rows.map((r,j)=>({...r,bearing:G.heading(G.walls(drawing)[j])}));
    result.splice(i,1,...split);
    if(crossing(result))throw Error('Uskok przecina inną ścianę.');
    return {...drawing,walls:result};
  }
  function level(w,x,y){
    const s=w.slope;
    if(!s)return w.height;
    const r=Math.max(0,Math.min(1,x/w.length)),t=Math.max(0,Math.min(1,y/s.run));
    const a=s.low+( (s.endLow??s.low)-s.low)*r,b=s.high+((s.endHigh??s.high)-s.high)*r;
    return a+(b-a)*t;
  }
  function clearance(w,p,d){
    return Math.min(...[p.along,p.along+d.span].flatMap(x=>[p.inset,p.inset+d.depth].map(y=>level(w,x,y))));
  }
  function swing(o){
    const s=o.detail?.swing;
    if(!s||s==='none')return [];
    return (s==='both'?['left','right']:[s]).map(side=>{
      const right=side.toLowerCase().endsWith('right'),dir=side.startsWith('outside')?-1:1;
      const x=o.along+(right?o.width:0),radius=o.detail.leaf||o.width/(s==='both'?2:1);
      return {x,dir,right,radius};
    });
  }
  function sweep(item,{o,wall}){
    if(!o.detail?.swing||item.p.elevation>=o.elevation+o.height||
      item.p.elevation+item.dimensions.height<=(o.detail.sashL??o.elevation))return false;
    return swing(o).some(({x,dir,right,radius})=>(item.shape?.boxes||[item.box]).some(box=>{
      const pts=G.corners(box).map(q=>G.fromPlan(wall,q));
      const xs=pts.map(q=>(q.along-x)*(right?-1:1)),ys=pts.map(q=>q.inset*dir);
      return Math.max(...xs)>0&&Math.max(...ys)>0&&Math.hypot(Math.max(0,Math.min(...xs)),Math.max(0,Math.min(...ys)))<radius+(o.detail.handleDepth||0);
    }));
  }
  function stations(length,step){
    if(!Number.isFinite(step)||step<=0||!Number.isFinite(length)||length/step>10000)throw Error('Sprawdź długość i odstęp.');
    const result=[0];for(let x=step;x<length;x+=step)result.push(x);result.push(length);return result;
  }
  function limits(rows){
    const data=k=>rows.filter(r=>r.kind===k).map(r=>r.value),f=data('floor'),c=data('ceiling');
    return {floor:extent(f),ceiling:extent(c),height:f.length&&c.length?Math.min(...f)+Math.min(...c):null,
      top:f.length?Math.min(...f):null,low:c.length?Math.min(...c):null};
  }
  function variation(rows,kind){
    const groups=new Map();
    for(const r of rows.filter(r=>r.kind===kind)){
      const key=kind==='offset'?r.height:0;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(r.value);
    }
    return Math.max(0,...Array.from(groups.values(),extent));
  }
  function trim(drawing,surface,r){
    const survey=drawing.survey;
    const all=survey?.readings.slice(0,survey.revisions.at(-1)||0).filter(m=>m.wallId===r.wallId)||[];
    const rows=all.filter(m=>m.along>=r.along&&m.along<=r.along+r.length);
    const side=surface.kind==='side-filler';
    if(side||surface.kind==='top-filler'){
      const delta=side?Math.max(variation(all,'width'),variation(all,'offset')):variation(rows,'ceiling');
      return Math.max(0,Math.ceil(delta+20)-50);
    }
    if(surface.kind==='plinth')return Math.ceil(variation(rows,'floor'));
    if(['wall','led','countertop'].includes(surface.kind))return Math.ceil(variation(rows,'offset'));
    return 0;
  }
  function windowCheck(o,level){
    const d=o.detail||{},bottom=Math.min(d.sashL??Infinity,d.sashR??Infinity,d.frameL??Infinity,d.frameR??Infinity);
    if(bottom===Infinity)return 'Brak wysokości pod ramą lub skrzydłem.';
    return bottom<=level?'Sprawdź kolizję blatu z oknem.':'Prześwit nad blatem '+round(bottom-level)+' mm.';
  }
  function windowDepth(o,depth=600){
    const d=o.detail||{},required=Math.ceil(depth+Math.max(d.recessL||0,d.recessR||0)+20);
    const stock=[600,900,1200].find(n=>n>=required);
    return {required,stock,complete:d.recessL!=null&&d.recessR!=null};
  }
  function cornerFit(walls,id,width){
    const i=walls.findIndex(w=>w.id===id),a=corner(walls,i);
    if(a===null||a<45||a>135)return null;
    const diff=Math.abs(width*Math.tan((90-a)*Math.PI/180));
    return {diff:round(diff),method:diff<=1?'Szczelina':diff<=2?'Zwężenie pogrubień':'Docinanie po skosie',band:diff<=1?0:diff<=2?1:2};
  }
  function correction(drawing){
    if(drawing.survey?.initial)throw Error('Kopia wstępna jest już zapisana.');
    const {version,walls,obstacles=[],survey={readings:[],revisions:[]}}=drawing;
    const initial=structuredClone({version,walls,placements:[],obstacles,survey});
    return {...drawing,survey:{...survey,initial}};
  }
  FC.surveyMath={windowCheck,windowDepth,correction,angle,locate,round,ends,corner,crossing,jog,level,clearance,swing,sweep,stations,grade,limits,variation,trim,cornerFit};
})(window);
