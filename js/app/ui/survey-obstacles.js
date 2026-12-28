(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},G=FC.drawingGeometry,M=FC.surveyMath,F=FC.surveyFields;
  const node=(...a)=>FC.drawingEditorControls.node(...a);
  const names={right:'Do prawego narożnika',topWidth:'Szerokość u góry',midWidth:'Szerokość pośrodku',sillL:'Parapet lewy',sillR:'Parapet prawy',recessL:'Głębokość lewa',recessR:'Głębokość prawa',lipL:'Wysunięcie lewe',lipR:'Wysunięcie prawe',sashL:'Spód skrzydła L',sashR:'Spód skrzydła P',frameL:'Pod ramą L',frameR:'Pod ramą P',frameWidth:'Szerokość przy ramie',rearShift:'Przesunięcie przy ramie',trimLeft:'Opaska lewa',trimRight:'Opaska prawa',trimDepth:'Wystawanie opaski',leaf:'Szerokość skrzydła',handleHeight:'Wysokość klamki',handleDepth:'Wystawanie klamki',diameter:'Średnica',protrusion:'Wysunięcie',faceWidth:'Szerokość ramki',faceHeight:'Wysokość ramki',reveal:'Głębokość otworu',thickness:'Grubość parapetu',jambL:'Lewa krawędź u góry',jambR:'Prawa krawędź u góry',midL:'Lewa krawędź w połowie',midR:'Prawa krawędź w połowie'};
  const spatial=k=>['beam','column','box','pipe','other','radiator'].includes(k);
  function fields(box,form,kind,o,walls,drawing){
    const d=o.detail||{},point=G.isConnection({kind}),door=['door','passage'].includes(kind),win=kind==='window';
    const find=name=>box.querySelector('[name="'+name+'"]');
    const wall=()=>walls.find(w=>w.id===+find('wallId').value);
    const add=(parent,keys)=>keys.split(' ').map(k=>F.number(parent,names[k],k,d[k],k==='rearShift'?-99999:0));
    const x=find('along'),z=find('elevation'),width=find('width'),height=find('height');
    if(door){
      x.parentNode.firstChild.textContent='Do zewnętrznej krawędzi opaski (mm)';
      width.parentNode.firstChild.textContent='Szerokość z opaskami (mm)';
    }
    const reference=F.section(box,'Punkt odniesienia');
    const horiz=F.select(reference,'Odległość od','axisX',{start:'Początku ściany',end:'Końca ściany',laser:'Pionu lasera'});
    const line=F.number(reference,'Pion lasera od początku','zeroX',null);
    if(point)F.select(reference,'Poziomo do','edgeX',{center:'Środka',left:'Lewej krawędzi',right:'Prawej krawędzi'});
    if(z){
      const vertical=F.select(reference,'Wysokość od','axisZ',{floor:'Podłogi',ceiling:'Sufitu w dół',laser:'Lasera (+ góra, − dół)'});
      F.number(reference,'Poziom lasera nad podłogą','zeroZ',drawing.survey?.zero==null?null:M.round(drawing.survey.zero+(drawing.survey.transfer||0)));
      if(point)F.select(reference,'Pionowo do','edgeZ',{center:'Środka',bottom:'Dołu',top:'Góry'});
      vertical.onchange=()=>{for(const k of ['sillL','sillR','sashL','sashR','frameL','frameR'])if(find(k))find(k).min=vertical.value==='laser'?-99999:0;
        z.min=vertical.value==='laser'?-99999:0;z.parentNode.firstChild.textContent='Odczyt od wybranej bazy (mm)';};
    }
    horiz.onchange=()=>{x.min=horiz.value==='laser'?-99999:0;line.required=horiz.value==='laser';x.parentNode.firstChild.textContent='Odczyt od wybranej bazy (mm)';};
    if(win||door){
      const [right]=add(box,'right'),status=node('output',{class:'drawing2d-form-note'});
      box.append(status);
      let auto;
      box.addEventListener('input',e=>{
        if(![x,right,width,find('wallId')].includes(e.target)||horiz.value!=='start')return;
        if(auto===e.target)auto=null;
        const values=[x,width,right],missing=values.filter(f=>!f.value);
        if(missing.length===1)auto=missing[0];
        if(auto&&values.filter(f=>f!==auto).every(f=>f.value)){
          auto.value=M.round(wall().length-values.filter(f=>f!==auto).reduce((s,f)=>s+Number(f.value),0));
        }
        const diff=M.round(values.reduce((s,f)=>s+Number(f.value),0)-wall().length);
        status.textContent=values.every(f=>f.value)?M.grade(diff)+' · suma względem ściany '+diff+' mm':'';
      });
      if(win){
        add(box,'sillL sillR recessL recessR lipL lipR sashL sashR');
        F.tick(box,'Parapet do demontażu','removeSill',d.removeSill);
        const into=F.tick(box,'Blat we wnęce','intoWindow',d.intoWindow);
        const info=node('output');box.append(info);
        const show=()=>{
          const get=k=>find(k).value?Number(find(k).value):null;
          const {required,stock,complete}=M.windowDepth({detail:{recessL:get('recessL'),recessR:get('recessR')}});
          info.textContent=into.checked?'Blat 600 + wnęka + 20 mm · min. '+required+' mm · '+(stock?'format '+stock+' mm':'sprawdź format specjalny')+(complete?'':' · sprawdź obie głębokości'):'';
        };
        box.addEventListener('input',show);show();
        const more=F.section(box,'Pomiary szczegółowe');
        add(more,'frameL frameR thickness frameWidth rearShift topWidth midWidth jambL midL midR jambR');
        more.append(node('p',{},'Krawędzie od początku ściany. Wysokości od podłogi lub względem wybranego poziomu lasera.'));
        box.addEventListener('input',()=>{
          const points=['sillL','sillR'].map(k=>find(k).value).filter(Boolean).map(Number);
          if(points.length&&!z.value)z.value=Math.min(...points);
        });
      }else add(box,'trimLeft trimRight trimDepth reveal');
      if(kind!=='passage'){
        const motion=F.section(box,'Otwieranie');
        F.select(motion,'Zawiasy i kierunek','swing',{none:'Nie określono',left:'Lewe do środka',right:'Prawe do środka',both:'Dwa skrzydła',outsideLeft:'Lewe na zewnątrz',outsideRight:'Prawe na zewnątrz'},d.swing);
        add(motion,'leaf handleHeight handleDepth');
      }
    }else if(point){
      add(box,'diameter protrusion faceWidth faceHeight');
      if(kind==='socket'){
        const count=F.number(box,'Liczba gniazd','units',d.units||1,1);count.step=1;count.max=20;count.parentNode.firstChild.textContent='Liczba gniazd';
        F.select(box,'Układ','pipe',{horizontal:'Poziomy',vertical:'Pionowy'},d.pipe);
      }
    }else if(kind!=='radiator'){
      FC.drawingEditorControls.field(box,'Głębokość','depth',o.depth,1);
      if(kind==='pipe')F.select(box,'Przebieg rury','pipe',{horizontal:'Poziomy',vertical:'Pionowy'},d.pipe);
    }
    F.text(box,'Przeznaczenie / nazwa','purpose',d.purpose);
    F.text(box,'Notatka','note',d.note);
    if(d.group)F.tick(box,'Przesuń cały zestaw o tę samą odległość','moveKit');
    if(!o.id&&['cold','hot','drain'].includes(kind)){
      const kit=F.section(box,'Zestaw woda i odpływ');
      F.tick(kit,'Dodaj pozostałe punkty','kit');
      for(const k of ['cold','hot','drain'].filter(k=>k!==kind)){
        F.number(kit,G.obstacleNames[k]+' od początku',k+'X');
        F.number(kit,G.obstacleNames[k]+' od podłogi',k+'Z');
      }
    }
    for(const f of box.querySelectorAll('input[type=number]')){if(f.name!=='units')f.step='0.01';f.inputMode='decimal';}
  }
  function parse(data,kind,id,walls,prior){
    const wallId=+data.get('wallId'),wall=walls.find(w=>w.id===wallId),d={};
    const has=k=>data.has(k)&&!!data.get(k).trim(),num=k=>Number(data.get(k));
    for(const key of [...Object.keys(names),'units'])if(has(key))d[key]=num(key);
    for(const k of ['purpose','note','pipe','swing'])if(has(k)&&data.get(k)!=='none')d[k]=data.get(k).trim();
    for(const k of ['removeSill','intoWindow'])if(has(k))d[k]=true;
    const point=G.isConnection({kind}),w=num('width'),h=num('height'),ax=data.get('axisX'),az=data.get('axisZ');
    let x=num('along'),z=num('elevation');
    if(ax==='end')x=wall.length-x-w;
    if(ax==='laser')x+=num('zeroX');
    if(az==='ceiling')z=wall.height-z-h;
    if(az==='laser'){
      if(!has('zeroZ'))throw Error('Podaj wysokość poziomu lasera.');
      z+=num('zeroZ');
      for(const k of ['sillL','sillR','sashL','sashR','frameL','frameR'])if(d[k]!=null)d[k]=M.round(d[k]+num('zeroZ'));
    }
    if(point){
      for(const axis of ['X','Z']){
        const edge=data.get('edge'+axis);if(!edge||edge==='center')continue;
        const dim=d[axis==='X'?'faceWidth':'faceHeight']||d.diameter;
        if(!dim)throw Error('Podaj średnicę lub wymiar ramki dla wybranej krawędzi.');
        if(axis==='X')x+=dim*(edge==='left'?.5:-.5);else z+=dim*(edge==='bottom'?.5:-.5);
      }
    }
    if(x<0||z<0||point&&(x>wall.length||z>wall.height))throw Error('Sprawdź położenie względem wybranej bazy.');
    const next={id,kind,wallId,along:M.round(x),width:w,height:h,elevation:M.round(z)};
    if(spatial(kind))next.depth=num('depth');
    if(prior?.detail?.group)d.group=prior.detail.group;
    const points=[next];
    if(data.has('kit')){
      d.group=id;
      for(const k of ['cold','hot','drain'].filter(k=>k!==kind)){
        if(!has(k+'X')||!has(k+'Z')||num(k+'X')>wall.length||num(k+'Z')>wall.height)throw Error('Uzupełnij położenie punktów zestawu.');
        points.push({id:'obs_'+FC.utils.uid(),kind:k,wallId,along:num(k+'X'),elevation:num(k+'Z'),width:0,height:0,detail:{group:id}});
      }
    }
    if(Object.keys(d).length)next.detail=d;
    return points;
  }
  function update(records,prior,next,data,walls){
    if(!prior.detail?.group||!data.has('moveKit'))return records.map(o=>o.id===next.id?next:o);
    const w=walls.find(w=>w.id===next.wallId);
    return records.map(o=>{
      if(o.id===next.id)return next;
      if(o.detail?.group!==prior.detail.group||o.wallId!==prior.wallId)return o;
      const along=M.round(o.along+next.along-prior.along),elevation=M.round(o.elevation+next.elevation-prior.elevation);
      if(along<0||along>w.length||elevation<0||elevation>w.height)throw Error('Zestaw wychodzi poza ścianę.');
      return {...o,wallId:w.id,along,elevation};
    });
  }
  FC.surveyObstacles={fields,parse,names,update};
})(window);
