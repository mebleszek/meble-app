(function(FC){
  'use strict';
  const uid=()=>FC.utils.uid();
  const mm=cm=>Math.round(cm*10);
  const decor=row=>String(row?.symbol||'').trim().toUpperCase().replace(/\s+(600|650|900|920|1200|1300)(?:X\d+)?$/,'');
  const brand=row=>String(row?.manufacturer||'').trim().toUpperCase();
  function profileTop(list,rule){
    if(!rule)return;
    const valid=m=>m.materialType==='blat'&&m.sheetWidthMm>0&&m.sheetHeightMm>0&&m.thicknessMm>0&&m.status!=='inactive';
    const available=list.filter(valid),exact=available.find(m=>m.id===rule.top);
    if(exact)return exact;
    // Old starter IDs predate private supplier lists. Never match by a substring of the name.
    const expected={m_worktop_d4225_ov:['SWISS KRONO','D4225 OV',38],m_worktop_f800_st9:['EGGER','F800 ST9',38],m_kitchen_hpl:['EGGER','F311 ST87',12]}[rule.top];
    const fallback=FC.programDefaults?.getGeneralDefaults?.()?.countertopMaterialId;
    const pref=available.find(m=>m.id===fallback);
    if(pref&&(!expected||pref.thicknessMm===expected[2]))return pref;
    if(!expected)return;
    return available.filter(m=>brand(m)===expected[0]&&decor(m)===expected[1]&&m.thicknessMm===expected[2]&&m.sheetHeightMm>=600)
      .sort((a,b)=>a.sheetHeightMm-b.sheetHeightMm)[0];
  }
  function fitWindow(ctx,s,top){
    let needed=0,longest=0;
    for(const row of s.sections){
      let required=row.depth;
      longest=Math.max(longest,row.length+(row.joinAllowance||0));
      const openings=(ctx.entry.drawing.obstacles||[]).filter(o=>o.kind==='window'&&o.wallId===row.wallId&&o.detail?.intoWindow&&
        o.along<row.along+row.length&&o.along+o.width>row.along);
      if(openings.length)row.windowReturns=[];
      for(const o of openings.sort((a,b)=>a.along-b.along)){
        if(ctx.standard==='economy'){ctx.entry.notes.push('Prosty blat bez wejścia we wnękę okna.');continue;}
        const d=o.detail,level=row.elevation+row.height;
        const size=FC.surveyMath.windowDepth(o,row.depth);
        if(!size.complete||!d.recessL||!d.recessR||[d.sillL,d.sillR,d.frameL,d.frameR,d.sashL,d.sashR].some(x=>x==null)){
          ctx.alerts.push('Okno · sprawdź obie głębokości, parapet, ramę i skrzydło.');ctx.review=true;
        }
        if(!size.complete||!d.recessL||!d.recessR)continue;
        if(Math.min(d.frameL??Infinity,d.frameR??Infinity,d.sashL??Infinity,d.sashR??Infinity)<=level){
          ctx.invalid='Blat koliduje z ramą lub skrzydłem.';continue;
        }
        if(Math.max(d.sillL||0,d.sillR||0)>level&&!d.removeSill){
          ctx.alerts.push('Parapet wyżej niż blat · ustal demontaż lub wysokość zabudowy.');ctx.review=true;
        }
        const start=Math.floor(Math.max(o.along,row.along)),end=Math.ceil(Math.min(o.along+o.width,row.along+row.length));
        if(start!==o.along||end!==o.along+o.width){ctx.invalid='Odcinek blatu nie obejmuje całej wnęki okna.';continue;}
        row.windowReturns.push({obstacleId:o.id,along:start-row.along,width:end-start,left:d.recessL,right:d.recessR});
        required=Math.max(required,size.required);
        ctx.entry.notes.push('Blat we wnęce · min. '+size.required+' mm z zapasem. '+FC.surveyMath.windowCheck(o,level));
      }
      needed=Math.max(needed,required);
    }
    const fits=m=>m.sheetHeightMm>=needed&&m.sheetWidthMm>=longest;
    if(fits(top))return top;
    const wider=ctx.materials.filter(m=>m.materialType==='blat'&&m.status!=='inactive'&&m.thicknessMm===top.thicknessMm&&
      brand(m)===brand(top)&&decor(top)&&decor(m)===decor(top)&&fits(m)).sort((a,b)=>a.sheetHeightMm-b.sheetHeightMm)[0];
    if(!wider)ctx.invalid='Brak pasującego blatu '+top.name+' · wymagane '+longest+' × '+needed+' mm.';
    else ctx.entry.notes.push('Dobór formatu · '+wider.name+' · '+wider.sheetHeightMm+' mm.');
    return wider||top;
  }
  function plan(settings,options,auto,generate,alternative){
    const out={},cache=options.cache||new Map(),templates=options.templates||new Map();
    const materials=settings.materials||FC.kitchenSettings.materials();
    for(const key of settings.standard==='compare'?FC.kitchenSettings.types:[settings.standard]){
      const rule=settings.rules[settings.sameLayout?'standard':key];
      const width=auto&&!options.dishwasher?rule?.dishwasher:0;
      const use=k=>settings.chosen.includes(k)||rule?.[k]&&!settings.excluded.includes(k);
      const top=profileTop(materials,settings.rules[key]);
      const thickness=top?.thicknessMm;
      const cargo=!!use('cargo'),pantry=!!use('pantry'),signature=[width,cargo,pantry,rule?.drawers==='axis_pro',thickness,rule?.upper==='standard'].join('/');
      if(!cache.has(signature)){
        const opts={...options,templates,materials,thickness,reserveSide:!!rule&&rule.upper!=='standard',shortlist:6,cargo,pantry,axis:rule?.drawers==='axis_pro',...(width?{dishwasher:{width}}:{})};
        let proposals=generate(opts);
        if(!proposals.length&&pantry)proposals=generate({...opts,pantry:false});
        if(!proposals.length&&cargo)proposals=generate({...opts,pantry:false,cargo:false});
        if(!proposals.length&&alternative&&options.walls.length===3){
          proposals=alternative(opts);
          if(!proposals.length&&pantry)proposals=alternative({...opts,pantry:false});
          if(!proposals.length&&cargo)proposals=alternative({...opts,pantry:false,cargo:false});
        }
        if(!proposals.length&&width===600){
          const slim={...opts,dishwasher:{width:450},pantry:false,cargo:false};
          proposals=generate(slim);
          if(!proposals.length&&alternative&&options.walls.length===3)proposals=alternative(slim);
          for(const row of proposals)row.notes.push('Brak miejsca na 60 cm · dobrano zmywarkę 45 cm.');
        }
        cache.set(signature,proposals);
      }
      out[key]=cache.get(signature);
    }
    return out;
  }

  function division(floor,ceiling,width,lift){
    const available=ceiling-30-floor;
    const start=Math.max(2000,floor+Math.ceil(available/2),ceiling-30-550);
    const flap=lift||width>=1.5*(ceiling-10-start);
    const split=Math.max(start,ceiling-(flap?10:30)-550);
    const height=ceiling-(flap?10:30)-split;
    return height>=300&&split-floor>=300?{split,height,flap}:null;
  }
  function sizeUppers({entry,room,roomId,upper,uppers,high,place,wall,features,done,fits,alerts}){
    for(const c of uppers){
      const p=place(c),ceiling=wall(c).height,free=ceiling-p.elevation;
      const old=structuredClone(c);
      c.depth=36;
      const split=upper==='double'&&division(p.elevation,ceiling,mm(c.width),features.has('lift'));
      if(upper==='standard')c.height=Math.min(720,free)/10;
      else c.height=(free-(upper==='fascia'?100:30))/10;
      if(c.height<30||!fits(c)){Object.assign(c,old);alerts.push('Zabudowę do sufitu ogranicza przeszkoda.');continue;}
      c.details.kitchen={tier:1,topExtension:['double','ceiling'].includes(upper)?20:0};
      if(!split){
        if(upper==='double')alerts.push('Przy tej wysokości pozostaje jeden rząd szafek.');
        continue;
      }
      const top={...structuredClone(c),id:uid(),height:split.height/10};
      const tower=entry.cabinets.find(x=>place(x)?.wallId===p.wallId&&(x.type==='stojąca'&&x.height>150||x.type==='moduł'&&x.subType==='piekarnikowa'));
      top.depth=tower?(mm(tower.depth)+place(tower).inset)/10:51;
      if(split.flap&&c.subType==='standardowa'){
        const candidate=structuredClone(top);
        FC.cabinetFronts.applySubTypeRules(roomId,candidate,'uchylne');
        Object.assign(candidate,{frontCount:1,height:top.height,depth:top.depth});
        Object.assign(candidate.details,{flapVendor:'blum',flapKind:'HK_top'});
        if(FC.cabinetFronts.validateAventosForDraft(room,candidate)?.ok)Object.assign(top,candidate);
      }
      const flap=top.subType==='uchylne';
      top.height=(ceiling-(flap?10:30)-split.split)/10;
      if(top.height<30)continue;
      top.details.kitchen={tier:2,topExtension:flap?0:20};
      const pos={...p,cabinetId:top.id,elevation:split.split};
      const h=c.height;c.height=(split.split-p.elevation)/10;
      entry.cabinets.push(top);entry.drawing.placements.push(pos);
      if(!fits(top))top.depth=36;
      if(!fits(top)||!fits(c)){
        c.height=h;entry.cabinets.pop();entry.drawing.placements.pop();
        alerts.push('Kolizja nadstawki · pozostawiono jeden rząd.');continue;
      }
      if(flap)done.add('lift');
      c.details.kitchen.topExtension=0;
      entry.added.push(pos);high.push(top);
    }
  }

  function storage({rule,standard,features,done,entry,roomId},free){
    const inner={drawerBottomColor:'white',insideMode:'szuflady_wew',innerDrawerType:'systemowe',innerDrawerBrand:rule.drawers==='axis_pro'?'gtv':'blum',innerDrawerModel:rule.drawers,shelves:0};
    const pantry=entry.cabinets.find(c=>c.details.kitchen?.pantry);
    if(pantry){
      if(free.includes(pantry))free.splice(free.indexOf(pantry),1);done.add('pantry');
      const spec=FC.cabinetDrawerRequirements.canonicalSystemTechnical(roomId,
        {system:inner.innerDrawerType,brand:inner.innerDrawerBrand,model:inner.innerDrawerModel,usage:'wewnętrzna'});
      const supported=FC.hardwareDrawerCatalog.allSpecs().some(s=>s.complete&&s.productKind==='system'&&
        s.usage===spec.usage&&s.family===spec.drawerSystemKey);
      if(supported)Object.assign(pantry.details,inner,{innerDrawerCount:4});
      else{
        Object.assign(pantry.details,{insideMode:'polki',shelves:4,innerDrawerType:'brak',innerDrawerCount:0});
        entry.notes.push('Słupek spiżarniany · 4 półki. W katalogu brakuje szuflad wewnętrznych dla wybranego systemu.');
      }
      if(features.has('pantryLed')){
        pantry.details.cabinetLed={left:true,supply:true,switch:'front',partitions:[],traverse:0};
        done.add('pantryLed');
      }
    }
    if(!features.has('cargo')||standard!=='comfort')return;
    const c=free.filter(c=>c.width>=30&&c.width<=45).sort((a,b)=>a.width-b.width)[0];
    if(!c)return;
    free.splice(free.indexOf(c),1);
    c.frontCount=1;Object.assign(c.details,inner,{innerDrawerCount:2,kitchen:{channel:true}});
    done.add('cargo');
  }

  function addCutlery({entry,room,done,alerts}){
    let narrower;
    for(const c of entry.cabinets){
      if(c.subType!=='szuflady'||c.details.kitchen?.channel)continue;
      const tray=FC.hardwareCatalogSeeds.cutleryForWidth(c.width);
      if(!tray)continue;
      const back=FC.cabinetCutlist.backGeometry(c,room);
      const front=FC.cabinetCutlist.resolveDrawerFrontGeometry(c,room).panels?.[0];
      if(!back.ok||!front)continue;
      const family=FC.cabinetDrawerRequirements.getDrawerRequirements(room,c)[0]?.technical?.drawerSystemKey;
      const target=FC.hardwareDrawerCatalog.physicalTarget({family,availableDepthMm:back.usableDepthMm,
        heightLimitMm:front.heightMm-FC.cabinetDrawerSelection.FRONT_ALLOWANCE_MM});
      if(![450,500].includes(target?.lengthMm))continue;
      if(tray.width!==mm(c.width)){narrower??={c,tray};continue;}
      c.details.kitchen.cutlery=true;done.add('cutlery');return;
    }
    if(narrower){
      const {c,tray}=narrower;
      c.details.kitchen.cutlery=true;done.add('cutlery');
      alerts.push('Wkład PRO '+tray.width+' mm w szafce '+mm(c.width)+' mm. Sprawdź luz po bokach.');
    }else alerts.push('Pominięto wkład PRO. Sprawdź szerokość szafki i prowadnice 450 lub 500 mm.');
  }
  function equip(ctx){
    const {entry,room,rule,rules,features,standard,done,place,alerts}=ctx;
    const premium=standard==='premium',higher=premium||standard==='comfort';
    const list=ctx.materials||FC.kitchenSettings.materials();ctx.materials=list;
    const material=k=>k==='top'?profileTop(list,rule):list.find(r=>r.id===rule[k]);
    const front=material('front'),body=material('body'),top=material('top'),back=material('back');
    ctx.missing=['body','front','top','back','panel'].filter(k=>rule[k]!=='none'&&!material(k)).map(k=>'Materiał '+rule[k]);
    const model={drawerBottomColor:'white',drawerSystem:'systemowe',drawerBrand:rule.drawers==='axis_pro'?'gtv':'blum',drawerModel:rule.drawers};
    const open={uz:'nakładany UZ-819 GTV',hexa:'krawędziowy HEXA GTV',mill:'korytkowy',push:'TIP-ON'};
    for(const c of entry.cabinets){
      const d=c.details,k=d.kitchen??={},upper=c.type==='wisząca';
      if(body)c.bodyColor=body.name;
      if(front){c.frontColor=front.name;c.frontMaterial=front.materialType;}
      if(back&&c.backMaterial!=='Brak')c.backMaterial=back.name;
      c.bodyPcvMode=higher?'front':'body';
      k.hinges=standard==='economy'?'gtv':standard==='standard'?'mixed':'soft';
      if(['standardowa','okap','ociekarka'].includes(c.subType)&&!k.channel)c.frontCount=mm(c.width)>rules.doorWidth?2:1;
      if(c.subType!=='lodowkowa'||d.fridgeOption==='zabudowa')
        c.openingSystem=k.tier===2&&c.subType!=='rogowa_slepa'?'TIP-ON':upper&&standard!=='economy'?'podchwyt':open[rule.opening];
      if(c.height>150&&rule.opening==='hexa'&&!upper&&!(c.subType==='lodowkowa'&&d.fridgeOption!=='zabudowa'))(entry.drawing.handleLayouts??={})[c.id]={orientation:'vertical'};
      if(c.subType==='zlewowa'&&higher&&features.has('sorter')){
        d.sinkFront='szuflada';d.sinkExtra='brak';c.frontCount=1;d.shelves=0;
        if(features.has('servo')){k.servo=true;done.add('servo');}
      }
      if(['szuflady','piekarnikowa'].includes(c.subType)||d.sinkFront==='szuflada')Object.assign(d,model);
      if(c.subType==='szuflady'||c.subType==='piekarnikowa'){
        const height=FC.cabinetCutlist.bodyHeightCm(c,room)*10;
        const minimum=(rule.drawers==='axis_pro'?115:rule.drawers==='tandembox_antaro'?82:rule.drawers==='merivobox'?84:80)+40;
        if(c.subType==='szuflady'&&height-581<minimum){
          d.drawerLayout='3_equal';entry.notes.push('Niski korpus · trzy równe fronty dla wybranych prowadnic.');
        }
        if(c.subType==='piekarnikowa'&&height-mm(d.ovenHeight||60)<minimum)d.ovenOption='klapka_dol';
        if(c.type==='stojąca'&&c.subType==='piekarnikowa'&&top?.thicknessMm===12&&entry.locations.hob?.cabinetId===c.id){
          d.hplOvenFillerMm=35;
          d.ovenOption='klapka_dol';
        }
      }
      if(d.layoutExtra?.item==='hw_simal_f1_optiwhite'){
        c.backMaterial='18 mm pod kolor korpusu';d.backPosition='internal';d.shelves=Math.max(1,Math.floor(c.height/32));k.glassShelves=premium;
        c.openingSystem='TIP-ON';
        if(premium&&features.has('led'))d.cabinetLed={left:true,supply:true,switch:'toggle',partitions:[],traverse:0};
      }
      k.mill=rule.opening==='mill'&&c.openingSystem==='korytkowy';
      k.straight=premium&&c.subType==='standardowa'&&!k.channel;
    }
    if(features.has('cutlery'))addCutlery(ctx);
    const finish=front?.materialType==='laminat'?front:list.find(m=>m.id==='m_kitchen_cash')||body;
    const details=[body?.name,front?.name,top?.name,FC.kitchenSettings.systems[rule.drawers]].filter(Boolean);
    entry.notes.push('Korpus / front / blat / szuflady · '+details.join(' / '));
    if(entry.locations.dishwasher){
      const dw=[...room.cabinets,...entry.cabinets].find(c=>c.id===entry.locations.dishwasher.cabinetId);
      if(dw)entry.notes.push('Zmywarka '+dw.width+' cm');
    }
    if(finish)surfaces(ctx,finish,top,material('panel'));
    if(ctx.missing.length)alerts.push('Sprawdź pozycje w cenniku materiałów.');
  }
  function backsplashes(ctx,tops,panel,fit,add){
    const {entry,room,walls}=ctx,draw=entry.drawing,S=FC.drawingSurfaces,G=FC.drawingGeometry;
    const thickness=panel.thicknessMm,appliances=entry.cabinets.filter(c=>c.type==='wisząca'&&c.details.kitchen?.tier!==2);
    const panels=draw.surfaces.filter(s=>s.kind==='led'&&S.horizontal(s)).flatMap(s=>s.sections);
    const note=msg=>{if(!ctx.alerts.includes(msg))ctx.alerts.push(msg);};
    for(const r of tops){
      const elevation=r.elevation+r.height,wallId=r.wallId;
      const i=walls.findIndex(w=>w.id===wallId),wall=walls[i],before=walls[i-1],after=walls[i+1];
      let start=r.along,end=r.along+r.length;
      // Butt the two wall boards together at a right-angle worktop joint.
      const square=w=>w&&Math.abs(G.guide(w).dx*G.guide(wall).dx+G.guide(w).dy*G.guide(wall).dy)<1e-6;
      for(const q of tops){
        if(q.elevation+q.height!==elevation)continue;
        if(q.wallId===before?.id&&square(before)&&q.along+q.length===before.length&&start===q.depth)start=thickness;
        if(q.wallId===after?.id&&square(after)&&q.along===0&&wall.length-end===q.depth)end=wall.length-thickness;
      }
      const above=appliances.flatMap(c=>{
        const p=ctx.place(c),right=p.along+mm(c.width);
        if(p.wallId!==wallId||p.along>=end||right<=start||p.elevation<=elevation)return [];
        const board=panels.find(t=>t.cabinetIds.includes(c.id));
        return [{left:p.along,right,top:board?.elevation??p.elevation}];
      });
      const base=above.length?Math.min(...above.map(t=>t.top)):Math.min(wall.height,elevation+(mm(room.settings?.gapHeight)||600));
      const obstacles=(draw.obstacles||[]).filter(o=>o.wallId===wallId);
      const holes=obstacles.filter(o=>!G.isConnection(o)&&o.along<end&&o.along+o.width>start&&o.elevation+o.height>elevation);
      const points=[...new Set([start,end,...above.flatMap(a=>[a.left,a.right]),...holes.flatMap(o=>[o.along,o.along+o.width])])]
        .filter(x=>x>=start&&x<=end).sort((a,b)=>a-b);
      const sections=[];
      for(let j=1;j<points.length;j++){
        const along=points[j-1],right=points[j];
        const here=above.filter(t=>t.left<right&&t.right>along);
        let top=here.length?Math.min(...here.map(t=>t.top)):base;
        for(const o of holes)if(o.along<right&&o.along+o.width>along&&o.elevation<top){
          if(o.kind==='window')note('Panel przy oknie · potwierdź wymiar do parapetu i otwieranie skrzydła.');
          top=o.elevation;
        }
        if(top<=elevation)continue;
        const prior=sections.at(-1),height=top-elevation;
        if(prior&&prior.height===height&&prior.along+prior.length===along)prior.length+=right-along;
        else sections.push({wallId,along,length:right-along,elevation,height,inset:0,depth:thickness});
      }
      for(const section of sections){
        const limit=panel.sheetHeightMm;
        let bottom=elevation,remaining=section.height;
        while(remaining>0){
          // Do not turn a 655 mm apron into a 650 mm sheet and a 5 mm strip.
          const height=limit>100&&remaining>limit?Math.min(limit,remaining-100):remaining;
          if(height<remaining)note('Wysokość panelu przekracza format płyty · sprawdź miejsce łączenia pasów.');
          const sockets=obstacles.filter(o=>o.kind==='socket'&&o.along>=section.along&&o.along<section.along+section.length&&
            o.elevation>=bottom&&o.elevation<bottom+height).length;
          add('wall',{...section,elevation:bottom,height},panel.id,{glued:true,sockets,kitchenFit:fit});
          bottom+=height;remaining-=height;
        }
      }
    }
  }

  function surfaces(ctx,finish,top,panel){
    const {entry,place,wall,room,features,done,standard}=ctx;
    const existing=new Set(room.drawing2d?.surfaces?.map(s=>s.id)),draw=entry.drawing;
    const base=draw.surfaces.filter(s=>!existing.has(s.id));
    const cabinets=entry.cabinets.filter(c=>c.type==='wisząca');
    const uppers=cabinets.filter(c=>c.details.kitchen?.tier!==2);
    const profilePosition=['middle','back'].includes(ctx.profilePosition)?ctx.profilePosition:'front';
    const economy=standard==='economy',premium=standard==='premium';
    const fit=ctx.fit&&ctx.fit!=='auto'?ctx.fit:standard==='standard'?'straight':premium?'precise':'comfort';
    // Split only at a support where possible. Do not send a 3.2 m lamina to a 2.8 m sheet.
    function segments(section,material,kind){
      const limit=Math.max(100,Number(material?.sheetWidthMm||2800)-60);
      let {along,length}=section;const parts=[];
      while(length>limit){
        const half=along+Math.floor(length/2);
        const supports=kind==='led'?uppers.map(place).filter(p=>p.elevation===section.elevation+section.height):draw.placements;
        const x=supports.filter(p=>p.wallId===section.wallId&&p.along>along+100&&p.along<=along+limit&&p.along<along+length-100)
          .sort((a,b)=>Math.abs(a.along-half)-Math.abs(b.along-half))[0]?.along||Math.min(along+limit,half);
        parts.push({...section,along,length:x-along});
        length-=x-along;along=x;
      }
      parts.push({...section,along,length});return parts;
    }
    const add=(kind,section,materialId,work={},more={})=>{
      if(section.height<=0||section.length<=0)return;
      const parts=segments({cabinetIds:[],...section},kind==='wall'?panel:finish,kind);
      if(kind==='led'){
        // Keep each cut independent. Only bind whole supports, never duplicate a cabinet across cuts.
        let connected=false;
        for(const row of parts){
          row.cabinetIds=uppers.filter(c=>{
            const p=place(c);
            return p.wallId===row.wallId&&p.elevation===row.elevation+row.height&&p.along>=row.along&&
              p.along+mm(c.width)<=row.along+row.length;
          }).map(c=>c.id);
          const current={...room,cabinets:entry.cabinets,drawing2d:draw};
          const surface={id:uid(),kind,materialId,sections:FC.drawingSurfaces.withOffsets(kind,current,[row],more.plane),work,...more};
          const lit=work.lighting.enabled&&FC.rackPanels?.project(surface,current)?.lights.length!==0;
          if(!lit||connected)surface.work={...work,lighting:{enabled:lit,supply:false,switch:'none'}};
          if(lit)connected=true;
          draw.surfaces.push(surface);
        }
        return connected;
      }else if(kind==='wall'&&work.sockets&&parts.length>1){
        for(const row of parts){
          const sockets=draw.obstacles.filter(o=>o.kind==='socket'&&o.wallId===row.wallId&&o.along>=row.along&&o.along<row.along+row.length&&o.elevation>=row.elevation&&o.elevation<row.elevation+row.height).length;
          draw.surfaces.push({id:uid(),kind,materialId,sections:[row],work:{...work,sockets}});
        }
      }else draw.surfaces.push({id:uid(),kind,materialId,sections:parts,work,...more});
    };
    for(const s of base){
      if(s.kind==='countertop'){
        if(!top)continue;
        for(const row of s.sections)row.height=top.thicknessMm;
        const fixtures=s.sections.flatMap(row=>Object.keys(row.fixtures||{}));
        const sinks=fixtures.filter(kind=>kind==='sink').length;
        const hobs=fixtures.filter(kind=>kind==='hob').length;
        const gas=fixtures.filter(kind=>kind==='gas-hob').length;
        const hpl=top.thicknessMm===12;
        s.work={...s.work,sinks,hobMounts:hobs,gasHobMounts:gas,
          sinkCuts:hpl?0:sinks,hobCuts:hpl?0:hobs+gas,...(hpl?{kitchenHpl:true}:{})};
      }else if(s.kind==='plinth'){s.materialId=finish.id;s.work={kitchenSeal:true};s.sections=s.sections.flatMap(r=>segments(r,finish));}
      else if(s.kind==='side-filler')draw.surfaces.splice(draw.surfaces.indexOf(s),1);
      else if(s.kind==='filler'){s.materialId=finish.id;s.work={kitchenFit:'corner'};}
    }
    FC.kitchenPlanner?.finishes(ctx,finish,add,fit);
    const counters=base.filter(s=>s.kind==='countertop');
    if(top)for(const s of counters)s.materialId=fitWindow(ctx,s,top).id;
    const byPosition=(a,b)=>place(a).wallId-place(b).wallId||place(a).along-place(b).along;
    // Fronts with a finger pull use a shallower board than glass fronts. Keep one straight groove axis.
    const S=FC.drawingSurfaces,lines=new Map();
    for(const c of uppers){
      const p=place(c),key=p.wallId+'/'+p.elevation;
      const line=lines.get(key)||{front:Infinity,rear:0};
      line.front=Math.min(line.front,p.inset+S.panelDepth(c,mm(c.depth)));
      line.rear=Math.max(line.rear,p.inset);lines.set(key,line);
    }
    function groove(row){
      const line=lines.get(row.wallId+'/'+(row.elevation+row.height)),work={profilePosition};
      const offset=S.profile({depth:line.front-line.rear},work).start;
      const profileOffset=Math.round(row.inset+row.depth-line.front+offset);
      return profileOffset===S.profile(row,work).start?work:{profilePosition:'custom',profileOffset};
    }
    const runs=[],fascias=[];
    for(const c of cabinets.sort(byPosition)){
      const p=place(c),height=mm(c.height),depth=mm(c.depth),k=c.details.kitchen;
      const gap=wall(c).height-p.elevation-height;
      if(!economy&&[30,100].includes(gap)&&k.tier){
        const prior=fascias.at(-1),inset=Math.max(0,p.inset+depth-18);
        if(prior&&prior.wallId===p.wallId&&prior.inset===inset&&prior.along+prior.length===p.along&&prior.height===gap-3)
          prior.length+=mm(c.width);
        else fascias.push({wallId:p.wallId,along:p.along,length:mm(c.width),height:gap-3,
          elevation:p.elevation+height,inset,depth:18});
      }
      if(k.tier===2||economy&&!features.has('led'))continue;
      const elevation=p.elevation-18,d=S.panelDepth(c,depth);
      const section={wallId:p.wallId,along:p.along,length:mm(c.width),elevation,height:18,depth:d,inset:p.inset,cutAllowance:{near:18}};
      const profile=groove(section);
      let lit=features.has('led');
      if(lit&&!S.profile(section,profile).fits){
        lit=false;ctx.alerts.push('Przerwa w LED · głębokości paneli nie pozwalają na wspólny prosty frez.');
      }
      if(c.subType==='okap'){
        const cut=S.hoodSeat(c,p);
        if(cut.drawer&&(!lit||profilePosition!=='back'||S.profileConflict(section,profile,cut))){
          if(lit)ctx.alerts.push('Okap wysuwany · przerwa w LED. Przejście możliwe tylko z tyłu, jeśli pozwala głębokość.');
          continue;
        }
        if(!cut.drawer&&cut.inset+cut.depth>p.inset+d){
          ctx.alerts.push('Za głęboki okap · dopasuj panel podszafkowy do wymiarów urządzenia.');
          continue;
        }
        if(lit&&S.profileConflict(section,profile,cut)){
          lit=false;ctx.alerts.push('Przerwa w LED przy okapie · profil nie mieści się w wybranej linii.');
        }
        entry.notes.push('Wycięcie panelu pod okap · potwierdź według szablonu urządzenia.');
      }
      k.bottomExtension=S.panelExtension(draw,p,mm(c.width),c);
      const prior=runs.at(-1),row=prior?.row;
      if(row&&prior.lit===lit&&row.wallId===p.wallId&&row.along+row.length===p.along&&row.elevation===elevation&&row.depth===d&&row.inset===p.inset)
        row.length+=mm(c.width);
      else runs.push({row:section,lit,profile});
    }
    for(const row of fascias)add('top-filler',row,finish.id);
    let supplied=false;
    for(const {row,lit,profile} of runs){
      const supply=lit&&!supplied;
      const connected=add('led',row,finish.id,{...(lit?profile:{profilePosition}),kitchenFit:fit,lighting:{enabled:lit,supply,switch:supply?(premium?'integrated':'toggle'):'none'}},{plane:'horizontal'});
      if(connected){done.add('led');supplied=true;}
    }
    if(panel)backsplashes(ctx,counters.flatMap(s=>s.sections),panel,fit,add);
  }
  FC.kitchenStandards={profileTop,plan,division,sizeUppers,storage,equip};
})(window.FC);
