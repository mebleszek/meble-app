(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  function reset(c){
    if(c.frontService?.drilling&&c.details?.hingeDrilling==='predrilled')delete c.details.hingeDrilling;
    delete c.frontService;
    if(FC.frontServices.isMill(c))c.openingSystem='uchwyt klienta';
  }
  function mount(host,c,room,refresh,dirty,shared){
    if(!host)return;
    const api=FC.frontServices,{el,input,info,pl}=FC.frontServicesUI;
    const lacquer=c.frontMaterial==='lakier';
    const rows=api.catalog(),book=api.index(rows),s=c.frontService;
    host.replaceChildren();
    host.hidden=(!lacquer&&c.frontMaterial!=='akryl')||c.subType==='lodowkowa'||!!FC.cabinetFronts?.isOpenStandard?.(c);
    if(host.hidden)return;
    const offers=new Map();
    for(const row of rows){
      if(lacquer&&row.id.startsWith('paint.'))offers.set(row.id,row.name);
      if(!lacquer&&api.acrylic(row.id))offers.set(row.id.slice(0,-2),api.title(row,true));
    }
    if(!offers.size&&!s){host.append(info('Stawki za fronty i drugą stronę wczytasz w cenniku usług podwykonawców.'));return;}
    const field=(id,label,choices,value,change)=>{
      const box=el('div','cabinet-extra-field'),title=el('label','cabinet-extra-field__label',label);
      const select=el('select','cabinet-choice-source cabinet-extra-field__control cabinet-dynamic-choice-source');
      title.htmlFor=select.id=host.id+id;
      select.dataset.choiceTitle=label;
      for(const [key,name] of choices)select.add(new Option(name,key,false,key===value));
      select.onchange=()=>change(select.value);
      box.append(title,select);host.append(box);
    };
    function choose(id){
      const previous=c.openingSystem;
      const keep=s&&id&&id.split('.')[0]===s.id.split('.')[0]&&api.sides(id,book).length===2&&api.sides(s.id,book).length===2;
      if(!keep)reset(c);
      if(id){
        c.frontService=keep?{...s,id}:{id,double:!api.sides(id,book).includes(1)};
        if(api.smooth(c))c.openingSystem=previous;
        else if(api.isMill(c))c.openingSystem='uchwyt klienta';
      }
      refresh();
    }
    const styles={smooth:'Gładki',english:'Angielski',ribbed:'Ryflowany'};
    const style=s?.id.split('.')[1];
    if(s&&!offers.has(s.id)&&!(lacquer&&styles[style]))offers.set(s.id,'Brak pozycji · '+s.id);
    const types=new Map();
    for(const [id,title] of offers){
      const key=id.split('.')[1];
      types.set(lacquer&&styles[key]?key:id,lacquer&&styles[key]||title);
    }
    field('Type',lacquer?'Rodzaj frontu':'Dekor i grubość',[['','Cena z materiałów'],...types],
      lacquer&&styles[style]?style:s?.id||'',key=>{
        const group=lakierGroup(key);
        choose(group.length>1?'paint.'+key:group[0]?.[0]||key);
      });
    function lakierGroup(key){return lacquer&&styles[key]?[...offers].filter(([id])=>id.startsWith('paint.'+key+'.')):[];}
    if(!s)return;
    if(lacquer&&styles[style]){
      const choices=lakierGroup(style).map(([id,n])=>[id,n.split(' · ').slice(1).join(' · ')||n]);
      if(!offers.has(s.id))choices.unshift([s.id,'Wybierz wykończenie i grupę cenową']);
      field('Finish','Wykończenie i grupa cenowa',choices,s.id,choose);
      if(!offers.has(s.id))return;
    }
    let faces=shared;
    if(!faces){
      try{faces=api.faces(FC.frontHardware.getCabinetFrontPartsForLocalDraft(room,JSON.parse(JSON.stringify(c))),c,room);}
      catch(_){faces=[];}
    }
    const chips=el('div','rozrys-scope-chips quote-scope-picker-chips');
    host.append(chips);
    function check(label,checked,change,disabled=false){
      const wrapper=el('label','rozrys-scope-chip rozrys-scope-chip--room-match'+(checked?' is-checked':''));
      const box=el('input');box.type='checkbox';box.checked=checked;box.disabled=disabled;
      box.onchange=()=>{change(box.checked);refresh();};
      wrapper.append(box,el('span','',label));chips.append(wrapper);return box;
    }
    const valid=api.sides(s.id,book);
    if(valid.includes(2)){
      const states=faces.map(f=>api.both(s,f.key));
      const mixed=states.some(Boolean)&&states.some(x=>!x);
      const all=check('Dwustronne',states.length?states.every(Boolean):s.double,value=>{s.double=value;delete s.sides;},!valid.includes(1));
      all.indeterminate=mixed;
      if(faces.length>1&&valid.includes(1))faces.forEach(({key},i)=>{
        const label=key.endsWith('.left')?'Lewy':key.endsWith('.right')?'Prawy':'Front '+(i+1);
        check(label+' · dwustronny',states[i],value=>{
          s.sides={...s.sides,[key]:value};
        });
      });
      if(!valid.includes(1))host.append(info('Dostępne wyłącznie dwustronnie.'));
    }
    const option=(key,label)=>check(label,!!s[key],value=>{s[key]=value;});
    if(lacquer){
      if(!/^paint\.(raw|veneer)/.test(s.id)){
        option('supplied','Materiał powierzony');option('thick','Grubszy MDF');
        check('Próbka',!!s.samples,v=>{s.samples=v?1:0;s.credit=false;});
        if(s.samples){
          option('credit','Odlicz próbkę przy zleceniu');
          const qty=input(host,'Liczba próbek',s.samples);
          qty.min=1;qty.step=1;
          qty.onchange=()=>{if(qty.validity.valid&&qty.valueAsNumber>=1){s.samples=qty.valueAsNumber;dirty();}else qty.value=s.samples;};
        }
      }
      if(!shared&&(s.drilling||FC.cabinetHardwareRequirements?.getHingeRequirementsWithQty?.(room,c)?.some(r=>r.kind==='hinge'&&r.qty>0)))check('Nawiercenie pod zawias',!!s.drilling,v=>{
        s.drilling=v;
        if(v)(c.details||={}).hingeDrilling='predrilled';
        else delete c.details.hingeDrilling;
      });
      const small=book.get('fee.small');
      if(small?.net!=null&&!/^paint\.raw/.test(s.id))host.append(info('Poniżej '+small.threshold+' m² · '+pl(api.component(small).sale)+' zł brutto raz za zlecenie.'));
    }else if(s.id.startsWith('aqua.')){
      option('gold','Złote obrzeże');option('grain','Zgodność usłojenia · wymagany rysunek');option('express','AQUAEXPRESS');
      if(s.express)host.append(info('Zaznacz ekspres na wszystkich frontach z tej partii. Transport osobno.'));
    }
    for(const value of new Set(faces.length?faces.map(f=>api.both(s,f.key)):[s.double])){
      try{
        const cost=api.price(book,c,value);
        host.append(info((value?'Dwustronny':'Jednostronny')+' · '+pl(cost.sale)+' zł brutto/m²'));
      }catch(error){host.append(info(error.message));}
    }
    if(api.isMill(c)){
      const row=book.get(c.openingSystem===api.full?'fee.ukw':'fee.partial');
      if(row?.net!=null)host.append(info(row.name+' · '+pl(api.component(row).sale)+' zł brutto/szt.'));
    }
  }
  const setDrafts=new WeakMap();
  const bindings=new WeakMap();
  function bindSet(room,existing){
    const host=document.getElementById('setServices');
    if(!host)return;
    const byId=id=>document.getElementById('set'+id);
    const opening=byId('OpeningSystem'),count=byId('FrontCount'),source=byId('FrontSource');
    const member=existing&&room?.cabinets?.find(c=>c.setId===existing.id);
    const c={type:'stojąca',subType:'standardowa',width:60,height:80,details:{},openingSystem:existing?.openingSystem||opening.value,
      ...JSON.parse(JSON.stringify({frontService:member?.frontService,frontLacquer:member?.frontLacquer}))};
    setDrafts.set(host,c);
    function render(){
      const custom=!source||source.value==='custom';
      const material=custom?byId('FrontMaterial').value:'';
      if(c.frontMaterial!==undefined&&c.frontMaterial!==material){
        reset(c);delete c.frontLacquer;
      }
      c.frontMaterial=material;c.frontColor=byId('FrontColor').value;
      c.frontCount=Number(count.value)||1;
      const shared=Array.from({length:c.frontCount},(_,i)=>({key:'front-'+(i+1)}));
      FC.cabinetModalFields.populateOpeningOptionsTo(opening,c.type,c.openingSystem,c);
      FC.cabinetModalSetMaterials?.refreshOrientation?.();
      FC.lacquerPicker.mount(byId('Lacquer'),c,room,()=>{});
      mount(host,c,room,render,()=>{},shared);
      FC.cabinetChoiceLaunchers?.refreshCabinetChoices(document.getElementById('cabinetModal'));
    }
    for(const node of [opening,count,source,byId('FrontMaterial'),byId('FrontColor')].filter(Boolean)){
      const saved=bindings.get(node);
      const prev=saved&&node.onchange===saved.handler?saved.prev:node.onchange;
      const handler=function(event){
        if(node===opening)c.openingSystem=node.value;
        if(node===count&&c.frontService)delete c.frontService.sides;
        prev?.call(this,event);
        render();
      };
      bindings.set(node,{handler,prev});
      node.onchange=handler;
    }
    render();
  }
  function applySet(cab){
    const c=setDrafts.get(document.getElementById('setServices'));
    if(!c)return;
    delete cab.frontLacquer;
    if(!c.frontMaterial||c.frontMaterial!==cab.frontMaterial)return;
    for(const name of ['frontLacquer','frontService'])if(c[name])cab[name]=JSON.parse(JSON.stringify(c[name]));
  }
  function fridge(ctx,part){
    const {draft,container}=ctx,room=ctx.uiState.roomType;
    const suffix=part.charAt(0).toUpperCase()+part.slice(1);
    const target=FC.frontMaterialSource?.resolveFridgeFront(room,draft,part);
    if(!target)return;
    const material=target.material;
    const stored=draft.fridgeFinishes?.[part];
    const choice={type:'stojąca',subType:'standardowa',width:draft.width,height:draft.height,details:{},frontCount:1,
      frontMaterial:material,frontColor:target.color,openingSystem:draft.openingSystem};
    if(stored?.frontMaterial===material)Object.assign(choice,JSON.parse(JSON.stringify(stored)));
    const update=()=>{
      const {frontMaterial,frontService,frontLacquer}=choice;
      if(frontService||frontLacquer){
        const data={frontMaterial};
        if(frontService)data.frontService=frontService;
        if(frontLacquer)data.frontLacquer=frontLacquer;
        (draft.fridgeFinishes||={})[part]=data;
      }else if(draft.fridgeFinishes){
        delete draft.fridgeFinishes[part];
        if(!Object.keys(draft.fridgeFinishes).length)delete draft.fridgeFinishes;
      }
      if(FC.frontServices.isMill(draft)&&!FC.frontServices.smooth(draft))draft.openingSystem='uchwyt klienta';
      ctx.renderCabinetModal();
      ctx.refreshCabinetModalButtons?.();
    };
    const field=container.querySelector('#cmFridgeFrontCustomMaterial'+suffix);
    field?.addEventListener('change',()=>{delete choice.frontLacquer;delete choice.frontService;update();});
    if(material!=='lakier'&&material!=='akryl')return;
    const palette=document.createElement('div'),services=document.createElement('div');
    services.id='fridgeServices'+suffix;
    container.append(palette,services);
    FC.lacquerPicker.mount(palette,choice,ctx.projectData[room],update);
    mount(services,choice,room,update,update,[{key:'front-1'}]);
  }
  function complete(c,show){
    const source=c||setDrafts.get(document.getElementById('setServices'));
    if(FC.cabinetFronts?.isOpenStandard?.(source))return true;
    const choices=source?.subType==='lodowkowa'?FC.frontServices.fridgeKeys(source).map(k=>source.fridgeFinishes?.[k]):[source];
    if(choices.some(item=>/^paint\.(smooth|english|ribbed)$/.test(item?.frontService?.id))){
      show?.('Uzupełnij cenę frontu','Wybierz wykończenie i grupę cenową lakieru.');
      return false;
    }
    return true;
  }
  FC.cabinetFrontServices={mount,reset,bindSet,applySet,fridge,complete};
})();
