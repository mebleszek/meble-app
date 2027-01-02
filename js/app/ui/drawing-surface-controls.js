(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};

  function create(room,wallId,kind,selected){
    const M = FC.drawingSurfaces;
    const byCabinet = ['countertop','led','top-filler','plinth'].includes(kind) && room.drawing2d.placements.length>0;
    const ids = byCabinet && selected ? [selected] : [];
    const plane = kind==='led' ? 'horizontal' : undefined;
    return {kind,plane,wallId,source:byCabinet?'cabinet':'wall',ids,
      sections:byCabinet?M.fit(kind,room,ids,plane):[M.onWall(kind,wallId,room,plane)]};
  }

  function edit(surface){
    const M = FC.drawingSurfaces, ids = M.anchors(surface);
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

  function blendDimensions(form,section,index,draft,room){
    const {node}=FC.drawingEditorControls;
    const {edges,fields,drawingLabels,note}=FC.cutAllowance;
    const box=node('fieldset',{class:'drawing2d-surface-size'});
    const values=node('output',{'data-blend-dimensions':index,style:'grid-column:1/-1'});
    box.append(node('legend',{},'Formatka do ROZRYSU'),values);
    const format=mm=>mm.join(' × ')+' mm';
    function refresh(){
      const {elements}=form;
      const geometry=['length'+index,'height'+index].map(name=>elements[name]);
      const allowances=edges.map(edge=>elements['cut'+index+edge]);
      try{
        if([...geometry,...allowances].some(input=>!input.value||!input.validity.valid))throw Error();
        const [length,height]=geometry.map(input=>input.valueAsNumber);
        const cutAllowance=fields(new FormData(form),'cut'+index,section.cutAllowance);
        const part={...section,length,height,cutAllowance};
        const row=draft.kind==='side-filler'?readFiller(part,new FormData(form),index):part;
        const {installed,blank,fastening,spare}=FC.drawingCutParts.dimensions(draft,row,room.drawing2d);
        if(!blank.every(Number.isSafeInteger))throw Error();
        const extra=note(cutAllowance,drawingLabels(false));
        values.replaceChildren(node('div',{},'Wymiar montażowy '+format(installed)),
          node('strong',{},'Do rozkroju '+format(blank)));
        if(fastening)values.append(node('div',{},'Szerokość listwy: +'+fastening+' mm mocowania i +'+spare+' mm zapasu'));
        if(extra)values.append(node('div',{},extra));
      }catch(_){
        values.textContent='Wpisz poprawne wymiary i naddatki w pełnych milimetrach.';
      }
    }
    form.addEventListener('input',refresh);
    return box;
  }

  function sizeFields(group,section,index,wall,items,form){
    const {node,button}=FC.drawingEditorControls, M=FC.drawingSurfaces;
    const inputs={};
    for(const [key,title,value] of [
      ['along','Od lewej',section.along],['right','Od prawej',wall.length-section.along-section.length],
      ['length','Długość',section.length],['depth','Głębokość',section.depth]
    ]){
      const label=node('label',{},title+' (mm)');
      inputs[key]=node('input',{type:'text',name:key+index,required:''});
      inputs[key].value=String(value);
      label.append(inputs[key]);group.append(label);
    }
    const error=node('output',{class:'drawing2d-warning',role:'status'});
    group.append(error);
    const accept=key=>{
      const field=inputs[key];
      try{
        const value=M.millimeterExpression(field.value), length=M.millimeterExpression(inputs.length.value);
        if(['length','depth'].includes(key)&&value<1)throw Error('Podaj wymiar większy od zera.');
        if(key!=='depth'){
          const right=key==='right';
          const distance=right?value:M.millimeterExpression(inputs.along.value);
          const next=M.moveCountertop(length,wall.length,right?'right':'left',distance);
          inputs.along.value=String(next.along);inputs.right.value=String(next.right);
          inputs.along.setCustomValidity('');inputs.right.setCustomValidity('');
          inputs.along.dataset.accepted=inputs.along.value;inputs.right.dataset.accepted=inputs.right.value;
        }
        field.value=String(value);
        field.dataset.accepted=field.value;
        field.setCustomValidity('');
        error.textContent='';
        return true;
      }catch(problem){
        error.textContent=problem.message;
        field.value=field.dataset.accepted;
        field.setCustomValidity('');
        return false;
      }
    };
    for(const [key,input] of Object.entries(inputs)){
      input.dataset.accepted=input.value;
      input.addEventListener('keydown',event=>{
        if(event.key!=='Enter')return;
        event.preventDefault();
        accept(key);
      });
      input.addEventListener('change',()=>accept(key));
    }
    const options=node('select',{name:'fitCabinet'+index});
    options.append(node('option',{value:''},'Wybierz szafkę'));
    for(const item of items.filter(item=>item.p.wallId===wall.id&&FC.drawingEditorControls.cabinetLayer(item.cabinet)==='lower'))
      options.append(node('option',{value:item.p.cabinetId},'#'+item.number+' · '+item.label));
    const label=node('label',{},'Szafka na tej ścianie');
    label.append(options);group.append(label);
    FC.drawingEditorControls.field(group,'Wysunięcie przed korpus','overhang'+index,0,0);
    group.append(button('Dopasuj blat do szafki','fit-counter-depth',index));
    form.addEventListener('counter-resize',event=>{
      if(event.detail.index!==index)return;
      const {along,length,depth}=event.detail.section;
      inputs.along.value=String(along);inputs.length.value=String(length);inputs.depth.value=String(depth);
      accept('along');accept('length');accept('depth');
    });
    form.addEventListener('fit-counter-depth',event=>{
      if(event.detail!==index)return;
      const item=items.find(row=>row.p.cabinetId===options.value);
      try{
        if(!item)throw Error('Wskaż szafkę.');
        inputs.depth.value=String(M.fitCountertopDepth(item,Number(form.elements['inset'+index].value),Number(form.elements['overhang'+index].value)));
        accept('depth');
      }catch(problem){error.textContent=problem.message;}
    });
  }

  function form(draft,{items,walls,room,resize=false,warnings=[]}){
    const {node,field,button,wallField,submitBar} = FC.drawingEditorControls;
    const M = FC.drawingSurfaces, G = FC.drawingGeometry;
    const form = node('form',{'data-drawing-form':'surface'});
    const fields = node('div',{class:'drawing2d-form-fields'});
    fields.append(node('h3',{},M.names[draft.kind]));
    for(const warning of warnings)fields.append(node('p',{class:'drawing2d-warning',role:'status'},warning));
    if(M.isBlend(draft.kind))fields.append(node('p',{class:'drawing2d-form-note'},
      draft.kind==='side-filler'?'18 mm · pasek przy boku. Powyżej 18 mm · blenda L. Ujemne wysunięcie cofa element.':'Listwa do wykonania L. Oklej cztery krawędzie.'));
    const label = node('label',{},'Mocowanie'), select = node('select',{name:'source'});
    select.append(node('option',{value:'cabinet'},'Do szafek'),node('option',{value:'wall'},'Do ściany'));
    select.value = draft.source;
    label.append(select);
    if(draft.kind!=='side-filler')fields.append(label);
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
      const visible=new Set(items.map(item=>item.p.cabinetId));
      for(const id of draft.ids.filter(id=>!visible.has(id))){
        const input=node('input',{type:'checkbox',name:'support',value:id,hidden:''});
        input.checked=true;
        supports.append(input);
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
      const source=room?.preferences?.surfaceMaterials?.[draft.kind]||draft.kind==='led'?'Z WYWIADU':'Z USTAWIEŃ PROGRAMU';
      const title=current?source+' • '+FC.drawingMaterials.label(current):draft.kind==='led'?'Wybierz płytę laminowaną do panelu podszafkowego':'Wybierz materiał';
      for(const row of FC.drawingMaterials.options(draft.kind,title,draft.materialId))input.append(node('option',{value:row.value},row.label));
      input.value=draft.materialId||'';
      const label=node('label',{},'Materiał i dekor');
      label.append(input);
      fields.append(label);
    }

    if(draft.kind==='countertop'){
      const label=node('label',{},'Zmieniaj wymiary na rysunku');
      const toggle=node('input',{type:'checkbox','data-counter-resize':''});
      toggle.checked=resize;
      label.prepend(toggle);fields.append(label);
    }
    for(const [index,section] of draft.sections.entries()){
      const horizontal = M.horizontal(draft);
      const group = node('fieldset',{class:'drawing2d-surface-size'});
      const onSameWall = draft.sections.filter(row=>row.wallId===section.wallId);
      group.append(node('legend',{},G.wallName(section.wallId,walls)+(onSameWall.length>1?` · od ${section.along} mm`:'')));
      if(draft.kind==='countertop')sizeFields(group,section,index,walls.find(wall=>wall.id===section.wallId),items,form);
      else{
        field(group,'Od początku ściany','along'+index,section.along);
        field(group,draft.kind==='side-filler'?'Szerokość blendy':draft.kind==='closing-side'?'Głębokość boku':'Długość','length'+index,section.length,1);
      }
      if(draft.kind==='side-filler'){
        const adjacent=items.find(it=>it.dimensions&&it.p.wallId===section.wallId&&it.p.elevation===0&&
          [it.p.along-section.along-section.length,section.along-it.p.along-it.dimensions.span].some(d=>Math.abs(d)<4));
        const ref=section.lip!=null||draft.id?section.inset+section.depth-(section.lip??22):
          adjacent?adjacent.p.inset+adjacent.dimensions.depth:570;
        field(group,'Przód korpusu od ściany','inset'+index,ref);
        field(group,'Wysunięcie lica względem korpusu','lip'+index,section.lip??22);
        const strip=field(group,'Głębokość paska','stripDepth'+index,section.stripDepth??100,42);
        const base=field(group,'Głębokość bazówki','baseDepth'+index,section.baseDepth??55,14);
        const lip=field(group,'Wysunięcie bazówki','baseLip'+index,section.baseLip??3);
        const right=node('input',{type:'checkbox',name:'baseRight'+index});
        right.checked=section.baseRight??section.along===0;
        const label=node('label',{},'Bazówka z prawej strony');
        label.prepend(right);group.append(label);
        const width=group.querySelector('[name=length'+index+']');
        if(!draft.id||section.length>=18)width.min=18;
        function toggle(){
          const single=Number(width.value)===18;
          for(const input of [strip,base,lip,right])input.parentElement.hidden=input.disabled=input===strip?!single:single;
        }
        width.addEventListener('input',toggle);toggle();
      }else field(group,'Odsunięcie od ściany','inset'+index,section.inset);
      field(group,'Od podłogi','elevation'+index,section.elevation);
      if(draft.kind==='countertop' && section.cabinetIds.length)group.querySelector('[name=elevation'+index+']').readOnly=true;
      if(draft.kind!=='countertop')field(group,horizontal?'Głębokość':'Grubość','depth'+index,section.depth,1);
      field(group,horizontal?'Grubość':'Wysokość','height'+index,section.height,1);
      if(draft.kind==='side-filler'){
        group.querySelector('[name=elevation'+index+']').readOnly=true;
        group.querySelector('[name=height'+index+']').readOnly=true;
      }
      if(FC.cutAllowance){
        const allowance=node('fieldset',{class:'drawing2d-surface-size'});
        allowance.append(node('legend',{},'Naddatek do docinki'));
        const labels=FC.cutAllowance.drawingLabels(horizontal);
        FC.cutAllowance.edges.forEach((edge,i)=>field(allowance,labels[i],'cut'+index+edge,section.cutAllowance?.[edge]||0,0));
        if(draft.kind==='led'&&!draft.id)allowance.addEventListener('input',()=>{draft.allowanceEdited=true;});
        group.append(allowance);
        if(M.isBlend(draft.kind)||draft.kind==='filler')group.append(blendDimensions(form,section,index,draft,room));
      }
      if(draft.kind==='countertop'){
        FC.drawingSurfaceFixtures.fixtureFields(group,section,index);
        const pcv=node('input',{type:'hidden',name:'pcv'+index,value:JSON.stringify(section.pcv||{})});
        group.append(pcv,button('Okleina PCV','counter-pcv',index));
        const windows=(room.drawing2d.obstacles||[]).filter(row=>row.kind==='window'&&row.wallId===section.wallId);
        if(windows.length||section.windowCut){
          const windowFields=node('details');
          windowFields.open=!!section.windowCut;
          const picker=node('select',{name:'window'+index});
          picker.append(node('option',{value:''},'Bez wcięcia'));
          for(const row of windows)picker.append(node('option',{value:row.id},'Okno · '+row.along+' mm od lewej'));
          picker.value=section.windowCut?.obstacleId||'';
          const title=node('label',{},'Okno');title.append(picker);
          windowFields.append(node('summary',{},'Wcięcie przy oknie'),title);
          field(windowFields,'Początek wcięcia od lewej krawędzi odcinka','notchAlong'+index,section.windowCut?.along||0,0);
          field(windowFields,'Szerokość wcięcia','notchWidth'+index,section.windowCut?.width||0,0);
          field(windowFields,'Głębokość wcięcia od tylnej krawędzi','notchDepth'+index,section.windowCut?.depth||0,0);
          group.append(windowFields);
        }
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
    if(!M.isFittingPart(draft.kind))FC.realizationDrawingView?.surfaceForm(fields,draft,walls,room);
    if(draft.kind==='countertop'){
      const update=()=>FC.realizationDrawingView?.updateCutCounts(form,draft);
      form.addEventListener('input',update);form.addEventListener('change',update);
    }
    if(draft.id) fields.append(button('Usuń z rysunku','remove-surface',draft.id));
    const footer = submitBar(draft.id?'Zastosuj':'Dodaj do rysunku');
    footer.querySelector('button').disabled = !draft.sections.length;
    if(draft.kind==='countertop' && draft.source==='cabinet' && draft.ids.length)
      footer.append(node('button',{type:'submit',name:'align'},'Wyrównaj korpusy do blatu'));
    form.append(fields,footer);
    syncMaterial(form,draft,room);
    FC.realizationDrawingView?.updateCutCounts(form,draft);
    if(M.isBlend(draft.kind)||draft.kind==='filler')form.dispatchEvent(new Event('input'));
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
    const candidate={...draft,sections:readAllowances(draft,data).map((section,index)=>{
      if(draft.kind!=='countertop')return section;
      const fixtures=FC.drawingSurfaceFixtures.readFixtures(data,index,section,false);
      if(fixtures)section.fixtures=fixtures;
      else delete section.fixtures;
      const pcv=JSON.parse(data.get('pcv'+index)||'{}');
      if(Object.values(pcv).some(Boolean))section.pcv=pcv;
      return section;
    })};
    applySupports(candidate,room,data);
    Object.assign(draft,candidate);
  }

  function applySupports(draft,room,data){
    const M = FC.drawingSurfaces;
    if(FC.realizationDrawingView&&!M.isFittingPart(draft.kind))draft.work=FC.realizationDrawingView.readSurface(draft,data);
    const before=draft.sections,previousPlane=draft.plane;
    draft.source = data.get('source')||'wall';
    const plane = data.get('plane') || undefined, keepPlane = draft.plane===plane;
    if(data.has('frontClearance'))draft.frontClearanceMm=Math.round(Number(data.get('frontClearance'))*10);
    draft.plane = plane;
    if(draft.source==='cabinet'){
      draft.ids = data.getAll('support');
      const neutral=M.fit(draft.kind,room,M.anchors({sections:before}),draft.plane);
      draft.sections = M.fit(draft.kind,room,draft.ids,draft.plane).map(row=>{
        const same=other=>other.wallId===row.wallId&&other.cabinetIds.length===row.cabinetIds.length
          &&other.cabinetIds.every(id=>row.cabinetIds.includes(id));
        const old=before.find(same),base=neutral.find(same);
        if(!old||!base||!keepPlane)return row;
        if(!old.cutAllowance)delete row.cutAllowance;
        return {...row,...Object.fromEntries(M.keys.map(key=>[key,row[key]+old[key]-base[key]]))};
      });
    }else{
      draft.wallId = Number(data.get('wallId')) || draft.wallId;
      draft.ids = [];
      const previous = draft.sections[0];
      draft.sections = keepPlane&&draft.sections.length>1&&draft.sections.every(section=>!section.cabinetIds.length)
        ? draft.sections : previous && !previous.cabinetIds.length && keepPlane
        ? [{...previous,wallId:draft.wallId}] : [M.onWall(draft.kind,draft.wallId,room,draft.plane)];
    }
    if(!M.carrySupportAllowances(draft,before,previousPlane,room))
      throw Error('Wyzeruj naddatek albo zachowaj dotychczasowe odcinki i orientację.');
    if(before.some(section=>section.fixtures||section.pcv||section.windowCut||section.segmentId)&&!M.carryFixtures(before,draft.sections))
      throw Error('Aby zmienić przypisanie odcinka, usuń z niego zlew lub płytę.');
  }

  function readAllowances(draft,data){
    return draft.sections.map((section,index)=>{
      const next={...section},allowance=FC.cutAllowance?.fields(data,'cut'+index,section.cutAllowance);
      if(allowance)next.cutAllowance=allowance;
      else delete next.cutAllowance;
      return next;
    });
  }

  function resizeGeometry(draft,form){
    if(!form)return draft.sections;
    const data=new FormData(form),parse=FC.drawingSurfaces.millimeterExpression;
    return draft.sections.map((row,index)=>{
      try{return {...row,along:parse(data.get('along'+index)),length:parse(data.get('length'+index)),
        depth:parse(data.get('depth'+index)),inset:Number(data.get('inset'+index))};}
      catch(_){return row;}
    });
  }

  function numericFields(M,draft,section,index,data,room){
    const fields=Object.fromEntries(M.keys.map(key=>[key,draft.kind==='countertop'&&['along','length','depth'].includes(key)
      ?M.millimeterExpression(data.get(key+index)):Number(data.get(key+index))]));
    if(draft.kind==='countertop'){
      if(fields.depth<=0||fields.length<=0)throw Error('Podaj długość i głębokość większą od zera.');
      const wallId=Number(data.get('wallId'))||section.wallId;
      M.moveCountertop(fields.length,room.drawing2d.walls.find(wall=>wall.id===wallId).length,'left',fields.along);
    }
    return fields;
  }

  function readFiller(row,data,i){
    if(!data.has('lip'+i))return row;
    const value=key=>Number(data.get(key+i));
    if(row.length===18&&value('stripDepth')<42)throw Error('Pasek wymaga co najmniej 42 mm.');
    return FC.drawingSurfaces.sideFiller(row,value('inset'),{lip:value('lip'),baseDepth:value('baseDepth'),
      stripDepth:value('stripDepth'),baseLip:value('baseLip'),baseRight:data.has('baseRight'+i)});
  }

  function read(draft,room,data){
    const M = FC.drawingSurfaces;
    const sections = readAllowances(draft,data).map((section,index)=>{
      const fields=numericFields(M,draft,section,index,data,room);
      if(draft.kind==='countertop' && section.cabinetIds.length)fields.elevation=section.elevation;
      if(draft.kind==='side-filler'){
        const wallId=Number(data.get('wallId'))||section.wallId;
        fields.elevation=0;
        fields.height=room.drawing2d.walls.find(row=>row.id===wallId)?.height||section.height;
        return readFiller({...section,...fields,wallId},data,index);
      }
      const next={...section,...fields,...(data.has('wallId')?{wallId:Number(data.get('wallId'))}:{})};
      if(draft.kind==='countertop'){
        const pcv=JSON.parse(data.get('pcv'+index)||'{}');
        if(Object.values(pcv).some(Boolean))next.pcv=pcv;
        else delete next.pcv;
        const obstacleId=data.get('window'+index);
        if(obstacleId){
          const cut={obstacleId,along:Number(data.get('notchAlong'+index)),width:Number(data.get('notchWidth'+index)),depth:Number(data.get('notchDepth'+index))};
          const window=room.drawing2d.obstacles.find(row=>row.id===obstacleId&&row.kind==='window'&&row.wallId===next.wallId);
          const start=next.along+cut.along;
          if(!window||cut.along<=0||cut.width<=0||cut.along+cut.width>=next.length||cut.depth<=0||cut.depth>=next.depth
             ||start+cut.width<=window.along||start>=window.along+window.width)
            throw Error('Wcięcie musi leżeć przy wybranym oknie i mieścić się w odcinku blatu.');
          delete next.windowReturns;next.windowCut=cut;
        }else delete next.windowCut;
        const fixtures=FC.drawingSurfaceFixtures.readFixtures(data,index,next);
        if(fixtures)next.fixtures=fixtures;
        else delete next.fixtures;
      }
      return next;
    });
    let work=M.isFittingPart(draft.kind)?draft.work:FC.realizationDrawingView?.readSurface(draft,data);
    if(draft.kind==='side-filler'&&sections.length===1){
      if(sections[0].stripDepth)work={kitchenSide:true};
      else if(work?.kitchenSide)work={kitchenFit:'straight'};
    }
    const materialId=data.get('surfaceMaterial')||'';
    const clearance=data.has('frontClearance')?Math.round(Number(data.get('frontClearance'))*10):draft.frontClearanceMm;
    const next={id:draft.id || 'surface_'+FC.utils.uid(),kind:draft.kind,...(draft.plane?{plane:draft.plane}:{}),
      ...(clearance!==undefined?{frontClearanceMm:clearance}:{}),
      ...(materialId?{materialId}:{}),...(draft.connections?{connections:draft.connections}:{}),
      ...(work?{work}:{}),
      sections:M.withOffsets(draft.kind,room,sections,draft.plane,draft.sections)};
    if(next.connections){
      const resolved=FC.drawingCountertopJoints.resolve(next,room.drawing2d.walls);
      next.connections=Object.fromEntries(Object.entries(next.connections).filter(([id,row])=>row.target||resolved.joints.some(joint=>joint.id===id)));
      if(!Object.keys(next.connections).length)delete next.connections;
    }
    return next;
  }

  function jointForm(surface,joint,resolved,walls,preview=joint){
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
    const J=FC.drawingCountertopJoints;
    const modes=Object.entries(J.modes).filter(([key])=>key===joint.mode||(J.isNew(key)&&(joint.angle||['butt','profile'].includes(key)))).map(([key,label])=>{
      const through=key==='left'?joint.first:key==='right'?joint.second:0;
      return [key,label+(through?' • pełny odcinek: '+wallName(through):'')];
    });
    picker('mode','Metoda połączenia',modes,joint.mode);
    picker('fitted','Blat wchodzący lub dopasowywany',[
      ['first','Pierwszy · '+wallName(joint.first)],['second','Drugi · '+wallName(joint.second)]
    ],joint.fitted);
    FC.drawingEditorControls.field(fields,'Korekta do ROZRYSU','jointAdjustment',joint.adjustment,0);
    if(preview.mode==='template')fields.append(node('p',{},'Wcinka montażowa 30 mm + frezowanie 30 mm + korekta '+preview.adjustment+' mm = '+(60+preview.adjustment)+' mm od prostego styku.'));
    if(preview.mode==='profile')fields.append(node('p',{},'Listwa '+(preview.angle?'kątowa':'szczelinowa')+' • aluminium • blat '+preview.height+' mm'));
    const other=resolved.joints.filter(row=>row.id!==joint.id);
    const all=legacy.length&&!hasMapping?[joint,...other]:[joint];
    if(all.length>1)fields.append(node('p',{class:'drawing2d-form-note'},'Przypisz wykonanie do styków poniżej. Poprzednie wpisy miały tylko głębokość połączenia.'));
    for(const row of all){
      const index=resolved.joints.indexOf(row);
      picker('work-'+row.id,'Wykonanie • '+wallName(row.first)+' / '+wallName(row.second),choices,
        row.work||(hasMapping?legacy[index]?.work:null)||(row===joint?'workshop':'none'));
    }
    fields.append(node('p',{'data-joint-length':''},'Długość styku '+Math.round(preview.length)+' mm'));
    const footer=submitBar('Zapisz połączenie');
    footer.prepend(FC.drawingEditorControls.button('Anuluj','cancel-counter-joint'));
    form.append(fields,footer);
    return form;
  }

  function saveDraft(draft,room,data,align){
    const next = read(draft,room,data), drawing = room.drawing2d, rows = drawing.surfaces||[];
    if(next.kind==='led'&&next.plane!=='vertical'&&next.work?.lighting?.enabled)
      for(const row of next.sections)FC.drawingSurfaces.checkProfile(row,next.work,room);
    if(next.kind==='led'&&!FC.drawingMaterials?.material(next,room))throw Error('Wybierz płytę laminowaną do panelu podszafkowego w RYSUNKU lub w preferencjach pomieszczenia.');
    if((FC.drawingSurfaces.isFittingPart(next.kind)||next.sections.some(row=>row.cutAllowance))
      && !FC.drawingMaterials?.reference(next,room))throw Error('Wybierz materiał formatki.');
    const placements = align ? FC.drawingSurfaces.alignBodies(next,room) : drawing.placements;
    if(align)next.sections=FC.drawingSurfaces.withOffsets(next.kind,{...room,drawing2d:{...drawing,placements}},next.sections,next.plane,next.sections);
    const updated = rows.some(row=>row.id===next.id) ? rows.map(row=>row.id===next.id?next:row) : [...rows,next];
    FC.rackPanels?.requireValid(next,{...room,drawing2d:{...drawing,placements,surfaces:updated}});
    return {next,placements,updated};
  }

  function readJoint(surface,joint,resolved,data){
    const legacy=surface.work?.joints||[];
    const map={...surface.connections};
    for(const [index,row] of resolved.joints.entries()){
      const work=data.get('work-'+row.id);
      if(work)map[row.id]=row===joint?{...map[row.id],mode:data.get('mode'),work,
        fitted:data.get('fitted')||row.fitted,adjustment:Number(data.get('jointAdjustment')??row.adjustment)}:{...map[row.id],mode:row.mode,work};
      else if(legacy.length===resolved.joints.length&&legacy[index])map[row.id]={mode:row.mode,work:legacy[index].work};
    }
    return {...surface,connections:map,...(surface.work?{work:{...surface.work,joints:[]}}:{})};
  }

  function findJoint(drawing,value){
    const separator=value.indexOf('|'),surfaceId=value.slice(0,separator),id=value.slice(separator+1);
    const surface=drawing.surfaces?.find(row=>row.id===surfaceId);
    return surface?jointContext(surface,id,drawing.walls,drawing.surfaces):null;
  }

  function jointContext(surface,id,walls,all=[surface]){
    const surfaces=all.map(row=>row.id===surface.id?surface:row);
    const resolved=FC.drawingCountertopJoints.resolve(surface,walls,surfaces);
    const joint=resolved.joints.find(row=>row.id===id);
    return joint?{surface,joint,resolved,surfaces}:null;
  }

  function updateJoint(context,drawing,data){
    const {surface,joint,resolved}=context, J=FC.drawingCountertopJoints;
    let next=readJoint(surface,joint,resolved,data), id=joint.id;
    let all=drawing.surfaces.map(row=>row.id===next.id?next:row);
    if(id.startsWith('with:')){
      all=structuredClone(all);
      next=all.find(row=>row.id===surface.id);
      const other=all.find(row=>row.id===joint.secondSurface);
      const first=next.sections[joint.firstIndex],second=other.sections[joint.secondIndex];
      first.segmentId??='section_'+FC.utils.uid();second.segmentId??='section_'+FC.utils.uid();
      id=J.externalKey(first.segmentId,other.id,second.segmentId);
      next.connections[id]={...next.connections[joint.id],target:{first:first.segmentId,surface:other.id,second:second.segmentId}};
      if(id!==joint.id)delete next.connections[joint.id];
    }
    const result=jointContext(next,id,drawing.walls,all);
    const other=all.find(row=>row.id===joint.secondSurface);
    if(!result?.resolved.valid||!J.resolve(other,drawing.walls,all).valid)
      throw Error('Brakuje miejsca na połączenie przy podanych wymiarach blatu.');
    if(result.joint.mode==='profile'&&(result.joint.height!==38||result.joint.length>920))
      throw Error('Dostępna listwa pasuje do blatu 38 mm i styku do 920 mm.');
    return result;
  }

  function editSections(draft,room,walls,form,wallId,remove,onComplete){
    const data=new FormData(form);
    draft.work=FC.realizationDrawingView.readSurface(draft,data);
    draft.materialId=data.get('surfaceMaterial')||'';
    const M=FC.drawingSurfaces;
    const rows=readAllowances(draft,data).map((row,index)=>{
      const section={...row,...numericFields(M,draft,row,index,data,room)};
      const fixtures=FC.drawingSurfaceFixtures.readFixtures(data,index,section,false);
      if(fixtures)section.fixtures=fixtures;
      else delete section.fixtures;
      return section;
    });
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
    onComplete?.();
  }

  FC.drawingSurfaceControls = {create,edit,list,form,syncMaterial,setSupports,resizeGeometry,read,readAllowances,saveDraft,jointForm,readJoint,findJoint,jointContext,updateJoint,editSections};
})(window);
