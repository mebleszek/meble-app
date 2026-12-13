(function(root){
  'use strict';
  const FC=root.FC;
  const studio=FC.studioFurniture;
  const drawing=FC.studioFurnitureInteraction,tools=FC.studioFurnitureTools;
  const uid=()=>root.crypto.randomUUID();
  const copy=value=>JSON.parse(JSON.stringify(value));
  const readLibrary=()=>FC.programDefaults.read().studioFurniture||[];
  const make=(tag,label='',classes='')=>{
    const node=document.createElement(tag);
    node.textContent=label;
    node.className=classes;
    return node;
  };
  function button(label,action,classes='btn'){
    const node=make('button',label,classes);
    node.type='button';node.addEventListener('click',action);
    return node;
  }
  function field(label,control){
    const wrapper=make('label',label,'studio-field');wrapper.append(control);return wrapper;
  }
  function input(label,value,onChange,type='text'){
    const el=make('input','','investor-form-input');
    el.type=type;el.value=String(value??'');
    if(type==='number'){el.min='0';el.step='any';}
    el.addEventListener('input',()=>onChange(type==='number'?el.valueAsNumber:el.value));
    return field(label,el);
  }
  function select(label,values,value,onChange){
    const control=make('select','','investor-form-input');
    for(const [id,title] of values){const el=make('option',title);el.value=id;control.append(el);}
    if(value&&!values.some(row=>row[0]===value)){
      const stale=make('option','Niedostępna pozycja: '+value);stale.value=value;control.append(stale);
    }
    control.value=value||'';control.onchange=()=>onChange(control.value);return field(label,control);
  }
  function panel(title,content,beforeClose,onClose){
    FC.panelBox.open({title,contentNode:content,width:'1050px',boxClass:'studio-furniture-panel',beforeClose,onClose,dismissOnOverlay:false});
  }
  const empty=()=>({id:uid(),name:'',category:'',parts:[],connections:[],operations:[],noWork:false});
  function materialOptions(){
    return FC.catalogSelectors.getSheetMaterials().filter(row=>row.sheetWidthMm&&row.sheetHeightMm&&row.thicknessMm);
  }
  function defaultsPart(draft){
    const material=materialOptions()[0];
    return {id:uid(),name:'Formatka '+(draft.parts.length+1),x:studio.bounds(draft).x,y:0,z:0,a:600,b:350,
      thickness:Number(material?.thicknessMm)||18,plane:'xy',materialId:material?.id||'',grain:'default',
      edges:{w1:false,w2:false,h1:false,h2:false}};
  }

  async function estimate(draft){
    await FC.businessFeatures?.prepare();
    const parts=studio.cutParts(draft);
    const labor=studio.labor(draft);
    const groups=Object.create(null);
    let edges=0;
    for(const part of parts){
      const row=FC.materialPartOptions.resolvePartForRozrys(part),group=groups[row.materialKey]||={corpusParts:[],frontParts:[],allParts:[],hasCorpus:false,hasFronts:false};
      [row.w,row.h]=FC.cutAllowance.blank(row.w,row.h,part.cutAllowance,row.direction==='vertical');
      const resolved={...row,material:row.materialKey,grainMode:row.direction};
      const isFront=part.studioPartKind==='front';
      group[isFront?'frontParts':'corpusParts'].push(resolved);group.allParts.push(resolved);
      group[isFront?'hasFronts':'hasCorpus']=true;
      edges+=FC.materialEdgeStore.edgingMetersForPart(part,part.studioEdges);
    }
    const layouts=[];
    const edgeMetersByMode=draft.edgeMode==='front'?{front:edges,body:0}:{front:0,body:edges};
    const cutting={...FC.realizationSettings?.read().cutting,...draft.cutting};
    const lines=await FC.wycenaCoreMaterialPlan.collectMaterialLines({materials:Object.keys(groups),groups,selectedRooms:[]},
      {},{realization:{cutting},studioEdgeBasis:{edgeMetersByMode},onStudioPlan:(material,plan)=>layouts.push({material,plan})});
    const hardware=FC.wycenaCoreLines.studioEquipment(draft);
    const realization=FC.realizationQuote.collect({selectedRooms:[],project:{},materialLines:lines,accessoryLines:hardware,
      stock:FC.catalogSelectors.getQuoteRates()});
    const hours=labor.reduce((sum,row)=>sum+row.calc.pricedHours,0)+realization.work.reduce((sum,row)=>sum+row.hours,0);
    return {lines:[...lines,...hardware,...realization.work],layouts,edges,hours,labor:labor.reduce((sum,row)=>sum+row.calc.total,0)};
  }

  function sheetViews(layouts){
    const section=make('details','','studio-sheet-views');
    section.append(make('summary','Rozkrój arkuszy'));
    for(const {material,plan} of layouts){
      section.append(make('h4',material));
      for(const [index,sheet] of plan.sheets.entries()){
        const placed=sheet.placements||[];
        if(!placed.length)continue;
        const layout={parts:placed.map(row=>({name:row.name,plane:'xy',x:row.x,y:row.y,z:0,a:row.w,b:row.h,thickness:1}))};
        section.append(make('p','Arkusz '+(index+1)+' · '+placed.length+' formatek'),drawing.render(layout,'top'));
      }
    }
    return section;
  }

  function editor(initial,save){
    let draft=copy(initial);
    const original=JSON.stringify(draft),undo=[],redo=[];
    const content=make('div','','panel-box-form studio-furniture');
    const scroll=make('div','','panel-box-form__scroll studio-scroll');
    const columns=make('div','','studio-columns');
    const fields=make('div','','studio-edit-fields');
    const right=make('div','','studio-views');
    const status=make('div','','studio-status');status.setAttribute('role','status');
    const result=make('div','','studio-result');result.setAttribute('aria-live','polite');
    const diagram=make('div','','studio-diagram'),position=make('output','','studio-position');
    let view='front',busy=false,zoom=1,selected=draft.parts[0]?.id,preview3d=null;
    const pose={};
    const report=message=>{status.textContent=message;};
    const helpers={make,button,input,select,field,report};
    function remember(){
      undo.push(copy(draft));if(undo.length>50)undo.shift();
      redo.length=0;updateHistory();
    }
    function updateHistory(){undoBtn.disabled=!undo.length;redoBtn.disabled=!redo.length;}
    function restore(from,to){
      if(busy||!from.length)return;
      to.push(copy(draft));draft=from.pop();
      selected=draft.parts.some(p=>p.id===selected)?selected:draft.parts[0]?.id;
      nameField.querySelector('input').value=draft.name;categoryField.querySelector('select').value=draft.category;
      renderBuilder();renderParts(selected);renderWork();updateView();updateHistory();
    }
    function updateView(invalidate=true){
      preview3d?.dispose();preview3d=null;diagram.replaceChildren();
      const model=showFronts.checked?draft:{...draft,parts:draft.parts.filter(part=>part.kind!=='front'&&!part.role?.startsWith('front-'))};
      const modes=view==='four'?['front','top','side','3d']:view==='two'?['front','top']:[view];
      diagram.classList.toggle('studio-multiple',modes.length>1);
      for(const mode of modes){
        const holder=make('div');diagram.append(holder);
        if(modes.length>1)holder.append(make('strong',({front:'Przód',top:'Rzut',side:'Bok','3d':'3D'})[mode]));
        if(mode==='3d'){
          try{preview3d=FC.designTools.mount3d(holder,{studio:model,selectedPartId:selected,
            onSelect:id=>{const part=draft.parts.find(p=>p.id===id);if(part)selectPart(part);}},pose);}
          catch(error){holder.append(make('p',error.message));}
        }else{
          const svg=drawing.render(model,mode,{selected,zoom,editing:true});
          holder.append(svg);drawing.attach(svg,model,mode,{select:selectPart,move:positionReadout,commit:movePart,active:()=>!busy,snapEnabled:()=>snap.checked});
        }
      }
      if(invalidate)result.replaceChildren();
      positionReadout(draft.parts.find(p=>p.id===selected));
    }
    function selectPart(part,redraw=true){
      const changed=selected!==part.id;
      selected=part.id;
      if(changed)renderParts(part.id);
      if(redraw)updateView(false);
      else for(const mark of diagram.querySelectorAll('[data-studio-part]'))mark.setAttribute('aria-pressed',String(mark.dataset.studioPart===part.id));
      positionReadout(part);
    }
    function positionReadout(part,next){
      position.textContent=part?part.name+' · X '+(next?.x??part.x)+' · Y '+(next?.y??part.y)+' · Z '+(next?.z??part.z)+' mm':'';
      for(const field of parts.querySelectorAll('input[data-studio-axis]')){
        if(part?.id===field.dataset.studioOwner&&field!==document.activeElement){
          const axis=field.dataset.studioAxis;field.value=next?.[axis]??part[axis];
        }
      }
    }
    function movePart(part,values,keyboard=false){
      if(Object.entries(values).every(([key,v])=>v===part[key]))return;
      remember();Object.assign(part,values);updateView();
      const collision=draft.parts.find(other=>other!==part&&studio.overlap(other,part));
      report(collision?'Formatka przecina element „'+collision.name+'”. Skoryguj położenie przed zapisem.':'');
      if(keyboard)diagram.querySelector('[aria-pressed=true]')?.focus();
    }
    const viewTools=make('div','','studio-actions');
    for(const [mode,label] of [['front','Przód'],['top','Rzut'],['side','Bok'],['3d','3D'],['two','Dwa widoki'],['four','Cztery widoki']]){
      const action=button(label,()=>{view=mode;for(const btn of viewTools.children)btn.setAttribute('aria-pressed',String(btn===action));updateView(false);});
      action.setAttribute('aria-pressed',String(mode===view));viewTools.append(action);
    }
    const control=make('div','','studio-actions studio-edit-actions');
    const undoBtn=button('Cofnij',()=>restore(undo,redo)),redoBtn=button('Ponów',()=>restore(redo,undo));
    const snap=make('input');snap.type='checkbox';snap.checked=true;
    const showFronts=make('input');showFronts.type='checkbox';showFronts.checked=true;showFronts.onchange=()=>updateView(false);
    content.addEventListener('keydown',event=>{
      if(!(event.ctrlKey||event.metaKey)||!['z','y'].includes(event.key.toLowerCase())||event.target.closest('input,textarea,select,[contenteditable=true]'))return;
      event.preventDefault();
      if(event.shiftKey||event.key.toLowerCase()==='y')restore(redo,undo);else restore(undo,redo);
    });
    const magnify=scale=>{zoom=Math.min(4,Math.max(.4,zoom*scale));updateView(false);};
    const minus=button('−',()=>magnify(.8)),plus=button('+',()=>magnify(1.25));
    minus.setAttribute('aria-label','Oddal rysunek');plus.setAttribute('aria-label','Przybliż rysunek');
    control.append(minus,plus,button('Dopasuj',()=>{zoom=1;updateView(false);}),undoBtn,redoBtn,field('Przyciąganie',snap),field('Pokaż fronty',showFronts));
    right.append(viewTools,control,diagram,position,result);updateHistory();

    const nameField=input('Nazwa mebla',draft.name,value=>{draft.name=value;});
    const categoryField=select('Kategoria',[['','Wybierz kategorię'],...studio.categories.map(name=>[name,name])],draft.category,value=>{remember();draft.category=value;});
    fields.append(nameField,categoryField);
    const builder=make('div');
    const resize=make('div');
    const parts=make('div','','studio-parts');
    const work=make('div','','studio-work');
    fields.append(builder,resize,parts,work);columns.append(fields,right);scroll.append(columns);
    const applyModel=next=>{
      remember();draft=next;selected=draft.parts.some(part=>part.id===selected)?selected:draft.parts.at(-1)?.id;
      renderBuilder();renderParts(selected);renderWork();updateView();report('');
    };
    function renderBuilder(){
      const builderOpen=builder.firstChild?.open;
      builder.replaceChildren(tools.builder(draft,{...helpers,materials:materialOptions,apply:async recipe=>{
        const generated=studio.generate(recipe,uid,draft.parts.filter(p=>p.role),draft.recipe);
        const stale=draft.parts.filter(part=>part.role&&!generated.some(next=>next.id===part.id));
        if(stale.some(part=>references(part.id)))throw Error('Usuń powiązania formatek, które mają zniknąć po zmianie wzorca.');
        const parts=[...generated,...draft.parts.filter(p=>!p.role)];
        studio.validate({...draft,parts,recipe,name:draft.name||'Szkic mebla',category:draft.category||'Szafki'});
        if(draft.recipe&&!(await FC.confirmBox.ask({title:'Przeliczyć formatki wzorca?',message:'Wymiary, położenie i obrys wynikający ze skosu zostaną przeliczone. Części dodane osobno zostaną zachowane.',confirmText:'Przelicz',cancelText:'Wróć'})))return;
        remember();draft.recipe=recipe;
        draft.parts=parts;
        selected=generated[0]?.id;renderBuilder();renderParts(selected);renderWork();updateView();report('');
      },detach:()=>{
        remember();delete draft.recipe;for(const part of draft.parts)delete part.role;
      }}),tools.components(draft,{...helpers,library:readLibrary,uid,apply:applyModel}));
      if(builderOpen)builder.firstChild.open=true;
      const drawers=tools.drawerForm(draft,{...helpers,uid,apply:applyModel});
      if(drawers)builder.append(drawers);
      if(draft.groups?.length)builder.append(tools.groupForm(draft,{...helpers,apply:applyModel}));
    }
    function renderResize(){
      if(!draft.parts.length){resize.replaceChildren();return;}
      const wasOpen=resize.firstChild?.open;
      const form=tools.resizeForm(draft,{...helpers,apply:async next=>{
        if(!(await FC.confirmBox.ask({title:'Zmienić wymiary całego mebla?',
          message:'Położenie i wymiary formatek zostaną przeliczone. Grubości płyt i przypisania pozostaną zachowane.',
          confirmText:'Przelicz',cancelText:'Wróć'})))return;
        remember();draft=next;renderBuilder();renderParts(selected);renderWork();updateView();report('');
      }});
      resize.replaceChildren(form);form.open=!!wasOpen;
    }
    const references=partId=>draft.connections.some(row=>row.from===partId||row.to===partId)||draft.operations.some(row=>row.partId===partId)
      ||draft.hardware?.some(row=>row.partId===partId)||draft.imports?.some(row=>row.members.some(member=>member.partId===partId));

    function renderWork(){
      const references=[['','Wybierz formatkę'],...draft.parts.map(part=>[part.id,part.name])];
      const definitions=[['','Wybierz czynność z cennika'],...studio.laborDefinitions().map(row=>[row.id,row.name])];
      work.replaceChildren(make('h3','Połączenia i czynności'));
      for(const entry of draft.imports||[]){
        const source=make('fieldset','','studio-grid');
        source.append(make('legend',entry.label),make('p',entry.unresolved||
          'Normy i ilości przejęte z szafki: '+entry.work.length+'.'),button('Odłącz robociznę źródłową',async()=>{
          if(!await FC.confirmBox.ask({title:'Odłączyć robociznę źródłową?',
            message:'Czynności przejęte z tej szafki przestaną być naliczane. Sprawdź okucia i przypisz właściwą robociznę w Studio.',
            confirmText:'Odłącz',cancelText:'Wróć'}))return;
          remember();draft.imports=draft.imports.filter(row=>row!==entry);renderWork();updateView();
        }));
        work.append(source);
      }
      for(const [key,title,refs] of [['connections','Połączenie',[['from','Pierwsza formatka'],['to','Druga formatka']]],
        ['operations','Czynność',[['partId','Formatka']]]]){
        for(const row of draft[key]){
          const entry=make('fieldset','','studio-grid');entry.append(make('legend',title));
          for(const [prop,label] of refs)entry.append(select(label,references,row[prop],value=>{row[prop]=value;updateView();}));
          entry.append(select('Norma z cennika',definitions,row.rateId,value=>{row.rateId=value;updateView();}),
            input('Ilość',row.qty,value=>{row.qty=value;updateView();},'number'),button('Usuń',()=>{draft[key]=draft[key].filter(item=>item!==row);renderWork();updateView();}));
          work.append(entry);
        }
      }
      const add=make('div','','studio-actions');
      const link=button('Dodaj połączenie',()=>{
        draft.noWork=false;draft.connections.push({id:uid(),from:'',to:'',rateId:'',qty:1});renderWork();updateView();
      });
      const operation=button('Dodaj czynność',()=>{
        draft.noWork=false;draft.operations.push({id:uid(),partId:'',rateId:'',qty:1});renderWork();updateView();
      });
      link.disabled=draft.parts.length<2;operation.disabled=!draft.parts.length;add.append(link,operation);work.append(add);
      if(!draft.connections.length&&!draft.operations.length&&!draft.imports?.length){
        const check=make('input');check.type='checkbox';check.checked=draft.noWork;
        check.onchange=()=>{draft.noWork=check.checked;updateView();};work.append(field('Bez dodatkowych połączeń i czynności',check));
      }
      const equipment=make('details','','studio-tools');equipment.append(make('summary','Okucia i wyposażenie'));
      const hardware=[['','Wybierz konkretną pozycję'],...studio.hardwareCatalog().map(row=>[row.id,[row.name,row.symbol].filter(Boolean).join(' · ')])];
      for(const row of draft.hardware||[]){
        const fields=make('div','','studio-grid');
        fields.append(select('Formatka',references,row.partId,value=>{row.partId=value;updateView();}),
          select('Pozycja z cennika okuć',hardware,row.sku,value=>{row.sku=value;updateView();}),
          input('Ilość',row.qty,value=>{row.qty=value;updateView();},'number'),button('Usuń okucie',()=>{
            remember();draft.hardware=draft.hardware.filter(item=>item!==row);renderWork();updateView();
          }));
        equipment.append(fields);
      }
      const addHardware=button('Dodaj okucie',()=>{
        remember();(draft.hardware||=[]).push({id:uid(),partId:selected||'',sku:'',qty:1});renderWork();updateView();
        work.querySelector('details').open=true;
      });
      addHardware.disabled=!draft.parts.length;equipment.append(addHardware);work.append(equipment);
    }

    function renderParts(expanded){
      const materials=materialOptions();
      parts.replaceChildren(make('h3','Formatki'));
      const currentCutting=FC.realizationSettings?.read().cutting||{};
      const sheetIds=new Set(draft.parts.map(part=>part.materialId));
      for(const row of materials.filter(item=>sheetIds.has(item.id)&&['laminat','hdf'].includes(item.materialType))){
        parts.append(select('Cięcie · '+row.name,[['','Ustawienie projektu · '+(currentCutting[row.id]==='own'?'u nas':'w hurtowni')],['own','Tniemy u nas'],['supplier','Tniemy w hurtowni']],
          draft.cutting?.[row.id]||'',value=>{
            remember();
            if(value)(draft.cutting??={})[row.id]=value;
            else if(draft.cutting)delete draft.cutting[row.id];
            updateView();
          }));
      }
      for(const part of draft.parts){
        const details=make('details','','studio-part');details.open=part.id===expanded;
        const heading=make('summary',part.name);details.append(heading);
        heading.addEventListener('click',()=>{
          selected=part.id;updateView(false);
        });
        const grid=make('div','','studio-grid');
        grid.append(input('Nazwa formatki',part.name,value=>{part.name=value;heading.textContent=value;renderWork();}),
          select('Materiał',[['','Wybierz materiał'],...materials.map(row=>[row.id,row.name])],part.materialId,value=>{
            part.materialId=value;part.thickness=Number(materials.find(row=>row.id===value)?.thicknessMm)||part.thickness;renderParts(part.id);updateView();
          }),select('Płaszczyzna',[['xy','Pozioma'],['xz','Pionowa w poprzek'],['yz','Pionowa w głąb']],part.plane,value=>{part.plane=value;updateView();}));
        for(const [key,label] of [['a','Długość A (mm)'],['b','Szerokość B (mm)'],['thickness','Grubość (mm)'],
          ['x','Od lewej X (mm)'],['y','Od przodu Y (mm)'],['z','Od dołu Z (mm)']]){
          const control=input(label,part[key],value=>{part[key]=value;updateView();},'number');
          if(['x','y','z'].includes(key)){
            const el=control.querySelector('input');el.dataset.studioAxis=key;el.dataset.studioOwner=part.id;
          }
          grid.append(control);
        }
        grid.append(select('Kierunek słojów',[['default','Z materiału'],['horizontal','Wzdłuż A'],['vertical','Wzdłuż B'],['none','Dowolny obrót']],part.grain,value=>{part.grain=value;updateView();}));
        grid.append(select('Rodzaj formatki',[['body','Korpus'],['front','Front']],part.kind||(part.role?.startsWith('front-')?'front':'body'),value=>{
          remember();part.kind=value;updateView();
        }));
        const edges=make('fieldset','','studio-edges');edges.append(make('legend','PCV na krawędziach'));
        for(const [key,label] of [['w1','A1'],['w2','A2'],['h1','B1'],['h2','B2']]){
          const check=make('input');check.type='checkbox';check.checked=part.edges[key];
          check.onchange=()=>{part.edges[key]=check.checked;updateView();};edges.append(field(label,check));
        }
        if(!part.profile)grid.append(edges);
        grid.append(tools.profileForm(part,{...helpers,apply:(profile,allowance)=>{
          const next={...part,profile,allowance};
          if(!profile)delete next.profile;
          if(!allowance)delete next.allowance;
          try{studio.validateGeometry(next);}catch(error){report(error.message);return;}
          remember();Object.assign(part,next);
          if(!profile)delete part.profile;
          if(!allowance)delete part.allowance;
          renderParts(part.id);updateView();report('');
        }}),tools.transformForm(draft,part,{...helpers,apply:next=>{
          if([next.x,next.y,next.z].some(value=>value<0||value>20000)){report('Formatka wychodzi poza dostępny obszar.');return;}
          remember();Object.assign(part,next);renderParts(part.id);updateView();
          const collision=draft.parts.find(other=>other!==part&&studio.overlap(other,part));
          report(collision?'Formatka przecina element „'+collision.name+'”.':'');
        }}),button('Karta formatki PDF',()=>{
          try{tools.print(draft,part,helpers);}catch(error){report(error.message);}
        }),button('Powiel formatkę',()=>{
          remember();
          const next={...copy(part),id:uid(),x:studio.bounds(draft).x,name:part.name+' — kopia'};delete next.role;
          draft.parts.push(next);selected=next.id;renderParts(selected);renderWork();updateView();
        }),button('Usuń formatkę',()=>{
          if(references(part.id)){
            report('Najpierw usuń połączenia, czynności i okucia tej formatki.');return;
          }
          remember();
          draft.parts=draft.parts.filter(item=>item!==part);
          if(draft.groups)draft.groups=draft.groups.map(group=>({...group,partIds:group.partIds.filter(id=>id!==part.id)})).filter(group=>group.partIds.length);
          renderBuilder();renderParts();renderWork();updateView();
        }));
        details.append(grid);parts.append(details);
      }
      parts.append(button('Dodaj formatkę',()=>{
        remember();const part=defaultsPart(draft);draft.parts.push(part);selected=part.id;renderParts(part.id);renderWork();updateView();
      }));
      renderResize();
    }

    const confirmDiscard=()=>!busy&&(JSON.stringify(draft)===original||FC.confirmBox.ask({
      title:'Anulować szkic?',message:'Niezapisane zmiany w Studio zostaną odrzucone.',confirmText:'Anuluj zmiany',cancelText:'Wróć'}));
    const actions=make('div','','panel-box-form__footer studio-actions');
    actions.append(button('Anuluj',async()=>{if(await confirmDiscard())FC.panelBox.close();}),
      button('Dokumentacja mebla PDF',()=>{
        try{studio.validate(draft);tools.print(draft,null,helpers);}catch(error){report(error.message);}
      }),
      button('Sprawdź koszt',async()=>{
        if(busy)return;
        busy=true;status.textContent='Obliczanie rozkroju i kosztów…';
        const witness=JSON.stringify(draft);
        try{
          const data=await estimate(copy(draft));
          if(JSON.stringify(draft)!==witness){status.textContent='Dane się zmieniły. Przelicz ponownie.';return;}
          const pln=new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN'});
          result.replaceChildren(make('h3','Koszt mebla według cennika'),
            ...data.lines.map(row=>make('div',row.name+' · '+pln.format(row.total))),
            make('div','PCV na formatkach · '+data.edges.toFixed(2)+' m'),
            make('div','Robocizna · '+(data.hours*60).toFixed(1)+' min · '+pln.format(data.labor)),
            make('strong',pln.format(data.lines.reduce((sum,row)=>sum+row.total,data.labor))),sheetViews(data.layouts));
          status.textContent='';
        }catch(error){status.textContent=error.message;}finally{busy=false;}
      }),button('Zapisz',async()=>{
        if(busy)return;
        busy=true;
        try{studio.validate(draft);await save(copy(draft));}
        catch(error){status.textContent=error.message;}
        finally{busy=false;}
      },'btn btn-success'));
    scroll.append(status);content.append(scroll,actions);
    renderBuilder();renderParts(selected);renderWork();updateView();
    panel('Studio mebli',content,confirmDiscard,()=>preview3d?.dispose());
  }

  function library(chosen){
    const content=make('div','','studio-library');
    content.append(button('Nowy mebel',()=>chosen?chosen(empty()):editTemplate(empty(),null),'btn btn-success'));
    const filters=make('div','','studio-actions');
    const results=make('div','','studio-library-items');
    const render=category=>{
      const rows=readLibrary().filter(row=>!category||row.category===category);
      results.replaceChildren(...rows.map(row=>button(row.name+' · '+row.category,
        ()=>chosen?chosen(studio.copy(row,uid)):editTemplate(row,JSON.stringify(row)))));
      if(!rows.length)results.append(make('p','Brak zapisanych mebli w tym widoku.'));
    };
    filters.append(select('Kategorie',[['','Wszystkie'],...studio.categories.map(category=>[category,category])],'',render));
    if(chosen){
      const roomId=root.uiState.roomType,projectId=FC.projectStore.getCurrentProjectId();
      const room=FC.roomPreferences.getSharedProjectData()?.[roomId];
      const cabinets=room?.cabinets||[];
      if(cabinets.length){
        const imports=make('details','','studio-tools');
        imports.append(make('summary','Kopiuj z pomieszczenia'));
        const message=make('p','');
        message.setAttribute('role','status');
        const options=cabinets.flatMap((cab,index)=>cab.setId&&cabinets.findIndex(row=>row.setId===cab.setId)!==index?[]:
          [[cab.id,cab.studioFurniture?.name||(cab.setId?`Cały zestaw ${cab.setNumber||''} · ${cab.setPreset}`:
            'Szafka #'+(index+1)+' · '+cab.type+' · '+cab.subType)]]);
        let picked='';
        let copying=false;
        const convert=async assembled=>{
            if(copying)return;
            const cab=cabinets.find(item=>item.id===picked);
            if(!cab){message.textContent='Wybierz mebel.';return;}
            const witness=JSON.stringify(room);
            copying=true;
            try{
              if(assembled&&!studio.isCabinet(cab))await FC.businessFeatures?.prepare();
              if(!content.isConnected||roomId!==root.uiState.roomType||projectId!==FC.projectStore.getCurrentProjectId())return;
              const latest=FC.roomPreferences.getSharedProjectData()?.[roomId];
              if(!latest||JSON.stringify(latest)!==witness)throw Error('Pomieszczenie się zmieniło. Otwórz wybór mebla ponownie.');
              const result=FC.studioCabinetImport.convert(cab,latest,{roomId,projectId,uid,assembled,
                work:id=>FC.wycenaCoreLabor.studioSourceWork(roomId,id||cab.id),
                accessories:id=>FC.wycenaCoreLines.studioSourceHardware(roomId,id||cab.id)});
              chosen(result.model);
            }catch(error){message.textContent=error.message;}
            finally{copying=false;}
        };
        imports.append(select('Źródło',[['','Wybierz mebel'],...options],'',value=>{picked=value;}),
          make('p','Kopia przenosi układ obsługiwanej szafki oraz potwierdzone okucia i normy. Możesz też zacząć od samych formatek.'),
          button('Utwórz kopię',()=>convert(true)),button('Kopiuj tylko formatki',()=>convert(false)),message);
        content.append(imports);
      }
    }
    content.append(filters,results);render('');
    panel(chosen?'Mebel niestandardowy':'Studio mebli',content);
  }

  function editTemplate(model,witness){
    editor(model,draft=>{
      const commit=()=>{
        const rows=readLibrary(),prior=rows.find(row=>row.id===draft.id);
        if((prior?JSON.stringify(prior):null)!==witness)throw Error('Mebel zmienił się na innym urządzeniu. Zachowano otwarty szkic.');
        if(!FC.programDefaults.writeStudioFurniture(prior?rows.map(row=>row.id===draft.id?draft:row):[...rows,draft])){
          throw Error('Nie potwierdzono zapisu biblioteki. Spróbuj ponownie.');
        }
        (FC.applicationWrite?.afterCommit||((fn)=>fn()))(()=>library());
      };
      return FC.applicationWrite?FC.applicationWrite.globals(commit):commit();
    });
  }

  function projectEditor(model,cabinet){
    const room=root.uiState.roomType,owner=FC.projectStore.getCurrentProjectId();
    const cabinetId=cabinet?.id||uid(),witness=JSON.stringify(cabinet||null);
    editor(model,draft=>FC.roomPreferences.runRoomDraft(room,()=>{
      const project=FC.roomPreferences.getSharedProjectData(),data=project?.[room];
      const prior=data?.cabinets.find(cab=>cab.id===cabinetId);
      if(owner!==FC.projectStore.getCurrentProjectId()||room!==root.uiState.roomType||!data||JSON.stringify(prior||null)!==witness){
        throw Error('Projekt lub mebel się zmienił. Zachowano otwarty szkic.');
      }
      const next=studio.toCabinet(draft,cabinetId,prior);
      const cabinets=prior?data.cabinets.map(cab=>cab.id===cabinetId?next:cab):[...data.cabinets,next];
      return FC.roomPreferences.saveRoomProjectConfirmed({...project,[room]:{...data,cabinets}});
    },()=>{FC.panelBox.close();root.renderCabinets?.();}));
  }

  function elevation(group,model,{left,right,top,bottom,mode,mirrored,svg,surface}){
    svg('rect',{x:left,y:top,width:right-left,height:bottom-top,fill:'transparent'},group);
    const materials=FC.catalogSelectors.getSheetMaterials();
    for(const part of [...model.parts].sort((a,b)=>b.y-a.y)){
      const fill=mode==='outline'?null:surface({bodyColor:materials.find(row=>row.id===part.materialId)?.name}).color;
      const d=drawing.projection(part,'front').map(loop=>'M'+loop.map(([x,y])=>[mirrored?right-x:left+x,bottom+y].join(',')).join('L')+'Z').join(' ');
      svg('path',{d,'fill-rule':'evenodd',class:'drawing2d-cabinet-face',...(fill?{style:'--drawing2d-fill:'+fill}:{})},group);
    }
  }

  function plan(group,model,item,{mode,svg,surface}){
    const [to,from]=FC.drawingGeometry.frontLine(item.wall,item.p,item.dimensions);
    const width=Math.hypot(to.x-from.x,to.y-from.y),materials=FC.catalogSelectors.getSheetMaterials();
    if(!width)return;
    const dx=(to.x-from.x)/width,dy=(to.y-from.y)/width;
    for(const part of [...model.parts].sort((a,b)=>a.z-b.z)){
      const finish=mode==='outline'?null:surface({bodyColor:materials.find(row=>row.id===part.materialId)?.name}).color;
      const d=drawing.projection(part,'top').map(loop=>'M'+loop.map(([x,y])=>{
        const along=item.p.mirrored?width-x:x;
        return [from.x+along*dx-y*dy,from.y+along*dy+y*dx].join(',');
      }).join('L')+'Z').join(' ');
      svg('path',{d,'fill-rule':'evenodd',class:'drawing2d-cabinet-face',...(finish?{style:'--drawing2d-fill:'+finish}:{})},group);
    }
  }

  FC.studioFurnitureView={open:()=>library(),add:()=>library(model=>projectEditor(model)),edit:cab=>projectEditor(cab.studioFurniture,cab),elevation,plan};
})(window);
