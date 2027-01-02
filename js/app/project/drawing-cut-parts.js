(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const fail=(code,message)=>{throw Object.assign(Error(message),{code,quoteValidation:true,title:'Sprawdź materiał z RYSUNKU'});};
  const product=row=>['blat','splashback'].includes(String(row?.materialType||'').toLowerCase());
  const isDrawing=part=>!!part?.drawingSource;
  const blend=kind=>kind==='side-filler'||kind==='top-filler';
  const coveredEdges=Object.freeze({w1:true,w2:true,h1:true,h2:true});

  function dimensions(surface,section,drawing){
    const delta=drawing&&FC.surveyMath?FC.surveyMath.trim(drawing,surface,section):0;
    const horizontal=surface.kind==='countertop'||surface.kind==='led'&&surface.plane!=='vertical';
    const installed=[section.length,horizontal?section.depth:section.height];
    const single=surface.kind==='side-filler'&&section.length===18&&section.stripDepth;
    const angle=blend(surface.kind)&&!single;
    const fastening=angle?(section.baseDepth??55)+5:0, spare=angle?50+delta:0;
    const allowance=section.cutAllowance, nominal=installed.slice();
    if(single)nominal[0]=section.stripDepth;
    if(surface.work?.kitchenFit==='corner'){
      const input=root.document?.getElementById?.('rozK'),scale=root.document?.getElementById?.('rozUnit')?.value==='mm'?1:10;
      const kerf=Number(input?.value)*scale||4;
      nominal[0]=Math.max(200,Math.ceil(3*(section.length+kerf)+20));
    }
    nominal[surface.kind==='side-filler'?0:1]+=fastening+spare;
    nominal[0]+=section.joinAllowance||0;
    const blank=allowance?FC.cutAllowance.blank(...nominal,allowance):nominal;
    if(!fastening&&!single&&delta)blank[1]=Math.max(blank[1],installed[1]+delta);
    if(surface.kind==='countertop'&&drawing){
      const windows=(drawing.obstacles||[]).filter(o=>o.wallId===section.wallId&&o.along<section.along+section.length&&o.along+o.width>section.along);
      if(section.windowReturns){
        for(const r of section.windowReturns)blank[1]=Math.max(blank[1],Math.ceil(section.depth+Math.max(r.left,r.right)+20));
      }else for(const o of windows)if(o.detail?.intoWindow)blank[1]=Math.max(blank[1],FC.surveyMath.windowDepth(o,section.depth).required);
    }
    return {installed,blank,fastening,spare};
  }

  function hoodNotes(room,row){
    return (FC.drawingSurfaces?.hoodCutouts?.(room,row)||[]).map(cut=>{
      const fromLeft=cut.along-row.along,fromFront=row.inset+row.depth-cut.inset-cut.depth;
      return (cut.drawer?'Wcięcie od przodu':'Otwór')+' na okap '+cut.width+' × '+cut.depth+
        ' mm · od lewej '+fromLeft+', od przodu '+fromFront+' mm po docięciu · potwierdź wg szablonu AGD';
    });
  }

  function parts(project,roomIds){
    const result=[];
    for(const roomId of roomIds){
      const room=project?.[roomId];
      const surfaces=room?.drawing2d?.surfaces||[];
      const resolvedById=FC.drawingCountertopJoints.resolveAll(surfaces,room?.drawing2d?.walls);
      for(const surface of surfaces){
        const id=FC.drawingMaterials.reference(surface,room);
        if(!id&&(surface.kind==='countertop'||surface.kind==='led'||FC.drawingSurfaces.isFittingPart(surface.kind)||surface.sections?.some(row=>row.cutAllowance)))
          fail('DRAWING_MATERIAL_REQUIRED',surface.kind==='led'?'Wybierz płytę laminowaną do panelu podszafkowego w RYSUNKU lub w preferencjach pomieszczenia.':'Wybierz materiał formatki w RYSUNKU.');
        if(!id)continue;
        const item=FC.catalogSelectors.findSheetMaterial({materialId:id});
        if(!FC.drawingMaterials.accepts(surface.kind,item)||item.id!==id)
          fail('DRAWING_MATERIAL_REQUIRED','Sprawdź materiał przypisany do blatu lub panelu w RYSUNKU.');
        if(!(Number(item.sheetWidthMm)>0&&Number(item.sheetHeightMm)>0&&Number(item.thicknessMm)>0))
          fail('DRAWING_MATERIAL_FORMAT_REQUIRED','Uzupełnij format zakupu i grubość w cenniku dla '+FC.drawingMaterials.label(item)+'.');
        const countertop=surface.kind==='countertop',drawing=room.drawing2d;
        const resolved=resolvedById.get(surface.id);
        if(!resolved.valid)fail('DRAWING_COUNTERTOP_CUT_INVALID','Sprawdź wymiary połączeń blatu w RYSUNKU.');
        const material=FC.catalogSelectors.findSheetMaterial(item.name)?.id===id?item.name:id;
        const plan=FC.rackPanels?.requireValid(surface,room);
        for(const [index,section] of (plan?.sections||resolved.pieces).entries()){
          const flat=countertop||surface.kind==='led'&&surface.plane!=='vertical';
          const strip=blend(surface.kind)||surface.work?.kitchenFit==='corner';
          const allowance=section.cutAllowance;
          const {blank}=dimensions(surface,section,drawing);
          if(!blank.every(n=>Number.isSafeInteger(n)&&n>0))fail('DRAWING_CUT_ALLOWANCE_INVALID','Sprawdź wymiary formatki z naddatkiem.');
          const source={roomId,surfaceId:surface.id,wallId:section.wallId,index,materialId:id};
          const sourceSig='rysunek|'+JSON.stringify(source);
          if(section.rackPart){
            const side=section.rackPart==='side',long=side?section.depth:section.length;
            const size=side?section.length:section.depth;
            const base={drawingSource:source,sourceSig,qty:1,grainMode:'default',lockRotation:item.hasGrain===true};
            const led=plan.lights.includes(section);
            result.push({...base,material,materialId:id,thicknessMm:item.thicknessMm,w:long,h:Math.max(100,size),
              drawingEdges:{h1:true,h2:true,w2:true},name:'Ociekarka • zaślepka '+(side?'boczna':'tylna • nut 3 × 12 od 10 mm')+
                ' • gotowa '+size+' mm, zapas w formatce'+(led?' • frez LED 16 mm od '+FC.drawingSurfaces.profile(section,surface.work).start+' mm od przodu':'')});
            if(!side){
              const plate=FC.cabinetDrawerRequirements.bottomMaterial(section.rackCabinet,16);
              const row=plate&&FC.catalogSelectors.findSheetMaterial({materialId:plate.materialId});
              if(!row||row.id!==plate.materialId||Number(row.thicknessMm)!==16)
                fail('DRAWING_MATERIAL_REQUIRED','Sprawdź płytę szufladową 16 mm na bazówkę ociekarki.');
              const origin={...source,materialId:row.id};
              result.push({...base,drawingSource:origin,sourceSig:'rysunek|'+JSON.stringify(origin),
                material:row.name,materialId:row.id,thicknessMm:16,w:long,h:100,lockRotation:row.hasGrain===true,
                name:'Ociekarka • bazówka za HDF • frez 3 × 12 od 10 mm • pióro HDF 3 × 20 mm'});
            }
            continue;
          }
          const name=(FC.drawingSurfaces?.names[surface.kind]||(countertop?'Blat':'Panel ścienny'))+' • '+FC.drawingGeometry.wallName(section.wallId,drawing.walls);
          const joint=section.stripDepth?'Pasek przykręcany':section.baseDepth||surface.kind==='top-filler'?
            'L · bazówka '+(section.baseDepth??55)+' mm · frez i nut 3 × 12 od 10 mm · klejone pióro HDF 3 × 20 mm':'';
          const cuts=surface.kind==='led'&&flat?hoodNotes(room,section):[];
          if(surface.kind==='led'&&flat&&surface.work?.lighting?.enabled&&FC.drawingSurfaces?.profile){
            const groove=FC.drawingSurfaces.profile(section,surface.work);
            cuts.push('Frez LED '+groove.width+' mm · od przodu '+groove.start+' mm po docięciu');
          }
          const note=[joint,...cuts,allowance&&FC.cutAllowance.note(allowance,FC.cutAllowance.drawingLabels(flat))].filter(Boolean).join(' • ');
          result.push({material,materialId:id,thicknessMm:item.thicknessMm,name:note?name+' • '+note:name,
            w:blank[0],h:blank[1],qty:1,sourceSig,grainMode:'default',
            drawingSource:source,...(allowance?{cutAllowance:allowance}:{}),
            ...(strip?{drawingEdges:coveredEdges}:surface.kind==='led'?{drawingEdges:flat?coveredEdges:{w2:true}}:{}),
            lockRotation:product(item)&&(countertop||item.hasGrain===true)});
        }
      }
    }
    return result;
  }

  function append(aggregate,project){
    const generated=parts(project,aggregate.selectedRooms||[]);
    if(!generated.length)return aggregate;
    for(const part of generated){
      const key=part.material;
      const group=aggregate.groups[key]||{key,frontParts:[],corpusParts:[],allParts:[],hasFronts:false,sourceMaterials:[],rooms:[]};
      group.corpusParts.push(part);group.hasCorpus=true;group.allParts=group.frontParts.concat(group.corpusParts);
      group.sourceMaterials=[...new Set([...group.sourceMaterials,key])];
      group.rooms=[...new Set([...group.rooms,part.drawingSource.roomId])];
      aggregate.groups[key]=group;aggregate.byMaterial[key]=group.allParts;
    }
    aggregate.materials=Object.keys(aggregate.groups).sort((a,b)=>a.localeCompare(b,'pl'));
    return aggregate;
  }

  const signature=part=>part.sourceSig+'||'+part.grainMode+'||'+part.w+'x'+part.h+(FC.cutAllowance?.key(part.cutAllowance)||'')+
    (part.drawingEdges&&Object.keys(coveredEdges).every(edge=>part.drawingEdges[edge])?'||edges4':part.drawingEdges?'||'+Object.keys(part.drawingEdges).sort().join(','):'');
  const edgeMeters=parts=>parts.reduce((sum,{drawingEdges:e,w,h,qty})=>e?
    sum+((Number(!!e.w1)+Number(!!e.w2))*w+(Number(!!e.h1)+Number(!!e.h2))*h)*qty/1000:sum,0);
  function validate(selected,current,roomIds,scope){
    const expectedParts=parts(current,roomIds).filter(part=>!scope||(scope.includeCorpus&&(scope.kind!=='material'||scope.material===part.material)));
    const expected=new Map(expectedParts.map(part=>[part.sourceSig,part]));
    const found=new Set();
    for(const actual of selected){
      const proof=expected.get(actual.sourceSig);
      if(!proof||found.has(actual.sourceSig)||!Object.keys(proof).every(key=>JSON.stringify(proof[key])===JSON.stringify(actual[key])))
        fail('DRAWING_CUT_SOURCE_CHANGED','Wymiary lub materiał z RYSUNKU się zmieniły. Wygeneruj rozkrój ponownie.');
      found.add(actual.sourceSig);
    }
    if(scope&&found.size!==expected.size)fail('DRAWING_CUT_SCOPE_CHANGED','Zmieniono zakres odcinków z RYSUNKU. Wygeneruj rozkrój ponownie.');
    return true;
  }

  function current(selected){
    if(!selected.length)return true;
    const roomIds=[...new Set(selected.map(part=>part.drawingSource.roomId))];
    const project=FC.roomQuoteSources?.enabled()?FC.projectPcvOverrides.calculationSource(roomIds).projectData:root.projectData;
    return validate(selected,project,roomIds);
  }

  function isFullProduct(material){
    return typeof material==='object'?product(material):product(FC.catalogSelectors?.findSheetMaterial?.(material));
  }
  function useFullFormat(state,material){
    if(!isFullProduct(material))return;
    const format=FC.catalogSelectors.materialFormat(material);
    if(!format)fail('DRAWING_MATERIAL_FORMAT_REQUIRED','Uzupełnij format zakupu w cenniku.');
    const scale=state.unit==='mm'?1:10;
    Object.assign(state,{fullProduct:true,boardW:Math.max(format.width,format.height)/scale,
      boardH:Math.min(format.width,format.height)/scale,edgeTrim:0,heur:'max',
      realHalfQty:0,realHalfBoardW:0,realHalfBoardH:0,stockExactQty:0});
  }
  FC.drawingCutParts={parts,append,signature,validate,current,isDrawing,isFullProduct,useFullFormat,edgeMeters,dimensions};
})(window);
