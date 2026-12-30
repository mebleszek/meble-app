(function(FC){
  'use strict';
  const stages={lighting:['led','pantryLed'],glass:['glass'],servo:['servo'],corner:['magic_corner','nerka'],cargo:['cargo','pantry']};
  const cents=n=>Math.round(n*100);
  const drawerCount=entry=>entry.cabinets.filter(c=>c.type==='stojąca'&&c.subType==='szuflady').length;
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
  const shelves=entry=>entry.cabinets.filter(c=>c.type==='wisząca'&&c.subType!=='okap'&&c.details.kitchen?.tier!==2);
  const targetDrawers=(settings,key)=>settings.drawers==='auto'&&settings.rules[key]?.banks!==0;
  function safeguards(entry,settings){
    const {chosen,drawers,locks=[]}=settings;
    const included=k=>entry.summary.extras.includes(FC.layoutOptions.names[k]);
    const fixed=new Set([...chosen,...locks.flatMap(k=>stages[k]||[]).filter(included)]);
    if(fixed.has('servo'))fixed.add('sorter');
    const count=drawerCount(entry),keepBanks=locks.includes('quantity')||drawers!=='auto';
    const minimum=keepBanks?count:Number(count>0||fixed.has('cutlery'));
    const upper=shelves(entry).length>0;
    const required=Object.keys(entry.locations);
    const valid=row=>!row.invalid&&!row.summary.incomplete&&!row.summary.missing.length&&
      drawerCount(row)>=minimum&&(!upper||shelves(row).length>0)&&required.every(k=>row.locations[k])&&
      [...fixed].every(k=>row.summary.extras.includes(FC.layoutOptions.names[k]));
    return {fixed,minimum,keepBanks,valid};
  }

  // Reuse the original equipment sizes, pins, worktop and selected walls. Never infer
  // an opposite wall from an L-shaped survey, or take an unselected wall into use.
  function alternatives(roomId,room,base,entry,settings,guard){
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
    function propose(group,title,openCorner){
      const use=group.map(w=>w.id);
      if([...needs].some(id=>!use.includes(id)))return;
      if(recipe.requiredUpper?.length&&!use.some(id=>recipe.requiredUpper.includes(id)))return;
      const input={...recipe,walls:use,diagnostic:undefined,openCorner,shortlist:5};
      const choices=S.propose(roomId,room,input).filter(accepts);
      const viable=choices.filter(plan=>group.every(w=>plan.cabinets.some(c=>c.type==='stojąca'&&
        plan.added.some(p=>p.cabinetId===c.id&&p.wallId===w.id))));
      if(!viable.length)return;
      const config={...settings,sameLayout:false};
      const ranked=FC.kitchenPlanner.select(roomId,room,{[key]:viable},config).best[key];
      if(!ranked)return;
      for(const row of [ranked.base,...viable.filter(b=>b!==ranked.base)]){
        const label=title+' · '+group.map(w=>G.wallName(w)).join(' / ')+'.';
        row.alternative=label;
        const test=FC.layoutOptions.configure(roomId,room,row,settings,key);
        if(!guard.valid(test))continue;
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
        propose([w,other],'Dwa równoległe ciągi bez narożników');
      }
      if(settings.allowL!==false)for(const pair of joints.sort(([a,b],[c,d])=>c.length+d.length-a.length-b.length)){
        if(propose(pair,'Krótszy układ L'))break;
      }
    }else if(joints.length===1){
      // End one run before the other, leaving the full configured passage
      // beyond the 600 mm deep worktop. No fictitious obstacle is saved.
      const [a,b]=joints[0],gap=600+settings.rules.clearance;
      if(Math.abs(a.dx*b.dx+a.dy*b.dy)<.0001){
        const cuts=[{wallId:b.id,interval:[0,gap],free:b.length-gap},
          {wallId:a.id,interval:[a.length-gap,a.length],free:a.length-gap}];
        for(const cut of cuts.sort((x,y)=>y.free-x.free)){
          if(cut.free>=600&&propose([a,b],'Dwa osobne blaty bez szafki narożnej',cut))break;
        }
      }
    }
    if(options.length<2)for(const wall of selected.sort((a,b)=>b.length-a.length)){
      if(propose([wall],'Jeden prosty ciąg'))break;
    }
    return options;
  }

  // Use only profile options, never substitute a cheaper material or drawer system.
  function optionsFor(roomId,room,plan,settings,guard){
    const {entry,base}=plan,{rules,locks=[]}=settings,key=entry.summary.standard;
    const {fixed,minimum,keepBanks}=guard,banks=drawerCount(entry);
    const list=[],steps=new Set();
    let options=settings;
    const save=(part,layout=base)=>{
      options={...options,...part};
      list.push({base:layout,options});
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
      if(stage==='quantity'&&!keepBanks){
        for(let i=banks-1;i>=Math.max(minimum,Number(banks>0));i--){
          if(rules[key])equipment('banks',i);
          else save({drawers:'one'});
        }
      }
    }
    for(const k of ['cutlery','sorter','rack','lift'])remove(k);
    if(shared(settings))return {list,steps};
    if(settings.upper==='auto'&&rules[key]?.upper==='double'&&!fixed.has('lift')&&
      entry.cabinets.some(c=>c.details.kitchen?.tier===2)){
      save({upper:'standard'});
    }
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
    const baseCount=rows.filter(floor).length,upperCount=rows.filter(storage).length;
    // Alternate ends of the two rows, keeping the longest useful worktop
    // and at least one real upper cupboard (a hood or tower cap doesn't count).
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
        const next=FC.drawingLayoutSuggestions.trim(room,base,new Set([...omit,c.id]));
        if(!next||floor(c)&&workspace(next,rules).some((n,i)=>n<initial[i]))continue;
        const row=FC.layoutOptions.configure(roomId,room,next,options,key);
        if(!guard.valid(row))continue;
        omit.add(c.id);save({},next);reduced=true;break;
      }
      if(!reduced)break;
    }
    return {list,steps};
  }

  async function fit({roomId,room,base,entry,total,settings,check,pause}){
    const limit=cents(settings.budget),key=entry.summary.standard;
    if(!limit||cents(total)<=limit||entry.invalid||entry.summary.incomplete||entry.summary.missing.length)return;
    check();
    const guard=safeguards(entry,settings),{configure,fullRoom}=FC.layoutOptions;
    const full={entry,base,total,options:settings,index:-1};
    let best=full,quotes=0;
    const wantsDrawer=targetDrawers(settings,key);
    function better(row){
      const price=cents(row.total),prior=cents(best.total);
      if(price>=cents(total))return false;
      if((price<=limit)!==(prior<=limit))return price<=limit;
      if(wantsDrawer&&!!drawerCount(row.entry)!==!!drawerCount(best.entry))return !!drawerCount(row.entry);
      if(price===prior)return row.index<best.index;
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
      if(better(row))best=row;
      return row;
    }
    // Price a different worktop footprint before cutting storage. Full quotes
    // include board rounding, corner hardware, labour and finishing services.
    const plans=[full];
    await pause();check();
    for(const recipe of alternatives(roomId,room,base,entry,settings,guard)){
      const row=await trial(recipe,-1);
      if(row)plans.push(row);
      if(cents(best.total)===limit)break;
    }
    const over=plans.filter(p=>cents(p.total)>limit).sort((a,b)=>a.total-b.total);
    const ladders=[];
    for(const plan of over){
      if(cents(best.total)===limit||quotes>=6)break;
      check();
      const {list,steps}=optionsFor(roomId,room,plan,settings,guard);
      if(!list.length)continue;
      const ladder={list,steps,high:plan,plan,limit:list.length};
      ladders.push(ladder);
      // Start with a minimum that still meets the functional requirements.
      while(ladder.limit&&quotes<6){
        const index=--ladder.limit;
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
    if(best===full)return;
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
      const recipe={base:best.base,options:{...best.options,profile:restored}};
      const row=await trial(recipe,best.index,k);
      if(k==='banks'&&row===best&&restored.banks<original.banks)restore.push(k);
    }
    const diff=['lower','upper','drawerCount'].map(k=>entry.summary[k]-best.entry.summary[k]);
    const labels=['dół','góra','szafki szufladowe'];
    const changed=diff.flatMap((n,i)=>n>0?[labels[i]+' −'+n]:[]);
    for(const name of entry.summary.extras)if(!best.entry.summary.extras.includes(name))changed.push('− '+name);
    if(settings.upper==='auto'&&best.options.upper==='standard'&&original?.upper==='double')
      best.entry.notes.push('Jeden rząd górnych szafek zamiast dwóch. Materiały pozostają zgodne ze standardem.');
    best.entry.notes.push('Dopasowanie do budżetu · '+[...changed,'oszczędność '+FC.layoutOptions.money(total-best.total)].join(' · ')+'.');
    return best;
  }
  FC.kitchenBudget={fit,safeguards};
})(window.FC);
