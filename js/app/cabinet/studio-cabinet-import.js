(function(root){
  'use strict';
  const FC=root.FC;
  const millimeters=value=>Math.round(Number(value)*10);
  const rectangularTypes=new Set(['standardowa','uchylne','dolna_podblatowa','zlewowa','okap','cargo','szuflada_drzwi','szuflady','rogowa_slepa']);
  const blankEdges=()=>({w1:false,w2:false,h1:false,h2:false});

  function sourceRows(cabinet,room,context,uid){
    const stock=FC.catalogSelectors.getSheetMaterials();
    const rows=FC.cabinetCutlist.getCabinetCutList(cabinet,room,context);
    const legacy=FC.materialEdgeStore.createEdgeStore({persist:false});
    const policy=FC.projectPcvGuard?.read({allowLegacy:true,roomId:context.roomId});
    if(policy&&!policy.ok)throw Error('Nie można potwierdzić danych PCV szafki źródłowej ('+policy.code+').');
    const projectPcv=policy?.mode==='project';
    const prepared=[];
    for(const row of rows){
      if(!(row.a>0&&row.b>0))continue;
      const {direction,materialKey,sourceSig}=FC.materialPartOptions.resolvePartForRozrys(row);
      const material=FC.catalogSelectors.findSheetMaterial(materialKey,stock);
      if(!material?.sheetWidthMm||!material.sheetHeightMm||!material.thicknessMm
        ||(row.materialThicknessMm && Number(material.thicknessMm)!==Number(row.materialThicknessMm))){
        throw Error('Uzupełnij materiał formatki „'+row.name+'” w szafce źródłowej.');
      }
      const refs=[...(row.sourceRefs||[]),...(row.sourceGroups||[]).flatMap(group=>{
        const {qty,...address}=group;
        return Array.from({length:qty},()=>address);
      })];
      for(let index=0;index<row.qty;index++){
        const ref=refs[index];
        if(projectPcv&&!ref)throw Error('Nie potwierdzono przypisania formatki „'+row.name+'”.');
        const effective=projectPcv?FC.projectPcvOverrides.getForCalculation(ref):null;
        if(effective&&!effective.ok)throw Error('Nie potwierdzono przypisania PCV formatki „'+row.name+'”.');
        const edges=effective?.edges||(FC.materialEdgeStore.isPcvEligiblePart(row)?legacy.getEdges(sourceSig,row,cabinet):blankEdges());
        prepared.push({slot:ref?.partRoleId||ref?.groupRoleId||row.partRoleIds?.[index]||row.sourceGroupRoles?.[0]?.groupRoleId,
          drawerAssembly:row.drawerAssembly,
          part:{id:uid(),name:row.name+(row.drawerAssembly?' · szuflada '+(row.drawerAssembly.index+1):'')+(row.qty>1?' '+(index+1):''),x:0,y:0,z:0,a:millimeters(row.a),b:millimeters(row.b),
            plane:'xy',materialId:material.id,thickness:Number(material.thicknessMm),grain:direction||'default',
            kind:FC.materialTabData.isFrontPart(row)?'front':'body',edges,
            ...(effective?.cutAllowance?{allowance:effective.cutAllowance}:{})}});
      }
    }
    return prepared;
  }

  function alongDepth(part,into,plane){
    if(!into)return {...part,plane};
    const {w1,w2,h1,h2}=part.edges,grain=({horizontal:'vertical',vertical:'horizontal'})[part.grain]||part.grain;
    const allowance=part.allowance;
    const rotated=allowance&&Object.fromEntries(Object.entries({start:allowance.far,end:allowance.near,near:allowance.start,far:allowance.end}).filter(([,n])=>n));
    return {...part,plane,a:part.b,b:part.a,grain,edges:{w1:h2,w2:h1,h1:w1,h2:w2},...(rotated?{allowance:rotated}:{})};
  }
  function drawerPanels(rows,front,width,depth,base){
    const role=name=>rows.filter(row=>row.drawerAssembly.role===name).map(row=>row.part);
    const [bottom]=role('bottom'),[back]=role('back'),sides=role('side'),[cross]=role('construction-front');
    if(!bottom||!back||!front||bottom.b>depth)return null;
    const placed=[],y=front.y+front.thickness,z=Math.max(base,front.z);
    const center=part=>Math.floor((width-part.a)/2);
    const add=(part,plane,x,y,z)=>placed.push({...part,plane,x,y,z});
    const fit=rows.find(row=>row.drawerAssembly.role==='bottom')?.drawerAssembly.geometry;
    if(fit){
      const [left,right]=sides;
      if(sides.length!==2||left.a!==bottom.b||right.a!==left.a||fit.outerWidthMm%1)return null;
      const undermine=fit.runnerType==='undermount',x=Math.floor((width-fit.outerWidthMm)/2);
      const sideZ=z+(undermine?0:bottom.thickness),crossZ=sideZ+(undermine?fit.bottomRecessMm+bottom.thickness:0);
      add(left,'yz',x,y,sideZ);
      add(right,'yz',x+fit.outerWidthMm-right.thickness,y,sideZ);
      add(bottom,'xy',undermine?x+left.thickness:x,y,z+fit.bottomRecessMm);
      add(back,'xz',x+left.thickness,y+bottom.b-back.thickness,crossZ);
      if(cross)add(cross,'xz',x+left.thickness,y,crossZ);
    }else{
      // The purchased side profiles are hardware, not sheet stock.
      add(bottom,'xy',center(bottom),y,z);
      add(back,'xz',center(back),y+bottom.b-back.thickness,z+bottom.thickness);
    }
    return placed.length===rows.length&&placed.every(part=>part.z+(part.plane==='xy'?part.thickness:part.b)<=front.z+front.b)
      ? placed : null;
  }
  function physicalLayout(cabinet,room,rows,sharedGap){
    if(!['stojąca','wisząca','moduł'].includes(cabinet.type)||!rectangularTypes.has(cabinet.subType))return null;
    if(cabinet.openingSystem==='korytkowy')return null;
    const studio=FC.studioFurniture;
    const standing=cabinet.type==='stojąca',back=FC.cabinetCutlist.backGeometry(cabinet,room);
    const w=millimeters(cabinet.width),d=millimeters(cabinet.depth);
    const floor=standing?FC.cabinetAppearance.legsMm(cabinet,room):0;
    const height=millimeters(FC.cabinetCutlist.bodyHeightCm(cabinet,room));
    const left=rows.find(row=>row.slot==='body.side.left'),right=rows.find(row=>row.slot==='body.side.right');
    if(!left||!right||!back.ok||!(w>0&&d>0&&height>0))return null;
    const t=left.part.thickness;
    if(right.part.thickness!==t||left.part.b!==d||right.part.b!==d||left.part.a!==height-(standing?t:0)||right.part.a!==left.part.a)return null;
    const fronts=rows.filter(row=>row.part.kind==='front');
    const rawAppearance=FC.cabinetAppearance.pieces(cabinet,room);
    const renderable=sharedGap?[]:rawAppearance.filter(piece=>['door','flap','drawer','cargo'].includes(piece.kind)&&!piece.handleExcluded);
    if(fronts.length!==renderable.length)return null;
    const gap=sharedGap||Math.max(0,...fronts.map(row=>row.part.thickness));
    const shelfRows=rows.filter(row=>row.slot==='body.shelves');
    const usable=back.usableDepthMm;
    const backPart=rows.find(row=>row.slot==='body.back')?.part;
    const grooved=back.position==='grooved';
    const backLeft=backPart?Math.floor((w-backPart.a)/2):0;
    const backBottom=backPart?Math.floor((height-backPart.b)/2):0;
    if(grooved&&(!backPart||backLeft<=0||backLeft>=t||usable+backPart.thickness>d))return null;
    const occupied=shelfRows.reduce((total,row)=>total+row.part.thickness,0);
    const shelfGap=(height-2*t-occupied)/(shelfRows.length+1);
    if(shelfGap<0)return null;
    let shelfZ=floor+t;
    const parts=[],unmatched=[...fronts],drawerFronts=[];
    for(const view of renderable){
      const a=Math.round(view.w*w),b=Math.round(view.h*height);
      const pos=unmatched.findIndex(row=>row.part.a===a&&row.part.b===b);
      if(pos<0)return null;
      const [row]=unmatched.splice(pos,1);
      const placed={...row.part,plane:'xz',x:Math.round(view.x*w),y:gap-row.part.thickness,z:floor+height-Math.round(view.y*height)-b};
      if(view.kind==='drawer')drawerFronts.push(placed);
      parts.push(placed);
    }
    const drawers=new Map();
    for(const {slot,part,drawerAssembly} of rows){
      if(part.kind==='front')continue;
      if(drawerAssembly){
        const key=(drawerAssembly.source||'front_drawers')+':'+drawerAssembly.index;
        if(!drawers.has(key))drawers.set(key,[]);
        drawers.get(key).push({part,drawerAssembly});
        continue;
      }
      if(slot==='body.side.left'||slot==='body.side.right'){
        const isLeft=slot.endsWith('.left');
        const relief=grooved?{x:usable,y:backBottom,a:backPart.thickness,b:backPart.b,face:isLeft?'high':'low',
          depth:isLeft?t-backLeft:backLeft+backPart.a-(w-t)}:undefined;
        parts.push({...alongDepth(part,true,'yz'),x:isLeft?0:w-t,y:gap,z:floor+(standing?t:0),...(relief?{relief}:{})});
      }else if(slot==='body.bottom'||slot==='body.top'){
        const bottom=slot==='body.bottom';
        parts.push({...part,x:standing&&bottom?0:t,y:gap,z:bottom?floor:floor+height-part.thickness});
      }else if(slot==='body.top-traverse.a'||slot==='body.top-traverse.b'){
        parts.push({...part,x:t,y:gap+(slot.endsWith('.a')?0:usable-part.b),z:floor+height-part.thickness});
      }else if(slot==='body.back'){
        if(!['external','internal','grooved'].includes(back.position))return null;
        const outside=back.position==='external';
        parts.push({...part,plane:'xz',x:outside||grooved?backLeft:t,y:gap+(outside?d:usable),
          z:floor+(outside||grooved?backBottom:t)});
      }else if(slot==='body.shelves'){
        shelfZ+=shelfGap;
        parts.push({...part,x:t,y:gap+usable-part.b,z:Math.round(shelfZ)});
        shelfZ+=part.thickness;
      }else return null;
    }
    for(const group of drawers.values()){
      const {drawerAssembly:{front:spec,index,source}}=group.find(row=>row.drawerAssembly.role==='bottom');
      const interior=spec?.bottomMm!==undefined;
      const face=group.find(row=>row.drawerAssembly.role==='inner-front')?.part;
      const position=interior?{x:Math.floor((w-(face?.a||spec.frontWidthMm))/2),y:gap,
        z:floor+t+spec.bottomMm,b:spec.heightMm,thickness:face?.thickness||18}:drawerFronts[index];
      if(!position||!interior&&source!=='front_drawers'||!Number.isFinite(position.x))return null;
      const placed=drawerPanels(group.filter(row=>row.drawerAssembly.role!=='inner-front'),position,w,interior?usable-position.thickness:usable,floor+t);
      if(!placed||placed.some(part=>part.y+(part.plane==='xz'?part.thickness:part.plane==='yz'?part.a:part.b)>gap+usable))return null;
      if(face)parts.push({...face,...position,plane:'xz'});
      parts.push(...placed);
    }
    if(parts.length!==rows.length||parts.some((part,i)=>[part.x,part.y,part.z].some(n=>n<0)
      ||parts.slice(i+1).some(other=>studio.overlap(part,other))))return null;
    return parts;
  }

  function stagedParts(rows){
    let x=0,y=0,depth=0;
    return rows.map(({part})=>{
      if(x+part.a>18000){x=0;y+=depth;depth=0;}
      const next={...part,x,y};x+=part.a;depth=Math.max(depth,part.b);
      return next;
    });
  }
  function cornerLayout(cabinet,room,rows){
    const shape=FC.drawingGeometry.size(cabinet,0,room);
    if(shape?.local?.outline.length!==6)return null;
    const [gp,st,sp]=['gp','st','sp'].map(key=>millimeters(cabinet.details[key]));
    const {width0:w,depth0:d}=shape, step=sp+18;
    const standing=cabinet.type==='stojąca',floor=standing?FC.cabinetAppearance.legsMm(cabinet,room):0;
    const height=millimeters(FC.cabinetCutlist.bodyHeightCm(cabinet,room));
    const back=FC.cabinetCutlist.backGeometry(cabinet,room),backPart=rows.find(row=>row.slot==='body.back')?.part;
    const t=rows.find(row=>row.slot==='body.corner.gl-side')?.part.thickness;
    if(gp>=d||w!==st||step<=2*t||step>=w-t||!back.ok||!t)return null;
    const gap=Math.max(t,...rows.filter(row=>row.part.kind==='front').map(row=>row.part.thickness)),notch=gap+d-gp;
    const rear=gap+back.usableDepthMm,grooved=back.position==='grooved';
    const backX=backPart?Math.floor((w-backPart.a)/2):0,backZ=backPart?Math.floor((height-backPart.b)/2):0;
    const shelves=rows.filter(row=>row.slot==='body.shelves').length;
    let shelf=0;
    const parts=rows.map(({slot,part})=>{
      if(slot==='body.corner.gl-side'||slot==='body.corner.gp-side'){
        const left=slot.includes('.gl-'),penetration=left?t-backX:backX+backPart?.a-(w-t);
        const relief=grooved&&penetration>0?{x:rear-(gap+d-part.b),y:backZ,a:backPart.thickness,b:backPart.b,face:left?'high':'low',depth:penetration}:null;
        return {...alongDepth(part,true,'yz'),x:left?0:w-t,y:gap+d-part.b,z:floor+(standing?t:0),...(relief?{relief}:{})};
      }
      if(slot==='body.corner.blind-side')return {...alongDepth(part,true,'xz'),x:t,y:gap-t,z:floor+(standing?t:0)};
      if(slot==='body.back')return {...part,plane:'xz',x:backX,y:back.position==='external'?gap+d:rear,z:floor+backZ};
      if(slot==='front.corner.gl-gp')return {...part,plane:'yz',x:step,y:gap-t,z:floor+height-part.b};
      if(slot==='front.corner.st-sp')return {...part,plane:'xz',x:step,y:notch-part.thickness,z:floor+height-part.b};
      if(slot?.startsWith('body.top-traverse.'))
        return {...part,x:t,y:slot.endsWith('.a')?notch:rear-part.b,z:floor+height-part.thickness};
      const bottom=slot==='body.bottom',isShelf=slot==='body.shelves';
      if(!bottom&&!isShelf&&slot!=='body.top')return null;
      const x=standing&&bottom?0:t,y=(standing&&bottom?gap+d:rear)-part.b;
      const a=step-(x||0),b=notch-y;
      if(a<=0||a>=part.a||b<=0||b>=part.b)return null;
      const {w1,w2,h1,h2}=part.edges;
      const profile={outline:[[0,0],[a,0],[a,b],[part.a,b],[part.a,part.b],[0,part.b]],
        holes:[],pcv:[w1,false,false,h2,w2,h1]};
      const z=bottom?floor:isShelf?floor+Math.round((height-2*t)*++shelf/(shelves+1)):floor+height-part.thickness;
      return {...part,x,y,z,profile};
    });
    if(parts.some(part=>!part))return null;
    if(shape.handed)for(const part of parts){
      part.x=w-part.x-(part.plane==='yz'?part.thickness:part.a);
      if(part.profile)part.profile.outline.forEach(point=>{point[0]=part.a-point[0];});
      if(part.relief)part.relief.face=part.relief.face==='high'?'low':'high';
      if(part.plane!=='yz'){
        [part.edges.h1,part.edges.h2]=[part.edges.h2,part.edges.h1];
        if(part.allowance){
          const {start,end,...other}=part.allowance;
          part.allowance={...other,...(start?{end:start}:{}),...(end?{start:end}:{})};
        }
      }
    }
    return parts.some((part,index)=>part.x<0||part.y<0||parts.slice(index+1).some(other=>FC.studioFurniture.overlap(part,other)))?null:parts;
  }
  function equipment(rows,parts,source,uid){
    const output=[],base=rows.find(row=>row.slot==='body.bottom')?.part.id||parts[0]?.id;
    for(const row of source){
      const warnings=row.warnings?.filter(message=>!(row.unitPrice===0&&row.priceUserEditedAt
        &&message==='Akcesorium ma 0 zł — sprawdź cenę w katalogu okuć.'));
      if(!row.resolvedHardwareItemId||warnings?.length||!Number.isSafeInteger(row.qty)||row.qty<1){
        throw Error('Sprawdź niepotwierdzone okucie w wycenie szafki źródłowej.');
      }
      output.push({id:uid(),partId:base,sku:row.resolvedHardwareItemId,qty:row.qty});
    }
    return output;
  }

  function convertSet(cabinet,room,{roomId,projectId,uid,assembled,work,accessories}){
    const studio=FC.studioFurniture,set=room.sets?.find(row=>row.id===cabinet.setId),p=set?.params;
    if(!p||!['A','C','D'].includes(set.presetId))throw Error('Nie potwierdzono wzorca zestawu.');
    const role=preset=>({A:[['dolny_lewy',0,0,p.w1,p.hB],['dolny_prawy',p.w1,0,p.w2,p.hB],['gorny_modul',0,p.hB,p.w1+p.w2,p.hTop]],
      C:[['dolny',0,0,p.w,p.hB],['gorny_modul',0,p.hB,p.w,p.hTop]],
      D:[['dolny',0,0,p.w,p.hB],['srodkowy_modul',0,p.hB,p.w,p.hM],['gorny_modul',0,p.hB+p.hM,p.w,p.hTop]]})[preset];
    const members=room.cabinets.filter(cab=>cab.setId===set.id),expected=role(set.presetId);
    if(members.length!==expected.length)throw Error('Brakuje korpusu zestawu.');
    const layouts=expected.map(([name,x,z,w,h])=>{
      const cab=members.find(row=>row.setRole===name);
      if(!cab||millimeters(cab.width)!==millimeters(w)||millimeters(cab.height)!==millimeters(h))
        throw Error('Wymiary korpusów nie odpowiadają wzorcowi zestawu.');
      return {cab,x:millimeters(x),z:millimeters(z),rows:sourceRows(cab,room,{roomId,projectId},uid)};
    });
    const rows=layouts.flatMap(row=>row.rows),fronts=rows.filter(row=>row.part.kind==='front');
    const stored=FC.frontHardware.getRoomSetFronts(room,set.id);
    const label='Zestaw '+set.presetId+(set.number?' · '+set.number:'');
    if(!fronts.length||fronts.length!==stored.length)throw Error('Nie potwierdzono wspólnych frontów zestawu.');
    const gap=Math.max(...fronts.map(row=>row.part.thickness));
    const bodies=layouts.map(({cab,x,z,rows})=>physicalLayout(cab,room,rows.filter(row=>row.part.kind!=='front'),gap)
      ?.map(part=>({...part,x:part.x+x,z:part.z+z})));
    const unmatched=[...fronts];let nextX=0;
    const frontPanels=stored.map(front=>{
      const index=unmatched.findIndex(({part})=>part.a===millimeters(front.width)&&part.b===millimeters(front.height));
      if(index<0)throw Error('Wymiary wspólnych frontów nie odpowiadają formatkom zestawu.');
      const [{part}]=unmatched.splice(index,1);
      const next={...part,plane:'xz',x:nextX,y:gap-part.thickness,z:0};
      nextX+=part.a;
      return next;
    });
    const placed=assembled&&bodies.every(Boolean);
    const model={id:uid(),name:label,category:'',parts:placed?[...bodies.flat(),...frontPanels]:stagedParts(rows),connections:[],operations:[],noWork:false,
      edgeMode:FC.materialEdgeStore.getCabinetPcvMode(cabinet)};
    if(assembled){
      let inherited=[],hardware=[],unresolved;
      try{
        inherited=members.flatMap(cab=>work(cab.id));
        hardware=layouts.flatMap(({cab,rows})=>equipment(rows,model.parts,accessories(cab.id),uid));
      }catch(error){unresolved=String(error.message||'Sprawdź okucia i robociznę zestawu.').slice(0,160);}
      if(!placed)unresolved='Rozmieść części zestawu i potwierdź technologię montażu.';
      model.imports=[{id:uid(),label,members:studio.importMembers(model.parts),work:inherited,...(unresolved?{unresolved}:{})}];
      model.hardware=hardware;
    }
    studio.validate({...model,category:'Szafki'});
    return {model,assembled:placed};
  }

  function fitDrawers(model,compartmentId,option,color,motion,uid){
    const studio=FC.studioFurniture,compartment=FC.studioParametric.drawerCompartments(model.recipe).find(row=>row.id===compartmentId);
    if(!compartment||!option?.system||!['white','grey'].includes(color))throw Error('Wybierz komorę, system i kolor dna.');
    const {region,count}=compartment,stock=FC.catalogSelectors.getSheetMaterials();
    const fronts=Array.from({length:count},(_,index)=>model.parts.find(row=>row.role==='front-'+compartmentId+'-'+index));
    if(fronts.some(front=>!front||front.profile||front.y+front.thickness!==region.y||
      model.imports?.some(entry=>entry.members.some(row=>row.partId===front.id))))
      throw Error('Sprawdź położenie frontów i czy komora nie ma już szuflad.');
    const material=FC.catalogSelectors.findSheetMaterial({materialId:model.recipe.materialId},stock);
    const placed=[],hardware=[],requirements=[];
    for(const [index,front] of fronts.entries()){
      const cab={type:'stojąca',subType:'szuflady',width:(region.xSize+36)/10,depth:region.ySize/10,
        height:front.b/10,bodyColor:material?.name,frontCount:1,openingSystem:motion==='push'?'TIP-ON':'',
        details:{heightIncludesLegs:false,drawerLayout:'1_big',drawerSystem:option.system,drawerBrand:option.brand||'blum',
          drawerModel:option.model,drawerRunnerType:'undermount',drawerRunnerSeries:'TANDEM '+(motion==='push'?'TIP-ON':'BLUMOTION'),
          drawerBottomColor:color,innerDrawerType:'brak'}};
      const rows=FC.cabinetCutlist.studioDrawerParts(cab,region.xSize,region.ySize), fittings=rows.filter(row=>row.hardwareRequirement);
      const panels=rows.filter(row=>row.drawerAssembly).flatMap(row=>{
        const sheet=FC.catalogSelectors.findSheetMaterial(row.material,stock);
        if(!sheet?.id||Number(sheet.thicknessMm)!==Number(row.materialThicknessMm)||!sheet.sheetWidthMm||!sheet.sheetHeightMm)
          throw Error('Sprawdź materiał „'+row.material+'” o grubości '+row.materialThicknessMm+' mm.');
        return Array.from({length:row.qty},(_,i)=>({drawerAssembly:row.drawerAssembly,part:{
          id:uid(),name:row.name.split(' — Szuflady frontowe')[0]+' '+(index+1)+(row.qty>1?(i?' P':' L'):''),
          a:millimeters(row.a),b:millimeters(row.b),thickness:sheet.thicknessMm,materialId:sheet.id,kind:'body',
          grain:'default',edges:row.pcvEligible===false?blankEdges():FC.materialEdgeStore.defaultEdgesForPart(row,cab)
        }}));
      });
      const laid=drawerPanels(panels,front,region.xSize,region.ySize,region.z);
      if(!laid)throw Error('Wymiary lub sposób montażu szuflady nie pasują do komory i formatek Studio.');
      placed.push(...laid.map(part=>({...part,x:part.x+region.x})));
      const matched=FC.wycenaCoreLines.studioDrawerHardware(fittings);
      hardware.push(...matched.map(row=>({id:uid(),partId:front.id,sku:row.id,qty:row.qty})));
      const fitting=fittings.find(row=>row.hardwareRequirement.drawerFit)?.hardwareRequirement;
      if(!fitting)throw Error('Nie dobrano systemu dla frontu '+(index+1)+'.');
      requirements.push({...fitting,technical:{...fitting.technical,...(fitting.drawerFit.runnerType?{runnerType:fitting.drawerFit.runnerType}:{})}});
    }
    const definitions=FC.catalogSelectors.getQuoteRates().map(row=>FC.laborCatalog.normalizeDefinition(row))
      .filter(row=>row.active!==false&&!row.conditions?.length&&row.quantitySource?.startsWith('labor.drawer.'));
    const work=definitions.flatMap(row=>{
      const fact=FC.workQuantityFacts.studioDrawerFact(row.quantitySource,requirements);
      if(!fact?.available)throw Error('Nie potwierdzono ilości do normy „'+row.name+'”.');
      return fact.value>0?[{rateId:row.id,qty:fact.value,volumeM3:0}]:[];
    });
    if(!work.length)throw Error('Włącz pozycje robocizny szuflad w cenniku czynności.');
    const members=studio.importMembers([...fronts,...placed]);
    const next={...model,noWork:false,parts:[...model.parts,...placed],hardware:[...(model.hardware||[]),...hardware],
      imports:[...(model.imports||[]),{id:uid(),label:'Szuflady komory · '+option.label,members,work}]};
    studio.validate({...next,name:next.name||'Szkic mebla',category:next.category||'Szafki'});
    studio.hardwareRows({name:next.name,hardware});
    return next;
  }
  function convert(cabinet,room,{roomId,projectId,uid,assembled=true,work,accessories}){
    const studio=FC.studioFurniture;
    if(studio.isCabinet(cabinet))return {model:studio.copy(cabinet.studioFurniture,uid),assembled:true};
    if(cabinet.setId)return convertSet(cabinet,room,{roomId,projectId,uid,assembled,work,accessories});
    const rows=sourceRows(cabinet,room,{roomId,projectId,studioAssembly:assembled},uid);
    if(!rows.length)throw Error('Ta szafka nie ma potwierdzonych formatek do przeniesienia.');
    const corner=cabinet.subType==='narozna_l';
    const laid=assembled&&(corner?cornerLayout(cabinet,room,rows):physicalLayout(cabinet,room,rows));
    const label='Szafka · '+cabinet.type+' · '+cabinet.subType;
    const parts=laid||stagedParts(rows);
    const model={id:uid(),name:label,category:'',parts,connections:[],operations:[],noWork:false,
      edgeMode:FC.materialEdgeStore.getCabinetPcvMode(cabinet)};
    if(assembled){
      let inherited=[],hardware=[],unresolved;
      try{inherited=work();}
      catch(error){unresolved=String(error.message||'Sprawdź robociznę szafki źródłowej.').slice(0,160);}
      try{hardware=equipment(rows,parts,accessories(),uid);}
      catch(error){unresolved=String(error.message||'Sprawdź okucia szafki źródłowej.').slice(0,160);}
      if(!laid)unresolved='Ułóż formatki tego wariantu i potwierdź robociznę oraz okucia w Studio.';
      else if(corner)unresolved='Potwierdź operacje docinki i oklejanie konturu narożnego w Studio.';
      model.imports=[{id:uid(),label,members:studio.importMembers(parts),work:inherited,...(unresolved?{unresolved}:{})}];
      model.hardware=hardware;
    }
    studio.validate({...model,category:'Szafki'});
    return {model,assembled:!!laid};
  }

  FC.studioCabinetImport={convert,physicalLayout,fitDrawers};
})(window);
