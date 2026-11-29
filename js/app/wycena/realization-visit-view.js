(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const settings=()=>FC.realizationSettings;
  const amount=value=>Number(value||0).toLocaleString('pl-PL',{style:'currency',currency:'PLN'});

  function appendField(form,h,title,attrs){
    const input=h('input',{class:'investor-form-input',...attrs});
    const label=h('label',{class:'quote-offer-field'});
    label.append(h('span',{text:title}),input);
    form.appendChild(label);
    return input;
  }

  function day(){
    const now=new Date();
    return [now.getFullYear(),now.getMonth()+1,now.getDate()].map(value=>String(value).padStart(2,'0')).join('-');
  }

  function visitFields(form,h,prior){
    const row=prior||{};
    const date=appendField(form,h,'Data',{type:'date',required:'',value:row.date||day()});
    const start=appendField(form,h,'Od',{type:'time',required:'',value:row.start||''});
    const finish=appendField(form,h,'Do',{type:'time',required:'',value:row.finish||''});
    const description=appendField(form,h,'Opis',{type:'text',maxlength:'200',value:row.description||''});
    const travel=appendField(form,h,'Z dojazdem',{type:'checkbox'});
    travel.checked=row.travel??true;
    const routeGroup=h('div',{class:'grid-2 quote-offer-grid'});
    const route=settings().route();
    const drive=appendField(routeGroup,h,'Czas jazdy w obie strony (min)',{type:'number',min:'0',max:'1440',step:'0.01',value:row.driveMinutes??route.driveMinutes});
    const km=appendField(routeGroup,h,'Kilometry w obie strony',{type:'number',min:'0',max:'9999',step:'0.01',value:row.km??route.km});
    function sync(){routeGroup.hidden=!travel.checked;drive.required=km.required=travel.checked;}
    travel.addEventListener('change',sync);
    form.appendChild(routeGroup);
    sync();
    return ()=>({
      id:row.id||crypto.randomUUID(),settled:row.settled||false,
      date:date.value,start:start.value,finish:finish.value,description:description.value.trim(),travel:travel.checked,
      driveMinutes:travel.checked?Number(drive.value):0,km:travel.checked?Number(km.value):0,
    });
  }

  function paymentFields(form,h,prior){
    const price=appendField(form,h,'Wpłacono za pomiar (zł)',{type:'number',required:'',min:'0.01',max:'100000000',step:'0.01',value:prior?.amount||''});
    return ()=>({id:prior?.id||crypto.randomUUID(),amount:Number(price.value),settled:prior?.settled||false});
  }

  function editEntry(kind,h,refresh,prior){
    const witness=settings().capture(),isVisit=kind==='visits';
    const form=h('form',{class:'quote-offer-editor'});
    const read=isVisit?visitFields(form,h,prior):paymentFields(form,h,prior);
    const status=h('p',{role:'alert',hidden:''});
    const footer=h('div',{class:'project-panel__actions'});
    const cancel=h('button',{type:'button',class:'btn',text:'Anuluj'});
    const save=h('button',{type:'submit',class:'btn btn-success',text:'Zapisz'});
    cancel.addEventListener('click',()=>FC.panelBox.close());
    footer.append(cancel,save);
    form.append(status,footer);
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(save.disabled || !form.reportValidity())return;
      const value=read();
      if(!(isVisit?settings().visit(value):settings().payment(value))){
        status.textContent=isVisit?'Sprawdź datę, godziny oraz dane dojazdu.':'Sprawdź kwotę wpłaty.';
        status.hidden=false;
        return;
      }
      save.disabled=cancel.disabled=true;
      try{
        const ok=await settings().save(witness,data=>{
          const rows=data[kind].slice();
          if(prior)rows.splice(rows.findIndex(row=>row.id===prior.id),1,value);
          else rows.push(value);
          return {...data,[kind]:rows};
        });
        if(!ok)throw Error('SAVE_UNCONFIRMED');
        save.disabled=false;
        FC.panelBox.close();
        refresh();
      }catch(error){
        status.textContent='Zapis niepotwierdzony. Dane w formularzu zostały zachowane.';
        status.hidden=false;
        save.disabled=cancel.disabled=false;
      }
    });
    FC.panelBox.open({title:prior?(isVisit?'Edytuj wizytę':'Edytuj wpłatę'):(isVisit?'Dodaj wizytę':'Dodaj wpłatę'),
      contentNode:form,width:'520px',boxClass:'panel-box--rozrys',dismissOnOverlay:false,beforeClose:()=>!save.disabled});
  }

  function visitLabel(row){
    const time=settings().time(row.finish)-settings().time(row.start);
    return row.date+' • '+row.start+'–'+row.finish+' • '+time+' min'
      +(row.travel?' • '+row.driveMinutes+' min jazdy • '+row.km+' km':' • Bez dojazdu')
      +(row.description?' • '+row.description:'');
  }

  function entry(kind,item,h,refresh){
    const row=h('div',{class:'quote-rate-editor__selected-row'});
    const isVisit=kind==='visits';
    const edit=h('button',{type:'button',class:'btn',text:isVisit?visitLabel(item):amount(item.amount)});
    const label=h('label',{class:'rozrys-scope-chip rozrys-scope-chip--room-match'});
    const mark=h('input',{type:'checkbox'});
    mark.checked=item.settled;
    label.classList.toggle('is-checked',mark.checked);
    label.append(mark,h('span',{text:'Rozliczono'}));
    edit.addEventListener('click',()=>editEntry(kind,h,refresh,item));
    mark.addEventListener('change',async ()=>{
      const witness=settings().capture(),state=mark.checked;
      mark.disabled=true;
      try{
        const ok=await settings().save(witness,data=>({...data,
          [kind]:data[kind].map(row=>row.id===item.id?{...row,settled:state}:row)}));
        if(!ok)throw Error('SAVE_UNCONFIRMED');
        refresh();
      }catch(error){
        mark.checked=item.settled;
        mark.disabled=false;
        FC.infoBox?.open({title:'Zapis niepotwierdzony',message:'Status wpisu nie został zmieniony.',okOnly:true});
      }
    });
    row.append(edit,label);
    return row;
  }

  function render(body,h){
    const section=h('section',{class:'quote-realization-visits'});
    const list=h('div',{});
    const first=h('button',{type:'button',class:'btn',text:'Dodaj wizytę'});
    const second=h('button',{type:'button',class:'btn',text:'Dodaj wpłatę'});
    function refresh(){
      list.replaceChildren();
      const data=settings().read();
      for(const kind of ['visits','payments'])for(const item of data[kind])list.appendChild(entry(kind,item,h,refresh));
    }
    first.addEventListener('click',()=>editEntry('visits',h,refresh));
    second.addEventListener('click',()=>editEntry('payments',h,refresh));
    section.append(h('h4',{text:'Pomiar i dojazdy'}),first,second,list);
    body.appendChild(section);
    refresh();
  }
  FC.realizationVisitView={render};
})();
