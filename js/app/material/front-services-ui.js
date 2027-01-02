(function(){
  'use strict';
  const FC=window.FC=window.FC||{},api=FC.frontServices;
  function el(tag,cls='',label=''){
    const node=document.createElement(tag);
    node.className=cls;node.textContent=label;
    return node;
  }
  function button(label,click,cls='btn'){
    const b=el('button',cls,label);
    b.type='button';b.onclick=click;return b;
  }
  function input(parent,label,value,type='number'){
    const wrap=el('label','label-help',label),field=el('input','input investor-form-input');
    field.type=type;
    if(type==='number')field.step='0.01';
    field.value=value??'';
    wrap.append(field);parent.append(wrap);return field;
  }
  const pl=v=>v.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
  const price=row=>row.net===null?'Do uzupełnienia':row.unit==='%'?row.net+'% od podstawy':
    pl(api.component(row).sale)+' zł brutto / '+api.units[row.unit];
  const info=label=>el('div','muted-tag xs',label);
  const number=field=>field.value.trim()===''?null:field.valueAsNumber;
  function open(){
    // Saving a catalogue may reorder object keys without changing any rates.
    const serialize=FC.dataBackupHash.stableStringify;
    const initial=api.catalog(),snapshot=serialize(initial);
    const form=el('div','lacquer-picker'),body=el('div','lacquer-picker'),status=info('');
    let rows=initial,pending=false,query='',page=0;
    status.setAttribute('role','status');
    form.append(status,body);
    function report(error){status.textContent=error?.message||String(error);}
    function edit(entry){
      body.replaceChildren();status.textContent='';
      const current=entry||{vat:FC.catalogStore.getHardwareSettings().defaultVatRate,markup:50};
      body.append(el('strong','',entry?api.title(entry):'REHAU · MAGO'));
      let code,name,mm,second;
      if(!entry){
        code=input(body,'Kod dekoru','','text');name=input(body,'Nazwa','','text');
        mm=input(body,'Grubość w mm','');
      }
      const net=input(body,entry?.unit==='%'?'Dopłata (%)':entry?'Zakup netto (zł / '+api.units[entry.unit]+')':'Jednostronny netto (zł/m²)',current.net);
      if(!entry)second=input(body,'Dwustronny netto (zł/m²)',null);
      const vat=input(body,'VAT (%)',current.vat),markup=input(body,'Narzut (%)',current.markup);
      const threshold=entry?.unit==='order'?input(body,'Dla zleceń poniżej (m²)',entry.threshold):null;
      const source=input(body,'Źródło i data',current.source,'text');
      const preview=info('');
      function read(){
        const fields={net:number(net),vat:number(vat),markup:number(markup),source:source.value.trim()};
        if(threshold)fields.threshold=number(threshold);
        if(entry)return api.validate([{...entry,...fields}]);
        const id='rehau.'+code.value.trim()+'.'+mm.value;
        const added=[fields.net,number(second)].flatMap((value,i)=>value===null?[]:[{...fields,id:id+'.'+(i+1),name:name.value.trim(),unit:'m2',net:value}]);
        if(added.some(r=>rows.some(x=>x.id===r.id)))throw Error('Kod już istnieje. Edytuj istniejącą stawkę.');
        return api.validate(added);
      }
      function refresh(){
        try{preview.textContent=read().map(price).join(' · ');}catch(_){preview.textContent='Sprawdź dane stawki.';}
      }
      body.querySelectorAll('input').forEach(field=>{field.oninput=refresh;});
      refresh();
      const actions=el('div','rozrys-picker-footer-actions');
      actions.append(button('Anuluj',list),button('Zastosuj',()=>{
        try{
          const next=read();
          rows=entry?rows.map(r=>r===entry?next[0]:r):rows.concat(next);
          list();
        }catch(error){report(error);}
      },'btn-primary'));
      body.append(preview,actions);
    }
    function list(){
      body.replaceChildren();status.textContent='';
      const tools=el('div','rozrys-picker-footer-actions');
      const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
      file.onchange=async()=>{
        try{
          const f=file.files[0];if(!f)return;
          if(f.size>1000000)throw Error('Za duży plik cennika.');
          const data=JSON.parse(await f.text());
          if(data.format!=='front-services-v1')throw Error('Wybierz plik cennika usług.');
          const incoming=api.index(api.validate(data.rows)),old=api.index(rows);
          const changed=rows.filter(r=>incoming.has(r.id)&&serialize(incoming.get(r.id))!==serialize(r)).length;
          for(const [id,r] of incoming)old.set(id,r);
          rows=api.validate([...old.values()]);
          query='';page=0;
          const canSave=list();
          status.textContent='Podgląd importu · Pozycji w pliku '+incoming.size+' · Zmienionych stawek '+changed+'. '+
            (canSave?'Zatwierdź przez Zapisz.':'Nie ma zmian do zapisania.');
        }catch(error){report(error);}
        file.value='';
      };
      const save=button('Zapisz',async()=>{
        if(pending)return;
        try{
          pending=true;body.inert=true;
          const next=api.validate(rows);
          const write=()=>{
            if(snapshot!==serialize(api.catalog()))throw Error('Cennik zmienił się w czasie edycji. Otwórz go ponownie.');
            FC.catalogStore.saveSubcontractors(next);
            return {ok:true};
          };
          const result=FC.applicationWrite?.globals?await FC.applicationWrite.globals(write):write();
          if(!result?.ok)throw Error('Brak potwierdzenia zapisu cennika.');
          FC.panelBox.close();
        }catch(error){report(error);}
        finally{pending=false;body.inert=false;}
      },'btn-primary');
      save.disabled=snapshot===serialize(rows);
      tools.append(file,button('Importuj cennik',()=>file.click()),button('Dodaj REHAU z MAGO',()=>edit(null)),button('Anuluj',()=>FC.panelBox.close()),save);
      body.append(tools);
      const search=input(body,'Szukaj po nazwie, rodzaju lub kodzie',query,'search');
      const result=el('div','lacquer-picker');
      function draw(){
        result.replaceChildren();
        const matches=rows.filter(r=>(api.labels[r.id.split('.')[0]]+' '+api.title(r)).toLowerCase().includes(query.trim().toLowerCase()));
        const pages=Math.ceil(matches.length/10);
        if(page>=pages)page=0;
        const nav=el('div','rozrys-picker-footer-actions');
        if(page)nav.append(button('Poprzednie',()=>{page--;draw();}));
        nav.append(info(matches.length+' pozycji'+(pages?' · '+(page+1)+' / '+pages:'')));
        if(page+1<pages)nav.append(button('Następne',()=>{page++;draw();}));
        result.append(nav);
        if(!rows.length)result.append(info('Wczytaj prywatny plik z cenami lakierów i akryli.'));
        for(const row of matches.slice(page*10,page*10+10)){
          const b=button('',()=>edit(row),'investor-choice-launch');
          const text=el('span','rozrys-choice-launch__label',api.title(row)+(row.threshold?' < '+row.threshold+' m²':''));
          text.append(info((row.net!==null&&row.unit!=='%'?pl(row.net)+' zł netto · ':'')+'Narzut '+row.markup+'% · '+price(row)));
          b.append(text);result.append(b);
        }
      }
      search.oninput=()=>{query=search.value;page=0;draw();};
      body.append(result);draw();
      return !save.disabled;
    }
    list();
    FC.panelBox.open({title:'Cennik usług podwykonawców',contentNode:form,width:'860px',boxClass:'panel-box--rozrys',dismissOnOverlay:false,dismissOnEsc:false});
  }
  FC.frontServicesUI={el,info,input,open,pl};
})();
