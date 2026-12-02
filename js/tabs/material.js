// js/tabs/material.js
// Zakładka MATERIAŁ — rozpiska elementów.

(function(){
  'use strict';
  window.FC = window.FC || {};
  window.FC.tabsMaterial = window.FC.tabsMaterial || {};
  const FC = window.FC;

  function fallbackFmtCm(value){
    const n = Number(value);
    if(!Number.isFinite(n)) return '0';
    const s = (Math.round(n * 10) / 10).toFixed(1);
    return s.endsWith('.0') ? s.slice(0, -2) : s;
  }


  function materialPartQty(part){
    const a = Number(part && part.a) || 0;
    const b = Number(part && part.b) || 0;
    const qty = Math.max(0, Math.round(Number(part && part.qty) || 0));
    return a > 0 && b > 0 ? qty : 0;
  }
  function materialPartCount(parts){
    return (Array.isArray(parts) ? parts : []).reduce((sum, part)=> sum + materialPartQty(part), 0);
  }


  function getMaterialModel(room){
    const dataApi = window.FC && window.FC.materialTabData;
    const policy=window.FC.projectPcvGuard.read({roomId:room});
    if(!policy.ok)throw Object.assign(new Error('Nie można potwierdzić PCV projektu: '+policy.code),policy);
    const edgeApi = policy.mode!=='project' && window.FC && window.FC.materialEdgeStore && typeof window.FC.materialEdgeStore.createEdgeStore === 'function'
      ? window.FC.materialEdgeStore.createEdgeStore()
      : null;
    if(dataApi && typeof dataApi.collectRoomMaterials === 'function'){
      const model=dataApi.collectRoomMaterials(room,Object.assign({edgeApi},policy.options));
      if(model.pcvMode==='project'){
        model.cabinetRows.forEach(entry=>{entry.parts=entry.parts.flatMap(part=>{
          if(!part.effectivePcv)return [part];
          let skip=0;
          return part.effectivePcv.contributions.map(contribution=>{
            const row=FC.projectPcvResolver.withQuantity(Object.assign({},part,{qty:contribution.qty}),{skip});skip+=contribution.qty;
            return row;
          });
        });});
      }
      model.policy=policy;return model;
    }
    const common = (window.FC && window.FC.materialCommon) || {};
    const hw = (window.FC && window.FC.frontHardware) || {};
    const cabinets = ((typeof projectData !== 'undefined') && projectData && projectData[room] && Array.isArray(projectData[room].cabinets)) ? projectData[room].cabinets : [];
    const getCabinetCutListFn = (typeof getCabinetCutList === 'function') ? getCabinetCutList : function(){ return []; };
    const totalsFromPartsFn = (typeof totalsFromParts === 'function') ? totalsFromParts : ((typeof common.totalsFromParts === 'function') ? common.totalsFromParts : function(){ return {}; });
    const mergeTotalsFn = (typeof mergeTotals === 'function') ? mergeTotals : ((typeof common.mergeTotals === 'function') ? common.mergeTotals : function(dst, src){ Object.keys(src || {}).forEach((k)=>{ dst[k] = (Number(dst[k]) || 0) + (Number(src[k]) || 0); }); return dst; });
    const renderTotalsFn = (typeof renderTotals === 'function') ? renderTotals : ((typeof common.renderTotals === 'function') ? common.renderTotals : function(container){ if(container) container.innerHTML = ''; });
    const getAssemblyRuleTextFn = (typeof getCabinetAssemblyRuleText === 'function') ? getCabinetAssemblyRuleText : ((typeof common.getCabinetAssemblyRuleText === 'function') ? common.getCabinetAssemblyRuleText : function(){ return 'Skręcanie: —'; });
    const projectTotals = {};
    const cabinetRows = cabinets.map((cabinet, index)=>{
      const parts = getCabinetCutListFn(cabinet, room) || [];
      const totals = totalsFromPartsFn(parts);
      mergeTotalsFn(projectTotals, totals);
      return { cabinet, index, badge: cabinet && cabinet.setId && typeof cabinet.setNumber === 'number' ? `<span class="badge">Zestaw ${cabinet.setNumber}</span>` : '', parts, totals, edgeMeters:0 };
    });
    return {
      room,
      cabinets,
      cabinetRows,
      projectTotals,
      projectEdgeMeters:0,
      projectEdgeMetersByMode:{ body:0, front:0, total:0 },
      edgeApi,
      fmtCm:fallbackFmtCm,
      deps:{
        renderTotalsFn,
        totalsFromPartsFn,
        getAssemblyRuleTextFn,
        handleWeightKg: (typeof window.FC_HANDLE_WEIGHT_KG !== 'undefined') ? window.FC_HANDLE_WEIGHT_KG : (Number(hw.FC_HANDLE_WEIGHT_KG) || 0),
        frontWeights: (window.FC_FRONT_WEIGHT_KG_M2 && typeof window.FC_FRONT_WEIGHT_KG_M2 === 'object') ? window.FC_FRONT_WEIGHT_KG_M2 : (hw.FC_FRONT_WEIGHT_KG_M2 || { laminat:0, akryl:0, lakier:0 }),
      },
    };
  }

  function projectRecordFingerprint(record){
    // The capture-phase autosave also runs for Options/accordion clicks. A
    // confirmed no-op save changes updatedAt without changing the rendered
    // data. Keep every other field (including owners, geometry and metadata)
    // in the conflict witness; native PCV saves still use their fresh record.
    const comparable=Object.assign({},record);
    delete comparable.updatedAt;
    return JSON.stringify(comparable);
  }

  function renderMaterialsTab(listEl, room){
    let model;
    try{model=getMaterialModel(room);}catch(error){listEl.innerHTML='';listEl.textContent='Nie można wyświetlić PCV. '+error.message+' '+String(error.code||'');return false;}
    const projectMode=model.pcvMode==='project';
    const renderedRecord=projectMode?projectRecordFingerprint(model.policy && model.policy.record):null;
    const cabinets = model.cabinets || [];
    const cabinetRows = model.cabinetRows || [];
    const deps = model.deps || {};
    const fmtCm = typeof model.fmtCm === 'function' ? model.fmtCm : fallbackFmtCm;
    const edgeApi = model.edgeApi || null;
    const renderTotalsFn = typeof deps.renderTotalsFn === 'function' ? deps.renderTotalsFn : function(container){ if(container) container.innerHTML = ''; };
    const totalsFromPartsFn = typeof deps.totalsFromPartsFn === 'function' ? deps.totalsFromPartsFn : function(){ return {}; };
    const getAssemblyRuleTextFn = typeof deps.getAssemblyRuleTextFn === 'function' ? deps.getAssemblyRuleTextFn : function(){ return 'Skręcanie: —'; };
    const handleWeightKg = Number(deps.handleWeightKg) || 0;
    const frontWeights = deps.frontWeights || { laminat:0, akryl:0, lakier:0 };

    const top = document.createElement('div');
    top.className = 'card';
    top.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <h3 style="margin:0">Materiały — rozpiska mebli</h3>
        <button type="button" class="btn btn-primary material-recalculate-project-btn">Przelicz projekt</button>
  </div>
      <p class="muted" style="margin:6px 0 0">
        Poniżej jest rozpisany każdy dodany mebel (korpus). Wymiary są liczone "na czysto" z założeniem płyty 18&nbsp;mm.
        Nie uwzględnia to oklein, wpustów pod plecy ani luzów technologicznych.
      </p>

      <div class="hr"></div>
      <div class="muted xs" style="line-height:1.55">
        <div><strong>Zasady skręcania:</strong></div>
        <div>• Wiszące: wieniec górny i dolny między boki.</div>
        <div>• Modułowe: jak wiszące.</div>
        <div>• Stojące: wieniec dolny pod boki (boki niższe o ${FC_BOARD_THICKNESS_CM} cm); trawersy górne: głębokość ${FC_TOP_TRAVERSE_DEPTH_CM} cm.</div>
      </div>

      <div class="hr"></div>
      <div>
        <div class="muted xs" style="font-weight:900; margin-bottom:6px">Suma m² materiałów — cały projekt</div>
        <div id="projectMatTotals"></div>
        <div class="hr"></div>
        <div class="muted xs" style="font-weight:900; margin-bottom:6px">Okleiny — suma mb</div>
        <div id="projectEdgeTotals" class="muted xs"></div>
        <div class="muted xs" style="margin-top:8px;line-height:1.45">
          <div><strong>Założenia do obliczeń zawiasów/podnośników (waga frontów):</strong></div>
          <div>• Laminat 18&nbsp;mm: <span id="wLam"></span> kg/m²</div>
          <div>• Akryl (MDF 18&nbsp;mm): <span id="wAkr"></span> kg/m²</div>
          <div>• Lakier (MDF 18&nbsp;mm): <span id="wLak"></span> kg/m²</div>
          <div>• Uchwyt (zawiasy): ${handleWeightKg} kg / front; (podnośniki klap): ${handleWeightKg*2} kg / klapa</div>
          <div style="font-size:12px;color:#5b6b7c;margin-top:6px">Uchwyty doliczane tylko gdy wybrany system z uchwytem (TIP-ON/podchwyt = 0 kg).</div>
        </div>
      </div>
    `;
    listEl.appendChild(top);
    if(FC.projectPcvPolicy){
      const policyLine=document.createElement('div');policyLine.className='muted xs';
      policyLine.textContent=projectMode?'PCV: ustawienia tego projektu. Słoje pozostają ustawieniem globalnym.':'PCV: dotychczasowe ustawienia globalne.';top.appendChild(policyLine);
    }
    const recalcBtn = top.querySelector('.material-recalculate-project-btn');
    if(recalcBtn){
      recalcBtn.addEventListener('click', (event)=>{
        try{ event.preventDefault(); event.stopPropagation(); }catch(_){ }
        try{
          if(window.FC && FC.projectRecalculator && typeof FC.projectRecalculator.recalculateAndNotify === 'function') FC.projectRecalculator.recalculateAndNotify({ refresh:true });
        }catch(error){
          try{ FC.infoBox && FC.infoBox.open && FC.infoBox.open({ title:'Nie udało się przeliczyć', message:String(error && error.message || error || 'Błąd') }); }catch(_){ }
        }
      });
    }

    const projTotalsEl = top.querySelector('#projectMatTotals');
    if(projTotalsEl) renderTotalsFn(projTotalsEl, model.projectTotals || {});

    const projEdgeEl = top.querySelector('#projectEdgeTotals');
    if(projEdgeEl){
      const split = model.projectEdgeMetersByMode || {};
      const body = Number(split.body) || 0;
      const front = Number(split.front) || 0;
      const total = Number(model.projectEdgeMeters) || Number(split.total) || (body + front);
      projEdgeEl.textContent = `Razem: ${total.toFixed(projectMode?3:2)} mb • pod kolor płyty: ${body.toFixed(projectMode?3:2)} mb • pod kolor frontów: ${front.toFixed(projectMode?3:2)} mb`;
    }

    const wLamEl = top.querySelector('#wLam');
    const wAkrEl = top.querySelector('#wAkr');
    const wLakEl = top.querySelector('#wLak');
    if(wLamEl) wLamEl.textContent = String(frontWeights.laminat);
    if(wAkrEl) wAkrEl.textContent = String(frontWeights.akryl);
    if(wLakEl) wLakEl.textContent = String(frontWeights.lakier);

    if(!cabinets.length){
      const empty = document.createElement('div');
      empty.className = 'build-card';
      empty.innerHTML = '<h3>Brak mebli</h3><p class="muted">Dodaj szafki, żeby pojawiła się rozpiska materiałów.</p>';
      listEl.appendChild(empty);
      return;
    }

    cabinetRows.forEach((entry) => {
      const cab = entry.cabinet || {};
      const idx = Number(entry.index) || 0;
      const card = document.createElement('div');
      card.className = 'card material-cabinet-accordion wywiad-room-accordion';
      card.setAttribute('data-cabinet-id', String(cab.id || ''));
      card.id = `mat-${cab.id}`;

      const head = document.createElement('div');
      head.className = 'mat-cab-head wywiad-room-accordion__summary';
      head.style.display = 'flex';
      head.style.justifyContent = 'space-between';
      head.style.alignItems = 'baseline';
      head.style.gap = '12px';
      head.style.flexWrap = 'wrap';
      head.innerHTML = `
        <div class="material-cabinet-accordion__title">
          <div class="material-cabinet-accordion__name">#${idx+1} • ${cab.type || ''} • ${cab.subType || ''} ${entry.badge || ''}</div>
          <div class="muted xs material-cabinet-accordion__meta">${cab.width} × ${cab.height} × ${cab.depth} • korpus: ${cab.bodyColor || ''} • plecy: ${cab.backMaterial || ''}</div>
          <div class="muted xs mat-assembly material-cabinet-accordion__assembly">${getAssemblyRuleTextFn(cab)}</div>
        </div>
        <div class="mat-head-right material-cabinet-accordion__actions">
          <button class="btn" type="button" data-act="editCab" data-cab="${cab.id}">Edytuj</button>
          <button class="btn" type="button" data-act="jumpCab" data-cab="${cab.id}">← Szafka</button>
        </div>
        <span class="wywiad-room-accordion__chevron" aria-hidden="true"></span>
      `;
      card.appendChild(head);

      const isOpen = String(uiState.matExpandedId || '') === String(cab.id);
      if(isOpen){ card.classList.add('selected'); card.classList.add('is-open'); }

      head.style.cursor = 'pointer';
      head.addEventListener('click', (e) => {
        if(e && e.target && e.target.closest && e.target.closest('button')) return;
        const nowOpen = String(uiState.matExpandedId || '') === String(cab.id);

        const applyAndRender = (animateAfterOpen) => {
          if(!nowOpen){
            try{ if(window.FC && window.FC.accordionBehavior) window.FC.accordionBehavior.closeInGroup(card); }catch(_){ }
          }
          uiState.matExpandedId = nowOpen ? null : String(cab.id);
          FC.storage.setJSON(STORAGE_KEYS.ui, uiState);
          renderCabinets();
          if(!nowOpen){
            try{
              const node = document.getElementById(`mat-${cab.id}`);
              if(node && animateAfterOpen && window.FC && window.FC.accordionBehavior) window.FC.accordionBehavior.animateRenderedOpen(node, { passes:[80, 520, 720] });
              else if(node && window.FC && window.FC.accordionBehavior) window.FC.accordionBehavior.scrollIntoView(node, { passes:[80, 520, 720] });
              else setTimeout(()=> node?.scrollIntoView({ block:'start', behavior:'smooth' }), 80);
            }catch(_){ }
          }
        };

        if(nowOpen && window.FC && window.FC.accordionBehavior){
          try{
            window.FC.accordionBehavior.animateClose(card, { after:()=> applyAndRender(false) });
            return;
          }catch(_){ }
        }
        applyAndRender(!nowOpen);
      });

      const editCabBtn = head.querySelector('[data-act="editCab"]');
      if(editCabBtn){
        editCabBtn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          openCabinetModalForEdit(editCabBtn.getAttribute('data-cab'));
        });
      }

      const jumpCabBtn = head.querySelector('[data-act="jumpCab"]');
      if(jumpCabBtn){
        jumpCabBtn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          jumpToCabinetFromMaterials(jumpCabBtn.getAttribute('data-cab'));
        });
      }

      if(!isOpen){
        listEl.appendChild(card);
        return;
      }

      const materialAccordionBody = document.createElement('div');
      materialAccordionBody.className = 'wywiad-room-accordion__body material-cabinet-accordion__body';
      card.appendChild(materialAccordionBody);

      const parts = entry.parts || [];
      const cabEdgeMeters = Number(entry.edgeMeters) || 0;
      const cabEdgeSplit = entry.edgeMetersByMode || {};
      const cabEdgeModeLabel = edgeApi && typeof edgeApi.pcvModeLabel === 'function' ? edgeApi.pcvModeLabel(cab && cab.bodyPcvMode) : ((cab && cab.bodyPcvMode) === 'front' ? 'pod kolor frontów' : 'pod kolor płyty');

      const cabTotalsBox = document.createElement('div');
      cabTotalsBox.style.marginTop = '10px';
      cabTotalsBox.style.paddingTop = '10px';
      cabTotalsBox.style.borderTop = '1px solid #eef6fb';
      cabTotalsBox.innerHTML = `<div class="muted xs" style="font-weight:900; margin-bottom:6px">Suma m² materiałów — ta szafka</div>`;
      const cabTotalsEl = document.createElement('div');
      cabTotalsBox.appendChild(cabTotalsEl);
      materialAccordionBody.appendChild(cabTotalsBox);
      renderTotalsFn(cabTotalsEl, entry.totals || totalsFromPartsFn(parts));

      const cabEdgeBox = document.createElement('div');
      cabEdgeBox.className = 'muted xs';
      cabEdgeBox.style.marginTop = '6px';
      const partCount = materialPartCount(parts);
      cabEdgeBox.textContent = `Formatki: ${partCount} szt. • Okleina: ${cabEdgeMeters.toFixed(projectMode?3:2)} mb • PCV korpusu: ${cabEdgeModeLabel}`;
      cabTotalsBox.appendChild(cabEdgeBox);

      const table = document.createElement('div');
      table.style.marginTop = '12px';
      table.style.border = '1px solid #eef6fb';
      table.style.borderRadius = '12px';
      table.style.overflow = 'hidden';

      const tHead = document.createElement('div');
      tHead.className = 'front-row';
      tHead.style.background = '#f8fbff';
      tHead.innerHTML = `
        <div style="font-weight:900">Element</div>
        <div class="front-meta">Ilość</div>
        <div class="front-meta">Wymiar (cm)</div>
        <div class="front-meta">Materiał</div>
        <div class="front-meta">Okleina / opcje</div>
      `;
      tHead.style.display = 'grid';
      tHead.style.gridTemplateColumns = '1.15fr 0.35fr 0.70fr 0.90fr 1.30fr';
      tHead.style.gap = '10px';
      table.appendChild(tHead);

      let lastGroup = '';
      parts.forEach(p => {
        const group = String(p && p.group || '').trim();
        if(group && group !== lastGroup){
          lastGroup = group;
          const groupRow = document.createElement('div');
          groupRow.className = 'front-row material-part-group-row';
          groupRow.style.display = 'grid';
          groupRow.style.gridTemplateColumns = '1fr';
          groupRow.style.background = '#eef9ff';
          groupRow.style.borderTop = '1px solid #d8edf8';
          groupRow.style.borderBottom = '1px solid #d8edf8';
          groupRow.style.fontWeight = '900';
          groupRow.style.color = '#075985';
          groupRow.textContent = group;
          table.appendChild(groupRow);
        }
        const row = document.createElement('div');
        row.className = 'front-row';
        row.style.display = 'grid';
        row.style.gridTemplateColumns = '1.15fr 0.35fr 0.70fr 0.90fr 1.30fr';
        row.style.gap = '10px';

        if(p.tone === 'red'){
          row.style.background = '#ffe1e1';
          row.style.borderLeft = '6px solid #d33';
        }else if(p.tone === 'orange'){
          row.style.background = '#fff0d6';
          row.style.borderLeft = '6px solid #f0a000';
        }

        const isBoard = (Number(p.a)>0 && Number(p.b)>0);
        const canHavePcv = isBoard && edgeApi && typeof edgeApi.isPcvEligiblePart === 'function'
          ? edgeApi.isPcvEligiblePart(p)
          : (isBoard && window.FC && FC.materialEdgeStore && typeof FC.materialEdgeStore.isPcvEligiblePart === 'function' ? FC.materialEdgeStore.isPcvEligiblePart(p) : isBoard);
        const sig = isBoard && edgeApi && typeof edgeApi.signatureFromPart === 'function'
          ? edgeApi.signatureFromPart(p)
          : (isBoard && window.FC && FC.materialEdgeStore && typeof FC.materialEdgeStore.signatureFromPart === 'function' ? FC.materialEdgeStore.signatureFromPart(p) : null);
        const e = projectMode && p.effectivePcv ? p.effectivePcv.edges : (canHavePcv && sig && edgeApi && typeof edgeApi.getEdges === 'function') ? edgeApi.getEdges(sig, p, cab) : {w1:false,w2:false,h1:false,h2:false};
        const dirLabel = projectMode && sig ? FC.materialPartOptions.labelForDirection(FC.materialPartOptions.getDirection(sig)) : canHavePcv && sig && edgeApi && typeof edgeApi.labelForDirection === 'function' ? edgeApi.labelForDirection(sig) : 'Domyślny z materiału';
        const edgeSummary = [['w1','1A'], ['w2','1B'], ['h1','2A'], ['h2','2B']]
          .filter(([key])=> e[key]).map(([, label])=> label).join(', ') || 'brak';

        const source=projectMode && p.effectivePcv && p.effectivePcv.contributions[0].address;
        const sourceLabel=source && source.partRoleId==='body.side.left'?' — lewy':source && source.partRoleId==='body.side.right'?' — prawy':'';
        if(source)row.setAttribute('data-pcv-owner',JSON.stringify(source));
        row.innerHTML = `
          <div style="font-weight:900">${p.name}${sourceLabel}</div>
          <div style="font-weight:900">${p.qty}</div>
          <div style="font-weight:900;text-align:center;line-height:1.05">
            <div>${fmtCm(p.a)}</div>
            <div style="font-weight:900">×</div>
            <div>${fmtCm(p.b)}</div>
          </div>
          <div class="front-meta">${p.material || ''}</div>
          <div class="front-meta" style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap">
            ${canHavePcv ? `
              <div class="material-row-tools">
                <div class="material-row-tools__edges">PCV: ${edgeSummary}</div>
                <div class="material-row-tools__opts">
                  <button class="btn material-row-tools__opts-btn" type="button" data-part-options="${sig}">Opcje</button>
                  <div class="muted xs material-row-tools__opts-meta">Słój: ${dirLabel}${source && source.ownerType==='set' ? ' • Zestaw '+source.setId : ''}</div>
                </div>
              </div>
            ` : (isBoard ? `<span class="muted xs" style="font-weight:900;line-height:1.25">Bez PCV — materiał nie jest laminatem</span>` : `<span class="muted xs">—</span>`)}
          </div>
        `;
        table.appendChild(row);

        if(source&&isBoard&&FC.materialCutAllowanceView){
          const button=document.createElement('button');
          button.type='button';
          button.className='btn material-row-tools__opts-btn';
          const note=FC.cutAllowance.note(p.cutAllowance,FC.cutAllowance.partLabels);
          button.textContent=note?'Naddatek • '+note:'Naddatek';
          button.addEventListener('click',()=>FC.materialCutAllowanceView.open({
            address:source,name:p.name+sourceLabel,qty:p.qty,width:Math.round(Number(p.a)*10),height:Math.round(Number(p.b)*10),
            isCurrent:()=>projectRecordFingerprint(FC.projectStore.getById(source.projectId))===renderedRecord,
            onSave:()=>{renderCabinets();FC.views?.refreshSessionButtons?.();}
          }));
          row.lastElementChild.appendChild(button);
        }

        if(canHavePcv && projectMode && source){
          const config={sig,name:p.name+sourceLabel,material:p.material,aCm:Number(p.a),bCm:Number(p.b),fmtCm,sizeText:`${fmtCm(p.a)} × ${fmtCm(p.b)} cm`};
          row.querySelector('[data-part-options]').addEventListener('click',()=>{
            const recordFingerprint=()=>{
              const record=FC.projectStore.getById(source.projectId);
              if(!record || String(record.id)!==source.projectId)throw {code:'PROJECT_CONTEXT_MISMATCH'};
              return projectRecordFingerprint(record);
            };
            const policy=FC.projectPcvGuard.read({roomId:room,edit:true});
            if(!policy.ok){FC.projectPcvGuard.notify(policy);return;}
            let openedRecord;try{openedRecord=recordFingerprint();}catch(error){FC.projectPcvGuard.notify({code:error.code||'READ_FAILED'});return;}
            if(openedRecord!==renderedRecord){FC.projectPcvGuard.notify({code:'PROJECT_WRITE_CONFLICT'});return;}
            const current=policy.ok && policy.mode==='project' && policy.projectId===source.projectId ? FC.projectPcvOverrides.get(source) : {ok:false,code:policy.code||'PCV_POLICY_MISMATCH'};
            if(!current.ok){FC.projectPcvGuard.notify(current);return;}
            try{if(recordFingerprint()!==openedRecord){FC.projectPcvGuard.notify({code:'PROJECT_WRITE_CONFLICT'});return;}}catch(error){FC.projectPcvGuard.notify({code:error.code||'READ_FAILED'});return;}
            const validate=(after)=>{
              const session=FC.session;
              if(session && session.active && !session.durable && session.projectId===source.projectId && session.roomId===room
                && session.begin(room)!==true)return {ok:false,code:'BEGIN_FAILED'};
              const now=FC.projectPcvGuard.read({roomId:room,edit:true});
              if(!now.ok || now.mode!=='project' || now.projectId!==source.projectId)return {ok:false,code:now.code||'PCV_POLICY_MISMATCH',projectSaved:!!now.projectSaved};
              const fresh=FC.projectPcvOverrides.get(source);
              if(!fresh.ok)return fresh;
              if(!after && recordFingerprint()!==openedRecord)return {ok:false,code:'PROJECT_WRITE_CONFLICT'};
              return fresh;
            };
            FC.materialPartOptions.openOptionsModal(Object.assign({},config,{edges:current.edges,defaults:current.defaults,
              projectEditor:{roomId:room,openedRecord,recordFingerprint,validate,
                saveEdges:(edges,clear)=>clear?FC.projectPcvOverrides.clearEdges(source):FC.projectPcvOverrides.setEdges(source,edges)},
              onSave:()=>{renderCabinets();if(FC.views && FC.views.refreshSessionButtons)FC.views.refreshSessionButtons();}}));
          });
        }

        if(canHavePcv && edgeApi){
          const optsBtn = row.querySelector('[data-part-options]');
          if(optsBtn){
            optsBtn.addEventListener('click', ()=> {
              if(edgeApi && typeof edgeApi.openPartOptions === 'function'){
                edgeApi.openPartOptions(p, sig, {
                  cabinetId:cab.id,
                  selectedCabinetId:(typeof uiState !== 'undefined' && uiState ? uiState.selectedCabinetId : ''),
                  fmtCm,
                  edges:e,
                  onSave:()=> renderCabinets(),
                });
              }
            });
          }
        }
      });

      materialAccordionBody.appendChild(table);
      listEl.appendChild(card);
    });
  }

  function render(ctx){
    const list = ctx && ctx.listEl;
    const room = ctx && ctx.room;
    if(!list || !room) return;

    try{
      renderMaterialsTab(list, room);
      return;
    }catch(e){
      try{ console.error('[material] render error', e); }catch(_){ }
      try{
        list.innerHTML = '<div class="build-card"><h3>Materiał</h3><p class="muted">Błąd renderu zakładki. Sprawdź konsolę.</p></div>';
      }catch(_){ }
    }

    try{
      if(typeof window.renderMaterialsTab === 'function') window.renderMaterialsTab(list, room);
    }catch(_){ }
  }

  function registerWithRetry(tries){
    tries = tries || 0;
    const reg = (window.FC && window.FC.tabsRouter && typeof window.FC.tabsRouter.register === 'function')
      ? window.FC.tabsRouter.register
      : ((window.FC.tabs && typeof window.FC.tabs.register === 'function') ? window.FC.tabs.register : null);

    if(typeof reg === 'function'){
      reg('material', { mount(){}, render, unmount(){} });
      return;
    }

    if(tries < 30){
      setTimeout(()=>registerWithRetry(tries+1), 25);
    }
  }

  window.FC.tabsMaterial.renderMaterialsTab = renderMaterialsTab;
  registerWithRetry(0);
})();
