(function(FC){
  'use strict';
  const mm=c=>Math.round(c*10);
  // Complete tall runs without extending the oven cavity or supporting a cabinet on an appliance.
  function towers(ctx){
    const {entry,upper,upperWalls,place,wall,high,fits,roomId,alerts}=ctx;
    if(!['double','ceiling','fascia'].includes(upper))return;
    const gap=upper==='fascia'?100:30;
    for(const c of entry.cabinets.slice()){
      const p=place(c);
      if(!p||!upperWalls.includes(p.wallId))continue;
      const fridge=c.subType==='lodowkowa',oven=c.subType==='piekarnikowa'&&c.type==='moduł';
      const hood=c.subType==='okap';
      if(!fridge&&!oven&&!hood&&!c.details.kitchen?.pantry)continue;
      const top=wall(c).height-gap;
      if(hood){
        // Match the horizontal joint of nearby upper cabinets without covering the hood duct.
        const neighbor=upper==='double'&&high.find(u=>place(u).wallId===p.wallId&&u.details.kitchen?.tier===2);
        const split=neighbor&&place(neighbor).elevation;
        const old=c.height;
        if(top-p.elevation>=300&&top-p.elevation<=1100){
          c.height=(top-p.elevation)/10;
          if(!fits(c))c.height=old;
          else {c.details.kitchen={tier:1,topExtension:gap===30?20:0};high.push(c);}
        }
        if(split&&split-p.elevation>=300&&top-split>=300&&top-split<=550&&high.includes(c)){
          const cap=structuredClone(neighbor);
          Object.assign(cap,{id:FC.utils.uid(),width:c.width,height:(top-split)/10,subType:'standardowa',frontCount:1,
            details:{shelves:0,kitchen:{tier:2,topExtension:20}}});
          const pos={...p,cabinetId:cap.id,elevation:split};
          const before=c.height;
          c.height=(split-p.elevation)/10;
          entry.cabinets.push(cap);entry.drawing.placements.push(pos);
          if(fits(cap)){entry.added.push(pos);high.push(cap);c.details.kitchen.topExtension=0;}
          else{entry.cabinets.pop();entry.drawing.placements.pop();c.height=before;}
        }
        alerts.push('Okap · sprawdź kanał i dostęp do wentylacji.');
        continue;
      }
      if(ctx.omitCaps)continue;
      const clearance=fridge&&c.details.fridgeOption!=='zabudowa'?50:0;
      const bottom=p.elevation+mm(c.height)+clearance;
      if(clearance)alerts.push('Nad lodówką zaplanowano 50 mm luzu. Sprawdź instrukcję i odprowadzenie powietrza.');
      const h=top-bottom;
      if(h<300||h>550||bottom<2000)continue;
      const cap=ctx.templates?.has('wisząca')?structuredClone(ctx.templates.get('wisząca')):FC.cabinetModalDraft.buildFreshDraft(roomId,'wisząca');
      Object.assign(cap,{id:FC.utils.uid(),width:c.width,height:h/10,depth:(p.inset+mm(c.depth))/10,
        subType:'standardowa',frontCount:1,details:{shelves:0,kitchen:{tier:2,topExtension:gap===30?20:0}}});
      const pos={...p,cabinetId:cap.id,inset:0,elevation:bottom};
      if(clearance){
        // Bridge the lateral ventilation gap above the appliance, keeping the appliance itself free.
        const end=p.along+mm(c.width);
        for(const other of high){
          const q=place(other);
          if(q.wallId!==p.wallId||q.elevation+mm(other.height)!==top)continue;
          const left=p.along-q.along-mm(other.width),right=q.along-end;
          if(left>0&&left<=60){pos.along-=left;cap.width+=left/10;break;}
          if(right>0&&right<=60){cap.width+=right/10;break;}
        }
      }
      entry.cabinets.push(cap);entry.drawing.placements.push(pos);
      if(!fits(cap)){entry.cabinets.pop();entry.drawing.placements.pop();alerts.push('Nadstawka pominięta z powodu przeszkody.');continue;}
      entry.added.push(pos);high.push(cap);
    }
  }

  function finishes(ctx,material,add,fit){
    const {entry,wall,place,standard,room,obstacles,walls}=ctx;
    const draw=entry.drawing,G=FC.drawingGeometry,S=FC.drawingSurfaces;
    const all=FC.drawingCanvas.itemsForRoom(FC.layoutOptions.fullRoom(room,entry),walls);
    const old=new Set((room.drawing2d.surfaces||[]).map(s=>s.id));
    const tops=draw.surfaces.filter(s=>s.kind==='countertop'&&!old.has(s.id)).flatMap(s=>s.sections);
    const legs=mm(room.settings?.legHeight??10);
    const alert=msg=>{if(!ctx.alerts.includes(msg))ctx.alerts.push(msg);};
    const surfaceSpan=(s,r)=>s.kind==='closing-side'||r.returnSide?r.depth:r.length;
    const blocked=(w,row,span,depth)=>{
      const dim={span,depth,height:row.height},pos={...row,cabinetId:'end-panel',rotation:0};
      const box=G.planBox(w,pos,dim);
      return all.some(it=>G.bottom(it.p,it.dimensions)<row.elevation+row.height&&
        it.p.elevation+it.dimensions.height>row.elevation&&(it.shape?.boxes||[it.box]).some(b=>G.overlapBox(box,b)))||
        G.warnings([{p:pos,wall:w,dimensions:dim,box}],obstacles).has(pos.cabinetId)||
        draw.surfaces.some(s=>s.sections.some(r=>{
          if(r.elevation>=row.elevation+row.height||r.elevation+r.height<=row.elevation)return false;
          const across=s.kind==='closing-side'||r.returnSide;
          return S.pieces(s,r).some(q=>{
            const support=walls.find(t=>t.id===q.wallId);
            return support&&G.overlapBox(box,G.planBox(support,q,{span:surfaceSpan(s,q),depth:across?q.length:q.depth}));
          });
        }));
    };
    const byWall=(support,x,inset)=>{
      const edge=G.toPlan(support,x,inset);
      return walls.some(w=>{
        if(w===support)return false;
        const point=G.fromPlan(w,edge);
        return point.along>=-1&&point.along<=w.length+1&&Math.abs(point.inset)<1;
      });
    };
    // Extend only newly generated tops. Fixtures and recesses stay fixed in wall coordinates.
    function cover(top,left,amount,w){
      if(!top||!amount)return true;
      const along=left?top.along-amount:top.along+top.length;
      if(blocked(w,{...top,along},amount,top.depth))return false;
      if(left){
        top.along-=amount;
        for(const cut of [...Object.values(top.fixtures||{}),...(top.windowReturns||[])])cut.along+=amount;
        if(top.offsets)top.offsets.along-=amount;
      }
      top.length+=amount;
      if(top.offsets)top.offsets.length+=amount;
      return true;
    }
    for(const c of entry.cabinets){
      const fridge=c.subType==='lodowkowa',upper=c.type==='wisząca',washer=c.subType==='zmywarkowa';
      const tower=c.type==='moduł'&&c.subType==='piekarnikowa'||c.details.kitchen?.pantry||fridge&&c.details.fridgeOption==='zabudowa';
      const p=place(c),w=wall(c),x=p.along,end=x+mm(c.width),front=p.inset+mm(c.depth);
      const top=tops.find(t=>t.cabinetIds.includes(c.id));
      if(!tower&&!upper&&!top)continue;
      if(tower&&legs>0)add('plinth',{wallId:w.id,along:x,length:mm(c.width),height:legs,depth:18,elevation:0,
        inset:S.plinthInset(front)},material.id,{kitchenSeal:true});
      const low=upper?p.elevation:washer?0:legs,high=p.elevation+mm(c.height);
      if(high<=low)continue;
      for(const left of [true,false]){
        const edge=left?x:end,at=left?x-18:end,gap=left?x:w.length-end;
        const against=gap<=100&&byWall(w,left?0:w.length,front);
        if(against&&gap===0)continue;
        // Never consume the freestanding appliance allowance with a decorative side.
        if(!washer&&all.some(it=>it.p.wallId===w.id&&it.cabinet.details?.fridgeOption==='wolnostojaca'&&
          it.p.elevation+it.dimensions.height>low&&Math.abs(edge-(it.p.along+(left?it.dimensions.span:0)))<38))continue;
        if(all.some(it=>it.p.wallId===w.id&&it.p.cabinetId!==c.id&&it.p.elevation<high&&
          it.p.elevation+it.dimensions.height>low&&it.p.along+(left?it.dimensions.span:0)===edge))continue;
        if(gap<18){
          if(washer)alert('Zmywarka na końcu · sprawdź podparcie blatu. Brak 18 mm na bok.');
          else if(!against)alert('Widoczny koniec bez miejsca na bok 18 mm · potwierdź dekor korpusu.');
          continue;
        }
        const flush=top&&(left?top.along===x:top.along+top.length===end);
        const row={wallId:w.id,along:at,length:front+18,height:high-low,depth:18,elevation:low,inset:0};
        const corner=washer&&draw.surfaces.filter(s=>s.kind==='filler').flatMap(s=>s.sections)
          .find(q=>q.wallId===w.id&&q.along<=at&&q.along+q.length>=at+18);
        if(corner){
          const frontPlinth=draw.surfaces.filter(s=>s.kind==='plinth').flatMap(s=>s.sections)
            .find(q=>!q.returnSide&&q.wallId===w.id&&q.along<=at&&q.along+q.length>=at+18);
          row.length=Math.min(corner.inset,frontPlinth?.inset??corner.inset);
        }
        if(against&&!washer){
          const full=tower&&entry.cabinets.some(q=>q.details.kitchen?.tier===2&&place(q).wallId===w.id&&
            place(q).along===x&&q.width===c.width&&place(q).elevation===high);
          const filler=S.sideFiller({...row,along:left?0:end,length:gap,...(full?{elevation:0,height:w.height}:{})},front,{baseRight:left});
          const pieces=S.pieces({kind:'side-filler'},filler);
          if(pieces.some(part=>blocked(w,part,part.length,part.depth)))continue;
          if(flush&&!cover(top,left,gap,w))continue;
          if(full)add('side-filler',filler,material.id,filler.stripDepth?{kitchenSide:true}:{kitchenFit:fit});
          else{
            // A side-filler is floor-to-ceiling by contract. A shorter return is a face and its own support.
            if(!filler.stripDepth)add('filler',{...row,along:filler.along,inset:filler.inset,length:gap},material.id,{kitchenFit:fit});
            const base=pieces.at(-1);
            add('closing-side',{...row,along:base.along,inset:base.inset,length:base.depth},material.id,{kitchenSide:true});
          }
          continue;
        }
        if(row.length<=0||blocked(w,row,18,row.length)){
          if(washer)alert('Zmywarka · sprawdź podparcie blatu i dostęp do przyłączy.');
          continue;
        }
        if(standard==='economy'&&!washer){
          alert('Widoczny bok · potwierdź dekor korpusu w wersji budżetowej.');
          continue;
        }
        if(flush&&!cover(top,left,18,w)){
          alert('Sprawdź zakończenie blatu · przeszkoda nad bokiem.');
          continue;
        }
        const previous=draw.surfaces.find(s=>s.kind==='closing-side'&&s.work?.kitchenSide&&s.sections.length===1&&
          !old.has(s.id)&&s.sections[0].wallId===w.id&&s.sections[0].along===at&&s.sections[0].length===row.length&&
          s.sections[0].elevation+s.sections[0].height===low);
        if(previous&&previous.sections[0].height+row.height<=material.sheetWidthMm)previous.sections[0].height+=row.height;
        else add('closing-side',row,material.id,{kitchenSide:true});
      }
    }
    const plinths=draw.surfaces.filter(s=>s.kind==='plinth');
    const runs=plinths.flatMap(s=>s.sections).filter(r=>!r.returnSide);
    for(const s of plinths.filter(s=>!old.has(s.id)))for(const r of s.sections){
      if(r.returnSide||r.inset<=0)continue;
      const support=walls.find(w=>w.id===r.wallId);
      for(const left of [true,false]){
        const end=r.along+(left?0:r.length),outside=end+(left?-1:1);
        const boundary=G.toPlan(support,end,r.inset);
        if(walls.some(w=>{
          if(w===support)return false;
          const point=G.fromPlan(w,boundary);
          return point.along>=-1&&point.along<=w.length+1&&Math.abs(point.inset)<=18;
        }))continue;
        if(runs.some(q=>q!==r&&q.wallId===r.wallId&&q.along<=outside&&q.along+q.length>=outside))continue;
        if(all.some(({p,dimensions})=>p.wallId===r.wallId&&p.elevation<r.height&&p.along<=outside&&p.along+dimensions.span>=outside))continue;
        const item=all.find(({p,dimensions})=>p.wallId===r.wallId&&p.elevation<r.height&&
          Math.abs(p.along+(left?0:dimensions.span)-end)<=18);
        if(!item||['lodowkowa','zmywarkowa'].includes(item.cabinet.subType))continue;
        if(draw.surfaces.some(s=>s.kind==='side-filler'&&s.sections.some(q=>q.wallId===r.wallId&&
          q.elevation<=r.height&&q.along+(left?q.length:0)===end)))continue;
        const adjacent=G.planBox(support,{along:left?end-2:end,inset:0},{span:2,depth:r.inset});
        if(all.some(it=>it.wall.id!==r.wallId&&it.p.elevation<r.height&&
          (it.shape?.boxes||[it.box]).some(box=>G.overlapBox(adjacent,box))))continue;
        const margin=Math.floor(Math.min(42,(item.dimensions.span-64)/3));
        if(margin<18)continue;
        const along=item.p.along+(left?margin-18:item.dimensions.span-margin);
        if(plinths.some(other=>other.sections.some(q=>q.returnSide&&q.wallId===r.wallId&&q.along===along)))continue;
        add('plinth',{wallId:r.wallId,along,length:r.inset,inset:0,depth:18,height:r.height,elevation:0,returnSide:true},
          material.id,{kitchenSeal:true});
      }
    }
  }

  function validate(ctx){
    const {entry,room,walls,obstacles}=ctx;
    const G=FC.drawingGeometry,current=FC.layoutOptions.fullRoom(room,entry),drawing=entry.drawing;
    const items=FC.drawingCanvas.itemsForRoom(current,walls),warnings=G.warnings(items,obstacles);
    if(entry.added.some(p=>warnings.has(p.cabinetId)))return 'Kolizja po wyposażeniu szafek.';
    const surfaces=drawing.surfaces||[],existing=new Set(room.drawing2d.surfaces?.map(s=>s.id));
    const tops=surfaces.filter(s=>s.kind==='countertop');
    for(const surface of tops){
      if(existing.has(surface.id))continue;
      const issue=FC.drawingSurfaces.countertopWarnings(surface,walls,items,obstacles,surfaces)[0];
      if(issue)return issue;
    }
    const fixtures=tops.flatMap(s=>s.sections.flatMap(r=>Object.keys(r.fixtures||{})));
    const hasPlate=fixtures.includes('hob')||fixtures.includes('gas-hob');
    if(entry.locations.hob&&!hasPlate)return 'Brak miejsca na wycięcie płyty.';
    if(entry.locations.sink&&!fixtures.includes('sink')&&entry.added.some(p=>p.cabinetId===entry.locations.sink.cabinetId))return 'Brak miejsca na wycięcie zlewu.';
    if(ctx.requiredHood){
      const hood=items.filter(it=>it.cabinet.subType==='okap');
      const aligned=tops.some(s=>s.sections.some(r=>{
        const cut=r.fixtures?.hob||r.fixtures?.['gas-hob'];
        if(!cut)return false;
        const center=r.along+cut.along+cut.width/2;
        return hood.some(it=>it.wall.id===r.wallId&&Math.abs(it.p.along+it.dimensions.span/2-center)<=1&&
          it.p.elevation>=r.elevation+r.height+(r.fixtures?.['gas-hob']?750:650));
      }));
      if(!aligned)return 'Sprawdź położenie okapu względem płyty grzewczej.';
    }
    for(const c of entry.cabinets){
      const p=ctx.place(c);
      if(c.subType==='zlewowa'&&obstacles.some(({o})=>o.kind==='window'&&o.wallId===p.wallId&&o.along<p.along+mm(c.width)&&o.along+o.width>p.along)){
        ctx.alerts.push('Zlew przy oknie · sprawdź wysokość baterii i ruch skrzydła.');ctx.review=true;
      }
      if(!['szuflady','cargo'].includes(c.subType)&&!c.details.kitchen?.channel&&c.details.sinkFront!=='szuflada')continue;
      const box=G.planBox(ctx.wall(c),{along:p.along,inset:p.inset+mm(c.depth)},{span:mm(c.width),depth:mm(c.depth)});
      if(items.some(it=>it.wall.id!==p.wallId&&G.bottom(it.p,it.dimensions)<p.elevation+mm(c.height)&&
        it.p.elevation+it.dimensions.height>p.elevation&&(it.shape?.boxes||[it.box]).some(b=>G.overlapBox(box,b))))
        return 'Wysuw blokowany przez prostopadłą zabudowę.';
    }
    return '';
  }

  // The supporting side beside an end dishwasher must not consume
  // the ventilation allowance of a free-standing refrigerator.
  const supportGap=38;
  function supportSpace(blocks,role,cab,locations,cabinets,wall,margins){
    const adjacent=role==='fridge'?locations.dishwasher:role==='dishwasher'?locations.fridge:null;
    if(adjacent?.wallId!==wall.id)return;
    const other=cabinets.find(c=>c.id===adjacent.cabinetId);
    if((role==='fridge'?cab:other).details.fridgeOption==='zabudowa')return;
    const pad=supportGap-margins;
    blocks.push([adjacent.along-pad,adjacent.along+mm(other.width)+pad]);
  }
  function zones(walls,options,joints,obstacles=[]){
    if(!options.fridge||!options.sink||!options.hob||options.oven?.model!=='tower'||
      !((walls.length===3&&joints.length===2)||(walls.length===2&&!joints.length)))return;
    const [cook,wet]=[walls[0],walls.at(-1)].sort((a,b)=>b.length-a.length);
    const a=FC.drawingGeometry.guide(cook),b=FC.drawingGeometry.guide(wet);
    if(a.dx*b.dx+a.dy*b.dy>-.9999)return;
    const ids={fridge:cook.id,hob:cook.id,hood:cook.id,sink:wet.id,dishwasher:wet.id,oven:wet.id};
    const keys=Object.keys(ids).filter(k=>options[k]);
    if(['sink','fridge','oven','hob'].every(k=>options[k].wallId)||keys.some(k=>options[k].wallId&&ids[k]!==options[k].wallId))return;
    if(obstacles.some(o=>['drain','hot','cold'].includes(o.kind)&&o.wallId!==wet.id||
      ['power','hood','gas','gasValve'].includes(o.kind)&&o.wallId!==cook.id))return;
    return {...ids,tower:wet.id};
  }
  function rank(entry,settings,key,priority='function',distinct=false){
    const s=entry.summary,rule=settings.rules?.[key];
    const wanted=({none:0,one:1,two:2,max:99})[settings.drawers]??rule?.banks??0;
    const actual=s.drawerCount;
    const targets=Object.keys(FC.layoutOptions.names).filter(k=>rule?.[k]&&!settings.excluded?.includes(k));
    const equipment=targets.filter(k=>s.extras.includes(FC.layoutOptions.names[k])).length;
    const work=entry.drawing.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections).map(r=>{
      let x=0,best=0;
      for(const cut of Object.values(r.fixtures||{}).sort((a,b)=>a.along-b.along)){
        best=Math.max(best,cut.along-x);x=cut.along+cut.width;
      }
      return Math.max(best,r.length-x);
    });
    const continuous=Math.max(0,...work);
    const sink=entry.locations.sink,dw=entry.locations.dishwasher;
    const span=p=>mm(entry.cabinets.find(c=>c.id===p.cabinetId)?.width||0);
    const adjacent=!sink||!dw||sink.wallId===dw.wallId&&(sink.along+span(sink)===dw.along||dw.along+span(dw)===sink.along);
    const runs=[...FC.kitchenBudget.upperRuns(entry).values()];
    const coverage=runs.reduce((n,x)=>n+Math.min(x,2),0),drawers=FC.kitchenBudget.workDrawers(entry);
    const goals=[+!s.incomplete,+!s.missing.length,+adjacent,+(continuous>=(settings.rules?.worktop||600)),
      +(!wanted||!!drawers),+(!wanted||!!actual),+!!runs.length];
    const {fridge,hob,oven}=entry.locations;
    const zones=fridge&&hob&&sink&&oven&&fridge.wallId===hob.wallId&&oven.wallId===sink.wallId&&sink.wallId!==hob.wallId;
    const storage=entry.cabinets.reduce((n,c)=>n+(!['okap','lodowkowa','zmywarkowa','piekarnikowa'].includes(c.subType)?
      c.width*c.height*c.depth:0),0);
    const common=[coverage,+!!zones,Math.min(wanted,drawers),Math.min(wanted,actual),equipment,entry.score||0,
      continuous,s.upper,-new Set(entry.cabinets.map(c=>c.width)).size];
    const focus=priority==='capacity'?[storage]:priority==='comfort'?[+distinct,drawers,equipment,continuous]:[];
    return [...goals,...focus,...common];
  }
  function better(a,b){
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
    return false;
  }
  // Distinguish changes of station, run and storage layout from tiny shifts or
  // a different collection of accessories on physically identical cabinets.
  function family(entry){
    const roles=Object.entries(entry.locations);
    return JSON.stringify(entry.cabinets.filter(c=>c.type==='stojąca').map(c=>{
      const p=entry.added.find(t=>t.cabinetId===c.id);
      const at=roles.filter(([,a])=>a?.cabinetId===c.id).map(([k])=>k).sort().join('/');
      return {id:p.wallId,x:p.along,kind:at||(c.details.kitchen?.pantry?'pantry':c.subType==='rogowa_slepa'?'corner':'unit')};
    }).sort((a,b)=>a.id-b.id||a.x-b.x).map(p=>[p.id,p.kind]));
  }
  function choices(first,rows,settings){
    const chosen=[first],seen=new Set([family(first.entry)]),key=first.entry.summary.standard;
    const footprint=e=>[...new Set(e.drawing.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections.map(t=>t.wallId)))].sort().join('/');
    first.entry.summary.priority='function';
    for(const priority of ['capacity','comfort']){
      let next,score;
      for(const row of rows){
        if(row.entry.invalid||row.entry.summary.incomplete||row.entry.summary.missing.length||seen.has(family(row.entry)))continue;
        const distinct=priority==='comfort'&&chosen.every(p=>footprint(p.entry)!==footprint(row.entry));
        const quality=rank(row.entry,settings,key,priority,distinct);
        if(!next||better(quality,score)){next=row;score=quality;}
      }
      if(!next)break;
      next.entry.summary.priority=priority;
      chosen.push(next);seen.add(family(next.entry));
    }
    return chosen;
  }
  // Move an entire free end block, including the oven module, before generating wall units.
  // Never move a fixed appliance, change a connection or close the fridge ventilation allowance.
  function joinTowers({items,locations,added,options,towers,obstacles,ranges,socketConflict}){
    const G=FC.drawingGeometry;
    const rows=items(),floor=rows.filter(r=>r.cabinet.type==='stojąca');
    const end=r=>r.p.along+r.dimensions.span;
    const role=r=>r.p===locations.fridge?'fridge':towers.has(r.cabinet.id)?'oven':'';
    for(const id of new Set(floor.map(r=>r.wall.id))){
      const line=floor.filter(r=>r.wall.id===id).sort((a,b)=>a.p.along-b.p.along);
      for(const dir of [1,-1]){
        const ordered=dir>0?line:line.slice().reverse();
        const i=ordered.findIndex(r=>!role(r));
        if(i<1)continue;
        const block=ordered.slice(0,i),near=block.at(-1),anchor=ordered[i],range=ranges.get(id);
        if(block.some(r=>!added.includes(r.p)||options[role(r)]?.along!=null))continue;
        const outer=block[0];
        if(dir>0?outer.p.along-range.start>100:range.end-end(outer)>100)continue;
        const gap=dir>0?anchor.p.along-end(near):near.p.along-end(anchor);
        const free=role(near)==='fridge'&&near.cabinet.details.fridgeOption!=='zabudowa';
        const delta=dir*(gap-(free?(anchor.cabinet.subType==='zmywarkowa'?supportGap:20):0));
        if(gap>=300||dir*delta<=0)continue;
        const moving=rows.filter(r=>r.wall.id===id&&added.includes(r.p)&&block.some(b=>b.p.along===r.p.along));
        if(block.some(r=>socketConflict(role(r)==='oven'?'tower':'fridge',id,r.p.along+delta,r.dimensions.span)))continue;
        if(obstacles.some(({o})=>o.wallId===id&&!G.isConnection(o)&&o.along<(dir>0?anchor.p.along:near.p.along)&&
          o.along+o.width>(dir>0?end(near):end(anchor))))continue;
        for(const r of moving)r.p.along+=delta;
        const warnings=G.warnings(items(),obstacles);
        if(moving.some(r=>warnings.has(r.cabinet.id)))for(const r of moving)r.p.along-=delta;
      }
    }
  }

  function select(roomId,room,choices,settings){
    const best={},failures={},shared=new Map(),rows=[];
    const signature=row=>JSON.stringify([Object.entries(row.locations).sort().map(([k,p])=>[k,p.wallId,p.along]),
      row.cabinets.filter(c=>c.type!=='wisząca').map(c=>{const p=row.added.find(t=>t.cabinetId===c.id);
        return [p.wallId,p.along,p.inset,c.width,c.depth,c.subType];}).sort()]);
    for(const [key,candidates] of Object.entries(choices)){
      for(const base of candidates){
        const entry=FC.layoutOptions.configure(roomId,room,base,settings,key);
        if(entry.invalid){failures[key]=entry.invalid;continue;}
        const quality=rank(entry,settings,key);
        if(settings.standard!=='compare')rows.push({entry,quality,base});
        const id=settings.sameLayout?signature(base):null;
        if(id&&!shared.has(id))shared.set(id,{});
        const group=id?shared.get(id):best;
        if(!group[key]||better(quality,group[key].quality))group[key]={entry,quality,base};
      }
    }
    if(settings.sameLayout){
      // Maximise compatible profiles first, then compare the summed quality of each common footprint.
      let quality=[0];
      for(const rows of shared.values()){
        const values=Object.values(rows);
        const score=[values.length,...values[0].quality.map((_,i)=>values.reduce((sum,row)=>sum+row.quality[i],0))];
        if(!better(score,quality))continue;
        quality=score;
        for(const key of Object.keys(best))delete best[key];
        Object.assign(best,rows);
      }
      for(const key of Object.keys(choices))if(!best[key])failures[key]??='Brak wspólnego rozstawu dla tego blatu.';
    }
    for(const key of Object.keys(best))delete failures[key];
    const winner=best[settings.standard];
    return {best,failures,variants:winner?FC.kitchenPlanner.choices(winner,rows,settings):[]};
  }
  FC.kitchenPlanner={joinTowers,towers,finishes,validate,select,zones,choices,rank,family,supportSpace};
})(window.FC);
