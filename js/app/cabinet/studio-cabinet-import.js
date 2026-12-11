(function(root){
  'use strict';
  const FC=root.FC;
  const millimeters=value=>Math.round(Number(value)*10);
  const rectangularTypes=new Set(['standardowa','uchylne','dolna_podblatowa','zlewowa','okap','cargo','szuflada_drzwi','szuflady']);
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
    const fit=rows[0].drawerAssembly.geometry;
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
  function physicalLayout(cabinet,room,rows){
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
    const renderable=rawAppearance.filter(piece=>['door','flap','drawer','cargo'].includes(piece.kind));
    if(fronts.length!==renderable.length)return null;
    const gap=Math.max(0,...fronts.map(row=>row.part.thickness));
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
        const index=drawerAssembly.index;
        if(!drawers.has(index))drawers.set(index,[]);
        drawers.get(index).push({part,drawerAssembly});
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
    for(const [index,rows] of drawers){
      const placed=drawerPanels(rows,drawerFronts[index],w,usable,floor+t);
      if(!placed)return null;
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
  function convert(cabinet,room,{roomId,projectId,uid,assembled=true,work,accessories}){
    const studio=FC.studioFurniture;
    if(studio.isCabinet(cabinet))return {model:studio.copy(cabinet.studioFurniture,uid),assembled:true};
    if(cabinet.setId&&assembled)throw Error('Wspólne fronty zestawu wymagają konwersji całego zestawu. Wybierz kopiowanie samych formatek.');
    const rows=sourceRows(cabinet,room,{roomId,projectId,studioAssembly:assembled},uid);
    if(!rows.length)throw Error('Ta szafka nie ma potwierdzonych formatek do przeniesienia.');
    const laid=assembled&&physicalLayout(cabinet,room,rows);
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
      model.imports=[{id:uid(),label,members:studio.importMembers(parts),work:inherited,...(unresolved?{unresolved}:{})}];
      model.hardware=hardware;
    }
    studio.validate({...model,category:'Szafki'});
    return {model,assembled:!!laid};
  }

  FC.studioCabinetImport={convert,physicalLayout};
})(window);
