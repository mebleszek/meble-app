(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const horizontal=s=>s.kind==='led'&&s.plane!=='vertical';
  const end=r=>r.along+r.length;
  const aligned=(r,p)=>r.wallId===p.wallId&&r.elevation+r.height===p.elevation;
  function racks(room){
    const d=room?.drawing2d;
    if(!d?.placements||!FC.dishRack)return [];
    return (room.cabinets||[]).filter(FC.dishRack.is).flatMap(c=>{
      const p=d.placements.find(p=>p.cabinetId===c.id);
      if(!p)return [];
      const width=Math.round(c.width*10),depth=Math.round(c.depth*10);
      return [{c,p,width,depth,left:p.along,right:p.along+width}];
    });
  }
  function contains(surface,room){
    return horizontal(surface)&&racks(room).some(({c})=>surface.sections.some(r=>r.cabinetIds?.includes(c.id)));
  }
  function filler(d,p,x,left){
    for(const s of d.surfaces||[]){
      if(s.kind!=='side-filler')continue;
      for(const r of s.sections)if(r.wallId===p.wallId&&r.elevation<p.elevation+18&&r.elevation+r.height>=p.elevation&&
        Math.abs((left?end(r):r.along)-x)<4)return r.length;
    }
    return 0;
  }
  // Derived only. Keep the editable run, its links and allowances intact on disk.
  function project(s,room){
    if(!horizontal(s))return null;
    const all=racks(room);
    if(!all.length)return null;
    const d=room.drawing2d,work=s.work,lit=!work||!!work.lighting?.enabled;
    const sections=[],lights=[],errors=[];
    const others=(d.surfaces||[]).filter(x=>horizontal(x)&&x.id!==s.id).flatMap(x=>x.sections);
    const adjacent=(p,x,left)=>[...s.sections,...others].some(r=>aligned(r,p)&&(left?end(r):r.along)===x&&
      !all.some(a=>aligned(r,a.p)&&(left?a.right:a.left)===x));
    let touched=false;
    for(const r of s.sections){
      const onRun=all.filter(a=>aligned(r,a.p)).sort((a,b)=>a.left-b.left);
      const linked=all.filter(a=>r.cabinetIds?.includes(a.c.id));
      const inside=linked.filter(a=>aligned(r,a.p)).sort((a,b)=>a.left-b.left);
      if(linked.length!==inside.length){
        touched=true;
        errors.push('Sprawdź położenie panelu względem spodu szafki z ociekarką.');
      }
      const extendLeft=onRun.some(a=>a.right===r.along)&&!inside.some(a=>a.left===r.along);
      const extendRight=onRun.some(a=>a.left===end(r))&&!inside.some(a=>a.right===end(r));
      if(!inside.length&&!extendLeft&&!extendRight){
        sections.push(r);
        if(lit)lights.push(r);
        continue;
      }
      touched=true;
      const start=r.along-(extendLeft?18:0),finish=end(r)+(extendRight?18:0);
      let cursor=start;
      function panel(a,b){
        if(b<=a)return;
        const part={...r,along:a,length:b-a};
        if(r.cutAllowance){
          const allowance={...r.cutAllowance};
          if(a!==start)delete allowance.start;
          if(b!==finish)delete allowance.end;
          if(Object.keys(allowance).length)part.cutAllowance=allowance;
          else delete part.cutAllowance;
        }
        sections.push(part);
        if(lit)lights.push(part);
      }
      for(const {c,p,width,depth,left,right} of inside){
        if(p.rotation||left<r.along||right>end(r)){
          errors.push('Sprawdź położenie ociekarki i powiązanie z panelem po zmianie szafki.');
          continue;
        }
        const spec=FC.dishRack.selected(c);
        if(!spec){errors.push('Wybierz model ociekarki REJS.');continue;}
        const inner=width-36;
        const lead=cursor<left,trail=right<end(r)&&!inside.some(a=>a.left===right);
        if(lead)panel(cursor,left+18);
        const common={wallId:p.wallId,elevation:r.elevation,height:r.height,inset:r.inset,cabinetIds:[c.id]};
        // Cover the HDF groove and 20 mm of the extrusion. A deeper body leaves extra space behind the frame.
        const rearDepth=depth-FC.dishRack.frameDepth(spec,depth)+20+p.inset-r.inset;
        if(rearDepth<40||rearDepth>r.depth)errors.push('Zaślepka musi zasłaniać nut i krawędź stelaża. Sprawdź głębokość i odsunięcie panelu.');
        const rear={...common,along:left+18,length:inner,depth:rearDepth,rackPart:'rear',rackCabinet:c};
        const side=(x,isLeft)=>{
          const extra=filler(d,p,x,isLeft);
          sections.push({...common,along:isLeft?x-extra:x-18,length:18+extra,depth:r.depth,rackPart:'side'});
        };
        if(!lead&&!adjacent(p,left,true))side(left,true);
        sections.push(rear);
        if(!trail&&!adjacent(p,right,false))side(right,false);
        if(lit&&work?.rackLight==='rear'){
          if(work.profilePosition!=='back'||!FC.drawingSurfaces.profile(rear,work).fits)
            errors.push('LED w zaślepce wymaga tylnego położenia i miejsca na profil z kołnierzem. Wybierz przerwę lub profil na stelażu.');
          else lights.push(rear);
        }
        if(lit&&['frame','sensor'].includes(work?.rackLight)){
          lights.push({...common,along:left+18,length:inner,inset:p.inset+depth-26,depth:14,
            rackPart:'frame',sensor:work.rackLight==='sensor'});
        }
        cursor=right+(trail?-18:0);
      }
      panel(cursor,finish);
    }
    return touched?{sections,lights,errors}:null;
  }
  function requireValid(s,room){
    const plan=project(s,room);
    if(plan?.errors.length)throw Object.assign(Error(plan.errors[0]),{quoteValidation:true,code:'RACK_PANEL_INVALID',title:'Sprawdź panel pod ociekarką'});
    return plan;
  }
  FC.rackPanels={contains,project,requireValid};
})(window);
