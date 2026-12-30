(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;

  function escapeHtml(value){
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch)=> ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch] || ch));
  }

  function money(v){ return `${(Number(v)||0).toFixed(2)} PLN`; }
  const displayMoney = new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN',useGrouping:'always'});
  const clientMoney = value=>displayMoney.format(Number(value)||0);

  function normalizeText(v){ return String(v == null ? '' : v).trim(); }

  function formatDateTime(value){
    const ts = Number(value) > 0 ? Number(value) : Date.parse(String(value || ''));
    if(!Number.isFinite(ts) || ts <= 0) return '—';
    try{
      const d = new Date(ts);
      const pad = (n)=> String(n).padStart(2, '0');
      return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }catch(_){ return '—'; }
  }

  function normalizeSnapshot(snapshot){
    if(snapshot && snapshot.lines && snapshot.totals) return snapshot;
    try{
      if(FC.quoteSnapshot && typeof FC.quoteSnapshot.buildSnapshot === 'function') return FC.quoteSnapshot.buildSnapshot(snapshot);
    }catch(_){ }
    return snapshot || null;
  }

  function row(label, value){
    return `<div class="quote-pdf-row"><div class="quote-pdf-row__label">${escapeHtml(label)}</div><div class="quote-pdf-row__value">${escapeHtml(value || '—')}</div></div>`;
  }

  function scopeModeLabel(mode){
    const key = String(mode || '').trim().toLowerCase();
    if(key === 'corpus') return 'Same korpusy';
    if(key === 'fronts') return 'Same fronty';
    return 'Korpusy + fronty';
  }

  function uniqueRowsByName(rows){
    const seen = new Set();
    return (Array.isArray(rows) ? rows : []).filter((row)=>{
      const key = normalizeText(row && row.name).toLowerCase();
      if(!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function listItems(labels){
    return labels.map(label=>`<li>${escapeHtml(label)}</li>`).join('');
  }

  function buildListSection(title, itemsHtml, emptyText){
    const content = String(itemsHtml || '').trim();
    return `<section class="section full"><h2 class="section-title">${escapeHtml(title)}</h2>${content ? `<ul class="quote-pdf-list">${content}</ul>` : `<div class="quote-pdf-empty">${escapeHtml(emptyText || 'Brak pozycji.')}</div>`}</section>`;
  }

  const finishLabels=['Blat','Panel podszafkowy','Panel LED','Panel ścienny','Blenda','Blenda boczna','Blenda górna','Cokół','Bok obcy','Bok zakańczający','Formatka montażowa'];
  function getClientPdfData(snap){
    const lines = snap && snap.lines || {};
    const saved=key=>Array.isArray(lines[key])?lines[key]:[];
    const materialNames=uniqueRowsByName(saved('materials')).map(row=>normalizeText(row.name));
    const finishes=new Map();
    for(const element of saved('elements')){
      const kind=normalizeText(element.name).split(' • ')[0];
      if(!finishLabels.includes(kind)||!normalizeText(element.name).includes(' • '))continue;
      if(!finishes.has(kind))finishes.set(kind,new Set());
      const label=materialNames.find(name=>name.toLowerCase()===normalizeText(element.materialLabel).toLowerCase());
      finishes.get(kind).add(label || 'Dekor do potwierdzenia');
    }
    const work=saved('quoteRates');
    const hasWork=(...ids)=>work.some(row=>Number(row.qty)>0 && ids.some(id=>[row.sourceId,row.laborDefinitionId,row.key].includes(id)));
    if(!finishes.has('Blat') && hasWork('realization_countertop'))finishes.set('Blat',new Set(['Dekor do potwierdzenia']));
    const included = [
      [Number(snap?.totals?.project)>0,'Projekt techniczny i przygotowanie'],
      [hasWork('labor_delivery_loading')||(snap?.schedule?.services?.delivery===true && Number(snap?.totals?.transport)>0),'Dostawa'],
      [Number(snap?.totals?.transport)>0 && !hasWork('labor_delivery_loading') && snap?.schedule?.services?.delivery!==true,'Dojazd ekipy'],
      [saved('carrying').some(row=>Number(row.total)>0)||Number(snap?.totals?.carrying)>0,'Wniesienie mebli'],
      [(snap?.schedule?.services?.assembly===true && snap?.schedule?.assembly?.days>0)||work.some(row=>row.category==='Montaż' && Number(row.qty)>0),'Montaż zabudowy'],
      [hasWork('realization_countertop'),'Montaż blatu'],
      [hasWork('realization_filler_fit','realization_filler_length','realization_plinth','realization_plinth_cut'),'Dopasowanie elementów wykończeniowych'],
      [hasWork('realization_led_profile','realization_led_panel'),'Montaż oświetlenia LED'],
      [saved('agdServices').some(row=>Number(row.qty)>0),'Montaż AGD wskazanego w ofercie'],
    ].filter(([present])=>present).map(([,label])=>label);
    return {materials:materialNames,finishes:[...finishes].map(([kind,labels])=>kind+' — '+[...labels].join(', ')),included};
  }

  function buildCommercialRows(commercial, preliminary, selectedByClient, versionName){
    const rows = [];
    if(versionName) rows.push(row('Wersja oferty', versionName));
    rows.push(row('Typ oferty', preliminary ? 'Wstępna wycena (bez pomiaru)' : 'Wycena'));
    rows.push(row('Status oferty', selectedByClient ? 'Zaakceptowana' : 'Wersja przygotowana do prezentacji'));
    if(normalizeText(commercial.offerValidity)) rows.push(row('Ważność oferty', commercial.offerValidity));
    if(normalizeText(commercial.leadTime)) rows.push(row('Termin realizacji', commercial.leadTime));
    if(normalizeText(commercial.deliveryTerms)) rows.push(row('Warunki montażu / transportu', commercial.deliveryTerms));
    if(normalizeText(commercial.customerNote)) rows.push(row('Dodatkowe ustalenia', commercial.customerNote));
    return rows.join('') || '<div class="quote-pdf-empty">Brak dodatkowych warunków oferty.</div>';
  }

  const isPreliminary=snap=>!!(snap?.meta?.preliminary||snap?.commercial?.preliminary);
  function buildPrintHtml(snapshot,options={}){
    const snap = normalizeSnapshot(snapshot);
    const investor = snap && snap.investor || null;
    const project = snap && snap.project || null;
    const scope = snap && snap.scope || {};
    const roomLabels = (function(){ try{ return FC.quoteSnapshotStore && typeof FC.quoteSnapshotStore.getScopeRoomLabels === 'function' ? FC.quoteSnapshotStore.getScopeRoomLabels(snap) : (Array.isArray(scope && scope.roomLabels) ? scope.roomLabels : []); }catch(_){ return Array.isArray(scope && scope.roomLabels) ? scope.roomLabels : []; } })();
    const totals = snap && snap.totals || {};
    const commercial = snap && snap.commercial || {};
    const preliminary = options.preliminary===true||isPreliminary(snap);
    const selectedByClient = !options.preliminary&&!!snap?.meta?.selectedByClient;
    let versionName = '';
    try{
      if(FC.quoteSnapshotStore && typeof FC.quoteSnapshotStore.getEffectiveVersionName === 'function') versionName = normalizeText(FC.quoteSnapshotStore.getEffectiveVersionName(snap));
    }catch(_){ }
    if(!versionName) versionName = normalizeText(commercial && commercial.versionName) || normalizeText(snap && snap.meta && snap.meta.versionName);
    const title = normalizeText(project && project.title) || normalizeText(investor && (investor.companyName || investor.name)) || 'Wycena projektu';
    const investorLabel = normalizeText(investor && (investor.companyName || investor.name));
    const grand = Number(totals && totals.grand) || 0;
    const scopeLabel = scopeModeLabel(scope && scope.materialScopeMode);
    const badge = preliminary ? 'Wycena wstępna' : 'Oferta';
    const clientPdf = getClientPdfData(snap);
    const materialsHtml = listItems(clientPdf.materials);
    const finishesHtml = listItems(clientPdf.finishes);
    const servicesHtml = listItems(clientPdf.included);
    return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<title>${badge} – ${escapeHtml(title)}</title>
<style>
  @page { size:A4; margin:11mm; }
  *{ box-sizing:border-box; }
  body{ margin:0; font-family:Arial, Helvetica, sans-serif; color:#0f172a; background:#eef3f8; }
  .sheet{ background:#fff; border:1px solid #dbe5ef; border-radius:18px; padding:13mm 12mm 11mm; box-shadow:0 10px 30px rgba(15,23,42,.08); }
  .hero{ display:grid; grid-template-columns:minmax(0,1.25fr) minmax(220px,.75fr); gap:12px; align-items:stretch; }
  .hero-main,.hero-total{ border:1px solid #dbe5ef; border-radius:16px; padding:14px 16px; background:linear-gradient(180deg,#f8fbff 0%,#ffffff 100%); }
  .eyebrow{ font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:#64748b; }
  .hero-badges{ display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; }
  .hero-badge{ display:inline-flex; align-items:center; min-height:28px; padding:4px 10px; border-radius:999px; border:1px solid rgba(59,130,246,.24); background:rgba(59,130,246,.12); color:#1d4ed8; font-size:11px; font-weight:900; letter-spacing:.04em; text-transform:uppercase; }
  .hero-badge.is-warm{ border-color:rgba(234,88,12,.24); background:rgba(234,88,12,.10); color:#c2410c; }
  .hero-badge.is-green{ border-color:rgba(34,197,94,.28); background:rgba(34,197,94,.12); color:#166534; }
  .title{ margin:8px 0 0; font-size:28px; line-height:1.08; font-weight:900; }
  .subtitle{ margin:8px 0 0; font-size:13px; line-height:1.45; color:#475569; }
  .hero-total__label{ font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:#64748b; }
  .hero-total__value{ margin-top:8px; font-size:24px; line-height:1.15; font-weight:900; color:#166534; white-space:nowrap; }
  .hero-total__meta{ margin-top:10px; font-size:12px; line-height:1.45; color:#475569; }
  .meta{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-top:12px; }
  .meta-card,.section{ border:1px solid #dbe5ef; border-radius:14px; padding:12px 14px; background:linear-gradient(180deg,#f8fbff 0%,#ffffff 100%); }
  .meta-card__label{ font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#64748b; }
  .meta-card__value{ margin-top:5px; font-size:16px; font-weight:800; overflow-wrap:anywhere; }
  .grid{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:12px; }
  .section-title{ margin:0 0 10px; font-size:16px; font-weight:900; }
  .quote-pdf-row{ display:grid; grid-template-columns:150px minmax(0,1fr); gap:10px; padding:6px 0; border-bottom:1px solid rgba(219,229,239,.9); }
  .quote-pdf-row:last-child{ border-bottom:none; padding-bottom:0; }
  .quote-pdf-row__label{ font-size:12px; font-weight:800; color:#64748b; }
  .quote-pdf-row__value{ font-size:14px; font-weight:700; line-height:1.35; overflow-wrap:anywhere; }
  .full{ margin-top:12px; }
  .quote-pdf-list{ list-style:none; margin:0; padding:0; }
  .quote-pdf-list li{ padding:5px 0; border-bottom:1px solid #dbe5ef; break-inside:avoid; font-size:13px; }
  .quote-pdf-list li:last-child{ border-bottom:none; padding-bottom:0; }
  .quote-pdf-empty{ color:#64748b; font-style:italic; }
  .footer{ margin-top:12px; font-size:11px; color:#64748b; text-align:right; }
  @media print{
    body{ background:#fff; }
    .sheet{ border:none; border-radius:0; box-shadow:none; padding:0; }
    .section-title{ break-after:avoid; }
  }
</style>
</head>
<body>
  <main class="sheet">
    <section class="hero">
      <div class="hero-main">
        <div class="eyebrow">${escapeHtml(badge)} dla klienta</div>
        <h1 class="title">${escapeHtml(title)}</h1>
        ${preliminary?'<p class="subtitle">Kwota orientacyjna, do potwierdzenia po pomiarze i ustaleniu ostatecznego zakresu.</p>':''}
        <div class="hero-badges">
          <span class="hero-badge is-warm">${preliminary?escapeHtml(badge):'Wycena końcowa'}</span>
          <span class="hero-badge ${selectedByClient ? 'is-green' : ''}">${escapeHtml(selectedByClient ? 'Zaakceptowana' : 'Przygotowana do prezentacji')}</span>
          ${versionName ? `<span class="hero-badge">${escapeHtml(versionName)}</span>` : ''}
        </div>
      </div>
      <div class="hero-total">
        <div class="hero-total__label">${preliminary?'Szacunkowa wartość':'Cena oferty'}</div>
        <div class="hero-total__value">${escapeHtml(clientMoney(grand))}</div>
        <div class="hero-total__meta">Data wyceny: ${escapeHtml(formatDateTime(snap && snap.generatedAt))}<br/>Pomieszczenia: ${escapeHtml(roomLabels.join(', ') || '—')}<br/>Zakres: ${escapeHtml(scopeLabel)}</div>
      </div>
    </section>

    <section class="meta">
      <div class="meta-card">
        <div class="meta-card__label">Klient</div>
        <div class="meta-card__value">${escapeHtml(investorLabel || '—')}</div>
      </div>
      <div class="meta-card">
        <div class="meta-card__label">Projekt</div>
        <div class="meta-card__value">${escapeHtml(title)}</div>
      </div>
      <div class="meta-card">
        <div class="meta-card__label">Zakres elementów</div>
        <div class="meta-card__value">${escapeHtml(scopeLabel)}</div>
      </div>
    </section>

    <section class="grid">
      <div class="section">
        <h2 class="section-title">Warunki oferty</h2>
        ${buildCommercialRows(commercial, preliminary, selectedByClient, versionName)}
      </div>
      <div class="section">
        <h2 class="section-title">Podsumowanie handlowe</h2>
        ${row(preliminary?'Szacunkowa wartość':'Cena oferty', clientMoney(grand))}
        ${totals.paidMeasurement>0?row('Wpłacono za pomiar',clientMoney(totals.paidMeasurement))+row('Pozostało do zapłaty',clientMoney(totals.amountDue)):''}
        ${row('Pomieszczenia', roomLabels.join(', ') || '—')}
        ${row('Zakres', scopeLabel)}
      </div>
    </section>

    ${buildListSection('Materiały / kolory', materialsHtml, 'Brak materiałów w tej ofercie.')}
    ${finishesHtml?buildListSection('Blaty i wykończenie', finishesHtml):''}
    ${servicesHtml?buildListSection('Usługi ujęte w cenie', servicesHtml):''}

    <div class="footer">Wygenerowano z meble-app</div>
  </main>
</body>
</html>`;
  }

  function openPrintView(html,onWindow){
    if(FC.rozrysPrint && typeof FC.rozrysPrint.openPrintView === 'function'){
      FC.rozrysPrint.openPrintView(html,{onWindow});
      return true;
    }
    try{
      const win = window.open('', '_blank');
      if(!win) return false;
      onWindow?.(win);
      win.document.open();
      win.document.write(String(html || ''));
      win.document.close();
      win.focus();
      setTimeout(()=>{ try{ win.print(); }catch(_){ } }, 120);
      return true;
    }catch(_){
      return false;
    }
  }

  function openQuotePdf(snapshot,options){
    const snap = normalizeSnapshot(snapshot);
    const hasLines = !!(snap && snap.lines && (Array.isArray(snap.lines.materials) || Array.isArray(snap.lines.accessories) || Array.isArray(snap.lines.agdServices) || Array.isArray(snap.lines.quoteRates) || Array.isArray(snap.lines.elements)));
    if(!hasLines){
      try{ FC.infoBox && FC.infoBox.open && FC.infoBox.open({ title:'Brak wyceny', message:'Najpierw wygeneruj wycenę, aby przygotować PDF dla klienta.' }); }catch(_){ }
      return false;
    }
    return openPrintView(buildPrintHtml(snap,options),options?.onWindow);
  }

  function buildInternalPrintHtml(snapshot){
    const snap=normalizeSnapshot(snapshot);
    const api=FC.quoteCalculationRegister;
    const register=api.getRegister(snap);
    const totals=snap.totals||{};
    const version=FC.quoteSnapshotStore?.getEffectiveVersionName?.(snap)||snap.commercial?.versionName||'';
    const rows=register.lines||[];
    const cell=value=>'<td>'+escapeHtml(value)+'</td>';
    const details=rows.map(line=>{
      const group=api.logisticsGroup(line)||line.sectionLabel;
      const quantity=[api.exactNumber(line.quantity),line.unit].filter(Boolean).join(' ');
      const facts=[quantity,line.hours>0?api.timeText(line.hours):'',line.hourlyRate>0?clientMoney(line.hourlyRate)+'/h':''].filter(Boolean).join(' • ');
      const notes=[api.logisticsRoute(line),line.note,api.describeSavedCalculation(line),...(line.warnings||[])].filter(Boolean);
      return '<tr>'+cell(group)+cell(api.displayLineName(line))+cell(facts)+cell(clientMoney(line.total))
        +'<td>'+notes.map(note=>'<div>'+escapeHtml(note)+'</div>').join('')+'</td></tr>';
    }).join('');
    return `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Kosztorys roboczy</title>
      <style>@page{size:A4;margin:13mm}body{font:10pt/1.35 Arial,sans-serif;color:#14232a}
      h1,h2{break-after:avoid}table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:9pt}
      th,td{padding:5px;text-align:left;vertical-align:top;border-bottom:1px solid #dfe7e5;overflow-wrap:break-word}
      th{background:#edf4f3}thead{display:table-header-group}tr{break-inside:avoid}
      .section{columns:2}li{break-inside:avoid}td:nth-child(4){white-space:nowrap}</style>
      <h1>Kosztorys roboczy</h1><p>${escapeHtml(snap.project?.title||'')} · ${escapeHtml(version)} · ${escapeHtml(formatDateTime(snap.generatedAt))}</p>
      <ul class="section">${api.costSections(register,totals).map(([label,amount])=>'<li>'+escapeHtml(label+' — '+clientMoney(amount))+'</li>').join('')}</ul>
      <p>Suma przed rabatem ${escapeHtml(clientMoney(totals.subtotal))} · Rabat ${escapeHtml(clientMoney(totals.discount))} · <strong>Razem ${escapeHtml(clientMoney(totals.grand))}</strong></p>
      <h2>Pozycje i wyliczenia</h2><table>
      <colgroup><col style="width:14%"><col style="width:23%"><col style="width:16%"><col style="width:12%"><col style="width:35%"></colgroup>
      <thead><tr><th>Dział</th><th>Pozycja</th><th>Ilość, czas i stawka</th><th>Koszt</th><th>Źródło i obliczenie</th></tr></thead>
      <tbody>${details}</tbody></table></html>`;
  }

  const agreementFields=[['number','Numer umowy'],['date','Data i miejsce zawarcia'],['company','Wykonawca i adres'],
    ['customer','Zamawiający i adres'],['place','Adres montażu'],['scope','Zakres wykonania i montażu',true],
    ['deadline','Terminy realizacji i montażu'],['payment','Warunki płatności',true],['acceptance','Zasady odbioru',true],
    ['notes','Pozostałe ustalenia',true,false]];
  const warrantyFields=[['number','Numer karty gwarancyjnej'],['date','Data wystawienia'],['company','Gwarant i adres'],
    ['customer','Klient'],['scope','Meble objęte gwarancją',true],['period','Okres gwarancji i początek jego biegu'],
    ['territory','Obszar obowiązywania'],['notice','Kontakt i sposób zgłoszenia reklamacji',true],
    ['obligations','Obowiązki gwaranta i warunki gwarancji',true]];
  const titles={agreement:'Umowa wykonania i montażu',warranty:'Karta gwarancyjna'};

  function businessHtml(snapshot,kind,values){
    const agreement=kind==='agreement', title=titles[kind];
    const fields=agreement?agreementFields:warrantyFields;
    const version=FC.quoteSnapshotStore?.getEffectiveVersionName?.(snapshot)||snapshot.commercial?.versionName||'';
    return `<!doctype html><html lang="pl"><meta charset="utf-8"><title>${title}</title>
      <style>@page{size:A4;margin:16mm}body{font:11pt/1.45 Arial,sans-serif;color:#14232a}header{border-bottom:2px solid #197266}
      h1{font-size:21pt}dl>div{border-bottom:1px solid #dfe7e5;padding:7px 0;break-inside:avoid}
      dt{font-weight:bold}dd{margin:2px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
      footer{display:flex;gap:40pt;margin-top:64pt;break-inside:avoid}footer span{flex:1;border-top:1px solid #677b85;padding-top:6pt}</style>
      <header><h1>${title}</h1></header><dl>${fields.filter(([key])=>values[key]).map(([key,label])=>
        `<div><dt>${label}</dt><dd>${escapeHtml(values[key])}</dd></div>`).join('')}
      ${version?`<div><dt>Wariant oferty</dt><dd>${escapeHtml(version)}</dd></div>`:''}
      ${agreement?`<div><dt>Wynagrodzenie według oferty</dt><dd>${escapeHtml(money(snapshot.totals.grand))}</dd></div>`:''}</dl>
      ${agreement?'':'<p>Gwarancja nie wyłącza, nie ogranicza ani nie zawiesza uprawnień kupującego wynikających z przepisów o niezgodności towaru z umową. Środki ochrony prawnej z tego tytułu przysługują kupującemu z mocy prawa i na koszt sprzedawcy.</p>'}
      <footer><span>${agreement?'Wykonawca':'Gwarant'}</span>${agreement?'<span>Zamawiający</span>':''}</footer></html>`;
  }

  function openDocuments(snapshot){
    const snap=normalizeSnapshot(snapshot);
    if(!snap?.lines||snap.meta?.offlineUnconfirmed)return false;
    const {node}=FC.drawingEditorControls;
    const dialog=node('dialog',{class:'drawing2d-document-dialog','aria-label':'Dokumenty PDF'});
    const body=node('div',{class:'drawing2d-form-fields'});
    const close=node('button',{type:'button'},'Zamknij');
    close.addEventListener('click',()=>dialog.close());
    dialog.append(close,body);
    function print(button,run){
      // Keep window.open in the trusted click task, including on mobile.
      if(!FC.buttonWork)return run();
      return FC.buttonWork.run(button,'Przygotowywanie PDF…',()=>{
        let view;
        const result=run(win=>{view=win;});
        if(!view||view.closed||view.document.readyState==='complete')return result;
        return new Promise(resolve=>{
          const finish=()=>{clearInterval(check);resolve(result);};
          const check=setInterval(()=>{if(view.closed)finish();},500);
          view.addEventListener('load',finish,{once:true});
          view.addEventListener('pagehide',finish,{once:true});
        });
      });
    }
    function action(text,run,disabled=false,documentAction=false){
      const el=node('button',{type:'button',class:'btn'},text);
      el.disabled=disabled;
      el.addEventListener('click',documentAction?()=>print(el,run):run);
      body.append(el);
    }
    function menu(){
      body.replaceChildren(node('h2',{},'Dokumenty PDF'));
      action('Wycena wstępna',onWindow=>openQuotePdf(snap,{preliminary:true,onWindow}),false,true);
      action('Oferta',onWindow=>openQuotePdf(snap,{onWindow}),isPreliminary(snap),true);
      action('Kosztorys roboczy',onWindow=>openPrintView(buildInternalPrintHtml(snap),onWindow),false,true);
      action(titles.agreement,()=>edit('agreement'),isPreliminary(snap));
      action(titles.warranty,()=>edit('warranty'),isPreliminary(snap));
    }
    function edit(kind){
      const company=FC.companyProfile?.read()?.company||{}, investor=snap.investor||{};
      const labels=FC.quoteSnapshotStore?.getScopeRoomLabels?.(snap)||snap.scope?.roomLabels||[];
      const customerAddress=[investor.address||investor.addressLine,[investor.postalCode,investor.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      const initial={
        company:[company.legalName||company.displayName,company.addressLine,[company.postalCode,company.city].filter(Boolean).join(' ')].filter(Boolean).join(', '),
        customer:[investor.companyName||investor.name,customerAddress].filter(Boolean).join(', '),
        place:customerAddress,scope:labels.join(', '),
        notice:kind==='warranty'?[company.email,company.phone].filter(Boolean).join(', '):'',deadline:snap.commercial?.leadTime||''
      };
      body.replaceChildren(node('h2',{},titles[kind]));
      action('Wróć do dokumentów',menu);
      const form=node('form',{class:'drawing2d-form-fields'});
      for(const [name,title,multiline,required=true] of kind==='agreement'?agreementFields:warrantyFields){
        const label=node('label',{},title), field=node(multiline?'textarea':'input',{name,maxlength:multiline?4000:300});
        field.required=required;field.value=initial[name]||'';
        label.append(field);form.append(label);
      }
      form.append(node('button',{type:'submit',class:'btn-primary'},'Otwórz wydruk PDF'));
      form.addEventListener('submit',event=>{
        event.preventDefault();
        const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
        if([...form.elements].some(el=>el.required&&!values[el.name])){
          FC.infoBox.open({title:'Uzupełnij dokument',message:'Wpisz wszystkie wymagane dane.',okOnly:true});
          return;
        }
        print(event.submitter||form.querySelector('button'),onWindow=>openPrintView(businessHtml(snap,kind,values),onWindow));
      });
      body.append(form);
    }
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    menu();
    dialog.showModal();
    return true;
  }

  FC.quotePdf = {
    buildPrintHtml,
    buildInternalPrintHtml,
    openQuotePdf,
    openDocuments,
    openPrintView,
    businessHtml,
  };
})();
