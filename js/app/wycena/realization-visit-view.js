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

  function expenseFields(form,h,prior){
    const name=appendField(form,h,'Nazwa kosztu',{type:'text',required:'',maxlength:'160',value:prior?.name||''});
    const fields=[['gross','Zakup brutto (zł)',prior?.gross??'',1e8],['vat','VAT zakupu (%)',prior?.vat??23,100],['markup','Narzut (%)',prior?.markup??20,10000]];
    const amounts=fields.map(([,label,value,max])=>appendField(form,h,label,{type:'number',required:'',min:'0',max,step:'0.01',value}));
    const read=()=>({id:prior?.id||prior?.templateId||crypto.randomUUID(),settled:prior?.settled||false,name:name.value.trim(),
      ...Object.fromEntries(fields.map(([key],index)=>[key,Number(amounts[index].value)]))});
    const status=h('p',{role:'status'});form.append(status);
    const preview=()=>{
      if(amounts.some(input=>input.value==='')){status.textContent='';return;}
      const {net,salesNet,salesGross}=settings().expenseTotals(read());
      status.textContent='Zakup netto '+amount(net)+' · sprzedaż netto '+amount(salesNet)+' · dla klienta '+amount(salesGross)+' brutto';
    };
    for(const input of amounts)input.addEventListener('input',preview);preview();
    return read;
  }

  function editEntry(kind,h,refresh,prior,back){
    const witness=settings().capture();
    const [noun,build,check]=kind==='visits'?['wizytę',visitFields,settings().visit]:
      kind==='payments'?['wpłatę',paymentFields,settings().payment]:['koszt',expenseFields,settings().expense];
    const form=h('form',{class:'quote-offer-editor'});
    const read=build(form,h,prior);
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
      if(!check(value)){
        status.textContent='Sprawdź uzupełnione pola.';
        status.hidden=false;
        return;
      }
      save.disabled=cancel.disabled=true;
      try{
        const ok=await settings().save(witness,data=>{
          const rows=(data[kind]||[]).slice();
          const index=prior?.id?rows.findIndex(row=>row.id===prior.id):-1;
          if(index>=0)rows.splice(index,1,value);
          else rows.push(value);
          return {...data,[kind]:rows};
        });
        if(!ok)throw Error('SAVE_UNCONFIRMED');
        save.disabled=false;
        FC.panelBox.close();
        if(!back)refresh();
      }catch(error){
        status.textContent='Zapis niepotwierdzony. Dane w formularzu zostały zachowane.';
        status.hidden=false;
        save.disabled=cancel.disabled=false;
      }
    });
    FC.panelBox.open({title:(prior?'Edytuj ':'Dodaj ')+noun,
      contentNode:form,width:'520px',boxClass:'panel-box--rozrys',dismissOnOverlay:false,beforeClose:()=>!save.disabled,onClose:back});
  }

  function visitLabel(row){
    const time=settings().time(row.finish)-settings().time(row.start);
    return row.date+' • '+row.start+'–'+row.finish+' • '+time+' min'
      +(row.travel?' • '+row.driveMinutes+' min jazdy • '+row.km+' km':' • Bez dojazdu')
      +(row.description?' • '+row.description:'');
  }

  function entry(kind,item,h,refresh,back){
    const row=h('div',{class:'quote-rate-editor__selected-row'});
    const title=kind==='visits'?visitLabel(item):kind==='expenses'?item.name+' · '+amount(item.gross)+' brutto zakupu':amount(item.amount);
    const edit=h('button',{type:'button',class:'btn',text:title});
    const label=h('label',{class:'rozrys-scope-chip rozrys-scope-chip--room-match'});
    const mark=h('input',{type:'checkbox'});
    mark.checked=item.settled;
    label.classList.toggle('is-checked',mark.checked);
    label.append(mark,h('span',{text:'Rozliczono'}));
    edit.addEventListener('click',()=>editEntry(kind,h,refresh,item,back));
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

  function render(body,h,back){
    const section=h('section',{class:'quote-realization-visits'});
    const list=h('div',{});
    const first=h('button',{type:'button',class:'btn',text:'Dodaj wizytę'});
    const second=h('button',{type:'button',class:'btn',text:'Dodaj wpłatę'});
    const expense=h('button',{type:'button',class:'btn',text:'Dodaj koszt'});
    function refresh(){
      list.replaceChildren();
      const data=settings().read();
      for(const kind of ['visits','payments','expenses'])for(const item of data[kind]||[])list.appendChild(entry(kind,item,h,refresh,back));
    }
    first.addEventListener('click',()=>editEntry('visits',h,refresh,null,back));
    second.addEventListener('click',()=>editEntry('payments',h,refresh,null,back));
    expense.addEventListener('click',()=>editEntry('expenses',h,refresh,null,back));
    section.append(h('h4',{text:'Pomiary, wpłaty i dodatkowe zakupy'}),first,second,expense,list);
    body.appendChild(section);
    refresh();
  }
  function open(h){
    const body=h('div',{});
    const company=FC.companyProfile,view=FC.financeView;
    const fleet=company?.read?.()?.transport?.vehicles||[];
    if(fleet.length&&view){
      const witness=settings().capture(),selected={delivery:'',survey:'',...witness.initial.vehicles};
      const fields=h('section',{class:'quote-realization-visits'});
      const status=h('p',{role:'status'});
      fields.append(h('h4',{text:'Pojazdy w zleceniu'}));
      for(const [purpose,label] of [['delivery','Dostawy i montaż'],['survey','Pomiary']]){
        view.choices(fields,label,selected,purpose,[['','Ustawienie firmy'],...fleet.map(row=>[row.id,row.name])]);
      }
      const save=view.button(fields,'Zapisz wybór pojazdów',async()=>{
        save.disabled=true;
        try{
          const finance=FC.businessCosts.read().finance;
          for(const [purpose,id] of Object.entries(selected)){
            if(!id)continue;
            const rate=company.vehicleRate(company.read(),purpose,id,finance);
            if(rate.error)throw Error(rate.error);
          }
          const ok=await settings().save(witness,data=>({...data,vehicles:selected}));
          if(!ok)throw Error('Zapis niepotwierdzony. Wybór został w formularzu.');
          FC.panelBox.close();
          open(h);
        }catch(error){status.textContent=error.message;}
        finally{save.disabled=false;}
      });
      fields.append(status);
      body.append(fields);
    }
    render(body,h,()=>open(h));
    const costs=FC.businessCosts?.read?.();
    const included=new Set((settings().read().expenses||[]).map(row=>row.id));
    for(const row of costs?.rows||[]){
      if(row.allocation!=='job'||row.active===false||!/^[a-zA-Z0-9_-]{1,110}$/.test(row.id))continue;
      const templateId='legacy-'+row.id,amounts=FC.businessCosts.costAmounts(row,costs.finance);
      if(!amounts||included.has(templateId))continue;
      const choice=h('button',{type:'button',class:'btn',text:'Użyj dawnego kosztu: '+row.name});
      choice.onclick=()=>editEntry('expenses',h,()=>{}, {templateId,name:row.name,gross:Math.round(amounts.gross*100)/100,vat:row.vatRate},()=>open(h));
      body.append(choice);
    }
    FC.panelBox.open({title:'Koszty dodatkowe',contentNode:body,width:'660px',boxClass:'panel-box--rozrys'});
  }

  function openSupplierDeliveries(h){
    const witness=settings().capture(),view=FC.financeView,company=FC.companyProfile;
    const {rates}=company.procurement(company.read().transport);
    const form=h('form',{class:'quote-offer-editor'}),inputs={};
    form.append(h('p',{text:'Puste pole liczby kursów używa dostawców z bieżącej wyceny. Możesz wpisać zero. Koszt własnego odbioru oblicza się według pojazdu do dostaw.'}));
    for(const [kind,title,short] of [['sheets','Płyty','płyt'],['accessories','Akcesoria','akcesoriów']]){
      const box=h('fieldset',{class:'grid-2 quote-offer-grid'}),row={count:'',gross:'',vat:'',km:'',...witness.initial.supply?.[kind]};
      box.append(h('legend',{text:title+' · '+amount(rates[kind])+' brutto za kurs'}));
      inputs[kind]={
        count:view.field(box,'Liczba transportów '+short,row,'count',{max:999,integer:true}),
        gross:view.field(box,'Łączny zakup dostaw brutto (zł)',row,'gross',{max:1e8}),
        vat:view.field(box,'VAT na dokumencie (%)',row,'vat',{max:100}),
        km:view.field(box,'Łączne km własnego odbioru',row,'km',{max:99999}),
      };
      inputs[kind].count.placeholder='Automatycznie';inputs[kind].vat.placeholder='Z ustawień firmy';
      form.append(box);
    }
    const status=h('p',{role:'alert'});
    const save=h('button',{type:'submit',class:'btn btn-success',text:'Zapisz dostawy'});
    form.append(status,save);
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(save.disabled||!form.reportValidity())return;
      const supply=Object.fromEntries(Object.entries(inputs).map(([kind,fields])=>[kind,
        Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value===''?'':input.valueAsNumber]))]));
      if(!Object.values(supply).every(settings().supply)){
        status.textContent='Wpisz koszt dokumentu albo kilometry własnego odbioru, zależnie od sposobu rozliczenia.';return;
      }
      save.disabled=true;
      try{
        if(!await settings().save(witness,data=>({...data,supply})))throw Error();
        save.disabled=false;FC.panelBox.close();
      }catch(_){status.textContent='Nie potwierdzono zapisu. Dane zostały w formularzu.';}
      finally{save.disabled=false;}
    });
    FC.panelBox.open({title:'Dostawy z hurtowni',contentNode:form,width:'660px',boxClass:'panel-box--rozrys',beforeClose:()=>!save.disabled});
  }
  FC.realizationVisitView={render,open,openSupplierDeliveries};
})();
