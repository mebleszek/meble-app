(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;


  function deleteError(code){throw Object.assign(Error(code),{code});}
  function captureDeletion(snapshot){
    const projectId=String(FC.projectStore?.getCurrentProjectId?.()||''),investorId=String(FC.investors?.getCurrentId?.()||'');
    const record=FC.projectStore?.getById?.(projectId),stored=FC.quoteSnapshotStore?.getById?.(snapshot.id||snapshot.snapshotId);
    const belongs=FC.roomProjectModel?.enabled()?stored?.scope?.sourceProjects?.some(ref=>ref.projectId===projectId&&ref.investorId===investorId):stored?.project?.id===projectId;
    if(!record||!stored||JSON.stringify(stored)!==JSON.stringify(snapshot)||record.investorId!==investorId||!belongs
      ||String(stored.investor?.id||stored.project?.investorId||'')!==investorId)deleteError('LF_QUOTE_DELETE_OWNER_CHANGED');
    return {writer:FC.applicationWrite?.project,localOnly:FC.applicationWrite?.localOnly,projectId,investorId,record:JSON.stringify(record),snapshot:JSON.stringify(stored),id:String(stored.id||stored.snapshotId)};
  }
  function validateDeletion(snapshot,expected){
    if(typeof FC.applicationWrite?.project!=='function'||!expected)deleteError('LF_QUOTE_DELETE_CONTEXT_CHANGED');
    const current=captureDeletion(snapshot);
    if(current.writer!==expected.writer||JSON.stringify(current)!==JSON.stringify(expected))deleteError('LF_QUOTE_DELETE_CONTEXT_CHANGED');
    if(FC.session?.active||FC.session?.snapshot||FC.session?.durable||FC.sessionNavigation?.needsClosure?.())deleteError('LF_QUOTE_DELETE_EDIT_PROTECTED');
    return true;
  }
  async function removeConfirmed(snapshot,expected,reconcile){
    const id=String(snapshot.id||snapshot.snapshotId||'');
    if(expected&&FC.roomProjectModel?.enabled()){
      if(typeof FC.roomQuoteAcceptance?.commitRemoval!=='function')deleteError('LF_QUOTE_DELETE_STATUS_UNCONFIRMED');
      return FC.roomQuoteAcceptance.commitRemoval(snapshot,()=>validateDeletion(snapshot,expected));
    }
    const remove=()=>{
      if(expected)validateDeletion(snapshot,expected);
      if(!FC.quoteSnapshotStore?.remove?.(id))deleteError('QUOTE_DELETE_UNCONFIRMED');
      const status=reconcile(snapshot,{refreshUi:false,fallbackStatus:'nowy'});
      if(expected&&status?.ok!==true)deleteError('LF_QUOTE_DELETE_STATUS_UNCONFIRMED');
      return true;
    };
    if(expected){
      validateDeletion(snapshot,expected);
      const committed=await FC.applicationWrite.project(remove);
      if(committed!==true)deleteError('LF_QUOTE_DELETE_COMMIT_UNCONFIRMED');
      return true;
    }
    if(typeof FC.applicationWrite?.project==='function')deleteError('LF_QUOTE_DELETE_CONTEXT_CHANGED');
    return remove();
  }

  function diagRender(label, value){
    try{ if(FC.wycenaDiagnostics && typeof FC.wycenaDiagnostics.recordRenderEvent === 'function') FC.wycenaDiagnostics.recordRenderEvent(label, value); }catch(_){ }
  }
  function diagDelete(label, value){
    try{ if(FC.wycenaDiagnostics && typeof FC.wycenaDiagnostics.recordSnapshotDeleteEvent === 'function') FC.wycenaDiagnostics.recordSnapshotDeleteEvent(label, value); }catch(_){ }
  }
  function snapSummary(snapshot, deps){
    const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    return {
      id:String(deps && typeof deps.getSnapshotId === 'function' ? deps.getSnapshotId(snap) : (snap.id || snap.snapshotId || '') || ''),
      projectId:String(snap.project && snap.project.id || snap.projectId || ''),
      investorId:String(snap.investor && snap.investor.id || snap.investorId || snap.project && snap.project.investorId || ''),
      versionName:String(snap.commercial && snap.commercial.versionName || snap.meta && snap.meta.versionName || ''),
      preliminary:!!(snap.meta && snap.meta.preliminary || snap.commercial && snap.commercial.preliminary),
      rejected:!!(snap.meta && (snap.meta.rejectedAt || snap.meta.rejectedReason)),
      selected:!!(snap.meta && snap.meta.selectedByClient),
      grand:snap.totals && snap.totals.grand,
      generatedAt:snap.generatedAt || null,
    };
  }

  function getProjectStatusForHistory(history, deps){
    const list = Array.isArray(history) ? history : (deps.getSnapshotHistory ? deps.getSnapshotHistory() : []);
    const fallbackQuote = deps.getState ? (deps.getState().lastQuote || null) : null;
    return deps.currentProjectStatus(list.find((row)=> deps.isSelectedSnapshot(row)) || list[0] || fallbackQuote || null);
  }

  function resolveDisplayedQuote(deps){
    const state = deps.getState();
    // A failed new calculation must remain visible even when a historical offer
    // is selected or the project status normally prefers the latest final offer.
    if(state.lastQuote && state.lastQuote.error) return state.lastQuote;
    if(state.lastQuote?.meta?.offlineUnconfirmed && state.lastQuote.investor.id===FC.investors.getCurrentId()){
      const projectId=FC.projectStore.getCurrentProjectId();
      if(state.lastQuote.project.id===projectId || state.lastQuote.scope.selectedRooms.includes(projectId))return state.lastQuote;
    }
    const history = deps.getSnapshotHistory();
    const selected = history.find((row)=> deps.isSelectedSnapshot(row)) || null;
    const firstActive = history.find((row)=> !deps.isArchivedPreliminary(row, history, getProjectStatusForHistory(history, deps))) || history[0] || null;
    const status = getProjectStatusForHistory(history, deps);
    const latestPreliminary = history.find((row)=> deps.isPreliminarySnapshot(row)) || null;
    const latestFinal = history.find((row)=> !deps.isPreliminarySnapshot(row)) || null;
    const preview = deps.snapshotById(state.previewSnapshotId, history);

    if(preview){
      deps.setState({ lastQuote:preview });
      return deps.normalizeSnapshot(preview);
    }
    if(state.previewSnapshotId) deps.setState({ previewSnapshotId:'' });

    if(status === 'pomiar'){
      const candidate = (selected && deps.isPreliminarySnapshot(selected) ? selected : null) || latestPreliminary;
      if(candidate){
        deps.setState({ lastQuote:candidate });
        return deps.normalizeSnapshot(candidate);
      }
    }
    if(status === 'wstepna_wycena'){
      if(latestPreliminary){
        deps.setState({ lastQuote:latestPreliminary });
        return deps.normalizeSnapshot(latestPreliminary);
      }
    }
    if(status === 'wycena'){
      if(latestFinal){
        deps.setState({ lastQuote:latestFinal });
        return deps.normalizeSnapshot(latestFinal);
      }
    }
    if(deps.isFinalStatus(status)){
      const candidate = (selected && !deps.isPreliminarySnapshot(selected) ? selected : null) || latestFinal;
      if(candidate){
        deps.setState({ lastQuote:candidate });
        return deps.normalizeSnapshot(candidate);
      }
    }
    if(selected && state.lastQuote && deps.getSnapshotId(state.lastQuote) === deps.getSnapshotId(selected) && !deps.isFinalStatus(status) && status !== 'pomiar'){
      deps.setState({ lastQuote:null });
    }
    if(state.lastQuote){
      const normalized = deps.normalizeSnapshot(state.lastQuote);
      if(normalized) return normalized;
    }
    if(firstActive){
      deps.setState({ lastQuote:firstActive });
      return deps.normalizeSnapshot(firstActive);
    }
    return null;
  }

  function showSnapshotPreview(snapshotId, deps){
    const snap = deps.snapshotById(snapshotId, deps.getSnapshotHistory());
    if(!snap) return false;
    deps.setState({
      previewSnapshotId: String(snapshotId || ''),
      lastQuote: snap,
      shouldScrollToPreview: true,
    });
    return true;
  }

  function renderHistory(card, ctx, currentQuote, deps){
    const history = deps.getSnapshotHistory();
    const activeId = deps.getSnapshotId(currentQuote);
    const projectStatus = getProjectStatusForHistory(history, deps);
    diagRender('history:render-input', { historyCount:Array.isArray(history) ? history.length : 0, activeId:String(activeId || ''), projectStatus:String(projectStatus || ''), currentQuote:snapSummary(currentQuote, deps), rows:(Array.isArray(history) ? history : []).slice(0, 8).map((row)=> snapSummary(row, deps)) });
    const section = deps.h('section', { class:'card quote-section', style:'margin-top:12px;padding:14px;' });
    section.appendChild(deps.h('h4', { text:'Historia wycen', style:'margin:0 0 10px' }));
    const offline = FC.roomQuoteAccess, investorId = FC.investors?.getCurrentId(), projectId = FC.projectStore?.getCurrentProjectId();
    let emptyHistory;
    if(typeof offline?.offlineHistory==='function' && investorId && projectId){
      const local = deps.h('div', {class:'quote-history'});
      section.appendChild(local);
      void offline.offlineHistory(investorId,projectId).then(rows=>{
        if(!section.isConnected || offline!==FC.roomQuoteAccess)return;
        if(rows.length && emptyHistory)emptyHistory.textContent='Brak potwierdzonych ofert dla tego projektu.';
        for(const quote of rows.slice(0,8)){
          const item=deps.h('article',{class:'quote-history__item'});
          item.appendChild(deps.h('span',{text:(quote.commercial?.versionName||'Wycena')+' · Lokalna, niepotwierdzona'}));
          const preview=deps.h('button',{class:'btn',type:'button',text:'Podgląd'});
          preview.addEventListener('click',()=>{
            if(offline!==FC.roomQuoteAccess||FC.investors.getCurrentId()!==investorId||FC.projectStore.getCurrentProjectId()!==projectId)return;
            deps.setState({lastQuote:quote,previewSnapshotId:'',shouldScrollToPreview:true});
            deps.render(ctx);
          });
          item.appendChild(preview);local.appendChild(item);
        }
      }).catch(error=>{
        if(section.isConnected&&offline===FC.roomQuoteAccess)local.appendChild(deps.h('div',{class:'muted',text:'Nie można odczytać lokalnych wycen. '+String(error.code||'LF_LOCAL_UNCONFIRMED')}));
      });
    }
    if(!history.length){
      emptyHistory=deps.h('div', { class:'muted', text:'Brak zapisanych wersji oferty dla tego projektu.' });
      section.appendChild(emptyHistory);
      card.appendChild(section);
      diagRender('history:render-empty', { activeId:String(activeId || ''), projectStatus:String(projectStatus || '') });
      return section;
    }
    const wrap = deps.h('div', { class:'quote-history', id:'quoteHistorySection' });
    history.slice(0, 8).forEach((snapshot, index)=>{
      const snap = deps.normalizeSnapshot(snapshot) || {};
      const snapId = deps.getSnapshotId(snap);
      const state = deps.getState();
      const isActive = !!activeId && snapId === activeId;
      const isSelected = deps.isSelectedSnapshot(snap);
      const isRejected = deps.isRejectedSnapshot(snap);
      const isPreliminary = deps.isPreliminarySnapshot(snap);
      const isArchived = deps.isArchivedPreliminary(snap, history, projectStatus);
      const item = deps.h('article', { id:deps.getQuoteHistoryItemDomId(snapId), 'data-quote-history-id':snapId, class:`quote-history__item${isActive ? ' is-active' : ''}${isArchived ? ' is-archived' : ''}` });
      const top = deps.h('div', { class:'quote-history__top' });
      const titleBox = deps.h('div', { class:'quote-history__content' });
      const roomLabels = (function(){ try{ return FC.quoteSnapshotStore && typeof FC.quoteSnapshotStore.getScopeRoomLabels === 'function' ? FC.quoteSnapshotStore.getScopeRoomLabels(snap) : (Array.isArray(snap.scope && snap.scope.roomLabels) ? snap.scope.roomLabels : []); }catch(_){ return Array.isArray(snap.scope && snap.scope.roomLabels) ? snap.scope.roomLabels : []; } })();
      const titleRow = deps.h('div', { class:'quote-history__title-row' });
      const versionName = deps.getVersionName(snap);
      titleRow.appendChild(deps.h('div', { class:'quote-history__title', text:versionName || (index === 0 ? 'Ostatnia wersja oferty' : 'Wersja oferty') }));
      if(isPreliminary) titleRow.appendChild(deps.h('span', { class:'quote-history__badge quote-history__badge--preliminary', text:'Wstępna' }));
      if(isSelected) titleRow.appendChild(deps.h('span', { class:'quote-history__badge quote-history__badge--selected', text:'Zaakceptowana' }));
      if(isRejected) titleRow.appendChild(deps.h('span', { class:'quote-history__badge quote-history__badge--archived', text:'Odrzucona' }));
      if(isArchived) titleRow.appendChild(deps.h('span', { class:'quote-history__badge quote-history__badge--archived', text:'Archiwalna po pomiarze' }));
      titleBox.appendChild(titleRow);
      const meta = [];
      meta.push(`Wersja oferty: ${deps.formatDateTime(snap.generatedAt)}`);
      if(roomLabels.length) meta.push(`Pomieszczenia: ${roomLabels.join(', ')}`);
      meta.push(`Zakres: ${deps.getMaterialScopeLabel(snap)}`);
      meta.push(`Razem: ${deps.money(snap.totals && snap.totals.grand)}`);
      if(isSelected && Number(snap.meta && snap.meta.acceptedAt) > 0) meta.push(`Zaakceptowana: ${deps.formatDateTime(snap.meta.acceptedAt)}`);
      if(isRejected) meta.push(deps.getRejectedReason(snap) === 'scope_changed'
        ? 'Ta oferta została odrzucona po zmianie zakresu zaakceptowanej wyceny.'
        : 'Ta oferta została odrzucona i nie jest już aktywną podstawą statusów.');
      if(isArchived) meta.push('Ta wycena wstępna została wygaszona po stworzeniu wyceny po pomiarze.');
      titleBox.appendChild(deps.h('div', { class:'quote-history__meta', text:meta.join(' • ') }));
      top.appendChild(titleBox);
      item.appendChild(top);
      const actions = deps.h('div', { class:'quote-history__actions' });
      const openBtn = deps.h('button', { class:isActive ? 'btn-success' : 'btn', type:'button', text:isActive ? 'Wyświetlana' : 'Podgląd' });
      if(isActive || isArchived) openBtn.disabled = true;
      openBtn.addEventListener('click', ()=>{
        deps.clearRememberedQuoteScroll();
        deps.setState({ previewSnapshotId:snapId, lastQuote:snap, shouldScrollToPreview:true });
        deps.render(ctx);
      });
      actions.appendChild(openBtn);
      const acceptLabel = isSelected ? 'Zaakceptowana' : (isRejected ? 'Odrzucona' : 'Zaakceptuj');
      const chooseBtn = deps.h('button', { class:'btn-success', type:'button', text:acceptLabel });
      if(!deps.canAcceptSnapshot(snap, history)) chooseBtn.disabled = true;
      chooseBtn.addEventListener('click', ()=> {
        void deps.acceptSnapshot(snap, ctx, { rememberScroll:true, anchorId:deps.getQuoteHistoryItemDomId(snapId), history });
      });
      actions.appendChild(chooseBtn);
      const pdfBtn = deps.h('button', { class:'btn-primary', type:'button', text:'PDF' });
      if(isArchived) pdfBtn.disabled = true;
      pdfBtn.addEventListener('click', ()=>{
        FC.quotePdf?.openDocuments(snap);
      });
      actions.appendChild(pdfBtn);
      const deleteBtn = deps.h('button', { class:'btn-danger', type:'button', text:'Usuń' });
      deleteBtn.addEventListener('click', async ()=>{
        if(deleteBtn.disabled)return;
        deleteBtn.disabled=true;
        let deletionConfirmed=false;
        try{
        const expected=typeof FC.applicationWrite?.project==='function'?captureDeletion(snap):null;
        deps.rememberQuoteScroll(deps.getQuoteHistoryItemDomId(snapId), deps.getQuoteHistoryNeighborDomId(snapId));
        const confirmed = await deps.askConfirm({
          title:'USUNĄĆ OFERTĘ?',
          message:'Ta wersja oferty zostanie trwale usunięta z historii.',
          confirmText:'Usuń ofertę',
          cancelText:'Wróć',
          confirmTone:'danger',
          cancelTone:'neutral'
        });
        if(!confirmed){
          deps.clearRememberedQuoteScroll();
          return;
        }
        const beforeHistory = deps.getSnapshotHistory();
        diagDelete('history-delete:before-remove', { id:snapId, snapshot:snapSummary(snap, deps), historyCount:Array.isArray(beforeHistory) ? beforeHistory.length : 0, historyRows:(Array.isArray(beforeHistory) ? beforeHistory : []).slice(0, 8).map((row)=> snapSummary(row, deps)) });
        const removed=await removeConfirmed(snap,expected,deps.reconcileAfterSnapshotRemoval);
        deletionConfirmed=true;
        const nextHistory = deps.getSnapshotHistory();
        diagDelete('history-delete:after-remove', { id:snapId, removed, historyCount:Array.isArray(nextHistory) ? nextHistory.length : 0, stillInHistory:(Array.isArray(nextHistory) ? nextHistory : []).some((row)=> String(deps.getSnapshotId(row) || '') === String(snapId || '')), historyRows:(Array.isArray(nextHistory) ? nextHistory : []).slice(0, 8).map((row)=> snapSummary(row, deps)) });
        if(state.previewSnapshotId === snapId) deps.setState({ previewSnapshotId:'' });
        if(isActive || deps.getSnapshotId(state.lastQuote) === snapId){
          deps.setState({ lastQuote: nextHistory.find((row)=> !deps.isArchivedPreliminary(row, nextHistory, getProjectStatusForHistory(nextHistory, deps))) || nextHistory[0] || null });
        }
        deps.render(ctx);
        }catch(error){
          diagDelete('history-delete:refused',{id:snapId,code:String(error.code||error.message||'QUOTE_DELETE_UNCONFIRMED')});
          const editing=error.code==='LF_QUOTE_DELETE_EDIT_PROTECTED';
          FC.infoBox?.open({title:deletionConfirmed?'Oferta usunięta':'Usuwanie wstrzymane',message:deletionConfirmed?'Usunięcie zapisano, ale nie udało się odświeżyć widoku. Otwórz ponownie zakładkę WYCENA.':editing?'Najpierw zapisz lub świadomie anuluj bieżącą edycję. Oferta i edycja zostały zachowane.':'Nie potwierdzono usunięcia oferty. Zachowano widok; sprawdź stan projektu i spróbuj ponownie.',okOnly:true});
        }finally{deleteBtn.disabled=false;}
      });
      actions.appendChild(deleteBtn);
      if(isPreliminary && isSelected && !isArchived){
        const convertBtn = deps.h('button', { class:'btn quote-history__convert-btn', type:'button', text:'Końcowa' });
        convertBtn.addEventListener('click', async()=>{
          deps.rememberQuoteScroll(deps.getQuoteHistoryItemDomId(snapId));
          convertBtn.disabled=true;
          try{
          const review=FC.priceReview?.pending(snap);
          const count=review?review.rows.length+review.unmatched.length:0;
          if(count&&!await deps.askConfirm({title:'Ceny wymagają sprawdzenia',
            message:count+' pozycji wymaga sprawdzenia. Przekształcenie zachowa zapisaną cenę oferty.',
            confirmText:'Końcowa mimo to',cancelText:'Wróć',confirmTone:'success'}))return;
          const promoteResult = await deps.promotePreliminarySnapshotToFinal(snap);
          const converted = promoteResult && promoteResult.ok === true && (promoteResult.convertedSnapshot || promoteResult.snapshot) || null;
          if(converted){
            deps.setState({ previewSnapshotId:snapId, lastQuote:converted });
            deps.render(ctx);
          }
          }finally{convertBtn.disabled=false;}
        });
        actions.appendChild(convertBtn);
      }
      item.appendChild(actions);
      wrap.appendChild(item);
    });
    section.appendChild(wrap);
    card.appendChild(section);
    diagRender('history:render-end', { renderedCount:history.slice(0, 8).length, activeId:String(activeId || ''), rows:history.slice(0, 8).map((row)=> snapSummary(row, deps)) });
    return section;
  }

  FC.wycenaTabHistory = Object.assign({}, FC.wycenaTabHistory || {}, {
    getProjectStatusForHistory,
    resolveDisplayedQuote,
    renderHistory, captureDeletion, removeConfirmed,
    showSnapshotPreview,
  });
})();
