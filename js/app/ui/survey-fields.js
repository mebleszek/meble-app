(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},G=FC.drawingGeometry,M=FC.surveyMath;
  const node=(...a)=>FC.drawingEditorControls.node(...a);
  function number(parent,title,key,value,min=0){
    const f=FC.drawingEditorControls.field(parent,title,key,value,min);
    f.required=false;f.step='0.01';f.inputMode='decimal';f.max='99999';return f;
  }
  function select(parent,title,name,options,value){
    const wrapper=node('label',{},title),f=node('select',{name});
    for(const [k,v] of Object.entries(options))f.append(node('option',{value:k},v));
    if(value!=null)f.value=value;wrapper.append(f);parent.append(wrapper);return f;
  }
  function section(parent,title){
    const d=node('details',{style:'grid-column:1/-1'});d.append(node('summary',{},title));
    const box=node('div',{class:'studio-grid'});d.append(box);parent.append(d);return box;
  }
  function tick(parent,title,name,value){
    const l=node('label',{},title),f=node('input',{name,type:'checkbox'});f.checked=!!value;l.prepend(f);parent.append(l);return f;
  }
  function text(parent,title,name,value){
    const l=node('label',{},title),f=node('input',{name,maxlength:160});f.value=value||'';l.append(f);parent.append(l);return f;
  }
  function wallFields(fields,state,wall,walls){
    const side=state.wallForm,edit=side==='edit',i=edit?walls.indexOf(wall):-1;
    const base=walls.findIndex(w=>w.id===1),left=edit?i<base:side==='left',sign=left?-1:1;
    const parent=side==='first'?null:edit?i===base?null:walls[i-sign]:wall;
    const ref=parent?G.heading(parent):0;
    const dir=edit?G.heading(wall):parent?G.degrees(ref+90*sign):0;
    const compass=node('div',{class:'survey-compass'}),offset=left?180:0;
    const bearing=number(fields,'Kierunek na rzucie (°)','bearing',G.degrees(dir+offset));bearing.max=359.99;bearing.required=true;
    bearing.parentNode.firstChild.textContent='Kierunek na rzucie (°)';
    fields.append(compass);
    const angle=parent?number(fields,'Kąt narożnika','cornerAngle',edit?M.corner(walls,i):90):null;
    const result=node('output',{class:'drawing2d-form-note'});
    function update(){
      for(const b of compass.children)b.setAttribute('aria-pressed',String(Number(b.dataset.angle)===bearing.valueAsNumber));
      if(angle){
        angle.value=G.degrees(180-sign*(bearing.valueAsNumber-offset-ref));
        const loss=600/Math.tan(Number(angle.value)*Math.PI/180);
        result.textContent=Number(angle.value)>0&&Number(angle.value)<180?'Na głębokości 600 mm zmiana szerokości wynosi '+M.round(-loss)+' mm.':'Sprawdź kierunek na podglądzie.';
      }
    }
    function change(v){bearing.value=G.degrees(v);bearing.dispatchEvent(new Event('input',{bubbles:true}));}
    bearing.oninput=update;
    for(const [a,label] of [[225,'↖'],[270,'↑'],[315,'↗'],[180,'←'],[0,'→'],[135,'↙'],[90,'↓'],[45,'↘']]){
      const b=node('button',{type:'button','data-angle':a,'aria-label':'Kierunek '+a+'°'},label);b.onclick=()=>change(a);compass.append(b);
    }
    if(angle){
      angle.max=359.99;angle.min=.01;angle.required=true;angle.parentNode.firstChild.textContent='Kąt narożnika (°)';
      angle.oninput=()=>{
        if(!angle.value||!angle.validity.valid)return;
        const value=angle.value;
        change(ref+offset+sign*(180-Number(value)));
        angle.value=value;
      };
      fields.append(result);
      const box=section(fields,'Zmierz kąt'),data=edit?wall.angleData||{}:{};
      const mode=select(box,'Źródło','angleSource',{manual:'Kierunek lub kąt',triangle:'Dwa ramiona i przekątna',laser:'Laser prostopadły'},edit?wall.angleSource||'manual':null);
      for(const [key,title] of Object.entries({a:'Ramię pierwsze',b:'Ramię drugie',c:'Przekątna',span:'Rozstaw odczytów lasera',delta:'Ubytek szerokości (+) lub przyrost (−)'}))
        number(box,title,key,data[key],key==='delta'?-99999:0);
      box.append(node('p',{},'Mierz na jednym poziomie. Dla lasera wpisz pierwszy odstęp od ściany minus drugi, idąc od narożnika.'));
      const apply=node('button',{type:'button'},'Oblicz i zastosuj kąt');
      const status=node('output');box.append(apply,status);
      apply.onclick=()=>{
        try{const a=measure(new FormData(bearing.form));if(a==null)throw Error('Wybierz metodę pomiaru.');
          change(ref+offset+sign*(180-a));status.textContent='Kąt '+a+'°';
        }catch(e){status.textContent=e.message;}
      };
      select(fields,'Prowadzenie zabudowy','guide',{square:'Kąty proste względem A',wall:'Po ścianie'},edit?wall.guide||'wall':'square');
    }
    update();
    const slope=section(fields,'Skos sufitu'),s=edit?wall.slope||{}:{};
    const on=tick(slope,'Uwzględnij skos','slope',s.run);
    for(const [k,title] of Object.entries({low:'Wysokość przy ścianie',high:'Wysokość w głębi',run:'Zasięg skosu od ściany',endLow:'Na drugim końcu ściany',endHigh:'Na drugim końcu w głębi'}))
      number(slope,title,k,s[k],1);
    const slopeResult=node('output');slope.append(slopeResult);
    slope.oninput=()=>{const f=new FormData(on.form),run=+f.get('run');
      slopeResult.textContent=run?'Kąt skosu '+M.round(Math.atan2(+f.get('high')-f.get('low'),run)*180/Math.PI)+'°':'';};
    if(!edit)tick(fields,'Kontynuuj dodawanie','continuous',state.continuous);
  }
  function measure(d){
    if(d.get('angleSource')==='triangle')return M.round(M.angle(+d.get('a'),+d.get('b'),+d.get('c')));
    if(d.get('angleSource')==='laser'){
      if(!(+d.get('span')>0)||!d.get('delta'))throw Error('Podaj rozstaw i różnicę odczytów.');
      return M.round(90-Math.atan2(+d.get('delta'),+d.get('span'))*180/Math.PI);
    }
  }
  function wallData(next,d,state,rows){
    const left=state.wallForm==='left'||state.wallForm==='edit'&&rows.findIndex(w=>w.id===next.id)<rows.findIndex(w=>w.id===1);
    next.bearing=G.degrees(+d.get('bearing')+(left?180:0));
    if(d.has('guide'))next.guide=d.get('guide');
    const a=measure(d);
    if(a!=null){
      if(a!==+d.get('cornerAngle'))throw Error('Zastosuj obliczony kąt albo wybierz ręczny kierunek.');
      next.angleSource=d.get('angleSource');
      next.angleData=Object.fromEntries((next.angleSource==='laser'?['span','delta']:['a','b','c']).map(k=>[k,+d.get(k)]));
    }else if(d.has('guide'))next.angleSource='manual';
    if(d.has('slope')){
      next.slope={};
      for(const k of ['low','high','run','endLow','endHigh'])if(d.get(k))next.slope[k]=+d.get(k);
      const s=next.slope;
      if(!s.low||!s.high||!s.run||Math.max(s.low,s.high,s.endLow||0,s.endHigh||0)>next.height)throw Error('Sprawdź wysokości i zasięg skosu.');
    }
    const before=G.walls({walls:rows}),i=rows.findIndex(w=>w.id===next.id),base=rows.findIndex(w=>w.id===1);
    const delta=i<0?0:next.bearing-G.heading(before[i]);
    return G.wallRows(rows.map((w,j)=>({...w,bearing:G.degrees(G.heading(before[j])+
      (i===base||i>=0&&(i<base?j<i:j>i)?delta:0))})),state.wallForm,next);
  }
  FC.surveyFields={number,select,section,tick,text,wallFields,wallData};
})(window);
