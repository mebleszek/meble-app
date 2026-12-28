(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},F=FC.surveyFields,M=FC.surveyMath,G=FC.drawingGeometry;
  const node=(...args)=>FC.drawingEditorControls.node(...args);
  const uid=()=>'m-'+root.crypto.randomUUID();
  const button=(area,t,fn)=>{
    const b=node('button',{type:'button',class:'btn'},t);area.append(b);b.onclick=fn;return b;
  };
  const adjust=(kind,v,transfer=0)=>M.round(v+(kind==='floor'?-transfer:kind==='ceiling'?transfer:0));
  function mount({area,walls,drawing,survey,wallSelect,render}){
    const wall=()=>walls.find(w=>w.id===+wallSelect.value);
    const box=node('div'),summary=node('p'),messages=node('p',{role:'status'});area.append(summary,box);
    const laser=F.section(box,'Poziom lasera'),zero=F.number(laser,'Od podłogi w punkcie bazowym','zero',survey.zero);
    zero.oninput=()=>{if(zero.value&&zero.validity.valid)survey.zero=+zero.value;else delete survey.zero;render();};
    const transfer=node('p');laser.append(transfer);
    const old=F.number(laser,'Do wspólnego znaku przed zmianą (+ w górę)','old',null,-99999);
    const now=F.number(laser,'Do tego samego znaku po zmianie','now',null,-99999);
    button(laser,'Przenieś poziom',()=>{
      if(![old,now].every(f=>f.value&&f.reportValidity()))return;
      const n=M.round((survey.transfer||0)+Number(old.value)-Number(now.value));
      if(Math.abs(n)>99999){transfer.textContent='Sprawdź odczyty.';return;}
      survey.transfer=n;old.value=now.value='';render();
    });
    const grid=F.section(box,'Punkty co 500 lub 1000 mm');
    const type=F.select(grid,'Seria','series',{offset:'Ściana względem lasera',floor:'Od lasera do podłogi',ceiling:'Od lasera do sufitu'});
    const step=F.number(grid,'Rozstaw','step',500,50),depth=F.number(grid,'Od ściany (0 lub linia nóżek)','depth',0);
    const z=F.number(grid,'Wysokość pomiaru ściany','z',900),points=node('div',{class:'studio-grid'});
    grid.append(node('p',{},'Puste pola zostają pominięte. Dowolny dodatkowy punkt dodasz poniżej.'),points,messages);
    function rebuild(){
      points.replaceChildren();if(!step.value||!step.validity.valid)return;
      if(wall().length>Number(step.value)*159){messages.textContent='Zwiększ odstęp między punktami.';return;}
      const xs=M.stations(wall().length,Number(step.value));
      if(xs.length>160){messages.textContent='Zwiększ odstęp między punktami.';return;}
      for(const x of xs)F.number(points,'X '+M.round(x)+' · odczyt','p'+M.round(x),null,type.value==='offset'?-99999:0);
    }
    type.onchange=()=>{step.value=type.value==='offset'?500:1000;z.value=type.value==='offset'?900:0;rebuild();};
    step.onchange=rebuild;wallSelect.addEventListener('change',rebuild);rebuild();
    button(grid,'Dodaj serię',()=>{
      const inputs=[...points.querySelectorAll('input')].filter(f=>f.value!=='');
      if(!inputs.length||![...inputs,depth,z].every(f=>f.reportValidity()))return;
      if(inputs.length+survey.readings.length>160){messages.textContent='Maksymalnie 160 odczytów.';return;}
      const rows=inputs.map(f=>({id:uid(),kind:type.value,along:+f.name.slice(1),height:+z.value,depth:+depth.value,
        value:adjust(type.value,+f.value,survey.transfer),source:'laser',note:'Seria'}));
      if(rows.some(r=>Math.abs(r.value)>99999||r.kind!=='offset'&&r.value<0)){messages.textContent='Sprawdź bazę lasera.';return;}
      survey.readings.push(...rows.map(r=>({...r,wallId:wall().id})));messages.textContent='Dodano punktów · '+rows.length;rebuild();render();
    });
    const notes=F.section(box,'Notatki i lokalizacja punktu'),x=F.number(notes,'Od początku ściany','x',0),h=F.number(notes,'Wysokość','h',0);
    const message=F.text(notes,'Opis','annotation'),na=F.number(notes,'Od lewego końca ściany','a'),nb=F.number(notes,'Od prawego końca','b');
    const side=F.select(notes,'Położenie','side',{'1':'W pomieszczeniu','-1':'Po drugiej stronie'});
    const location=node('output');notes.append(location);
    button(notes,'Wyznacz z dwóch odległości',()=>{
      try{
        const p=M.locate(+na.value,+nb.value,wall().length,+side.value);
        location.textContent='X '+p.x+' · od ściany '+p.y+' mm';
        x.value=p.x;message.value=location.textContent;
      }catch(e){location.textContent=e.message;}
    });
    button(notes,'Dodaj notatkę',()=>{
      if(!message.value.trim()||![x,h].every(f=>f.reportValidity())||(survey.notes||[]).length>=160)return;
      (survey.notes??=[]).push({id:uid(),wallId:wall().id,along:+x.value,height:+h.value,note:message.value.trim()});
      message.value='';render();
    });
    const list=node('div');notes.append(list);
    const controls=F.section(box,'Kontrola wymiarów i obrysu'),lines=node('div'),status=node('p');
    controls.append(status,lines);
    const end=F.number(controls,'Pomiar między wolnymi końcami','end');
    button(controls,'Porównaj z obrysem',()=>{
      if(!end.value||!end.reportValidity()||(survey.lines||[]).length>=160)return;
      const start=walls[0],last=walls.at(-1),b=G.toPlan(last,last.length,0);
      (survey.lines??=[]).push({id:uid(),view:0,x:M.round(start.x),y:M.round(start.y),x2:M.round(b.x),y2:M.round(b.y),check:+end.value,note:'Domknięcie'});
      delete survey.accepted;render();
    });
    const accept=F.text(controls,'Akceptuję rozbieżność · uzasadnienie','accepted',survey.accepted);
    accept.oninput=()=>{if(accept.value.trim())survey.accepted=accept.value.trim();else delete survey.accepted;render();};
    const remove=(parent,arr,r)=>button(parent,'Usuń',()=>{arr.splice(arr.indexOf(r),1);delete survey.accepted;render();});
    function update(){
      transfer.textContent='Przesunięcie lasera względem bazy · '+(survey.transfer||0)+' mm. Nowe odczyty laserowe przeliczam do pierwszego poziomu.';
      const l=M.limits(survey.readings),fit=M.cornerFit(walls,wall().id,40);
      summary.textContent=(survey.initial?'Wersja skorygowana. ':'')+'Całe pomieszczenie · najwyższa podłoga '+(l.top??'—')+' · najniższy sufit '+(l.low??'—')+' · prześwit '+(l.height??'—')+' mm od wspólnej bazy.'+
        (fit?' Blenda 40 mm · różnica '+fit.diff+' mm · '+fit.method+'.':'');
      list.replaceChildren();lines.replaceChildren();
      for(const r of survey.notes||[])if(r.wallId===wall().id){
        const p=node('p',{},r.along+' / '+r.height+' · '+r.note);list.append(p);remove(p,survey.notes,r);
      }
      status.textContent='Odległość między końcami '+M.ends(drawing.walls)+' mm. Wymiary z rzutu i widoków ścian dotyczą chwili wskazania punktów. Po zmianie geometrii sprawdź je ponownie.';
      for(const r of survey.lines||[]){
        const p=node('div'),desc=node('p'),name=r.view?G.wallName(r.view,walls):'Rzut';
        const check=F.number(p,'Odczyt kontrolny','check',r.check),note=F.text(p,'Opis','note',r.note);
        const show=()=>{const s=FC.surveyView.stat(r);desc.style.color=s.color;desc.textContent=name+' · '+s.label+(r.check==null?'':' · '+M.grade(s.d));};
        p.prepend(desc);show();
        check.oninput=()=>{
          if(!check.validity.valid)return;
          if(check.value)r.check=+check.value;else delete r.check;
          delete survey.accepted;accept.value='';show();render(false);
        };
        note.oninput=()=>{r.note=note.value;render(false);};
        remove(p,survey.lines,r);lines.append(p);
      }
    }
    return update;
  }
  FC.surveyGrid={mount,adjust};
})(window);
