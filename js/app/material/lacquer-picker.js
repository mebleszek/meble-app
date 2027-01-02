// One picker for a cabinet draft. Only the confirm action writes the chosen swatch.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{}, palette=FC.lacquerPalette;
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label)node.textContent=label;
    return node;
  };
  function button(label,action,cls='btn'){
    const node=el('button',cls,label);
    node.type='button';
    node.addEventListener('click',action);
    return node;
  }
  function dot(color,cls='lacquer-chip'){
    const node=el('span',cls);
    node.style.backgroundColor=color;
    return node;
  }
  const labelOf=row=>row.name+' · '+row.hex;
  // Prefer a deliberate correction on this cabinet, then previous choices in
  // this room. Never write an automatic suggestion to a draft before confirmation.
  function previousChoices(room,draft,code){
    const ids=new Set();
    for(const cab of [draft,...(room?.cabinets||[])]){
      if(!palette.paint(cab))continue;
      const ref=palette.parse(cab.frontLacquer.reference);
      if(ref.kind==='ral'&&ref.code===code)ids.add(cab.frontLacquer.id);
    }
    return Array.from(ids,palette.get).filter(Boolean);
  }
  const labelClass='muted-tag xs';
  function mount(host,draft,room,onChange,restore){
    if(!host)return;
    host.replaceChildren();
    host.hidden=!draft||draft.frontMaterial!=='lakier'||draft.subType==='lodowkowa'||FC.cabinetFronts?.isOpenStandard?.(draft);
    if(host.hidden)return;
    const saved=draft.frontLacquer;
    const launch=button('',()=>open(launch,draft,room,choice=>{
      if(choice)draft.frontLacquer=choice;
      else delete draft.frontLacquer;
      mount(host,draft,room,onChange,restore);
      onChange();
      host.querySelector('button')?.focus({preventScroll:true});
    },restore),'investor-choice-launch');
    const value=el('span','rozrys-choice-launch__value');
    if(saved)value.append(dot(saved.hex));
    value.append(el('span','rozrys-choice-launch__label',saved?labelOf(saved):'Wybierz kolor lakieru'));
    launch.append(value);
    host.append(el('label','label-help','Kolor lakieru'),launch);
    if(saved?.reference)host.append(el('div',labelClass,'Wpisano „'+saved.reference+'”'));
  }
  function open(trigger,draft,room,confirm,restore){
    const prefs=FC.uiState?.get()?.lacquerSwatches||{};
    const list=name=>Array.isArray(prefs[name])?prefs[name].filter(id=>palette.get(id)):[];
    const favorites=new Set(list('favorites')), recent=list('recent');
    let chosen=palette.get(draft.frontLacquer?.id)||null, mode='all', results=[], offset=0;
    const form=el('div','lacquer-picker');
    const top=el('div','ui-pattern-field');
    const label=el('label','label-help','Znajdź kolor');
    const search=el('input','input investor-form-input');
    label.htmlFor=search.id='lacquerQuery';
    search.type='search';search.maxLength=100;search.autocomplete='off';
    search.placeholder='Nazwa, kod lub RGB';
    search.title='Niebieski, RAL, NCS, HEX lub RGB';
    top.append(label,search);
    const reference=el('input','input investor-form-input');
    reference.id='lacquerReference';reference.maxLength=100;
    reference.value=draft.frontLacquer?.reference||'';
    const refLabel=el('label','label-help','Oznaczenie klienta');
    refLabel.htmlFor=reference.id;
    const ref=el('div','ui-pattern-field');
    ref.append(refLabel,reference);
    const fields=el('div','lacquer-fields investor-card-sync');
    fields.append(top,ref);
    const bar=el('div','lacquer-tools');
    const modes=['Wszystkie','Ulubione','Ostatnie'].map((name,i)=>button(name,()=>{
      mode=['all','favorites','recent'][i];search.value='';show();
    }));
    const custom=el('input');
    custom.type='color';custom.value=chosen?.hex||'#4383C3';custom.setAttribute('aria-label','Dobierz kolor ręcznie');
    custom.addEventListener('change',()=>sample(custom.value));
    const photo=el('input');
    photo.type='file';photo.accept='image/jpeg,image/png,image/webp';photo.hidden=true;
    const photoArea=el('div');
    bar.append(...modes,custom,button('Ze zdjęcia',()=>photo.click()),photo);
    const info=el('div',labelClass);
    info.setAttribute('role','status');
    const grid=el('div','decor-grid');
    const more=button('Pokaż więcej',()=>appendPage());
    const preview=el('div','lacquer-preview');
    const actions=el('div','rozrys-picker-footer-actions');
    const save=button('Zatwierdź',()=>{
      const {id,hex,name}=chosen;
      const prefs={favorites:[...favorites],recent:[id,...recent.filter(item=>item!==id)].slice(0,20)};
      if(typeof uiState!=='undefined')uiState.lacquerSwatches=prefs;
      FC.uiState?.set({lacquerSwatches:prefs});
      FC.panelBox.close();
      confirm({id,hex,name,reference:reference.value.trim()});
    },'btn-primary');
    const cancel=button('Anuluj',()=>FC.panelBox.close());
    if(draft.frontLacquer)actions.append(button('Usuń kolor',()=>{FC.panelBox.close();confirm(null);}));
    actions.append(cancel,save);
    const sticky=el('div','lacquer-selection');
    sticky.append(preview,actions);
    const note=el('div',labelClass,'Podgląd przybliżony. Potwierdź kolor na oryginalnym wzorniku.');
    form.append(fields,bar,photoArea,info,grid,more,sticky);
    function select(row){
      chosen=row;
      custom.value=row.hex;
      paint();
    }
    function sample(hex){
      mode='all';
      search.value=hex;
      chosen=palette.nearest(palette.channels(hex))[0];
      show();
    }
    function adjust(step){
      sample(palette.adjacent(chosen,step).hex);
    }
    function paint(){
      preview.replaceChildren();
      save.disabled=!chosen;
      for(const tile of grid.children)tile.firstChild.setAttribute('aria-pressed',String(tile.dataset.id===chosen?.id));
      if(!chosen){
        preview.append(el('span',labelClass,'Wybierz próbkę do wizualizacji.'));
        return;
      }
      const copy=el('div','lacquer-caption');
      copy.append(el('strong','',chosen.name),el('div',labelClass,chosen.hex+' · RGB '+palette.channels(chosen.hex).join(', ')));
      const known=(room?.cabinets||[]).filter(c=>palette.paint(c)&&c.frontLacquer.id===chosen.id)
        .map(c=>c.frontLacquer.reference).filter(r=>['ncs','ral'].includes(palette.parse(r).kind));
      if(known.length)copy.append(el('div',labelClass,'W tym pomieszczeniu · '+[...new Set(known)].join(', ')));
      const controls=el('div','lacquer-tools');
      const star=button(favorites.has(chosen.id)?'★':'☆',()=>{
        if(favorites.has(chosen.id))favorites.delete(chosen.id);
        else favorites.add(chosen.id);
        if(mode==='favorites')show();else paint();
      });
      star.setAttribute('aria-label','Ulubiony kolor');
      star.setAttribute('aria-pressed',String(favorites.has(chosen.id)));
      controls.append(button('Ciemniej',()=>adjust(-1)),button('Jaśniej',()=>adjust(1)),star);
      const image=FC.cabinetAppearanceSvg?.preview({...draft,frontLacquer:chosen},{room:{...room,fronts:[]}});
      preview.append(dot(chosen.hex,'decor-thumb'),copy);
      if(image)preview.append(image);
      preview.append(controls);
    }
    function appendPage(){
      for(const row of results.slice(offset,offset+30)){
        const card=el('div','decor-card');
        card.dataset.id=row.id;
        const tile=button('',()=>select(row),'decor-sample');
        tile.setAttribute('aria-pressed',String(row.id===chosen?.id));
        tile.append(dot(row.hex,'decor-picture'),el('strong','',row.name),el('span',labelClass,row.hex));
        card.append(tile);
        grid.append(card);
      }
      offset=grid.childElementCount;
      more.hidden=offset>=results.length;
    }
    function show(){
      const query=search.value.trim();
      const parsed=palette.parse(query);
      modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===['all','favorites','recent'][i])));
      results=mode==='all'?palette.search(query):Array.from(mode==='recent'?recent:favorites,palette.get);
      let message=results.length?'Liczba odcieni · '+results.length:'Brak wyników. Spróbuj innej nazwy lub kodu.';
      if(mode==='favorites'&&!results.length)message='Oznacz wybrany kolor gwiazdką i zatwierdź wybór.';
      if(mode==='recent'&&!results.length)message='Tutaj pojawią się ostatnio wybrane próbki.';
      if(parsed.rgb){
        message=(parsed.kind==='ncs'?'Szacunkowy kolor NCS · ':'')+palette.hex(parsed.rgb)+' · 5 najbliższych próbek';
      }else if(parsed.kind==='ral'){
        const saved=previousChoices(room,draft,parsed.code);
        const preferred=new Set(saved.map(row=>row.id));
        results=saved.concat(results.filter(row=>!preferred.has(row.id))).slice(0,Math.max(5,saved.length));
        chosen=results[0]||null;
        if(chosen)custom.value=chosen.hex;
        message=saved.length?'Najpierw Twoje dopasowania z tego pomieszczenia.':
          chosen?'Nasza propozycja i cztery zbliżone odcienie.':'Brak tego numeru w RAL Classic. Sprawdź kod lub dobierz kolor ręcznie.';
        if(parsed.effect)message+=' Podgląd barwy bazowej bez '+parsed.effect+'.';
      }else if(parsed.kind==='invalid')message='Sprawdź zapis, np. NCS S 5000-N, RAL 7016, #4488CC lub RGB 68 136 204.';
      info.textContent=message;
      info.append(note);
      grid.replaceChildren();
      offset=0;appendPage();paint();
    }
    let automatic=!['ncs','ral'].includes(palette.parse(reference.value).kind);
    reference.addEventListener('input',()=>{automatic=!reference.value;});
    search.addEventListener('input',()=>{
      mode='all';
      const text=search.value.trim(), kind=palette.parse(text).kind;
      chosen=null;
      if(kind==='ral'||kind==='ncs'){
        reference.value=text;
        automatic=false;
      }else if(automatic)reference.value=text;
      show();
    });
    photo.addEventListener('change',async()=>{
      const file=photo.files[0];photo.value='';
      if(!file)return;
      photoArea.replaceChildren();
      try{
        const bitmap=await createImageBitmap(file);
        const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
        const canvas=el('canvas','lacquer-photo');
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        canvas.addEventListener('click',event=>{
          const rect=canvas.getBoundingClientRect();
          const x=Math.floor((event.clientX-rect.left)*canvas.width/rect.width);
          const y=Math.floor((event.clientY-rect.top)*canvas.height/rect.height);
          const rgba=ctx.getImageData(x,y,1,1).data;
          if(rgba[3])sample(palette.hex(Array.from(rgba.slice(0,3))));
        });
        photoArea.append(el('div',labelClass,'Dotknij koloru na zdjęciu. Zdjęcie pozostaje na urządzeniu.'),canvas,
          button('Zamknij zdjęcie',()=>photoArea.replaceChildren()));
      }catch{photoArea.append(el('div',labelClass,'Nie można odczytać zdjęcia. Wybierz JPG, PNG lub WebP.'));}
    });
    show();
    FC.panelBox.open({title:'Paleta lakierów',contentNode:form,position:'center',width:'940px',
      boxClass:'panel-box--rozrys decor-panel',onClose:()=>{restore?.();if(trigger.isConnected)trigger.focus({preventScroll:true});}});
  }
  FC.lacquerPicker={mount};
})();
