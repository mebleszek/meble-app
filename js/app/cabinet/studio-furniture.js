(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const subtype='mebel_niestandardowy';
  const categories=Object.freeze(['Stoły','Biurka','Regały','Szafy','Garderoby','Komody','Szafki','Biblioteczki',
    'Meble RTV','Kuchnie','Łazienki','Przedpokoje','Witryny','Kredensy','Bufety','Konsole','Ławki','Siedziska',
    'Łóżka','Zagłówki','Stoliki','Szafki nocne','Półki','Organizery','Kontenerki','Wyspy','Barki','Zabudowy wnęk',
    'Zabudowy pod schodami','Zabudowy pod skosem','Spiżarnie','Meble do pralni','Meble warsztatowe','Meble biurowe',
    'Meble dziecięce','Meble sklepowe','Recepcje','Ekspozytory','Meble modułowe','Meble wolnostojące','Inne']);
  const edgeKeys=['w1','w2','h1','h2'];
  const planes=['xy','xz','yz'];
  const dimensions=['x','y','z'];
  const emptyEdges=()=>({w1:false,w2:false,h1:false,h2:false});
  const recipes={bookcase:'Regał',cabinet:'Szafka',wardrobe:'Szafa',desk:'Biurko z kontenerkiem',table:'Stół z bokami',drawer:'Skrzynka szuflady'};
  const fail=(code,message)=>{throw Object.assign(Error(message),{code});};
  const invalid=message=>fail('STUDIO_INVALID_MODEL',message);
  const isCabinet=cab=>cab?.subType===subtype;
  const id=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(value)&&!['constructor','prototype','__proto__'].includes(value);
  const name=value=>typeof value==='string'&&value.trim().length>0&&value.length<=160;
  const mm=(value,min)=>Number.isSafeInteger(value)&&value>=min&&value<=20000;
  const closed=(value,keys,optional=[])=>value&&typeof value==='object'&&!Array.isArray(value)
    &&keys.every(key=>Object.hasOwn(value,key))&&Object.keys(value).every(key=>keys.includes(key)||optional.includes(key));

  const rectangle=(a,b,x=0,y=0)=>[[x,y],[x+a,y],[x+a,y+b],[x,y+b]];
  const edgesOf=outline=>outline.map((point,index)=>[point,outline[(index+1)%outline.length]]);
  const cross=([ax,ay],[bx,by],[cx,cy])=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  const insideSegment=(p,[a,b])=>p.every((n,i)=>n>=Math.min(a[i],b[i])&&n<=Math.max(a[i],b[i]));
  function intersects([a,b],[c,d]){
    const ab=cross(a,b,c),ad=cross(a,b,d),ca=cross(c,d,a),cb=cross(c,d,b);
    return ab*ad<0&&ca*cb<0||(!ab&&insideSegment(c,[a,b]))||(!ad&&insideSegment(d,[a,b]))
      ||(!ca&&insideSegment(a,[c,d]))||(!cb&&insideSegment(b,[c,d]));
  }
  function inside(point,outline){
    const [x,y]=point;
    return edgesOf(outline).reduce((yes,[[a,b],[c,d]])=>(b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a?!yes:yes,false);
  }
  function holeOutline(hole,clearance=1){
    if(hole.diameter===undefined)return rectangle(hole.a,hole.b,hole.x,hole.y);
    const radius=hole.diameter*clearance/2;
    return Array.from({length:32},(_,i)=>{
      const angle=i*Math.PI/16;
      return [hole.x+radius*Math.cos(angle),hole.y+radius*Math.sin(angle)];
    });
  }
  function outlines(part){
    return part.profile?[part.profile.outline,...part.profile.holes.map(h=>holeOutline(h))]:[rectangle(part.a,part.b)];
  }
  function validateProfile(part){
    const {profile,a,b}=part;
    if(!closed(profile,['outline','holes','pcv'])||!Array.isArray(profile.outline)||profile.outline.length<3||profile.outline.length>32
      ||!Array.isArray(profile.holes)||profile.holes.length>12||!Array.isArray(profile.pcv)
      ||profile.pcv.length!==profile.outline.length||Array.from(profile.pcv).some(value=>typeof value!=='boolean')){
      invalid('Sprawdź kontur i krawędzie formatki „'+part.name+'”.');
    }
    const {outline,holes}=profile;
    if(Array.from(outline).some(point=>!Array.isArray(point)||point.length!==2||!mm(point[0],0)||point[0]>a||!mm(point[1],0)||point[1]>b)
      ||!outline.some(p=>p[0]===0)||!outline.some(p=>p[0]===a)||!outline.some(p=>p[1]===0)||!outline.some(p=>p[1]===b)){
      invalid('Obrys „'+part.name+'” musi mieścić się w polu A × B i dotykać jego czterech boków.');
    }
    const sides=edgesOf(outline);
    if(new Set(outline.map(point=>point.join(','))).size!==outline.length||sides.some(([p,q],i)=>!cross(p,q,outline[(i+2)%outline.length]))
      ||sides.some((edge,i)=>sides.slice(i+2).some((other,j)=>!(i===0&&j===sides.length-3)&&intersects(edge,other)))){
      invalid('Kontur „'+part.name+'” musi być prostą zamkniętą linią bez przecięć.');
    }
    const inner=[];
    for(const hole of holes){
      const rectangular=closed(hole,['x','y','a','b'])&&mm(hole.a,1)&&mm(hole.b,1);
      const round=closed(hole,['x','y','diameter'])&&mm(hole.diameter,1);
      if((!rectangular&&!round)||!mm(hole.x,1)||!mm(hole.y,1))invalid('Podaj pełne wymiary otworu w „'+part.name+'”.');
      // The circumscribed margin makes the boundary check conservative for a circle.
      const loop=holeOutline(hole,1/Math.cos(Math.PI/32)),edges=edgesOf(loop);
      if(!loop.every(point=>inside(point,outline))||edges.some(edge=>sides.some(side=>intersects(edge,side)))
        ||inner.some(previous=>inside(previous[0],loop)||inside(loop[0],previous)
          ||edgesOf(previous).some(side=>edges.some(edge=>intersects(edge,side))))){
        invalid('Otwory w „'+part.name+'” nie mogą się stykać, przecinać ani wychodzić za obrys.');
      }
      inner.push(loop);
    }
  }
  function validateGeometry(part){
    if(part.profile!==undefined)validateProfile(part);
    if(part.allowance!==undefined&&!closedAllowance(part.allowance))invalid('Sprawdź naddatki formatki „'+part.name+'”.');
    const r=part.relief;
    if(r!==undefined&&(!closed(r,['x','y','a','b','face','depth'])||!mm(r.x,0)||!mm(r.y,0)||!mm(r.a,1)||!mm(r.b,1)
      ||r.x+r.a>part.a||r.y+r.b>part.b||!['low','high'].includes(r.face)||!mm(r.depth,1)||r.depth>=part.thickness)){
      invalid('Sprawdź wpust formatki „'+part.name+'”.');
    }
  }
  function edgeLength(part){
    return part.profile?edgesOf(part.profile.outline).reduce((total,[[x,y],[a,b]],i)=>
      total+(part.profile.pcv[i]?Math.hypot(a-x,b-y):0),0):0;
  }

  // Trapezoids split the finished contour into a solid face without filling holes.
  function tiles(part){
    const loops=outlines(part);
    const cuts=[...new Set(loops.flatMap(loop=>loop.map(p=>p[0])))].sort((a,b)=>a-b);
    const segments=loops.flatMap(edgesOf);
    const crossAt=([[ax,ay],[bx,by]],x)=>ay+(x-ax)*(by-ay)/(bx-ax);
    return cuts.slice(1).flatMap((right,i)=>{
      const left=cuts[i],x=(left+right)/2;
      const spans=segments.filter(([[a],[b]])=>Math.min(a,b)<x&&Math.max(a,b)>x).sort((a,b)=>crossAt(a,x)-crossAt(b,x));
      const pieces=[];
      for(let j=0;j+1<spans.length;j+=2){
        const [bottom,top]=spans.slice(j,j+2);
        pieces.push([[left,crossAt(bottom,left)],[right,crossAt(bottom,right)],[right,crossAt(top,right)],[left,crossAt(top,left)]]);
      }
      return pieces;
    });
  }

  function overlap(a,b){
    const aaSize=size(a),bbSize=size(b);
    if(!dimensions.every(axis=>a[axis]<b[axis]+bbSize[axis]&&b[axis]<a[axis]+aaSize[axis]))return false;
    function fitsRelief(part){
      const relief=part.relief;
      if(!relief)return false;
      const [u,v]=part.plane,normal=dimensions.find(axis=>axis!==u&&axis!==v);
      const offset=relief.face==='high'?part.thickness-relief.depth:0;
      const pocket={[u]:[relief.x,relief.a],[v]:[relief.y,relief.b],[normal]:[offset,relief.depth]};
      return dimensions.every(axis=>{
        const [from,length]=pocket[axis],start=part[axis]+from;
        return Math.max(a[axis],b[axis])>=start&&Math.min(a[axis]+aaSize[axis],b[axis]+bbSize[axis])<=start+length;
      });
    }
    if(fitsRelief(a)||fitsRelief(b))return false;
    if(!a.profile&&!b.profile)return true;
    const world=part=>tiles(part).map(tile=>tile.map(point=>point.map((n,i)=>n+part[part.plane[i]])));
    const aa=world(a),bb=world(b),range=items=>[Math.min(...items),Math.max(...items)];
    const intersect=([l,r],[s,t])=>Math.min(r,t)-Math.max(l,s)>1e-8;
    if(a.plane===b.plane)return aa.some(c=>bb.some(d=>[...edgesOf(c),...edgesOf(d)].every(([[x,y],[u,v]])=>{
      if(x===u&&y===v)return true;
      const project=points=>range(points.map(([p,q])=>(y-v)*p+(u-x)*q));
      return intersect(project(c),project(d));
    })));
    const shared=[...a.plane].find(axis=>b.plane.includes(axis));
    function segments(part,other,polygons){
      const own=part.plane.replace(shared,''),sharedIndex=part.plane.indexOf(shared),ownIndex=1-sharedIndex;
      const low=other[own],high=low+other.thickness;
      return polygons.flatMap(tile=>{
        const [start,end]=range(tile.map(p=>p[ownIndex]));
        if(!intersect([start,end],[low,high]))return [];
        const values=tile.filter(p=>p[ownIndex]>=low&&p[ownIndex]<=high).map(p=>p[sharedIndex]);
        for(const [p,q] of edgesOf(tile)){
          if(p[ownIndex]===q[ownIndex])continue;
          for(const boundary of [low,high]){
            const ratio=(boundary-p[ownIndex])/(q[ownIndex]-p[ownIndex]);
            if(ratio>0&&ratio<1)values.push(p[sharedIndex]+ratio*(q[sharedIndex]-p[sharedIndex]));
          }
        }
        return [range(values)];
      });
    }
    const left=segments(a,b,aa),right=segments(b,a,bb);
    return left.some(c=>right.some(d=>intersect(c,d)));
  }

  function size(part){
    const {plane,a,b,thickness}=part;
    if(plane==='xy')return {x:a,y:b,z:thickness};
    if(plane==='xz')return {x:a,y:thickness,z:b};
    return {x:thickness,y:a,z:b};
  }

  function validate(model){
    if(!closed(model,['id','name','category','parts','connections','operations','noWork'],['recipe','hardware','imports','edgeMode','groups','cutting'])||!id(model.id)||!name(model.name)){
      invalid('Podaj nazwę mebla.');
    }
    if(!categories.includes(model.category))invalid('Wybierz kategorię mebla.');
    if(model.edgeMode!==undefined&&!['body','front'].includes(model.edgeMode))invalid('Sprawdź sposób rozliczenia PCV.');
    if(model.cutting!==undefined&&(!closed(model.cutting,[],Object.keys(model.cutting||{}))||
      Object.entries(model.cutting).length>100||Object.entries(model.cutting).some(([key,mode])=>!id(key)||!['own','supplier'].includes(mode)))){
      invalid('Sprawdź miejsca cięcia materiałów.');
    }
    if(!Array.isArray(model.parts)||!model.parts.length||model.parts.length>100)invalid('Dodaj od 1 do 100 formatek.');
    const ids=new Set();
    for(const part of model.parts){
      if(!closed(part,['id','name','x','y','z','a','b','thickness','plane','materialId','grain','edges'],['profile','allowance','role','kind','relief','shelf'])
        ||!id(part.id)||ids.has(part.id)||!name(part.name)||!id(part.materialId)||!planes.includes(part.plane)
        ||!dimensions.every(axis=>mm(part[axis],0))||![part.a,part.b,part.thickness].every(n=>mm(n,1))
        ||!['default','horizontal','vertical','none'].includes(part.grain)||!closed(part.edges,edgeKeys)
        ||!edgeKeys.every(key=>typeof part.edges[key]==='boolean'))invalid('Sprawdź dane formatki: '+(part?.name||'bez nazwy')+'.');
      ids.add(part.id);
      validateGeometry(part);
      if(part.role!==undefined&&!id(part.role))invalid('Sprawdź rolę formatki „'+part.name+'”.');
      if(part.kind!==undefined&&!['front','body'].includes(part.kind))invalid('Sprawdź rodzaj formatki „'+part.name+'”.');
      if(part.shelf!==undefined&&part.shelf!==true)invalid('Sprawdź przeznaczenie półki „'+part.name+'”.');
    }
    for(const [index,left] of model.parts.entries()){
      const conflict=model.parts.slice(index+1).find(right=>overlap(left,right));
      if(conflict)invalid('Formatki „'+left.name+'” i „'+conflict.name+'” przecinają się.');
    }
    for(const [key,endpoints] of [['connections',['from','to']],['operations',['partId']]]){
      if(!Array.isArray(model[key])||model[key].length>200)invalid('Sprawdź liczbę połączeń i czynności.');
      const unique=new Set();
      const assignments=new Set();
      for(const row of model[key]){
        if(!closed(row,['id','rateId','qty',...endpoints])||!id(row.id)||unique.has(row.id)||!id(row.rateId)
          ||!Number.isFinite(row.qty)||!(row.qty>0&&row.qty<=10000)||!endpoints.every(field=>ids.has(row[field]))||row.from===row.to&&key==='connections'){
          invalid('Sprawdź wybrane formatki, pozycję cennika i ilość.');
        }
        unique.add(row.id);
        const assignment=[row.rateId,...endpoints.map(field=>row[field]).sort()].join('/');
        if(assignments.has(assignment))invalid('Ta czynność jest już przypisana do wybranych formatek. Zmień jej ilość.');
        assignments.add(assignment);
      }
    }
    if(typeof model.noWork!=='boolean'||(model.noWork&&(model.connections.length||model.operations.length)))invalid('Sprawdź zakres robocizny.');
    if(model.recipe!==undefined)validateRecipe(model.recipe);
    if(model.hardware!==undefined){
      if(!Array.isArray(model.hardware)||model.hardware.length>100)invalid('Sprawdź listę okuć.');
      const used=new Set();
      for(const row of model.hardware){
        if(!closed(row,['id','partId','sku','qty'])||!id(row.id)||used.has(row.id)||!ids.has(row.partId)||!id(row.sku)
          ||!Number.isSafeInteger(row.qty)||row.qty<1||row.qty>10000)invalid('Wskaż konkretne okucie, formatkę i liczbę sztuk.');
        used.add(row.id);
      }
    }
    if(model.imports!==undefined)validateImports(model);
    if(model.groups!==undefined){
      const members=new Set(),groups=new Set();
      if(!Array.isArray(model.groups)||model.groups.length>50)invalid('Sprawdź strukturę zespołu.');
      for(const row of model.groups){
        if(!closed(row,['id','name','partIds'])||!id(row.id)||groups.has(row.id)||!name(row.name)
          ||!Array.isArray(row.partIds)||!row.partIds.length)invalid('Sprawdź podzespoły mebla.');
        groups.add(row.id);
        for(const member of row.partIds){
          if(!ids.has(member)||members.has(member))invalid('Każda formatka może należeć do jednego podzespołu.');
          members.add(member);
        }
      }
    }
    return model;
  }

  function validateImports(model){
    if(!Array.isArray(model.imports)||model.imports.length>30||model.noWork&&model.imports.length)invalid('Sprawdź przypisania robocizny z szafek.');
    const assigned=new Set(),names=new Set();
    for(const entry of model.imports){
      if(!closed(entry,['id','label','members','work'],['unresolved'])||!id(entry.id)||names.has(entry.id)||!name(entry.label)
        ||!Array.isArray(entry.members)||!entry.members.length||entry.members.length>100||!Array.isArray(entry.work)||entry.work.length>200){
        invalid('Sprawdź dane szafki przeniesionej do Studio.');
      }
      names.add(entry.id);
      if(entry.unresolved!==undefined&&!name(entry.unresolved))invalid('Sprawdź komunikat konwersji.');
      for(const row of entry.members){
        if(!closed(row,['partId','materialId','plane','kind','a','b','thickness','x','y','z','finish'])||!id(row.partId)||assigned.has(row.partId)
          ||!id(row.materialId)||!planes.includes(row.plane)||!['front','body'].includes(row.kind)
          ||!name(row.finish)
          ||![row.a,row.b,row.thickness].every(n=>mm(n,1))||!dimensions.every(axis=>mm(row[axis],0))){
          invalid('Nieprawidłowa formatka w przeniesionej robociźnie.');
        }
        assigned.add(row.partId);
      }
      for(const row of entry.work){
        if(!closed(row,['rateId','qty','volumeM3'])||!id(row.rateId)||!Number.isFinite(row.qty)||row.qty<0||row.qty>10000
          ||!Number.isFinite(row.volumeM3)||row.volumeM3<0||row.volumeM3>64000){
          invalid('Niepotwierdzona ilość robocizny źródłowej.');
        }
      }
    }
  }
  function importMembers(parts){
    const origin=Object.fromEntries(dimensions.map(axis=>[axis,Math.min(...parts.map(part=>part[axis]))]));
    return parts.map(part=>({
      partId:part.id,materialId:part.materialId,plane:part.plane,kind:part.kind||'body',a:part.a,b:part.b,thickness:part.thickness,
      x:part.x-origin.x,y:part.y-origin.y,z:part.z-origin.z,
      finish:JSON.stringify([part.grain,edgeKeys.map(key=>part.edges[key]),allowanceEdges.map(key=>part.allowance?.[key]||0),
        part.relief&&['x','y','a','b','face','depth'].map(key=>part.relief[key])])
    }));
  }
  function importMatches(model,entry){
    const parts=entry.members.map(member=>model.parts.find(part=>part.id===member.partId));
    if(parts.some(part=>!part||part.profile))return false;
    return importMembers(parts).every((part,index)=>Object.keys(part).every(key=>part[key]===entry.members[index][key]));
  }
  function importedLabor(model,defs,api,rates){
    const catalog=defs.map(row=>api.normalizeDefinition(row));
    return (model.imports||[]).flatMap(entry=>{
      if(entry.unresolved)fail('STUDIO_IMPORT_UNCONFIRMED',entry.unresolved);
      if(!importMatches(model,entry)){
        fail('STUDIO_IMPORT_CHANGED','Zmieniono konstrukcję „'+entry.label+'”. Odłącz robociznę źródłową i przypisz właściwe czynności.');
      }
      return entry.work.map((row,index)=>{
        const matches=catalog.filter(def=>def.id===row.rateId&&def.active!==false&&!def.isHourlyRate);
        const calc=matches.length===1&&api.calculateDefinition(matches[0],{quantity:row.qty,volumeM3:row.volumeM3,hourlyRates:rates});
        if(!calc||!Number.isFinite(calc.total)||!Number.isFinite(calc.pricedHours)){
          fail('STUDIO_LABOR_UNCONFIRMED','Sprawdź normę „'+row.rateId+'” przeniesioną z szafki.');
        }
        return {id:entry.id+'-'+index,calc,imported:true};
      });
    });
  }

  const allowanceEdges=['start','end','near','far'];
  const closedAllowance=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length>0
    &&Object.entries(value).every(([key,amount])=>allowanceEdges.includes(key)&&mm(amount,1));

  function validateInterior(root){
    const seen=new Set();
    function visit(node,depth){
      if(depth>6||seen.size>=45||!id(node?.id)||node.id.length>32||seen.has(node.id))invalid('Sprawdź strukturę komór wzorca.');
      seen.add(node.id);
      if(node.axis!==undefined){
        if(!closed(node,['id','axis','first','second','fixedMm','share'])||!dimensions.includes(node.axis)
          ||!mm(node.fixedMm,0)||!Number.isInteger(node.share)||node.share<0||node.share>99)invalid('Sprawdź podział komory.');
        visit(node.first,depth+1);visit(node.second,depth+1);
      }else if(!closed(node,['id','shelves','inset','clearance','front','fronts'])||!mm(node.shelves,0)||node.shelves>12
        ||!mm(node.inset,0)||!mm(node.clearance,0)||!['none','left','right','flap','drawers','fixed','doors'].includes(node.front)
        ||!mm(node.fronts,1)||node.fronts>8)invalid('Sprawdź wyposażenie komory.');
    }
    visit(root,0);
  }

  function validateRecipe(value){
    if(!closed(value,['kind','width','depth','height','thickness','materialId','bays','shelves','fronts','gap','pedestal'],['interior','crowns','back','topHeightRight'])
      ||!Object.hasOwn(recipes,value.kind)||!id(value.materialId)||![value.width,value.depth,value.height,value.thickness].every(n=>mm(n,1))
      ||!mm(value.bays,1)||value.bays>8||!mm(value.shelves,0)||value.shelves>12||!mm(value.fronts,0)||value.fronts>8
      ||!mm(value.gap,0)||!mm(value.pedestal,0))invalid('Sprawdź wymiary, materiał i podziały wzorca.');
    if(value.interior!==undefined)validateInterior(value.interior);
    if(value.crowns!==undefined&&!['inside','overlay'].includes(value.crowns)
      ||value.back!==undefined&&!['none','internal','external'].includes(value.back)
      ||value.topHeightRight!==undefined&&!mm(value.topHeightRight,1))invalid('Sprawdź budowę korpusu wzorca.');
    return value;
  }

  function generate(recipe,uid,existing=[],previous){
    const {kind,width:w,depth:d,height:h,thickness:t,materialId,bays,shelves,fronts,gap,pedestal}=validateRecipe(recipe);
    const parts=[];
    function add(role,name,plane,x,y,z,a,b,profile){
      if(parts.length>=100||![a,b,t].every(n=>mm(n,1))||![x,y,z].every(n=>mm(n,0))){
        invalid('Te wymiary nie mieszczą podziałów wzorca lub przekraczają 100 formatek.');
      }
      const historicalRole=role.replace(/^divider-split-(\d+)$/,'divider-$1').replace(/^shelf-bay-(\d+-\d+)$/,'shelf-$1');
      const prior=existing.find(part=>part.role===role)||existing.find(part=>part.role===historicalRole);
      const localMaterial=prior&&previous&&prior.materialId!==previous.materialId;
      if(localMaterial&&prior.thickness!==t)invalid('Grubość materiału formatki „'+prior.name+'” musi odpowiadać wzorcowi.');
      if(!profile&&prior?.profile&&(prior.a!==a||prior.b!==b))invalid('Przed zmianą wymiarów wzorca usuń kontur formatki „'+prior.name+'” albo odłącz wzorzec.');
      const shape=profile?{profile:{...profile,holes:prior?.profile?.holes||[],pcv:prior?.profile?.pcv||profile.pcv}}:{};
      parts.push({...prior,...shape,id:prior?.id||uid(),name:prior?.name||name,role,plane,x,y,z,a,b,thickness:t,materialId:localMaterial?prior.materialId:materialId,
        ...(role.startsWith('shelf-')?{shelf:true}:{}),
        kind:prior?.kind||(role.startsWith('front-')?'front':'body'),
        grain:prior?.grain||'default',edges:prior?.edges||emptyEdges()});
    }
    function body(width,depth,height,y,rooms,shelfCount,doors,back){
      const clear=width-(rooms+1)*t,openHeight=height-2*t,usable=depth-(back?t:0);
      if(clear<rooms||openHeight<1||usable<1)invalid('Brakuje miejsca na korpus i wybrane podziały.');
      add('left','Bok lewy','yz',0,y,0,depth,height);
      add('right','Bok prawy','yz',width-t,y,0,depth,height);
      add('bottom','Wieniec dolny','xy',t,y,0,width-2*t,usable);
      add('top','Wieniec górny','xy',t,y,height-t,width-2*t,usable);
      if(back)add('back','Plecy','xz',t,y+usable,0,width-2*t,height);
      for(let room=0;room<rooms;room++){
        const begin=(room+1)*t+Math.floor(room*clear/rooms);
        const end=(room+1)*t+Math.floor((room+1)*clear/rooms);
        if(room+1<rooms)add('divider-'+room,'Przegroda '+(room+1),'yz',end,y,t,usable,openHeight);
        const rise=openHeight-shelfCount*t;
        if(rise<shelfCount+1)invalid('Brakuje wysokości na półki.');
        for(let index=0;index<shelfCount;index++){
          add('shelf-'+room+'-'+index,'Półka '+(room+1)+'.'+(index+1),'xy',begin,y,t+index*t+Math.floor((index+1)*rise/(shelfCount+1)),end-begin,usable);
        }
      }
      const leaves=width-(doors+1)*gap;
      for(let index=0;index<doors;index++){
        const from=Math.floor(index*leaves/doors),to=Math.floor((index+1)*leaves/doors);
        add('front-'+index,'Front '+(index+1),'xz',gap*(index+1)+from,y-t,gap,to-from,height-2*gap);
      }
    }
    if(recipe.interior||recipe.crowns||recipe.back||recipe.topHeightRight){
      if(!['bookcase','cabinet','wardrobe','desk'].includes(kind))invalid('Ten wzorzec nie ma komór korpusu.');
      FC.studioParametric.build(recipe,add,invalid);
    }else if(kind==='desk'||kind==='table'){
      const y=kind==='desk'&&fronts?t:0;
      if(d-y<=0)invalid('Brakuje miejsca na kontenerek pod blatem.');
      if(kind==='desk'){
        if(pedestal<=2*t||pedestal+t>=w)invalid('Podaj szerokość kontenerka, która zostawia miejsce na nogi.');
        body(pedestal,d-y,h-t,y,1,shelves,fronts,false);
      }else add('left','Podpora lewa','yz',0,0,0,d,h-t);
      add('support','Podpora prawa','yz',w-t,0,0,d,h-t);
      add('worktop','Blat','xy',0,0,h-t,w,d);
    }else if(kind==='drawer'){
      add('bottom','Dno szuflady','xy',0,0,0,w,d);
      add('left','Bok lewy','yz',0,0,t,d,h-t);
      add('right','Bok prawy','yz',w-t,0,t,d,h-t);
      add('front','Ścianka przednia','xz',t,0,t,w-2*t,h-t);
      add('back','Ścianka tylna','xz',t,d-t,t,w-2*t,h-t);
    }else body(w,d-(fronts?t:0),h,fronts?t:0,bays,shelves,fronts,kind!=='bookcase');
    return parts;
  }

  function resize(model,target){
    const box=bounds(validate(model));
    if(!dimensions.every(axis=>mm(target[axis],1)))invalid('Podaj nowe wymiary w pełnych milimetrach.');
    if(model.recipe&&(model.recipe.interior||model.recipe.crowns||model.recipe.back||model.recipe.topHeightRight)){
      if(model.recipe.topHeightRight)invalid('Zmień wysokość lewą i prawą w parametrach zabudowy pod skosem.');
      const recipe={...model.recipe,width:target.x,depth:target.y,height:target.z};
      const generateId=()=>fail('STUDIO_INVALID_MODEL','Użyj parametrów wzorca, żeby dodać brakujące formatki.');
      const next={...model,recipe,parts:[...generate(recipe,generateId,model.parts,model.recipe),...model.parts.filter(part=>!part.role)]};
      const result=bounds(next);
      if(dimensions.some(axis=>result[axis]!==target[axis]))invalid('Części dodane osobno wykraczają poza nowy wymiar mebla.');
      return validate(next);
    }
    const transform={};
    for(const axis of dimensions){
      const ranges=model.parts.filter(part=>!part.plane.includes(axis))
        .map(part=>[part[axis],part[axis]+part.thickness]).sort((a,b)=>a[0]-b[0]);
      const fixed=[];
      for(const range of ranges){
        const previous=fixed.at(-1);
        if(previous&&range[0]<=previous[1])previous[1]=Math.max(previous[1],range[1]);
        else fixed.push(range);
      }
      const total=fixed.reduce((sum,[a,b])=>sum+b-a,0),free=box[axis]-total;
      if(target[axis]<total||(!free&&target[axis]!==box[axis]))invalid('Wymiar '+axis.toUpperCase()+' koliduje z grubością płyt.');
      transform[axis]=n=>{
        const preserved=fixed.reduce((sum,[a,b])=>sum+Math.max(0,Math.min(n,b)-a),0);
        return preserved+Math.round((n-preserved)*(free?(target[axis]-total)/free:1));
      };
    }
    const parts=model.parts.map(part=>{
      const [x,y,z]=dimensions.map(axis=>transform[axis](part[axis]));
      const [aAxis,bAxis]=part.plane;
      const convert=(axis,delta)=>transform[axis](part[axis]+delta)-transform[axis](part[axis]);
      const a=convert(aAxis,part.a),b=convert(bAxis,part.b);
      const next={...part,x,y,z,a,b};
      delete next.role;
      if(part.relief){
        const r=part.relief,rx=convert(aAxis,r.x),ry=convert(bAxis,r.y);
        next.relief={...r,x:rx,y:ry,a:convert(aAxis,r.x+r.a)-rx,b:convert(bAxis,r.y+r.b)-ry};
      }
      if(part.profile){
        const {outline,holes,pcv}=part.profile;
        next.profile={outline:outline.map(([i,j])=>[convert(aAxis,i),convert(bAxis,j)]),pcv:[...pcv],
          holes:holes.map(hole=>{
            const x1=convert(aAxis,hole.x),y1=convert(bAxis,hole.y);
            return hole.diameter!==undefined?{x:x1,y:y1,diameter:hole.diameter}:
              {x:x1,y:y1,a:convert(aAxis,hole.x+hole.a)-x1,b:convert(bAxis,hole.y+hole.b)-y1};
          })};
      }
      return next;
    });
    const next={...model,parts};delete next.recipe;
    return validate(next);
  }

  function bounds(model){
    const box={x:0,y:0,z:0};
    for(const part of model.parts){
      const extents=size(part);
      for(const axis of dimensions)box[axis]=Math.max(box[axis],part[axis]+extents[axis]);
    }
    return box;
  }

  function toCabinet(model,ownerId,previous){
    const {x,y,z}=bounds(validate(model));
    return {...previous,id:ownerId,type:'stojąca',subType:subtype,width:x/10,height:z/10,depth:y/10,
      frontCount:0,backMaterial:'brak',bodyPcvMode:model.edgeMode||'body',details:{legHeightCm:0},studioFurniture:model};
  }

  function validateCabinet(cab){
    const expected=toCabinet(cab.studioFurniture,cab.id);
    if(cab.setId||cab.type!==expected.type||cab.frontCount!==0||['width','height','depth'].some(key=>cab[key]!==expected[key])){
      invalid('Wymiary mebla muszą odpowiadać formatkom Studio.');
    }
  }

  function cutParts(model,{requireMaterials=true}={}){
    const materials=FC.catalogSelectors?.getSheetMaterials?.()||[];
    return validate(model).parts.map(part=>{
      const matching=materials.filter(row=>row.id===part.materialId);
      const catalog=matching.length===1?matching[0]:null;
      if(requireMaterials&&(!catalog||Number(catalog.thicknessMm)!==part.thickness||!catalog.sheetWidthMm||!catalog.sheetHeightMm)){
        fail('STUDIO_MATERIAL_UNCONFIRMED','Sprawdź materiał i grubość formatki „'+part.name+'” w Studio mebli.');
      }
      if(requireMaterials&&catalog.materialType!=='laminat'&&(Object.values(part.edges).some(Boolean)||edgeLength(part)>0)){
        fail('STUDIO_EDGE_UNCONFIRMED','Sprawdź PCV formatki „'+part.name+'”. Obecny cennik PCV obsługuje laminat.');
      }
      const shaped=part.profile?{studioProfileKey:JSON.stringify(part.profile),studioProfilePcvMm:edgeLength(part)}:{};
      return {...shaped,name:part.name,qty:1,a:part.a/10,b:part.b/10,dims:part.a+' × '+part.b+' mm',
        material:catalog?.name||part.materialId,materialThicknessMm:part.thickness,studioMaterialId:part.materialId,
        studioPartKind:part.kind||(part.role?.startsWith('front-')?'front':'body'),
        studioEdges:part.profile?emptyEdges():part.edges,studioGrain:part.grain,partRoleIds:['studio.'+part.id],
        ...(part.allowance?{studioAllowance:part.allowance,cutAllowance:part.allowance}:{})};
    });
  }

  function laborDefinitions(rows=FC.catalogSelectors?.getQuoteRates?.()||[]){
    const api=FC.laborCatalog;
    return rows.map(row=>api.normalizeDefinition(row)).filter(row=>row.active!==false&&!row.isHourlyRate
      &&!api.isAutomaticDefinition(row)&&!row.conditions?.length&&(row.billingScope||'standard')==='standard');
  }

  function labor(model,defs,rateTable){
    validate(model);
    if(model.parts.some(part=>part.profile&&!model.operations.some(row=>row.partId===part.id))
      &&!model.noWork){
      fail('STUDIO_LABOR_UNCONFIRMED','Przypisz operację obróbki do każdej formatki z obrysem lub otworem albo potwierdź brak dodatkowych prac.');
    }
    if(!model.noWork&&!model.connections.length&&!model.operations.length&&!model.imports?.length){
      fail('STUDIO_LABOR_UNCONFIRMED','Dodaj połączenie lub czynność dla „'+model.name+'” albo potwierdź brak dodatkowych prac.');
    }
    const api=FC.laborCatalog,definitionRows=defs||FC.catalogSelectors.getQuoteRates();
    const available=laborDefinitions(definitionRows),rates=rateTable||api.buildHourlyRates(definitionRows);
    const {x,y,z}=bounds(model),volumeM3=x*y*z/1e9;
    const work=[...model.connections,...model.operations].map(row=>{
      const matches=available.filter(def=>def.id===row.rateId);
      if(matches.length!==1)fail('STUDIO_LABOR_UNCONFIRMED','Sprawdź pozycję cennika „'+row.rateId+'” dla „'+model.name+'”.');
      const calc=api.calculateDefinition(matches[0],{quantity:row.qty,volumeM3,hourlyRates:rates});
      if(!calc||!Number.isFinite(calc.total)||!Number.isFinite(calc.pricedHours)){
        fail('STUDIO_LABOR_UNCONFIRMED','Brak pełnej stawki dla czynności „'+matches[0].name+'”.');
      }
      return {id:row.id,calc};
    });
    return [...importedLabor(model,definitionRows,api,rates),...work];
  }

  function copy(model,newId){
    const out=JSON.parse(JSON.stringify(model)),map=new Map(out.parts.map(part=>[part.id,newId()]));
    out.id=newId();
    for(const part of out.parts)part.id=map.get(part.id);
    out.connections=out.connections.map(row=>({...row,id:newId(),from:map.get(row.from),to:map.get(row.to)}));
    out.operations=out.operations.map(row=>({...row,id:newId(),partId:map.get(row.partId)}));
    if(out.hardware)out.hardware=out.hardware.map(row=>({...row,id:newId(),partId:map.get(row.partId)}));
    if(out.groups)out.groups=out.groups.map(row=>({...row,id:newId(),partIds:row.partIds.map(id=>map.get(id))}));
    if(out.imports){
      out.imports=out.imports.map(entry=>({...entry,id:newId(),members:entry.members.map(member=>({...member,
        partId:map.get(member.partId)||newId()}))}));
    }
    return out;
  }

  function validateLibrary(rows){
    if(!Array.isArray(rows)||new Set(rows.map(row=>row?.id)).size!==rows.length)invalid('Sprawdź bibliotekę Studio mebli.');
    rows.forEach(validate);
    // Biblioteka jest częścią jednego synchronizowanego rekordu ustawień, którego limit wynosi 128 KiB.
    if(new TextEncoder().encode(JSON.stringify(rows)).length>112*1024)invalid('Biblioteka przekracza rozmiar synchronizowanego rekordu.');
    return rows;
  }

  function hardwareCatalog(rows){
    const source=rows||FC.catalogStore?.getAccessories?.()||[];
    return source.filter(item=>item&&id(item.id)&&item.active!==false&&!['inactive','hidden','archived'].includes(item.status));
  }
  function hardwareRows(model,rows){
    const items=hardwareCatalog(rows);
    return (model.hardware||[]).map(row=>{
      const matches=items.filter(item=>item.id===row.sku);
      if(matches.length!==1||!Number.isFinite(Number(matches[0].price))||Number(matches[0].price)<0
        ||(Number(matches[0].price)===0&&!matches[0].priceUserEditedAt)){
        fail('STUDIO_HARDWARE_UNCONFIRMED','Sprawdź pozycję cennika okuć „'+row.sku+'” dla „'+model.name+'”.');
      }
      return {row,item:matches[0]};
    });
  }
  FC.studioFurniture={subtype,categories,planes,edgeKeys,recipes,isCabinet,validate,validateCabinet,validateLibrary,bounds,size,
    toCabinet,cutParts,laborDefinitions,labor,copy,outlines,tiles,generate,resize,overlap,validateGeometry,hardwareCatalog,hardwareRows,
    importMembers,importMatches};
})(typeof window!=='undefined'?window:globalThis);
