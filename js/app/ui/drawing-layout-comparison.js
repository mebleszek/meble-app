(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function mountPreview({panel,current,entry,room,walls,roomId,preview,group={}}){
      const {node}=FC.drawingEditorControls,G=FC.drawingGeometry;
      let model;
      const actions=node('div',{class:'layout-views'}),host=node('div',{class:'layout-scene'});
      panel.append(actions,host);
      const caption=node('p',{},'Dół · R narożna, SZ szuflady, C cargo, ZL zlew, ZM zmywarka, L lodówka, P piekarnik, PG płyta. Wymiary w mm.');
      const items=FC.drawingCanvas.itemsForRoom(current,walls),obstacles=G.obstacles(entry.drawing,walls);
      const options={room:current,roomId,walls,items,obstacles,surfaces:entry.drawing.surfaces,kitchen:true};
      const plan=()=>{
        host.replaceChildren(preview(room,walls,entry));caption.hidden=false;
        for(const b of actions.children)b.setAttribute('aria-pressed',String(b===actions.firstChild));
      };
      for(const view of [null,...walls,'3D']){
        const btn=node('button',{type:'button',class:'btn'},!view?'Rzut':view==='3D'?view:G.wallName(view));
        actions.append(btn);
        btn.onclick=()=>{
          if(model){model.dispose();model=null;}
          if(!view)return plan();
          for(const b of actions.children)b.setAttribute('aria-pressed',String(b===btn));
          host.replaceChildren();caption.hidden=true;
          if(view==='3D'){
            group.close?.();
            model=FC.designTools.mount3d(host,options,{});
            group.close=()=>{if(model){model.dispose();model=null;plan();}};
          }else FC.drawingCanvas.paint(host,{...options,wall:view,appearance:FC.cabinetAppearance?.read(),warnings:G.warnings(items,obstacles),mode:'outline',zoom:100});
        };
      }
      plan();panel.append(caption);
      return ()=>model?.dispose();
  }
  function create({results,scroll,roomId,room,walls,save,allowed,preview,replace,library}){
    const {configure,fullRoom,money}=FC.layoutOptions,{node}=FC.drawingEditorControls,G=FC.drawingGeometry;
    let generation=0,observer;
    const cleanups=[],group={};
    const clear=()=>{
      generation++;observer?.disconnect();
      for(const dispose of cleanups.splice(0))dispose();
      results.replaceChildren();delete results.dataset.ready;
    };
    function card(entry,index){
      const {title,alerts,extras,missing}=entry.summary;
      const panel=node('fieldset',{class:'drawing-layout-variant'});
      const amount=node('strong',{class:'layout-amount'},'Obliczam…');
      panel.append(node('legend',{},'Wariant '+(index+1)+' · '+title),amount);
      const current=fullRoom(room,entry),items=FC.drawingCanvas.itemsForRoom(current,walls);
      cleanups.push(mountPreview({panel,current,entry,room,walls,roomId,preview,group}));
      for(const w of walls){
        const parts=items.filter(i=>i.wall.id===w.id).sort((a,b)=>a.p.along-b.p.along||a.p.elevation-b.p.elevation);
        const list=upper=>parts.filter(i=>i.cabinet.type!=='moduł'&&(i.cabinet.type==='wisząca')===upper).map(({cabinet:c,p})=>{
          const role=Object.entries(entry.locations).filter(([,pos])=>pos.cabinetId===p.cabinetId)
            .map(([key])=>({sink:'zlew',dishwasher:'zmywarka',oven:'piekarnik',hob:'płyta',fridge:'lodówka',hood:'okap'})[key]);
          const label=role.join(' + ')||({rogowa_slepa:'narożna',cargo:'cargo',szuflady:'szuflady',uchylne:'klapa',okap:'okap'})[c.subType];
          return (label?label+' ':'')+Math.round(c.width*10);
        }).join(' · ');
        if(parts.length)panel.append(node('p',{},G.wallName(w)+' — '+(list(false)||'bez dolnych')+(list(true)?' / góra '+list(true):'')));
      }
      if(extras.length)panel.append(node('p',{},extras.join(' · ')));
      for(const note of [...entry.notes,...alerts])panel.append(node('p',{},note));
      const warning=node('p',{class:'layout-warning'});
      const choose=node('button',{type:'button',class:'btn btn-success layout-apply'},'Zastosuj wariant');
      choose.disabled=!!missing.length;
      if(missing.length)warning.textContent='Uzupełnij dopłaty za wyposażenie · '+missing.join(', ');
      const confirmation=node('div',{class:'layout-confirm',hidden:''});
      const confirm=node('button',{type:'button',class:'btn btn-success'},'Zastąp zabudowę');
      const cancel=node('button',{type:'button',class:'btn'},'Anuluj');
      if(replace){
        confirmation.append(node('p',{},'Zastąpić całą zabudowę pomieszczenia? Obecne szafki ('+replace.cabinets.length+
          '), zestawy, fronty, blaty, wykończenia oraz ich korekty i ilości ręczne zastąpi nowy wariant. Pomiary i przyłącza zostaną. Możesz użyć Cofnij.'),cancel,confirm);
        choose.onclick=()=>{confirmation.hidden=false;choose.hidden=true;cancel.focus();};
        cancel.onclick=()=>{confirmation.hidden=true;choose.hidden=false;choose.focus();};
      }
      const apply=replace?confirm:choose;
      apply.onclick=async()=>{if(!allowed()||missing.length)return;apply.disabled=true;cancel.disabled=true;try{
        if(await save(entry.drawing,()=>{},undefined,{cabinets:entry.cabinets,fronts:entry.fronts,replace})){clear();FC.panelBox.close();}
      }finally{apply.disabled=false;cancel.disabled=false;}};
      panel.append(warning,choose,confirmation);
      const acceptPrice=library.attach(panel,current,title);
      return {entry,panel,current,amount,warning,choose,acceptPrice};
    }
    function show(entries,settings,cargo){
      const token=generation,budget=settings.budget,multi=settings.standard==='compare';
      const status=node('strong',{},'Porównanie · ceny brutto za pomieszczenie');
      const table=node('table',{class:'layout-table'}),header=node('tr');
      for(const label of ['Wariant','Dół','Góra','Szufl.','Brutto'])header.append(node('th',{scope:'col'},label));
      table.append(header);
      const hint=node('p',{},'Szufl. = liczba szafek szufladowych. '+(replace?'Cena dotyczy nowej zabudowy.':'Cena obejmuje też istniejące elementy pomieszczenia.')+' Podgląd nie zapisuje oferty.');
      if(multi&&settings.sameLayout)hint.textContent='Wspólny rozstaw szafek i sprzętów. '+hint.textContent;
      const summary=node('div',{class:'layout-summary'});summary.append(status,table,hint);results.append(summary);
      const rows=[];
      function add(base,key,opts=settings,customTitle){
        const entry=configure(roomId,room,base,opts,key),s=entry.summary;
        if(customTitle)s.title=customTitle;
        const row=card(entry,rows.length),tr=node('tr'),link=node('button',{type:'button'},(rows.length+1)+'. '+s.title);
        link.onclick=()=>{scroll.scrollTop+=row.panel.getBoundingClientRect().top-scroll.getBoundingClientRect().top;};
        const name=node('td');name.append(link);tr.append(name);
        for(const value of [s.lower,s.upper,s.drawerCount])tr.append(node('td',{},String(value)));
        const price=node('td',{},'…');tr.append(price);table.append(tr);
        results.append(row.panel);rows.push({...row,tr,price,base});
      }
      if(multi){
        for(const [index,key] of ['economy','standard','comfort','premium'].entries()){
          if(settings.sameLayout){
            add(entries[0],key);
            continue;
          }
          const variants=key==='premium'&&!settings.chosen.includes('cargo')?cargo():entries;
          const suited=key==='premium'?variants.find(v=>v.cabinets.some(c=>c.type==='stojąca'&&c.subType==='standardowa'&&c.width===30)):null;
          add(suited||variants[index%variants.length]||entries[0],key);
        }
      }else for(const base of entries)add(base,settings.standard);
      observer=new MutationObserver(()=>{if(!results.isConnected)clear();});
      observer.observe(scroll.ownerDocument.body,{childList:true,subtree:true});
      scroll.scrollTop+=results.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      const current=()=>token===generation&&results.isConnected&&allowed();
      const check=()=>{if(!current())throw Error('Zamknięto porównanie.');};
      async function quote(row){
        await new Promise(resolve=>root.setTimeout(resolve,65));
        if(!current())return;
        try{
          const {total,missing}=await FC.wycenaCore.estimateLayout(roomId,row.current,check);
          if(!current())return;
          if(!Number.isFinite(total)||total<=0)throw Error('Sprawdź zakres wyceny.');
          const gaps=[...new Set([...row.entry.summary.missing,...missing.map(t=>t?.replace(/ · dopłata$/,''))])];
          row.acceptPrice(total,gaps);
          if(gaps.length){
            row.price.textContent='Niepełna';row.amount.textContent='Częściowo · '+money(total);
            row.warning.textContent='Brak cen · '+gaps.join(', ')+'. Uzupełnij cennik lub dopłaty do wyposażenia.';return;
          }
          row.total=total;row.price.textContent=money(total)+(row.entry.summary.incomplete?' *':'');
          if(row.entry.summary.incomplete)hint.textContent=hint.textContent.split(' *')[0]+' * Niespełnione wymagania opisano przy wariancie.';
          row.amount.textContent=money(total)+' brutto'+(!budget?'':total>budget?' · przekroczono o '+money(total-budget):' · zostaje '+money(budget-total));
          if(budget&&total>budget)row.tr.className='layout-over';
        }catch(e){
          if(!current())return;
          row.acceptPrice(null,[e.message||'Sprawdź dane wyceny.']);
          row.price.textContent='Do kontroli';row.amount.textContent='Nie udało się obliczyć ceny';
          row.warning.textContent=[row.warning.textContent,e.message].filter(Boolean).join(' ');
        }
      }
      const eligible=()=>rows.filter(r=>r.total&&!r.entry.summary.incomplete);
      const affordable=()=>eligible().filter(r=>r.total<=budget);
      async function priceAll(){
        for(const row of rows){await quote(row);if(!current())return;}
        if(budget){
          // Try one intermediate fit before dropping automatic drawer banks.
          // Keep the user's explicit appliances, drawer count, upper rows and equipment.
          const cheapest=eligible().sort((a,b)=>a.total-b.total)[0];
          if(cheapest&&settings.drawers==='auto'){
            if(!affordable().length){
              for(const drawers of cheapest.entry.summary.drawerCount>1?['one','none']:['none']){
                add(cheapest.base,'economy',{...settings,drawers},drawers==='one'?'Oszczędna · 1 szufladowa':'Oszczędna · półki');
                await quote(rows.at(-1));if(!current())return;
                if(affordable().length)break;
              }
            }else if(multi&&!settings.chosen.includes('led')&&rows[2].total>budget){
              const best=affordable().sort((a,b)=>b.total-a.total)[0];
              add(best.base,'comfort',{...settings,drawers:best.entry.summary.drawerCount===1?'one':'two'},'Z LED');
              await quote(rows.at(-1));if(!current())return;
            }
          }
          const best=affordable().sort((a,b)=>b.total-a.total)[0];
          if(best){
            best.tr.className='layout-fit';
            status.textContent='Najbliżej budżetu '+money(budget)+' · wariant '+(rows.indexOf(best)+1)+' · zostaje '+money(budget-best.total);
          }else{
            const lowest=Math.min(...eligible().map(r=>r.total));
            status.textContent=Number.isFinite(lowest)?'Najtańszy wyceniony wariant przekracza budżet o '+money(lowest-budget):'Żaden w pełni wyceniony wariant nie spełnia wszystkich wymagań.';
          }
        }
        results.dataset.ready='yes';
        library.ready(results);
      }
      library.refresh();
      priceAll().catch(e=>{
        if(current()){status.textContent=e.message;results.dataset.ready='error';library.refresh();}
      });
    }
    return {clear,show};
  }
  FC.layoutComparison={create,mountPreview};
})(window);
