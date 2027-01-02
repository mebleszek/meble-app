(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  function getValidationApi(){ return (window.FC && window.FC.cabinetModalValidation) || {}; }
  function getSetWizardApi(){ return (window.FC && window.FC.cabinetModalSetWizard) || {}; }
  function validateBottomColor(room,draft,showInfo){
    if(ns.cabinetFrontServices?.complete(draft,showInfo)===false)return false;
    if(draft.subType==='ociekarka'){
      const problem=ns.dishRack.refresh(draft,room);
      if(problem){showInfo?.('Sprawdź ociekarkę',problem);return false;}
    }
    const back=ns.cabinetCutlist?.backGeometry?.(draft,room);
    if(back?.code==='BACK_POSITION_REQUIRED'){
      if(typeof showInfo==='function')showInfo('Wybierz montaż pleców','Plecy 18 mm wymagają wyboru: wewnętrzne albo zewnętrzne.');
      return false;
    }
    const drawers=ns.cabinetDrawerRequirements;
    if(drawers?.needsBottomColor(room,draft)&&!drawers.bottomMaterial(draft)){
      if(typeof showInfo==='function')showInfo('Wybierz kolor płyt szuflad','Dno i tył szuflady systemowej 16 mm oraz dno skrzynkowej 10 mm muszą mieć wybrany kolor: biały albo szary.');
      return false;
    }
    if(ns.cabinetInnerDrawers&&!ns.cabinetInnerDrawers.validate(room,draft,showInfo))return false;
    return true;
  }

  function syncDraftFromCabinetModalFormSafe(draft){
    const api = getValidationApi();
    if(api && typeof api.syncDraftFromCabinetModalFormSafe === 'function') return api.syncDraftFromCabinetModalFormSafe(draft);
    return draft;
  }
  function ensureFrontCountRulesSafe(cab){
    const api = getValidationApi();
    if(api && typeof api.ensureFrontCountRulesSafe === 'function') return api.ensureFrontCountRulesSafe(cab);
    return cab;
  }
  function cleanDrawerTrashSafe(cab){
    try{
      const api = ns.cabinetDrawerRequirements;
      if(api && typeof api.cleanDrawerTrash === 'function') api.cleanDrawerTrash(cab);
    }catch(_){ }
    return cab;
  }

  function validateAventosForDraftSafe(room, draft){
    const api = getValidationApi();
    if(api && typeof api.validateAventosForDraftSafe === 'function') return api.validateAventosForDraftSafe(room, draft);
    return null;
  }
  function applyAventosValidationUISafe(room, draft){
    const api = getValidationApi();
    if(api && typeof api.applyAventosValidationUISafe === 'function') return api.applyAventosValidationUISafe(room, draft);
    return null;
  }

  function cloneSafe(value){
    try{
      if(ns.utils && typeof ns.utils.clone === 'function') return ns.utils.clone(value);
    }catch(_){ }
    try{ return JSON.parse(JSON.stringify(value)); }catch(_){ return value; }
  }

  function persistProjectAndUi(){
    const previousError = ns.storage?.getLastWriteError?.();
    const roomId = uiState.roomType, room = projectData[roomId];
    let next = projectData;
    if(Array.isArray(room?.drawing2d?.placements)){
      const ids = new Set(room.cabinets.map(cabinet=>cabinet.id));
      const placements = room.drawing2d.placements.filter(placement=>ids.has(placement.cabinetId));
      const surfaces = ns.drawingSurfaces?.prune(room.drawing2d,ids) || room.drawing2d;
      const owners=new Set([...ids,...room.sets.map(set=>set.id)]);
      const drawing=ns.cabinetHandles?.prune(surfaces,owners)||surfaces;
      if(drawing!==room.drawing2d || placements.length!==drawing.placements.length){
        next = {...projectData,[roomId]:{...room,drawing2d:{...drawing,placements}}};
      }
    }
    const saved = ns.project.saveConfirmed(next,{draft:!!ns.applicationWrite});
    if(!saved.ok){
      const failure = ns.storage?.getLastWriteError?.();
      if(failure !== previousError && failure?.error) throw failure.error;
      throw Object.assign(Error('Zapis projektu niepotwierdzony'), {code:saved.code || 'LF_APPLICATION_SAVE_UNCONFIRMED'});
    }
    projectData = saved.project;
    if(ns.storage && typeof ns.storage.setJSON === 'function' && typeof STORAGE_KEYS !== 'undefined' && STORAGE_KEYS && STORAGE_KEYS.ui){
      if(!ns.storage.setJSON(STORAGE_KEYS.ui, uiState)) throw ns.storage.getLastWriteError?.()?.error || Error('LF_APPLICATION_SAVE_UNCONFIRMED');
    }
    return projectData;
  }

  function beginCabinetDraft(){
    if(ns.session?.begin() === true) return true;
    if(ns.applicationWrite && ns.session?.lastError?.code){
      throw Object.assign(Error('Sesja edycji niepotwierdzona'), {code:ns.session.lastError.code});
    }
    return false;
  }

  function refreshDerivedFactsSafe(room, cabinet){
    try{
      const api = ns.cabinetDerivedFacts || null;
      if(api && typeof api.ensureCabinetFacts === 'function') api.ensureCabinetFacts(room, cabinet, { recalculate:true });
    }catch(_){ }
    return cabinet;
  }

  function finalizeAddedCabinet(room, draft){
    cleanDrawerTrashSafe(draft);
    const newCab = cloneSafe(draft);
    cleanDrawerTrashSafe(newCab);
    newCab.id = (ns.utils && typeof ns.utils.uid === 'function') ? ns.utils.uid() : ('cab_' + Date.now());
    projectData[room].cabinets.push(newCab);

    uiState.expanded = {};
    uiState.expanded[String(newCab.id)] = true;
    uiState.selectedCabinetId = newCab.id;
    uiState.lastAddedAt = Date.now();
    uiState.lastAddedCabinetId = String(newCab.id);
    uiState.lastAddedCabinetType = String(newCab.type || '');

    if(typeof generateFrontsForCabinet === 'function') generateFrontsForCabinet(room, newCab);
    refreshDerivedFactsSafe(room, newCab);
    return newCab;
  }

  function finalizeEditedCabinet(room, draft, editingId){
    const id = String(editingId || '');
    projectData[room].cabinets = projectData[room].cabinets.map(function(cab){
      if(String(cab && cab.id || '') !== id) return cab;
      const next = Object.assign({}, cloneSafe(draft), { id:id });
      cleanDrawerTrashSafe(next);
      return next;
    });
    const updated = projectData[room].cabinets.find(function(cab){ return String(cab && cab.id || '') === id; });
    if(updated && typeof generateFrontsForCabinet === 'function') generateFrontsForCabinet(room, updated);
    if(updated) refreshDerivedFactsSafe(room, updated);
    return updated;
  }

  function isAddMode(){
    return !!(cabinetModalState && (cabinetModalState.mode === 'add' || !cabinetModalState.editingId));
  }

  function saveRegularCabinetDraft(ctx){
    const showInfo = ctx && ctx.showCabinetInfo;
    const renderCabinetsFn = ctx && ctx.renderCabinets;
    const closeFn = ctx && ctx.closeCabinetModal;
    let draft = ctx && ctx.draft;

    try{
      if(!uiState || !uiState.roomType){
        if(typeof showInfo === 'function') showInfo('Brak pomieszczenia', 'Wybierz pomieszczenie.');
        return false;
      }
      const room = uiState.roomType;

      const inputs=document.querySelectorAll?.('input[data-equipment-depth]')||[];
      const invalidDepth=Array.from(inputs).find(input=>!input.validity.valid);
      if(invalidDepth){invalidDepth.reportValidity();return false;}
      syncDraftFromCabinetModalFormSafe(draft);
      const draftApi = ns.cabinetModalDraft;
      draft=applyHandleDecision(checkSize(draft),ctx.handleDecision);
      if(!ctx.handleDecision && !isAddMode() && draftApi && typeof draftApi.isEditDirty === 'function' && !draftApi.isEditDirty()) return false;
      ensureFrontCountRulesSafe(draft);
      cleanDrawerTrashSafe(draft);

      if(draft.type==='wisząca' && draft.subType==='okap' && draft.details?.hoodVariant==='z_szufladka'){
        const height = Number(draft.details.hoodDrawerHeightCm ?? ns.cabinetAppearance.hoodDrawerDefault);
        if(height!==Math.round(height*10)/10 || height<=0 || height>=Number(draft.height)){
          showInfo?.('Sprawdź wysokość szufladki','Wysokość szufladki musi być dodatnia i mniejsza od wysokości szafki.');
          return false;
        }
        draft.details.hoodDrawerHeightCm=height;
      }

      if(ns.ovenModule?.isModule(draft) && !ns.ovenModule.layout(draft)){
        showInfo?.('Nieprawidłowy moduł piekarnikowy','Wybierz urządzenie i sprawdź, czy podane wysokości mieszczą się w module.');
        return false;
      }

      if((draft.type==='stojąca'||draft.type==='moduł') && draft.subType==='szuflady'){
        const geometry=ns.cabinetCutlist.validateDrawerFit(draft,room);
        if(!geometry.ok){
          if(typeof showInfo==='function') showInfo('Nieprawidłowe fronty szuflad',geometry.message);
          return false;
        }
      }

      const aventos = validateAventosForDraftSafe(room, draft);
      if(aventos && aventos.ok === false){
        if(ns.ovenModule?.isModule(draft)){
          showInfo?.('Sprawdź klapę nad urządzeniami',aventos.msg || 'Sprawdź wymiary frontu i dobór podnośnika.');
          return false;
        }
        applyAventosValidationUISafe(room, draft);
        return false;
      }
      if(ns.ovenModule?.isModule(draft)){
        const zone=ns.cabinetCutlist.ovenShelfZone(draft);
        const back=ns.cabinetCutlist.backGeometry(draft,room);
        if(!zone.ok||(Number(draft.details.shelves)>0&&back.ok&&zone.rearGapMm>=back.usableDepthMm)){
          showInfo?.('Sprawdź półki nad AGD','Podaj liczbę półek mieszczących się nad AGD i wymagany odstęp z instrukcji urządzenia w mm.');
          return false;
        }
      }
      if(!validateBottomColor(room,draft,showInfo))return false;
      for(const group of ns.cabinetDrawerSelection?.capacityGroups(room,draft)||[]){
        if(group.forced)draft.details={...draft.details,[group.key]:group.options[0]};
      }

      if(!beginCabinetDraft()) return false;
      projectData[room] = projectData[room] || { cabinets:[], fronts:[], sets:[], settings:{} };
      projectData[room].cabinets = Array.isArray(projectData[room].cabinets) ? projectData[room].cabinets : [];

      const beforeCount = (projectData[room].cabinets || []).length;
      if(isAddMode()) finalizeAddedCabinet(room, draft);
      else if(!finalizeEditedCabinet(room, draft, cabinetModalState && cabinetModalState.editingId)) return false;
      if(ctx.surfaceDrawing){
        ns.projectExportContract.validateDrawing(ctx.surfaceDrawing,projectData[room].cabinets);
        projectData[room].drawing2d = ctx.surfaceDrawing;
      }

      if(!isAddMode())syncHandleLayout(projectData[room],cabinetModalState.editingId,draft,ctx.handleDecision);
      persistProjectAndUi();

      const afterCount = (projectData[room].cabinets || []).length;
      if(isAddMode() && afterCount <= beforeCount){
        if(typeof showInfo === 'function') showInfo('Nie udało się dodać szafki', 'Wystąpił błąd logiki zapisu.');
        return false;
      }

      const complete = ()=>{
        ns.views?.refreshSessionButtons?.();
        if(typeof renderCabinetsFn === 'function') renderCabinetsFn();
        if(typeof closeFn === 'function') closeFn();
      };
      if(ns.applicationWrite) ns.applicationWrite.afterCommit(complete);
      else complete();
      return true;
    }catch(err){
      if(ns.applicationWrite) throw err;
      try{ console.error('Błąd zapisu szafki:', err); }catch(_){ }
      if(typeof showInfo === 'function') showInfo('Błąd podczas zapisu', 'Sprawdź konsolę. Modal pozostaje otwarty.');
      return false;
    }
  }

  function handleTopSaveClick(e, ctx){
    if(e){
      try{ e.preventDefault(); }catch(_){ }
      try{ e.stopPropagation(); }catch(_){ }
    }

    try{
      const setApi = getSetWizardApi();
      const inSetMode = !!(setApi && typeof setApi.isSetModeActive === 'function' && setApi.isSetModeActive());
      if(inSetMode){
        return setApi.saveSetDraft(ctx.handleDecision);
      }
      return saveRegularCabinetDraft(ctx);
    } finally {
      try{ if(e && e.target && typeof e.target.blur === 'function') e.target.blur(); }catch(_){ }
    }
  }

  function directionField(draft,roomId){
    const select=document.getElementById('cmHandleOrientation');
    if(!select)return;
    const H=ns.cabinetHandles, cover=H?.openingCabinet(draft);
    const show=!!H?.series(cover?.openingSystem)&&!ns.cabinetFronts.isOpenStandard(draft)
      && !['szuflady','uchylne','barkowa'].includes(cover.subType)
      && !(draft.subType==='lodowkowa'&&draft.details?.fridgeOption==='wolnostojaca')
      && !(draft.subType==='dolna_podblatowa'&&['szuflady','brak'].includes(draft.details?.podFrontMode));
    if(select.parentElement)select.parentElement.style.display=show?'':'none';
    if(!show)return;
    if(cabinetModalState.mode==='edit'&&!cabinetModalState.initialComparableDraft){
      const orientation=H.get(projectData[roomId],draft).orientation;
      if(orientation)draft.handleOrientation=orientation;
    }
    select.value=draft.handleOrientation||'horizontal';
    select.onchange=()=>{
      draft.handleOrientation=select.value;
      delete draft.handleFitSku;
      ns.cabinetModal?.renderCabinetModal?.();
    };
  }

  function reviewHandles(cab,room,set){
    const H=ns.cabinetHandles;
    if(!H?.reviewDraft||!ns.cabinetFronts?.previewFrontsForCabinet||!ns.cabinetAppearance)return null;
    if(!set&&!H.series(H.openingCabinet(cab).openingSystem)&&Number(cab.frontCount)!==2)return null;
    try{return H.reviewDraft(room,cab,cab.handleOrientation,set);}
    catch(error){
      if(error.code==='INVALID_DRAWER_FRONT_GEOMETRY')return null; // Existing drawer form gives the precise error on Save.
      throw error;
    }
  }

  async function askHandles(review){
    const options=review.options.concat({value:'back',label:'Wróć do edycji'});
    const selected=await ns.cabinetChoiceLaunchers.choose({title:review.title,options});
    return review.options.find(option=>option.value===selected)||null;
  }

  function applyHandleDecision(cab,decision){
    if(!decision)return cab;
    const next={...cab,...decision.changes};
    if(next.frontService&&next.frontCount!==cab.frontCount){
      next.frontService={...next.frontService};
      delete next.frontService.sides;
    }
    if(decision.changes.openingSystem||decision.changes.handleOrientation||decision.changes.frontCount||decision.reset)delete next.handleFitSku;
    return next;
  }

  // The drawing can hold a manual direction and separate per-door corrections.
  // Change only this owner and discard overrides only after explicit consent.
  function syncHandleLayout(room,owner,cab,decision){
    const saved=room.drawing2d?.handleLayouts?.[owner];
    if(!saved)return;
    const layout={...saved};
    if(decision?.reset)delete layout.overrides;
    if(layout.orientation&&cab.handleOrientation)layout.orientation=cab.handleOrientation;
    if(!decision?.reset&&saved.orientation===layout.orientation)return;
    room.drawing2d={...room.drawing2d,handleLayouts:{...room.drawing2d.handleLayouts,[owner]:layout}};
  }

  function checkSize(draft){
    const was=cabinetModalState.initialDraft;
    if(!draft.handleFitSku||!was||!['width','height','frontCount','subType'].some(k=>draft[k]!==was[k]))return draft;
    const updated={...draft};
    delete updated.handleFitSku;
    return updated;
  }

  function checkDraft(roomId,ctx){
    const room=projectData[roomId], draft=ctx.draft;
    const set=getSetWizardApi().isSetModeActive?.()?ns.cabinetModalSetMaterials?.handleDraft?.(roomId):null;
    if(!set&&!draft)return null;
    const cab=set?.cab||{...draft,details:{...draft.details}};
    if(!set)ensureFrontCountRulesSafe(cab);
    const review=reviewHandles(set?cab:checkSize(cab),room,set);
    if(!review)return null;
    const baseline=JSON.stringify(set||draft),roomBefore=JSON.stringify(room),project=ns.projectStore?.getCurrentProjectId();
    const current=()=>uiState.roomType===roomId&&JSON.stringify(projectData[roomId])===roomBefore&&project===ns.projectStore?.getCurrentProjectId()
      && (set?JSON.stringify(ns.cabinetModalSetMaterials.handleDraft(roomId))===baseline:
        cabinetModalState.draft===draft&&JSON.stringify(draft)===baseline);
    return {review,current};
  }

  function bindTopSaveButton(ctx){
    const btn = document.getElementById('cabinetModalSave');
    if(!btn) return null;
    btn.onclick = async function(e){
      e.preventDefault();
      e.stopPropagation();
      if(btn.disabled) return false;
      const cancel = document.getElementById('cabinetModalCancel');
      const cancelDisabled = cancel?.disabled;
      btn.disabled = true;
      if(cancel) cancel.disabled = true;
      try{
        let preview, surfaceDrawing;
        if(getSetWizardApi().isSetModeActive?.()){
          const spec=ns.cabinetModalSetMaterials?.getSpec?.();
          if(spec?.backMaterial==='18 mm pod kolor korpusu'&&!['internal','external'].includes(spec.backPosition)){ctx.showCabinetInfo?.('Wybierz montaż pleców','Plecy 18 mm wymagają wyboru: wewnętrzne albo zewnętrzne.');return false;}
        }else if(ctx?.draft){
          syncDraftFromCabinetModalFormSafe(ctx.draft);
          if(!validateBottomColor(uiState.roomType,ctx.draft,ctx.showCabinetInfo))return false;
          preview = cabinetSurfaceChange(ctx.draft);
          if(preview){
            const adapt = await ns.drawingSurfaces.ask(preview.changes,preview.drawing.walls);
            if(document.getElementById('cabinetModal')?.style.display==='flex'){
              document.documentElement.classList.add('modal-lock');
              document.body.classList.add('modal-lock');
            }
            if(!preview.current()) return false;
            if(adapt) surfaceDrawing = ns.drawingSurfaces.apply(preview.drawing,preview.changes);
          }
        }
        const check=checkDraft(uiState.roomType,ctx);
        const handleDecision=check?await askHandles(check.review):null;
        if(check&&(!handleDecision||!check.current()))return false;
        const save=event=>(!preview||preview.current())&&(!check||check.current())&&handleTopSaveClick(event,{...ctx,surfaceDrawing,handleDecision});
        return await (ns.applicationWrite ? ns.applicationWrite.draftHandler(save)(e) : save(e));
      }finally{
        btn.disabled = false;
        if(cancel) cancel.disabled = cancelDisabled;
      }
    };
    return btn;
  }

  function cabinetSurfaceChange(draft){
    const roomId = uiState.roomType, before = projectData[roomId], model = ns.drawingSurfaces;
    if(isAddMode() || !model || !before?.drawing2d?.surfaces?.length) return null;
    const id = cabinetModalState.editingId;
    const cabinets = before.cabinets.map(row=>row.id===id ? {...draft,id} : row);
    const changes = model.changes(before,{...before,cabinets},[id]);
    if(!changes.length) return null;
    const baseline = JSON.stringify(before), project = ns.projectStore?.getCurrentProjectId();
    return {drawing:before.drawing2d,changes,current:()=>uiState.roomType===roomId && ns.projectStore?.getCurrentProjectId()===project
      && cabinetModalState.editingId===id && cabinetModalState.draft===draft && JSON.stringify(projectData[roomId])===baseline};
  }

  ns.cabinetModalFinalize = {
    persistProjectAndUi,
    beginCabinetDraft,
    refreshDerivedFactsSafe,
    finalizeAddedCabinet,
    finalizeEditedCabinet,
    isAddMode,
    saveRegularCabinetDraft,
    handleTopSaveClick,
    bindTopSaveButton,directionField,applyHandleDecision,syncHandleLayout,
    needsHandleRepair(cab,roomId){
      return !!(cab&&ns.cabinetHandles?.series(ns.cabinetHandles.openingCabinet(cab).openingSystem)
        &&reviewHandles(cab,projectData[roomId])?.issue);
    },
    confirmSet(save){
      const check=checkDraft(uiState.roomType,{});
      if(!check)return save();
      return askHandles(check.review).then(choice=>!!choice&&check.current()&&save(choice));
    },
  };
})();
