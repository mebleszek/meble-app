(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const fail=(code,message)=>{throw Object.assign(Error(message),{code,quoteValidation:true,title:'Sprawdź materiał z RYSUNKU'});};
  const product=row=>['blat','splashback'].includes(String(row?.materialType||'').toLowerCase());
  const isDrawing=part=>!!part?.drawingSource;

  function parts(project,roomIds){
    const result=[];
    for(const roomId of roomIds){
      const room=project?.[roomId];
      for(const surface of room?.drawing2d?.surfaces||[]){
        const id=FC.drawingMaterials.reference(surface,room);
        if(!id&&surface.kind==='countertop')fail('DRAWING_MATERIAL_REQUIRED','Wybierz materiał blatu w RYSUNKU, WYWIADZIE lub ustawieniach programu.');
        if(!id)continue;
        const item=FC.catalogSelectors.findSheetMaterial({materialId:id});
        if(!FC.drawingMaterials.accepts(surface.kind,item)||item.id!==id)
          fail('DRAWING_MATERIAL_REQUIRED','Sprawdź materiał przypisany do blatu lub panelu w RYSUNKU.');
        if(!(Number(item.sheetWidthMm)>0&&Number(item.sheetHeightMm)>0&&Number(item.thicknessMm)>0))
          fail('DRAWING_MATERIAL_FORMAT_REQUIRED','Uzupełnij format zakupu i grubość w cenniku dla '+FC.drawingMaterials.label(item)+'.');
        const countertop=surface.kind==='countertop',drawing=room.drawing2d;
        const resolved=FC.drawingCountertopJoints.resolve(surface,drawing.walls);
        if(!resolved.valid)fail('DRAWING_COUNTERTOP_CUT_INVALID','Sprawdź wymiary połączeń blatu w RYSUNKU.');
        const material=FC.catalogSelectors.findSheetMaterial(item.name)?.id===id?item.name:id;
        for(const [index,section] of resolved.pieces.entries()){
          const dimensions=[section.length,countertop?section.depth:section.height];
          const source={roomId,surfaceId:surface.id,wallId:section.wallId,index,materialId:id};
          const sourceSig='rysunek|'+JSON.stringify(source);
          result.push({material,materialId:id,thicknessMm:item.thicknessMm,name:(countertop?'Blat':'Panel ścienny')+' • '+FC.drawingGeometry.wallName(section.wallId,drawing.walls),
            w:dimensions[0],h:dimensions[1],qty:1,sourceSig,grainMode:'default',
            drawingSource:source,lockRotation:product(item)&&(countertop||item.hasGrain===true)});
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

  const signature=part=>part.sourceSig+'||'+part.grainMode+'||'+part.w+'x'+part.h;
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
  FC.drawingCutParts={parts,append,signature,validate,current,isDrawing,isFullProduct,useFullFormat};
})(window);
