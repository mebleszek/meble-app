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
    const key=id==='base_nut'?'labor_nuts_workshop':id==='hob_mount'?id:id==='hob_unpack'?'pdf_hob_unpack':'realization_'+id;
    const def=defs.get(key);
    if(!def || def.active===false) return null;
    const result=FC.laborCatalog.calculateDefinition(def,{quantity,hourlyRates:rates,vehiclePricePerKm:extra.vehiclePricePerKm});
    const source=names()[def.quantitySource];
    return {...def,...extra,key,qty:quantity,quantity,unit:source?.unit||'szt.',laborDefinitionId:key,
      ...(Number.isFinite(def.supplierCutPurchaseGross)?{purchaseGrossTotal:round(quantity*def.supplierCutPurchaseGross),
        ...(Number.isFinite(def.supplierCutPurchaseVat)?{purchaseVat:def.supplierCutPurchaseVat}:{})}:{}),
      sourceId:key,sourceKind:'automatic',sourceType:'realization',sourceRole:source?.code||key,
      quantitySourceUsed:true,quantitySourceValue:quantity,quantitySourceLabel:source?.label,
      hours:result.pricedHours,baseHours:result.quantityHours,multiplier:result.multiplier,hourlyRate:result.hourlyRate,
      unitPrice:result.total/quantity,total:result.total,note:[def.note,extra.note].filter(Boolean).join(' • ')};
  }

  function addFacts(total,key,qty=1){
    if(qty>0)total[key]=(total[key]||0)+qty;
  }

  function fittings(total,accessories,lighting,fronts=1,kitchen=false){
    if(lighting.supply){
      addFacts(total,'led_supply');
      addFacts(accessories,'supply');
    }
    const units=lighting.switch==='front'?fronts:['toggle','integrated'].includes(lighting.switch)?1:0;
    addFacts(total,'led_switch',units);
    if(units)addFacts(accessories,lighting.switch==='front'?'front_switch':kitchen?(lighting.switch==='integrated'?'kitchen_dimmer':'kitchen_switch'):lighting.switch==='integrated'?'integrated_switch':'switch',units);
  }

  function surfaceFacts(total,accessories,surface,materialScope,room,resolved,lightCuts,sealCuts){
    if(materialScope?.includeCorpus===false || materialScope?.kind==='material')return;
    const plan=FC.rackPanels?.requireValid(surface,room),fit=surface.work?.kitchenFit;
    const rows=plan?.sections||surface.sections||[];
    const rear=rows.filter(r=>r.rackPart==='rear').length;
    const bases=rear+(fit!=='corner'&&['side-filler','top-filler'].includes(surface.kind)?rows.filter(r=>!r.stripDepth).length:0);
    addFacts(total,'rack_base',rear);
    for(const key of ['base_route','base_join','base_nut','routingOperations'])addFacts(total,key,bases);
    const sideLength=metre(rows.reduce((sum,r)=>sum+(r.rackPart==='side'?r.depth:0),0));
    if(plan&&!fit)addFacts(total,'filler_fit',sideLength+metre(rows.reduce((sum,r)=>sum+(r.rackPart==='rear'?r.length:0),0)));
    if(surface.work?.kitchenSeal)for(const r of surface.sections)if(r.length>0)sealCuts.push(Math.round(r.length));
    if(surface.work?.kitchenSide)addFacts(total,'side_handling',surface.sections.length);
    if(fit==='corner'){
      for(const key of ['prepare','rip','edge','join','fix'])addFacts(total,'corner_'+key,surface.sections.length);
    }else if(fit){
      const length=metre(rows.reduce((sum,r)=>sum+(r.rackPart==='side'?r.depth:surface.kind==='side-filler'?r.height:r.length),0));
      for(const op of fit==='straight'?['straight']:['mark',...(fit==='comfort'?[]:['bevel']),
        ['wave','uneven'].includes(fit)?'sand_more':'sand',fit==='wave'?'check_more':'check'])addFacts(total,'edge_'+op,length);
    }
    if(['filler','side','panel','side-filler','top-filler','plinth','closing-side'].includes(surface.kind)){
      if(surface.kind==='plinth')
        addFacts(total,'drawnPlinth',metre((surface.sections||[]).reduce((sum,section)=>sum+n(section.length),0)));
      return;
    }
    const work=surface.work||{glued:surface.kind==='wall',lighting:{enabled:surface.kind==='led'}};
    const countertop=surface.kind==='countertop'?resolved:null;
    const sections=countertop?.pieces||rows.filter(r=>!r.rackPart);
    const length=metre(sections.reduce((sum,row)=>sum+n(row.length),0));
    if(!(length>0)&&!plan)return;
    const templates=work.templates?.length||0;
    const top=surface.kind==='countertop'&&FC.catalogStore?.getSheetMaterials?.()?.find(row=>row.id===surface.materialId);
    const hpl=surface.kind==='countertop'&&(top?top.thicknessMm===12&&/hpl|kompakt/i.test(top.name):work.kitchenHpl);
    addFacts(total,hpl?'hpl_template':'template',templates);
    addFacts(total,'silicone',n(work.silicone));
    if(surface.kind==='countertop'){
      addFacts(total,hpl?'hpl_countertop':'countertop',metre(sections.reduce((sum,row)=>sum+n(row.mountingLength??row.length),0)));
      if(hpl){
        addFacts(accessories,'kitchen_hpl',surface.sections.length);
        addFacts(total,'sink',n(work.sinks));
        addFacts(total,'sink_under',n(work.sinkUndermounts));
        addFacts(total,'gas_hob_mount',n(work.gasHobMounts));
        const joints=countertop?.joints?.filter(joint=>joint.configured&&joint.work!=='none')||[];
        addFacts(total,'hpl_join',joints.length);
        return;
      }
      const J=FC.drawingCountertopJoints;
      const walls=FC.drawingGeometry.walls(room.drawing2d);
      for(const row of sections.filter(section=>section.pcv)){
        const edges=J.pcvEdges(row,walls.find(wall=>wall.id===row.wallId));
        addFacts(accessories,'counter_pcv',metre(Object.entries(edges).reduce((sum,[key,segments])=>sum+
          (row.pcv[key]?segments.reduce((length,segment)=>length+J.lineLength(segment),0):0),0)));
      }
      const joints=Object.keys(surface.connections||{}).length||countertop?.stepped
        ? countertop?.joints.filter(joint=>joint.configured&&joint.work!=='none')||[]
        : work.joints||[];
      for(const joint of joints){
        const where=joint.work==='site'?'site':'workshop';
        if(joint.mode==='profile'){
          if(joint.height!==38||joint.length>920)throw Error('DRAWING_COUNTERTOP_PROFILE_INVALID');
          addFacts(total,'joint_profile');
          addFacts(accessories,joint.angle?'counter_profile_angle':'counter_profile_straight');
          continue;
        }
        const miter=joint.mode==='miter45';
        addFacts(total,joint.mode==='butt'?'joint_butt':miter?'joint_miter':'countertop_join');
        if(joint.work==='ready'&&joint.mode!=='butt')continue;
        if(joint.mode!=='butt'){
          addFacts(total,(miter?'miter':'joint')+'_prep_'+where);
          addFacts(total,(miter?'miter':'joint')+'_'+where);
          addFacts(total,'routingOperations');
        }
        addFacts(total,'bolt_'+where,Math.ceil(n(joint.length??joint.depth)/250));
      }
      if(templates)addFacts(total,'countertop_fit_prep');
      addFacts(total,'countertop_fit',templates);
      const fixtures=(surface.sections||[]).flatMap((section,index)=>Object.entries(section.fixtures||{})
        .filter(([,row])=>row.confirmed&&FC.drawingSurfaces.fitsFixture(row,section,countertop?.pieces[index])));
      const sinkCuts=fixtures.filter(([kind])=>kind==='sink').length;
      const cuts=Math.max(n(work.sinkCuts),sinkCuts)+Math.max(n(work.hobCuts),fixtures.length-sinkCuts);
      const measured=fixtures.filter(([,row])=>n(row.cutout?.width)>0&&n(row.cutout?.depth)>0);
      addFacts(total,'appliance_cut',cuts);
      addFacts(total,'unmeasuredCutouts',cuts-measured.length);
      for(const [,row] of measured)addFacts(total,'cutout_seal',2*metre(row.cutout.width+row.cutout.depth));
      addFacts(total,'sink',n(work.sinks));
      addFacts(total,'sink_under',n(work.sinkUndermounts));
      addFacts(total,'gas_hob_mount',n(work.gasHobMounts));
      return;
    }
    addFacts(total,'panel_screw',sideLength);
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
      const lights=plan?.lights||sections;
      if(!lights.length)return;
      const routed=lights.filter(r=>r.rackPart!=='frame');
      const meters=list=>metre(list.reduce((sum,r)=>sum+n(r.length),0));
      addFacts(total,'led_prep_panel',routed.length);addFacts(total,'led_route',meters(routed));
      addFacts(total,'routingOperations',routed.length);
      addFacts(total,'led_profile',lights.length);addFacts(total,'led_panel',lights.length);
      addFacts(accessories,'strip',meters(lights));addFacts(accessories,'profile',meters(lights));
      for(const row of lights){
        if(row.length>0)lightCuts.push(Math.round(row.length));
        if(row.sensor)fittings(total,accessories,{switch:'integrated'},1,true);
      }
      fittings(total,accessories,lights.every(r=>r.sensor)?{supply:work.lighting.supply}:work.lighting,1,!!work.kitchenFit);
    }
  }

  function cabinetParts(roomId,cabinet,room){
    const detached=room&&FC.roomQuoteSources?.enabled();
    return FC.cabinetCutlist?.getCabinetCutList?.(cabinet,detached?room:roomId,detached?{projectId:roomId,roomId}:undefined)||[];
  }

  function ledParts(roomId,cabinet,room,rows=cabinetParts(roomId,cabinet,room)){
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

  function cabinetLedFacts(total,accessories,roomId,cabinet,room,partsFor,lightCuts){
    const lighting=cabinet.details?.cabinetLed;
    if(!lighting)return;
    const options=ledParts(roomId,cabinet,room,partsFor(cabinet));
    let traverses=n(lighting.traverse);
    const selected=options.filter(row=>row.key==='traverse'?traverses-->0:
      ['left','right','top','bottom'].includes(row.key)?lighting[row.key]:lighting.partitions?.includes(row.key));
    if(!selected.length)return;
    const length=selected.reduce((sum,row)=>sum+row.length,0);
    addFacts(total,'led_prep_cabinet',selected.length);
    addFacts(total,'led_route',length);
    addFacts(total,'routingOperations',selected.length);
    addFacts(total,'led_profile');
    addFacts(total,'led_cabinet');
    addFacts(total,'led_cabinet_strip',selected.length);
    addFacts(accessories,'strip',length);
    addFacts(accessories,'profile',length);
    for(const row of selected)if(row.length>0)lightCuts.push(Math.round(row.length*1000));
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

  function procurementLines({materialLines,accessoryLines,accessoryCatalog,settings}){
    const company=FC.companyProfile;
    if(!company?.procurement)return [];
    const profile=company.read();
    const {rates,sources}=company.procurement(profile.transport);
    const suppliers=FC.catalogStore?.getHardwareSuppliers?.()||[];
    const names=new Map(suppliers.filter(row=>row.active!==false).map(row=>[row.id,row.name]));
    const materials=new Map(sources.map(row=>[row.materialId,row.supplierId]));
    const hardware=new Map((accessoryCatalog||[]).map(row=>[row.id,row.supplierPrices?.find(price=>price.useForQuote)?.supplierId]));
    const rows={
      sheets:materialLines.filter(row=>row.qty>0&&row.materialId&&!row.stockOnly&&!row.edgePricingMode).map(row=>materials.get(row.materialId)),
      accessories:[...accessoryLines.filter(row=>row.qty>0).map(row=>hardware.get(row.resolvedHardwareItemId)),
        ...materialLines.filter(row=>row.qty>0&&row.edgePricingMode).map(row=>materials.get(row.materialId))],
    };
    // One pickup per supplier across groups. Equal rates keep the sheets group.
    const pickupKind=new Map();
    for(const [kind,ids] of Object.entries(rows))for(const id of ids){
      const previous=pickupKind.get(id);
      if(names.has(id)&&(!previous||rates[kind]>rates[previous]))pickupKind.set(id,kind);
    }
    const finance=FC.businessCosts?.read()?.finance;
    return Object.entries(rows).flatMap(([kind,ids])=>{
      const selected=settings?.supply?.[kind],auto=new Set(ids.filter(id=>pickupKind.get(id)===kind));
      const manual=selected?.count!==undefined&&selected.count!=='';
      const unknown=ids.filter(id=>!names.has(id)).length;
      const qty=manual?selected.count:auto.size;
      const gross=selected?.gross,km=selected?.km;
      if(!qty&&!unknown&&!manual&&gross==null&&km==null)return [];
      if(!qty&&!unknown&&(gross===''||gross==null)&&(km===''||km==null))return [];
      const name=kind==='sheets'?'Transport płyt z hurtowni':'Transport akcesoriów z hurtowni';
      const hasKm=km!==undefined&&km!=='';
      const hasGross=gross!==undefined&&gross!=='';
      let purchase={};
      const warnings=[];
      if(unknown)warnings.push(`Brak potwierdzonego dostawcy dla ${unknown} pozycji. Sprawdź propozycję lub wpisz liczbę dostaw.`);
      if(hasGross)purchase={purchaseGrossTotal:gross,...(selected.vat!==''?{purchaseVat:selected.vat}:{})};
      if(hasKm){
        const vehicle=company.vehicleRate(profile,'delivery',settings?.vehicles?.delivery,finance);
        const rate=vehicle?.gross??company.fuelPricePerKm(profile),economic=vehicle?.expense??rate;
        if(vehicle?.error)warnings.push(vehicle.error);
        else purchase={purchaseGrossTotal:round(km*rate),purchaseEconomicTotal:round(km*economic)};
      }
      if(qty>0&&!Object.hasOwn(purchase,'purchaseGrossTotal'))warnings.push('Koszt dostawy do uzupełnienia w rozliczeniu. Cena klienta stanowi rezerwę w kalkulacji wyniku.');
      const supplierNames=[...auto].map(id=>names.get(id)).join(', ');
      const note=[manual?'Liczba wpisana ręcznie':'Według unikalnych dostawców',`sugestia ${auto.size}`,supplierNames].filter(Boolean).join(' · ');
      const unitPrice=rates[kind];
      return [{key:'supplier-delivery-'+kind,name,category:'Dostawy z hurtowni',sourceType:'supplier-delivery',
        qty,quantity:qty,unit:'kurs',unitPrice,total:round(unitPrice*qty),...purchase,warnings,note}];
    });
  }

  function ledPurchasePlan(item,lightCuts){
    const stock=FC.magazyn;
    const knownLengths={'R-COB-480-8-40K-02':5000,'LINEM-OP-2M-W':2000};
    const length=Number(item.technicalParams?.purchase_segment_mm?.from)||knownLengths[item.symbol];
    if(!stock?.planLengths||!Number.isSafeInteger(length)||!lightCuts.length||item.hardwareUnit!=='mb')return {};
    const rules={catalogId:item.id,kind:'led',required:lightCuts,purchaseLength:length};
    const full=stock.planLengths({...rules,rows:[]});
    if(full.missing.length)return {warnings:['Odcinek LED przekracza długość handlową '+length+' mm. Sprawdź podział i zakup przed zamówieniem.']};
    const available=stock.planLengths(rules);
    const purchaseQuantity=full.purchaseLength/1000,stockIds=[...new Set(available.used.map(row=>row.id).filter(Boolean))];
    return {purchaseQuantity,purchaseUnit:'mb',...(stockIds.length?{stockIds}:{}),
      stockSuggestion:{order:available.purchaseLength/1000,packMm:length,packs:available.count,cutsMm:lightCuts.slice()}};
  }

  function lengthOrders(aligned,catalog,lightCuts,sealCuts){
    const orders={};
    const available=key=>catalog.find(row=>row.id==='hw_realization_'+key&&row.active!==false&&!['inactive','archived'].includes(row.status));
    const planner=FC.lengthPlanner;
    if(!planner){
      // Old clients without the length planner can still quote their single format.
      if(sealCuts.length)aligned.kitchen_seal=Math.ceil(sealCuts.reduce((a,b)=>a+b,0)/3000);
      return orders;
    }
    for(const [keys,cuts] of [[['profile','profile_3m'],lightCuts],[['strip'],lightCuts],[['kitchen_seal'],sealCuts]]){
      if(!cuts.length)continue;
      const items=keys.map(available).filter(Boolean);
      const plan=planner.plan(cuts,items);
      if(!plan){
        if(keys[0]==='kitchen_seal')throw Error('Uzupełnij długość uszczelki cokołu w cenniku.');
        continue;
      }
      delete aligned[keys[0]];
      for(const item of items){
        const bins=plan.bins.filter(b=>b.product.item===item);
        if(!bins.length)continue;
        const key=item.id.slice('hw_realization_'.length);
        const seal=key==='kitchen_seal',packMm=bins[0].product.length;
        const cutsMm=bins.flatMap(b=>b.cuts).sort((a,b)=>b-a);
        const used=cutsMm.reduce((a,b)=>a+b,0);
        const rules={catalogId:item.id,kind:seal?'strip':'led',required:cutsMm,purchaseLength:packMm};
        const proposal=FC.magazyn?.planLengths?.(rules);
        const useStock=proposal&&proposal.count<=bins.length&&!proposal.missing.length;
        const packs=useStock?proposal.count:bins.length;
        const stockIds=useStock?[...new Set(proposal.used.map(piece=>piece.id).filter(Boolean))]:[];
        const warnings=plan.joins.map(parts=>'Wymagane łączenie odcinka '+parts.reduce((a,b)=>a+b,0)+' mm ('+parts.join(' + ')+' mm).');
        aligned[key]=seal?bins.length:used/1000;
        orders[key]={
          purchaseQuantity:bins.length*packMm/1000,purchaseUnit:'mb',
          purchaseGrossTotal:bins.length*bins[0].product.cost/100,
          stockSuggestion:{order:packs*packMm/1000,packMm,packs,cutsMm,
            ...(item.technicalParams?.purchase_segment_mm?{keepRemnants:true}:{})},
          ...(stockIds.length?{stockIds}:{}),...(warnings.length?{warnings}:{}),
        };
      }
    }
    return orders;
  }

  function accessoryRows(counts,sourceCatalog,lightCuts,sealCuts){
    const aligned={...counts,glue:Math.ceil(n(counts.glueArea))};
    delete aligned.glueArea;
    const catalog=sourceCatalog||FC.catalogSelectors?.getAccessories?.()||FC.catalogStore?.getAccessories?.()||[];
    const orders=lengthOrders(aligned,catalog,lightCuts,sealCuts);
    const required=Object.entries(aligned).filter(([,qty])=>qty>0);
    if(!required.length)return [];
    const defaultMarkup=n(FC.catalogStore?.getHardwareSettings?.()?.defaultMarkupPercent);
    return required.map(([id,qty])=>{
      const wanted='hw_realization_'+id;
      const selected=FC.hardwareCatalogSeeds?.layoutItemId?.(wanted,catalog)??wanted;
      const item=catalog.find(row=>row.id===selected);
      if(!item || item.active===false || item.status==='inactive')throw Error('LF_REALIZATION_ACCESSORY_REQUIRED');
      const markup=item.markupPercent??defaultMarkup;
      const catalogPrice=item.pricingMode||Number.isFinite(item.price);
      const unitPrice=catalogPrice?FC.hardwareCatalog.resolveQuotePrice(item):round(n(item.purchasePriceGross)*(1+markup/100));
      const order=orders[id]||(['profile','strip'].includes(id)?ledPurchasePlan(item,lightCuts):{});
      return {key:item.id,name:item.name,type:'accessory',qty,unit:item.hardwareUnit,resolvedHardwareItemId:item.id,
        ...(item.symbol?{sku:item.symbol}:{}),...order,unitPrice,total:round(qty*unitPrice),
        starterPrice:item.starterPrice===true&&!item.priceUserEditedAt,priceUserEditedAt:item.priceUserEditedAt||'',
        priceUpdatedAt:item.priceUpdatedAt||'',
        ...(item.purchasePriceGross!=null && item.purchasePriceGross!=='' && Number.isFinite(Number(item.purchasePriceGross))
          ? {purchaseGrossTotal:order.purchaseGrossTotal??round((order.purchaseQuantity??qty)*Number(item.purchasePriceGross))} : {}),
        ...(Number.isFinite(item.vatRate)?{purchaseVat:item.vatRate}:{}),
        note:'Katalog akcesoriów • '+(item.pricingMode==='manualPrice'?'cena ręczna':'narzut '+markup+'%')+
          (order.stockSuggestion?' • '+order.stockSuggestion.cutsMm.join(' + ')+' mm • zakup po uwzględnieniu zapasu '+order.stockSuggestion.packs+' × '+order.stockSuggestion.packMm+' mm':'')+
          (order.warnings?.length?' • '+order.warnings.join(' '):'')};
    });
  }

  function cleanerUnits(materials,catalog){
    const item=catalog?.find(row=>row.id==='hw_realization_cleaner'&&row.active!==false&&!['inactive','archived'].includes(row.status));
    if(!item)return 0;
    const sheets=materials.map(line=>line.realization).filter(sheet=>sheet&&!sheet.hdf&&Object.hasOwn(sheet,'productionAreaM2'));
    if(!sheets.length)return 0;
    const params=item.technicalParams||{};
    const usage=Number(params.cleaner_ml_per_sheet?.from),capacity=Number(params.cleaner_capacity_ml?.from);
    if(!Number.isFinite(usage)||usage<=0||!Number.isFinite(capacity)||capacity<=0||sheets.some(sheet=>!(sheet.productionAreaM2>0))){
      throw Object.assign(Error('Sprawdź kompletny rozkrój i parametry zużycia czyścika w cenniku akcesoriów.'),
        {code:'LCM_CLEANER_BASIS_INCOMPLETE',quoteValidation:true,title:'Niepełne dane o czyściku'});
    }
    const area=sheets.reduce((sum,sheet)=>sum+sheet.productionAreaM2,0);
    return area/(2.8*2.07)*usage/capacity;
  }

  function filmConsumption(packages,item){
    const read=key=>{const value=item.technicalParams?.['film_'+key]?.from;return value===''||value==null?NaN:Number(value);};
    const width=read('width_cm')/100,microns=read('microns'),gross=read('gross_kg'),core=read('core_kg'),overlap=read('overlap_cm')/100,extra=read('extra_turns');
    if(![width,microns,gross,core,overlap,extra].every(Number.isFinite)||width<=0||microns<=0||core<0||gross<=core||overlap<0||overlap>=width||!Number.isInteger(extra)||extra<0){
      throw Object.assign(Error('Sprawdź szerokość, zakładkę, masę rolki i gilzy oraz liczbę owinięć w cenniku akcesoriów.'),
        {code:'FILM_PARAMETERS_INVALID',quoteValidation:true,title:'Niepełne dane o folii stretch'});
    }
    const roll=(gross-core)/(width*microns*0.00092);
    const length=packages.reduce((sum,row)=>{
      const turns=1+Math.ceil(Math.max(0,metre(row.h)-width)/(width-overlap)-1e-9)+extra;
      return sum+row.qty*2*metre(row.w+row.d)*turns;
    },0);
    return {roll,length,units:length/roll};
  }

  function estimatedPackages(cabinet,rows,materialScope){
    const isFront=row=>row.isFront===true||row.studioPartKind==='front'||(row.partRoleIds||[]).some(id=>id.startsWith('front.'));
    if(materialScope?.includeCorpus===false){
      return rows.filter(row=>isFront(row)&&row.a>0&&row.b>0).map(row=>({w:row.a*10,d:row.b*10,h:row.thicknessMm||18,qty:row.qty||1}));
    }
    return rows.some(row=>!isFront(row))&&cabinet.width>0&&cabinet.depth>0&&cabinet.height>0?
      [{w:cabinet.width*10,d:cabinet.depth*10,h:cabinet.height*10,qty:1}]:[];
  }

  function gasReplacesCabinet(room,cabinet){
    const drawing=room?.drawing2d;
    const placement=drawing?.placements?.find(row=>row.cabinetId===cabinet.id);
    const dimensions=placement&&FC.drawingGeometry?.size(cabinet,placement.rotation,room);
    if(!dimensions)return false;
    return (drawing.surfaces||[]).some(surface=>surface.work?.gasHobMounts>0&&surface.sections.some(section=>{
      const gas=section.fixtures?.['gas-hob'];
      if(!gas||section.wallId!==placement.wallId)return false;
      const center=section.along+gas.along+gas.width/2;
      return center>=placement.along&&center<placement.along+dimensions.span;
    }));
  }

  function collect({selectedRooms,project,materialScope,materialLines=[],accessoryLines=[],accessoryCatalog,settings,services,transport,stock,toolsDaily,packaging}){
    const totals={},accessories={};
    const roomFacts=[];
    const drawerWrap=stock?.find(row=>row.id==='pdf_drawer_wrap');
    const packs=[],lightCuts=[],sealCuts=[],catalog=accessoryCatalog||FC.catalogSelectors?.getAccessories?.();
    const hasBody=cabinet=>FC.cabinetCutlist?.hasRealCorpus?.(cabinet)!==false;
    const film=catalog?.find(row=>row.id==='hw_realization_film'&&row.active!==false&&!['inactive','archived'].includes(row.status));
    if(settings)Object.assign(totals,FC.realizationSettings.surveyFacts(settings));
    let rooms=0,hasSiteWork=false;
    for(const roomId of selectedRooms){
      const room=project?.[roomId];
      if(!room)continue;
      const cabinets=room.cabinets||[];
      const readParts=new Map();
      const partsFor=cabinet=>{
        if(!readParts.has(cabinet))readParts.set(cabinet,cabinetParts(roomId,cabinet,room));
        return readParts.get(cabinet);
      };
      const surfaces=room.drawing2d?.surfaces||[];
      const finish=materialScope?.kind!=='material'?room.drawing2d?.finish:null;
      const local={};
      if(cabinets.length || surfaces.length || Object.values(finish||{}).some(value=>n(value)>0)){
        if(services?.assembly!==false)rooms++;
        hasSiteWork=true;
      }
      if(finish){
        addFacts(local,'filler_fit',n(finish.fillerFit));
        addFacts(local,'filler_length',n(finish.fillerLength));
        addFacts(local,'plinth',n(finish.plinth));
        addFacts(local,'plinth_cut',n(finish.plinthCut));
        addFacts(local,'silicone',n(finish.silicone));
      }
      const resolved=surfaces.length?FC.drawingCountertopJoints?.resolveAll(surfaces,room.drawing2d?.walls):null;
      for(const surface of surfaces)surfaceFacts(local,accessories,surface,materialScope,room,resolved?.get(surface.id),lightCuts,sealCuts);
      if(local.drawnPlinth>0)local.plinth=local.drawnPlinth;
      if(materialScope?.includeCorpus!==false&&materialScope?.kind!=='material'){
        const fromDrawing=surfaces.reduce((sum,row)=>sum+n(row.work?.hobMounts),0);
        const rules=FC.laborApplianceRules;
        // A disabled hob still occupies its cut-out. Don't bill it again via the countertop.
        const hobs=cabinets.filter(c=>rules?.getApplianceForCabinet?.(c)?.code==='hob');
        const gas=hobs.filter(c=>gasReplacesCabinet(room,c));
        const disabledGas=gas.filter(c=>!rules.isMountingEnabled(c)).length;
        if(disabledGas)local.gas_hob_mount=Math.max(0,n(local.gas_hob_mount)-disabledGas);
        addFacts(local,'gas_hob_unpack',n(local.gas_hob_mount));
        addFacts(local,'hob_mount',Math.max(0,fromDrawing-(hobs.length-gas.length)));
        addFacts(local,'hob_unpack',n(local.hob_mount));
      }
      if(materialScope?.includeCorpus!==false && materialScope?.kind!=='material'){
        const generalWrap=cabinets.filter(hasBody).filter(cabinet=>drawerWrap?.active===false||!drawerWrap||
          !FC.workQuantityFacts?.getCabinetFact?.(roomId,cabinet,'labor.drawer.batch')?.value);
        addFacts(local,'wrap',generalWrap.length);
        const placements=new Map((room.drawing2d?.placements||[]).map(p=>[p.cabinetId,p]));
        const walls=new Map((room.drawing2d?.walls||[]).map(w=>[w.id,w]));
        for(const cabinet of cabinets){
          if(FC.dishRack?.is(cabinet)){addFacts(local,'rack_prep');addFacts(local,'rack_install');}
          if(hasBody(cabinet))cabinetLedFacts(local,accessories,roomId,cabinet,room,partsFor,lightCuts);
          const p=placements.get(cabinet.id),wall=walls.get(p?.wallId);
          const gap=wall?.height-p?.elevation-Math.round(cabinet.height*10);
          if(cabinet.type==='stojąca'&&cabinet.subType==='piekarnikowa'&&Number(cabinet.details?.hplOvenFillerMm)===35)
            addFacts(local,'hpl_oven_filler');
          if(cabinet.type==='wisząca'&&gap>=0&&gap<30)addFacts(local,'tight_ceiling');
          const k=cabinet.details?.kitchen;
          if(!k)continue;
          if(k.straight)for(const id of ['straight_adjust','straight_trial'])addFacts(local,id,n(cabinet.frontCount));
          if(k.mill&&cabinet.openingSystem==='korytkowy')addFacts(accessories,'kitchen_mill',n(cabinet.frontCount));
          if(k.cutlery){
            const tray=FC.hardwareCatalogSeeds.cutleryForWidth(cabinet.width);
            if(!tray)throw Error('LF_REALIZATION_ACCESSORY_REQUIRED');
            addFacts(accessories,'kitchen_'+tray.key);
          }
          if(k.servo)addFacts(accessories,'kitchen_servo');
        }
      }
      const panels=n(local.led_panel)+n(local.led_cabinet);
      if(panels){
        addFacts(local,'led_station');
        for(const code of ['led_solder','led_glue','led_wire_route'])addFacts(local,code,panels);
        for(const code of ['led_drill_switch','led_solder_switch'])addFacts(local,code,n(local.led_switch));
      }
      if(film&&packaging==null&&materialScope?.kind!=='material')for(const cabinet of cabinets.filter(hasBody))packs.push(...estimatedPackages(cabinet,partsFor(cabinet),materialScope));
      for(const [key,qty] of Object.entries(local))addFacts(totals,key,qty);
      roomFacts.push({roomId,values:{'worktop.length_m':n(local.countertop)+n(local.hpl_countertop),'plinth.length_m':local.drawnPlinth??local.plinth,
        'cutout.count':local.appliance_cut,'routing.count':local.routingOperations}});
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
    const defs=new Map((stock||[]).map(def=>[def.id,FC.laborCatalog.normalizeDefinition(def)]));
    if(services?.assembly!==false && materialScope?.includeCorpus!==false && materialScope?.kind!=='material'){
      for(const [operation,sku] of [['silicone','silicone'],['cutout_seal','cutout_silicone']]){
        const id='realization_'+operation;
        const {cartridgeCoverageM}=FC.laborCatalog.ruleParameters(defs.get(id)||{id});
        if(totals[operation]>0&&defs.get(id)?.active!==false)accessories[sku]=Math.ceil(totals[operation]/cartridgeCoverageM-1e-9);
      }
    }
    addFacts(accessories,'cleaner',cleanerUnits(materialLines,catalog));
    const usage=film&&(packaging??packs).length?filmConsumption(packaging??packs,film):null;
    if(usage)addFacts(accessories,'film',usage.units);
    const bought=accessoryRows(accessories,catalog,lightCuts,sealCuts);
    if(usage){
      const row=bought.find(row=>row.key==='hw_realization_film');
      row.note+=(packaging==null?' · Szacunek z wymiarów elementów':' · Z paczek w symulatorze')+
        ' · zużycie '+round(usage.length)+' m · długość rolki '+round(usage.roll)+' m';
    }
    if(totals.base_route)addFacts(totals,'base_router_prep');
    countOrders(totals,materialLines,[...accessoryLines,...bought]);
    const rates=FC.laborCatalog.buildHourlyRates([...defs.values()]);
    const company=FC.companyProfile;
    const survey=totals.survey_km>0&&company?.vehicleRate?.(company.read(),'survey',settings?.vehicles?.survey,FC.businessCosts?.read()?.finance);
    if(survey?.error)throw Object.assign(Error(survey.error),{code:'VEHICLE_COST_INCOMPLETE',quoteValidation:true,title:'Uzupełnij koszty pojazdu do pomiaru'});
    const work=Object.entries(totals).map(([id,qty])=>priced(id,qty,defs,rates,{
      ...(['survey','survey_travel','survey_km','changes'].includes(id)?{completedWork:true}:{}),
      ...(id==='survey_km'&&survey?{vehiclePricePerKm:survey.gross,purchaseGrossTotal:round(qty*survey.gross),purchaseEconomicTotal:round(qty*survey.expense),note:survey.name}:{}),
      ...(outdoor.includes(id)?{note:'Jednorazowo dla wspólnej ekipy.'}:{}),
      ...(id==='appliance_cut'&&totals.unmeasuredCutouts
        ?{note:`Wycięcia bez podanego obwodu: ${totals.unmeasuredCutouts}. Uzupełnij wymiary wycięć, aby doliczyć zabezpieczenie.`}:{}),
    })).filter(Boolean);
    const dedicatedCut=work.some(row=>row.laborDefinitionId==='realization_appliance_cut');
    const drawnRules=[...defs.values()].filter(def=>def.active!==false&&!def.isHourlyRate&&FC.workQuantitySources?.isRoomSource?.(def.quantitySource)&&FC.laborCatalog.isAutomaticDefinition(def));
    const conditionEntries=drawnRules.some(def=>def.conditions?.length)?FC.wycenaCoreLabor?.enumerateSelectedCabinets?.(selectedRooms)||[]:[];
    for(const def of drawnRules){
      if(dedicatedCut&&def.quantitySource==='cutout.count')continue;
      const source=FC.workQuantitySources.find(def.quantitySource);
      for(const fact of roomFacts){
        const quantity=fact.values[source.code];
        if(!(quantity>0)||def.conditions.length&&!conditionEntries.some(entry=>entry.roomId===fact.roomId&&FC.wycenaCoreLabor.evaluateConditions(def,entry).matched))continue;
        const calc=FC.laborCatalog.calculateDefinition(def,{quantity,hourlyRates:rates});
        work.push({...def,key:def.id+':'+fact.roomId,roomId:fact.roomId,laborDefinitionId:def.id,type:'quote-rate',
          sourceType:'drawing-quantity',sourceRole:source.code,sourceKind:'automatic',qty:quantity,quantity,
          quantitySourceValue:quantity,quantitySourceLabel:source.label,quantitySourceUsed:true,unit:source.unit,
          hours:calc.pricedHours,baseHours:calc.quantityHours,unitPrice:calc.total/quantity,total:calc.total});
      }
    }
    const between=hasSiteWork && services?.assembly!==false && !toolsDaily
      ? ['tools_store','tools_open'].map(id=>priced(id,1,defs,rates)).filter(Boolean):[];
    const carryDaily=toolsDaily?work.filter(row=>['realization_tools_in','realization_tools_out'].includes(row.id)):[];
    const direct=(settings?.expenses||[]).filter(row=>!row.settled).map(row=>{
      const {net,salesNet,salesGross,salesVat}=FC.realizationSettings.expenseTotals(row);
      return {key:'expense-'+row.id,name:row.name,category:'Koszty dodatkowe',sourceType:'direct-expense',qty:1,quantity:1,unit:'szt.',
        unitPrice:salesGross,total:salesGross,purchaseGrossTotal:row.gross,purchaseVat:row.vat,
        note:`Zakup ${row.gross.toFixed(2)} zł brutto / ${net.toFixed(2)} zł netto · narzut ${row.markup}% · sprzedaż ${salesNet.toFixed(2)} zł netto + VAT ${salesVat}%`};
    });
    return {work:[...work.filter(row=>!carryDaily.includes(row)),...direct],bought,between,carryDaily};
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

  FC.realizationQuote={collect,collectForActivities,ledParts,gasReplacesCabinet,cleanerUnits,filmConsumption,procurementLines};
})();
