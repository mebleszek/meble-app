(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const n = value=>Math.max(0,Number(value)||0);
  const round = value=>Math.round(value*100)/100;
  const metre = millimetres=>n(millimetres)/1000;
  const names=()=>Object.fromEntries(FC.laborCatalogDefinitions.realizationSources.map(row=>[row.code,row]));
  const outdoor=['tools_in','tools_out','tools_store','tools_open'];

  function priced(id,quantity,defs,rates,extra={}){
    if(!(quantity>0)) return null;
    const key='realization_'+id;
    const def=defs.get(key);
    if(!def || def.active===false) return null;
    const result=FC.laborCatalog.calculateDefinition(def,{quantity,hourlyRates:rates});
    const source=names()[def.quantitySource];
    return {...def,...extra,key,qty:quantity,quantity,unit:source?.unit||'szt.',laborDefinitionId:key,
      sourceId:key,sourceKind:'automatic',sourceType:'realization',sourceRole:source?.code||key,
      quantitySourceUsed:true,quantitySourceValue:quantity,quantitySourceLabel:source?.label,
      hours:result.pricedHours,baseHours:result.quantityHours,multiplier:result.multiplier,hourlyRate:result.hourlyRate,
      unitPrice:result.total/quantity,total:result.total,note:[def.note,extra.note].filter(Boolean).join(' • ')};
  }

  function addFacts(total,key,qty=1){
    if(qty>0)total[key]=(total[key]||0)+qty;
  }

  function fittings(total,accessories,lighting,fronts=1){
    if(lighting.supply){
      addFacts(total,'led_supply');
      addFacts(accessories,'supply');
    }
    const units=lighting.switch==='front'?fronts:['toggle','integrated'].includes(lighting.switch)?1:0;
    addFacts(total,'led_switch',units);
    if(units)addFacts(accessories,lighting.switch==='front'?'front_switch':lighting.switch==='integrated'?'integrated_switch':'switch',units);
  }

  function surfaceFacts(total,accessories,surface,materialScope,room){
    if(['filler','side','panel','side-filler','top-filler','plinth','closing-side'].includes(surface.kind))return;
    const work=surface.work||{glued:surface.kind==='wall',lighting:{enabled:surface.kind==='led'}};
    if(materialScope?.includeCorpus===false || materialScope?.kind==='material')return;
    const countertop=surface.kind==='countertop'?FC.drawingCountertopJoints?.resolve(surface,room.drawing2d?.walls):null;
    const sections=countertop?.pieces||surface.sections||[];
    const length=metre(sections.reduce((sum,row)=>sum+n(row.length),0));
    if(!(length>0))return;
    const templates=work.templates?.length||0;
    addFacts(total,'template',templates);
    addFacts(total,'silicone',n(work.silicone));
    if(surface.kind==='countertop'){
      addFacts(total,'countertop',length);
      const joints=surface.connections||countertop?.stepped
        ? countertop?.joints.filter(joint=>joint.configured&&joint.work!=='none')||[]
        : work.joints||[];
      for(const joint of joints){
        addFacts(total,'countertop_join');
        if(joint.work==='ready') continue;
        const where=joint.work==='site'?'site':'workshop';
        addFacts(total,'joint_prep_'+where);
        addFacts(total,'joint_'+where);
        addFacts(total,'bolt_'+where,Math.ceil(n(joint.length??joint.depth)/250));
      }
      if(templates)addFacts(total,'countertop_fit_prep');
      addFacts(total,'countertop_fit',templates);
      const fixtures=(surface.sections||[]).flatMap((section,index)=>Object.entries(section.fixtures||{})
        .filter(([,row])=>row.confirmed&&FC.drawingSurfaces.fitsFixture(row,section,countertop?.pieces[index])).map(([kind])=>kind));
      const sinkCuts=fixtures.filter(kind=>kind==='sink').length;
      addFacts(total,'appliance_cut',Math.max(n(work.sinkCuts),sinkCuts)+Math.max(n(work.hobCuts),fixtures.length-sinkCuts));
      addFacts(total,'sink',n(work.sinks));
      return;
    }
    if(work.glued){
      addFacts(total,'panel_glue_prep',sections.length);
      addFacts(total,'panel_glue',sections.length);
      for(const section of sections)addFacts(accessories,'glueArea',metre(section.length)*metre(surface.kind==='led'&&surface.plane==='horizontal'?section.depth:section.height));
    }else addFacts(total,'panel_screw',length);
    addFacts(total,'socket',n(work.sockets));
    const axes=Number(!!work.shorten)+Number(!!work.narrow);
    if(axes)addFacts(total,'panel_size_prep');
    addFacts(total,'panel_size',axes);
    addFacts(total,'panel_fit',n(work.fitLength));
    if(work.lighting?.enabled){
      addFacts(total,'led_prep_panel',sections.length);
      addFacts(total,'led_route',length);
      addFacts(total,'led_profile',sections.length);
      addFacts(total,'led_panel',sections.length);
      addFacts(accessories,'strip',length);
      addFacts(accessories,'profile',length);
      fittings(total,accessories,work.lighting);
    }
  }

  function cabinetParts(roomId,cabinet,room){
    const detached=room&&FC.roomQuoteSources?.enabled();
    return FC.cabinetCutlist?.getCabinetCutList?.(cabinet,detached?room:roomId,detached?{projectId:roomId,roomId}:undefined)||[];
  }

  function ledParts(roomId,cabinet,room){
    const rows=cabinetParts(roomId,cabinet,room);
    const options=[];
    for(const row of rows){
      const roles=row.partRoleIds||[];
      for(const role of roles){
        if(role==='body.side.left'||role==='body.side.right'){
          options.push({key:role.endsWith('left')?'left':'right',label:role.endsWith('left')?'Lewy bok':'Prawy bok',length:metre(10*n(row.a))});
        }else if(role==='body.top'||role==='body.bottom'){
          options.push({key:role.endsWith('top')?'top':'bottom',label:row.name,length:metre(10*n(row.a))});
        }else if(role.startsWith('body.top-traverse.')){
          options.push({key:'traverse',label:row.name,length:metre(10*n(row.a))});
        }else if(/divider|partition|oven.?shelf/.test(role)){
          options.push({key:role,label:row.name,length:metre(10*n(row.a))});
        }
      }
    }
    if(cabinet.subType==='piekarnikowa' && !options.some(row=>row.key.startsWith('oven.partition.'))){
      const interior=FC.cabinetCutlist?.interiorDimensions?.(cabinet,roomId);
      if(interior?.ok)for(let index=0;index<Math.min(20,n(cabinet.details?.techShelfCount??1));index++)
        options.push({key:'oven.partition.'+index,label:'Przegroda piekarnikowa '+(index+1),length:metre(interior.widthMm)});
    }
    return options;
  }

  function cabinetLedFacts(total,accessories,roomId,cabinet,room){
    const lighting=cabinet.details?.cabinetLed;
    if(!lighting)return;
    const options=ledParts(roomId,cabinet,room);
    let traverses=n(lighting.traverse);
    const selected=options.filter(row=>row.key==='traverse'?traverses-->0:
      ['left','right','top','bottom'].includes(row.key)?lighting[row.key]:lighting.partitions?.includes(row.key));
    if(!selected.length)return;
    const length=selected.reduce((sum,row)=>sum+row.length,0);
    addFacts(total,'led_prep_cabinet',selected.length);
    addFacts(total,'led_route',length);
    addFacts(total,'led_profile');
    addFacts(total,'led_cabinet');
    addFacts(total,'led_cabinet_strip',selected.length);
    addFacts(accessories,'strip',length);
    addFacts(accessories,'profile',length);
    const doors=FC.workQuantityFacts?.getCabinetFact?.(roomId,cabinet,'hinge.door_count');
    fittings(total,accessories,lighting,doors?.available?n(doors.value):n(cabinet.frontCount));
  }

  function countOrders(total,materials,accessoryLines){
    const hardware=new Set(accessoryLines.filter(line=>line.qty>0 && line.resolvedHardwareItemId).map(line=>line.resolvedHardwareItemId));
    addFacts(total,'order_hardware',hardware.size);
    const plates=new Set();
    for(const line of materials){
      const sheet=line.realization;
      if(!sheet || !sheet.parts)continue;
      plates.add(line.materialId);
      addFacts(total,'order_parts',sheet.parts);
      if(sheet.mode==='own'){
        addFacts(total,'own_cut',sheet.parts);
        addFacts(total,'read_cut',sheet.parts);
      }else if(sheet.mode==='supplier'){
        if(sheet.hdf)addFacts(total,'supplier_hdf',sheet.sheets);
        else if(sheet.thickness>=10)addFacts(total,'supplier_cut',sheet.sheets);
      }
    }
    addFacts(total,'order_boards',plates.size);
  }

  function accessoryRows(counts,sourceCatalog){
    const aligned={...counts,glue:Math.ceil(n(counts.glueArea))};
    delete aligned.glueArea;
    const required=Object.entries(aligned).filter(([,qty])=>qty>0);
    if(!required.length)return [];
    const catalog=sourceCatalog||FC.catalogSelectors?.getAccessories?.()||FC.catalogStore?.getAccessories?.()||[];
    const markup=n(FC.catalogStore?.getHardwareSettings?.()?.defaultMarkupPercent);
    return required.map(([id,qty])=>{
      const item=catalog.find(row=>row.id==='hw_realization_'+id);
      if(!item || item.active===false || item.status==='inactive')throw Error('LF_REALIZATION_ACCESSORY_REQUIRED');
      const unitPrice=round(n(item.purchasePriceGross)*(1+markup/100));
      return {key:item.id,name:item.name,type:'accessory',qty,unit:item.hardwareUnit,resolvedHardwareItemId:item.id,unitPrice,total:round(qty*unitPrice),
        ...(item.purchasePriceGross!=null && item.purchasePriceGross!=='' && Number.isFinite(Number(item.purchasePriceGross))
          ? {purchaseGrossTotal:round(qty*Number(item.purchasePriceGross))} : {}),
        ...(Number.isFinite(item.vatRate)?{purchaseVat:item.vatRate}:{}),
        note:'Katalog akcesoriów • narzut '+markup+'%'};
    });
  }

  function collect({selectedRooms,project,materialScope,materialLines=[],accessoryLines=[],accessoryCatalog,settings,services,transport,stock,toolsDaily}){
    const totals={},accessories={};
    if(settings)Object.assign(totals,FC.realizationSettings.surveyFacts(settings));
    let rooms=0,hasSiteWork=false;
    for(const roomId of selectedRooms){
      const room=project?.[roomId];
      if(!room)continue;
      const cabinets=room.cabinets||[];
      const surfaces=room.drawing2d?.surfaces||[];
      const finish=materialScope?.kind!=='material'?room.drawing2d?.finish:null;
      if(cabinets.length || surfaces.length || Object.values(finish||{}).some(value=>n(value)>0)){
        if(services?.assembly!==false)rooms++;
        hasSiteWork=true;
      }
      if(finish){
        addFacts(totals,'filler_fit',n(finish.fillerFit));
        addFacts(totals,'filler_length',n(finish.fillerLength));
        addFacts(totals,'plinth',n(finish.plinth));
        addFacts(totals,'plinth_cut',n(finish.plinthCut));
        addFacts(totals,'silicone',n(finish.silicone));
      }
      for(const surface of surfaces)surfaceFacts(totals,accessories,surface,materialScope,room);
      if(materialScope?.includeCorpus!==false && materialScope?.kind!=='material'){
        addFacts(totals,'wrap',cabinets.length);
        for(const cabinet of cabinets)cabinetLedFacts(totals,accessories,roomId,cabinet,room);
      }
    }
    if(hasSiteWork && services?.assembly!==false){
      addFacts(totals,'floor');
      addFacts(totals,'cleanup',rooms);
      addFacts(totals,'handover');
      const carrying=transport?.investor?.carrying;
      const floor=carrying?.elevatorStatus==='no'?n(carrying.floorNumber):0;
      addFacts(totals,'tools_in',1+floor);
      addFacts(totals,'tools_out',1+floor);
    }
    // Mapesil AC 310 ml: 25 metres of a triangular 5 × 5 mm bead per cartridge.
    // Share opened cartridges over the selected rooms of this installation.
    if(services?.assembly!==false && materialScope?.includeCorpus!==false && materialScope?.kind!=='material' && totals.silicone>0){
      accessories.silicone=Math.ceil(round(totals.silicone)/25);
    }
    const bought=accessoryRows(accessories,accessoryCatalog);
    countOrders(totals,materialLines,[...accessoryLines,...bought]);
    const defs=new Map((stock||[]).map(def=>[def.id,FC.laborCatalog.normalizeDefinition(def)]));
    const rates=FC.laborCatalog.buildHourlyRates([...defs.values()]);
    const work=Object.entries(totals).map(([id,qty])=>priced(id,qty,defs,rates,{
      ...(['survey','survey_travel','survey_km','changes'].includes(id)?{completedWork:true}:{}),
      ...(outdoor.includes(id)?{note:'Jednorazowo dla wspólnej ekipy.'}:{}),
    })).filter(Boolean);
    const between=hasSiteWork && services?.assembly!==false && !toolsDaily
      ? ['tools_store','tools_open'].map(id=>priced(id,1,defs,rates)).filter(Boolean):[];
    const carryDaily=toolsDaily?work.filter(row=>['realization_tools_in','realization_tools_out'].includes(row.id)):[];
    return {work:work.filter(row=>!carryDaily.includes(row)),bought,between,carryDaily};
  }

  function collectForActivities({selectedRooms,materialScope,catalog,transport,services}){
    if(!selectedRooms.length || !FC.wycenaCoreSource?.project)return null;
    const source=FC.wycenaCoreSource;
    const settings=FC.realizationSettings.read();
    const project=source.project();
    const selection={selectedRooms,materialScope};
    // This view needs the count and plate identity. The quote separately checks
    // effective PCV and the supplier sheet layout before it prices the material.
    const aggregate=FC.rozrysScope.aggregatePartsForProject(selectedRooms,{
      safeGetProject:()=>project,
      getCabinetCutList:(cabinet,roomId)=>cabinetParts(roomId,cabinet,project?.[roomId]),
      resolveRozrysPartFromSource:part=>FC.materialPartOptions?.resolvePartForRozrys?.(part),
    });
    const materialLines=[];
    for(const material of source.getScopedMaterials(aggregate,selection)){
      const item=FC.wycenaCoreCatalog?.materialPriceLookup?.(material);
      if(!item || !['laminat','hdf'].includes(item.materialType))continue;
      const parts=FC.rozrysScope?.getGroupPartsForScope(aggregate.groups[material],materialScope)||[];
      const quantity=parts.reduce((sum,part)=>sum+n(part.qty??1),0);
      materialLines.push({materialId:item.id,realization:{parts:quantity,mode:settings.cutting[item.id]||'supplier'}});
    }
    let accessoryCatalog;
    const accessoryLines=FC.wycenaCoreLines?.collectAccessories?.(selectedRooms,rows=>{accessoryCatalog=rows;})||[];
    return collect({selectedRooms,project,materialScope,materialLines,settings,services,transport,stock:catalog,
      toolsDaily:FC.quoteOfferStore?.getCurrentDraft?.()?.commercial?.toolsDaily===true,
      accessoryLines,accessoryCatalog});
  }

  FC.realizationQuote={collect,collectForActivities,ledParts};
})();
