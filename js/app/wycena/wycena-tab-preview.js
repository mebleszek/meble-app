(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;


  function diagRender(label, value){
    try{ if(FC.wycenaDiagnostics && typeof FC.wycenaDiagnostics.recordRenderEvent === 'function') FC.wycenaDiagnostics.recordRenderEvent(label, value); }catch(_){ }
  }
  function summarizeQuote(snapshot, deps){
    const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    let id = '';
    try{ id = deps && typeof deps.getSnapshotId === 'function' ? deps.getSnapshotId(snap) : String(snap.id || snap.snapshotId || ''); }catch(_){ id = String(snap.id || snap.snapshotId || ''); }
    return {
      id:String(id || ''),
      projectId:String(snap.project && snap.project.id || snap.projectId || ''),
      investorId:String(snap.investor && snap.investor.id || snap.investorId || snap.project && snap.project.investorId || ''),
      versionName:String(snap.commercial && snap.commercial.versionName || snap.meta && snap.meta.versionName || ''),
      generatedAt:snap.generatedAt || snap.generatedDate || null,
      grand:snap.totals && snap.totals.grand,
      error:String(snap.error || ''),
      selectedRooms:Array.isArray(snap.scope && snap.scope.selectedRooms) ? snap.scope.selectedRooms : (Array.isArray(snap.selectedRooms) ? snap.selectedRooms : []),
    };
  }

  // Odpowiedzialność modułu: render podglądu aktywnej/historycznej oferty WYCENY.
  // Nie trzyma stanu zakładki i nie zapisuje danych — dostaje wyłącznie zależności z tabs/wycena.js.

  function normalizeDeps(deps){
    return deps && typeof deps === 'object' ? deps : {};
  }

  function renderEmpty(card, deps){
    const d = normalizeDeps(deps);
    card.appendChild(d.h('p', { class:'muted', text:'Wycena pobiera materiały z działu Materiał, uruchamia rozkrój w tle na logice ROZRYS dla pomieszczeń i zakresu wybranych bezpośrednio tutaj oraz dolicza pozycje AGD z dodanych szafek. Dodaj także stawki wyceny i pola handlowe, aby wygenerować ofertę dla klienta.' }));
  }

  function isUnsavedStorageQuote(snapshot){
    const meta = snapshot && snapshot.meta && typeof snapshot.meta === 'object' ? snapshot.meta : {};
    return !!(snapshot && (snapshot.__unsavedDueToStorage || meta.unsavedDueToStorage || meta.unsavedStorage || meta.unsavedPreview));
  }

  function getUnsavedStorageWarning(snapshot){
    const meta = snapshot && snapshot.meta && typeof snapshot.meta === 'object' ? snapshot.meta : {};
    return String(meta.storageWarning || meta.unsavedStorageWarning || 'Wycena została policzona, ale nie zapisała się w historii. Sprawdź wynik poniżej i wyczyść stare snapshoty lub backupy przed zapisem kolejnej wersji.').trim();
  }

  function renderSection(card, title, rows, emptyText, deps){
    const d = normalizeDeps(deps);
    const h = d.h;
    const wrap = h('section', { class:'card quote-section', style:'margin-top:12px;padding:14px;' });
    wrap.appendChild(h('h4', { text:title, style:'margin:0 0 10px' }));
    if(!rows || !rows.length){
      wrap.appendChild(h('div', { class:'muted', text:emptyText || 'Brak pozycji.' }));
      card.appendChild(wrap);
      return;
    }

    const list = h('div', { class:'quote-list' });
    const head = h('div', { class:'quote-list__head' });
    ['Pozycja','Ilość','Cena','Wartość'].forEach((label)=> head.appendChild(h('div', { class:'quote-list__cell quote-list__cell--head', text:label })));
    list.appendChild(head);

    rows.forEach((row)=>{
      const item = h('article', { class:'quote-list__item' });
      const main = h('div', { class:'quote-list__row' });
      main.appendChild(h('div', { class:'quote-list__cell quote-list__cell--name', text:row.name || 'Pozycja' }));
      main.appendChild(h('div', { class:'quote-list__cell quote-list__cell--qty', text:String(row.qty || 0) + (row.unit ? ` ${row.unit}` : '') }));
      main.appendChild(h('div', { class:'quote-list__cell quote-list__cell--price', text:d.money(row.unitPrice) }));
      main.appendChild(h('div', { class:'quote-list__cell quote-list__cell--total', text:d.money(row.total) }));
      item.appendChild(main);
      const metaText = d.buildRowMeta(row);
      if(metaText) item.appendChild(h('div', { class:'quote-list__meta', text:metaText }));
      list.appendChild(item);
    });

    wrap.appendChild(list);
    card.appendChild(wrap);
  }


  function renderLaborSection(card, rows, deps){
    const d = normalizeDeps(deps);
    const h = d.h;
    const wrap = h('section', { class:'card quote-section quote-labor-section', style:'margin-top:12px;padding:14px;' });
    wrap.appendChild(h('h4', { text:'Robocizna — szafki', style:'margin:0 0 10px' }));
    if(!Array.isArray(rows) || !rows.length){
      wrap.appendChild(h('div', { class:'muted', text:'Brak wyliczonej robocizny szafek.' }));
      card.appendChild(wrap);
      return;
    }
    const total = rows.reduce((sum, row)=> sum + (Number(row && row.total) || 0), 0);
    const hours = rows.reduce((sum, row)=> sum + (Number(row && row.hours) || 0), 0);
    wrap.appendChild(h('div', { class:'quote-labor-summary', text:`Suma robocizny szafek: ${d.money(total)} • normoczas: ${hours.toFixed(2)} h` }));
    const list = h('div', { class:'quote-labor-list' });
    rows.forEach((row)=>{
      const details = h('details', { class:'quote-labor-cabinet' });
      const summary = h('summary', { class:'quote-labor-cabinet__summary' });
      const title = h('div', { class:'quote-labor-cabinet__title' });
      title.appendChild(h('div', { class:'quote-labor-cabinet__name', text:row.name || `Szafka #${row.cabinetNumber || ''}` }));
      const meta = [];
      if(row.dimensions) meta.push(row.dimensions);
      if(Number(row.volumeM3) > 0) meta.push(`${Number(row.volumeM3).toFixed(3)} m³`);
      if(row.note) meta.push(row.note);
      title.appendChild(h('div', { class:'quote-labor-cabinet__meta', text:meta.join(' • ') || '—' }));
      const amount = h('div', { class:'quote-labor-cabinet__amount', text:d.money(row.total) });
      summary.appendChild(title);
      summary.appendChild(amount);
      details.appendChild(summary);
      const body = h('div', { class:'quote-labor-cabinet__body' });
      (Array.isArray(row.details) ? row.details : []).forEach((part)=>{
        const item = h('div', { class:'quote-labor-detail' });
        const partMeta = [];
        if(Number(part.hours) > 0) partMeta.push(`${Number(part.hours).toFixed(2)} h`);
        if(Number(part.hourlyRate) > 0) partMeta.push(`${Number(part.hourlyRate).toFixed(2)} PLN/h`);
        if(Number(part.volumeM3) > 0 && Number(part.volumePrice) > 0) partMeta.push(`gabaryt ${Number(part.volumeM3).toFixed(3)} m³`);
        if(Number(part.volumeHours) > 0) partMeta.push(`gabarytoczas ${Number(part.volumeHours).toFixed(2)} h`);
        if(Number(part.multiplier) && Number(part.multiplier) !== 1) partMeta.push(`mnożnik ×${Number(part.multiplier).toFixed(2)}`);
        if(part.note) partMeta.push(part.note);
        item.appendChild(h('div', { class:'quote-labor-detail__main', text:part.name || 'Czynność' }));
        item.appendChild(h('div', { class:'quote-labor-detail__meta', text:partMeta.join(' • ') || '—' }));
        item.appendChild(h('div', { class:'quote-labor-detail__total', text:d.money(part.total) }));
        body.appendChild(item);
      });
      if(!body.childNodes.length) body.appendChild(h('div', { class:'muted', text:'Brak szczegółów dla tej szafki.' }));
      details.appendChild(body);
      list.appendChild(details);
    });
    wrap.appendChild(list);
    card.appendChild(wrap);
  }

  function renderCommercialSection(card, snapshot, ctx, deps){
    const d = normalizeDeps(deps);
    const h = d.h;
    const commercial = snapshot && snapshot.commercial || {};
    const totals = snapshot && snapshot.totals || {};
    const section = h('section', { class:'card quote-section', style:'margin-top:12px;padding:14px;' });
    section.appendChild(h('h4', { text:'Warunki oferty', style:'margin:0 0 10px' }));
    const list = h('div', { class:'quote-commercial-list' });
    const addRow = (label, value, strong)=>{
      const text = String(value || '').trim();
      if(!text) return;
      const row = h('div', { class:'quote-commercial-list__row' });
      row.appendChild(h('div', { class:'quote-commercial-list__label', text:label }));
      row.appendChild(h('div', { class:`quote-commercial-list__value${strong ? ' is-strong' : ''}`, text }));
      list.appendChild(row);
    };
    addRow('Wersja oferty', commercial.versionName);
    addRow('Typ oferty', commercial.preliminary ? 'Wstępna wycena (bez pomiaru)' : 'Wycena');
    addRow('Zakres elementów', d.getMaterialScopeLabel(snapshot));
    if(Number(commercial.discountPercent) > 0) addRow('Rabat', `${Number(commercial.discountPercent).toFixed(2)}%`, true);
    else if(Number(commercial.discountAmount) > 0) addRow('Rabat', d.money(commercial.discountAmount), true);
    addRow('Ważność oferty', commercial.offerValidity);
    addRow('Termin realizacji', commercial.leadTime);
    addRow('Warunki montażu / transportu', commercial.deliveryTerms);
    addRow('Notatka dla klienta', commercial.customerNote);
    if(!list.childNodes.length) list.appendChild(h('div', { class:'muted', text:'Brak dodatkowych pól handlowych dla tej wersji oferty.' }));
    section.appendChild(list);
    const totalsCard = h('div', { class:'card quote-totals', style:'margin-top:12px;padding:14px;' });
    totalsCard.appendChild(h('h4', { text:'Podsumowanie', style:'margin:0 0 8px' }));
    [
      ['Materiały', totals.materials, 'materials'],
      ['Akcesoria', totals.accessories, 'accessories'],
      ['Projekt i przygotowanie', totals.project, 'project'],
      ['Robocizna szafek', totals.labor, 'labor'],
      ['Wnoszenie mebli', totals.carrying, 'carrying'],
      ['Usługi dodatkowe', totals.quoteRates, 'quoteRates'],
      ['Transport', totals.transport, 'transport'],
      ['Montaż AGD', totals.services, 'services'],
      ['Suma przed rabatem', totals.subtotal, 'total'],
      ['Rabat', totals.discount, 'discount'],
      ['Razem', totals.grand, 'total'],
      ...(totals.paidMeasurement>0?[
        ['Wpłacono za pomiar',totals.paidMeasurement,'total'],
        ['Pozostało do zapłaty',totals.amountDue,'total'],
      ]:[]),
    ].forEach(([label, value, detailSection], index, arr)=>{
      const row = h('div', { class:`quote-totals__row${index === arr.length - 1 ? ' quote-totals__row--grand' : ''}`, 'data-quote-detail-section':detailSection, role:'button', tabindex:'0' });
      row.appendChild(h('span', { text:label }));
      row.appendChild(h('span', { text:d.money(value) }));
      row.addEventListener('click', ()=>{
        try{ if(FC.wycenaSummaryDetailsModal && typeof FC.wycenaSummaryDetailsModal.open === 'function') FC.wycenaSummaryDetailsModal.open(snapshot, detailSection); }catch(_){ }
      });
      row.addEventListener('keydown', (event)=>{
        if(event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        try{ if(FC.wycenaSummaryDetailsModal && typeof FC.wycenaSummaryDetailsModal.open === 'function') FC.wycenaSummaryDetailsModal.open(snapshot, detailSection); }catch(_){ }
      });
      totalsCard.appendChild(row);
    });
    if(!snapshot.meta?.offlineUnconfirmed && d.canAcceptSnapshot(snapshot)){
      const previewActions = h('div', { class:'quote-preview-actions' });
      const acceptBtn = h('button', { class:'btn-success', type:'button', text:'Zaakceptuj ofertę' });
      acceptBtn.addEventListener('click', ()=> {
        void d.acceptSnapshot(snapshot, ctx, { rememberScroll:true, anchorId:'quotePreviewStart', fallbackAnchorId:'quoteActivePreview' });
      });
      previewActions.appendChild(acceptBtn);
      totalsCard.appendChild(previewActions);
    }
    card.appendChild(section);
    card.appendChild(totalsCard);
  }

  function getScopeRoomLabels(currentQuote){
    try{
      if(FC.quoteSnapshotStore && typeof FC.quoteSnapshotStore.getScopeRoomLabels === 'function') return FC.quoteSnapshotStore.getScopeRoomLabels(currentQuote);
    }catch(_){ }
    return Array.isArray(currentQuote && currentQuote.roomLabels) ? currentQuote.roomLabels : (currentQuote && currentQuote.scope && Array.isArray(currentQuote.scope.roomLabels) ? currentQuote.scope.roomLabels : []);
  }

  function renderFinanceStatement(container, plan, assumptions, estimated, h){
    const money=FC.businessCosts.formatMoney;
    const cents=amount=>Math.round(amount*100);
    const rows=[
      ['Przychód netto (bez VAT)',cents(plan.revenue)],
      ['Materiały i okucia',-cents(plan.materials)],
    ];
    if(plan.other!==0)rows.push(['Pozostałe koszty bezpośrednie',-cents(plan.other)]);
    rows.push(['Koszt zatrudnienia',-cents(plan.direct)],['Udział w kosztach firmy',-cents(plan.shared)]);
    const profit=cents(plan.profit);
    const difference=profit-rows.reduce((sum,[,amount])=>sum+amount,0);
    const addRow=(list,label,amount,className,prefix='')=>{
      list.appendChild(h('div',{class:className},[
        h('dt',{text:label}),
        h('dd',{text:(amount<0?'−':prefix)+money(Math.abs(amount)/100)}),
      ]));
    };
    const list=h('dl',{class:'quote-finance-statement'});
    for(const [label,amount] of rows)addRow(list,label,amount,'');
    if(difference!==0)addRow(list,'Zaokrąglenie',difference,'quote-finance-rounding','+');
    addRow(list,'Przewidywany wynik',profit,'quote-finance-result');

    container.append(h('h4',{text:'Przewidywany wynik zlecenia'}),list);
    if(plan.revenue>0){
      const share=(plan.profit/plan.revenue).toLocaleString('pl-PL',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
      container.appendChild(h('p',{class:'quote-finance-share',text:'Udział wyniku w przychodzie netto · '+share}));
    }
    container.appendChild(h('p',{class:'muted',text:estimated
      ?'Szacunek przed podatkiem dochodowym i niepotwierdzonymi wydatkami.'
      :'Wynik przed podatkiem dochodowym.'}));

    const calculation=h('details',{class:'quote-finance-calculation'});
    calculation.appendChild(h('summary',{text:'Jak to obliczono?'}));
    const items=h('ul',{});
    if(plan.hours>0){
      const hours=plan.hours.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
      for(const [label,amount] of [['Koszt zatrudnienia',plan.direct],['Koszty firmy',plan.shared]]){
        items.appendChild(h('li',{text:`${label} · ${hours} osobogodz. × ${money(amount/plan.hours)}/h ≈ ${money(amount)}`}));
      }
      items.appendChild(h('li',{text:'Wzory pokazują zaokrąglone godziny i stawki. Wynik opiera się na pełnej precyzji kalkulacji.'}));
    }
    for(const assumption of assumptions)items.appendChild(h('li',{text:assumption}));
    if(!items.childElementCount)items.appendChild(h('li',{text:'Od przychodu netto odjęto wszystkie koszty widoczne w rozliczeniu.'}));
    calculation.appendChild(items);
    container.appendChild(calculation);
  }

  function renderPrivateFinance(card, quote, h){
    const view=h('details',{class:'quote-section finance-private'});
    const container=h('div',{class:'quote-finance-breakdown'});
    view.append(h('summary',{class:'btn btn-primary',text:'Widok wewnętrzny'}),container);
    view.addEventListener('toggle',()=>{
      container.replaceChildren();
      if(!view.open)return;
      const costs=FC.businessCosts.read();
      const job=costs.jobs?.find(row=>row.id===quote.id&&row.investorId===quote.investor?.id);
      const basis=job||FC.companyFinance.fromQuote(quote);
      const estimated=!job&&!!quote.financeBasis;
      const plan=FC.companyFinance.result(estimated?{...basis,planConfirmed:true}:basis);
      if(plan.profit!==null){
        renderFinanceStatement(container,plan,[],estimated,h);
        return;
      }
      if(!job){
        const budget=FC.companyFinance.previewBudget(quote,costs);
        if(budget.plan.profit!==null){
          renderFinanceStatement(container,budget.plan,budget.assumptions,true,h);
          return;
        }
      }
      container.appendChild(h('p',{text:'Wynik niepełny. Uzupełnij w Kosztach firmy: '+[...new Set(plan.gaps)].join(', ')+'.'}));
    });
    card.appendChild(view);
  }

  function renderPreview(card, currentQuote, ctx, deps){
    const d = normalizeDeps(deps);
    const h = d.h;
    if(!currentQuote){
      diagRender('preview:render-empty', { reason:'no-current-quote' });
      renderEmpty(card, d);
      return;
    }
    if(currentQuote.error){
      diagRender('preview:render-error', summarizeQuote(currentQuote, d));
      card.appendChild(h('div', { class:'muted', text:currentQuote.error, style:'margin-top:10px;color:#b42318' }));
      return;
    }

    diagRender('preview:render-input', summarizeQuote(currentQuote, d));
    const roomLabels = getScopeRoomLabels(currentQuote);
    const lines = currentQuote.lines || {};
    const generatedAt = currentQuote.generatedAt || currentQuote.generatedDate || null;
    if(generatedAt){
      card.appendChild(h('div', { id:'quotePreviewStart' }));
      const isLatest = d.getSnapshotId(currentQuote) === d.getSnapshotId(d.getSnapshotHistory()[0]);
      const previewMeta = h('div', { class:'quote-preview-meta' });
      if(currentQuote.meta?.offlineUnconfirmed) previewMeta.appendChild(h('span', { class:'quote-preview-badge quote-preview-badge--storage-warning', text:'Wycena lokalna, niepotwierdzona' }));
      else if(isUnsavedStorageQuote(currentQuote)) previewMeta.appendChild(h('span', { class:'quote-preview-badge quote-preview-badge--storage-warning', text:'Podgląd bez zapisu historii' }));
      else previewMeta.appendChild(h('span', { class:`quote-preview-badge${isLatest ? ' is-latest' : ''}`, text:isLatest ? 'Aktualna wersja oferty' : 'Wersja oferty z historii' }));
      if(d.isPreliminarySnapshot(currentQuote)) previewMeta.appendChild(h('span', { class:'quote-preview-badge quote-preview-badge--preliminary', text:'Wstępna wycena' }));
      if(d.isSelectedSnapshot(currentQuote)) previewMeta.appendChild(h('span', { class:'quote-preview-badge quote-preview-badge--selected', text:'Zaakceptowana' }));
      if(d.getVersionName(currentQuote)) previewMeta.appendChild(h('span', { class:'quote-preview-badge quote-preview-badge--version', text:d.getVersionName(currentQuote) }));
      previewMeta.appendChild(h('p', { class:'muted quote-scope', text:`Wersja oferty: ${d.formatDateTime(generatedAt)}` }));
      card.appendChild(previewMeta);
    }
    if(currentQuote.meta?.offlineUnconfirmed){
      card.appendChild(h('div', {class:'quote-storage-warning',text:'Przed przekazaniem lub akceptacją oferty połącz się z internetem i przelicz aktualne dane.'}));
    }else if(isUnsavedStorageQuote(currentQuote)){
      card.appendChild(h('div', { class:'quote-storage-warning', text:getUnsavedStorageWarning(currentQuote) }));
    }
    if(Array.isArray(roomLabels) && roomLabels.length){
      card.appendChild(h('p', { class:'muted quote-scope', text:`Pomieszczenia: ${roomLabels.join(', ')}`, style:'margin-top:6px' }));
    }
    card.appendChild(h('p', { class:'muted quote-scope', text:`Zakres elementów: ${d.getMaterialScopeLabel(currentQuote)}`, style:'margin-top:6px' }));
    // Główny widok WYCENY ma pozostać skrótem dla klienta/użytkownika: tylko metadane, podsumowanie i historia.
    // Szczegóły materiałów, akcesoriów i robocizny są dostępne wyłącznie przez klikalne linie podsumowania i modal audytu.
    renderCommercialSection(card, currentQuote, ctx, d);
    if(currentQuote.id && !isUnsavedStorageQuote(currentQuote) && !currentQuote.meta?.offlineUnconfirmed){
      renderPrivateFinance(card,currentQuote,h);
    }
    diagRender('preview:render-end', { quote:summarizeQuote(currentQuote, d), materialLines:0, accessoryLines:0, roomLabels, detailsHidden:true });
  }

  FC.wycenaTabPreview = {
    renderPreview,
    renderEmpty,
    renderSection,
    renderLaborSection,
    renderCommercialSection,
  };
})();
