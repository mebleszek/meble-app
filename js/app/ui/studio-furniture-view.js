(function(root){
  'use strict';
  const FC=root.FC;
  const studio=FC.studioFurniture;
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
  function panel(title,content,beforeClose){
    FC.panelBox.open({title,contentNode:content,width:'1050px',boxClass:'studio-furniture-panel',beforeClose,dismissOnOverlay:false});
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

  function preview(draft,view){
    const box=studio.bounds(draft),[across,up]=view==='top'?['x','y']:view==='side'?['y','z']:['x','z'];
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const finite=dimensions=>Object.values(dimensions).every(value=>Number.isFinite(value)&&value>=0);
    const width=finite(box)?Math.max(box[across],1):1,height=finite(box)?Math.max(box[up],1):1;
    const pad=Math.max(width,height)*.06;
    svg.setAttribute('viewBox',[-pad,-pad,width+pad*2,height+pad*2].join(' '));
    svg.setAttribute('role','img');svg.setAttribute('aria-label','Rysunek konstrukcji');
    svg.classList.add('studio-preview-shape');
    for(const part of draft.parts){
      const size=studio.size(part);
      if(!finite(size)||!finite({x:part.x,y:part.y,z:part.z}))continue;
      const element=document.createElementNS(svg.namespaceURI,'rect');
      element.setAttribute('x',part[across]);element.setAttribute('y',height-part[up]-size[up]);
      element.setAttribute('width',size[across]);element.setAttribute('height',size[up]);
      element.setAttribute('fill',part.plane==='xy'?'#dce7dc':part.plane==='xz'?'#a6c0b9':'#d7c3a3');
      element.setAttribute('stroke','#244341');element.setAttribute('vector-effect','non-scaling-stroke');
      const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=part.name;element.append(title);svg.append(element);
    }
    return svg;
  }

  async function estimate(draft){
    await FC.businessFeatures?.prepare();
    const parts=studio.cutParts(draft);
    const labor=studio.labor(draft);
    const groups=Object.create(null);
    let edges=0;
    for(const part of parts){
      const row=FC.materialPartOptions.resolvePartForRozrys(part),group=groups[row.materialKey]||={corpusParts:[],frontParts:[],hasCorpus:true,hasFronts:false};
      group.corpusParts.push({...row,material:row.materialKey,grainMode:row.direction});
      group.allParts=group.corpusParts;
      edges+=FC.materialEdgeStore.edgingMetersForPart(part,part.studioEdges);
    }
    const layouts=[];
    const lines=await FC.wycenaCoreMaterialPlan.collectMaterialLines({materials:Object.keys(groups),groups,selectedRooms:[]},
      {},{studioEdgeBasis:{edgeMeters:edges},onStudioPlan:(material,plan)=>layouts.push({material,plan})});
    const hours=labor.reduce((sum,row)=>sum+row.calc.pricedHours,0);
    return {lines,layouts,edges,hours,labor:labor.reduce((sum,row)=>sum+row.calc.total,0)};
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
        section.append(make('p','Arkusz '+(index+1)+' · '+placed.length+' formatek'),preview(layout,'top'));
      }
    }
    return section;
  }

  function editor(initial,save){
    const draft=copy(initial),original=JSON.stringify(draft);
    const content=make('div','','panel-box-form studio-furniture');
    const scroll=make('div','','panel-box-form__scroll studio-scroll');
    const columns=make('div','','studio-columns');
    const fields=make('div','','studio-edit-fields');
    const right=make('div','','studio-views');
    const status=make('div','','studio-status');status.setAttribute('role','status');
    const result=make('div','','studio-result');result.setAttribute('aria-live','polite');
    let view='front',busy=false;
    function updateView(){
      const selected=right.querySelector('.studio-diagram');
      selected.replaceChildren(preview(draft,view));
      result.replaceChildren();
    }
    const viewTools=make('div','','studio-actions');
    for(const [mode,label] of [['front','Przód'],['top','Rzut'],['side','Bok']]){
      const action=button(label,()=>{view=mode;for(const btn of viewTools.children)btn.setAttribute('aria-pressed',String(btn===action));updateView();});
      action.setAttribute('aria-pressed',String(mode===view));viewTools.append(action);
    }
    right.append(viewTools,make('div','','studio-diagram'),result);

    fields.append(input('Nazwa mebla',draft.name,value=>{draft.name=value;}),
      select('Kategoria',[['','Wybierz kategorię'],...studio.categories.map(name=>[name,name])],draft.category,value=>{draft.category=value;}));
    const parts=make('div','','studio-parts');
    const work=make('div','','studio-work');
    fields.append(parts,work);columns.append(fields,right);scroll.append(columns);

    function renderWork(){
      const references=[['','Wybierz formatkę'],...draft.parts.map(part=>[part.id,part.name])];
      const definitions=[['','Wybierz czynność z cennika'],...studio.laborDefinitions().map(row=>[row.id,row.name])];
      work.replaceChildren(make('h3','Połączenia i czynności'));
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
      if(!draft.connections.length&&!draft.operations.length){
        const check=make('input');check.type='checkbox';check.checked=draft.noWork;
        check.onchange=()=>{draft.noWork=check.checked;updateView();};work.append(field('Bez dodatkowych połączeń i czynności',check));
      }
    }

    function renderParts(expanded){
      const materials=materialOptions();
      parts.replaceChildren(make('h3','Formatki'));
      for(const part of draft.parts){
        const details=make('details','','studio-part');details.open=part.id===expanded;
        const heading=make('summary',part.name);details.append(heading);
        const grid=make('div','','studio-grid');
        grid.append(input('Nazwa formatki',part.name,value=>{part.name=value;heading.textContent=value;renderWork();}),
          select('Materiał',[['','Wybierz materiał'],...materials.map(row=>[row.id,row.name])],part.materialId,value=>{
            part.materialId=value;part.thickness=Number(materials.find(row=>row.id===value)?.thicknessMm)||part.thickness;renderParts(part.id);updateView();
          }),select('Płaszczyzna',[['xy','Pozioma'],['xz','Pionowa w poprzek'],['yz','Pionowa w głąb']],part.plane,value=>{part.plane=value;updateView();}));
        for(const [key,label] of [['a','Długość A (mm)'],['b','Szerokość B (mm)'],['thickness','Grubość (mm)'],
          ['x','Od lewej X (mm)'],['y','Od przodu Y (mm)'],['z','Od dołu Z (mm)']]){
          grid.append(input(label,part[key],value=>{part[key]=value;updateView();},'number'));
        }
        grid.append(select('Kierunek słojów',[['default','Z materiału'],['horizontal','Wzdłuż A'],['vertical','Wzdłuż B'],['none','Dowolny obrót']],part.grain,value=>{part.grain=value;updateView();}));
        const edges=make('fieldset','','studio-edges');edges.append(make('legend','PCV na krawędziach'));
        for(const [key,label] of [['w1','A1'],['w2','A2'],['h1','B1'],['h2','B2']]){
          const check=make('input');check.type='checkbox';check.checked=part.edges[key];
          check.onchange=()=>{part.edges[key]=check.checked;updateView();};edges.append(field(label,check));
        }
        grid.append(edges,button('Usuń formatkę',()=>{
          if(draft.connections.some(row=>row.from===part.id||row.to===part.id)||draft.operations.some(row=>row.partId===part.id)){
            status.textContent='Najpierw usuń połączenia i czynności tej formatki.';return;
          }
          draft.parts=draft.parts.filter(item=>item!==part);renderParts();renderWork();updateView();
        }));
        details.append(grid);parts.append(details);
      }
      parts.append(button('Dodaj formatkę',()=>{
        const part=defaultsPart(draft);draft.parts.push(part);renderParts(part.id);renderWork();updateView();
      }));
    }

    const confirmDiscard=()=>!busy&&(JSON.stringify(draft)===original||FC.confirmBox.ask({
      title:'Anulować szkic?',message:'Niezapisane zmiany w Studio zostaną odrzucone.',confirmText:'Anuluj zmiany',cancelText:'Wróć'}));
    const actions=make('div','','panel-box-form__footer studio-actions');
    actions.append(button('Anuluj',async()=>{if(await confirmDiscard())FC.panelBox.close();}),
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
    renderParts(draft.parts[0]?.id);renderWork();updateView();
    panel('Studio mebli',content,confirmDiscard);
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
      const size=studio.size(part);
      const fill=mode==='outline'?null:surface({bodyColor:materials.find(row=>row.id===part.materialId)?.name}).color;
      const x=mirrored?right-part.x-size.x:left+part.x;
      svg('rect',{x,y:bottom-part.z-size.z,width:size.x,height:size.z,class:'drawing2d-cabinet-face',...(fill?{style:'--drawing2d-fill:'+fill}:{})},group);
    }
  }

  FC.studioFurnitureView={open:()=>library(),add:()=>library(model=>projectEditor(model)),edit:cab=>projectEditor(cab.studioFurniture,cab),elevation};
})(window);
