(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};

  function create(room,wallId,kind,selected){
    const M = FC.drawingSurfaces;
    const byCabinet = ['countertop','led'].includes(kind) && room.drawing2d.placements.length>0;
    const ids = byCabinet && selected ? [selected] : [];
    const plane = kind==='led' ? (byCabinet?'horizontal':'vertical') : undefined;
    return {kind,plane,wallId,source:byCabinet?'cabinet':'wall',ids,
      sections:byCabinet?M.fit(kind,room,ids,plane):[M.onWall(kind,wallId,room,plane)]};
  }

  function edit(surface,room){
    const M = FC.drawingSurfaces, ids = M.anchors(surface);
    if(room && surface.kind==='countertop' && ids.length)surface=M.refit(surface,room)||surface;
    return {...structuredClone(surface),ids,wallId:surface.sections[0].wallId,source:ids.length?'cabinet':'wall'};
  }

  function list(drawing,hasWall){
    const {node,button} = FC.drawingEditorControls, M = FC.drawingSurfaces;
    const list = node('div',{class:'drawing2d-cabinet-list'});
    list.append(node('h3',{},'Blaty i panele'));
    for(const [kind,label] of Object.entries(M.names)){
      const action = button('Dodaj: '+label,'add-surface',kind);
      action.disabled = !hasWall;
      list.append(action);
    }
    for(const surface of drawing.surfaces||[]){
      const count = surface.sections.length;
      const action = button(M.names[surface.kind],'edit-surface',surface.id);
      action.append(node('small',{},count===1 ? FC.drawingGeometry.wallName(surface.sections[0].wallId,drawing.walls) : count+' odcinki'));
      list.append(action);
    }
    if(FC.realizationDrawingView)list.append(button('Prace wykończeniowe','realization-finish'));
    return list;
  }

  function form(draft,{items,walls,room}){
    const {node,field,button,wallField,submitBar} = FC.drawingEditorControls;
    const M = FC.drawingSurfaces, G = FC.drawingGeometry;
    const form = node('form',{'data-drawing-form':'surface'});
    const fields = node('div',{class:'drawing2d-form-fields'});
    fields.append(node('h3',{},M.names[draft.kind]));
    const label = node('label',{},'Mocowanie'), select = node('select',{name:'source'});
    select.append(node('option',{value:'cabinet'},'Do szafek'),node('option',{value:'wall'},'Do ściany'));
    select.value = draft.source;
    label.append(select);
    fields.append(label);
    if(draft.kind==='led'){
      const orientation = node('label',{},'Płaszczyzna'), plane = node('select',{name:'plane'});
      plane.append(node('option',{value:'horizontal'},'Pozioma'),node('option',{value:'vertical'},'Pionowa'));
      plane.value = draft.plane || 'horizontal';
      orientation.append(plane);
      fields.append(orientation);
    }
    if(draft.source==='cabinet'){
      const supports = node('fieldset',{class:'drawing2d-surface-cabinets'});
      supports.append(node('legend',{},'Wybierz szafki na rysunku'));
      if(!items.length) supports.append(node('p',{},'Najpierw umieść szafkę na rysunku albo wybierz mocowanie do ściany.'));
      for(const wall of walls){
        const placed = items.filter(item=>item.p.wallId===wall.id)
          .sort((a,b)=>a.p.along-b.p.along || a.p.elevation-b.p.elevation);
        if(!placed.length)continue;
        supports.append(node('strong',{},G.wallName(wall)));
        for(const item of placed){
          const option = node('label',{},`${item.p.along} mm · #${room.cabinets.indexOf(item.cabinet)+1} · ${item.label}`);
          const checkbox = node('input',{name:'support',type:'checkbox',value:item.p.cabinetId});
          checkbox.checked = draft.ids.includes(item.p.cabinetId);
          option.prepend(checkbox);
          supports.append(option);
        }
      }
      fields.append(supports);
      if(draft.id && draft.ids.length) fields.append(button('Dopasuj do szafek','fit-surface'));
    }else if(draft.sections.length===1)wallField(fields,draft.wallId,walls);

    if(draft.kind==='countertop' && draft.source==='cabinet'){
      const label = node('label',{},'Krawędź korpusu od przodu blatu (cm)');
      const input = node('input',{name:'frontClearance',type:'number',inputmode:'decimal',min:0,step:.1,required:''});
      input.value = (draft.frontClearanceMm ?? M.frontClearanceMm)/10;
      label.append(input);
      fields.append(label);
    }

    if(FC.drawingMaterials){
      const input=node('select',{name:'surfaceMaterial'});
      const inherited=FC.drawingMaterials.roomReference(draft.kind,room);
      const current=FC.catalogSelectors?.findSheetMaterial(inherited);
      const source=room?.preferences?.surfaceMaterials?.[draft.kind]?'Z WYWIADU':'Z USTAWIEŃ PROGRAMU';
      const title=current?source+' • '+FC.drawingMaterials.label(current):'Wybierz materiał';
      for(const row of FC.drawingMaterials.options(draft.kind,title,draft.materialId))input.append(node('option',{value:row.value},row.label));
      input.value=draft.materialId||'';
      const label=node('label',{},'Materiał i dekor');
      label.append(input);
      fields.append(label);
    }

    for(const [index,section] of draft.sections.entries()){
      const horizontal = M.horizontal(draft);
      const group = node('fieldset',{class:'drawing2d-surface-size'});
      const onSameWall = draft.sections.filter(row=>row.wallId===section.wallId);
      group.append(node('legend',{},G.wallName(section.wallId,walls)+(onSameWall.length>1?` · od ${section.along} mm`:'')));
      field(group,'Od początku ściany','along'+index,section.along);
      field(group,'Długość','length'+index,section.length,1);
      field(group,'Odsunięcie od ściany','inset'+index,section.inset);
      field(group,'Od podłogi','elevation'+index,section.elevation);
      if(draft.kind==='countertop' && section.cabinetIds.length)group.querySelector('[name=elevation'+index+']').readOnly=true;
      field(group,horizontal?'Głębokość':'Grubość','depth'+index,section.depth,1);
      field(group,horizontal?'Grubość':'Wysokość','height'+index,section.height,1);
      if(FC.cutAllowance){
        const allowance=node('fieldset',{class:'drawing2d-surface-size'});
        allowance.append(node('legend',{},'Naddatek do docinki'));
        const labels=FC.cutAllowance.drawingLabels(horizontal);
        FC.cutAllowance.edges.forEach((edge,i)=>field(allowance,labels[i],'cut'+index+edge,section.cutAllowance?.[edge]||0,0));
        group.append(allowance);
      }
      if(draft.kind==='countertop'&&draft.source==='wall'&&draft.sections.length>1)
        group.append(button('Usuń odcinek','remove-counter-section',section.wallId));
      fields.append(group);
    }
    if(draft.kind==='countertop'&&draft.source==='wall'){
      const present=new Set(draft.sections.map(row=>row.wallId));
      for(const [index,wall] of walls.entries()){
        if(!present.has(wall.id)&&[walls[index-1],walls[index+1]].some(adjacent=>present.has(adjacent?.id)))
          fields.append(button('Dodaj odcinek • '+G.wallName(wall),'add-counter-section',wall.id));
      }
    }
    if(!M.isFittingPart(draft.kind))FC.realizationDrawingView?.surfaceForm(fields,draft,walls);
    if(draft.id) fields.append(button('Usuń z rysunku','remove-surface',draft.id));
    const footer = submitBar(draft.id?'Zastosuj':'Dodaj do rysunku');
    footer.querySelector('button').disabled = !draft.sections.length;
    if(draft.kind==='countertop' && draft.source==='cabinet' && draft.ids.length)
      footer.append(node('button',{type:'submit',name:'align'},'Wyrównaj korpusy do blatu'));
    form.append(fields,footer);
    syncMaterial(form,draft,room);
    return form;
  }

  function syncMaterial(form,draft,room){
    if(!form.elements.surfaceMaterial)return;
    const id=FC.drawingMaterials.reference({...draft,materialId:form.elements.surfaceMaterial.value},room);
    const item=FC.catalogSelectors?.findSheetMaterial(id);
    const thickness=FC.drawingMaterials?.accepts(draft.kind,item)?Number(item.thicknessMm)||0:0;
    for(const [index] of draft.sections.entries()){
      const input=form.elements[(FC.drawingSurfaces.horizontal(draft)?'height':'depth')+index];
      if(input){
        input.readOnly=thickness>0;
        if(thickness>0)input.value=String(thickness);
      }
    }
  }

  function setSupports(draft,room,data){
    const candidate={...draft,sections:readAllowances(draft,data)};
    applySupports(candidate,room,data);
    Object.assign(draft,candidate);
  }

  function applySupports(draft,room,data){
    const M = FC.drawingSurfaces;
    if(FC.realizationDrawingView&&!M.isFittingPart(draft.kind))draft.work=FC.realizationDrawingView.readSurface(draft,data);
    const before=draft.sections;
    draft.source = data.get('source');
    const plane = data.get('plane') || undefined, keepPlane = draft.plane===plane;
    if(data.has('frontClearance'))draft.frontClearanceMm=Math.round(Number(data.get('frontClearance'))*10);
    draft.plane = plane;
    if(draft.source==='cabinet'){
      draft.ids = data.getAll('support');
      draft.sections = M.fit(draft.kind,room,draft.ids,draft.plane);
    }else{
      draft.wallId = Number(data.get('wallId')) || draft.wallId;
      draft.ids = [];
      const previous = draft.sections[0];
      draft.sections = keepPlane&&draft.sections.length>1&&draft.sections.every(section=>!section.cabinetIds.length)
        ? draft.sections : previous && !previous.cabinetIds.length && keepPlane
        ? [{...previous,wallId:draft.wallId}] : [M.onWall(draft.kind,draft.wallId,room,draft.plane)];
    }
    if(before.some(section=>section.cutAllowance)&&(!keepPlane||!M.carryAllowances(before,draft.sections)))
      throw Error('Wyzeruj naddatek albo zachowaj dotychczasowe odcinki i orientację.');
  }

  function readAllowances(draft,data){
    return draft.sections.map((section,index)=>{
      const next={...section},allowance=FC.cutAllowance?.fields(data,'cut'+index,section.cutAllowance);
      if(allowance)next.cutAllowance=allowance;
      else delete next.cutAllowance;
      return next;
    });
  }

  function read(draft,room,data){
    const M = FC.drawingSurfaces;
    const sections = readAllowances(draft,data).map((section,index)=>{
      const fields = Object.fromEntries(M.keys.map(key=>[key,Number(data.get(key+index))]));
      if(draft.kind==='countertop' && section.cabinetIds.length)fields.elevation=section.elevation;
      return {...section,...fields};
    });
    const work=M.isFittingPart(draft.kind)?undefined:FC.realizationDrawingView?.readSurface(draft,data);
    const materialId=data.get('surfaceMaterial')||'';
    const clearance=data.has('frontClearance')?Math.round(Number(data.get('frontClearance'))*10):draft.frontClearanceMm;
    const next={id:draft.id || 'surface_'+FC.utils.uid(),kind:draft.kind,...(draft.plane?{plane:draft.plane}:{}),
      ...(clearance!==undefined?{frontClearanceMm:clearance}:{}),
      ...(materialId?{materialId}:{}),...(draft.connections?{connections:draft.connections}:{}),
      ...(work?{work}:{}),
      sections:M.withOffsets(draft.kind,room,sections,draft.plane,draft.sections)};
    if(next.connections){
      const resolved=FC.drawingCountertopJoints.resolve(next,room.drawing2d.walls);
      next.connections=Object.fromEntries(resolved.joints.filter(joint=>next.connections[joint.id]).map(joint=>[joint.id,next.connections[joint.id]]));
      if(!Object.keys(next.connections).length)delete next.connections;
    }
    return next;
  }

  function jointForm(surface,joint,resolved,walls){
    const {node,submitBar}=FC.drawingEditorControls;
    const form=node('form',{'data-drawing-form':'counter-joint'});
    const fields=node('div',{class:'drawing2d-form-fields'});
    const wallName=id=>FC.drawingGeometry.wallName(id,walls);
    fields.append(node('h3',{},wallName(joint.first)+' / '+wallName(joint.second)));
    function picker(name,title,choices,value){
      const select=node('select',{name});
      for(const [key,label] of choices)select.append(node('option',{value:key},label));
      select.value=value;
      const label=node('label',{},title);
      label.append(select);fields.append(label);
    }
    const choices=[['none','Tylko styk na rysunku'],['ready','Gotowe połączenie'],['workshop','Wykonujemy w warsztacie'],['site','Wykonujemy u klienta']];
    const legacy=surface.work?.joints||[];
    const hasMapping=legacy.length===resolved.joints.length;
    const modes=Object.entries(FC.drawingCountertopJoints.modes).map(([key,label])=>{
      const through=key==='left'?joint.first:key==='right'?joint.second:0;
      return [key,label+(through?' • pełny odcinek: '+wallName(through):'')];
    });
    picker('mode','Przebieg styku',modes,joint.mode);
    const other=resolved.joints.filter(row=>row.id!==joint.id);
    const all=legacy.length&&!hasMapping?[joint,...other]:[joint];
    if(all.length>1)fields.append(node('p',{class:'drawing2d-form-note'},'Przypisz wykonanie do styków poniżej. Poprzednie wpisy miały tylko głębokość połączenia.'));
    for(const row of all){
      const index=resolved.joints.indexOf(row);
      picker('work-'+row.id,'Wykonanie • '+wallName(row.first)+' / '+wallName(row.second),choices,
        row.work||(hasMapping?legacy[index]?.work:null)||(row===joint?'workshop':'none'));
    }
    fields.append(node('p',{'data-joint-length':''},'Długość styku '+Math.round(joint.length)+' mm'));
    const footer=submitBar('Zapisz połączenie');
    footer.prepend(FC.drawingEditorControls.button('Anuluj','cancel-counter-joint'));
    form.append(fields,footer);
    return form;
  }

  function saveDraft(draft,room,data,align){
    const next = read(draft,room,data), drawing = room.drawing2d, rows = drawing.surfaces||[];
    if((FC.drawingSurfaces.isFittingPart(next.kind)||next.sections.some(row=>row.cutAllowance))
      && !FC.drawingMaterials?.reference(next,room))throw Error('Wybierz materiał formatki.');
    const placements = align ? FC.drawingSurfaces.alignBodies(next,room) : drawing.placements;
    if(align)next.sections=FC.drawingSurfaces.withOffsets(next.kind,{...room,drawing2d:{...drawing,placements}},next.sections,next.plane,next.sections);
    const updated = rows.some(row=>row.id===next.id) ? rows.map(row=>row.id===next.id?next:row) : [...rows,next];
    return {next,placements,updated};
  }

  function readJoint(surface,joint,resolved,data){
    const legacy=surface.work?.joints||[];
    const map={...surface.connections};
    for(const [index,row] of resolved.joints.entries()){
      const work=data.get('work-'+row.id);
      if(work)map[row.id]={mode:row===joint?data.get('mode'):row.mode,work};
      else if(legacy.length===resolved.joints.length&&legacy[index])map[row.id]={mode:row.mode,work:legacy[index].work};
    }
    return {...surface,connections:map,...(surface.work?{work:{...surface.work,joints:[]}}:{})};
  }

  function findJoint(drawing,value){
    const [surfaceId,id]=value.split('|');
    const surface=drawing.surfaces?.find(row=>row.id===surfaceId);
    return surface?jointContext(surface,id,drawing.walls):null;
  }

  function jointContext(surface,id,walls){
    const resolved=FC.drawingCountertopJoints.resolve(surface,walls);
    const joint=resolved.joints.find(row=>row.id===id);
    return joint?{surface,joint,resolved}:null;
  }

  function editSections(draft,room,walls,form,wallId,remove){
    const data=new FormData(form);
    draft.work=FC.realizationDrawingView.readSurface(draft,data);
    draft.materialId=data.get('surfaceMaterial')||'';
    const M=FC.drawingSurfaces;
    const rows=draft.sections.map((row,index)=>({...row,...Object.fromEntries(M.keys.map(key=>[key,Number(data.get(key+index))]))}));
    if(remove)draft.sections=rows.filter(row=>row.wallId!==wallId);
    else{
      const position=walls.findIndex(row=>row.id===wallId);
      const wall=walls[position];
      const template=rows.find(row=>row.wallId===walls[position-1]?.id)||rows.find(row=>row.wallId===walls[position+1]?.id);
      draft.sections=[...rows,{...M.onWall('countertop',wallId,room),length:wall.length,
        elevation:template.elevation,depth:template.depth,height:template.height}];
    }
    draft.sections.sort((a,b)=>walls.findIndex(wall=>wall.id===a.wallId)-walls.findIndex(wall=>wall.id===b.wallId));
    draft.wallId=draft.sections[0].wallId;
  }

  FC.drawingSurfaceControls = {create,edit,list,form,syncMaterial,setSupports,read,readAllowances,saveDraft,jointForm,readJoint,findJoint,jointContext,editSections};
})(window);
