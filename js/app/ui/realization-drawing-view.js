(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const number=(data,key)=>Math.max(0,Number(data.get(key))||0);
  const checked=(data,key)=>data.has(key);
  const finishFields=[
    ['fillerFit','Dopasowywana krawędź blend (mb)',0.01],
    ['fillerLength','Blendy do skrócenia (szt.)',1],
    ['plinth','Montaż cokołu (mb)',0.01],
    ['plinthCut','Odcinki cokołu do skrócenia (szt.)',1],
    ['silicone','Silikonowanie wykończeniowe (mb)',0.01],
  ];
  const switches=[['none','Bez włącznika'],['front','Osobny na każdy front'],['integrated','Jeden zintegrowany'],['toggle','Pstryczek na korpus']];
  function node(tag,attrs={},text){
    const element=document.createElement(tag);
    for(const [key,value] of Object.entries(attrs))if(value!==undefined)element.setAttribute(key,String(value));
    if(text!==undefined)element.textContent=text;
    return element;
  }
  function field(group,label,name,value,attrs){
    const wrap=node('label',{},label);
    wrap.append(node('input',{name,value,...attrs}));
    group.append(wrap);
  }

  function toggle(group,label,name,state){
    const checkbox=node('input',{name,type:'checkbox'});
    checkbox.checked=!!state;
    const wrap=node('label',{},label);
    wrap.prepend(checkbox);
    group.append(wrap);
    return checkbox;
  }

  function select(group,label,name,options,value){
    const select=node('select',{name});
    for(const [key,title] of options)select.append(node('option',{value:key},title));
    select.value=value||options[0][0];
    const wrap=node('label',{},label);
    wrap.append(select);
    group.append(wrap);
    return select;
  }

  function numberField(group,label,name,value=0,step=1){
    field(group,label,name,value,{type:'number',min:'0',step});
  }

  function lightingFields(group,lighting,options=switches){
    toggle(group,'Zasilacz','workSupply',lighting?.supply);
    select(group,'Włącznik','workSwitch',options,lighting?.switch);
  }

  function surfaceForm(fields,draft,walls,room){
    const work=draft.work||{};
    const group=node('fieldset',{class:'drawing2d-surface-size'});
    group.append(node('legend',{},'Czynności do wyceny'));
    const templates=node('textarea',{name:'workTemplates',rows:'2',maxlength:'1000'});
    templates.value=(work.templates||[]).join('\n');
    const text=node('label',{},'Szablony — jeden opis w osobnym wierszu');
    text.append(templates);
    group.append(text);
    if(draft.kind==='countertop'){
      numberField(group,'Otwory pod zlew wycinane u klienta','workSinkCuts',work.sinkCuts);
      numberField(group,'Otwory pod płytę wycinane u klienta','workHobCuts',work.hobCuts);
      group.append(node('output',{'data-counter-cut-counts':'',role:'status'}));
      numberField(group,'Osadzenie i uszczelnienie zlewu (szt.)','workSinks',work.sinks);
      numberField(group,'Osadzenie zlewu podwieszanego (szt.)','workSinkUndermounts',work.sinkUndermounts);
      numberField(group,'Osadzenie płyty elektrycznej (szt.)','workHobMounts',work.hobMounts);
      numberField(group,'Osadzenie płyty gazowej (szt.)','workGasHobMounts',work.gasHobMounts);
      const joints=work.joints||[];
      const {joints:corners,stepped}=FC.drawingCountertopJoints.resolve(draft,walls);
      if(stepped&&corners.length)group.append(node('p',{},'Ustaw wykonanie po kliknięciu styku na rzucie.'));
      for(let index=0;!stepped&&!draft.connections&&index<Math.max(corners.length,joints.length);index++){
        const item=joints[index];
        select(group,'Wcinka '+(index+1),'workJoint'+index,
          [['none','Brak połączenia'],['ready','Gotowa wcinka'],['workshop','Wykonujemy w warsztacie'],['site','Wykonujemy u klienta']],item?.work);
        numberField(group,'Głębokość połączenia (mm)','workDepth'+index,item?.depth ?? draft.sections[index]?.depth);
      }
    }else{
      select(group,'Mocowanie panelu','workMount',[['glue','Wklejany'],['screw','Przykręcany']],(work.glued??draft.kind==='wall')?'glue':'screw');
      toggle(group,'Docinka długości','workShorten',work.shorten);
      toggle(group,'Docinka drugiego wymiaru','workNarrow',work.narrow);
      numberField(group,'Dopasowanie nieregularnej krawędzi (mb)','workFit',work.fitLength,0.01);
      numberField(group,'Otwory pod gniazdka (szt.)','workSockets',work.sockets);
      const enabled=toggle(group,'Oświetlenie LED','workLed',work.lighting?.enabled??draft.kind==='led');
      lightingFields(group,work.lighting,[['none','Bez włącznika'],['toggle','Włącznik'],['integrated','Zintegrowany']]);
      if(draft.kind==='led'&&draft.plane!=='vertical'){
        const position=select(group,'Profil LED · frez 16 mm','profilePosition',
          [['front','Przód · 10 mm'],['middle','Środek'],['back','Tył · 10 mm'],['custom','Własne położenie']],work.profilePosition);
        numberField(group,'Początek frezu od przodu (mm)','profileOffset',work.profileOffset??10);
        const offset=group.lastElementChild;
        const rack=FC.rackPanels?.contains(draft,room)&&select(group,'Oświetlenie przy ociekarce','rackLight',[
          ['gap','Przerwa przy ociekarce'],['rear','W tylnej zaślepce · frez 18 mm od tyłu'],
          ['frame','Profil naklejany na stelaż · wspólny włącznik'],
          ['sensor','Profil naklejany na stelaż · osobny czujnik dłoni']
        ],work.rackLight);
        function refresh(){
          if(rack){
            rack.parentElement.hidden=!enabled.checked;
            rack.options[1].disabled=position.value!=='back';
            if(rack.value==='rear'&&position.value!=='back')rack.value='gap';
          }
          offset.hidden=!enabled.checked||position.value!=='custom';
          position.parentElement.hidden=!enabled.checked;
        }
        enabled.addEventListener('change',refresh);position.addEventListener('change',refresh);refresh();
      }
    }
    fields.append(group);
  }

  function updateCutCounts(form,draft){
    const output=form.querySelector('[data-counter-cut-counts]');
    if(!output)return;
    const data=new FormData(form);
    const count=role=>draft.sections.filter((section,index)=>{
      const prefix='fixture'+index+role;
      return data.get(prefix+'kind')&&data.has(prefix+'confirmed');
    }).length;
    output.textContent='Do wyceny · zlew: '+Math.max(count('sink'),number(data,'workSinkCuts'))+
      ' · płyta: '+Math.max(count('hob'),number(data,'workHobCuts'));
  }

  function readSurface(draft,data){
    const templates=String(data.get('workTemplates')||'').split('\n').map(value=>value.trim()).filter(Boolean);
    if(draft.kind==='countertop'){
      const joints=[];
      for(const [key,value] of data){
        if(key.startsWith('workJoint') && value!=='none'){
          const depth=number(data,'workDepth'+key.slice(9));
          if(!depth)throw Error('Uzupełnij głębokość połączenia blatu.');
          joints.push({depth,work:value});
        }
      }
      return {...draft.work,templates,joints,sinkCuts:number(data,'workSinkCuts'),hobCuts:number(data,'workHobCuts'),sinks:number(data,'workSinks'),sinkUndermounts:number(data,'workSinkUndermounts'),
        hobMounts:number(data,'workHobMounts'),gasHobMounts:number(data,'workGasHobMounts')};
    }
    const {rackLight,...previous}=draft.work||{};
    return {...previous,templates,...(data.has('rackLight')&&checked(data,'workLed')?{rackLight:data.get('rackLight')}:{}),...(data.has('profilePosition')?{profilePosition:data.get('profilePosition'),profileOffset:number(data,'profileOffset')}:{}),glued:data.get('workMount')==='glue',shorten:checked(data,'workShorten'),narrow:checked(data,'workNarrow'),
      fitLength:number(data,'workFit'),sockets:number(data,'workSockets'),
      lighting:{enabled:checked(data,'workLed'),supply:checked(data,'workSupply'),switch:data.get('workSwitch')||'none'}};
  }

  function finishForm(saved){
    const form=node('form',{'data-drawing-form':'finish'});
    const fields=node('div',{class:'drawing2d-form-fields'});
    fields.append(node('h3',{},'Prace wykończeniowe'));
    for(const [key,label,step] of finishFields)numberField(fields,label,key,saved?.[key],step);
    form.append(fields,FC.drawingEditorControls.submitBar('Zapisz'));
    return form;
  }

  function readFinish(data){
    return Object.fromEntries(finishFields.map(([key])=>[key,number(data,key)]));
  }

  function cabinetForm(container,draft,roomId){
    const details=draft.details||(draft.details={});
    const disclosure=node('details',{class:'cabinet-labor-addons'});
    disclosure.append(node('summary',{},'LED w szafce'));
    const group=node('fieldset',{class:'drawing2d-surface-size'});
    const form=draft.details.cabinetLed||{};
    let choices;
    try{choices=FC.realizationQuote?.ledParts(roomId,draft)||[];}
    catch(error){choices=[];}
    const selections=[];
    for(const row of choices.filter(row=>row.key!=='traverse')){
      const builtin=['left','right','top','bottom'].includes(row.key);
      selections.push({key:row.key,builtin,input:toggle(group,row.label+' • '+Math.round(row.length*1000)+' mm',row.key,
        builtin?form[row.key]:form.partitions?.includes(row.key))});
    }
    const maximum=choices.filter(row=>row.key==='traverse').length;
    const traverses=maximum?select(group,'Trawersy','traverse',Array.from({length:maximum+1},(_,i)=>[String(i),String(i)]),String(form.traverse||0)):null;
    const supply=toggle(group,'Zasilacz','supply',form.supply);
    const control=select(group,'Włącznik','switch',switches,form.switch);
    group.addEventListener('change',()=>{
      const next={left:false,right:false,top:false,bottom:false,traverse:Number(traverses?.value)||0,partitions:[],
        supply:supply.checked,switch:control.value};
      for(const row of selections)if(row.builtin)next[row.key]=row.input.checked;
      else if(row.input.checked)next.partitions.push(row.key);
      if(next.left||next.right||next.top||next.bottom||next.traverse||next.partitions.length)details.cabinetLed=next;
      else delete details.cabinetLed;
    });
    disclosure.append(group);
    container.appendChild(disclosure);
  }

  FC.realizationDrawingView={surfaceForm,updateCutCounts,readSurface,finishForm,readFinish,cabinetForm};
})();
