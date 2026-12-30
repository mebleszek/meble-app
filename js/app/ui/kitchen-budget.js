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

  // Reductions are ordered by the owner's preferences, then by loss of storage.
  // Never move appliances, remove existing units or leave a hole in a run.
  function optionsFor(room,base,entry,settings){
    const {rules,chosen,drawers,locks=[]}=settings,key=entry.summary.standard;
    const included=k=>entry.summary.extras.includes(FC.layoutOptions.names[k]);
    const fixed=new Set([...chosen,...locks.flatMap(k=>stages[k]||[]).filter(included)]);
    if(fixed.has('servo'))fixed.add('sorter');
    const protectUpper=['rack','glass','led','lift'].some(k=>fixed.has(k));
    const banks=drawerCount(entry),keepBanks=locks.includes('quantity')||drawers!=='auto';
    const list=[],steps=new Set();
    const omit=new Set();
    let options=settings;
    const save=(part,layout=base)=>{
      options={...options,...part};
      list.push({base:layout,options,omit:new Set(omit)});
    };
    const equipment=change=>{
      if(!rules[key])return;
      steps.add(Object.keys(change)[0]);
      save({profile:{...(options.profile||rules[key]),...change}});
    };
    const remove=k=>{
      if(k!=='pantry'&&included(k)&&!fixed.has(k)&&rules[key]?.[k])equipment({[k]:false});
    };
    for(const stage of rules.order){
      if(locks.includes(stage))continue;
      for(const k of stages[stage]||[])remove(k);
      if(stage==='quantity'&&!keepBanks){
        for(let i=banks-1;i>=Number(fixed.has('cutlery'));i--){
          if(rules[key])equipment({banks:i});
          else save({drawers:i?'one':'none'});
        }
      }
    }
    for(const k of ['cutlery','sorter','rack','lift'])remove(k);
    if(!(settings.sameLayout&&settings.standard==='compare')){
      const mandatory=new Set(Object.values(base.locations).filter(Boolean).map(p=>p.cabinetId));
      const ids=new Set(entry.cabinets.map(c=>c.id));
      const placed=new Map(base.drawing.placements.map(p=>[p.cabinetId,p]));
      const initial=workspace(base,rules);
      const keep=new Set();
      for(const k of ['rack','glass','led','lift']){
        if(!fixed.has(k))continue;
        const cab=entry.cabinets.find(c=>c.type==='wisząca'&&(c.details.layoutExtra?.kind===k||
          k==='led'&&c.details.cabinetLed||k==='lift'&&c.subType==='uchylne'));
        const pos=placed.get(cab?.id)||entry.added.find(p=>p.cabinetId===cab?.id);
        if(pos)for(const c of base.cabinets){
          const p=placed.get(c.id);
          if(c.type==='wisząca'&&p?.wallId===pos.wallId&&p.along===pos.along)keep.add(c.id);
        }
      }
      const upper=c=>c.type==='wisząca';
      const optional=c=>c.subType==='standardowa'&&!mandatory.has(c.id)&&
        (!c.details.kitchen?.pantry||!fixed.has('pantry')&&!fixed.has('pantryLed'));
      for(const type of ['wisząca','stojąca']){
        if(type==='wisząca'&&settings.upper!=='auto')continue;
        const units=base.cabinets.filter(c=>c.type===type&&ids.has(c.id)&&placed.has(c.id));
        const existing=room.cabinets.filter(c=>c.type===type&&placed.has(c.id));
        const active=()=>units.filter(c=>!omit.has(c.id));
        const blocked=new Set();
        while(true){
          const rows=active(),ends=rows.filter(c=>{
            if(!optional(c)||blocked.has(c.id)||keep.has(c.id))return false;
            const p=placed.get(c.id);
            const line=[...rows,...existing].filter(other=>placed.get(other.id).wallId===p.wallId);
            return line.every(other=>placed.get(other.id).along>=p.along)||line.every(other=>placed.get(other.id).along<=p.along);
          });
          // Prefer to free a narrow end, keeping the longer continuous run.
          const c=ends.sort((a,b)=>a.width-b.width)[0];
          if(!c)break;
          if(upper(c)&&protectUpper&&rows.filter(x=>x.subType==='standardowa').length<=1)break;
          omit.add(c.id);
          const next=FC.drawingLayoutSuggestions.trim(room,base,omit);
          if(!next||(!upper(c)&&(!active().some(x=>x.subType!=='zmywarkowa'&&x.subType!=='lodowkowa')||workspace(next,rules).some((n,i)=>n<initial[i])))){
            omit.delete(c.id);blocked.add(c.id);continue;
          }
          save(upper(c)&&!active().some(x=>x.subType!=='okap')?{upper:'none'}:{},next);
        }
        if(type==='wisząca'&&!protectUpper&&options.upper!=='none'&&units.some(c=>c.subType!=='okap')){
          save({upper:'none'},list.at(-1)?.base||base);
        }
      }
    }
    return {list,steps,valid:row=>!row.invalid&&!row.summary.incomplete&&!row.summary.missing.length&&
      (!keepBanks||drawerCount(row)>=banks)&&[...fixed].every(k=>row.summary.extras.includes(FC.layoutOptions.names[k]))};
  }

  async function fit({roomId,room,base,entry,total,settings,check,pause}){
    const limit=cents(settings.budget),key=entry.summary.standard;
    if(!limit||cents(total)<=limit||entry.invalid||entry.summary.incomplete||entry.summary.missing.length)return;
    check();
    const {list,steps,valid}=optionsFor(room,base,entry,settings);
    const {configure,fullRoom}=FC.layoutOptions;
    const full={entry,base,total,options:settings,index:-1};
    let best=full;
    // The full calculator includes sheet rounding and labour. Only complete quotes compete.
    const tested=new Set();
    let quotes=0;
    async function trial(recipe,index,restore){
      check();
      const candidate=configure(roomId,room,recipe.base,recipe.options,key);
      if(!valid(candidate))return;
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
      const price=cents(row.total),prior=cents(best.total);
      if(prior>limit?price<prior:price<=limit&&(price>prior||price===prior&&index<best.index))best=row;
      return row;
    }
    // Bracket the limit, then refine between two real quotes. Keep the best even
    // when an extra cut, handle or board makes the next smaller layout dearer.
    let high=full,low;
    while(quotes<6&&cents(best.total)!==limit){
      const end=low?.index??list.length;
      const available=list.map((_,i)=>i).filter(i=>i>high.index&&i<end&&!tested.has(i));
      if(!available.length)break;
      const fraction=low?(high.total-settings.budget)/(high.total-low.total):1;
      const target=high.index+(end-high.index)*fraction;
      const i=available.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];
      const row=await trial(list[i],i);
      tested.add(i);
      if(!row)continue;
      if(cents(row.total)>limit)high=row;
      else low=row;
      if(!low&&i===list.length-1&&i>0&&quotes<6){
        const neighbor=await trial(list[i-1],i-1);
        tested.add(i-1);
        if(neighbor&&cents(neighbor.total)<=limit){low=neighbor;high=full;}
      }
    }
    // A cabinet can cost much more than a drawer set. Use remaining headroom
    // for equipment on the retained cabinets, without changing the materials.
    if(best===full)return;
    const roomForMore=()=>quotes<8&&cents(best.total)<limit;
    if(roomForMore()&&best.options.upper==='none'&&settings.upper==='auto'){
      const retained=base.cabinets.filter(c=>c.type==='wisząca'&&c.subType==='standardowa'&&
        entry.cabinets.some(x=>x.id===c.id));
      const last=retained.filter(c=>best.omit.has(c.id)).at(-1)||retained.at(-1);
      if(last&&base.cabinets.some(c=>c.type==='stojąca'&&best.omit.has(c.id))){
        const omit=new Set([...best.omit,...retained.map(c=>c.id)]);
        omit.delete(last.id);
        const layout=FC.drawingLayoutSuggestions.trim(room,base,omit);
        if(layout)await trial({base:layout,options:{...best.options,upper:'auto'},omit},best.index);
      }
    }
    const original=settings.rules[key];
    // If just one reduction was enough, try keeping it and dropping a smaller extra instead.
    if(best.index===0&&roomForMore()&&best.options.profile&&steps.size>1){
      const other=[...steps].at(-1);
      if(other!=='banks')await trial({base,options:{...settings,profile:{...original,[other]:false}},omit:new Set()},0);
    }
    const restore=[...steps].sort((a,b)=>Number(b==='banks')-Number(a==='banks'));
    for(const k of restore){
      if(!roomForMore())break;
      const profile=best.options.profile;
      if(!profile||profile[k]===original[k])continue;
      const restored={...profile,[k]:k==='banks'?profile.banks+1:original[k]};
      const recipe={base:best.base,options:{...best.options,profile:restored},omit:best.omit};
      const row=await trial(recipe,best.index,k);
      if(k==='banks'&&row===best&&restored.banks<original.banks)restore.push(k);
    }
    const diff=['lower','upper','drawerCount'].map(k=>entry.summary[k]-best.entry.summary[k]);
    const labels=['dół','góra','szafki szufladowe'];
    const changed=diff.flatMap((n,i)=>n>0?[labels[i]+' −'+n]:[]);
    for(const name of entry.summary.extras)if(!best.entry.summary.extras.includes(name))changed.push('− '+name);
    best.entry.notes.push('Dopasowanie do budżetu · '+[...changed,'oszczędność '+FC.layoutOptions.money(total-best.total)].join(' · ')+'.');
    return best;
  }
  FC.kitchenBudget={fit};
})(window.FC);
