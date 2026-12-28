(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const names={width:'Szerokość wnęki',floor:'Od lasera w dół do podłogi',ceiling:'Od lasera w górę do sufitu',offset:'Odchylenie ściany od bazy',
    'side-a':'Pierwsze ramię narożnika','side-b':'Drugie ramię narożnika',diagonal:'Przekątna narożnika',utility:'Położenie przyłącza'};

  function summarize(readings){
    const values=kind=>readings.filter(row=>row.kind===kind).map(row=>row.value);
    const w=values('width'),floor=values('floor'),ceiling=values('ceiling'),offset=values('offset');
    const range=list=>list.length>1?Math.max(...list)-Math.min(...list):null;
    const corner=['side-a','side-b','diagonal'].map(kind=>readings.findLast(row=>row.kind===kind));
    const [a,b,d]=corner.map(row=>row?.value);
    const angle=!(a&&b&&d)?null:new Set(corner.map(row=>row.height)).size!==1||d>=a+b||d<=Math.abs(a-b)?false:Math.acos((a*a+b*b-d*d)/(2*a*b))*180/Math.PI;
    return {minimum:w.length?Math.min(...w):null,envelope:floor.length&&ceiling.length?Math.min(...floor)+Math.min(...ceiling):null,angle,
      widthRange:range(w),floorRange:range(floor),ceilingRange:range(ceiling),wallRange:range(offset)};
  }

  function fittingAdvice(readings,nominal){
    const {widthRange,floorRange,ceilingRange,wallRange}=summarize(readings);
    return [['Boczna · szerokość',widthRange],['Boczna · wysokość',floorRange===null&&ceilingRange===null?null:(floorRange||0)+(ceilingRange||0)],
      ['Górna · wysokość',ceilingRange],['Cokół · wysokość',floorRange],['Krawędź przy ścianie · głębokość',wallRange]]
      .filter(([,n])=>n!==null).map(([label,allowance])=>({label,allowance,
        stock:label==='Boczna · szerokość'&&nominal>0?nominal+allowance:null}));
  }

  function open({walls,wall,drawing,allowed,save}){
    const {node,field}=FC.drawingEditorControls;
    if(!walls.length)return FC.infoBox.open({title:'Pomiar pomieszczenia',message:'Najpierw dodaj pierwszą ścianę na rysunku.',okOnly:true});
    const before=drawing.survey||{readings:[],revisions:[]},survey=structuredClone(before);
    const content=node('div',{class:'panel-box-form drawing-survey'}),area=node('div',{class:'panel-box-form__scroll'});
    const input=node('form',{class:'studio-grid'}),wallSelect=node('select',{name:'wallId'}),kindSelect=node('select',{name:'kind'}),source=node('select',{name:'source'});
    for(const row of walls)wallSelect.append(node('option',{value:row.id},FC.drawingGeometry.wallName(row)));
    wallSelect.value=String(wall?.id||walls[0].id);
    for(const [kind,label] of Object.entries(names))kindSelect.append(node('option',{value:kind},label));
    source.append(node('option',{value:'manual'},'Pomiar ręczny'),node('option',{value:'laser'},'Odczyt lasera'));
    function select(label,control){const el=node('label',{class:'studio-field'},label);el.append(control);return el;}
    area.append(select('Ściana',wallSelect));
    input.append(select('Rodzaj odczytu',kindSelect),select('Źródło',source));
    field(input,'Od początku ściany','along',0,0);
    field(input,'Głębokość punktu','depth',0,0);
    field(input,'Wysokość punktu','height',0,0);
    field(input,'Odczyt','value','',-99999);
    const note=node('input',{name:'note',maxlength:160,type:'text'});input.append(select('Notatka i punkt odniesienia',note));
    const add=node('button',{class:'btn btn-primary',type:'submit'},'Dodaj odczyt');input.append(add);
    const status=node('p',{role:'status'}),listing=node('div'),footer=node('div',{class:'panel-box-form__footer'});
    const fitting=node('fieldset',{class:'studio-grid'}),fittingRows=node('div',{role:'status'});
    const commonBase=node('input',{type:'checkbox'}),baseLabel=node('label',{},'Odczyty zatwierdzone z tej samej bazy');
    baseLabel.prepend(commonBase);fitting.append(node('legend',{},'Podpowiedź blend i naddatków'),baseLabel);
    const nominal=field(fitting,'Nominalna szerokość blendy bocznej','fittingNominal','',1);
    fitting.append(fittingRows);
    const saveBtn=node('button',{type:'button',class:'btn btn-success'},'Zapisz pomiary');
    const approve=node('button',{type:'button',class:'btn btn-primary'},'Zatwierdź wersję pomiaru');
    let writing=false;
    const dirty=()=>JSON.stringify(survey)!==JSON.stringify(before);
    const update=FC.surveyGrid.mount({area,walls,drawing,survey,wallSelect,render});
    for(const f of input.querySelectorAll('input[type=number]')){f.step='.01';f.inputMode='decimal';}
    function render(redraw=true){
      if(redraw)update();
      const confirmed=survey.revisions.at(-1)||0,rows=survey.readings.filter(row=>row.wallId===Number(wallSelect.value));
      const {minimum,envelope,angle,widthRange,floorRange,ceilingRange,wallRange}=summarize(rows);
      listing.replaceChildren(node('h3',{},'Odczyty dla wybranej ściany'));
      if(minimum!==null)listing.append(node('p',{},'Najmniejsza zmierzona szerokość · '+minimum+' mm'));
      if(envelope!==null)listing.append(node('p',{},'Przestrzeń między najwyższą podłogą a najniższym sufitem · '+envelope+' mm'));
      const spread=[['Szerokość wnęki',widthRange],['Poziom podłogi',floorRange],['Poziom sufitu',ceilingRange],['Odchylenie ściany',wallRange]]
        .filter(([,n])=>n!==null);
      if(spread.length){
        const changes=node('ul',{});
        for(const [label,value] of spread)changes.append(node('li',{},label+' · '+value+' mm'));
        listing.append(node('h4',{},'Różnice między skrajnymi odczytami'),changes,
          node('p',{},'Porównuj punkty mierzone od tej samej bazy. Różnice pomagają ustalić naddatek do docinki blend.'));
      }
      if(angle!==null)listing.append(node('p',{},angle===false?'Sprawdź ramiona, przekątną i wspólną wysokość narożnika.':'Kąt narożnika · '+angle.toFixed(2)+'°'));
      if(!rows.length)listing.append(node('p',{},'Brak odczytów.'));
      for(const row of rows){
        const index=survey.readings.indexOf(row),line=node('p',{},`${names[row.kind]} · ${row.value} mm · X ${row.along}, Y ${row.depth}, Z ${row.height}${row.note?' · '+row.note:''}${index<confirmed?' · zatwierdzony':''} `);
        if(index>=confirmed||survey.initial){const remove=node('button',{type:'button',class:'btn'},'Usuń');remove.onclick=()=>{survey.readings.splice(index,1);
          survey.revisions=[...new Set(survey.revisions.map(n=>n>index?n-1:n).filter(Boolean))];render();};line.append(remove);}
        listing.append(line);
      }
      add.disabled=survey.readings.length>=160;
      saveBtn.disabled=writing||!dirty();approve.disabled=writing||survey.readings.length===confirmed;
    }
    function renderFitting(){
      fittingRows.replaceChildren();
      if(!commonBase.checked)return;
      const confirmed=survey.readings.slice(0,survey.revisions.at(-1)||0).filter(row=>row.wallId===Number(wallSelect.value));
      const matches=fittingAdvice(confirmed,Number(nominal.value));
      if(!matches.length)fittingRows.append(node('p',{},'Potrzebne są co najmniej dwa zatwierdzone odczyty tego samego wymiaru.'));
      for(const row of matches)fittingRows.append(node('p',{},`${row.label} · zapas z pomiaru ${row.allowance} mm${row.stock===null?'':` · formatka ${row.stock} mm`}`));
    }
    commonBase.onchange=nominal.oninput=renderFitting;
    wallSelect.addEventListener('change',()=>{commonBase.checked=false;render();renderFitting();});
    input.addEventListener('submit',event=>{
      event.preventDefault();const data=new FormData(input),kind=String(data.get('kind'));
      const raw=String(data.get('value')||'').trim(),value=FC.surveyGrid.adjust(kind,Number(raw),source.value==='laser'?survey.transfer:0),fields=['along','depth','height'];
      const coordinates=Object.fromEntries(fields.map(key=>[key,Number(data.get(key))]));
      const bounds=kind==='offset'?-99999:['width','side-a','side-b','diagonal'].includes(kind)?1:0;
      if(!raw||!Number.isFinite(value)||value<bounds||value>99999||Object.values(coordinates).some(n=>!Number.isFinite(n)||n<0||n>99999)){
        status.textContent='Wpisz poprawny odczyt i położenie w milimetrach.';return;
      }
      if(survey.readings.length>=160)return;
      survey.readings.push({id:'m-'+root.crypto.randomUUID(),wallId:Number(wallSelect.value),kind,...coordinates,value,source:source.value,note:note.value.trim()});
      input.elements.namedItem('value').value='';status.textContent='';render();
    });
    async function persist(verify){
      if(writing||!allowed())return;
      if(survey.lines?.some(l=>l.check!=null&&Math.abs(FC.surveyView.stat(l).d)>2)&&!survey.accepted){
        if(!await FC.confirmBox.ask({title:'Rozbieżność pomiaru',message:'Wymiar kontrolny różni się o ponad 2 mm. Zachować odczyty mimo różnicy?',confirmText:'Zachowaj',cancelText:'Wróć'})||!allowed())return;
        survey.accepted='Potwierdzono mimo rozbieżności.';
      }
      const next=structuredClone(survey);
      if(verify)next.revisions.push(next.readings.length);
      writing=true;render();
      try{
        if(await save({...drawing,survey:next})){FC.panelBox.close();return;}
        status.textContent='Pomiar pozostał w formularzu. Sprawdź zapis pomieszczenia.';
      }catch(error){status.textContent=error.message||'Nie potwierdzono zapisu pomiaru.';}
      finally{writing=false;render();}
    }
    saveBtn.onclick=()=>persist(false);approve.onclick=()=>persist(true);
    area.append(input,status,listing,fitting);footer.append(saveBtn,approve);content.append(area,footer);render();
    FC.panelBox.open({title:'Pomiar pomieszczenia',contentNode:content,boxClass:'panel-box--rozrys',dismissOnOverlay:false,
      beforeClose:()=>!writing&&(!dirty()||FC.confirmBox.ask({title:'Odrzucić zmiany pomiaru?',message:'Odczyty z formularza nie zostały zapisane.',confirmText:'Odrzuć',cancelText:'Wróć'}))});
  }
  FC.drawingSurvey={names,open,summarize,fittingAdvice};
})(window);
