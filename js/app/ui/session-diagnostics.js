// Temporary operator observation. Never a permission to save, cancel or recover.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  function authorized(){
    try{
      const d=Object.getOwnPropertyDescriptor(window,'__FC_MAIN_ACCESS__');
      return !!d && d.writable===false && d.configurable===false && d.value.isValid()===true;
    }catch(_){return false;}
  }
  const flag=x=>x===true?'TAK':x===false?'NIE':'?';
  function format(r){
    if(r.status!=='READ_ONLY')return 'Odmowa diagnostyki: '+r.status+'\nNie odczytano kompletnego raportu.\nNie zmieniono danych ani sesji.';
    return [
      'Tylko odczyt — nie odblokowuje sesji.',
      'Kod: '+r.code,
      ...(r.localFirst?.status==='READ_ONLY'?['LOCAL-FIRST: '+r.localFirst.stage+' / '+(r.localFirst.code||'NONE')+' | Transfer: '+r.localFirst.transferStatus,
       'Pierwszy błąd startu: '+(r.localFirst.firstError?r.localFirst.firstError.stage+' / '+r.localFirst.firstError.code:'NONE'),
       'Konflikt aliasów: '+(r.localFirst.aliasConflict?r.localFirst.aliasConflict.domain+' | klucze: '+(r.localFirst.aliasConflict.keys.length===2?r.localFirst.aliasConflict.keys.join(' / '):'UNKNOWN'):'NONE'),
       'project-transfer-blocked: '+(r.localFirst.projectTransferBlocked?r.localFirst.projectTransferBlocked.stage+' / '+r.localFirst.projectTransferBlocked.code:'NONE')]:r.localFirst?['LOCAL-FIRST: UNAVAILABLE']:[]),
      ...(r.localFirst?.globalConsistency?[FC.globalDataDiagnostics?.format(r.localFirst.globalConsistency)||'DANE GLOBALNE: BLOCKED']:[]),
      'Otwarcie inwestora: '+r.investorOpen.stage+' / '+r.investorOpen.outcome+' / '+r.investorOpen.code,
      'Pasujące projekty: '+(r.investorOpen.candidateProjects??'?')+' | Brak historycznej metadanej: '+flag(r.investorOpen.legacyOwnerAbsent),
      'Kod uruchomiony (identyfikatory modułów, nie SHA wydania): '+Object.entries(r.runningCode).map(([key,value])=>key+'='+value).join(', '),
      'Obiekt sesji RAM: '+flag(r.ram)+' | Trwała: '+flag(r.durable),
      ...(r.storageSizes?storageLines(r.storageSizes):[]),
      'Storage: '+r.storage+' | Schemat: '+(r.schema??'?'),
      'Payload: '+flag(r.present)+' | Aktywna: '+flag(r.active),
      'Snapshot kompletny: '+flag(r.requiredKeys),
      'Struktura dowodu: '+flag(r.payloadShape),
      'Właściciel: '+flag(r.ownerMatch),
      'Projekt/inwestor/pokój: '+flag(r.contextMatch),
      'RAM = payload: '+flag(r.ramMatch),
      'UI RAM: '+flag(r.uiRam)+' | UI = zapis: '+flag(r.uiStoredMatch),
      'Potwierdzona rewizja znana: '+flag(r.expectedKnown),
      'C = B (baseline): '+flag(r.CB),
      'C = E (potwierdzona): '+flag(r.CE),
      'Ustawienia nieskopowane: '+flag(r.partsMatch),
      'Niedokończona operacja: '+flag(r.pending),
      'To obserwacja, nie zgoda na zapis lub rollback.',
    ].concat(r.usage?usageLines(r):[]).join('\n');
  }
  function storageLines(s){
    const lines=['','NAJWIĘKSZE MAGAZYNY PAMIĘCI'];
    if(s.status!=='READ_ONLY'||s.complete!==true)return lines.concat('Pomiar: NIEKOMPLETNY ('+s.status+').','Tryb: TYLKO ODCZYT');
    if(!s.top.length)lines.push('Brak kluczy.');
    s.top.slice(0,5).forEach(row=>lines.push(row.rank+'. '+row.key+' — '+((row.valueUnits*2)/1024).toFixed(1)+' KiB'));
    if(s.top.length>5)lines.push('Pozostałe pozycje w kopiowanym raporcie (do 10).');
    return lines.concat('Pomiar: KOMPLETNY','Tryb: TYLKO ODCZYT','To rozmiar tekstu, nie limit quota ani zgoda na usunięcie.');
  }
  function usageLines(r){
    const u=r.usage;
    const size=units=>units==null?'?':((units*2)/1024).toFixed(1)+' KiB';
    if(u.status!=='MEASURED')return ['Pomiar rozmiaru tekstu: '+u.status+' (bez próby zapisu).'];
    const labels={session:'Sesja',projects:'Projekty',investors:'Inwestorzy',catalogs:'Katalogi i cenniki',history:'Historia ofert',backups:'Kopie bezpieczeństwa',other:'Pozostałe'};
    return [
      'Rozmiar tekstu UTF-16 (~2 bajty/jednostkę), nie pomiar wolnego miejsca:',
      'Łącznie: '+size(u.totalUnits),
      ...Object.entries(labels).map(([key,label])=>label+': '+size(u.categories[key].units)),
      'Największa wartość: '+size(u.largestValueUnits),
      'Rekordy projektów: '+(u.projectCount??'?')+' | największy: '+size(u.largestProjectUnits),
      'Bieżący rekord projektu: '+size(u.currentProjectUnits),
      'Zapisany payload sesji: '+size(u.sessionPayloadUnits),
      'Aktywna sesja RAM: '+flag(r.ramActive)+' | szacowany payload: '+size(u.ramPayloadUnitsEstimate),
      'Szacowany przyrost tekstu sesji: '+size(u.replacementNetUnitsEstimate),
      'Limit quota i tymczasowy koszt aktualizacji klucza: nieznane.',
      'Obiekt RAM nie dowodzi niezapisanej edycji. Brak payloadu nie dowodzi utraty projektu.',
    ];
  }
  function present(){
    const report=FC.sessionDiagnosticsReadonly(window,{storageUsage:true});
    const metrics=report.status==='READ_ONLY'&&authorized()?FC.applicationStartup?.startupMetrics?.():null;
    const lines=[format(report)];
    if(metrics){
      const seconds=ms=>(ms/1000).toFixed(2).replace('.',',')+' s';
      if(Number.isFinite(metrics.localStartMs))lines.push('Start z lokalną listą projektów · '+seconds(metrics.localStartMs));
      if(Number.isFinite(metrics.loadBusinessMs))lines.push('Od potwierdzenia dostępu do gotowości aplikacji · '+seconds(metrics.loadBusinessMs));
      if(metrics.snapshots){
        const {before,after}=metrics.snapshots;
        lines.push('Różne projekty · '+metrics.uniqueProjects+' · ponowne sprawdzenia · '+Object.values(metrics.repeats).reduce((sum,n)=>sum+n,0));
        lines.push('Lokalne odczyty przed obsługą kolejki · '+seconds(before.ms)+' · po obsłudze · '+seconds(after.ms));
        lines.push('W tym odczyt bazy · '+seconds(before.transactionMs+after.transactionMs)+' · kontrola integralności · '+seconds(before.verifyMs+after.verifyMs));
      }
      lines.push('Start · ustawienia i cenniki '+seconds(metrics.catalogMs));
      metrics.passes.forEach((pass,i)=>lines.push('Synchronizacja '+(i+1)+' · '+seconds(pass.ms)+' · potwierdzone '+pass.checked+' / '+pass.projects+' · zmienione '+pass.changed));
      lines.push('Lista w chmurze '+seconds(metrics.registryMs)+' · odczyty z urządzenia '+seconds(metrics.localMs)+' · odczyty z chmury '+seconds(metrics.cloudReadMs));
    }
    const text=lines.join('\n');
    FC.infoBox.open({title:'Diagnostyka sesji',message:text,okOnly:true,sessionDiagnosticReport:true,
      sessionRecovery:report.status==='READ_ONLY'&&authorized(),
      secondaryAction:report.status==='READ_ONLY'?{text:'Kopiuj raport',async run({button,body}){
        if(!authorized()){body.textContent=format({status:'AUTH_DENIED'});button.disabled=true;return;}
        try{
          if(!navigator.clipboard || typeof navigator.clipboard.writeText!=='function')throw Error('CLIPBOARD_UNAVAILABLE');
          await navigator.clipboard.writeText(JSON.stringify(metrics?{...report,startup:metrics}:report));
          body.textContent=text+'\nSkopiowano raport.';
        }catch(_){body.textContent=text+'\nSchowek niedostępny — zrób zrzut ekranu.';}
      }}:null});
  }
  function open(){
    const inspect=FC.applicationStartup?.inspectGlobalConsistency;
    if(typeof inspect==='function'&&authorized())return Promise.resolve(inspect()).then(present,present);
    return present();
  }
  FC.sessionDiagnostics={open};
})();
