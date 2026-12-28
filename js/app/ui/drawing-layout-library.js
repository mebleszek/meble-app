(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function snapshot(room){
    const {cabinets,sets,fronts,drawing2d,production,layout}=room;
    const plan={cabinets,sets,fronts,drawing2d};
    if(production)plan.production=production;
    if(layout)plan.layout=layout;
    // Keep only geometry needed to review this design against a later measurement.
    const copy=structuredClone(plan);
    delete copy.drawing2d.survey;
    return copy;
  }
  function matches(room,plan){
    const geometry=d=>FC.projectExportContract.canonical({
      walls:d.walls.map(({id,length,height,bearing,guide,slope})=>({id,length,height,bearing:bearing??null,guide:guide||'wall',slope:slope||null})),
      obstacles:d.obstacles||[]
    });
    return geometry(room.drawing2d)===geometry(plan.drawing2d);
  }
  function restore(room,plan){
    const next=structuredClone(plan);
    const {walls,obstacles,survey}=room.drawing2d;
    if(!matches(room,plan))throw Error('Zmieniono pomiar lub przyłącza.');
    next.drawing2d.walls=structuredClone(walls);
    if(obstacles)next.drawing2d.obstacles=structuredClone(obstacles);
    if(survey)next.drawing2d.survey=structuredClone(survey);
    return next;
  }
  function withinLimit(room,library){
    const record=FC.projectStore.getCurrentRecord();
    const projectData={...root.projectData,[root.uiState.roomType]:{...room,layoutVariants:library}};
    const payload={project:{...record,projectData},investor:FC.investors.getById(record.investorId)};
    if(!record.meta?.roomProject){
      payload.offers=FC.quoteSnapshotStore?.readAll?.().filter(o=>o.project?.id===record.id)||[];
    }
    const size=new TextEncoder().encode(JSON.stringify(payload)).length;
    return size+1024<=FC.projectExportContract.MAX_BYTES;
  }
  function create({roomId,scroll,getRoom,saveLibrary,allowed,save,preview}){
    const {node}=FC.drawingEditorControls;
    const money=FC.layoutOptions.money;
    const button=(text,style='')=>node('button',{type:'button',class:'btn '+style},text);
    const section=node('section',{class:'layout-library'});
    const controls=node('div',{class:'layout-views'});
    const list=button('','layout-saved-list');
    const saveCurrent=button('Zapisz obecny układ','layout-save-current');
    const detail=node('div',{class:'layout-saved-detail'});
    const status=node('div',{role:'status',class:'layout-library-status'});
    const rows=()=>getRoom().layoutVariants||[];
    let busy=false,dispose,showLibrary=false,toggleLibrary;
    const refresh=()=>{
      list.textContent=showLibrary?'Wróć do projektowania':'Zapisane ('+rows().length+')';
      list.disabled=!rows().length&&!showLibrary;
      saveCurrent.disabled=!getRoom().cabinets.length||!!scroll.querySelector('.drawing-layout-results:not(:empty):not([data-ready])');
    };
    function price(row){
      if(row.total==null)return 'Do przeliczenia';
      return money(row.total)+(row.missing.length?' (częściowo)':'');
    }
    function showEditor(parent,current,title,quote){
      const editor=node('div',{class:'layout-name'});
      const input=node('input',{type:'text',maxlength:80,'aria-label':'Nazwa wariantu',placeholder:'Nazwa wariantu'});
      input.value=title;
      const accept=button('Zapisz wariant','btn-success layout-save-name'),cancel=button('Anuluj');
      const info=node('div',{role:'status'});
      editor.append(input,accept,cancel,info);
      if(parent===section)controls.after(editor);else parent.append(editor);
      input.focus();input.select();
      cancel.onclick=()=>editor.remove();
      input.onkeydown=e=>{
        if(e.key==='Enter'){e.preventDefault();accept.click();}
      };
      accept.onclick=async()=>{
        if(busy||!allowed())return;
        const name=input.value.trim();
        if(!name||rows().some(r=>r.name.toLocaleLowerCase('pl')===name.toLocaleLowerCase('pl'))){
          info.textContent='Wpisz inną, unikalną nazwę.';input.focus();return;
        }
        busy=true;
        accept.disabled=cancel.disabled=input.disabled=true;
        try{
          info.textContent='Przygotowuję wariant…';
          const row={id:FC.utils.uid(),name,createdAt:Date.now(),plan:snapshot(current),total:null,missing:[]};
          const valid=()=>editor.isConnected&&allowed();
          if(!quote){
            try{
              quote=await FC.wycenaCore.estimateLayout(roomId,current,()=>{
                if(!valid())throw Error('Zmieniono pomieszczenie.');
              });
            }catch(error){
              quote={total:null,missing:[error.message||'Sprawdź dane wyceny.']};
            }
          }
          if(!valid())return;
          if(Number.isFinite(quote?.total)&&quote.total>0){
            row.total=quote.total;
          }
          row.missing=(quote?.missing||[]).filter(Boolean).map(String);
          const library=[...rows(),row];
          if(!withinLimit(getRoom(),library)){
            info.textContent='Wariant przekroczyłby limit synchronizacji projektu. Usuń zbędny wariant i spróbuj ponownie.';
            return;
          }
          if(!await saveLibrary(library))throw Error();
          editor.remove();refresh();
          const msg='Dodano „'+name+'”. Zatwierdź przez Zapisz w RYSUNKU.';
          status.textContent=msg;
          if(parent!==section)parent.querySelector('.layout-save-note').textContent=msg;
          if(showLibrary)render();
        }catch{
          info.textContent='Zapis wariantu wstrzymany. Sprawdź stan projektu i spróbuj ponownie.';
        }finally{
          busy=false;
          accept.disabled=cancel.disabled=input.disabled=false;
        }
      };
    }
    function attach(panel,current,title){
      const add=button('Zapisz jako wariant','layout-save-as');
      add.disabled=true;
      const note=node('div',{role:'status',class:'layout-save-note'});
      panel.append(add,note);
      let quote;
      add.onclick=()=>{
        if(!busy&&!panel.querySelector('.layout-name'))showEditor(panel,current,title,quote);
      };
      return (total,missing)=>{quote={total,missing};};
    }
    function ready(results){
      for(const b of results.querySelectorAll('.layout-save-as'))b.disabled=false;
      refresh();
    }
    function render(selected){
      dispose?.();dispose=null;
      detail.replaceChildren();
      const table=node('table',{class:'layout-table'}),header=node('tr');
      for(const label of ['Wariant','Szafki','Brutto przy zapisie'])header.append(node('th',{scope:'col'},label));
      table.append(header);
      selected=selected||rows()[0]?.id;
      for(const row of rows()){
        const tr=node('tr'),cell=node('td'),pick=button(row.name,'layout-saved-pick');
        pick.setAttribute('aria-pressed',String(selected===row.id));
        pick.onclick=()=>{if(!busy)render(row.id);};
        cell.append(pick);
        tr.append(cell,node('td',{},String(row.plan.cabinets.length)),node('td',{},price(row)));
        table.append(tr);
      }
      detail.append(table);
      const row=rows().find(item=>item.id===selected)||rows()[0];
      if(!row)return;
      const panel=node('fieldset',{class:'drawing-layout-variant layout-saved-preview'});
      panel.append(node('legend',{},row.name),node('strong',{},price(row)+' · '+new Date(row.createdAt).toLocaleDateString('pl-PL')));
      if(row.missing.length)panel.append(node('p',{},(row.total?'Brak cen · ':'')+row.missing.join(', ')));
      const room=getRoom(),compatible=matches(room,row.plan);
      const plan=compatible?restore(room,row.plan):structuredClone(row.plan);
      const current={...FC.layoutMode.measured(room),...plan};
      const drawing=plan.drawing2d,walls=FC.drawingGeometry.walls(drawing);
      const entry={drawing,cabinets:[],added:drawing.placements,locations:{}};
      const hob=drawing.surfaces?.flatMap(s=>s.sections).find(s=>s.fixtures?.hob||s.fixtures?.['gas-hob']);
      if(hob){
        const fixture=hob.fixtures.hob||hob.fixtures['gas-hob'];
        const center=hob.along+fixture.along+fixture.width/2;
        entry.locations.hob=drawing.placements.find(p=>p.wallId===hob.wallId&&hob.cabinetIds?.includes(p.cabinetId)&&
          p.along<=center&&p.along+10*plan.cabinets.find(c=>c.id===p.cabinetId).width>center);
      }
      detail.append(panel);
      dispose=FC.layoutComparison.mountPreview({panel,current,entry,room:current,walls,roomId,preview});
      const apply=button('Ustaw jako aktualny','btn-success layout-activate');
      const remove=button('Usuń wariant','layout-delete');
      const confirmation=node('div',{class:'layout-confirm'});
      const recalculate=button('Przelicz dziś','layout-recalculate');
      const result=node('p',{role:'status'});
      recalculate.onclick=async()=>{
        if(!allowed()||busy)return;
        recalculate.disabled=true;
        result.textContent='Obliczam…';
        try{
          const quote=await FC.wycenaCore.estimateLayout(roomId,current,()=>{
            if(!panel.isConnected||!allowed())throw Error('Zmieniono pomieszczenie.');
          });
          result.textContent='Według aktualnych cen · '+price(quote);
          if(quote.missing.length)result.textContent+=' · Brak cen · '+quote.missing.join(', ');
        }catch(error){
          result.textContent=error.message||'Sprawdź dane wyceny.';
        }finally{recalculate.disabled=false;}
      };
      panel.append(recalculate,result,apply,remove,confirmation);
      if(!compatible){
        apply.disabled=true;recalculate.disabled=true;
        panel.append(node('p',{class:'layout-warning'},'Zmieniono ściany, przeszkody lub przyłącza. Podgląd według wcześniejszego pomiaru.'));
      }
      if(plan.cabinets.some(c=>{
        const extra=c.details?.layoutExtra;
        return extra&&!extra.item&&!extra.price;
      })){
        apply.disabled=true;
        panel.append(node('p',{class:'layout-warning'},'Aby zastosować układ, uzupełnij dopłaty za wyposażenie w projektancie i wygeneruj wariant ponownie.'));
      }
      function confirm(message,label,action){
        const yes=button(label,'btn-success'),no=button('Anuluj');
        no.onclick=()=>confirmation.replaceChildren();
        yes.onclick=async()=>{
          if(busy||!allowed())return;
          busy=true;yes.disabled=no.disabled=true;
          try{await action();}
          finally{busy=false;yes.disabled=no.disabled=false;}
        };
        confirmation.replaceChildren(node('p',{},message),no,yes);no.focus();
      }
      apply.onclick=()=>confirm('Wariant „'+row.name+'” zastąpi całą obecną zabudowę ('+room.cabinets.length+' szafek), blaty i korekty. WYCENA użyje aktualnego cennika.','Zastąp zabudowę',async()=>{
        if(await save(plan.drawing2d,()=>{},undefined,{replace:room,variantId:row.id}))FC.panelBox.close();
      });
      remove.onclick=()=>confirm('Usunąć zapisany wariant „'+row.name+'”?','Usuń',async()=>{
        if(await saveLibrary(rows().filter(v=>v.id!==row.id))){
          status.textContent='Usunięto wariant. Zatwierdź przez Zapisz w RYSUNKU.';
          if(rows().length)render();else toggleLibrary();
          refresh();
        }
      });
    }
    function mount(panel,results,clear){
      controls.append(list,saveCurrent);
      section.append(controls,status,detail);
      scroll.append(section);
      const observer=new MutationObserver(()=>{
        if(section.isConnected)return;
        observer.disconnect();dispose?.();
      });
      observer.observe(root.document.body,{childList:true,subtree:true});
      saveCurrent.onclick=()=>{
        if(!busy&&!section.querySelector('.layout-name'))showEditor(section,getRoom(),'Układ obecny');
      };
      list.onclick=()=>{if(!busy)toggleLibrary();};
      toggleLibrary=()=>{
        showLibrary=!showLibrary;
        panel.hidden=results.hidden=showLibrary;
        if(showLibrary){clear();render();}
        else{dispose?.();dispose=null;detail.replaceChildren();}
        refresh();scroll.scrollTop=0;
      };
      refresh();
    }
    return {mount,attach,ready,refresh};
  }
  FC.layoutLibrary={create,matches,restore,snapshot};
})(window);
