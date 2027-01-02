(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const HEXA='krawędziowy HEXA GTV',UZ='nakładany UZ-819 GTV';
  const orientations=['horizontal','vertical'];
  const sizes=(rows,prefix,suffix)=>Object.freeze(rows.map(([length,spacing,sku])=>Object.freeze({
    length,spacing:Object.freeze(Array.isArray(spacing)?spacing:[spacing]),sku:sku||prefix+String(spacing).padStart(3,'0')+suffix
  })));
  const hexa=sizes([
      [50,32,'UA-HEXA-32-20M'],[96,64,'UA-HEXA-64-20M'],[150,96,'UA-HEXA-96-20M'],
      [190,160,'UA-HEXA-160-20M'],[225,192,'UA-HEXA-192-20M'],[290,256,'UA-HEXA-256-20M'],
      [360,320,'UA-HEXA-320-20M'],[596,[256,256],'UA-HEXA-256-596-20M'],
      [796,[352,352],'UA-HEXA-352-796-20M'],[1200,[352,352,352],'UA-HEXA-1200-20M']
    ]);
  const catalog=Object.freeze({
    hexa,ukw:Object.freeze(hexa.map(r=>Object.freeze({...r,sku:'UKW-'+r.length}))),
    uz:sizes([[129,96],[161,128],[193,160],[225,192],[289,256],[353,320],[439,416],[511,480]],'UZ-819','-20')
  });
  const series=mode=>String(mode||'').trim().toLowerCase()===HEXA.toLowerCase()?'hexa':
    String(mode||'').trim().toLowerCase()===UZ.toLowerCase()?'uz':
    String(mode||'').trim().toLowerCase()==='frez ukw wybiórczy'?'ukw':null;
  const titles={hexa:'GTV HEXA czarny mat',uz:'GTV UZ-819 czarny',ukw:'Frez UKW wybiórczy'};
  const edgeTitles={top:'góra',bottom:'dół',left:'lewa',right:'prawa',center:'środek'};
  const eligible=new Set(['door','drawer','flap','cargo','built-in-fridge','appliance-front','corner-l','carousel']);
  const round=value=>Math.round(value*1000)/1000;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const model=(kind,sku)=>catalog[kind]?.find(row=>row.sku===sku);
  const owner=cab=>cab?.setId||cab?.id;
  function get(room,cab){
    const layout=room?.drawing2d?.handleLayouts?.[owner(cab)]||{};
    return layout.orientation||!cab?.handleOrientation?layout:{...layout,orientation:cab.handleOrientation};
  }
  const mountedSpan=row=>row.spacing.reduce((sum,n)=>sum+n,0);

  function chooseSize(kind,axis,dimension,fits=()=>true){
    if(!Number.isFinite(dimension)||dimension<=0||!catalog[kind])return null;
    const verticalUz=kind==='uz'&&axis==='vertical';
    const divisor=verticalUz?10:3, upper=verticalUz?3:2;
    const candidates=catalog[kind].filter(fits);
    const fitted=candidates.find(row=>divisor*row.length>dimension&&upper*row.length<dimension);
    if(fitted)return {model:fitted,fallback:false};
    const smaller=candidates.findLast(row=>divisor*row.length<dimension);
    return smaller?{model:smaller,fallback:true}:null;
  }

  function faces(parts,cab,dimensions){
    const byKind={};
    const width=dimensions?.width??Number(cab.width)*10;
    const height=dimensions?.height??Number(cab.height)*10;
    const panels=parts.filter(part=>eligible.has(part.kind)&&!part.ghost&&!part.handleExcluded&&part.w>0&&part.h>0);
    const topology=cab.subType+':'+panels.map(part=>part.kind).join(',');
    return panels.map(part=>{
      const index=(byKind[part.kind]||0)+1;
      byKind[part.kind]=index;
      const peers=panels.filter(p=>p.kind===part.kind&&p.y===part.y);
      const cornerEnd=cab.subType==='narozna_l'?(part===panels[0]?'right':'left'):null;
      const hinge=cornerEnd||(peers.length===2&&part===peers[1]?'right':'left');
      return {...part,part,topology,cornerEnd,paired:peers.length===2,handleKey:part.kind+'-'+index,width:round(part.w*width),height:round(part.h*height),
        fromFloor:Number.isFinite(dimensions?.top)?round(dimensions.top-(part.y+part.h)*height):undefined,hinge};
    });
  }

  function geometry(kind,axis,front,row,{zone,edge,override}){
    const vertical=axis==='vertical', D=vertical?front.height:front.width;
    const half=row.length/2, halfCenters=mountedSpan(row)/2;
    const clearance=front.cornerEnd?(kind==='uz'?31.75:24):0;
    const range=vertical?[half,D-half]:[half+(front.cornerEnd==='left'?clearance:0),D-half-(front.cornerEnd==='right'?clearance:0)];
    if(range[1]<range[0])return null;
    const tall=zone==='tall';
    const installedEdge=vertical?(front.hinge==='left'?'right':'left'):edge;
    const targetCross=kind!=='uz'?(vertical?(installedEdge==='left'?0:front.width):
      installedEdge==='bottom'?front.height:0):
      vertical?(installedEdge==='left'?37:front.width-37):
        tall?front.fromFloor+front.height-950:
          (zone==='middle'||front.kind==='drawer')&&front.kind!=='flap'?front.height/2:
            installedEdge==='bottom'?front.height-64:64;
    const cross=vertical?front.width:front.height;
    const across=tall&&!vertical&&kind==='uz'&&cross>=8.5?clamp(targetCross,4.25,cross-4.25):targetCross;
    if(kind==='uz'&&(across<4.25||across>cross-4.25))return null;
    if(vertical&&front.cornerEnd&&(front.cornerEnd==='left'?across:cross-across)<clearance)return null;
    const wanted=!vertical||zone==='middle'?D/2:tall?front.fromFloor+front.height-950:
      edge==='bottom'?D-64-halfCenters:64+halfCenters;
    const center=override?.center??clamp(wanted,...range);
    if(!Number.isFinite(center)||center<range[0]||center>range[1])return null;
    return {orientation:axis,edge:installedEdge,cross:round(across),center:round(center),range,clamped:(center!==wanted||across!==targetCross)&&!override,
      x:round(vertical?across:center),y:round(vertical?center:across)};
  }

  function resolve(cab,front,settings={},requestedSku){
    const kind=series(openingCabinet(cab).openingSystem);
    if(!kind)return null;
    const flap=front.kind==='flap', drawer=front.kind==='drawer';
    const hinge=settings.hinges?.[front.handleKey];
    if(!front.paired&&['left','right'].includes(hinge))front={...front,hinge};
    const preferred=settings.orientation||cab.handleOrientation;
    const axis=flap||drawer?'horizontal':orientations.includes(preferred)?preferred:'horizontal';
    const D=axis==='vertical'?front.height:front.width;
    if(!Number.isFinite(D)||D<=0||!(front.width>0&&front.height>0))return {issue:'OPENING_HANDLE_FIT_UNCONFIRMED',kind,axis};
    const hasHeight=Number.isFinite(front.fromFloor);
    const tall=hasHeight&&cab.type==='stojąca'&&!flap&&!drawer&&front.height>950;
    const topper=cab.type==='moduł'&&hasHeight&&front.fromFloor>=950;
    const zone=tall?'tall':cab.type==='moduł'&&!topper?'middle':cab.type==='wisząca'||topper?'upper':'lower';
    const edge=flap?(hinge==='bottom'?'top':'bottom'):
      zone==='upper'?'bottom':'top';
    const saved=requestedSku===undefined?settings.overrides?.[front.handleKey]:null;
    if(kind!=='uz'&&axis==='horizontal'&&tall)
      return {issue:kind==='ukw'?'OPENING_HANDLE_TALL_UKW':'OPENING_HANDLE_TALL_HEXA',proposal:'vertical',kind,axis};
    const expectedEdge=axis==='vertical'?(front.hinge==='left'?'right':'left'):edge;
    if(saved&&(saved.series!==kind||saved.orientation!==axis||saved.edge!==expectedEdge||saved.topology&&saved.topology!==front.topology))
      return {issue:'OPENING_HANDLE_OVERRIDE_CONFLICT',kind,axis};
    const opts={zone,edge,override:saved};
    const automatic=row=>geometry(kind,axis,front,row,{zone,edge});
    const attempt=row=>geometry(kind,axis,front,row,opts);
    const sku=requestedSku||saved?.sku;
    const selection=sku?{model:model(kind,sku),fallback:false}:
      chooseSize(kind,axis,D,row=>!!automatic(row));
    // Only the explicit choice in the narrow-front dialog may exceed the
    // preferred proportions. Geometry, saved corrections and SKU still apply.
    const shortest=!selection&&!saved&&!requestedSku&&cab.handleFitSku===catalog[kind][0].sku;
    const row=selection?.model||(shortest?catalog[kind][0]:null), placement=row&&attempt(row);
    if(!placement)return {issue:saved?'OPENING_HANDLE_OVERRIDE_CONFLICT':'OPENING_HANDLE_FIT_UNCONFIRMED',kind,axis};
    if(tall&&placement.clamped&&!saved)return {issue:'OPENING_HANDLE_TALL_HEIGHT',proposal:placement,model:row,kind,axis};
    return {...placement,model:row,kind,fallback:selection?.fallback===true,shortest,heightFromFloor:hasHeight?round(front.fromFloor+front.height-placement.y):undefined};
  }

  function message(issue){
    return ({
      OPENING_HANDLE_TALL_HEXA:'Wysoki front. Wybierz pionowy HEXA, aby uchwyt znalazł się w zasięgu ręki.',
      OPENING_HANDLE_TALL_UKW:'Wysoki front. Wybierz pionowy frez UKW, aby pochwyt znalazł się w zasięgu ręki.',
      OPENING_HANDLE_TALL_HEIGHT:'Środek uchwytu na wysokości 950 mm nie mieści się na tym froncie. Potwierdź inną pozycję.',
      OPENING_HANDLE_OVERRIDE_CONFLICT:'Zapisaną korektę trzeba dostosować do aktualnych wymiarów i orientacji.',
      OPENING_HANDLE_FIT_UNCONFIRMED:'Brak wariantu pasującego do montażu na tym froncie.'
    })[issue]||'';
  }

  function measurements(cab,room,top){
    const A=FC.cabinetAppearance;
    const leg=A.heightIncludesLegs(cab)?A.legsMm(cab,room):0;
    return {height:Number(cab.height)*10-leg,top};
  }

  function openingCabinet(cab){
    return FC.ovenModule?.isModule(cab)?{...cab,openingSystem:FC.ovenModule.coverCabinet(cab)?.openingSystem}:cab;
  }

  function hasFurnitureFronts(cab,room){
    return FC.cabinetAppearance.pieces(cab,room).some(part=>eligible.has(part.kind)&&!part.ghost&&!part.handleExcluded);
  }

  function panelParts(cab,room,top){
    const parts=FC.cabinetAppearance.pieces(cab,room);
    const panels=faces(parts,cab,measurements(cab,room,top));
    const byPart=new Map(panels.map(({part,...front})=>[part,front]));
    return parts.map(part=>byPart.get(part)||part);
  }

  function movement(cab,part,room,mirrored=false){
    if(part.ghost||part.handleExcluded)return null;
    const saved=get(room,cab).hinges?.[part.handleKey];
    if(['drawer','cargo'].includes(part.kind))return {axis:'slide',mark:'drawer'};
    if(['appliance-front','dishwasher'].includes(part.kind)&&cab.subType==='zmywarkowa')return {axis:'bottom',mark:'up'};
    if(part.kind==='flap'){
      const axis=saved==='bottom'?'bottom':'top';
      return {axis,mark:cab.subType==='uchylne'||cab.subType==='barkowa'||axis==='bottom'?'up':'down'};
    }
    if(!['door','corner-l','carousel','built-in-fridge','free-fridge'].includes(part.kind))return null;
    const side=!part.paired&&['left','right'].includes(saved)?saved:part.hinge||(part.kind==='free-fridge'?'right':'left');
    const axis=(side==='right')!==!!mirrored?'right':'left';
    return {axis,mark:axis};
  }

  function sharedPanels(fronts,height,top){
    return fronts.map((front,index)=>({handleKey:'shared-'+(index+1),kind:'door',
      width:Math.round(front.width*10),height,fromFloor:Number.isFinite(top)?top-height:undefined,hinge:index===1?'right':'left',
      paired:fronts.length===2,topology:'shared:'+fronts.length}));
  }

  function status(result){
    if(!result)return '';
    if(result.issue)return message(result.issue);
    return titles[result.kind]+' · '+result.model.length+' mm'+(result.kind==='ukw'?'':' · '+result.model.sku)+
      (result.shortest?' · najkrótszy na życzenie':result.fallback?' · wariant poniżej zalecanego przedziału':'')+
      (result.clamped?' · pozycja skorygowana do obrębu frontu':'');
  }

  function top(cab,room){
    const placement=room?.drawing2d?.placements?.find(row=>row.cabinetId===cab.id);
    const height=Number(cab.height)*10;
    return placement?placement.elevation+height:cab.type==='stojąca'?
      height+(FC.cabinetAppearance.heightIncludesLegs(cab)?0:FC.cabinetAppearance.legsMm(cab,room)):undefined;
  }

  function purchaseRows(room,cab,frontParts){
    const data=typeof room==='string'?root.projectData?.[room]:room;
    const qty=frontParts.reduce((total,row)=>total+Number(row.qty),0);
    if(!qty)return [];
    const sharedTop=data?.drawing2d?.placements?.filter(p=>cab.setId&&data.cabinets.some(row=>row.id===p.cabinetId&&row.setId===cab.setId))
      .map(p=>p.elevation+Number(data.cabinets.find(row=>row.id===p.cabinetId).height)*10);
    const shared=data?.fronts?.filter(front=>cab.setId&&front.setId===cab.setId);
    const ceiling=sharedTop?.length?Math.max(...sharedTop):shared?.length?Math.round(shared[0].height*10):top(cab,data);
    const panels=shared?.length?sharedPanels(shared,
      Math.round(shared[0].height*10)-Math.max(...(data.cabinets||[cab]).filter(row=>row.setId===cab.setId).map(row=>FC.cabinetAppearance.legsMm(row,data))),
      ceiling):panelParts(cab,data,ceiling).filter(part=>part.handleKey);
    // Keep material geometry usable. A fit issue is evidence for quotation validation, not a purchasable part.
    const unresolved=code=>[{kind:'opening',hardwareGroup:'accessories',label:cab.openingSystem,qty:0,fitIssue:code}];
    if(panels.length!==qty||panels.some(part=>!(part.width>0&&part.height>0))){
      return unresolved('OPENING_HANDLE_FIT_UNCONFIRMED');
    }
    const layout=get(data,cab);
    if(orphaned(layout,panels).length)return unresolved('OPENING_HANDLE_OVERRIDE_CONFLICT');
    const grouped=new Map();
    for(const panel of panels){
      const result=resolve(cab,panel,layout);
      if(result.issue)return unresolved(result.issue);
      if(result.kind==='ukw')continue;
      const {sku,length}=result.model;
      const row=grouped.get(sku)||{kind:'opening',hardwareGroup:'accessories',category:'Inne',
        exactSymbol:true,expectedManufacturer:'GTV',expectedSymbol:sku,expectedUnit:'szt.',
        label:'Uchwyt '+titles[result.kind]+' '+length+' mm ('+sku+')',qty:0};
      row.qty++;
      grouped.set(sku,row);
    }
    return [...grouped.values()];
  }

  // Evaluate the physical doors the draft would produce, without borrowing
  // the old fronts of an edited cabinet or changing the room before consent.
  function draftPanels(room,cab,set){
    if(set){
      const params=set.params;
      const height=Number(params.hB)+Number(params.hTop)+(Number(params.hM)||0);
      const width=params.presetId==='A'?Number(params.w1)+Number(params.w2):Number(params.w);
      const left=params.presetId==='A'?Number(params.w1):Math.round(width*5)/10;
      const fronts=(cab.frontCount===1?[width]:[left,width-left]).map(width=>({width}));
      return sharedPanels(fronts,Math.round(height*10)-FC.cabinetAppearance.legsMm(cab,room),Math.round(height*10));
    }
    const fronts=FC.cabinetFronts.previewFrontsForCabinet(room,cab);
    const data={...room,fronts};
    return panelParts(cab,data,top(cab,data)).filter(front=>front.handleKey);
  }

  function reviewDraft(room,cab,orientation,set){
    const original=get(room,cab), axis=orientation||original.orientation||'horizontal';
    const kind=series(openingCabinet(cab).openingSystem);
    const manual=!!Object.keys(original.overrides||{}).length;
    const evaluate=(changes={},reset=false)=>{
      const candidate={...cab,...changes};
      if(changes.handleOrientation||changes.frontCount||changes.openingSystem||reset)delete candidate.handleFitSku;
      const layout={...original,orientation:changes.handleOrientation||axis};
      if(reset)delete layout.overrides;
      const panels=draftPanels(room,candidate,set);
      const issue=kind&&candidate.openingSystem!=='TIP-ON'&&(
        orphaned(layout,panels).length?'OPENING_HANDLE_OVERRIDE_CONFLICT':
        panels.map(front=>resolve(candidate,front,layout)?.issue).find(Boolean)
      );
      return {changes,reset,panels,issue};
    };
    const current=evaluate(), panels=current.panels;
    const pair=panels.filter(p=>p.kind==='door'&&p.paired);
    const narrow=pair.length===2&&pair.every(p=>p.width<290)&&(set||FC.cabinetFronts.cabinetAllowsFrontCount(cab));
    if(!narrow&&!current.issue)return null;
    const options=[];
    function suggest(value,label,description,changes,accept=()=>true){
      let next=evaluate(changes);
      if(next.issue==='OPENING_HANDLE_OVERRIDE_CONFLICT'&&manual)next=evaluate(changes,true);
      if(next.issue||!accept(next.panels))return;
      if(next.reset)description+=' Zastąpi ręczną korektę uchwytów.';
      options.push({value,label,description,changes,reset:next.reset});
      return true;
    }
    if(narrow){
      const single=(description,extra)=>suggest('single','Zmień na 1 front',description,{frontCount:1,...extra},
        rows=>rows.filter(p=>p.kind==='door').length===1);
      const turn=axis==='vertical'?'horizontal':'vertical';
      if(!single('Jedno skrzydło zamiast dwóch wąskich.')&&kind&&
        !single('Uchwyt '+(turn==='vertical'?'pionowo':'poziomo')+' na jednym skrzydle.',{handleOrientation:turn})){
        single('Jeden front z TIP-ON bez uchwytu.',{openingSystem:'TIP-ON'});
      }
      if(!current.issue)suggest('keep','Zostaw 2 fronty','Zachowaj obecne otwieranie.',{});
    }
    if(kind){
      if(current.issue==='OPENING_HANDLE_OVERRIDE_CONFLICT'){
        suggest('reset','Dopasuj automatycznie','Dobierz rozmiar i położenie ponownie.',{});
      }
      if(panels.some(p=>!['drawer','flap'].includes(p.kind))){
        const vertical=axis!=='vertical';
        suggest('turn',vertical?'Ustaw pionowo':'Ustaw poziomo',
          (narrow?'Zostaw 2 fronty. ':'')+'Zachowaj '+titles[kind]+'.',{handleOrientation:vertical?'vertical':'horizontal'});
      }
      if(current.issue==='OPENING_HANDLE_FIT_UNCONFIRMED'&&!manual){
        const first=catalog[kind][0];
        suggest('short',narrow?'Zostaw 2 fronty i kierunek':'Zachowaj kierunek',
          'Użyj najkrótszego uchwytu '+first.length+' mm poza zalecanymi proporcjami.',{handleFitSku:first.sku});
      }
      suggest('tip','Wybierz TIP-ON',(narrow?'Zostaw 2 fronty. ':'')+'Otwieranie przez naciśnięcie, bez uchwytów.',{openingSystem:'TIP-ON'});
    }
    const sizes=pair.map(p=>p.width).join(' i ');
    const title=narrow?'Wąskie fronty ('+sizes+' mm). Oba poniżej 290 mm.'+(current.issue?' Sprawdź uchwyty.':''):
      message(current.issue);
    return {title,options,issue:current.issue};
  }

  function orphaned(layout,panels){
    const keys=new Set(panels.map(front=>front.handleKey));
    return Object.keys(layout.overrides||{}).filter(key=>!keys.has(key));
  }

  function prune(drawing,owners){
    if(!drawing.handleLayouts)return drawing;
    const entries=Object.entries(drawing.handleLayouts).filter(([id])=>owners.has(id));
    if(entries.length===Object.keys(drawing.handleLayouts).length)return drawing;
    return {...drawing,handleLayouts:Object.fromEntries(entries)};
  }

  FC.cabinetHandles={reviewDraft,catalog,series,titles,edgeTitles,orientations,HEXA,UZ,owner,get,model,mountedSpan,
    chooseSize,faces,resolve,measurements,message,status,eligible,panelParts,movement,sharedPanels,purchaseRows,prune,openingCabinet,hasFurnitureFronts,top,orphaned};
})(typeof window!=='undefined'?window:globalThis);
