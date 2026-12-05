(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const screens = new WeakMap();
  const blank = () => ({version:1,walls:[],placements:[],obstacles:[]});
  const title = cab => cab.name || [cab.type,cab.subType,Math.round(Number(cab.width)*10)+' mm'].filter(Boolean).join(' · ');
  const clamp = (value,min,max)=>Math.max(min,Math.min(max,value));
  let releaseEditor,activeForm;

  function unmount(){
    releaseEditor?.();
    releaseEditor = null;
    activeForm = null;
  }

  function render(host,roomId){
    unmount();
    const {node,button,field,submitBar,wallField,toolbar,wallForm,submitWall,setLayer,viewTabs} = FC.drawingEditorControls;
    const forms = FC.drawingEditorControls.formMemory();
    activeForm = forms;
    const surfaceUI = FC.drawingSurfaceControls, surfaces = FC.drawingSurfaces;
    const storage = FC.drawingStorage, G = FC.drawingGeometry, owner = storage.scope(roomId);
    const renderer = FC.drawingCanvas, mobile = FC.drawingMobile, media = root.matchMedia('(max-width: 760px)');
    const fingerprint = JSON.stringify([owner.investor,owner.project,owner.room]);
    let state = screens.get(host);
    if(state?.fingerprint!==fingerprint){
      state = {fingerprint,view:0,wall:1,snap:'edge',mode:'outline',zoom:100,mobileZoom:100,panel:'cabinet-list',panelRatio:.36,history:[]};
      screens.set(host,state);
    }
    state.hiddenLayers ??= new Set();
    const shell = node('section',{class:'drawing2d','aria-label':'Rysunek 2D'});
    host.replaceChildren(shell);
    let room, drawing, walls, wall, visibleWall, items, obstacles, warnings, stage, canvas, drag, paintOptions;
    let busy = false, message = '', work, observer, camera;
    const restoreChrome = mobile.mountChrome(media,draw);
    releaseEditor = ()=>{
      observer?.disconnect();
      restoreChrome();
    };
    const roomName = root.document.getElementById('drawingRoomName');
    if(roomName) roomName.textContent = root.document.getElementById('roomTitle')?.textContent || 'Pomieszczenie';
    FC.views?.refreshSessionButtons?.();

    function draw(){
      room = root.projectData?.[roomId];
      if(!room || !host.contains(shell)) return;
      forms.remember();
      const scroll = [stage?.scrollLeft||0,stage?.scrollTop||0];
      drawing = room.drawing2d ?? blank();
      if(state.history.length && state.history.at(-1).after!==JSON.stringify(room.drawing2d)) state.history.length = 0;
      walls = G.walls(drawing);
      if(state.view && !walls.some(row=>row.id===state.view)) state.view = 0;
      wall = walls.find(row=>row.id===(state.view||state.wall)) || walls[0];
      visibleWall = state.view ? wall : null;
      items = renderer.itemsForRoom(room,walls);
      obstacles = G.obstacles(drawing,walls);
      if(!wall || (state.obstacle?.id && !obstacles.some(item=>item.o.id===state.obstacle.id))) state.obstacle = null;
      warnings = G.warnings(items,obstacles);
      for(const row of drawing.surfaces||[])if(row.kind==='countertop')warnings.set(row.id,surfaces.countertopWarnings(row,walls,items,obstacles));
      observer?.disconnect();
      shell.replaceChildren(toolbar({walls,wall,obstacles,items,media,state,G}),viewTabs(walls,state.view));
      work = node('div',{class:'drawing2d-work'});
      stage = node('div',{class:'drawing2d-stage'});
      paintOptions = {walls,wall:visibleWall,items,obstacles,room,appearance:FC.cabinetAppearance?.read(),selected:state.selected,selectedObstacle:state.obstacle?.id,
        warnings,mode:state.mode,zoom:state.zoom,preview:wallPreview(),selectedSurface:state.surface?.id,
        surfaces:[...(drawing.surfaces||[]).map(row=>state.panel==='counter-joint'&&state.joint?.surface.id===row.id?state.joint.surface:row),...(state.panel==='properties' && !state.surface?.id && state.surface?.sections.length
          ? [{...state.surface,preview:true}] : [])]};
      canvas = renderer.paint(stage,paintOptions);
      for(const layer of state.hiddenLayers)setLayer(canvas,layer,false);
      const frame = canvas?.getAttribute('viewBox').split(' ').map(Number);
      camera = canvas && media.matches ? mobile.camera(stage,canvas,frame,state,label=>{
        const value = shell.querySelector('.drawing2d-zoom');
        if(value.textContent!==label) value.textContent = label;
      }) : null;
      if(canvas) wirePointer();
      else{
        const empty = node('div',{class:'drawing2d-empty'});
        empty.append(button('Dodaj pierwszą ścianę','wall-form','first'));
        stage.append(empty);
      }
      const properties=panel(), form=properties.querySelector('[data-drawing-form]');
      forms.mount(form,form&&form.dataset.drawingForm+':'+(state.surface?.id||state.surface?.draftKey||state.obstacle?.id||state.obstacle?.kind||state.selected||state.wallFormTarget||''));
      work.append(stage,properties);
      shell.append(work,node('p',{class:'drawing2d-status',role:'status'},message));
      if(media.matches){
        mobile.setPanelRatio(work,state,state.panelRatio);
        camera?.update();
        camera?.keepSelectionVisible();
        observer = new ResizeObserver(()=>{
          camera?.update();
          camera?.keepSelectionVisible();
          mobile.revealField();
        });
        observer.observe(stage);
      }
      stage.scrollLeft = scroll[0]; stage.scrollTop = scroll[1];
      const activeView = shell.querySelector('.drawing2d-views [aria-pressed="true"]');
      if(activeView && media.matches){
        const nav = activeView.parentElement;
        nav.scrollLeft = clamp(activeView.offsetLeft-nav.offsetLeft-nav.clientWidth+activeView.offsetWidth+6,0,nav.scrollWidth);
      }
    }

    function positionForm(item){
      const form = node('form',{'data-drawing-form':'position'});
      const fields = node('div',{class:'drawing2d-form-fields'});
      fields.append(node('h3',{},item.label));
      wallField(fields,item.p.wallId,walls);
      field(fields,'Od początku ściany','along',item.p.along);
      field(fields,'Od ściany','inset',item.p.inset);
      field(fields,'Od podłogi','elevation',G.bottom(item.p,item.dimensions));
      const extras = node('div',{class:'drawing2d-form-extras'});
      extras.append(button('Edytuj szafkę','edit'),button('Zdejmij z rysunku','unplace'));
      for(const warning of warnings.get(item.p.cabinetId)||[]) extras.append(node('p',{class:'drawing2d-warning'},warning));
      fields.append(extras);
      form.append(fields,submitBar('Zastosuj położenie'));
      return form;
    }

    function obstacleForm(){
      const {id,kind,draft} = state.obstacle;
      const obstacle = draft || obstacles.find(item=>item.o.id===id)?.o || {};
      const form = node('form',{'data-drawing-form':'obstacle'});
      const fields = node('div',{class:'drawing2d-form-fields'});
      fields.append(node('h3',{},G.obstacleNames[kind]));
      wallField(fields,obstacle.wallId ?? wall.id,walls);
      field(fields,'Od początku ściany','along',obstacle.along,0);
      field(fields,'Szerokość','width',obstacle.width,1);
      field(fields,'Wysokość','height',obstacle.height,1);
      if(kind!=='door') field(fields,'Od podłogi do dolnej krawędzi','elevation',obstacle.elevation,0);
      if(kind==='radiator') field(fields,'Wystaje od ściany','depth',obstacle.depth,1);
      const extras = node('div',{class:'drawing2d-form-extras'});
      if(id) extras.append(button('Usuń przeszkodę','remove-obstacle',id));
      for(const warning of warnings.get(id)||[]) extras.append(node('p',{class:'drawing2d-warning'},warning));
      if(extras.childNodes.length) fields.append(extras);
      form.append(fields,submitBar(id?'Zastosuj zmiany':'Dodaj przeszkodę'));
      return form;
    }

    function cabinetList(){
      const list = node('div',{class:'drawing2d-cabinet-list'});
      if(!room.cabinets?.length) list.append(node('p',{},'W tym pomieszczeniu nie ma jeszcze szafek.'));
      for(const cab of room.cabinets||[]){
        const item = items.find(entry=>entry.p.cabinetId===cab.id);
        const el = button(title(cab),'cabinet',cab.id,state.selected===cab.id);
        const valid = G.size(cab,0);
        el.append(node('small',{},item?G.wallName(item.wall):valid?'Na rysunek':'Brak wymiarów'));
        if(!item && (!wall || !valid)) el.disabled = true;
        list.append(el);
      }
      return list;
    }

    function panel(){
      const aside = node('aside',{class:'drawing2d-panel'+(state.mobilePanel?' is-open':''),'aria-label':'Panel rysunku'});
      if(media.matches && state.mobilePanel){
        const handle = button(state.panelRatio>.5?'Zmniejsz panel':'Rozwiń panel','panel-size');
        handle.className = 'drawing2d-panel-handle';
        mobile.wirePanelHandle(handle,state);
        aside.append(handle);
      }
      const tabs = node('div',{class:'drawing2d-panel-tabs'});
      tabs.append(button('Szafki z projektu','panel','cabinet-list',state.panel==='cabinet-list'),
        button('Właściwości','panel','properties',state.panel==='properties'),
        button('Zwiń','panel-close'));
      aside.append(tabs);
      const content = node('div',{class:'drawing2d-panel-content'});
      if(state.panel==='cabinet-list') content.append(cabinetList());
      else if(state.panel==='surface-list') content.append(surfaceUI.list(drawing,!!wall));
      else if(state.panel==='realization-finish') content.append(FC.realizationDrawingView.finishForm(state.finishDraft||drawing.finish));
      else if(state.panel==='counter-joint'&&state.joint)content.append(surfaceUI.jointForm(state.joint.surface,state.joint.joint,state.joint.resolved,walls));
      else if(state.surface) content.append(surfaceUI.form(state.surface,{items,walls,room,warnings:warnings.get(state.surface.id)}));
      else if(state.obstacle) content.append(obstacleForm());
      else if(state.wallForm) content.append(wallForm(state,walls.find(row=>row.id===state.wallFormTarget)||wall,walls,room));
      else {
        const selected = items.find(item=>item.p.cabinetId===state.selected);
        if(selected) content.append(positionForm(selected));
        else if(wall) content.append(button(G.wallName(wall)+' — wymiary i nazwa','wall-form','edit'));
        else content.append(button('Dodaj pierwszą ścianę','wall-form','first'));
      }
      aside.append(content);
      return aside;
    }

    async function commit(next,complete,alignedSurface){
      const after = JSON.stringify(next);
      if(busy || JSON.stringify(room.drawing2d)===after) return;
      const before = structuredClone(room.drawing2d);
      busy = true;
      shell.setAttribute('aria-busy','true');
      try{
        const proposals = complete===finishUndo ? [] : surfaces.moved(room,next).filter(({before})=>before.id!==alignedSurface);
        if(proposals.length){
          const beforeRoom = JSON.stringify(room);
          const adapt = await surfaces.ask(proposals,walls);
          if(!host.contains(shell) || !storage.current(owner) || JSON.stringify(root.projectData[roomId])!==beforeRoom){
            throw Object.assign(Error('Zmienił się kontekst rysunku.'),{code:'LF_DRAWING_CONTEXT_CHANGED'});
          }
          if(adapt) next = surfaces.apply(next,proposals);
        }
        const saved = await storage.save(owner,next);
        if(!saved) message = 'Zmiana układu nie została potwierdzona.';
        else{
          if(complete!==finishUndo){
            state.history.push({before,after:JSON.stringify(root.projectData[roomId].drawing2d)});
            if(state.history.length>30) state.history.shift();
          }
          if(complete||alignedSurface)forms.discard();
          complete?.();
          FC.views?.refreshSessionButtons?.();
          message = '';
        }
      }catch(error){
        message = 'Zmiana układu nie została zapisana.';
        FC.infoBox?.open({title:'Zapis rysunku wstrzymany',message:error.code||message,okOnly:true});
      }finally{
        busy = false;
        shell.removeAttribute('aria-busy');
        draw();
      }
    }

    function finishUndo(){
      state.history.pop();
      if(state.history.length) state.history.at(-1).after = JSON.stringify(root.projectData[roomId].drawing2d);
      state.wallForm = null;
      state.obstacle = null;
      state.surface = null;
      state.joint = null;
      if(state.panel==='counter-joint')state.panel='surface-list';
      if(!root.projectData[roomId].drawing2d?.placements.some(p=>p.cabinetId===state.selected)) state.selected = null;
      state.camera = null;
    }

    function wallPreview(){
      return G.previewWall(drawing.walls,state.wallForm,Number(state.wallDraft?.length));
    }

    function updatePreview(){
      if(!canvas || !paintOptions.preview) return;
      paintOptions.preview = wallPreview();
      renderer.paintPreview(canvas,paintOptions.preview);
      if(state.hiddenLayers.has('dimensions'))setLayer(canvas,'dimensions',false);
      const frame = renderer.frame(paintOptions);
      if(camera) camera.refit(frame);
      else canvas.setAttribute('viewBox',frame.join(' '));
    }

    function replacePlacement(p){
      const next = structuredClone(drawing);
      next.placements = next.placements.map(row=>row.cabinetId===p.cabinetId?p:row);
      return next;
    }

    function select(item,showPanel){
      state.selected = item.p.cabinetId;
      state.surface = null;
      state.obstacle = null;
      state.wallForm = null;
      state.wallDraft = null;
      state.wall = item.p.wallId;
      if(state.view) state.view = item.p.wallId;
      state.panel = 'properties';
      if(showPanel) state.mobilePanel = true;
    }

    function place(id){
      const item = items.find(row=>row.p.cabinetId===id);
      if(item){select(item,true);draw();return;}
      const cab = room.cabinets.find(row=>row.id===id);
      if(!wall || !cab) return;
      const dimensions = G.size(cab,0,room);
      if(!dimensions) return;
      const base = FC.ovenModule?.isModule(cab) ? items.find(row=>row.p.cabinetId===state.selected && row.wall.id===wall.id &&
        row.cabinet.type==='stojąca' && row.p.rotation===0 && row.dimensions.span===dimensions.span && row.dimensions.depth>=dimensions.depth) : null;
      const elevation = base ? base.p.elevation+base.dimensions.height : G.elevation(room,cab);
      const along = base ? base.p.along : Math.max(0,...items.filter(row=>row.p.wallId===wall.id && G.bottom(row.p,row.dimensions)<elevation+dimensions.height
        && row.p.elevation+row.dimensions.height>elevation-dimensions.floorOffset).map(row=>row.p.along+row.dimensions.span));
      const p = {cabinetId:id,wallId:wall.id,along,inset:base?.p.inset || 0,elevation,rotation:0};
      void commit({...drawing,placements:[...drawing.placements,p]},()=>select({p},true));
    }

    const actions = {
      view(value){FC.drawingEditorControls.changeView(state,value,forms.dirty());},
      mode(value){state.mode=value;},snap(value){state.snap=value;},
      zoom(value){
        if(media.matches){camera?.zoom(state.mobileZoom+Number(value));return false;}
        state.zoom=clamp(state.zoom+Number(value),75,225);
      },
      fit(){
        state.camera = null;
        if(media.matches){camera?.zoom(100);return false;}
        state.zoom = 100;
        stage.scrollTo(0,0);
      },
      undo(){
        if(state.history.length) void commit(state.history.at(-1).before,finishUndo);
        return false;
      },
      'wall-form'(value){
        state.wallForm=value;
        state.surface=null;
        state.wallDraft=null;
        state.obstacle=null;
        state.panel='properties';
        state.mobilePanel=true;
        if(value!=='edit'){
          state.view=0;
          if(value==='left' || value==='right') state.wall=(value==='left'?walls[0]:walls.at(-1)).id;
          state.selected=null;
          state.mobileZoom=100;
          state.camera=null;
        }
        state.wallFormTarget=value==='edit'?wall?.id:state.wall;
      },
      'add-obstacle'(kind){selectObstacle({kind});},
      'surface-list'(){state.panel='surface-list';state.mobilePanel=true;},
      'installation-pdf'(){renderer.printInstallation(room,roomName?.textContent||'Pomieszczenie');return false;},
      'realization-finish'(){state.panel='realization-finish';state.mobilePanel=true;},
      'add-surface'(kind){openSurface(surfaceUI.create(room,wall.id,kind,state.selected));},
      'add-counter-section':id=>editCounterSections(id,false),
      'remove-counter-section':id=>editCounterSections(id,true),
      'cancel-counter-joint'(){state.joint=null;state.panel='surface-list';},
      'cancel-form'(){forms.discard();state.wallForm=null;state.wallDraft=null;state.obstacle=null;state.surface=null;state.selected=null;state.finishDraft=null;state.panel='properties';},
      'edit-surface'(id){
        const surface = drawing.surfaces?.find(row=>row.id===id);
        if(surface) openSurface(surfaceUI.edit(surface,room));
      },
      'fit-surface'(){
        const next = surfaces.refit(state.surface,room);
        if(next){forms.discard();state.surface.sections = next.sections;}
      },
      'remove-surface'(id){
        void commit({...drawing,surfaces:drawing.surfaces.filter(row=>row.id!==id)},()=>{
          state.surface=null;
          state.panel='surface-list';
        });
        return false;
      },
      'edit-obstacle'(id){
        const item = obstacles.find(item=>item.o.id===id);
        if(item) selectObstacle(item.o);
      },
      'remove-obstacle'(id){
        const remaining = drawing.obstacles.filter(o=>o.id!==id);
        void commit({...drawing,obstacles:remaining},()=>{state.obstacle=null;});
        return false;
      },
      panel(value){state.panel=value;state.mobilePanel=true;},
      'panel-close'(){state.mobilePanel=false;},
      'panel-size'(){mobile.setPanelRatio(work,state,state.panelRatio>.5?.36:.70);return false;},
      properties(){state.wallForm=null;state.surface=null;state.panel='properties';state.mobilePanel=true;},
      cabinet(value){place(value);return false;},
      edit(){if(state.selected && storage.current(owner))FC.cabinetModal.openCabinetModalForEdit(state.selected);return false;},
      rotate(value){
        const p = items.find(row=>row.p.cabinetId===state.selected)?.p;
        if(p) void commit(replacePlacement(value==='mirror'?{...p,mirrored:!p.mirrored}:{...p,rotation:(p.rotation+Number(value)+4)%4}));
        return false;
      },
      unplace(){
        const placements = drawing.placements.filter(p=>p.cabinetId!==state.selected);
        void commit({...drawing,placements},()=>{state.selected=null;state.panel='cabinet-list';});
        return false;
      }
    };
    const editCounterSections=(id,remove)=>surfaceUI.editSections(state.surface,room,walls,shell.querySelector('[data-drawing-form=surface]'),Number(id),remove,forms.discard);
    function openSurface(draft){
      draft.draftKey ??= FC.utils.uid();
      state.surface=draft;
      state.selected=null;
      state.wallForm=null;
      state.obstacle=null;
      state.panel='properties';
      state.mobilePanel=true;
    }
    function openJoint(value){
      state.joint=surfaceUI.findJoint(drawing,value);
      if(!state.joint)return;
      state.surface=null;state.wallForm=null;state.obstacle=null;state.selected=null;
      state.panel='counter-joint';state.mobilePanel=true;
    }
    function nextJoint(data){
      const {surface,joint,resolved}=state.joint;
      const next=surfaceUI.readJoint(surface,joint,resolved,data);
      const context=surfaceUI.jointContext(next,joint.id,walls);
      if(!context?.resolved.valid)throw Error('Brakuje miejsca na połączenie przy podanych wymiarach blatu.');
      return context;
    }
    function selectObstacle({id,kind,wallId}){
      state.selected = null;
      state.surface = null;
      state.wallForm = null;
      state.wallDraft = null;
      state.obstacle = {id,kind};
      if(wallId){
        state.wall = wallId;
        if(state.view) state.view = wallId;
      }
      state.panel = 'properties';
      state.mobilePanel = true;
    }
    shell.addEventListener('click',event=>{
      const el = event.target.closest('[data-drawing-action]');
      if(!el || busy) return;
      if(el.dataset.drawingAction==='layer'){
        const layer=el.dataset.value, visible=state.hiddenLayers.delete(layer);
        if(!visible)state.hiddenLayers.add(layer);
        el.setAttribute('aria-pressed',String(visible));
        setLayer(canvas,layer,visible);
        return;
      }
      el.closest('details')?.removeAttribute('open');
      if(actions[el.dataset.drawingAction](el.dataset.value)!==false) draw();
    });
    shell.addEventListener('toggle',event=>{
      if(event.target.matches?.('details.drawing2d-menu') && event.target.open){
        for(const menu of shell.querySelectorAll('details.drawing2d-menu[open]')){
          if(menu!==event.target) menu.open=false;
        }
      }
    },true);
    shell.addEventListener('input',event=>{
      const surfaceForm=event.target.closest('[data-drawing-form="surface"]');
      if(surfaceForm&&event.target.name.startsWith('cut')){
        try{state.surface.sections=surfaceUI.readAllowances(state.surface,new FormData(surfaceForm));}catch(_){}
        return;
      }
      if(!event.target.closest('[data-drawing-form="wall"]')) return;
      state.wallDraft ??= {};
      state.wallDraft[event.target.name] = event.target.value;
      if(event.target.name==='length') updatePreview();
    });
    shell.addEventListener('change',event=>{
      const jointForm=event.target.closest('[data-drawing-form="counter-joint"]');
      if(jointForm&&!busy){
        try{state.joint=nextJoint(new FormData(jointForm));draw();}
        catch(error){FC.infoBox?.open({title:'Sprawdź połączenie',message:error.message,okOnly:true});}
        return;
      }
      const form = event.target.closest('[data-drawing-form="surface"]');
      if(form&&event.target.name==='surfaceMaterial')surfaceUI.syncMaterial(form,state.surface,room);
      if(!form || !['support','source','wallId','plane'].includes(event.target.name) || busy) return;
      try{
        const draft={...state.surface,materialId:form.elements.surfaceMaterial?.value||''};
        surfaceUI.setSupports(draft,room,new FormData(form));
        forms.discard();
        state.surface=draft;
        draw();
      }catch(error){
        try{state.surface.sections=surfaceUI.readAllowances(state.surface,new FormData(form));}catch(_){}
        draw();
        FC.infoBox?.open({title:'Sprawdź właściwości panelu',message:error.message,okOnly:true});
      }
    });
    shell.addEventListener('submit',event=>{
      event.preventDefault();
      if(busy) return;
      const form = event.target, data = new FormData(form);
      const read = name=>Number(data.get(name));
      if(form.dataset.drawingForm==='wall'){
        const before = JSON.stringify(room);
        void submitWall({data,state,wall:walls.find(row=>row.id===state.wallFormTarget)||wall,drawing,commit,canSave:()=>host.contains(form) && storage.current(owner)
          && JSON.stringify(root.projectData[roomId])===before});
      }else if(form.dataset.drawingForm==='obstacle'){
        const current = state.obstacle;
        const {kind} = current;
        const id = current.id || current.draft?.id || 'obs_'+FC.utils.uid();
        const next = {id,kind,wallId:read('wallId'),along:read('along'),width:read('width'),height:read('height'),
          elevation:kind==='door'?0:read('elevation')};
        if(kind==='radiator') next.depth = read('depth');
        current.draft = next;
        const records = drawing.obstacles||[];
        const obstacles = current.id ? records.map(o=>o.id===id?next:o) : [...records,next];
        void commit({...drawing,obstacles},()=>selectObstacle(next));
      }else if(form.dataset.drawingForm==='counter-joint'){
        try{
          const context=nextJoint(data);
          void commit({...drawing,surfaces:drawing.surfaces.map(row=>row.id===context.surface.id?context.surface:row)},()=>{state.joint=context;});
        }catch(error){FC.infoBox?.open({title:'Sprawdź połączenie',message:error.message,okOnly:true});}
      }else if(form.dataset.drawingForm==='finish'){
        state.finishDraft=FC.realizationDrawingView.readFinish(data);
        void commit({...drawing,finish:state.finishDraft},()=>{
          state.finishDraft=null;
          state.panel='surface-list';
        });
      }else if(form.dataset.drawingForm==='surface'){
        try{
          const align=event.submitter?.name==='align', {next,placements,updated}=surfaceUI.saveDraft(state.surface,room,data,align);
          void commit({...drawing,placements,surfaces:updated},()=>openSurface(surfaceUI.edit(next,root.projectData[roomId])),align?next.id:undefined);
        }catch(error){FC.infoBox?.open({title:'Sprawdź właściwości panelu',message:error.message,okOnly:true});}
      }else{
        const item = items.find(row=>row.p.cabinetId===state.selected);
        if(!item) return;
        const next = {...item.p,wallId:read('wallId'),along:read('along'),inset:read('inset'),elevation:read('elevation')+item.dimensions.floorOffset};
        void commit(replacePlacement(next),()=>select({p:next},false));
      }
    });

    function wirePointer(){
      const surface = canvas;
      const point = (event,inverse)=>new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse);
      function cancelDrag(release=true){
        const {group,id} = drag;
        drag = null;
        group.removeAttribute('transform');
        group.classList.remove('is-snapped');
        if(release && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
      }
      function beginDrag(event,group){
        const item = items.find(row=>row.p.cabinetId===group.dataset.cabinet);
        const inverse = surface.getScreenCTM()?.inverse();
        if(item && inverse) drag = {group,inverse,start:point(event,inverse),item,id:event.pointerId,
          pointerType:event.pointerType,p:item.p,moved:false};
      }
      function moveDrag(event){
        if(drag?.id!==event.pointerId) return;
        const {item,start,inverse,group} = drag;
        const now = point(event,inverse), dx = now.x-start.x, dy = now.y-start.y;
        if(!drag.moved && Math.hypot(dx,dy)<Math.abs(inverse.a)*5) return;
        drag.moved = true;
        const p = item.p;
        const delta = G.fromPlan(item.wall,{x:item.wall.x+dx,y:item.wall.y+dy});
        const next = {...p,along:Math.round(p.along+(visibleWall?dx:delta.along)),
          inset:visibleWall?p.inset:Math.round(p.inset+delta.inset),
          elevation:visibleWall?Math.round(p.elevation-dy):p.elevation};
        const neighbors = items.filter(row=>row!==item);
        drag.p = G.snap(next,item.wall,item.dimensions,neighbors,state.snap,Math.abs(inverse.a)*12,!!visibleWall);
        group.classList.toggle('is-snapped',['along','inset','elevation'].some(key=>drag.p[key]!==next[key]));
        const previous = G.toPlan(item.wall,p.along,p.inset), target = G.toPlan(item.wall,drag.p.along,drag.p.inset);
        group.setAttribute('transform',visibleWall?`translate(${drag.p.along-p.along} ${p.elevation-drag.p.elevation})`
          :`translate(${target.x-previous.x} ${target.y-previous.y})`);
      }
      function finishDrag(event){
        if(drag?.id!==event.pointerId) return;
        const {item,p,moved} = drag;
        cancelDrag(false);
        const next = replacePlacement(p);
        if(moved && JSON.stringify(next)!==JSON.stringify(drawing)){
          void commit(next,()=>select({p},false));
        }else if(!moved){select(item,true);draw();}
      }
      const discardCapturedDrag = event=>{if(drag?.id===event.pointerId) cancelDrag();};
      if(media.matches) mobile.wirePointers(surface,state,camera,{busy:()=>busy,begin:beginDrag,move:moveDrag,
        finish:finishDrag,cancel:()=>{if(drag) cancelDrag(false);},select(target){
          if(target.dataset.counterJoint)openJoint(target.dataset.counterJoint);
          else if(target.dataset.cabinet) select(items.find(item=>item.p.cabinetId===target.dataset.cabinet),true);
          else if(target.dataset.surface) actions['edit-surface'](target.dataset.surface);
          else actions['edit-obstacle'](target.dataset.obstacle);
          draw();
        }});
      else{
        surface.addEventListener('touchstart',event=>{
          if(drag?.pointerType==='touch' && event.touches.length>1) cancelDrag();
        },{passive:true});
        surface.addEventListener('touchmove',event=>{
          if(drag?.pointerType!=='touch') return;
          if(event.touches.length>1){cancelDrag();return;}
          if(event.cancelable) event.preventDefault();
        },{passive:false});
        surface.addEventListener('pointerdown',event=>{
          const group = event.target.closest('[data-cabinet]');
          if(!group || event.button!==0 || !event.isPrimary || busy || drag) return;
          beginDrag(event,group);
          if(drag) surface.setPointerCapture(event.pointerId);
        });
        surface.addEventListener('pointermove',moveDrag);
        surface.addEventListener('pointerup',finishDrag);
        surface.addEventListener('pointercancel',discardCapturedDrag);
        surface.addEventListener('lostpointercapture',discardCapturedDrag);
        surface.addEventListener('click',event=>{
          const joint=event.target.closest('[data-counter-joint]')?.dataset.counterJoint;
          if(!busy&&joint){openJoint(joint);draw();return;}
          const profile = event.target.closest('[data-surface]')?.dataset.surface;
          if(!busy && profile){actions['edit-surface'](profile);draw();return;}
          const id = event.target.closest('[data-obstacle]')?.dataset.obstacle;
          if(!busy && id){actions['edit-obstacle'](id);draw();}
        });
      }
      surface.addEventListener('keydown',event=>{
        if(busy || !['Enter',' '].includes(event.key)) return;
        const joint=event.target.closest('[data-counter-joint]')?.dataset.counterJoint;
        if(joint){event.preventDefault();openJoint(joint);draw();return;}
        const profile = event.target.closest('[data-surface]')?.dataset.surface;
        if(profile){event.preventDefault();actions['edit-surface'](profile);draw();return;}
        const obstacle = event.target.closest('[data-obstacle]')?.dataset.obstacle;
        if(obstacle){event.preventDefault();actions['edit-obstacle'](obstacle);draw();return;}
        const id = event.target.closest('[data-cabinet]')?.dataset.cabinet;
        if(id){event.preventDefault();select(items.find(row=>row.p.cabinetId===id),true);draw();}
      });
    }
    draw();
  }
  FC.drawingEditor = {render,unmount,hasPendingForm:()=>activeForm?.dirty()===true};
})(window);
