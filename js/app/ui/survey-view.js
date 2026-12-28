(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},G=FC.drawingGeometry,M=FC.surveyMath,F=FC.surveyFields;
  const node=(...args)=>FC.drawingEditorControls.node(...args);
  const preset=id=>{
    const names=Object.keys(FC.drawingEditorControls.layers);
    return new Set(({all:[],none:names,survey:names.filter(k=>!['survey','utilities','controls','swings','levels','notes','dimensions'].includes(k)),
      design:['numbers','survey','controls','notes','levels'],install:['opening','swings']})[id]);
  };
  function svg(parent,tag,attrs,text){
    const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
    if(text!=null)e.textContent=text;
    parent.append(e);return e;
  }
  const stat=l=>{
    const n=M.round(Math.hypot(l.x-l.x2,l.y-l.y2)),d=M.round((l.check??n)-n);
    return {n,d,label:n+' mm'+(l.check==null?'':' · Δ '+d+' mm'),color:l.check==null?'#076485':Math.abs(d)<=2?'#107246':Math.abs(d)<=5?'#b85304':'#b51d35'};
  };
  function paint(canvas,{wall,walls,obstacles,room,editor,measure}){
    const survey=room.drawing2d?.survey||{},view=wall?.id||0;
    const group=name=>svg(canvas,'g',{'data-drawing-layer':name,'pointer-events':'none'});
    const readings=group('survey'),levels=group('levels'),controls=group('controls'),notes=group('notes'),swings=group('swings');
    const caption=(parent,p,t,color='#12615e',size=54)=>svg(parent,'text',{x:p.x,y:p.y,style:'font:bold '+size+'px Arial;text-anchor:middle;fill:'+color+';stroke:white;stroke-width:12;paint-order:stroke'},t);
    const dot=(parent,p,color)=>svg(parent,'circle',{cx:p.x,cy:p.y,r:19,fill:color});
    const path=(parent,points,color)=>svg(parent,'polyline',{points:points.map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:color,'stroke-width':1.4,'vector-effect':'non-scaling-stroke'});
    for(const w of wall?[wall]:walls){
      const xy=(x,y,h)=>wall?{x,y:wall.height-h}:G.toPlan(w,x,y);
      if(!wall){
        const i=walls.indexOf(w),a=M.corner(walls,i);
        if(a!==null&&a!==90)caption(readings,xy(i<walls.findIndex(q=>q.id===1)?w.length-175:175,145,0),a+'°');
      }
      if(w.slope){
        const s=w.slope;
        path(levels,[[0,0],[w.length,0],[w.length,s.run],[0,s.run],[0,0]].map(([x,y])=>xy(x,y,M.level(w,x,y))),'#956312');
        caption(levels,xy(w.length/2,s.run/2,M.level(w,w.length/2,s.run/2)),'Skos '+s.low+' → '+s.high);
      }
      for(const {o} of obstacles.filter(t=>t.wall.id===w.id)){
        if(!wall)for(const {x,dir,right,radius} of M.swing(o)){
          const pts=Array.from({length:25},(_,i)=>xy(x+(right?-1:1)*radius*Math.cos(i*Math.PI/48),dir*radius*Math.sin(i*Math.PI/48)));
          path(swings,[...pts,xy(x,0)],'#976013');
        }
        if(G.isConnection(o)){
          const pos=xy(o.along,105,o.elevation+98);
          caption(group('utilities'),pos,(o.detail?.purpose||G.obstacleNames[o.kind])+' '+o.along+'/'+o.elevation,'#714517',44);
        }
      }
      for(const r of survey.readings?.filter(r=>r.wallId===w.id)||[]){
        const floor=r.kind==='floor',ceil=r.kind==='ceiling',parent=floor||ceil?levels:readings;
        const h=floor?0:ceil?w.height:r.height,p=xy(r.along,r.depth,h);
        dot(parent,p,'#0c6c72');
        caption(parent,{x:p.x,y:p.y+(floor?76:ceil?-48:144)},({floor:'P',ceiling:'S',offset:'Δ',width:'L'}[r.kind]||'•')+' '+r.value,'#12615e',44);
      }
      for(const r of survey.notes?.filter(r=>r.wallId===w.id)||[])caption(notes,xy(r.along,230,r.height),r.note.slice(0,30),'#7a4812');
    }
    for(const l of survey.lines?.filter(r=>r.view===view)||[]){
      const {color,label}=stat(l),b={x:l.x2,y:l.y2};
      path(controls,[l,b],color);dot(controls,l,color);dot(controls,b,color);
      caption(controls,{x:(l.x+b.x)/2,y:(l.y+b.y)/2-36},label,color);
    }
    if(measure?.start)dot(controls,measure.start,'#c83913');
    if(editor&&!wall&&!measure&&walls.length){
      for(const [side,w] of [['left',walls[0]],['right',walls.at(-1)]]){
        const p=G.toPlan(w,side==='left'?-124:w.length+124,0);
        const b=svg(canvas,'g',{'data-drawing-action':'wall-form','data-value':side,'aria-label':side==='left'?'Dodaj od początku':'Dodaj od końca',role:'button',tabindex:0,style:'cursor:pointer'});
        svg(b,'circle',{cx:p.x,cy:p.y,r:100,fill:'#14766c'});
        svg(b,'text',{x:p.x,y:p.y+47,style:'text-anchor:middle;font:145px Arial;fill:white'},'+');
        b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();b.dispatchEvent(new MouseEvent('click',{bubbles:true}));}};
      }
    }
  }
  function snap(canvas,{wall,walls,obstacles,items},e){
    const ctm=canvas.getScreenCTM(),raw=new DOMPoint(e.clientX,e.clientY).matrixTransform(ctm.inverse()),pts=[];
    const rect=b=>pts.push(...G.corners(b));
    if(wall)rect({left:0,top:0,right:wall.length,bottom:wall.height});
    else for(const w of walls)pts.push(w,G.toPlan(w,w.length,0));
    for(const {o,box} of obstacles){
      if(!wall)rect(box);
      else if(o.wallId===wall.id)rect({left:o.along,right:o.along+o.width,top:wall.height-o.elevation-o.height,bottom:wall.height-o.elevation});
    }
    for(const item of items)if(!wall||wall.id===item.wall.id)rect(FC.drawingCanvas.itemBox(item,wall));
    let best=raw,d=16/Math.hypot(ctm.a,ctm.b);
    for(const p of pts){const n=Math.hypot(raw.x-p.x,raw.y-p.y);if(n<d){best=p;d=n;}}
    return {x:M.round(best.x),y:M.round(best.y)};
  }
  function wire(canvas,options,state,drawing,draw,commit){
    const mode=state.measure;
    if(!mode)return;
    const hint=node('p',{role:'status',class:'survey-hint'},mode.start?'Wskaż koniec wymiaru':'Wskaż początek wymiaru');
    canvas.before(hint);
    let start;
    canvas.addEventListener('pointerdown',e=>{e.stopImmediatePropagation();start=e;},true);
    canvas.addEventListener('pointerup',e=>{
      e.stopImmediatePropagation();
      if(!start||Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>14)return;
      const p=snap(canvas,options,e);
      if(!mode.start){mode.start=p;draw();return;}
      if(p.x===mode.start.x&&p.y===mode.start.y)return;
      const survey=drawing.survey||{readings:[],revisions:[]};
      const line={id:FC.utils.uid(),view:mode.view,...mode.start,x2:p.x,y2:p.y};
      const lines=[...(survey.lines||[]),line];
      if(lines.length>160){hint.textContent='Limit 160 wymiarów. Usuń niepotrzebny w pomiarach.';return;}
      void commit({...drawing,survey:{...survey,lines}},()=>{state.measure=null;});
    },true);
  }
  async function correct(drawing,commit,current){
    if(await FC.confirmBox.ask({title:'Rozpocząć korektę?',message:'Zachowam kopię obecnych ścian, otworów, instalacji i odczytów jako wersję wstępną. Dalsze zmiany trafią do wersji skorygowanej. Zapisz pomieszczenie po poprawkach.',confirmText:'Utwórz kopię',cancelText:'Anuluj'})&&current())
      await commit(M.correction(drawing),()=>{});
  }
  function jog(wall,drawing,commit,current){
    const form=node('form',{class:'studio-grid'}),out=node('p',{role:'status'});
    F.select(form,'Kierunek','sign',{'-1':'Wnęka','1':'Występ'},-1);
    for(const [k,n] of Object.entries({start:'Od początku',width:'Szerokość',depth:'Głębokość'}))FC.drawingEditorControls.field(form,n,k,null,1);
    form.append(out,node('button',{class:'btn btn-primary',type:'submit'},'Podziel ścianę'));
    form.onsubmit=async e=>{
      e.preventDefault();if(!current())return;
      try{
        const data=new FormData(form);
        if(await commit(M.jog(drawing,wall.id,...['start','width','depth','sign'].map(k=>+data.get(k))),()=>{}))FC.panelBox.close();
      }catch(err){out.textContent=err.message;}
    };
    FC.panelBox.open({title:G.wallName(wall),contentNode:form,dismissOnOverlay:false});
  }
  function print(drawing,initial=false){
    const walls=G.walls(drawing),obstacles=G.obstacles(drawing,walls),survey=drawing.survey||{};
    const doc=node('main'),version=initial?'wstępny':survey.initial?'skorygowany':'pomieszczenia';
    for(const wall of [null,...walls]){
      const page=node('section');doc.append(page);
      page.append(node('h1',{},'Pomiar '+version+' · '+(wall?G.wallName(wall):'Rzut z góry')+' · mm'));
      const canvas=FC.drawingCanvas.paint(page,{measurement:true,room:{drawing2d:drawing,cabinets:[]},walls,wall,items:[],surfaces:[],obstacles,warnings:new Map(),mode:'outline',zoom:100});
      canvas.removeAttribute('style');
      const row=t=>page.append(node('p',{},t));
      if(!wall){
        const info=M.limits(survey.readings||[]);
        row('Między końcami obrysu '+M.ends(drawing.walls)+' mm. P i S = odczyty do podłogi i sufitu od wspólnego poziomu lasera.'+(info.height==null?'':' Prześwit '+info.height+' mm.'));
        if(survey.accepted)row('Akceptacja · '+survey.accepted);
      }else{
        const a=M.corner(walls,walls.indexOf(wall));
        if(a!=null)row('Kąt '+a+'° · '+(wall.guide==='square'?'zabudowa prostopadła':'po ścianie'));
        if(wall.slope)row('Skos od '+wall.slope.low+' do '+wall.slope.high+' mm na odcinku '+wall.slope.run+' mm.');
        for(const {o,label} of obstacles.filter(t=>t.wall.id===wall.id)){
          const details=Object.entries(o.detail||{}).filter(([k])=>k!=='group').map(([k,v])=>(FC.surveyObstacles.names[k]||({note:'Uwagi',purpose:'Cel',pipe:'Przebieg',swing:'Otwieranie',units:'Liczba',intoWindow:'Blat we wnęce',removeSill:'Demontaż parapetu'}[k]||k))+' '+(v===true?'tak':({left:'lewe do środka',right:'prawe do środka',both:'obustronne',outsideLeft:'lewe na zewnątrz',outsideRight:'prawe na zewnątrz',horizontal:'poziomo',vertical:'pionowo'}[v]||v)));
          if(o.detail?.intoWindow)row('Blat 600 mm z zapasem 20 mm · minimum '+M.windowDepth(o).required+' mm'+(M.windowDepth(o).complete?'':' · sprawdź obie głębokości'));
          row([label,'X '+o.along,'Z '+o.elevation,o.width?o.width+' × '+o.height+(o.depth?' × '+o.depth:''):'',...details].filter(Boolean).join(' · '));
        }
        for(const r of survey.readings||[])if(r.wallId===wall.id)row((FC.drawingSurvey?.names?.[r.kind]||({floor:'Podłoga',ceiling:'Sufit',offset:'Ściana',width:'Szerokość',diagonal:'Przekątna','side-a':'Pierwsze ramię','side-b':'Drugie ramię',utility:'Instalacja'})[r.kind])+' · X '+r.along+' Y '+r.depth+' Z '+r.height+' · '+r.value+' '+r.note);
        for(const r of survey.notes||[])if(r.wallId===wall.id)row('Uwaga · '+r.along+'/'+r.height+' · '+r.note);
      }
      for(const l of survey.lines||[])if(l.view===(wall?.id||0))row((l.note||'Wymiar')+' · '+stat(l).label+(l.check==null?'':' · pomiar '+l.check+' · '+M.grade(stat(l).d)));
    }
    return FC.quotePdf.openPrintView('<!doctype html><html lang="pl"><meta charset="utf-8"><title>Pomiar</title><style>@page{size:A4 landscape;margin:12mm}body{font:10pt Arial;color:#14282e}p{margin:3pt 0;break-inside:avoid}section+section{break-before:page}svg{width:100%;height:110mm}svg text{font:bold 66px Arial;text-anchor:middle}svg line,svg rect,svg polygon{stroke:#33515b;stroke-width:1.6;vector-effect:non-scaling-stroke}rect,polygon{fill:#eaf3f4}</style>'+doc.outerHTML+'</html>');
  }
  FC.surveyView={wire,paint,preset,print,correct,jog,stat};
})(window);
