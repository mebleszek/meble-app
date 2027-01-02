// js/app/cabinet/cabinet-modal-set-materials.js
// Unified material fields for cabinet set wizard: body, backs, opening.

(function(){
  'use strict';
  const ns = (window.FC = window.FC || {});

  function getFieldsApi(){ return (window.FC && window.FC.cabinetModalFields) || {}; }

  function text(value){ return String(value == null ? '' : value).trim(); }

  function populateBodyColorsTo(selectEl, selected){
    const api = getFieldsApi();
    if(api && typeof api.populateBodyColorsTo === 'function') return api.populateBodyColorsTo(selectEl, selected);
    return null;
  }

  function populateOpeningOptionsTo(selectEl, typeVal, selected){
    const api = getFieldsApi();
    if(api && typeof api.populateOpeningOptionsTo === 'function') return api.populateOpeningOptionsTo(selectEl, typeVal, selected);
    return null;
  }

  function populateBackOptionsTo(selectEl, selected){
    if(!selectEl) return;
    const options = ['HDF 3mm biała', '18 mm pod kolor korpusu', 'Brak'];
    selectEl.innerHTML = '';
    options.forEach(function(value){
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value === '18 mm pod kolor korpusu' ? '18 mm pod kolor' : (value === 'Brak' ? 'Brak pleców' : value);
      if(text(selected) === value) opt.selected = true;
      selectEl.appendChild(opt);
    });
    if(selected && String(selectEl.value || '') !== String(selected)){
      const opt = document.createElement('option');
      opt.value = text(selected);
      opt.textContent = text(selected);
      opt.selected = true;
      selectEl.appendChild(opt);
    }
  }

  function populateSelectors(defaults){
    const base = defaults && typeof defaults === 'object' ? defaults : {};
    const bodySel = document.getElementById('setBodyColor');
    const backSel = document.getElementById('setBackMaterial');
    const openingSel = document.getElementById('setOpeningSystem');

    populateBodyColorsTo(bodySel, base.bodyColor || '');
    if(bodySel && base.bodyColor) bodySel.value = base.bodyColor;
    if(bodySel && !bodySel.value && bodySel.options && bodySel.options.length) bodySel.value = String(bodySel.options[0].value || '');

    populateBackOptionsTo(backSel, base.backMaterial || 'HDF 3mm biała');
    if(backSel && base.backMaterial) backSel.value = base.backMaterial;
    const position=document.getElementById('setBackPosition'),wrap=document.getElementById('setBackPositionWrap');
    if(position)position.value=base.backPosition||'';
    const refreshBackPosition=()=>{
      const raw=text(backSel&&backSel.value),row=ns.catalogSelectors?.findSheetMaterial?.(raw);
      if(wrap)wrap.style.display=raw==='18 mm pod kolor korpusu'||row?.materialType==='laminat'&&Number(row.thicknessMm||18)===18?'':'none';
      ns.cabinetChoiceLaunchers?.refreshCabinetChoices?.(document.getElementById('cabinetModal'));
    };
    if(backSel)backSel.onchange=refreshBackPosition;refreshBackPosition();

    populateOpeningOptionsTo(openingSel, 'stojąca', base.openingSystem || 'uchwyt klienta');
    if(openingSel && base.openingSystem) openingSel.value = base.openingSystem;
    const axis=document.getElementById('setHandleOrientation');
    if(axis){
      axis.value=base.handleOrientation||'horizontal';
      axis.onchange=()=>ns.cabinetChoiceLaunchers?.refreshCabinetChoices?.(document.getElementById('cabinetModal'));
      if(openingSel)openingSel.onchange=refreshOrientation;
      refreshOrientation();
    }
  }

  function refreshOrientation(){
    const axis=document.getElementById('setHandleOrientation');
    if(axis?.parentElement)axis.parentElement.style.display=ns.cabinetHandles?.series(document.getElementById('setOpeningSystem')?.value)?'':'none';
  }

  function handleDraft(roomId){
    const params=ns.cabinetModalSetWizard.getSetParamsFromUI(cabinetModalState.setPreset);
    if(!params)return null;
    const id=cabinetModalState.setEditId, room=projectData[roomId];
    const spec=getSpec(), previous=room.sets?.find(s=>s.id===id);
    const cab={id,setId:id,subType:'standardowa',type:'stojąca',details:{},
      openingSystem:spec.openingSystem,handleOrientation:spec.handleOrientation,
      frontCount:Number(document.getElementById('setFrontCount')?.value||1),
      width:params.w||params.w1+params.w2,height:params.hB};
    if(previous?.handleFitSku&&previous.openingSystem===cab.openingSystem&&previous.frontCount===cab.frontCount
      && previous.handleOrientation===cab.handleOrientation&&['w','w1','w2','hB','hM','hTop','presetId'].every(k=>previous.params?.[k]===params[k])){
      cab.handleFitSku=previous.handleFitSku;
    }
    return {cab,params};
  }

  function getSpec(defaults){
    const base = defaults && typeof defaults === 'object' ? defaults : {};
    const bodySel = document.getElementById('setBodyColor');
    const backSel = document.getElementById('setBackMaterial');
    const openingSel = document.getElementById('setOpeningSystem');
    return {
      bodyColor: text((bodySel && bodySel.value) || base.bodyColor || ''),
      backMaterial: text((backSel && backSel.value) || base.backMaterial || 'HDF 3mm biała'),
      ...(text(document.getElementById('setBackPosition')?.value)?{backPosition:text(document.getElementById('setBackPosition').value)}:{}),
      ...(['horizontal','vertical'].includes(document.getElementById('setHandleOrientation')?.value)?
        {handleOrientation:document.getElementById('setHandleOrientation').value}:{}),
      openingSystem: text((openingSel && openingSel.value) || base.openingSystem || 'uchwyt klienta')
    };
  }

  ns.cabinetModalSetMaterials = {
    populateSelectors,handleDraft,refreshOrientation,
    getSpec,
    populateBackOptionsTo
  };
})();
