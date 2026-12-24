(function(root){
  'use strict';
  const FC=root.FC;
  const studio=FC.studioFurniture;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const shapes={rectangle:'Prostokąt',slope:'Skos narożnika',cutout:'Wcięcie narożnika',custom:'Własny obrys'};
  const recipes=[
    ['bookcase','Regał',1800,350,2100,3,2,0,0],
    ['cabinet','Szafka',600,550,720,1,1,2,0],
    ['wardrobe','Szafa',1600,600,2100,2,3,2,0],
    ['desk','Biurko z kontenerkiem',1600,700,750,1,1,0,400],
    ['table','Stół z bokami',1600,700,750,1,0,0,0],
    ['drawer','Skrzynka szuflady',500,450,180,1,0,0,0]
  ];

  function interiorForm(recipe,{make,button,input,select}){
    const api=FC.studioParametric,section=make('details','','studio-tools');
    section.append(make('summary','Konstrukcja i komory indywidualne'));
    const settings=make('div','','studio-grid'),tree=make('div');
    const base=recipe.kind==='bookcase'||recipe.kind==='desk'?'none':'internal';
    settings.append(select('Wieńce',[['','Ze wzorca'],['inside','Między bokami'],['overlay','Na bokach i pod bokami']],recipe.crowns||'',v=>{
      if(v)recipe.crowns=v;else delete recipe.crowns;
    }),select('Plecy',[['','Ze wzorca'],['none','Bez pleców'],['internal','Wewnątrz'],['external','Nakładane']],recipe.back||'',v=>{
      if(v)recipe.back=v;else delete recipe.back;
    }));
    if(recipe.kind!=='desk')settings.append(input('Wysokość po prawej pod skosem (mm, 0 = bez skosu)',recipe.topHeightRight||0,v=>{
      if(v>0)recipe.topHeightRight=v;else delete recipe.topHeightRight;
    },'number'),make('p','Dla zabudowy pod skosem wybierz „Bez pleców”. Górna przestrzeń zostaje otwarta.'));
    const uid=()=>root.crypto.randomUUID().slice(0,18);
    function renderNode(node,replace,path){
      const box=make('details','','studio-tools');box.open=path==='1';
      box.append(make('summary',(node.axis?'Podział ':'Komora ')+path));
      const grid=make('div','','studio-grid');
      const axis=select('Przegroda',[['x','Pionowa lewo / prawo'],['z','Pozioma dół / góra'],['y','Pionowa przód / tył']],node.axis||'x',v=>{
        if(node.axis)node.axis=v;
      });
      grid.append(axis);
      if(node.axis){
        grid.append(input('Stały wymiar pierwszej komory (mm, 0 = proporcja)',node.fixedMm,v=>{node.fixedMm=v;},'number'),
          input('Udział pierwszej komory (%, 0 = równe komory)',node.share,v=>{node.share=v;},'number'));
        box.append(grid,renderNode(node.first,v=>{node.first=v;},path+'.1'),renderNode(node.second,v=>{node.second=v;},path+'.2'));
      }else{
        grid.append(input('Półki',node.shelves,v=>{node.shelves=v;},'number'),
          input('Cofnięcie półek od przodu (mm)',node.inset,v=>{node.inset=v;},'number'),
          input('Luz półek po każdej stronie (mm)',node.clearance,v=>{node.clearance=v;},'number'),
          select('Front komory',[['none','Otwarta'],...Object.entries(api.frontNames)],node.front,v=>{node.front=v;}),
          input('Liczba drzwi lub frontów szuflad',node.fronts,v=>{node.fronts=v;},'number'),
          button('Podziel tę komorę',()=>{
            replace({id:uid(),axis:axis.querySelector('select').value,fixedMm:0,share:0,first:node,second:api.leaf(uid())});
            render();
          }));
        box.append(grid);
      }
      return box;
    }
    function render(){
      tree.replaceChildren();
      if(recipe.interior)tree.append(renderNode(recipe.interior,v=>{recipe.interior=v;},'1'),
        button('Wróć do równych komór wzorca',async()=>{
          if(!await FC.confirmBox.ask({title:'Wrócić do równych komór?',message:'Własne podziały i fronty komór znikną po zastosowaniu wzorca.',confirmText:'Wróć do równych',cancelText:'Anuluj'}))return;
          delete recipe.interior;render();
        }));
      else tree.append(button('Ustaw komory osobno',()=>{
        recipe.interior=api.defaultInterior(recipe.kind==='desk'?1:Math.max(1,Math.min(8,Number(recipe.bays)||1)),Number(recipe.shelves)||0);
        recipe.back??=base;render();
      }));
    }
    section.append(settings,tree);render();return section;
  }

  function builder(draft,{make,button,input,select,materials,apply,detach,report}){
    const form=make('details','','studio-tools');
    form.append(make('summary','Korpusy i wzorce wymiarowe'));
    const fields=make('div','','studio-grid');
    const items=materials();
    const defaults=kind=>{
      const [id,,width,depth,height,bays,shelves,fronts,pedestal]=recipes.find(row=>row[0]===kind);
      return {kind:id,width,depth,height,bays,shelves,fronts,pedestal,gap:0,materialId:items[0]?.id||'',thickness:Number(items[0]?.thicknessMm)||18};
    };
    let recipe=draft.recipe?copy(draft.recipe):defaults('bookcase');
    function render(){
      fields.replaceChildren(select('Wzorzec',recipes.map(([id,label])=>[id,label]),recipe.kind,value=>{recipe=defaults(value);render();}),
        select('Materiał',[['','Wybierz materiał'],...items.map(row=>[row.id,row.name])],recipe.materialId,value=>{
          recipe.materialId=value;recipe.thickness=Number(items.find(row=>row.id===value)?.thicknessMm)||recipe.thickness;
        }));
      const dimensions=[['width','Szerokość (mm)'],['depth','Głębokość całkowita (mm)'],['height','Wysokość (mm)']];
      if(['bookcase','cabinet','wardrobe'].includes(recipe.kind))dimensions.push(['bays','Komory'],['shelves','Półki na komorę'],['fronts','Fronty'],['gap','Szczelina frontów (mm)']);
      if(recipe.kind==='desk')dimensions.push(['pedestal','Szerokość kontenerka (mm)'],['shelves','Półki kontenerka'],['fronts','Fronty kontenerka'],['gap','Szczelina frontów (mm)']);
      for(const [key,label] of dimensions)fields.append(input(label,recipe[key],value=>{recipe[key]=value;},'number'));
      if(['bookcase','cabinet','wardrobe','desk'].includes(recipe.kind))fields.append(interiorForm(recipe,{make,button,input,select}));
      fields.append(button('Zastosuj wzorzec',async()=>{
        try{await apply(copy(recipe));render();}catch(error){report(error.message);}
      },'btn btn-success'));
      if(draft.recipe)fields.append(button('Odłącz wzorzec',()=>{detach();render();}));
    }
    form.append(fields);render();return form;
  }

  function resizeForm(draft,{make,button,input,apply,report}){
    const element=make('details','','studio-tools');
    element.append(make('summary','Zmień wymiar całego mebla'));
    const fields=make('div','','studio-grid');
    const target=studio.bounds(draft);
    for(const [axis,label] of [['x','Szerokość (mm)'],['y','Głębokość (mm)'],['z','Wysokość (mm)']]){
      fields.append(input(label,target[axis],value=>{target[axis]=value;},'number'));
    }
    fields.append(button('Przelicz formatki',async()=>{
      try{await apply(studio.resize(draft,target));}catch(error){report(error.message);}
    },'btn btn-success'));
    element.append(fields);return element;
  }

  function drawerForm(draft,{make,button,select,uid,apply,report}){
    let compartments;
    try{compartments=FC.studioParametric.drawerCompartments(draft.recipe);}catch(_){return null;}
    if(!compartments.length)return null;
    const form=make('details','','studio-tools'),grid=make('div','','studio-grid');
    form.append(make('summary','Kompletne szuflady z cennika'),grid);
    const systems=FC.roomPreferences.getDrawerSystemOptions().filter(row=>row.system);
    let target=compartments[0].id,system='',color='white',motion='soft',working=false;
    grid.append(select('Komora',compartments.map(({id,count,region},index)=>[id,`Komora ${index+1} · ${region.xSize} mm · ${count} frontów`]),target,v=>{target=v;}),
      select('System szuflad',[['','Wybierz system'],...systems.map(row=>[row.key,row.label])],system,v=>{system=v;}),
      select('Kolor dna',[['white','Biały'],['grey','Szary']],color,v=>{color=v;}),
      select('Prowadnice',[['soft','Cichy domyk'],['push','Naciśnij, aby otworzyć']],motion,v=>{motion=v;}),
      button('Dobierz i wstaw szuflady',async()=>{
        if(working)return;
        const snapshot=JSON.stringify(draft);
        working=true;
        try{
          await FC.businessFeatures?.prepare();
          if(!form.isConnected||JSON.stringify(draft)!==snapshot)return;
          apply(FC.studioCabinetImport.fitDrawers(draft,target,systems.find(row=>row.key===system),color,motion,uid));
        }catch(error){report(error.message);}finally{working=false;}
      },'btn btn-success'));
    return form;
  }

  function combine(model,component,position,uid){
    if(!component.noWork&&!component.connections.length&&!component.operations.length&&!component.imports?.length){
      throw Error('Potwierdź robociznę lub brak dodatkowych prac w meblu z biblioteki przed wstawieniem do zespołu.');
    }
    if(model.parts.length&&(model.edgeMode||'body')!==(component.edgeMode||'body')){
      throw Error('Meble w zespole muszą korzystać z tego samego sposobu wyceny PCV.');
    }
    const inserted=studio.copy(component,uid);
    for(const part of inserted.parts){
      delete part.role;
      for(const axis of ['x','y','z'])part[axis]+=position[axis];
    }
    const next={...model,parts:[...model.parts,...inserted.parts],connections:[...model.connections,...inserted.connections],
      operations:[...model.operations,...inserted.operations],hardware:[...(model.hardware||[]),...(inserted.hardware||[])],
      imports:[...(model.imports||[]),...(inserted.imports||[])],edgeMode:model.parts.length?model.edgeMode||'body':inserted.edgeMode||'body',
      groups:[...(model.groups||[]),{id:uid(),name:inserted.name,partIds:inserted.parts.map(part=>part.id)}],
      noWork:model.parts.length?model.noWork&&inserted.noWork:inserted.noWork};
    studio.validate({...next,name:next.name||'Szkic zespołu',category:next.category||'Meble modułowe'});
    return next;
  }
  function moveGroup(draft,group,position){
    const axes=['x','y','z'],members=draft.parts.filter(part=>group.partIds.includes(part.id));
    const origin=Object.fromEntries(axes.map(axis=>[axis,Math.min(...members.map(part=>part[axis]))]));
    const parts=draft.parts.map(part=>members.includes(part)?{...part,...Object.fromEntries(axes.map(axis=>[axis,part[axis]-origin[axis]+position[axis]]))}:part);
    const next={...draft,parts};studio.validate({...next,name:next.name||'Szkic zespołu',category:next.category||'Meble modułowe'});
    return next;
  }
  function groupForm(draft,{make,button,input,apply,report}){
    const section=make('details','','studio-tools');section.append(make('summary','Podzespoły mebla'));
    for(const group of draft.groups||[]){
      const fields=make('fieldset','','studio-grid');fields.append(make('legend',group.name+' · '+group.partIds.length+' formatek'));
      const position={};
      for(const [axis,label] of [['x','Od lewej X (mm)'],['y','Od przodu Y (mm)'],['z','Od dołu Z (mm)']]){
        position[axis]=Math.min(...draft.parts.filter(part=>group.partIds.includes(part.id)).map(part=>part[axis]));
        fields.append(input(label,position[axis],value=>{position[axis]=value;},'number'));
      }
      fields.append(button('Przesuń podzespół',()=>{
        try{apply(moveGroup(draft,group,position));}catch(error){report(error.message);}
      }));section.append(fields);
    }
    return section;
  }

  function mirror(part,axis){
    const across=axis==='a',span=part[axis],key=across?'x':'y',pos=across?0:1;
    const edgeKeys=across?['h1','h2']:['w1','w2'],allowanceKeys=across?['start','end']:['near','far'];
    const result=copy(part);
    [result.edges[edgeKeys[0]],result.edges[edgeKeys[1]]]=[result.edges[edgeKeys[1]],result.edges[edgeKeys[0]]];
    if(result.allowance){
      const old=result.allowance;
      [old[allowanceKeys[0]],old[allowanceKeys[1]]]=[old[allowanceKeys[1]],old[allowanceKeys[0]]];
      for(const field of allowanceKeys)if(old[field]===undefined)delete old[field];
    }
    if(result.relief)result.relief[key]=span-result.relief[key]-result.relief[axis];
    if(result.profile){
      const shape=result.profile;
      for(const point of shape.outline)point[pos]=span-point[pos];
      for(const hole of shape.holes)hole[key]=span-hole[key]-(hole.diameter??hole[axis]);
    }
    studio.validateGeometry(result);
    return result;
  }

  function transformForm(draft,part,{make,button,select,apply,report}){
    const section=make('details','','studio-tools studio-profile');section.append(make('summary','Wyrównaj lub odbij formatkę'));
    let ref='',axis='x',mode='near';
    const grid=make('div','','studio-grid');
    grid.append(select('Względem formatki',[['','Wybierz'],...draft.parts.filter(row=>row!==part).map(row=>[row.id,row.name])],'',v=>{ref=v;}),
      select('Oś',[['x','X · lewa / prawa'],['y','Y · przód / tył'],['z','Z · dół / góra']],axis,v=>{axis=v;}),
      select('Wyrównanie',[['near','Początek'],['mid','Środek'],['far','Koniec']],mode,v=>{mode=v;}),button('Wyrównaj',()=>{
        const target=draft.parts.find(row=>row.id===ref);if(!target){report('Wybierz formatkę odniesienia.');return;}
        const offset=(studio.size(target)[axis]-studio.size(part)[axis])*({near:0,mid:.5,far:1})[mode];
        apply({...part,[axis]:Math.round(target[axis]+offset)});
      }));
    for(const direction of ['a','b'])grid.append(button('Odbij wzdłuż '+direction.toUpperCase(),()=>{
      try{apply(mirror(part,direction));}catch(error){report(error.message);}
    }));
    section.append(grid);return section;
  }
  function components(draft,{make,button,field,select,input,library,apply,report,uid}){
    const box=make('details','','studio-tools');
    box.append(make('summary','Dodaj mebel z biblioteki do zespołu'));
    const fields=make('div','','studio-grid'),rows=library();
    const position={x:studio.bounds(draft).x,y:0,z:0};
    let selected='',manualX=false;
    fields.append(select('Mebel',[['','Wybierz mebel'],...rows.map(row=>[row.id,row.name+' · '+row.category])],'',value=>{selected=value;}));
    for(const [axis,label] of [['x','Od lewej X (mm)'],['y','Od przodu Y (mm)'],['z','Od dołu Z (mm)']]){
      const control=input(label,position[axis],value=>{position[axis]=value;if(axis==='x')manualX=true;},'number');
      if(axis==='x')box.addEventListener('toggle',()=>{
        if(box.open&&!manualX)control.querySelector('input').value=position.x=studio.bounds(draft).x;
      });
      fields.append(control);
    }
    fields.append(button('Dodaj do zespołu',()=>{
      const source=rows.find(row=>row.id===selected);
      if(!source){report('Wybierz zapisany mebel.');return;}
      if(!manualX)position.x=studio.bounds(draft).x;
      try{apply(combine(draft,source,position,uid));}catch(error){report(error.message);}
    },'btn btn-success'));
    box.append(fields);return box;
  }

  function readPoints(value){
    const lines=value.trim().split(/\r?\n/).filter(Boolean);
    if(lines.length<3||lines.length>32||lines.some(line=>!/^\s*\d+\s+\d+\s*$/.test(line)))throw Error('Podaj od 3 do 32 punktów. W każdym wierszu wpisz dwie liczby w mm.');
    return lines.map(line=>line.trim().split(/\s+/).map(Number));
  }
  function profileForm(part,{make,button,input,select,field,apply,report}){
    const box=make('details','','studio-tools studio-profile');
    box.append(make('summary','Kształt, PCV i naddatki'));
    const controls=make('div','','studio-grid');
    const baseline=()=>[[0,0],[part.a,0],[part.a,part.b],[0,part.b]];
    let form=part.profile?copy(part.profile):{outline:baseline(),holes:[],pcv:[false,false,false,false]};
    const allowance={...part.allowance};
    let mode=part.profile?'custom':'rectangle',rise=0,run=0;
    function render(){
      const nextOutline=outline=>{form.outline=outline;form.pcv=outline.map(()=>false);render();};
      controls.replaceChildren(select('Kształt',Object.entries(shapes),mode,value=>{
        mode=value;
        if(value==='rectangle')nextOutline(baseline());
        else render();
      }));
      if(mode==='slope'||mode==='cutout'){
        controls.append(input('Od prawej (mm)',run,value=>{run=value;},'number'),input('Od góry (mm)',rise,value=>{rise=value;},'number'),
          button('Ustaw kontur',()=>{
            if(!(run>0&&run<part.a&&rise>0&&rise<part.b)){report('Podaj wymiary wycięcia mniejsze niż formatka.');return;}
            const {a,b}=part;
            nextOutline([[0,0],[a,0],[a,b-rise],...(mode==='cutout'?[[a-run,b-rise]]:[]),[a-run,b],[0,b]]);
          }));
      }
      if(mode==='custom'){
        const points=make('textarea','','investor-form-input');points.rows=5;points.value=form.outline.map(row=>row.join(' ')).join('\n');
        controls.append(field('Punkty obrysu A B (mm), po jednym wierszu',points),button('Ustaw punkty',()=>{
          try{nextOutline(readPoints(points.value));}catch(error){report(error.message);}
        }));
      }
      if(mode!=='rectangle'||form.holes.length){
        const edges=make('fieldset','','studio-edges');edges.append(make('legend','PCV na obrysie po obróbce'));
        const selected=form.outline.map(([x,y],i)=>{
          const [a,b]=form.outline[(i+1)%form.outline.length];
          return Math.hypot(a-x,b-y);
        });
        for(const [index,length] of selected.entries()){
          const check=make('input');check.type='checkbox';check.checked=form.pcv[index];
          check.onchange=()=>{form.pcv[index]=check.checked;};
          edges.append(field((index+1)+' · '+Math.round(length)+' mm',check));
        }
        controls.append(edges);
      }
      for(const [index,hole] of form.holes.entries()){
        const entry=make('fieldset','','studio-grid studio-hole');
        entry.append(make('legend','Otwór '+(index+1)));
        const dimensions=hole.diameter===undefined?[['x','Od lewej (mm)'],['y','Od dołu (mm)'],['a','Szerokość (mm)'],['b','Wysokość (mm)']]:
          [['x','Środek od lewej (mm)'],['y','Środek od dołu (mm)'],['diameter','Średnica (mm)']];
        for(const [key,label] of dimensions){
          entry.append(input(label,hole[key],value=>{hole[key]=value;},'number'));
        }
        entry.append(button('Usuń otwór',()=>{form.holes.splice(index,1);render();}));controls.append(entry);
      }
      controls.append(button('Dodaj prostokątny otwór',()=>{
        form.holes.push({x:0,y:0,a:0,b:0});render();
      }),button('Dodaj okrągły otwór',()=>{
        form.holes.push({x:0,y:0,diameter:0});render();
      }));
      const extra=make('fieldset','','studio-grid studio-hole');extra.append(make('legend','Naddatki do rozkroju'));
      for(const [key,label] of [['start','Lewy (mm)'],['end','Prawy (mm)'],['near','Górny (mm)'],['far','Dolny (mm)']]){
        extra.append(input(label,allowance[key]??0,value=>{allowance[key]=value;},'number'));
      }
      controls.append(extra,button('Zastosuj do formatki',()=>{
        if(Object.values(allowance).some(value=>!Number.isSafeInteger(value)||value<0)){
          report('Podaj naddatki w pełnych milimetrach.');return;
        }
        const extraMm=Object.fromEntries(Object.entries(allowance).filter(([,n])=>n));
        const profile=(mode!=='rectangle'||form.holes.length)?copy(form):undefined;
        apply(profile,Object.keys(extraMm).length?extraMm:undefined);
      },'btn btn-success'));
    }
    box.append(controls);render();return box;
  }

  function card(draft,part,{make}){
    const card=make('section','','studio-workshop-card');
    const material=FC.catalogSelectors.getSheetMaterials().find(row=>row.id===part.materialId);
    const prepared=studio.cutParts(draft).find(row=>row.partRoleIds[0]==='studio.'+part.id);
    const [blankA,blankB]=FC.cutAllowance.blank(part.a,part.b,part.allowance);
    const text=make('p',draft.name+' · '+part.name+' · '+part.id);
    const grain={default:'Z materiału',horizontal:'Wzdłuż A',vertical:'Wzdłuż B',none:'Dowolny obrót'};
    const sheet=make('dl');
    const workRates=new Map(studio.laborDefinitions().map(row=>[row.id,row.name]));
    const joined=draft.connections.filter(row=>row.from===part.id||row.to===part.id);
    const notes=draft.operations.filter(row=>row.partId===part.id).concat(joined).map(row=>{
      const other=joined.includes(row)?draft.parts.find(p=>p.id===(row.from===part.id?row.to:row.from)):null;
      return (workRates.get(row.rateId)||'Pozycja niepotwierdzona')+' × '+row.qty+(other?' · '+other.name:'');
    });
    const mm=(a,b)=>a+' × '+b+' × '+part.thickness+' mm';
    const edges=part.profile?part.profile.outline.map(([x,y],i)=>{
      const [a,b]=part.profile.outline[(i+1)%part.profile.outline.length];
      return (i+1)+'. ('+x+', '+y+') → ('+a+', '+b+')'+(part.profile.pcv[i]?' · PCV':'');
    }).join(' / '):Object.keys(part.edges).filter(key=>part.edges[key]).join(', ');
    for(const [label,value] of [
      ['Materiał',material?.name||'Brak materiału'],['Wymiar gotowy',mm(part.a,part.b)],['Do rozkroju',mm(blankA,blankB)],
      ['Usłojenie',grain[part.grain]],['Naddatki',FC.cutAllowance.note(part.allowance,FC.cutAllowance.partLabels)||'Brak'],
      ['Krawędzie',edges||'Bez PCV'],['PCV',FC.materialEdgeStore.edgingMetersForPart(prepared,prepared.studioEdges).toFixed(3)+' m'],
      ['Otwory',part.profile?.holes.map(h=>(h.diameter===undefined?h.a+' × '+h.b:'Ø '+h.diameter)+' mm, od A '+h.x+' mm, od B '+h.y+' mm').join(' / ')||'Brak'],
      ['Wpust',part.relief?part.relief.a+' × '+part.relief.b+' mm, od A '+part.relief.x+' mm, od B '+part.relief.y+' mm, gł. '+part.relief.depth+
        ' mm, '+(part.relief.face==='high'?'strona dodatnia osi grubości':'strona zerowa osi grubości'):'Brak'],
      ['Okucia',(draft.hardware||[]).filter(row=>row.partId===part.id).map(row=>{
        const item=studio.hardwareCatalog().find(item=>item.id===row.sku);
        return [item?.name||'Brak potwierdzonej pozycji',item?.symbol||row.sku,String(row.qty)+' szt.'].join(' · ');
      }).join(' / ')||'Brak'],
      ['Czynności i połączenia',notes.join(' / ')||'Brak przypisanych pozycji']
    ])sheet.append(make('dt',label),make('dd',value));
    const view=part.plane==='xy'?'top':part.plane==='xz'?'front':'side';
    const shape=FC.studioFurnitureInteraction.render({parts:[{...part,x:0,y:0,z:0}]},view);
    card.append(make('h2','Karta formatki'),text,shape,sheet);
    return card;
  }
  function print(draft,part,helpers){
    const {make}=helpers,document=make('main');
    if(part)document.append(card(draft,part,helpers));
    else {
      document.append(make('h1','Dokumentacja warsztatowa · '+draft.name),make('p',draft.category+' · '+draft.parts.length+' formatek'));
      for(const [view,label] of [['front','Przód'],['top','Rzut'],['side','Bok']]){
        document.append(make('h3',label),FC.studioFurnitureInteraction.render(draft,view));
      }
      for(const item of draft.parts)document.append(card(draft,item,helpers));
    }
    FC.rozrysPrint.openPrintView('<!doctype html><meta charset="utf-8"><title>Dokumentacja Studio mebli</title>'+
      '<style>body{font:15px system-ui;margin:28px}svg{display:block;width:100%;height:22vh}dl{display:grid;grid-template-columns:10em 1fr;gap:8px}dd{margin:0;overflow-wrap:anywhere}dt{font-weight:bold}section{break-before:page}</style>'+document.outerHTML,
      {openInfo:(title,message)=>FC.infoBox.open({title,message,okOnly:true})});
  }
  FC.studioFurnitureTools={builder,resizeForm,profileForm,card,print,components,groupForm,transformForm,moveGroup,mirror,drawerForm};
})(window);
