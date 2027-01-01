(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function preview(room,walls,entry){
    const G=FC.drawingGeometry,NS='http://www.w3.org/2000/svg',svg=root.document.createElementNS(NS,'svg');
    const items=FC.drawingCanvas.itemsForRoom({...room,cabinets:[...room.cabinets,...entry.cabinets],drawing2d:entry.drawing},walls);
    const points=walls.flatMap(wall=>[G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0)]);
    for(const {box} of items)points.push({x:box.left,y:box.top},{x:box.right,y:box.bottom});
    const min=axis=>Math.min(...points.map(p=>p[axis]))-120,max=axis=>Math.max(...points.map(p=>p[axis]))+120;
    svg.setAttribute('viewBox',`${min('x')} ${min('y')} ${max('x')-min('x')} ${max('y')-min('y')}`);
    svg.setAttribute('width','100%');svg.setAttribute('height','300');svg.setAttribute('role','img');svg.setAttribute('aria-label','Rzut wariantu z góry');
    const put=(tag,props)=>{const el=root.document.createElementNS(NS,tag);for(const [k,v] of Object.entries(props))el.setAttribute(k,v);svg.append(el);return el;};
    const line=(a,b,color,width)=>put('line',{x1:a.x,x2:b.x,y1:a.y,y2:b.y,stroke:color,'stroke-width':width});
    for(const wall of walls)line(G.toPlan(wall,0,0),G.toPlan(wall,wall.length,0),'#31464b',18);
    const symbols={szuflady:'SZ',cargo:'C',zlewowa:'ZL',zmywarkowa:'ZM',lodowkowa:'L',rogowa_slepa:'R',piekarnikowa:'P'};
    for(const {box,p,cabinet,shape} of items.filter(it=>it.cabinet.type==='stojąca')){
      const added=entry.added.includes(p),oven=p===entry.locations.oven,hob=p===entry.locations.hob;
      const label=oven&&hob?'P+PG':oven?'P':hob?'PG':symbols[cabinet.subType]||Math.round(cabinet.width*10);
      put('rect',{x:box.left,y:box.top,width:box.right-box.left,height:box.bottom-box.top,stroke:'#31464b','stroke-width':9,
        fill:!added?'#c8c9cb':label==='R'?'#ffdaa0':label==='ZL'?'#9cdbfc':typeof label==='string'?'#95d4c7':'#e0eeec'});
      if(label==='R')for(const [a,b] of shape?.fronts||[])line(a,b,'#9b4800',32);
      put('text',{x:(box.left+box.right)/2,y:(box.top+box.bottom)/2+42,'font-size':130,'font-weight':700,
        'text-anchor':'middle',fill:'#153846'}).textContent=label;
    }
    for(const {o,wall} of G.obstacles(entry.drawing,walls)){
      const {x,y}=G.toPlan(wall,o.along,0);
      if(G.isConnection(o)){
        const props={fill:o.kind==='drain'?'#006fa6':'#b45309',stroke:'#fff','stroke-width':12};
        if(o.kind==='drain')put('circle',{cx:x,cy:y,r:78,...props});
        else put('rect',{x:x-63,y:y-63,width:126,height:126,...props});
      }else line({x,y},G.toPlan(wall,o.along+o.width,0),'#b67b45',32);
    }
    return svg;
  }

  function metrics(current,entry,walls){
    const sections=(current.drawing2d.surfaces||[]).filter(s=>s.kind==='countertop').flatMap(s=>s.sections);
    let work=0;
    for(const row of sections){
      let end=0;
      for(const fixture of Object.values(row.fixtures||{}).sort((a,b)=>a.along-b.along)){
        work=Math.max(work,fixture.along-end);end=fixture.along+fixture.width;
      }
      work=Math.max(work,row.length-end);
    }
    const doors=current.cabinets.filter(c=>c.type==='stojąca'&&c.subType==='szuflady');
    const lower=doors.filter(c=>sections.some(r=>r.cabinetIds.includes(c.id))).length;
    const tower=doors.filter(c=>c.id===entry.locations.oven?.cabinetId).length;
    const kitchen=current.cabinets,installed=(sub)=>kitchen.find(c=>c.subType===sub);
    const fridge=installed('lodowkowa'),hood=installed('okap'),oven=installed('piekarnikowa');
    const extra=[fridge&&(fridge.details.fridgeOption==='zabudowa'?'lodówka w zabudowie '+(FC.cabinetHardwareRequirements.needsFridgeFurnitureHinges(fridge)?'suwakowa':'nożycowa'):'lodówka wolnostojąca'),
      hood&&(hood.details.hoodVariant==='z_szufladka'?'okap wysuwany':'okap podszafkowy'),
      sections.some(r=>r.fixtures?.['gas-hob'])?'płyta gazowa':sections.some(r=>r.fixtures?.hob)?'płyta indukcyjna / elektryczna':'',
      oven?.details.ovenModule?.appliances.some(a=>a.kind==='microwave')&&'mikrofalówka'].filter(Boolean);
    return ['Najdłuższy odcinek blatu bez wycięć '+work+' mm','szufladówki pod blatem '+lower+', w słupku '+tower,...extra].join(' · ');
  }
  function mountPreview({panel,current,entry,room,walls,roomId,preview,group={}}){
      const {node}=FC.drawingEditorControls,G=FC.drawingGeometry;
      let model,restore;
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
          restore=null;
          if(model){model.dispose();model=null;}
          if(!view)return plan();
          for(const b of actions.children)b.setAttribute('aria-pressed',String(b===btn));
          host.replaceChildren();caption.hidden=true;
          if(view==='3D'){
            group.close?.();
            model=FC.designTools.mount3d(host,options,{});
            group.close=()=>{if(model){model.dispose();model=null;restore=btn;plan();}};
          }else FC.drawingCanvas.paint(host,{...options,wall:view,appearance:FC.cabinetAppearance?.read(),warnings:G.warnings(items,obstacles),mode:'outline',zoom:100});
        };
      }
      group.restore=()=>{if(restore&&panel.isConnected)restore.click();};
      plan();panel.append(caption);
      return ()=>{model?.dispose();model=null;};
  }
  function routeReminder(){
    const timing=FC.investorTransport?.getCurrentTransportContext?.();
    if(!timing||timing.durationKnown&&!timing.isStale)return '';
    return 'Przed wyceną z dojazdem sprawdź w kartotece inwestora pole „Czas w minutach” i aktualność trasy w jedną stronę.';
  }
  function create({report=()=>{},results,scroll,roomId,room,walls,save,allowed,preview,replace,library,discard}){
    const {configure,fullRoom,money}=FC.layoutOptions,{node}=FC.drawingEditorControls,G=FC.drawingGeometry;
    let generation=0;
    const cleanups=[],group={};
    const clear=()=>{
      generation++;group.close=group.restore=null;
      for(const dispose of cleanups.splice(0))dispose();
      results.replaceChildren();delete results.dataset.ready;
    };
    function card(entry,index){
      const {title,alerts,extras,missing}=entry.summary;
      const panel=node('fieldset',{class:'drawing-layout-variant'});
      const amount=node('strong',{class:'layout-amount'},'Obliczam…');
      panel.append(node('legend',{},'Wariant '+(index+1)+' · '+title),amount);
      const current=fullRoom(room,entry),items=FC.drawingCanvas.itemsForRoom(current,walls);
      const dispose=mountPreview({panel,current,entry,room,walls,roomId,preview,group});
      cleanups.push(dispose);
      for(const w of walls){
        const parts=items.filter(i=>i.wall.id===w.id).sort((a,b)=>a.p.along-b.p.along||a.p.elevation-b.p.elevation);
        const list=upper=>parts.filter(i=>i.cabinet.type!=='moduł'&&(i.cabinet.type==='wisząca')===upper).map(({cabinet:c,p})=>{
          const role=Object.entries(entry.locations).filter(([,pos])=>pos.cabinetId===p.cabinetId)
            .map(([key])=>({sink:'zlew',dishwasher:'zmywarka',oven:'piekarnik',hob:'płyta',fridge:'lodówka',hood:'okap'})[key]);
          const detail=c.details?.kitchen;
          const label=role.join(' + ')||(detail?.tier===2?'nadstawka':detail?.channel?'cargo z szuflad':detail?.pantry?'spiżarnia':c.details?.layoutExtra?.kind==='glass'?'witryna':'')||({rogowa_slepa:'narożna',cargo:'cargo',szuflady:'szuflady',uchylne:'klapa',okap:'okap'})[c.subType];
          return (label?label+' ':'')+Math.round(c.width*10);
        }).join(' · ');
        if(parts.length)panel.append(node('p',{},G.wallName(w)+' — '+(list(false)||'bez dolnych')+(list(true)?' / góra '+list(true):'')));
      }
      const totals=metrics(current,entry,walls);
      panel.append(node('p',{},totals));
      const finishing={'side-filler':'blendy boczne',led:'panele podszafkowe',plinth:'cokoły','closing-side':'boki zamykające','top-filler':'blendy sufitowe',filler:'blendy przy szafkach',wall:'panele ścienne'};
      const present=Object.entries(finishing).filter(([kind])=>entry.drawing.surfaces?.some(s=>s.kind===kind)).map(([,name])=>name);
      const upper=walls.map(w=>{
        const over=items.filter(i=>i.wall.id===w.id&&i.cabinet.type==='wisząca'&&i.cabinet.subType!=='okap'&&
          i.cabinet.details?.kitchen?.tier!==2&&current.drawing2d.surfaces?.some(s=>s.kind==='countertop'&&s.sections.some(t=>
            t.wallId===w.id&&t.along<i.p.along+i.dimensions.span&&i.p.along<t.along+t.length)));
        return over.length?G.wallName(w)+' × '+over.length:'';
      }).filter(Boolean);
      if(upper.length)panel.append(node('p',{},'Szafki nad blatem bez okapu i nadstawek · '+upper.join(', ')));
      if(present.length)panel.append(node('p',{},'Wykończenie · '+present.join(', ')));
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
        if(await save(entry.drawing,()=>{},undefined,{cabinets:entry.cabinets,fronts:entry.fronts,replace})){discard();FC.panelBox.close();}
      }finally{apply.disabled=false;cancel.disabled=false;}};
      panel.append(warning,choose,confirmation);
      const acceptPrice=library.attach(panel,current,title);
      return {entry,panel,current,amount,warning,choose,acceptPrice,dispose};
    }
    function show(entries,settings){
      const token=generation,budget=settings.budget,multi=settings.standard==='compare';
      const status=node('strong',{},'Porównanie · ceny brutto za pomieszczenie');
      const table=node('table',{class:'layout-table'}),header=node('tr');
      for(const label of ['Wariant','Dół','Góra','Szufl.','Brutto'])header.append(node('th',{scope:'col'},label));
      table.append(header);
      const hint=node('p',{},'Wybierz gotowy wariant, aby go obejrzeć. Szufl. = liczba szafek szufladowych. '+(replace?'Cena dotyczy nowej zabudowy.':'Cena obejmuje też istniejące elementy pomieszczenia.')+' Możesz zamknąć okno i wrócić w tym rysunku. Podgląd nie zapisuje oferty.');
      if(multi&&settings.sameLayout)hint.textContent='Wspólny rozstaw szafek i sprzętów. '+hint.textContent;
      const summary=node('div',{class:'layout-summary'});summary.append(status,table,hint);results.replaceChildren(summary);
      const rows=[],detail=node('div'),tools=node('div',{class:'layout-views'});
      results.append(detail,tools);
      let active;
      const current=()=>token===generation&&allowed();
      const check=()=>{if(!current())throw Error('Zamknięto porównanie.');};
      function select(row){
        if(!current()||row.link.disabled)return;
        if(active!==row){
          for(const dispose of cleanups.splice(0))dispose();
          group.close=null;
          const view=card(row.entry,rows.indexOf(row));
          view.amount.textContent=row.amount;
          if(row.warning)view.warning.textContent=row.warning;
          view.acceptPrice(row.total??row.partial??null,row.gaps);
          detail.replaceChildren(view.panel);
          if(results.dataset.ready==='yes')library.ready(results);
          active=row;
          for(const other of rows)other.link.setAttribute('aria-pressed',String(other===row));
        }
        scroll.scrollTop+=detail.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      }
      function add(base,key,opts=settings,customTitle,prepared){
        const entry=prepared||configure(roomId,room,base,opts,key),s=entry.summary;
        if(customTitle)s.title=customTitle;
        const tr=node('tr'),link=node('button',{type:'button'},(rows.length+1)+'. '+s.title);
        link.disabled=true;
        const name=node('td');name.append(link);tr.append(name);
        for(let i=0;i<3;i++)tr.append(node('td',{},'–'));
        const price=node('td',{},'Czeka');tr.append(price);table.append(tr);
        const row={entry,current:fullRoom(room,entry),tr,price,link,base,opts};
        link.onclick=()=>select(row);
        tr.onclick=e=>{if(e.target!==link)select(row);};
        rows.push(row);
        return row;
      }
      const seen=new Set(),signature=FC.kitchenPlanner.family;
      let expanded=false;
      if(multi){
        for(const key of FC.kitchenSettings.types){
          const winner=settings.selected[key];
          if(winner)add(winner.base,key,settings,null,winner.entry);
          else summary.append(node('p',{},FC.layoutOptions.profiles[key][0]+' · '+(settings.failures[key]||'brak miejsca na wymagane sprzęty.')));
        }
      }else{
        add(entries[0],settings.standard,settings,null,settings.selected[settings.standard].entry);
      }
      scroll.scrollTop+=results.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
      function readyCount(done=false){
        const ready=rows.filter(r=>!r.link.disabled).length;
        report(multi||done?ready+'/'+rows.length:ready+'…');
      }
      function finish(row,total,gaps,error){
        const s=row.entry.summary;
        if(!multi&&!row.manual){
          const id=signature(row.entry);
          if(seen.has(id)){row.tr.remove();rows.pop();return;}
          seen.add(id);
        }
        [s.lower,s.upper,s.drawerCount].forEach((value,i)=>row.tr.children[i+1].textContent=String(value));
        const focus=({function:'funkcjonalna',capacity:'pojemna',comfort:'wygodna'})[s.priority];
        if(!multi&&focus&&!row.manual){
          s.title+=' · '+focus;
          row.link.textContent=(rows.indexOf(row)+1)+'. '+s.title;
        }
        row.gaps=gaps;
        if(error){
          row.price.textContent='Do kontroli';row.amount='Nie udało się obliczyć ceny';
          row.warning=/Harmonogram niekompletny|SCHEDULE_ROUTE_REQUIRED/i.test(error)?[error,routeReminder()].filter(Boolean).join(' · '):error;
        }else if(gaps.length){
          row.partial=total;row.price.textContent=money(total)+' (częściowo)';row.amount='Częściowo · '+money(total);
          row.warning='Brak cen · '+gaps.join(', ')+'. Uzupełnij cennik lub dopłaty do wyposażenia.';
        }else{
          row.total=total;row.price.textContent=money(total)+(s.incomplete?' *':'');
          if(s.incomplete)hint.textContent=hint.textContent.split(' *')[0]+' * Niespełnione wymagania opisano przy wariancie.';
          row.amount=money(total)+' brutto'+(!budget?'':total>budget?' · przekroczono o '+money(total-budget):' · zostaje '+money(budget-total));
          if(budget&&total>budget)row.tr.className='layout-over';
        }
        row.link.disabled=false;readyCount(results.dataset.ready==='yes');
      }
      async function quote(row,auto=false){
        row.price.textContent='Liczę…';
        await new Promise(resolve=>root.setTimeout(resolve,16));
        if(!current())return;
        try{
          let {total,missing}=await FC.wycenaCore.estimateLayout(roomId,row.current,check);
          check();
          if(!Number.isFinite(total)||total<=0)throw Error('Sprawdź zakres wyceny.');
          const gaps=[...new Set([...row.entry.summary.missing,...missing.map(t=>t?.replace(/ · dopłata$/,''))])];
          const others=[];
          if(auto&&budget&&!gaps.length&&total>budget){
            let trial=0;
            const pause=async()=>{
              status.textContent=row.entry.summary.title+' · dopasowuję do '+money(budget)+' · próba '+(++trial);
              await new Promise(resolve=>root.setTimeout(resolve,16));
            };
            const first=!multi&&rows.length===1;
            const fit=await FC.kitchenBudget.fit({roomId,room,base:row.base,entry:row.entry,total,settings,check,pause,
              yieldUI:()=>new Promise(resolve=>root.setTimeout(resolve,0)),
              collect:first?other=>others.push(other):null});
            check();
            if(fit){
              if(!multi)fit.entry.summary.priority=first?'function':row.entry.summary.priority;
              Object.assign(row,{entry:fit.entry,base:fit.base,opts:fit.options,current:fullRoom(room,fit.entry)});
              total=fit.total;
            }
            if(first&&!row.entry.summary.incomplete)expanded=true;
          }
          finish(row,total,gaps);
          for(const other of others){
            if(rows.length>=3)break;
            const next=add(other.base,settings.standard,other.options,null,other.entry);
            finish(next,other.total,[]);
          }
        }catch(e){
          if(!current())return;
          const message=e.message||'Sprawdź dane wyceny.';
          finish(row,null,[message],message);
        }
      }
      const eligible=()=>rows.filter(r=>r.total&&!r.entry.summary.incomplete);
      const affordable=()=>eligible().filter(r=>r.total<=budget);
      async function priceAll(){
        for(const row of rows.slice()){
          status.textContent='Wyceniam · '+row.entry.summary.title;
          await quote(row,true);if(!current())return;
        }
        if(!multi&&!expanded){
          const tick=async()=>{await new Promise(resolve=>root.setTimeout(resolve,0));check();};
          const pending=await FC.kitchenBudget.expand(roomId,room,settings,tick);
          if(!current())return;
          for(const {base,entry} of pending){
            if(seen.has(signature(entry)))continue;
            await quote(add(base,settings.standard,settings,null,entry),true);if(!current())return;
          }
        }
        status.textContent='Porównanie · ceny brutto za pomieszczenie';
        if(budget){
          const best=affordable().sort((a,b)=>b.total-a.total)[0];
          if(best){
            best.tr.className='layout-fit';
            status.textContent='Najbliżej budżetu '+money(budget)+' · wariant '+(rows.indexOf(best)+1)+' · zostaje '+money(budget-best.total);
          }else{
            const lowest=Math.min(...eligible().map(r=>r.total));
            status.textContent=Number.isFinite(lowest)?'Najtańszy wyceniony wariant przekracza budżet o '+money(lowest-budget):'Żaden w pełni wyceniony wariant nie spełnia wszystkich wymagań.';
          }
        }
        const print=node('button',{type:'button',class:'btn'},'PDF dla klienta');
        print.onclick=async()=>{
          print.disabled=true;
          try{await FC.kitchenComparisonPrint.open({rows,walls,roomId,room,preview,check});}
          catch(error){if(current())status.textContent=error.message;}finally{print.disabled=false;}
        };
        tools.append(print);
        const sources=eligible().filter(row=>settings.rules?.[row.entry.summary.standard]&&row.total>budget);
        if(budget&&sources.length){
          const fit=node('button',{type:'button',class:'btn btn-primary'},'Dopasuj do budżetu');
          const start=node('select',{'aria-label':'Wariant do dopasowania'});
          for(const [i,row] of sources.entries())start.append(node('option',{value:i},row.entry.summary.title+' · '+money(row.total)));
          const report=node('p',{role:'status'});
          tools.append(start,fit,report);
          fit.onclick=async()=>{
            const source=sources[start.selectedIndex],key=source.entry.summary.standard;
            const cheap=settings.rules.economy,guard=FC.kitchenBudget.safeguards(source.entry,settings);
            const changes={lighting:{led:false,pantryLed:false},glass:{glass:false},servo:{servo:false},
              corner:{nerka:false,magic_corner:false},cargo:{cargo:false},system:{drawers:cheap.drawers},
              quantity:{banks:1},top:{top:cheap.top},front:{front:cheap.front,opening:cheap.opening},body:{body:cheap.body}};
            let profile={...(source.opts.profile||settings.rules[key])},price=source.total;
            const savings=[];
            fit.disabled=start.disabled=print.disabled=true;
            try{
              for(const stage of settings.rules.order){
                check();if(price<=budget)break;
                if(settings.locks.includes(stage)||stage==='quantity'&&(settings.drawers!=='auto'||profile.banks<=1))continue;
                const change=changes[stage];
                if(!change||Object.keys(change).some(k=>settings.chosen.includes(k))||Object.keys(change).every(k=>change[k]===profile[k]))continue;
                const candidate={...profile,...change};
                const entry=configure(roomId,room,source.base,{...source.opts,profile:candidate},key);
                if(!guard.valid(entry))continue;
                const label=FC.kitchenSettings.stages[stage];report.textContent='Sprawdzam · '+label;
                let result;
                try{result=await FC.wycenaCore.estimateLayout(roomId,fullRoom(room,entry),check);}
                catch(error){check();continue;}
                if(result.missing.length||!(result.total>0&&result.total<price))continue;
                savings.push(label+' −'+money(price-result.total));price=result.total;profile=candidate;
              }
              check();
              if(!savings.length){report.textContent='Brak potwierdzonych oszczędności przy wybranych blokadach.';return;}
              const row=add(source.base,key,{...source.opts,profile},source.entry.summary.title+' · dopasowana');
              row.manual=true;row.entry.notes.push(savings.join(' · '));
              await quote(row);check();
              report.textContent=row.total?'Oszczędność '+money(source.total-row.total)+(row.total>budget?' · nadal ponad budżetem':' · w budżecie'):'Wymaga uzupełnienia cen.';
              if(results.isConnected)select(row);
              library.refresh();
            }catch(error){if(current())report.textContent=error.message;}
            finally{fit.disabled=start.disabled=print.disabled=false;}
          };
        }
        results.dataset.ready='yes';readyCount(true);
        library.ready(results);
      }
      library.refresh();
      priceAll().catch(e=>{
        if(current()){report('');status.textContent=e.message;results.dataset.ready='error';library.refresh();}
      });
    }
    return {clear,show,suspend:()=>group.close?.(),resume:()=>group.restore?.()};
  }
  FC.layoutComparison={routeReminder,preview,create,mountPreview};
})(window);
