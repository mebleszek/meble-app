(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function measured(room){
    const copy=structuredClone(room);
    delete copy.layoutVariants;
    delete copy.layout;
    delete copy.production;
    copy.cabinets=[];copy.fronts=[];copy.sets=[];
    const d=copy.drawing2d;
    delete d.handleLayouts;
    delete d.finish;
    d.placements=[];d.surfaces=[];
    return copy;
  }
  function modes(panel,room){
    const {node}=FC.drawingEditorControls;
    const fieldset=node('fieldset',{class:'layout-group'}),selector=node('select',{name:'layout-mode','aria-label':'Tryb projektowania'});
    selector.append(node('option',{value:'new'},'Zaprojektuj od nowa'),node('option',{value:'fill'},'Uzupełnij istniejący układ'));
    const note=node('p');
    fieldset.append(node('legend',{},'Tryb projektowania'),selector,note);panel.append(fieldset);
    const count=room.cabinets.length;
    const hasPlan=!!(count||room.drawing2d.surfaces?.length||room.drawing2d.finish||room.layout||room.production);
    const fresh=()=>selector.value==='new';
    function describe(){
      note.textContent=fresh()?'Zachowam pomiary, przeszkody i przyłącza. Sprzęty możesz wybrać poniżej.'+
        (hasPlan?' Dopiero po potwierdzeniu wymienisz zabudowę całego pomieszczenia ('+count+' szafek), także poza wybranymi ścianami.':''):
        'Pozostawię istniejące szafki i blaty na miejscu. Wykorzystam wolne odcinki wybranych ścian.';
    }
    describe();selector.addEventListener('change',describe);
    return {selector,fresh,replace:()=>fresh()&&hasPlan};
  }

  // Report the furthest stage reached by any candidate. Earlier failed
  // permutations of the corner orientation need not have blocked that layout.
  function diagnostics(options,walls,room){
    const G=FC.drawingGeometry;
    let stage=-1,reasons=new Set();
    function reject(rank,message){
      if(rank>stage){stage=rank;reasons.clear();}
      if(rank===stage)reasons.add(message);
      return null;
    }
    function appliance(rank,label,cab,pin,dim,slots,drain){
      const ids=pin?.wallId?[pin.wallId]:options.walls;
      const where=ids.map(id=>G.wallName(id,walls)).join(', ');
      const at=pin?.along!=null?' od '+pin.along+' mm':'';
      const span=dim?.span||Math.round(cab.width*10);
      let cause=slots<span?'Największy wolny odcinek na wymaganej wysokości ma '+slots+' mm. Brakuje '+(span-slots)+' mm.':
        'Sprawdź położenie, przeszkody oraz przestrzeń na otwarcie frontu.';
      if(drain)cause='Odpływ musi się znaleźć wewnątrz korpusu zlewu. Sprawdź jego ścianę i wysokość.';
      return reject(2+rank,
        label+' · '+span+' mm · '+where+at+'. '+cause);
    }
    function message(){
      const text=[...reasons].slice(0,2).join(' ')||'Na wybranych ścianach nie pozostał odcinek na nową szafkę.';
      return text+(room.drawing2d.placements.length?' Aby zmienić rozmieszczenie istniejących szafek, wybierz „Zaprojektuj od nowa”.':'');
    }
    return {reject,appliance,message};
  }
  function afterReplacement(state,patch,room){
    patch.saved=structuredClone(room);
    Object.assign(state,{selected:null,surface:null,joint:null,panel:'cabinet-list'});
  }
  FC.layoutMode={modes,measured,diagnostics,afterReplacement};
})(window);
