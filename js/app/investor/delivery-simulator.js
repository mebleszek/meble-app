(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const profileKey='fc_delivery_vehicle_profiles_v1';
  const starterProfile={name:'Fiat Ducato L2H2 · katalog',vehicle:{d:3120,w:1870,h:1932,doorW:1562,doorH:1790,doorX:154,wheels:[]}};
  const intersects=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.d&&b.y<a.y+a.d;
  const interior=(a,b)=>intersects(a,b)&&a.z<b.z+b.h&&b.z<a.z+a.h;
  const contains=(o,x,y,w,d)=>x>=o.x&&y>=o.y&&x+w<=o.x+o.w&&y+d<=o.y+o.d;
  const mm=(n,min=1)=>Number.isInteger(n)&&n>=min&&n<=20000;
  function validateVehicle(vehicle){
    const {w,d,h,doorW,doorH,doorX,wheels}=vehicle;
    if(![w,d,h,doorW,doorH].every(n=>mm(n))||!mm(doorX,0)||doorW+doorX>w||doorH>h)throw Error('Sprawdź wymiary wnętrza i otworu drzwiowego.');
    if(!Array.isArray(wheels)||wheels.length>2||wheels.some(o=>![o.w,o.d,o.h].every(n=>mm(n))||!mm(o.x,0)||!mm(o.y,0)||o.x+o.w>w||o.y+o.d>d||o.h>h))throw Error('Sprawdź położenie i wymiary nadkoli.');
  }
  function pack(vehicle,groups){
    validateVehicle(vehicle);
    const {d,doorW,doorH,doorX,wheels}=vehicle;
    if(!groups.length||groups.some(row=>!row.name.trim()||![row.w,row.d,row.h,row.qty].every(n=>mm(n))||row.qty>80)
      ||groups.reduce((sum,row)=>sum+row.qty,0)>80)throw Error('Wpisz poprawne wymiary i liczbę sztuk lub paczek (maksymalnie 80).');
    const trips=[],unloaded=[];
    const units=groups.flatMap((row,index)=>Array.from({length:row.qty},(_,unit)=>({...row,id:`${index}-${unit}`,
      label:row.qty>1?`${row.name} ${unit+1}`:row.name}))).sort((a,b)=>b.d*b.w-a.d*a.w||b.h-a.h);
    function find(row,trip){
      const orientations=[[row.w,row.d],...(row.rotate&&row.w!==row.d?[[row.d,row.w]]:[])];
      const blocks=[...wheels.map(wheel=>({...wheel,z:0})),...trip];
      const levels=[0,...new Set(row.stack?trip.filter(item=>item.stack).map(item=>item.z+item.h).sort((a,b)=>a-b):[])];
      for(const z of levels){
        if(z+row.h>doorH)continue;
        const supports=z?trip.filter(item=>item.stack&&item.z+item.h===z):[];
        for(const [width,length] of orientations){
          if(width>doorW||length>d)continue;
          const xs=[...new Set([doorX,doorX+doorW-width,...blocks.flatMap(o=>[o.x-width,o.x+o.w]),
            ...supports.flatMap(o=>[o.x,o.x+o.w-width])])];
          const ys=[...new Set([d-length,0,...blocks.map(o=>o.y-length),...supports.flatMap(o=>[o.y,o.y+o.d-length])])].sort((a,b)=>b-a);
          for(const y of ys)for(const x of xs){
            if(x<doorX||x+width>doorX+doorW||y<0||y+length>d)continue;
            if(z&&!supports.some(o=>contains(o,x,y,width,length)))continue;
            // A straight route from the door has to stay free for the full initial footprint.
            const route={x,y:0,z,w:width,d:y+length,h:row.h};
            if(!blocks.some(o=>interior(route,o)))return {...row,x,y,z,w:width,d:length};
          }
        }
      }
      return null;
    }
    for(const row of units){
      const existing=trips.find(trip=>{const place=find(row,trip);if(!place)return false;trip.push(place);return true;});
      if(existing)continue;
      const place=find(row,[]);
      if(place)trips.push([place]);
      else unloaded.push({label:row.label,reason:row.h>doorH?'Wyższa niż otwór drzwiowy':'Wymiary, przewężenie drzwi lub nadkola blokują przejazd w wybranych orientacjach'});
    }
    return {trips,unloaded};
  }

  function open({selection,accept,refresh,vehicleId}={}){
    const {node,field}=FC.drawingEditorControls;
    const content=node('div',{class:'panel-box-form'}),scroll=node('div',{class:'panel-box-form__scroll'}),settings=node('form',{class:'studio-grid'});
    const rows=node('div'),result=node('div',{role:'status'}),actions=node('div',{class:'panel-box-form__footer'});
    const dimensions=[['w','Szerokość wnętrza'],['d','Długość wnętrza'],['h','Wysokość wnętrza'],['doorW','Szerokość tylnych drzwi'],['doorH','Wysokość tylnych drzwi'],['doorX','Lewa krawędź drzwi od lewej ściany auta']];
    const sides=['lewe','prawe'],wheelFields=[['w','Wystaje od boku'],['d','Długość'],['h','Wysokość'],['y','Od tylnych drzwi']];
    const profilePanel=node('fieldset',{class:'studio-grid'}),profileSelect=node('select',{'aria-label':'Profil auta'});
    const fleet=FC.companyProfile?.read?.()?.transport?.vehicles||[];
    const costVehicle=node('select',{'aria-label':'Pojazd do kosztu w wycenie'});
    costVehicle.append(node('option',{value:''},'Pojazd przypisany w zleceniu'));
    for(const row of fleet)costVehicle.append(node('option',{value:row.id},row.name));
    costVehicle.value=fleet.some(row=>row.id===vehicleId)?vehicleId:'';
    const profileName=node('input',{type:'text',maxlength:80,'aria-label':'Nazwa profilu auta',placeholder:'Nazwa profilu auta'});
    const profileStatus=node('p',{role:'status'}),storeProfile=node('button',{type:'button',class:'btn'},'Zapisz profil auta');
    const measured=node('input',{type:'checkbox'}),verification=node('label',{},'Sprawdzono drzwi i oba nadkola w tym aucie');
    verification.prepend(measured);verification.hidden=true;
    let profiles=FC.storage.getJSON(profileKey,[]);
    if(!Array.isArray(profiles))profiles=[];
    function showProfiles(name){
      profileSelect.replaceChildren(node('option',{value:''},'Wybierz zapisane auto'));
      profileSelect.append(node('option',{value:'@ducato'},starterProfile.name));
      for(const profile of profiles)profileSelect.append(node('option',{value:profile.name},profile.name));
      profileSelect.value=name||'';
    }
    profileSelect.onchange=()=>{
      const starter=profileSelect.value==='@ducato';
      const profile=starter?starterProfile:profiles.find(row=>row.name===profileSelect.value);
      measured.checked=false;verification.hidden=!starter;
      if(!profile){profileName.value='';return;}
      profileName.value=profile.name;
      if(starter&&fleet.some(vehicle=>vehicle.id==='van'))costVehicle.value='van';
      for(const key of dimensions.map(([key])=>key))settings.elements.namedItem(key).value=profile.vehicle[key];
      for(const side of sides){
        const wheel=profile.vehicle.wheels.find(w=>w.side===side);
        for(const [key] of wheelFields)settings.elements.namedItem(side+key).value=wheel?.[key]||0;
      }
      result.replaceChildren();
      profileStatus.textContent=starter?'Wymiary katalogowe. Między nadkolami 1422 mm. Przed zastosowaniem sprawdź położenie drzwi oraz wymiary obu nadkoli.':'';
    };
    storeProfile.onclick=()=>{
      profileStatus.textContent='';
      try{
        const name=profileName.value.trim(),vehicle=readVehicle();
        if(!name)throw Error('Nadaj nazwę profilowi auta.');
        if(!verification.hidden&&!measured.checked)throw Error('Sprawdź drzwi i nadkola przed zapisaniem profilu.');
        validateVehicle(vehicle);
        const saved=[...profiles.filter(item=>item.name!==name),{name,vehicle}];
        if(saved.length>30)throw Error('Maksymalnie 30 profili auta. Wybierz nazwę profilu do aktualizacji.');
        if(!FC.storage.setJSON(profileKey,saved))throw Error('Nie udało się zapisać profilu na tym urządzeniu.');
        profiles=saved;showProfiles(name);verification.hidden=true;profileStatus.textContent='Profil zapisany na tym urządzeniu.';
      }catch(error){profileStatus.textContent=error.message;}
    };
    profilePanel.append(node('legend',{},'Profile auta'),profileSelect,profileName,storeProfile,costVehicle,profileStatus,verification);
    showProfiles();
    for(const [key,label] of dimensions)field(settings,label,key,key==='doorX'?0:'',key==='doorX'?0:1);
    for(const side of sides){
      const box=node('fieldset',{class:'studio-grid'});box.append(node('legend',{},'Nadkole '+side));
      for(const [key,label] of wheelFields)field(box,label,side+key,0,0);
      settings.append(box);
    }
    function readVehicle(){
      const values=new FormData(settings),read=key=>Number(values.get(key));
      const vehicle=Object.fromEntries(dimensions.map(([key])=>[key,read(key)]));
      vehicle.wheels=sides.flatMap(side=>{
        const [w,d,h,y]=wheelFields.map(([key])=>read(side+key));
        return w||d||h||y?[{w,d,h,y,side,x:side==='lewe'?0:vehicle.w-w}]:[];
      });
      return vehicle;
    }
    let revision=0,pending=false;
    const invalidateResult=()=>{revision++;result.replaceChildren();};
    const addRow=(initial={})=>{
      const row=node('fieldset',{class:'studio-grid'});row.append(node('legend',{},'Sztuka albo paczka w folii'));
      const name=node('input',{type:'text',name:'name','aria-label':'Nazwa',placeholder:'Np. paczka boków',maxlength:100});name.value=initial.name||'';row.append(name);
      for(const [key,label] of [['w','Szerokość'],['d','Długość'],['h','Wysokość po owinięciu']])field(row,label,key,initial[key]||'',1);
      const qty=node('input',{type:'number',name:'qty',min:1,max:80,'aria-label':'Liczba takich sztuk lub paczek'});qty.value=1;
      const quantity=node('label',{},'Liczba sztuk lub paczek');quantity.append(qty);
      const rotate=node('input',{type:'checkbox',name:'rotate'}),rotation=node('label',{},'Można obrócić na podłodze o 90°');rotation.append(rotate);
      const stack=node('input',{type:'checkbox',name:'stack'}),stacking=node('label',{},'Można piętrować');stacking.append(stack);
      const wrap=node('input',{type:'checkbox',name:'wrap'}),wrapping=node('label',{},'Pakowana w folię');wrap.checked=true;wrapping.append(wrap);
      const remove=node('button',{type:'button',class:'btn'},'Usuń');remove.onclick=()=>row.remove();
      row.append(quantity,rotation,stacking,wrapping,remove);rows.append(row);invalidateResult();
    };
    const fromProject=node('button',{type:'button',class:'btn'},'Dodaj złożone korpusy z wyceny');
    fromProject.onclick=()=>{
      const entries=selection?.materialScope?.includeCorpus===false||selection?.materialScope?.kind==='material'?[]:
        FC.wycenaCoreSource.selectedCabinets(selection?.selectedRooms||[]).filter(({cabinet,roomId})=>
          FC.cabinetCutlist.getCabinetCutList(cabinet,roomId).some(part=>part.role!=='front'&&!part.isFront));
      if(!entries.length){result.textContent='W bieżącym zakresie wyceny nie ma korpusów.';return;}
      for(const {cabinet:c,roomLabel} of entries)addRow({name:`${roomLabel} · ${c.studioFurniture?.name||c.subType}`,w:Math.round(c.width*10),d:Math.round(c.depth*10),h:Math.round(c.height*10)});
      fromProject.disabled=true;
    };
    const add=node('button',{type:'button',class:'btn'},'Dodaj sztukę lub paczkę');add.onclick=()=>addRow();
    const simulate=node('button',{type:'button',class:'btn btn-success'},'Sprawdź załadunek');
    scroll.addEventListener('input',invalidateResult);
    scroll.addEventListener('change',invalidateResult);
    rows.addEventListener('click',event=>{if(event.target.closest('button'))invalidateResult();});
    simulate.onclick=()=>{
      result.replaceChildren();
      try{
        const vehicle=readVehicle();
        const units=[...rows.children].map(element=>Object.fromEntries([...element.querySelectorAll('input')].map(e=>[e.name,e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value])));
        const output=pack(vehicle,units);
        result.append(node('h3',{},'Kursy z rozmieszczeniem · '+output.trips.length));
        for(const [i,trip] of output.trips.entries()){
          const group=node('details',{});group.open=i===0;group.append(node('summary',{},`Kurs ${i+1} · ${trip.length} szt.`));
          group.append(plan(vehicle,trip),...trip.map(item=>node('p',{},`${item.label} · X ${item.x}, Y ${item.y}, od podłogi ${item.z} mm`)));
          result.append(group);
        }
        if(output.unloaded.length)result.append(node('h3',{},'Sztuki bez przydziału'),...output.unloaded.map(x=>node('p',{},`${x.label} · ${x.reason}`)));
        else if(accept&&(verification.hidden||measured.checked)){
          const validRevision=revision;
          const commit=node('button',{type:'button',class:'btn btn-success'},'Zastosuj kursy i paczki w wycenie');
          const notice=node('p',{role:'status'});
          commit.onclick=async()=>{
            if(pending||revision!==validRevision)return;
            pending=true;commit.disabled=simulate.disabled=true;
            try{
              if(!await accept(output.trips.length,units.filter(row=>row.wrap).map(({w,d,h,qty})=>({w,d,h,qty})),costVehicle.value))throw Error();
              pending=false;FC.panelBox.close();refresh?.();
            }catch(_){notice.textContent='Nie potwierdzono zapisu. Sprawdź bieżący zakres wyceny.';}
            finally{pending=false;commit.disabled=simulate.disabled=false;}
          };
          result.append(commit,notice);
        }else if(accept){
          result.append(node('p',{},'Potwierdź drzwi i nadkola, aby przenieść wynik do wyceny.'));
        }
      }catch(error){result.textContent=error.message;}
    };
    scroll.append(node('p',{},'Wpisz wymiary gotowej paczki w folii lub pojedynczego elementu. Piętrowanie wymaga pełnego podparcia przez inną paczkę oznaczoną do piętrowania.'),profilePanel,settings,fromProject,add,rows,result);
    actions.append(simulate);content.append(scroll,actions);
    FC.panelBox.open({title:'Symulator załadunku',contentNode:content,boxClass:'panel-box--rozrys',beforeClose:()=>!pending});
  }

  function plan(vehicle,trip){
    const add=tag=>root.document.createElementNS('http://www.w3.org/2000/svg',tag),svg=add('svg');
    svg.setAttribute('viewBox',`-25 -25 ${vehicle.w+50} ${vehicle.d+50}`);svg.setAttribute('width','100%');svg.setAttribute('height','250');
    svg.setAttribute('aria-label','Rzut auta od tylnych drzwi');
    const box=(item,fill)=>{const rect=add('rect');for(const [k,v] of Object.entries({x:item.x,y:item.y,width:item.w,height:item.d,fill,stroke:'#21494b','stroke-width':12}))rect.setAttribute(k,v);svg.append(rect);};
    box({x:0,y:0,w:vehicle.w,d:vehicle.d},'#f0f3f5');
    for(const wheel of vehicle.wheels)box(wheel,'#516873');
    for(const item of trip)box(item,item.z?'#f0c983':'#91d5c6');
    box({x:vehicle.doorX,y:-14,w:vehicle.doorW,d:14},'#f0ae59');
    return svg;
  }
  FC.deliverySimulator={open,pack};
})(window);
