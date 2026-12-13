(function(){
  'use strict';
  const FC=window.FC, f=FC.companyFinance;
  const {h}=FC.dataSettingsDom;
  const {field,check,choices,line,button,section,money}=FC.financeView;
  function quoteName(q){return q.commercial?.versionName||q.name||q.id;}
  function planFields(parent,j,draw){
    line(parent,'Cena oferty brutto',money(j.gross));
    if(j.frozen||j.basisVersion&&f.result(j).profit!==null){
      const plan=f.result(j);
      line(parent,'Planowany wynik przed podatkiem',money(plan.profit));return;
    }
    field(parent,'VAT sprzedaży (%)',j,'vat',{max:100});
    field(parent,'Plan warsztatu (osobogodziny)',j,'workshop');
    field(parent,'Plan montażu (godziny ekipy)',j,'assembly');
    field(parent,'Planowana liczebność ekipy',j,'crew',{integer:true});
    field(parent,'Dodatkowe osobogodziny pomocnika',j,'helper');
    field(parent,'Koszt zatrudnienia na osobogodzinę (zł)',j,'labor');
    field(parent,'Koszty wspólne na osobogodzinę (zł)',j,'shared');
    for(const row of j.sales){
      field(parent,'Część ceny po rabacie (brutto)',row,'gross');field(parent,'VAT tej części (%)',row,'vat',{max:100});
      button(parent,'Usuń część sprzedaży',()=>{j.sales=j.sales.filter(x=>x!==row);draw();});
    }
    button(parent,'Podziel sprzedaż według VAT',()=>{j.sales.push({gross:'',vat:''});draw();});
    check(parent,'Plan obejmuje wszystkie zakupy i usługi bezpośrednie',j,'planConfirmed');
  }
  function purchaseRows(parent,j,draw,settings,draft){
    const coverage=f.invoiceCoverage(j);
    for(const row of j.purchases){
      const p=section(parent,row.name||'Zakup');
      const prepared=j.frozen||j.basisVersion&&f.value(row.plan)!==null;
      if(!prepared || row.extra){
        field(p,'Nazwa zakupu',row,'name',{type:'text'});
        choices(p,'Rodzaj',row,'kind',[['material','Materiały i okucia'],['other','Usługa lub inny wydatek']]);
        if(!row.extra)field(p,'Planowana cena zakupu brutto (zł)',row,'plan');
        field(p,'VAT zakupu (%)',row,'vat',{max:100}).placeholder='23';
        field(p,'Odliczana część VAT (%)',row,'deduction',{max:100});
        if(!coverage.covered.has(row.id))button(p,'Usuń zakup',()=>{j.purchases=j.purchases.filter(x=>x!==row);draw();});
      }else line(p,row.source==='reserve'?'Rezerwa brutto':row.estimated?'Szacowany zakup brutto':row.source==='manual'?'Plan wpisany ręcznie':'Plan brutto z wyceny',money(f.value(row.plan)));
      if(row.stockSuggestion){
        const {packs,packMm,order}=row.stockSuggestion;
        line(p,'Proponowany zakup według stanu zapasu z dnia wyceny',packs+' × '+packMm+' mm · '+order+' mb');
      }
      if(f.value(row.planEconomic)!==null)line(p,'Planowany koszt po VAT',money(f.value(row.planEconomic)));
      const covered=coverage.covered.has(row.id);
      if(covered)line(p,'Źródło kosztu','Faktura zbiorcza');
      const imported=row.importedLots||[];
      const stock=row.stockLots||[];
      if(stock.length)line(p,'Z magazynu',stock.reduce((sum,lot)=>sum+lot.quantity,0)+' '+row.unit+
        ' · '+money(stock.reduce((sum,lot)=>sum+lot.economic,0))+(stock.some(lot=>lot.estimated)?' · szacunek':''));
      if(imported.length){
        const qty=imported.reduce((sum,lot)=>sum+lot.quantity,0);
        line(p,'Z importu faktur',qty+' / '+row.quantity+' '+row.unit+' · '+imported.map(lot=>lot.number).join(', '));
      }
      const source=h('p',{class:'finance-result-sources'});
      const describe=()=>{source.textContent=covered?'':f.value(row.actual)!==null?'Z faktury':
        row.source==='reserve'?'Rezerwa z wyceny':row.extra?'Brak wydatku':'Z planu';};
      const actual=field(p,'Rzeczywista kwota brutto (zł) · puste zostawia plan',row,'actual',{change:()=>{
        if(f.value(row.actual)!==null&&f.percent(row.actualDeduction)===null&&f.percent(row.deduction)===null){
          const deduction=f.percent(settings.deduction);
          if(deduction!==null){row.actualDeduction=deduction;actualDeduction.value=deduction;}
        }
        describe();
      }});
      const actualVat=field(p,'Rzeczywisty VAT (%)',row,'actualVat',{max:100});
      actualVat.placeholder=String(f.percent(row.vat)??23);
      const actualDeduction=field(p,'Wyjątek odliczenia VAT (%)',row,'actualDeduction',{max:100});
      actualDeduction.placeholder=String(f.percent(row.deduction)??f.percent(settings.deduction)??'');
      actual.disabled=actualVat.disabled=actualDeduction.disabled=covered||imported.length>0||stock.length>0;
      describe();p.appendChild(source);
      if(j.frozen&&!j.closed&&row.catalogId&&row.quantity>0&&!covered&&f.value(row.actual)===null&&!row.extra)
        stockUse(p,row,draft,draw);
    }
    button(parent,'Dodaj wydatek poza planem',()=>{
      j.purchases.push({id:crypto.randomUUID(),name:'Dodatkowy wydatek',kind:'other',source:'manual',extra:true,plan:'0',actual:'',
        vat:f.percent(settings.buyVat)??23,deduction:f.percent(settings.deduction)??''});draw();
    });
    for(const invoice of j.invoices||[]){
      const detail=section(parent,invoice.name||'Faktura zbiorcza');
      field(detail,'Nazwa lub numer faktury',invoice,'name',{type:'text'});
      field(detail,'Kwota brutto zastępująca wybrane pozycje',invoice,'gross');
      field(detail,'VAT tej części faktury (%)',invoice,'vat',{max:100}).placeholder='23';
      field(detail,'Odliczenie VAT (%)',invoice,'deduction',{max:100}).placeholder=String(j.purchaseDeduction??'');
      detail.appendChild(h('p',{class:'muted',text:'Zaznacz pozycje o tym samym rodzaju kosztu i stawce VAT. Dokument z różnymi stawkami można wpisać w częściach.'}));
      for(const row of j.purchases.filter(row=>row.id&&!row.extra)){
        const selected={checked:invoice.rows.includes(row.id)};
        check(detail,row.name,selected,'checked',()=>{
          invoice.rows=selected.checked?[...invoice.rows,row.id]:invoice.rows.filter(id=>id!==row.id);
        });
        const input=detail.lastElementChild.querySelector('input');
        input.disabled=!selected.checked&&(f.value(row.actual)!==null||!!row.importedLots?.length||!!row.stockLots?.length||(j.invoices||[]).some(other=>other!==invoice&&other.rows.includes(row.id)));
      }
      button(detail,'Usuń fakturę zbiorczą',()=>{j.invoices=j.invoices.filter(x=>x!==invoice);draw();});
    }
    if(j.purchases.some(row=>!row.extra))button(parent,'Dodaj fakturę za kilka pozycji',()=>{
      for(const row of j.purchases)if(!row.id)row.id=crypto.randomUUID();
      (j.invoices??=[]).push({id:crypto.randomUUID(),name:'Faktura zbiorcza',rows:[],gross:'',
        vat:f.percent(settings.buyVat)??23,deduction:f.percent(settings.deduction)??''});
      draw();
    });
  }
  function stockUse(parent,row,draft,draw){
    const stock=FC.magazyn;
    if(!stock?.prepareUse)return;
    const pending=draft.pendingStock||[];
    const rows=stock.getAll().sheets.filter(s=>s.material===row.catalogId&&s.qty>0&&!pending.some(x=>x.snapshot.id===s.id));
    if(!rows.length)return;
    const box=section(parent,'Potwierdź użycie zapasu');
    const pick=h('select',{class:'data-settings-form-control'},rows.map(s=>{
      const type=s.stockType||'sheet',suggested=row.stockIds?.includes(s.id);
      const size=stock.dimensional(type)?s.width+' × '+s.height+' mm':stock.lengthStock(type)?s.width+' mm':'';
      return h('option',{value:s.id,text:[suggested?'Z ROZRYSU':'',stock.categories[type],size,s.qty+' szt.'].filter(Boolean).join(' · ')});
    }));
    box.appendChild(h('label',{class:'data-settings-form-field'},[h('span',{text:'Partia magazynowa'}),pick]));
    const draftUse={qty:'1'};
    field(box,'Ile zużyto (sztuk lub mb dla odcinków)',draftUse,'qty',{min:0.001});
    button(box,'Dodaj rozchód do zapisu',()=>{
      try{
        const selected=rows.find(s=>s.id===pick.value);
        const use=stock.prepareUse(selected,row,draftUse.qty);
        (row.stockLots??=[]).push(use.lot);
        (draft.pendingStock??=[]).push(use);
        draw();
      }catch(error){FC.dataSettingsDom.info('Sprawdź rozchód',error.message);}
    });
  }
  function report(parent,j){
    const planned=f.result(j),r=f.result(j,true);
    parent.textContent='';
    const hasActual=r.actualPurchases>0||r.actualWorkshop||r.actualAssembly||r.actualHelper||r.actualRevenue||r.stagesMeasured>0;
    const label=resultLabel(r);
    if(planned.profit!==null)FC.financeView.renderStatement(parent,planned,{assumptions:j.assumptions||[],estimated:!j.frozen||planned.reservePurchases>0||planned.estimatedTax});
    if(hasActual&&r.profit!==null)FC.financeView.renderStatement(parent,r,{actual:true,estimated:!r.confirmed});
    const purchases=r.actualPurchases?(r.plannedPurchases?'Zakupy częściowo z faktur':'Zakupy z faktur'):'Zakupy z wyceny';
    const assemblyStatus=r.skippedAssembly?'pominięty':r.actualAssembly?'rzeczywisty':'z wyceny';
    line(parent,label,purchases+' · montaż '+assemblyStatus+' · warsztat '+(r.actualWorkshop?'rzeczywisty':'z wyceny'));
    if(!r.actualAssembly&&j.days.length){
      const done=j.days.reduce((total,d)=>total+(f.value(d.hours)??0)*(f.value(d.people)??0),0);
      line(parent,'Montaż w toku',done.toFixed(1)+' osobogodz. wpisanych · do planu '+Math.max(0,planned.assembly-done).toFixed(1)+' osobogodz.');
    }
    if(r.profit!==null && f.value(j.incomeTax)!==null)line(parent,'Po przypisanym podatku dochodowym',money(r.profit-f.value(j.incomeTax))+(r.confirmed?'':' • szacunek'));
    if(r.gaps.length)line(parent,'Brak danych',Array.from(new Set(r.gaps)).join(', '));
    if(planned.profit!==null && r.profit!==null && hasActual){
      line(parent,'Odchylenie wyniku od planu',money(r.profit-planned.profit));
      line(parent,'Różnica kosztu zakupów i usług',money(r.materials+r.other-planned.materials-planned.other));
      line(parent,'Warsztat • plan / wykonanie',planned.workshop+' / '+r.workshop+' osoboh');
      line(parent,'Montaż • plan / wykonanie',planned.assembly+' / '+r.assembly+' osoboh');
    }
  }
  function resultLabel(r){
    if(r.confirmed)return 'W pełni rozliczone';
    return r.actualPurchases||r.actualWorkshop||r.actualAssembly||r.actualRevenue||r.stagesMeasured?'Częściowo według wykonania':'Szacunek';
  }
  function downloadInvoicePlan(jobs,register=[]){
    const matching=new Map();
    for(const doc of register)for(const row of doc.lines)for(const match of row.assignments){
      const job=jobs.find(job=>job.id===match.jobId);
      const purchase=job?.purchases.find(p=>p.id===match.purchaseId);
      if(!purchase)continue;
      const item={supplier:doc.supplier,documentSku:row.sku,documentName:row.name,planSku:purchase.sku||'',planName:purchase.name};
      matching.set(JSON.stringify(item),item);
    }
    const offers=jobs.filter(job=>job.frozen).map(job=>({jobId:job.id,
      purchases:job.purchases.filter(row=>row.id&&row.quantity>0&&!row.extra).map(row=>({
        purchaseId:row.id,item:row.name,sku:row.sku||'',quantity:row.quantity,unit:row.unit,plannedGross:row.plan,
      }))}));
    const payload={schema:'meble-supplier-plan-1',offers,confirmedSkuMappings:[...matching.values()]};
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    const anchor=h('a',{href:url,download:'meble-plan-zakupow.json'});
    anchor.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }

  function invoiceReceipt(parent,doc,row,draft,draw){
    const stock=FC.magazyn,remainder=FC.businessCosts.invoiceRemainder(row);
    if(row.receipt){
      line(parent,row.name,'Przyjęcie na magazyn · '+row.receipt.quantity+' '+row.unit+' · '+money(row.receipt.economic)+' kosztu');
      return;
    }
    if(!stock||!remainder.quantity)return;
    const area=section(parent,row.name+' · pozostało '+remainder.quantity+' '+row.unit);
    line(area,'Pozostała kwota brutto',money(remainder.gross));
    const type=h('select',{class:'data-settings-form-control'},Object.entries(stock.categories).map(([value,text])=>h('option',{value,text})));
    const item=h('select',{class:'data-settings-form-control'});
    for(const [text,select] of [['Rodzaj zapasu',type],['Odpowiadająca pozycja cennika',item]]){
      area.appendChild(h('label',{class:'data-settings-form-field'},[h('span',{text}),select]));
    }
    const values={width:'',height:'',deduction:''};
    const width=field(area,'Długość sztuki (mm)',values,'width');
    const height=field(area,'Szerokość sztuki (mm)',values,'height');
    field(area,'Odliczenie VAT (%) · puste = ustawienie firmy',values,'deduction',{max:100});
    const fillSize=()=>{
      const selected=stock.catalogRows(type.value).find(entry=>entry.id===item.value);
      width.value=values.width=selected?.sheetWidthMm||'';
      height.value=values.height=selected?.sheetHeightMm||'';
    };
    const fillItems=()=>{
      const items=stock.catalogRows(type.value);
      item.replaceChildren(h('option',{value:'',text:'Wybierz pozycję'}),
        ...items.map(entry=>h('option',{value:entry.id,text:[entry.symbol,entry.name].filter(Boolean).join(' · ')})));
      const exact=items.filter(entry=>row.sku&&entry.symbol?.toUpperCase()===row.sku.toUpperCase());
      if(exact.length===1)item.value=exact[0].id;
      width.closest('label').hidden=!stock.dimensional(type.value)&&!stock.lengthStock(type.value);
      height.closest('label').hidden=!stock.dimensional(type.value);
      fillSize();
    };
    type.addEventListener('change',fillItems);
    item.addEventListener('change',fillSize);
    fillItems();
    button(area,'Przyjmij pozostałość na magazyn przy zapisie',()=>{
      try{
        if(values.deduction!==''&&f.percent(values.deduction)===null)throw Error('Podaj odliczenie od 0 do 100%.');
        const deduction=f.percent(values.deduction)??f.percent(draft.finance.deduction);
        const {receipt,stock:entry}=stock.prepareReceipt(doc,row,{kind:type.value,material:item.value,...values},deduction);
        row.receipt=receipt;
        (draft.pendingReceipts??=[]).push(entry);
        draw();
      }catch(error){FC.dataSettingsDom.info('Nie przyjęto zapasu',error.message);}
    });
  }

  function invoicePrice(parent,doc,row){
    const store=FC.businessCosts,catalog=FC.catalogStore,write=FC.applicationWrite;
    if(!write||!catalog||!store.invoiceCatalogChange(doc,row,catalog))return;
    button(parent,'Porównaj cenę zakupu w cenniku · '+row.name,async()=>{
      const candidate=store.invoiceCatalogChange(doc,row,catalog);
      if(!candidate)return;
      const saved=()=>store.read().invoiceRegister?.find(item=>item.key===doc.key)?.lines.find(item=>item.id===row.id);
      const sameSource=current=>['sku','gross','quantity','unit','vat'].every(key=>current?.[key]===row[key]);
      if(!sameSource(saved())){FC.dataSettingsDom.info('Zapisz rozliczenie','Dopiero po zapisie możesz przenieść cenę z tej faktury.');return;}
      const ok=await FC.dataSettingsDom.ask({title:'Zapisać cenę zakupu w cenniku?',
        message:candidate.before.name+' · '+row.unit+' · '+money(candidate.previous)+' → '+money(candidate.price)+
        '. Zachowamy narzut i ręczną cenę sprzedaży. Zapis dotyczy przyszłych wycen.'});
      if(!ok)return;
      try{
        await write.globals(()=>{
          const rows=catalog.getPriceList(candidate.kind);
          const current=rows.find(item=>item.id===candidate.before.id);
          if(!sameSource(saved())||JSON.stringify(current)!==JSON.stringify(candidate.before))
            throw Error('Cena lub dokument zmieniły się podczas potwierdzania. Otwórz aktualne porównanie.');
          catalog.savePriceList(candidate.kind,rows.map(item=>item===current?candidate.after:item));
          return true;
        });
        FC.dataSettingsDom.info('Cena zapisana','Nowe wyceny skorzystają z aktualnego cennika.');
      }catch(error){FC.dataSettingsDom.info('Sprawdź zapis cennika',error.message);}
    });
  }

  function invoiceExchange(parent,draft,draw){
    const area=section(parent,'Wymiana rozliczeń faktur z AI');
    button(area,'Pobierz plan zakupów do analizy zewnętrznej',()=>downloadInvoicePlan(draft.jobs,draft.invoiceRegister));
    const upload=h('input',{type:'file',accept:'.json,application/json'});
    area.appendChild(h('label',{class:'data-settings-form-field'},[h('span',{text:'Plik meble-invoices-1'}),upload]));
    const options={correction:false};
    check(area,'Porównaj także korektę istniejącego dokumentu',options,'correction');
    const preview=h('div');area.appendChild(preview);
    button(area,'Sprawdź i pokaż podgląd',async()=>{
      preview.textContent='';
      const file=upload.files?.[0],source=JSON.stringify(draft);
      if(!file||file.size>2*1024*1024){line(preview,'Plik','Wybierz JSON o wielkości do 2 MB.');return;}
      try{
        const patch=FC.businessCosts.prepareInvoiceImport(draft,await file.text(),options.correction);
        for(const row of patch.balance)line(preview,row.number+' · '+row.name,'Nieprzypisane '+row.quantity+' '+row.unit+' · '+money(row.gross));
        for(const j of patch.jobs){
          const before=draft.jobs.find(row=>row.id===j.id);
          if(JSON.stringify(before)===JSON.stringify(j))continue;
          line(preview,j.name,'Wynik przed importem '+money(f.result(before,true).profit)+' · po imporcie '+money(f.result(j,true).profit));
        }
        button(preview,'Zastosuj do roboczego rozliczenia',()=>{
          if(source!==JSON.stringify(draft)){line(preview,'Dane zmienione','Otwórz aktualny podgląd ponownie.');return;}
          draft.jobs=patch.jobs;draft.invoiceRegister=patch.invoiceRegister;draw();
        });
      }catch(error){line(preview,'Sprawdź plik',String(error.message||error));}
    });
    for(const doc of draft.invoiceRegister||[]){
      const document=section(area,doc.number+' · '+doc.supplier);
      for(const row of doc.lines){
        invoiceReceipt(document,doc,row,draft,draw);
        invoicePrice(document,doc,row);
      }
    }
  }
  function jobForm(card,j,draw,settings,draft){
    const body=section(card,j.name||'Realizacja');
    const summary=h('div',{class:'finance-job-result'});body.appendChild(summary);
    field(body,'Rodzaj pracy',j,'type',{type:'text'});
    planFields(section(body,'Podstawa planu'),j,draw);
    purchaseRows(section(body,'Zakupy i koszty bezpośrednie'),j,draw,settings,draft);
    const actual=section(body,'Wykonanie');
    field(actual,'Przychód końcowy brutto (puste = z oferty)',j,'actualGross');
    for(const row of j.actualSales||[]){
      field(actual,'Końcowa część ceny brutto',row,'gross');field(actual,'Końcowy VAT (%)',row,'vat',{max:100});
      button(actual,'Usuń końcową część sprzedaży',()=>{j.actualSales=j.actualSales.filter(x=>x!==row);draw();});
    }
    button(actual,'Rozbij końcową cenę według VAT',()=>{(j.actualSales??=[]).push({gross:'',vat:''});draw();});
    check(actual,'Potwierdzam końcowy przychód po korektach',j,'revenueConfirmed');
    field(actual,'Warsztat • suma osobogodzin',j,'actualWorkshop');
    field(actual,'Dodatkowa pomoc dorywcza • rzeczywiste godziny',j,'actualHelper');
    if(j.basisVersion||j.stages?.length){
      const detail=section(actual,'Pomiar, projekt, transport i wnoszenie');
      check(detail,'Rozlicz te etapy osobno od godzin warsztatu i dni montażu',j,'separateStages',draw);
      const labels={measurement:'Pomiar i dojazd na pomiar',design:'Projekt',transport:'Transport i załadunek',carrying:'Wnoszenie'};
      for(const row of j.stages||[]){
        const additional=row.kind==='other',name=labels[row.kind]||row.name||'Inny etap';
        const step=section(detail,name);
        line(step,'Plan z wyceny',row.hours.toFixed(2)+' h ekipy');
        if(!j.separateStages)continue;
        if(additional){
          field(step,'Nazwa etapu',row,'name',{type:'text'});
          choices(step,'Grupa',row,'group',[['workshop','Warsztat'],['assembly','Montaż']]);
          button(step,'Usuń dodatkowy etap',()=>{j.stages=j.stages.filter(item=>item!==row);draw();});
        }
        field(step,'Wykonanie (h ekipy)',row,'actual');
        field(step,'Liczba osób · puste = ekipa z planu',row,'actualPeople',{min:1,integer:true});
        field(step,'Rzeczywisty koszt etapu (zł) · puste = z czasu',row,'actualCost');
        check(step,'Koszt etapu jest w całości zewnętrzny',row,'external');
      }
      if(j.separateStages){
        line(detail,'Puste zachowuje plan','Wpisz 0, jeśli etapu nie wykonano. Podaj czas warsztatu i montażu bez tych czynności.');
        button(detail,'Dodaj inny etap',()=>{(j.stages??=[]).push({kind:'other',name:'',group:'workshop',hours:0});draw();});
      }
    }
    if(j.workBasis?.assemblyTeam?.length)line(actual,'Ekipa z wyceny',j.workBasis.assemblyTeam.map(w=>w.name).join(', '));
    for(const d of j.days){
      const block=h('div',{class:'data-settings-cost-grid'});
      const month=d.date?.slice(0,7)||FC.businessCosts.currentMonth();
      const dated=f.staffForMonth(settings,month),year=Number(month.slice(0,4));
      const date=field(block,'Dzień montażu',d,'date',{type:'date'});
      date.addEventListener('change',()=>{
        if(!d.date||d.team?.length&&!d.automaticTeam)return;
        const period=d.date.slice(0,7),configured=f.staffForMonth(settings,period);
        const group=f.crewFor(configured,'assembly')?.map(w=>f.personRate(w,Number(period.slice(0,4)),configured));
        if(group?.length&&group.every(Boolean)){
          d.team=group;d.people=group.length;d.automaticTeam=true;
        }
        draw();
      });
      const people=field(block,'Osoby na montażu',d,'people',{integer:true});
      if(d.team?.length){
        people.readOnly=true;
        line(block,'Wybrana ekipa',d.team.map(w=>w.name).join(', '));
        button(block,'Zmień skład',()=>{delete d.team;delete d.automaticTeam;draw();});
      }else if(dated.workers.length){
        const roster=section(block,'Wybierz osoby na ten dzień');
        const selected=dated.workers.map(w=>f.personRate(w,year,dated)).filter(Boolean).map(w=>({...w,checked:false}));
        for(const item of selected)check(roster,item.name+(item.external?' · dorywczo':''),item,'checked');
        button(roster,'Zastosuj skład',()=>{
          const team=selected.filter(w=>w.checked).map(({checked,...member})=>member);
          if(team.length){d.team=team;d.people=team.length;draw();}
        });
      }
      field(block,'Godziny na osobę',d,'hours',{max:24});
      button(block,'Usuń dzień',()=>{j.days=j.days.filter(x=>x!==d);draw();});actual.appendChild(block);
    }
    button(actual,'Dodaj dzień montażu',()=>{
      const last=j.days.at(-1),team=last?.team;
      j.assemblyNotPerformed=false;
      j.days.push({date:'',people:team?.length??last?.people??j.workBasis?.assemblyTeam?.length??j.workBasis?.assemblySize??j.crew,hours:last?.hours??'',
        ...(team?.length?{team:team.map(w=>({...w})),automaticTeam:last.automaticTeam===true}:{})});
      draw();
    });
    if(j.days.length)check(actual,'Montaż zakończony · użyj wpisanych dni zamiast planu',j,'datesConfirmed');
    else check(actual,'Montażu nie wykonano · rozlicz 0 godzin',j,'assemblyNotPerformed');
    field(actual,'Podatek dochodowy przypisany do zlecenia po rozliczeniu (zł)',j,'incomeTax');
    field(actual,'Data zakończenia',j,'closed',{type:'date'});
    const update=()=>report(summary,j);body.addEventListener('input',update);body.addEventListener('change',update);update();
    if(!j.frozen)button(body,'Zatwierdź plan przyjętej oferty',()=>{
      const q=FC.quoteSnapshotStore.getById(j.id);
      if(!q?.meta?.selectedByClient || q.meta.preliminary){FC.dataSettingsDom.info('Plan niegotowy','Potrzebna jest zaakceptowana oferta.');return;}
      j.frozen=true;draw();
    });
  }
  function validate(draft){
    const s=draft.finance;
    if(!f.annualHours(s.year)||!Number.isInteger(s.crew)||s.crew<1)return 'Sprawdź rok i liczebność ekipy.';
    for(const row of draft.rows){
      const amount=row.amountGrossBudget??row.amountNet;
      if(amount!=='' && f.value(amount)===null)return 'Sprawdź kwotę kosztu: '+row.name;
      if(row.vatRate!==''&&f.percent(row.vatRate)===null)return 'Sprawdź VAT kosztu: '+row.name;
    }
    if(f.value(s.margin)>=100)return 'Marża musi być mniejsza niż 100%.';
    for(const row of draft.rows)if(row.active&&row.billingPeriod==='once'&&!f.isMonth(row.month))return 'Wybierz miesiąc wydatku: '+row.name;
    const revisions=draft.rows.filter(row=>row.effectiveFrom!=null||row.seriesId);
    const series=new Set(draft.rows.filter(row=>!row.seriesId&&row.billingPeriod!=='once').map(row=>row.id));
    if(revisions.some(row=>!f.isMonth(row.effectiveFrom)||!series.has(row.seriesId)||row.billingPeriod==='once')||
      new Set(revisions.map(row=>row.seriesId+'|'+row.effectiveFrom)).size!==revisions.length)return 'Sprawdź miesiące obowiązywania kosztów. Każdy koszt może mieć jedną zmianę w danym miesiącu.';
    const periods=(s.months||[]).map(m=>m.period);
    if(periods.some(p=>!f.isMonth(p))||new Set(periods).size!==periods.length)return 'Wybierz osobny miesiąc dla każdego rozliczenia firmy.';
    const rosterPeriods=(s.staffPeriods||[]).map(row=>row.period);
    if(rosterPeriods.some(period=>!f.isMonth(period))||new Set(rosterPeriods).size!==rosterPeriods.length||
      (s.staffPeriods||[]).some(row=>!Number.isInteger(row.crew)||row.crew<1))return 'Sprawdź miesiące i liczebność zaplanowanych ekip.';
    const payrollYears=(s.payrollParameters||[]).map(row=>row.year);
    if(payrollYears.some(year=>!f.annualHours(year))||new Set(payrollYears).size!==payrollYears.length)
      return 'Ustaw osobny rok dla każdego zestawu parametrów wynagrodzeń.';
    if((draft.finance.months||[]).some(month=>f.value(month.paidHours)!==null&&
      f.value(month.productiveHours)>f.value(month.paidHours)))return 'Godziny produktywne nie mogą przekroczyć płatnych osobogodzin.';
    const ids=new Set();
    for(const j of draft.jobs){
      if(ids.has(j.id))return 'Oferta ma już rozliczenie.';ids.add(j.id);
      const coverage=f.invoiceCoverage(j);
      if(coverage.gaps.length)return coverage.gaps[0];
      if(j.assemblyNotPerformed&&j.days.length)return 'Wybierz dni montażu albo oznacz brak montażu.';
      if(j.days.some(d=>d.team?.length && d.team.length!==Number(d.people)))return 'Skład ekipy i liczba osób różnią się.';
      if(j.days.some(d=>!d.date||!(f.value(d.hours)>0)||!(Number.isInteger(Number(d.people))&&Number(d.people)>0)))return 'Uzupełnij dzień, godziny i osoby na montażu.';
      if(new Set(j.days.map(d=>d.date)).size!==j.days.length)return 'Dzień montażu występuje dwa razy.';
      for(const row of j.separateStages?j.stages||[]:[]){
        const hours=f.value(row.actual),cost=f.value(row.actualCost),people=f.value(row.actualPeople);
        if(row.kind==='other'&&(!row.name?.trim()||hours===null))return 'Wpisz nazwę i czas dodatkowego etapu.';
        if(people!==null&&(!Number.isInteger(people)||people<1||hours===null))return 'Uzupełnij czas i liczebność ekipy etapu.';
        if(cost!==null&&(hours===null||hours===0&&cost>0)||row.external&&cost===null)return 'Uzupełnij koszt i czas pracy etapu.';
      }
    }
    return '';
  }
  function checkNew(draft,old){
    for(const job of draft.jobs){
      const before=old.jobs?.find(x=>x.id===job.id);
      if(before && (!job.frozen||before.frozen))continue;
      const q=FC.quoteSnapshotStore.getById(job.id);
      if(!q||q.investor?.id!==job.investorId || job.frozen&&(!q.meta?.selectedByClient||q.meta?.preliminary))throw Error('Zmieniła się oferta źródłowa. Sprawdź jej historię.');
      if(job.frozen&&draft.jobs.some(x=>x!==job&&x.frozen&&x.investorId===job.investorId&&x.rooms.some(id=>job.rooms.includes(id))))throw Error('Pomieszczenie ma już rozliczenie. Drugi wariant może być symulacją.');
    }
  }
  function salesBreakdown(completed,quotes){
    const result={count:0,materials:0,work:0};
    for(const {j,r} of completed){
      const quote=quotes.get(j.id),totals=quote?.totals;
      if(!(totals?.subtotal>0))continue;
      const amounts=keys=>keys.reduce((sum,key)=>sum+(totals[key]||0),0);
      const materialSales=amounts(['materials','accessories']);
      const ownRateSales=(quote.lines?.quoteRates||[]).filter(row=>row.total>0&&row.hours>0&&
        !row.purchaseGrossTotal&&row.sourceType!=='transport').reduce((sum,row)=>sum+row.total,0);
      const laborSales=amounts(['labor','project','carrying','services'])+ownRateSales;
      if(materialSales+laborSales>totals.subtotal+0.01)continue;
      const proportion=r.revenue/totals.subtotal;
      result.materials+=materialSales*proportion-r.materials;
      result.work+=laborSales*proportion-r.direct;
      result.count++;
    }
    return result;
  }
  function statistics(parent,jobs,filter,closedPeriods,quotes){
    parent.textContent='';
    const filtered=jobs.filter(j=>j.frozen&&j.closed&&(!filter.period||j.closed.startsWith(filter.period))&&
      (!filter.start||j.closed>=filter.start)&&(!filter.end||j.closed<=filter.end)&&(!filter.kind||j.type===filter.kind));
    const planAndActual=filtered.map(j=>({j,r:f.result(j,true),p:f.result(j)}));
    const completed=planAndActual.filter(x=>x.r.profit!==null);
    const sum=k=>completed.reduce((a,x)=>a+x.r[k],0),profit=sum('profit'),hours=sum('hours'),revenue=sum('revenue');
    const confirmed=completed.filter(x=>x.r.confirmed).length;
    line(parent,'Potwierdzone / szacunkowe / do uzupełnienia',confirmed+' / '+(completed.length-confirmed)+' / '+(filtered.length-completed.length));
    const closedMonths=(closedPeriods||[]).filter(m=>{
      if(filter.kind||!f.isMonth(m.period)||filter.period&&m.period!==filter.period)return false;
      const last=new Date(Date.UTC(Number(m.period.slice(0,4)),Number(m.period.slice(5)),0)).getUTCDate();
      return (!filter.start||m.period+'-01'>=filter.start)&&(!filter.end||m.period+'-'+last<=filter.end);
    });
    if(closedMonths.length){
      const known=closedMonths.map(month=>f.monthSummary(jobs,month)).filter(Boolean);
      line(parent,'Wynik firmy według pełnych miesięcy zakończenia',known.length?money(known.reduce((sum,row)=>sum+row.profit,0)):'brak danych');
      line(parent,'Potwierdzone miesiące',known.filter(row=>row.confirmed).length+' / '+closedMonths.length);
    }
    for(const [key,title,actualKey] of [['workshop','Warsztat','actualWorkshop'],['assembly','Montaż','actualAssembly']]){
      const measured=planAndActual.filter(x=>x.r[actualKey]);
      const plan=measured.reduce((total,x)=>total+x.p[key],0),actual=measured.reduce((total,x)=>total+x.r[key],0);
      line(parent,title+' · zmierzony czas',measured.length+' / '+filtered.length+' · '+plan.toFixed(1)+' → '+actual.toFixed(1)+' osoboh');
      if(Math.max(plan,actual)>0)for(const [label,hours] of [['plan',plan],['wykonanie',actual]])
        parent.appendChild(h('meter',{min:0,max:Math.max(plan,actual),value:hours,'aria-label':title+' '+label}));
    }
    if(!completed.length)return;
    line(parent,'Zakres wyniku','Zakończone realizacje. Koszty wspólne przypisano według osobogodzin.');
    const scale=Math.max(revenue,revenue-profit,Math.abs(profit));
    FC.financeView.bar(parent,'Przychód bez VAT',revenue,scale);
    FC.financeView.bar(parent,'Koszty przypisane do realizacji',revenue-profit,scale);
    line(parent,'Wynik potwierdzonych realizacji',money(completed.filter(x=>x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    line(parent,'Wynik szacunkowy pozostałych realizacji',money(completed.filter(x=>!x.r.confirmed).reduce((a,x)=>a+x.r.profit,0)));
    for(const [key,title] of [['materials','Materiały i okucia'],['direct','Zatrudnienie'],['shared','Koszty wspólne'],['other','Inne koszty']])
      FC.financeView.bar(parent,title,sum(key),revenue-profit);
    line(parent,'Średni zysk na osobogodzinę',money(hours>0?profit/hours:null));
    line(parent,'Marża ważona przychodem',revenue?(100*profit/revenue).toFixed(1)+'%':'brak przychodu');
    const contributions=salesBreakdown(completed,quotes);
    if(contributions.count){
      line(parent,'Nadwyżka na materiałach i okuciach',money(contributions.materials));
      line(parent,'Nadwyżka na robociźnie',money(contributions.work));
      line(parent,'Podstawa podziału przychodu',contributions.count+' / '+completed.length+
        ' realizacji · proporcje zapisanej oferty po rabacie · przed kosztami wspólnymi');
    }
    const groups=new Map(),months=new Map();
    for(const {j,r} of completed){
      const add=(map,key)=>{const a=map.get(key)||{profit:0,hours:0,revenue:0,n:0};a.profit+=r.profit;a.hours+=r.hours;a.revenue+=r.revenue;a.n++;map.set(key,a);};
      add(groups,j.type||'Bez rodzaju');add(months,j.closed.slice(0,7));
    }
    for(const [name,x] of [...groups].sort((a,b)=>(b[1].profit/(b[1].hours||1))-(a[1].profit/(a[1].hours||1))))line(parent,name+' ('+x.n+')',money(x.hours?x.profit/x.hours:null)+'/osoboh');
    const margins=[...months.values()].filter(x=>x.revenue>0).map(x=>100*x.profit/x.revenue);
    for(const [month,x] of [...months].sort()){
      const margin=x.revenue>0?100*x.profit/x.revenue:null;
      line(parent,month,money(x.profit)+' • '+(margin!==null?margin.toFixed(1)+'%':'brak przychodu'));
      if(margin!==null)parent.appendChild(h('meter',{min:Math.min(0,...margins),max:Math.max(1,...margins),value:margin,'aria-label':'Marża '+month}));
    }
    const chartMax=Math.max(1,...completed.flatMap(({r,p})=>[Math.abs(r.profit),Math.abs(p.profit??0)]));
    for(const {j,r,p:plan} of completed.sort((a,b)=>b.r.profit-a.r.profit)){
      line(parent,j.name,resultLabel(r));
      for(const [label,value] of [['Plan',plan.profit],['Wykonanie',r.profit]]){
        line(parent,label,money(value));
        if(value!==null)parent.appendChild(h('meter',{min:-chartMax,max:chartMax,value,'aria-label':j.name+' · '+label}));
      }
    }
  }
  function render(card,draft,draw){
    const jobs=section(card,'Realizacje i historia wyników');
    for(const j of draft.jobs)jobForm(jobs,j,draw,draft.finance,draft);
    const offers=section(jobs,'Rozpocznij rozliczenie zapisanej oferty');
    const quotes=new Map((FC.quoteSnapshotStore?.readAll()||[]).map(quote=>[quote.id,quote]));
    for(const q of quotes.values()){
      if(!q.id||q.meta?.offlineUnconfirmed||q.meta?.unsavedDueToStorage||draft.jobs.some(j=>j.id===q.id))continue;
      button(offers,quoteName(q)+(q.meta?.selectedByClient?' • zaakceptowana':' • symulacja'),()=>{
        draft.jobs.push(f.prepareJob(q,draft));draw();
      });
    }
    invoiceExchange(jobs,draft,draw);
    const closing=section(card,'Wynik miesiąca zakończenia zleceń');
    for(const m of draft.finance.months||[]){
      const month=section(closing,m.period||'Nowy miesiąc');
      field(month,'Miesiąc',m,'period',{type:'month'}).disabled=m.complete===true;
      field(month,'Pełny koszt zatrudnienia w miesiącu (zł)',m,'payroll').disabled=m.complete===true;
      field(month,'Pozostałe koszty wspólne po odliczeniu VAT (zł)',m,'overhead').disabled=m.complete===true;
      field(month,'Rzeczywiste dni pracy firmy',m,'workedDays',{integer:true,max:31}).disabled=m.complete===true;
      field(month,'Rzeczywiste płatne osobogodziny zespołu',m,'paidHours').disabled=m.complete===true;
      field(month,'Rzeczywiste produktywne osobogodziny zespołu',m,'productiveHours').disabled=m.complete===true;
      check(month,'Uwzględniono wszystkie zakończone zlecenia i koszty tego miesiąca',m,'complete',draw);
      const output=h('output');month.appendChild(output);
      const refresh=()=>{
        const result=f.monthSummary(draft.jobs,m);
        const monthText=result===null?'Rozliczenie niepełne.':'Wynik przed podatkiem dochodowym: '+money(result.profit)+(result.confirmed?' · potwierdzony':' · szacunek');
        const paid=f.value(m.paidHours),productive=f.value(m.productiveHours);
        output.textContent=monthText+(paid>0&&productive!==null?' · Czas produktywny '+(100*productive/paid).toFixed(1)+'% płatnych godzin':'');
      };
      card.addEventListener('input',refresh);card.addEventListener('change',refresh);refresh();
      button(month,'Wstaw założenia obowiązujące w tym miesiącu',()=>{
        if(!f.isMonth(m.period)){FC.dataSettingsDom.info('Wybierz miesiąc','Ustaw miesiąc przed pobraniem kosztów.');return;}
        if(m.complete){FC.dataSettingsDom.info('Miesiąc zamknięty','Najpierw zdejmij potwierdzenie, jeśli chcesz zmienić zamknięty wynik.');return;}
        const budget=f.monthBudget(draft,m.period);
        m.payroll=budget.payroll;m.overhead=budget.overhead;m.complete=false;draw();
      });
      button(month,'Usuń rozliczenie miesiąca',()=>{draft.finance.months=draft.finance.months.filter(x=>x!==m);draw();});
    }
    closing.appendChild(h('p',{class:'muted',text:'Przychód i zakupy przypisujemy do miesiąca zakończenia. Odejmujemy koszty całego miesiąca, również w okresie przestoju. Zlecenie w toku trafi do wyniku po zakończeniu.'}));
    button(closing,'Dodaj rozliczenie miesiąca',()=>{(draft.finance.months??=[]).push({period:'',payroll:'',overhead:'',complete:false});draw();});
    const stats=section(card,'Statystyki zleceń'),out=h('div'),filter={period:'',kind:'',start:'',end:''};
    stats.closest?.('details')?.setAttribute('data-finance-entry','profitability');
    const update=()=>statistics(out,draft.jobs,filter,draft.finance.months,quotes);
    const monthInput=field(stats,'Miesiąc zakończenia',filter,'period',{type:'month',change:update});
    const beginInput=field(stats,'Zakończenie od',filter,'start',{type:'date',change:update});
    const endInput=field(stats,'Zakończenie do',filter,'end',{type:'date',change:update});
    function range(quarter){
      const now=new Date(),year=now.getFullYear(),month=quarter?Math.floor(now.getMonth()/3)*3:0;
      const last=new Date(year,month+(quarter?3:12),0);
      const date=(m,d)=>year+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
      monthInput.value=filter.period='';beginInput.value=filter.start=date(month+1,1);
      endInput.value=filter.end=date(last.getMonth()+1,last.getDate());update();
    }
    button(stats,'Ten kwartał',()=>range(true));button(stats,'Ten rok',()=>range(false));
    field(stats,'Rodzaj prac',filter,'kind',{type:'text',change:update});
    stats.appendChild(out);update();
    card.addEventListener('input',update);card.addEventListener('change',update);
  }
  FC.financeJobsView={render,validate,checkNew,downloadInvoicePlan};
})();
