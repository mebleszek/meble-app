(function(root){
  'use strict';
  const FC = root.FC = root.FC || {}, doc = root.document;
  const layers = {lower:'Dolne szafki',upper:'Górne szafki',module:'Moduły',countertop:'Blaty',
    led:'LED-y',wall:'Panele',finishes:'Cokoły, blendy i boki',dimensions:'Wymiary',numbers:'Numeracja szafek',opening:'Kierunki otwierania',survey:'Pomiary',controls:'Wymiary kontrolne',notes:'Notatki',swings:'Otwieranie okien i drzwi',utilities:'Instalacje',levels:'Podłoga i sufit'};
  const cabinetLayer = cabinet=>cabinet.type==='moduł'?'module':cabinet.type==='wisząca'?'upper':'lower';
  function node(tag,attrs={},text){
    const element = doc.createElement(tag);
    for(const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
    if(text) element.textContent = text;
    return element;
  }

  function button(text,action,value,pressed){
    const attrs = {type:'button','data-drawing-action':action};
    if(value!==undefined) attrs['data-value'] = String(value);
    if(pressed!==undefined) attrs['aria-pressed'] = pressed;
    return node('button',attrs,text);
  }

  function menu(name,icon,buttons){
    const group = node('details',{class:'drawing2d-menu'});
    group.append(node('summary',{'aria-label':name},icon+' '+name));
    const body = node('div');
    body.append(...buttons);
    group.append(body);
    return group;
  }

  function field(form,label,name,value,min){
    const wrapper = node('label',{},label+' (mm)');
    const attrs = {type:'number',inputmode:min===undefined?'decimal':'numeric',name,step:1,required:''};
    if(min!==undefined) attrs.min = min;
    const input = node('input',attrs);
    input.value = value ?? '';
    wrapper.append(input);
    form.append(wrapper);
    return input;
  }

  function submitBar(label){
    const footer = node('div',{class:'drawing2d-form-footer'});
    footer.append(node('button',{type:'submit',class:'drawing2d-primary'},label));
    return footer;
  }

  function formMemory(){
    const records=new Map();
    const entries=form=>[...form.elements].filter(el=>el.name&&el.type!=='submit'&&!el.readOnly);
    const signature=el=>el.name+(el.type==='checkbox'||el.type==='radio'?':'+el.value:'');
    let active;
    const isToggle=el=>el.type==='checkbox'||el.type==='radio';
    const valueOf=el=>isToggle(el)?el.checked:el.value;
    const changes=({form,initial})=>entries(form).flatMap(el=>{
      const name=signature(el),value=valueOf(el);
      return initial.get(name)===value?[]:[[name,value]];
    });
    return {
      dirty:()=>!!active&&changes(active).length>0,
      remember(){
        if(!active)return;
        const draft=changes(active);
        if(draft.length)records.set(active.key,new Map(draft));
        else records.delete(active.key);
        active=null;
      },
      mount(form,key){
        if(!form||!key)return;
        const fields=entries(form);
        const initial=new Map(fields.map(el=>[signature(el),valueOf(el)]));
        const draft=records.get(key);
        for(const el of fields){
          const value=draft?.get(signature(el));
          if(value===undefined)continue;
          if(isToggle(el))el.checked=value;
          else if(el.tagName!=='SELECT'||[...el.options].some(option=>option.value===value))el.value=value;
        }
        if(draft)form.dispatchEvent(new Event('input'));
        active={key,form,initial};
        const footer=form.querySelector('.drawing2d-form-footer');
        if(footer&&!form.querySelector('[data-drawing-action^="cancel-"]'))footer.prepend(button('Anuluj','cancel-form'));
      },
      discard(){
        if(active)records.delete(active.key);
        active=null;
      }
    };
  }

  function changeView(state,value,keepForm){
    state.view=Number(value);
    if(state.view)state.wall=state.view;
    if(!keepForm)Object.assign(state,{selected:null,wallForm:null,wallDraft:null,obstacle:null,surface:null,resizeCounter:false});
    state.camera=null;
  }

  function viewTabs(walls,current){
    const nav=node('nav',{class:'drawing2d-views','aria-label':'Widoki rysunku'});
    nav.append(button('Rzut z góry','view',0,!current));
    for(const wall of walls)nav.append(button(FC.drawingGeometry.wallName(wall),'view',wall.id,current===wall.id));
    nav.append(button('3D','view','3d',current==='3d'));
    return nav;
  }

  function wallField(form,wallId,walls){
    const wallLabel = node('label',{},'Ściana'), select = node('select',{name:'wallId'});
    for(const row of walls) select.append(node('option',{value:row.id},FC.drawingGeometry.wallName(row)));
    select.value = String(wallId);
    wallLabel.append(select); form.append(wallLabel);
  }

  function wallForm(state,wall,walls,room){
    const G = FC.drawingGeometry, side = state.wallForm, edit = side==='edit';
    const name = G.wallShortName(edit?wall:G.nextWallId(walls));
    const form = node('form',{'data-drawing-form':'wall'});
    const fields = node('div',{class:'drawing2d-form-fields'});
    fields.append(node('h3',{},edit ? G.wallName(wall)+' — wymiary i nazwa' : 'Dodaj ścianę '+name));
    if(side==='left' || side==='right')fields.append(node('p',{class:'drawing2d-form-note'},
      `Od ${side==='left'?'początku':'końca'} ściany ${G.wallShortName(wall)}`));
    const label = node('label',{},'Nazwa ściany'), input = node('input',{type:'text',name:'name',maxlength:40,required:''});
    input.value = name;
    label.append(input);
    fields.append(label);
    field(fields,'Długość','length',edit?wall.length:undefined,1);
    field(fields,'Wysokość','height',wall?.height ?? Math.round((Number(room.settings?.roomHeight)||260)*10),1);
    for(const f of fields.querySelectorAll('input[type=number]'))f.max=99999;
    FC.surveyFields.wallFields(fields,state,wall,walls);
    form.append(fields,submitBar(edit?'Zastosuj':'Dodaj ścianę'));
    return form;
  }

  async function submitWall({data,state,wall,drawing,canSave,commit}){
    const G = FC.drawingGeometry, side = state.wallForm;
    const id = side==='edit'?wall.id:G.nextWallId(drawing.walls);
    const name = data.get('name').trim();
    if(!name)return;
    const sameName = drawing.walls.find(row=>row.id!==id && G.wallShortName(row).toLocaleLowerCase('pl')===name.toLocaleLowerCase('pl'));
    if(sameName && side!=='edit'){
      FC.infoBox.open({title:'Nazwa jest już używana',message:'Wpisz inną nazwę ściany.',okOnly:true});
      return;
    }
    if(sameName && !await FC.confirmBox.ask({title:'Zamienić nazwy ścian?',
      message:`${G.wallName(wall)} otrzyma nazwę ${name}, a ${G.wallName(sameName)} nazwę ${G.wallShortName(wall)}.`,
      confirmText:'Zamień nazwy',cancelText:'Anuluj',cancelTone:'neutral'}))return;
    if(!canSave())return;
    const next = {id,length:Number(data.get('length')),height:Number(data.get('height'))};
    if(name!==G.wallShortName(id))next.name=name;
    const rows = drawing.walls.map(row=>row===sameName?{...row,name:G.wallShortName(wall)}:row);
    const updated=side==='edit'&&drawing.surfaces?.some(row=>row.kind==='side-filler')
      ? {surfaces:drawing.surfaces.map(surface=>surface.kind!=='side-filler'?surface:{...surface,sections:surface.sections.map(section=>
        section.wallId===id?{...section,height:next.height}:section)})}
      : {};
    let result;
    try{result=data.has('bearing')?FC.surveyFields.wallData(next,data,state,rows):G.wallRows(rows,side,next);}
    catch(e){FC.infoBox.open({title:'Sprawdź wymiary',message:e.message,okOnly:true});return;}
    if(FC.surveyMath?.crossing(result)&&!await FC.confirmBox.ask({title:'Ściany się przecinają',message:'Zachować taki przebieg ścian?',confirmText:'Zachowaj',cancelText:'Wróć'}))return;
    if(!canSave())return;
    void commit({...drawing,...updated,walls:result},()=>{
      state.wall=id;
      state.continuous=data.has('continuous');
      state.wallForm=state.continuous?(side==='left'?'left':'right'):null;
      state.wallFormTarget=id;
      state.wallDraft=null;
      if(side!=='edit')state.mobilePanel=state.continuous;
    });
  }

  function proposalCount(container=doc){
    const count=FC.layoutOptions?.progress?.()||'';
    for(const trigger of container.querySelectorAll('[data-drawing-action="suggest-layout"],.drawing2d-more > summary')){
      const more=trigger.tagName==='SUMMARY',name=more?'⋯ Więcej':'Zaproponuj układ';
      const text=count?(more?'⋯ '+count:name+' · '+count):name;
      if(trigger.textContent!==text)trigger.textContent=text;
      if(count)trigger.title='Gotowe propozycje · '+count;
      else trigger.removeAttribute('title');
    }
  }
  function toolbar({walls,wall,obstacles,items,media,state,G}){
    const bar = node('div',{class:'drawing2d-tools','aria-label':'Narzędzia rysunku'});
    const wallActions = walls.length ? [
      button('Zmień wymiary i nazwę','wall-form','edit'),
      ...(media.matches || wall===walls[0] ? [button('Dodaj z lewej','wall-form','left')] : []),
      ...(media.matches || wall===walls.at(-1) ? [button('Dodaj z prawej','wall-form','right')] : [])
    ] : [button('Dodaj pierwszą ścianę','wall-form','first')];
    if(!walls.length&&state.redo?.length)wallActions.push(button('Ponów','redo'));
    if(walls.length)wallActions.push(button('Pomiar pomieszczenia','survey'),button('Wnęka lub uskok','jog'),
      button(state.measure?'Anuluj wymiar':'Wymiar z dwóch punktów','measure'),button('Pomiar PDF','measurement-print'),
      ...(state.redo?.length?[button('Ponów','redo')]:[]),
      ...(state.initial?[button('Wersja wstępna PDF','initial-print')]:[button('Rozpocznij korektę pomiaru','correction')]));
    const presets={survey:'Pomiar',design:'Projektowanie',install:'Montaż',all:'Wszystkie',none:'Żadna'};
    const viewMenu = menu('Widok','◉',[...[['outline','Bez kolorów'],['color','Kolory'],['texture','Tekstury']]
      .map(([value,label])=>button(label,'mode',value,state.mode===value)),node('strong',{},'Warstwy'),
      ...Object.entries(presets).map(([v,n])=>button(n,'preset',v)),
      ...Object.entries(layers).map(([value,label])=>button(label,'layer',value,!state.hiddenLayers.has(value)))]);
    viewMenu.classList.add('drawing2d-layer-menu');
    bar.append(viewMenu,menu('Ściany','▱',wallActions));
    const addObstacles = Object.entries({window:'Dodaj okno',door:'Dodaj futrynę',radiator:'Dodaj kaloryfer',drain:'Dodaj odpływ',socket:'Dodaj gniazdko',...Object.fromEntries(Object.entries(G.obstacleNames).slice(5))}).map(([kind,label])=>{
      const el = button(label,'add-obstacle',kind);
      el.disabled = !wall;
      return el;
    });
    const obstacleMenu = menu('Przeszkody','▣',[...addObstacles,...obstacles.map(({o,label})=>
      button(`Edytuj · ${label} · ${G.wallName(o.wallId,walls)} · ${o.along} mm`,'edit-obstacle',o.id))]);
    obstacleMenu.classList.add('drawing2d-obstacle-menu');
    bar.append(obstacleMenu);
    const hasSelection = items.some(item=>item.p.cabinetId===state.selected);
    const snap = [['edge','Do krawędzi'],['corner','Do narożnika'],['off','Wyłącz']]
      .map(([value,label])=>button(label,'snap',value,state.snap===value));
    if(media.matches){
      const selectedActions = [button('Edytuj szafkę','edit'),button('Edytuj położenie','properties'),
        button('Obróć 90° w lewo','rotate',-1),button('Obróć 90° w prawo','rotate',1),button('Odbij lustrzanie','rotate','mirror')];
      for(const control of selectedActions) control.disabled = !hasSelection;
      const more = menu('Więcej','⋯',[
        button('Blaty i panele','surface-list'),
        ...(walls.length?[button('Zaproponuj układ','suggest-layout')]:[]),
        ...(walls.length?[button('Dokumentacja montażowa PDF','installation-pdf')]:[]),
        node('strong',{},'Zaznaczona szafka'),...selectedActions,node('strong',{},'Przyciąganie'),...snap
      ]);
      more.classList.add('drawing2d-more');
      bar.append(more);
    }else if(hasSelection){
      bar.append(menu('Szafka','▤',[button('Edytuj szafkę','edit'),button('Edytuj położenie','properties')]),
        menu('Obrót','↻',[button('90° w lewo','rotate',-1),button('90° w prawo','rotate',1),button('Odbij lustrzanie','rotate','mirror')]));
    }
    if(!media.matches){
      bar.append(button('Blaty i panele','surface-list'),menu('Przyciąganie','⊣',snap));
      if(walls.length)bar.append(button('Zaproponuj układ','suggest-layout'));
      if(walls.length)bar.append(button('Dokumentacja montażowa PDF','installation-pdf'));
    }
    const zoomOut = button('−','zoom',-25), zoomIn = button('+','zoom',25);
    zoomOut.setAttribute('aria-label','Pomniejsz'); zoomIn.setAttribute('aria-label','Powiększ');
    const controls = node('div',{class:'drawing2d-view-tools','aria-label':'Skala i historia'});
    const undo = button('Cofnij','undo');
    undo.disabled = !state.history.length;
    controls.append(zoomOut,node('span',{class:'drawing2d-zoom'},(media.matches?state.mobileZoom:state.zoom)+'%'),zoomIn,
      button('Dopasuj','fit'),undo);
    bar.append(controls);
    proposalCount(bar);
    return bar;
  }

  function setLayer(canvas,layer,visible){
    for(const group of canvas?.querySelectorAll(`[data-drawing-layer="${layer}"]`)||[])
      group.style.display=visible?'':'none';
  }

  function toggleLayer(shell,button,state,canvas,draw){
    const layer=button.dataset.value,visible=state.hiddenLayers.delete(layer);
    if(!visible)state.hiddenLayers.add(layer);
    button.setAttribute('aria-pressed',String(visible));
    setLayer(canvas,layer,visible);
    if(['lower','upper','module','countertop'].includes(layer)){
      draw(true);
      const toggle=shell.querySelector(`[data-drawing-action=layer][data-value=${layer}]`);
      toggle.closest('details').open=true;toggle.focus({preventScroll:true});
    }
  }

  function openDesignTool(id,{room,roomId,wall,walls,drawing,current,dirty,getRoom,save}){
    let snapshot=JSON.stringify(room);
    const survey=id==='survey';
    if(!current()||dirty()){
      FC.infoBox.open({title:survey?'Pomiar pomieszczenia':'Propozycje układu',message:current()?'Zakończ edycję formularza na rysunku i spróbuj ponownie.':'Sesja rysunku uległa zmianie. Otwórz ponownie bieżący rysunek.',okOnly:true});
      return;
    }
    const allowed=()=>current()&&JSON.stringify(getRoom())===snapshot;
    async function saveLibrary(library){
      if(!allowed())return false;
      const ok=await save(getRoom().drawing2d,undefined,undefined,{library,expected:snapshot});
      if(ok)snapshot=JSON.stringify(getRoom());
      return ok;
    }
    void FC.designTools.open(survey?'survey':'layouts',api=>api.open({walls,wall,drawing,room,roomId,allowed,save,saveLibrary,getRoom}),allowed);
  }

  function connectionFields(fields,obstacle,walls){
    const along=field(fields,'Środek od początku ściany','along',obstacle.along,0);
    const elevation=field(fields,'Środek od podłogi','elevation',obstacle.elevation,0);
    const pick=fields.querySelector('[name=wallId]');
    const bounds=()=>{const w=walls.find(w=>w.id===Number(pick.value));along.max=w.length;elevation.max=w.height;};
    pick.addEventListener('change',bounds);bounds();
  }

  function connectionSymbol(svg,group,o,x,y,active){
    const drain=o.kind==='drain',color=drain?'#006fa6':'#b45309';
    svg('title',{},group,FC.drawingGeometry.obstacleNames[o.kind]+' · '+o.along+' mm · wys. '+o.elevation+' mm');
    svg('circle',{cx:x,cy:y,r:51,fill:color,stroke:active?'#e11d48':'white','stroke-width':active?12:6},group);
    if(!drain&&o.kind!=='socket')svg('text',{x,y:y+14,'font-size':42,'text-anchor':'middle',fill:'white'},FC.drawingGeometry.obstacleNames[o.kind][0]);
    else if(drain)svg('circle',{cx:x,cy:y,r:25,fill:'none',stroke:'#fff','stroke-width':10},group);
    else for(const offset of [-17,17])svg('circle',{cx:x+offset,cy:y,r:10,fill:'white'},group);
  }

  FC.drawingEditorControls = {proposalCount,layers,connectionFields,connectionSymbol,node,button,field,submitBar,wallField,wallForm,submitWall,toolbar,cabinetLayer,setLayer,formMemory,changeView,viewTabs,toggleLayer,openDesignTool};
})(window);
