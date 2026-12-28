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
    const handleEditor=FC.drawingHandleControls.create();
    activeForm={dirty:()=>forms.dirty()||handleEditor.dirty()};
    const surfaceUI = FC.drawingSurfaceControls, surfaces = FC.drawingSurfaces;
    const storage = FC.drawingStorage, G = FC.drawingGeometry, owner = storage.scope(roomId);
    const renderer = FC.drawingCanvas, mobile = FC.drawingMobile, media = root.matchMedia('(max-width: 760px)');
    const fingerprint = JSON.stringify([owner.investor,owner.project,owner.room]);
    let state = screens.get(host);
    if(state?.fingerprint!==fingerprint){
      state = {fingerprint,view:0,wall:1,snap:'edge',mode:'outline',zoom:100,mobileZoom:100,panel:'cabinet-list',panelRatio:.36,history:[]};
      screens.set(host,state);
    }
    state.hiddenLayers ??= new Set(['numbers']);
    const shell = node('section',{class:'drawing2d','aria-label':'Rysunek 2D'});
    host.replaceChildren(shell);
    let room, drawing, walls, wall, visibleWall, items, obstacles, warnings, stage, canvas, paintOptions;
    let busy = false, message = '', work, observer, camera, preview3d;
    const restoreChrome = mobile.mountChrome(media,()=>draw());
    releaseEditor = ()=>{
      observer?.disconnect();
      preview3d?.dispose();
      restoreChrome();
    };
    const roomName = root.document.getElementById('drawingRoomName');
    if(roomName) roomName.textContent = root.document.getElementById('roomTitle')?.textContent || 'Pomieszczenie';
    FC.views?.refreshSessionButtons?.();
    function draw(keepPanel=false){
      const area = selector => shell.querySelector(selector),scrollAreas=['.drawing2d-panel-content','.drawing2d-form-fields'];
      const panelScroll=keepPanel ? scrollAreas.map(selector=>area(selector)?.scrollTop||0) : [];
      const focus = keepPanel && shell.contains(document.activeElement) ? document.activeElement : null;
      const focusKey=focus?.name ? [focus.name,focus.value] : null;
      room = root.projectData?.[roomId];
      if(!room || !host.contains(shell)) return;
      const beforeForm=shell.querySelector('[data-drawing-form=surface]');
      const resizeSections=state.resizeCounter&&state.surface?surfaceUI.resizeGeometry(state.surface,beforeForm):null;
      forms.remember();
      const scroll = [stage?.scrollLeft||0,stage?.scrollTop||0];
      drawing = room.drawing2d ?? blank();
      if(state.history.length && state.history.at(-1).after!==JSON.stringify(room.drawing2d)){state.history=[];state.redo=[];}
      walls = G.walls(drawing);
      if(state.view && !walls.some(row=>row.id===state.view)) state.view = 0;
      wall = walls.find(row=>row.id===(state.view||state.wall)) || walls[0];
      visibleWall = state.view ? wall : null;
      items = renderer.itemsForRoom(room,walls);
      obstacles = G.obstacles(drawing,walls);
      if(!wall || (state.obstacle?.id && !obstacles.some(item=>item.o.id===state.obstacle.id))) state.obstacle = null;
      warnings = G.warnings(items,obstacles);
      for(const row of drawing.surfaces||[])if(row.kind==='countertop')warnings.set(row.id,surfaces.countertopWarnings(row,walls,items,obstacles,drawing.surfaces));
      observer?.disconnect();
      state.initial=drawing.survey?.initial;
      if(state.measure?.view!==state.view)state.measure=null;
      shell.replaceChildren(toolbar({walls,wall,obstacles,items,media,state,G}),viewTabs(walls,state.view));
      work = node('div',{class:'drawing2d-work'});
      stage = node('div',{class:'drawing2d-stage'});
      const visibleSurfaces=state.panel==='counter-joint'&&state.joint?(state.jointPreview||state.joint).surfaces:(drawing.surfaces||[]);
      paintOptions = {editor:true,measure:state.measure,walls,wall:visibleWall,items,obstacles,room,appearance:FC.cabinetAppearance?.read(),selected:state.selected,selectedObstacle:state.obstacle?.id,
        warnings,mode:state.mode,zoom:state.zoom,preview:wallPreview(),selectedSurface:state.surface?.id,
        surfaces:[...visibleSurfaces.map(row=>resizeSections&&row.id===state.surface?.id?{...row,sections:resizeSections}:row),...(state.panel==='properties' && !state.surface?.id && state.surface?.sections.length
          ? [{...state.surface,sections:resizeSections||state.surface.sections,preview:true}] : [])]};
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
      forms.mount(form,form&&form.dataset.drawingForm+':'+(state.surface?.id||state.surface?.draftKey||state.obstacle?.id||state.obstacle?.kind||state.selected||state.wallFormTarget||state.joint?.joint.id||''));
      work.append(stage,properties);
      shell.append(work,node('p',{class:'drawing2d-status',role:'status'},message));
      handleEditor.mount({form,canvas,item:items.find(row=>row.p.cabinetId===state.selected),items,wall:visibleWall,room,drawing,
        hiddenLayers:state.hiddenLayers,preview3d:state.preview3d,busy:()=>busy,refresh:()=>draw(true),save:commit});
      if(state.preview3d||preview3d)show3d(state.preview3d===true);
      if(canvas&&resizeSections&&!state.hiddenLayers.has('countertop')&&form){
        renderer.counterHandles(canvas,{sections:resizeSections,walls,visibleWall,items,surfaces:drawing.surfaces||[],mode:state.snap,
          save(index,section){form.dispatchEvent(new CustomEvent('counter-resize',{detail:{index,section}}));draw(true);}});
      }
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
      if(keepPanel){
        if(focusKey){
          const fields=[...shell.querySelectorAll('input,select,textarea')];
          (fields.find(el=>el.name===focusKey[0]&&el.value===focusKey[1]&&!el.hidden)
            ||fields.find(el=>el.name===focusKey[0]&&!el.hidden))?.focus({preventScroll:true});
        }
        scrollAreas.forEach((selector,index)=>{const el=area(selector);if(el)el.scrollTop=panelScroll[index];});
      }
      stage.scrollLeft = scroll[0]; stage.scrollTop = scroll[1];
      const activeView = shell.querySelector('.drawing2d-views [aria-pressed="true"]');
      if(activeView && media.matches){
        const nav = activeView.parentElement;
        nav.scrollLeft = clamp(activeView.offsetLeft-nav.offsetLeft-nav.clientWidth+activeView.offsetWidth+6,0,nav.scrollWidth);
      }
    }
    function show3d(open){
      state.preview3d = open;
      preview3d?.dispose();
      preview3d = null;
      shell.classList.toggle('is-3d',open);
      const current = String(open?'3d':state.view);
      const tabs = shell.querySelector('.drawing2d-views');
      for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.value===current));
      if(open){
        preview3d = FC.designTools.mount3d(shell,{walls,items,obstacles,room,roomId,surfaces:drawing.surfaces||[],
          kitchen:roomId==='kuchnia'||roomId==='kitchen'},state.orbit3d??={});
      }else if(media.matches){
        camera?.update();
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
      const point=G.isConnection({kind});
      if(point)FC.drawingEditorControls.connectionFields(fields,obstacle,walls);
      else{
        field(fields,'Od początku ściany','along',obstacle.along,0);
        field(fields,'Szerokość','width',obstacle.width,1);
        field(fields,'Wysokość','height',obstacle.height,1);
        if(!['door','passage'].includes(kind)) field(fields,'Od podłogi do dolnej krawędzi','elevation',obstacle.elevation,0);
      }
      if(kind==='radiator') field(fields,'Wystaje od ściany','depth',obstacle.depth,1);
      const extras = node('div',{class:'drawing2d-form-extras'});
      FC.surveyObstacles.fields(fields,form,kind,obstacle,walls,drawing);
      if(!id)FC.surveyFields.tick(fields,'Dodaj kolejny','again',!!state.repeatObstacle);
      if(id) extras.append(button(point?'Usuń punkt':'Usuń przeszkodę','remove-obstacle',id));
      for(const warning of warnings.get(id)||[]) extras.append(node('p',{class:'drawing2d-warning'},warning));
      if(extras.childNodes.length) fields.append(extras);
      form.append(fields,submitBar(id?'Zastosuj zmiany':point?'Dodaj punkt':'Dodaj przeszkodę'));
      return form;
    }
    function cabinetVisible(cab,item){
      return !state.hiddenLayers.has(FC.drawingEditorControls.cabinetLayer(cab)) && (!visibleWall||!item||item.p.wallId===visibleWall.id);
    }
    function cabinetList(){
      const list = node('div',{class:'drawing2d-cabinet-list'});
      if(!room.cabinets?.length) list.append(node('p',{},'W tym pomieszczeniu nie ma jeszcze szafek.'));
      for(const cab of room.cabinets||[]){
        const item = items.find(entry=>entry.p.cabinetId===cab.id);
        if(!cabinetVisible(cab,item))continue;
        const el = button('#'+(room.cabinets.indexOf(cab)+1)+' · '+title(cab),'cabinet',cab.id,state.selected===cab.id);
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
      else if(state.panel==='counter-joint'&&state.joint)content.append(surfaceUI.jointForm(state.joint.surface,state.joint.joint,state.joint.resolved,walls,state.jointPreview?.joint));
      else if(state.surface) content.append(surfaceUI.form(state.surface,{items:items.filter(item=>cabinetVisible(item.cabinet,item)),walls,room,resize:state.resizeCounter,warnings:warnings.get(state.surface.id)}));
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
    async function commit(next,complete,alignedSurface,cabinetPatch){
      if(next)next=surfaces.pruneConnections(next);
      const after = JSON.stringify(next);
      if(busy || (!cabinetPatch?.library&&!cabinetPatch?.variantId&&JSON.stringify(room.drawing2d)===after)) return false;
      const before = structuredClone(room.drawing2d);
      busy = true;
      shell.setAttribute('aria-busy','true');
      try{
        const proposals = complete===finishUndo || cabinetPatch?.library || cabinetPatch?.variantId ? [] : surfaces.moved(room,next).filter(({before})=>before.id!==alignedSurface);
        if(proposals.length){
          const beforeRoom = JSON.stringify(room);
          const adapt = await surfaces.ask(proposals,walls);
          if(!host.contains(shell) || !storage.current(owner) || JSON.stringify(root.projectData[roomId])!==beforeRoom){
            throw Object.assign(Error('Zmienił się kontekst rysunku.'),{code:'LF_DRAWING_CONTEXT_CHANGED'});
          }
          if(adapt) next = surfaces.apply(next,proposals);
        }
        const saved = await storage.save(owner,next,cabinetPatch);
        if(!saved) message = 'Zmiana układu nie została potwierdzona.';
        else{
          if(complete!==finishUndo&&!cabinetPatch?.library){
            if(cabinetPatch?.replace)FC.layoutMode.afterReplacement(state,cabinetPatch,root.projectData[roomId]);
            if(!complete?.redo)state.redo=[];
            state.history.push({before,after:JSON.stringify(root.projectData[roomId].drawing2d),cabinetPatch});
            if(state.history.length>30) state.history.shift();
          }
          if(complete||alignedSurface)forms.discard();
          complete?.();
          FC.views?.refreshSessionButtons?.();
          message = '';
          return true;
        }
      }catch(error){
        message = 'Zmiana układu nie została zapisana.';
        FC.infoBox?.open({title:'Zapis rysunku wstrzymany',message:error.code||message,okOnly:true});
      }finally{
        busy = false;
        shell.removeAttribute('aria-busy');
        draw();
      }
      return false;
    }
    function finishUndo(){
      const entry=state.history.pop(); if(entry.cabinetPatch)state.redo=[];else (state.redo??=[]).push({...entry,before:JSON.stringify(root.projectData[roomId].drawing2d)});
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
      const side=state.wallForm,parent=side==='left'?walls[0]:walls.at(-1),v=state.wallDraft?.bearing;
      const bearing=v?Number(v)+(side==='left'?180:0):parent?G.heading(parent)+(side==='left'?-90:90):0;
      return G.previewWall(drawing.walls,side,Number(state.wallDraft?.length),bearing);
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
      redo(){
        const entry=state.redo?.at(-1);
        if(entry&&entry.before===JSON.stringify(room.drawing2d))void commit(JSON.parse(entry.after),Object.assign(()=>state.redo.pop(),{redo:true}));
        return false;
      },
      preset(id){state.hiddenLayers=FC.surveyView.preset(id);},
      measure(){state.measure=state.measure?null:{view:state.view};state.mobilePanel=false;state.hiddenLayers.delete('controls');},
      jog(){FC.surveyView.jog(wall,drawing,commit,()=>storage.current(owner)&&host.contains(shell)&&root.projectData[roomId].drawing2d===drawing);return false;},
      'measurement-print'(){FC.surveyView.print(drawing);return false;},
      'initial-print'(){FC.surveyView.print(drawing.survey.initial,true);return false;},
      correction(){FC.surveyView.correct(drawing,commit,()=>storage.current(owner)&&host.contains(shell)&&root.projectData[roomId].drawing2d===drawing);return false;},
      view(value){
        if(value==='3d'||state.preview3d&&Number(value)===state.view){
          if(state.preview3d!==(value==='3d'))show3d(value==='3d');
          return false;
        }
        state.preview3d=false;
        FC.drawingEditorControls.changeView(state,value,forms.dirty()||!!state.surface);
      },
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
        const entry=state.history.at(-1);
        if(entry)void commit(entry.before,finishUndo,undefined,entry.cabinetPatch&&{...entry.cabinetPatch,remove:true});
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
      'installation-pdf'(){renderer.printInstallation(room,roomName?.textContent||'Pomieszczenie',state.hiddenLayers);return false;},
      'realization-finish'(){state.panel='realization-finish';state.mobilePanel=true;},
      'add-surface'(kind){openSurface(surfaceUI.create(room,wall.id,kind,state.selected));},
      'add-counter-section':id=>editCounterSections(id,false),
      'remove-counter-section':id=>editCounterSections(id,true),
      'cancel-counter-joint'(){forms.discard();state.joint=null;state.jointPreview=null;state.panel='surface-list';},
      'cancel-form'(){forms.discard();state.wallForm=null;state.wallDraft=null;state.obstacle=null;state.surface=null;state.selected=null;state.finishDraft=null;state.panel='properties';},
      'edit-surface'(id){
        const surface = drawing.surfaces?.find(row=>row.id===id);
        if(surface) openSurface(surfaceUI.edit(surface,room));
      },
      'counter-pcv'(index){
        const form=shell.querySelector('[data-drawing-form=surface]');
        try{
          const draft=surfaceUI.read(state.surface,room,new FormData(form));
          const all=(drawing.surfaces||[]).filter(row=>row.id!==draft.id).concat(draft);
          renderer.editCounterEdges(FC.drawingCountertopJoints.resolve(draft,walls,all).pieces[Number(index)],walls,
            form.elements['pcv'+index]);
        }catch(error){FC.infoBox?.open({title:'Okleina PCV',message:error.message,okOnly:true});}
        return false;
      },
      'fit-counter-depth'(index){
        shell.querySelector('[data-drawing-form=surface]').dispatchEvent(new CustomEvent('fit-counter-depth',{detail:Number(index)}));
        return false;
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
        void commit({...drawing,obstacles:drawing.obstacles.filter(o=>o.id!==id)},()=>{state.obstacle=null;});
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
      state.resizeCounter=false;
      state.surface=draft;
      state.selected=null;
      state.wallForm=null;
      state.obstacle=null;
      state.panel='properties';
      state.mobilePanel=true;
    }
    function openJoint(value){
      state.jointPreview=null;
      state.joint=surfaceUI.findJoint(drawing,value);
      if(!state.joint)return;
      state.surface=null;state.wallForm=null;state.obstacle=null;state.selected=null;
      state.panel='counter-joint';state.mobilePanel=true;
    }
    function nextJoint(data){
      return surfaceUI.updateJoint(state.joint,drawing,data);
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
      if(handleEditor.dirty()&&!['zoom','fit','panel-size'].includes(el.dataset.drawingAction)){
        FC.infoBox?.open({title:'Korekta położenia uchwytów',message:'Zastosuj albo anuluj korektę przed zmianą widoku.',okOnly:true});return;
      }
      if(el.dataset.drawingAction==='layer')return FC.drawingEditorControls.toggleLayer(shell,el,state,canvas,draw);
      el.closest('details')?.removeAttribute('open');
      if(['survey','suggest-layout'].includes(el.dataset.drawingAction))return FC.drawingEditorControls.openDesignTool(el.dataset.drawingAction,{
        walls,wall,drawing,room,roomId,getRoom:()=>root.projectData[roomId],current:()=>shell.isConnected&&!busy&&storage.current(owner),dirty:()=>activeForm?.dirty(),save:commit});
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
      if(['length','bearing'].includes(event.target.name))updatePreview();
    });
    shell.addEventListener('change',event=>{
      if(event.target.matches('[data-counter-resize]')){
        state.resizeCounter=event.target.checked;
        draw(true);
        return;
      }
      const jointForm=event.target.closest('[data-drawing-form="counter-joint"]');
      if(jointForm&&!busy){
        try{state.jointPreview=nextJoint(new FormData(jointForm));draw(true);}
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
        draw(true);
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
        const current = state.obstacle,{kind}=current;
        const id = current.id || current.draft?.id || 'obs_'+FC.utils.uid();
        try{
          const records=drawing.obstacles||[],prior=records.find(o=>o.id===id);
          const [next,...extra]=FC.surveyObstacles.parse(data,kind,id,walls,prior);
          const obstacles=prior?FC.surveyObstacles.update(records,prior,next,data,walls):[...records,next,...extra];
          void commit({...drawing,obstacles},()=>{
            state.repeatObstacle=data.has('again');
            if(!state.repeatObstacle)return selectObstacle(next);
            selectObstacle({kind,wallId:next.wallId});
            state.obstacle.draft={wallId:next.wallId,elevation:next.elevation,width:next.width||undefined,height:next.height||undefined,depth:next.depth};
          });
        }catch(e){FC.infoBox.open({title:'Sprawdź pomiar',message:e.message,okOnly:true});}
      }else if(form.dataset.drawingForm==='counter-joint'){
        try{
          const context=nextJoint(data);
          void commit({...drawing,surfaces:context.surfaces},()=>{state.joint=context;state.jointPreview=null;});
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
      FC.surveyView.wire(canvas,paintOptions,state,drawing,draw,commit);
      mobile.wireEditorPointer(canvas,{state,view:camera,visibleWall,items,compact:media.matches,busy:()=>busy||!!canvas.querySelector('[data-handle-editor]'),
        select(item){select(item,true);draw();},
        place(p){
          const next=replacePlacement(p);
          if(JSON.stringify(next)!==JSON.stringify(drawing))void commit(next,()=>select({p},false));
        },
        openTarget(target){
          if(!target)return;
          if(target.dataset.counterJoint)openJoint(target.dataset.counterJoint);
          else if(target.dataset.cabinet)select(items.find(item=>item.p.cabinetId===target.dataset.cabinet),true);
          else if(target.dataset.surface)actions['edit-surface'](target.dataset.surface);
          else actions['edit-obstacle'](target.dataset.obstacle);
          draw();
        }});
    }
    draw();
  }
  FC.drawingEditor = {render,unmount,hasPendingForm:()=>activeForm?.dirty()===true};
})(window);
