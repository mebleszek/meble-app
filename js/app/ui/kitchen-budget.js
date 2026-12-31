(function(FC){
  'use strict';
  const stages={lighting:['led','pantryLed'],glass:['glass'],servo:['servo'],corner:['magic_corner','nerka'],cargo:['cargo','pantry']};
  const cents=n=>Math.round(n*100);
  const drawerCount=entry=>entry.cabinets.filter(c=>c.type==='stojąca'&&c.subType==='szuflady').length;
  function workDrawers(entry){
    const ids=new Set(entry.drawing.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections.flatMap(t=>t.cabinetIds)));
    return entry.cabinets.filter(c=>c.type==='stojąca'&&c.subType==='szuflady'&&ids.has(c.id)).length;
  }
  function workspace(base,rules){
    let clear=0,left=Infinity,right=Infinity;
    for(const surface of base.drawing.surfaces||[]){
      if(surface.kind!=='countertop')continue;
      for(const row of surface.sections){
        let start=0;
        for(const [kind,cut] of Object.entries(row.fixtures||{}).sort((a,b)=>a[1].along-b[1].along)){
          clear=Math.max(clear,cut.along-start);
          start=cut.along+cut.width;
          if(kind==='hob'||kind==='gas-hob'){
            left=Math.min(left,cut.along);right=Math.min(right,row.length-start);
          }
        }
        clear=Math.max(clear,row.length-start);
      }
    }
    return [Math.min(clear,rules.worktop),Math.min(left,rules.gap),Math.min(right,rules.gap)];
  }

  const shared=settings=>settings.sameLayout&&settings.standard==='compare';
  // Geometry, appliance positions and real cabinet divisions, independent of IDs, finishes and price.
  function signature(entry){
    const roles=Object.entries(entry.locations);
    const places=new Map(entry.added.map(p=>[p.cabinetId,p]));
    return JSON.stringify(entry.cabinets.filter(c=>c.type==='stojąca').map(c=>{
      const p=places.get(c.id);
      return [p.wallId,p.along,p.inset,Math.round(c.width*10),!!p.mirrored,c.subType==='rogowa_slepa',
        !!c.details.kitchen?.pantry,roles.filter(([,a])=>a?.cabinetId===c.id).map(([k])=>k).sort()];
    }).sort());
  }
  // An extractor may bridge a run. It is not storage, nor are tall cabinet caps.
  function upperRuns(entry){
    const tops=entry.drawing.surfaces.filter(s=>s.kind==='countertop').flatMap(s=>s.sections);
    const units=entry.cabinets.filter(c=>c.type==='wisząca'&&c.details.kitchen?.tier!==2).map(c=>{
      const p=entry.added.find(p=>p.cabinetId===c.id);
      return {id:p.wallId,left:p.along,right:p.along+Math.round(c.width*10),storage:c.subType!=='okap'};
    }).sort((a,b)=>a.left-b.left);
    const best=new Map();
    for(const t of tops){
      let end=-1,count=0;
      for(const u of units){
        if(t.wallId!==u.id||u.right<=t.along||u.left>=t.along+t.length)continue;
        if(u.left>end)count=0;
        if(u.storage)count++;
        if(count)best.set(t.wallId,Math.max(best.get(t.wallId)||0,count));
        end=u.right;
      }
    }
    return best;
  }
  const upperRun=entry=>Math.max(0,...upperRuns(entry).values());
  const targetDrawers=(settings,key)=>settings.drawers==='auto'&&settings.rules[key]?.banks!==0;
  function safeguards(entry,settings){
    const {chosen,drawers,locks=[]}=settings;
    const included=k=>entry.summary.extras.includes(FC.layoutOptions.names[k]);
    const fixed=new Set([...chosen,...locks.flatMap(k=>stages[k]||[]).filter(included)]);
    if(fixed.has('servo'))fixed.add('sorter');
    const count=drawerCount(entry),keepBanks=locks.includes('quantity')||drawers!=='auto';
    const minimum=keepBanks?count:Number(count>0||fixed.has('cutlery'));
    const runs=upperRuns(entry),upper=Math.min(2,Math.max(0,...runs.values()));
    const working=workDrawers(entry);
    // Keep an actual continuous run on every available work wall. A new
    // footprint may have fewer walls, but reductions then protect its own runs.
    const retainsRuns=row=>{
      const current=upperRuns(row);
      return [...runs].every(([id,n])=>(current.get(id)||0)>=Math.min(2,n));
    };
    const required=Object.keys(entry.locations);
    const valid=row=>!row.invalid&&!row.summary.incomplete&&!row.summary.missing.length&&
      drawerCount(row)>=minimum&&(!working||workDrawers(row)>=Math.min(working,minimum))&&
      (!upper||upperRun(row)>=upper)&&required.every(k=>row.locations[k])&&
      [...fixed].every(k=>row.summary.extras.includes(FC.layoutOptions.names[k]));
    return {fixed,minimum,keepBanks,valid,retainsRuns};
  }

  // Reuse the original equipment sizes, pins, worktop and selected walls. Never infer
  // an opposite wall from an L-shaped survey, or take an unselected wall into use.
  async function alternatives(roomId,room,base,entry,settings,guard,tick){
    const G=FC.drawingGeometry,S=FC.drawingLayoutSuggestions,recipe=S.recipe(base);
    if(!recipe||settings.replan===false||shared(settings)||room.cabinets.length||room.drawing2d.placements.length||
      room.drawing2d.surfaces?.length||recipe.walls.length<2)return [];
    const key=entry.summary.standard,walls=G.walls(room.drawing2d),ids=new Set(recipe.walls);
    const selected=walls.filter(w=>ids.has(w.id)),joints=S.junctions(walls,ids);
    const needs=new Set(['sink','fridge','oven','hob','dishwasher','hood'].map(k=>recipe[k]?.wallId).filter(Boolean));
    const utilities=room.drawing2d.obstacles||[],gas=recipe.hob?.model==='gas-hob';
    for(const o of utilities){
      if(recipe.sink&&['cold','hot','drain'].includes(o.kind)||
        gas&&['gas','gasValve'].includes(o.kind)||recipe.hood&&o.kind==='hood'||recipe.hob&&o.kind==='power')needs.add(o.wallId);
    }
    const original=workspace(base,settings.rules);
    const adjacent=layout=>{
      const {sink,dishwasher:dw}=layout.locations;
      if(!sink||!dw)return true;
      const end=p=>p.along+Math.round(layout.cabinets.find(c=>c.id===p.cabinetId).width*10);
      return sink.wallId===dw.wallId&&(end(sink)===dw.along||end(dw)===sink.along);
    };
    const piped=utilities.some(o=>gas&&['gas','gasValve'].includes(o.kind)||recipe.hood&&o.kind==='hood'||recipe.hob&&o.kind==='power');
    function accepts(next){
      const cook=next.locations.hob,prior=base.locations.hob;
      if(piped&&prior&&(cook?.wallId!==prior.wallId||cook.along!==prior.along))return false;
      if(adjacent(base)&&!adjacent(next))return false;
      return !workspace(next,settings.rules).some((n,i)=>n<original[i]);
    }
    const options=[];
    const guardRuns=row=>Math.min(2,upperRuns(row).size);
    async function propose(group,title,openCorner){
      await tick();
      const use=group.map(w=>w.id);
      if([...needs].some(id=>!use.includes(id)))return;
      if(recipe.requiredUpper?.length&&!use.some(id=>recipe.requiredUpper.includes(id)))return;
      const paired=use.length===2&&!openCorner&&recipe.oven?.model==='tower'&&recipe.fridge&&
        !S.junctions(walls,new Set(use)).length;
      const input={...recipe,walls:use,diagnostic:undefined,openCorner,shortlist:6};
      // Avoid reserving an extra narrow base and tall block solely for
      // optional hardware when a compact arrangement is needed.
      if(paired&&settings.budget&&!settings.locks?.includes('cargo')){
        if(!guard.fixed.has('cargo'))input.cargo=false;
        if(!guard.fixed.has('pantry')&&!guard.fixed.has('pantryLed'))input.pantry=false;
      }
      const choices=S.propose(roomId,room,input).filter(accepts);
      const viable=choices.filter(plan=>group.every(w=>plan.cabinets.some(c=>c.type==='stojąca'&&
        plan.added.some(p=>p.cabinetId===c.id&&p.wallId===w.id))));
      if(!viable.length)return;
      const config={...settings,sameLayout:false};
      const ranked=FC.kitchenPlanner.select(roomId,room,{[key]:viable},config).best[key];
      if(!ranked)return;
      // When reducing a U, put both tall units together if possible. It
      // frees an end of the other run that can be shortened without a gap.
      const compact=paired?viable.filter(({locations:p})=>p.fridge?.wallId===p.oven?.wallId&&p.hob?.wallId!==p.fridge?.wallId)
        .sort((a,b)=>a.cabinets.length-b.cabinets.length||b.score-a.score):[];
      for(const row of new Set([...compact,ranked.base,...viable])){
        const label=title+' · '+group.map(w=>G.wallName(w)).join(' / ')+'.';
        row.alternative=label;
        const test=FC.layoutOptions.configure(roomId,room,row,settings,key);
        if(!guard.valid(test)||guardRuns(test)<guardRuns(ranked.entry))continue;
        options.push({base:row,entry:test,options:settings});
        return true;
      }
    }
    if(selected.length===3){
      for(const [i,w] of selected.entries())for(const other of selected.slice(i+1)){
        const a=G.guide(w),b=G.guide(other);
        if(a.dx*b.dx+a.dy*b.dy>-.9999)continue;
        const ends=[G.fromPlan(a,b),G.fromPlan(a,G.toPlan(b,b.length,0))];
        if(Math.min(...ends.map(p=>p.inset))<1200+settings.rules.clearance||
          Math.max(...ends.map(p=>p.along))<=0||Math.min(...ends.map(p=>p.along))>=a.length)continue;
        await propose([w,other],'Dwa równoległe ciągi bez narożników');
      }
      if(settings.allowL!==false)for(const pair of joints.sort(([a,b],[c,d])=>c.length+d.length-a.length-b.length)){
        if(await propose(pair,'Krótszy układ L'))break;
      }
    }else if(joints.length===1){
      // End one run before the other, leaving the full configured passage
      // beyond the 600 mm deep worktop. No fictitious obstacle is saved.
      const [a,b]=joints[0],gap=600+settings.rules.clearance;
      if(Math.abs(a.dx*b.dx+a.dy*b.dy)<.0001){
        const cuts=[{wallId:b.id,interval:[0,gap],free:b.length-gap},
          {wallId:a.id,interval:[a.length-gap,a.length],free:a.length-gap}];
        for(const cut of cuts.sort((x,y)=>y.free-x.free)){
          if(cut.free>=600&&await propose([a,b],'Dwa osobne blaty bez szafki narożnej',cut))break;
        }
      }
    }
    for(const wall of selected.sort((a,b)=>b.length-a.length)){
      if(await propose([wall],'Jeden prosty ciąg'))break;
    }
    return options;
  }

  // After showing the first quote, compare complete alternatives against the
  // other same-footprint proposals. Never wait for this to display row one.
  async function expand(roomId,room,settings,tick){
    const [first,...others]=settings.variants;
    const guard=safeguards(first.entry,settings);
    const extra=await alternatives(roomId,room,first.base,first.entry,settings,guard,tick);
    return FC.kitchenPlanner.choices(first,[...others,...extra],settings).slice(1);
  }

  // Use only profile options, never substitute a cheaper material or drawer system.
  async function optionsFor(roomId,room,plan,settings,guard,tick){
    const {entry,base}=plan,{rules,locks=[]}=settings,key=entry.summary.standard;
    const {fixed,minimum,keepBanks}=guard,banks=drawerCount(entry);
    const local=safeguards(entry,settings);
    const list=[],steps=new Set();
    let options=settings;
    const save=(part,layout=base)=>{
      options={...options,...part};
      list.push({base:layout,options,track:plan.base});
    };
    const equipment=(name,value)=>{
      steps.add(name);
      save({profile:{...(options.profile||rules[key]),[name]:value}});
    };
    const remove=k=>{
      if(k!=='pantry'&&entry.summary.extras.includes(FC.layoutOptions.names[k])&&!fixed.has(k)&&rules[key]?.[k])equipment(k,false);
    };
    for(const stage of rules.order){
      if(locks.includes(stage))continue;
      for(const k of stages[stage]||[])remove(k);
    }
    for(const k of ['cutlery','sorter','rack','lift'])remove(k);
    const hardware=list.length-1;
    if(!shared(settings)&&settings.upper==='auto'&&rules[key]?.upper==='double'&&!fixed.has('lift')&&
      entry.cabinets.some(c=>c.details.kitchen?.tier===2)){
      save({upper:'standard',omitCaps:true});
    }
    if(!shared(settings)&&settings.upper==='auto'&&['ceiling','fascia'].includes(rules[key]?.upper)&&
      entry.cabinets.some(c=>c.details.kitchen?.tier===2))save({omitCaps:true});
    if(!keepBanks){
      for(let i=banks-1;i>=Math.max(minimum,Number(banks>0));i--){
        if(rules[key])equipment('banks',i);
        else save({drawers:'one'});
      }
    }
    if(shared(settings))return {list,steps,hardware};
    const initial=workspace(base,rules),placed=new Map(base.drawing.placements.map(p=>[p.cabinetId,p]));
    const protectedIds=new Set(Object.values(base.locations).filter(Boolean).map(p=>p.cabinetId));
    const included=new Set(entry.cabinets.map(c=>c.id)),omit=new Set();
    const rows=base.cabinets.filter(c=>included.has(c.id)&&placed.has(c.id));
    const upper=c=>c.type==='wisząca';
    const floor=c=>c.type==='stojąca';
    const storage=c=>upper(c)&&c.subType!=='okap';
    const line=c=>placed.get(c.id).wallId;
    const existing=room.cabinets.filter(c=>placed.has(c.id));
    const optional=c=>c.subType==='standardowa'&&!protectedIds.has(c.id)&&
      (!c.details.kitchen?.pantry||!fixed.has('pantry')&&!fixed.has('pantryLed'));
    // Protect the run directly above the sink and its dishwasher where geometry allows it.
    // These small units are often the only cupboards between a window and a tall block.
    const wet=[base.locations.sink,base.locations.dishwasher].filter(Boolean).map(p=>{
      const c=rows.find(c=>c.id===p.cabinetId);
      return c&&{wall:p.wallId,left:p.along,right:p.along+Math.round(c.width*10)};
    }).filter(Boolean);
    const wetUnits=rows.filter(c=>storage(c)&&wet.some(r=>r.wall===line(c)&&
      placed.get(c.id).along<r.right&&placed.get(c.id).along+Math.round(c.width*10)>r.left));
    if(wetUnits.length>=2)for(const c of wetUnits)protectedIds.add(c.id);
    // Keep storage immediately beside the hood on a separate cooking run.
    // Removing the narrow side first can strand the hood at a bare end and
    // prevent the opposite end from being shortened at all.
    for(const hood of rows.filter(c=>c.subType==='okap')){
      if(wet.some(t=>t.wall===line(hood)))continue;
      const start=placed.get(hood.id).along,end=start+Math.round(hood.width*10);
      for(const c of rows.filter(c=>storage(c)&&line(c)===line(hood))){
        const x=placed.get(c.id).along;
        if(x===end||x+Math.round(c.width*10)===start)protectedIds.add(c.id);
      }
    }
    const baseCount=rows.filter(floor).length,upperCount=rows.filter(storage).length;
    // Alternate ends of the two rows, keeping the longest useful worktop
    // and a continuous row over a counter, never digging holes between appliances.
    while(true){
      const active=rows.filter(c=>!omit.has(c.id));
      const cupboards=active.filter(storage),bottom=active.filter(floor);
      const preferUpper=cupboards.length*baseCount>=bottom.length*upperCount;
      const ends=active.filter(c=>{
        if(!optional(c)||!floor(c)&&!upper(c))return false;
        if(upper(c)&&(settings.upper!=='auto'||cupboards.length<=1))return false;
        if(floor(c)&&!bottom.some(x=>x!==c&&x.subType!=='zmywarkowa'&&x.subType!=='lodowkowa'))return false;
        const along=placed.get(c.id).along;
        const group=[...active,...existing].filter(x=>x.type===c.type&&line(x)===line(c));
        if(floor(c)&&base.alternative&&group.length===1)return false;
        return group.every(x=>placed.get(x.id).along>=along)||group.every(x=>placed.get(x.id).along<=along);
      });
      const order=c=>Number(upper(c)!==preferUpper);
      ends.sort((a,b)=>order(a)-order(b)||a.width-b.width);
      let reduced=false;
      for(const c of ends){
        await tick();
        const next=FC.drawingLayoutSuggestions.trim(room,base,new Set([...omit,c.id]));
        if(!next||floor(c)&&workspace(next,rules).some((n,i)=>n<initial[i]))continue;
        const row=FC.layoutOptions.configure(roomId,room,next,options,key);
        if(!guard.valid(row)||!local.valid(row)||!local.retainsRuns(row))continue;
        omit.add(c.id);save({},next);reduced=true;break;
      }
      if(!reduced)break;
    }
    return {list,steps,hardware};
  }

  async function fit({roomId,room,base,entry,total,settings,check,pause,collect,yieldUI}){
    const limit=cents(settings.budget),key=entry.summary.standard;
    if(!limit||cents(total)<=limit||entry.invalid||entry.summary.incomplete||entry.summary.missing.length)return;
    check();
    const guard=safeguards(entry,settings),{configure,fullRoom}=FC.layoutOptions;
    const full={entry,base,total,options:settings,index:-1};
    const finalists=new Map([[base,full]]);
    let last=Date.now();
    const tick=async()=>{
      if(yieldUI&&Date.now()-last>=24){
        await yieldUI();
        check();last=Date.now();
      }
    };
    let best=full,quotes=0;
    const wantsDrawer=targetDrawers(settings,key);
    function better(row,priorRow=best){
      const price=cents(row.total),prior=cents(priorRow.total);
      if(price>=cents(total))return false;
      if((price<=limit)!==(prior<=limit))return price<=limit;
      if(wantsDrawer&&!!workDrawers(row.entry)!==!!workDrawers(priorRow.entry))return !!workDrawers(row.entry);
      if(price<=limit){
        const coverage=e=>[...upperRuns(e).values()].reduce((n,x)=>n+Math.min(2,x),0);
        const runs=coverage(row.entry)-coverage(priorRow.entry);
        if(runs)return runs>0;
        const drawers=workDrawers(row.entry)-workDrawers(priorRow.entry);
        if(drawers)return drawers>0;
      }
      if(price===prior)return row.index<priorRow.index;
      return price<=limit?price>prior:price<prior;
    }
    async function trial(recipe,index,restore){
      check();
      const candidate=recipe.entry||configure(roomId,room,recipe.base,recipe.options,key);
      if(!guard.valid(candidate))return;
      if(restore==='banks'&&drawerCount(candidate)<=drawerCount(best.entry))return;
      if(restore&&restore!=='banks'&&!candidate.summary.extras.includes(FC.layoutOptions.names[restore]))return;
      quotes++;
      await pause();check();
      let quote;
      try{quote=await FC.wycenaCore.estimateLayout(roomId,fullRoom(room,candidate),check);}
      catch(error){check();return;}
      check();
      if(quote.missing.length||!Number.isFinite(quote.total)||quote.total<=0)return;
      const row={...recipe,entry:candidate,index,total:quote.total};
      const track=recipe.track||recipe.base;
      if(!finalists.has(track)||better(row,finalists.get(track)))finalists.set(track,row);
      if(better(row))best=row;
      return row;
    }
    // Price a different worktop footprint before cutting storage. Full quotes
    // include board rounding, corner hardware, labour and finishing services.
    const plans=[full];
    await pause();check();
    const variants=await alternatives(roomId,room,base,entry,settings,guard,tick);
    for(const recipe of variants){
      const row=await trial(recipe,-1);
      if(row)plans.push(row);
      if(cents(best.total)===limit)break;
    }
    const over=plans.filter(p=>cents(p.total)>limit).sort((a,b)=>a.total-b.total);
    const ladders=[];
    for(const plan of over){
      if(cents(best.total)===limit||quotes>=6)break;
      check();
      const {list,steps,hardware}=await optionsFor(roomId,room,plan,settings,guard,tick);
      if(!list.length)continue;
      const ladder={list,steps,high:plan,plan,limit:list.length};
      ladders.push(ladder);
      // Price optional equipment as one real quote, retaining every cabinet
      // and drawer. Do not cut storage on this footprint if that suffices.
      if(hardware>=0&&hardware<list.length-1&&quotes+over.length<7){
        const row=await trial(list[hardware],hardware);
        if(row&&cents(row.total)<=limit){ladder.low=row;continue;}
        if(row)ladder.high=row;
        else list[hardware]=null;
      }
      // Start with a minimum that still meets the functional requirements.
      while(ladder.limit>ladder.high.index+1&&quotes<7){
        const index=--ladder.limit;
        if(!list[index])continue;
        const row=await trial(list[index],index);
        if(!row)continue;
        if(cents(row.total)<=limit)ladder.low=row;
        break;
      }
    }
    // Refine the closest bracket. Every candidate competes on its actual quote,
    // including layouts for which the cost of a smaller run went up.
    const usable=ladders.filter(l=>l.low);
    const distance=l=>Math.min(l.high.total-settings.budget,settings.budget-l.low.total);
    while(quotes<8&&cents(best.total)!==limit){
      const current=usable.filter(l=>l.low.index-l.high.index>1&&l.list.some((r,i)=>r&&i>l.high.index&&i<l.low.index))
        .sort((a,b)=>distance(a)-distance(b))[0];
      if(!current)break;
      const {high,low,list}=current;
      const fraction=(high.total-settings.budget)/(high.total-low.total);
      const target=high.index+(low.index-high.index)*fraction;
      const available=list.map((r,i)=>r?i:-1).filter(i=>i>high.index&&i<low.index);
      const i=available.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];
      const row=await trial(list[i],i);
      if(!row){list[i]=null;continue;}
      if(cents(row.total)>limit)current.high=row;
      else current.low=row;
    }
    if(best===full&&!collect)return;
    // Use spare budget for equipment and extra drawers, keeping all locks.
    const original=settings.rules[key],budgetLeft=()=>quotes<10&&cents(best.total)<limit;
    const source=ladders.find(l=>l.list.some(r=>r?.options===best.options));
    const steps=source?.steps||new Set();
    if(best.index===0&&budgetLeft()&&best.options.profile&&steps.size>1){
      const other=[...steps].at(-1);
      if(other!=='banks')await trial({base:source.plan.base,options:{...settings,profile:{...original,[other]:false}}},0);
    }
    const restore=[...steps].sort((a,b)=>Number(b==='banks')-Number(a==='banks'));
    for(const k of restore){
      if(!budgetLeft())break;
      const profile=best.options.profile;
      if(!profile||profile[k]===original[k])continue;
      const restored={...profile,[k]:k==='banks'?profile.banks+1:original[k]};
      const recipe={base:best.base,track:best.track,options:{...best.options,profile:restored}};
      const row=await trial(recipe,best.index,k);
      if(k==='banks'&&row===best&&restored.banks<original.banks)restore.push(k);
    }
    function describe(best){
      const diff=['lower','upper','drawerCount'].map(k=>entry.summary[k]-best.entry.summary[k]);
      const labels=['dół','góra','szafki szufladowe'];
      const changed=diff.flatMap((n,i)=>n>0?[labels[i]+' −'+n]:[]);
      for(const name of entry.summary.extras)if(!best.entry.summary.extras.includes(name))changed.push('− '+name);
      if(settings.upper==='auto'&&best.options.upper==='standard'&&original?.upper==='double')
        best.entry.notes.push('Jeden rząd górnych szafek zamiast dwóch. Materiały pozostają zgodne ze standardem.');
      best.entry.notes.push('Dopasowanie do budżetu · '+[...changed,'oszczędność '+FC.layoutOptions.money(total-best.total)].join(' · ')+'.');
    }
    // If the room only supports the original footprint, still compare
    // different arrangements of the appliances within the same quote limit.
    if(collect&&finalists.size===1)for(const other of settings.variants||[]){
      if(quotes>=10)break;
      if(other.base===base||!guard.valid(other.entry))continue;
      await trial({base:other.base,options:settings},-1);
    }
    if(best!==full)describe(best);
    if(collect){
      const allowed=row=>row.total<=total&&(cents(row.total)<=limit||cents(best.total)>limit);
      const copy=r=>({...r,entry:{...r.entry,summary:{...r.entry.summary}}});
      const rows=[...finalists.values()].filter(allowed).map(copy);
      const selected=FC.kitchenPlanner.choices(copy(best),rows,settings);
      if(best!==full)best.entry.summary.priority=selected[0].entry.summary.priority;
      for(const row of selected.slice(1)){
        if(row!==full&&row.total<total)describe(row);
        collect(row);
      }
    }
    return best===full?undefined:best;
  }
  FC.kitchenBudget={fit,safeguards,signature,upperRun,upperRuns,workDrawers,expand};
})(window.FC);
