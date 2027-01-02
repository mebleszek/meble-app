// Prices belong to the private catalogue. Cabinets only carry choices and references.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const full='Frez UKW',partial='Frez UKW wybiórczy';
  const isMill=c=>[full,partial].includes(c?.openingSystem);
  const fridgeKeys=c=>c?.details?.fridgeOption==='wolnostojaca'?[]:String(c?.details?.fridgeFrontCount)==='1'?['single']:['lower','upper'];
  const flat=c=>c?.frontMaterial==='lakier'&&c.frontService?.id?.startsWith('paint.smooth.');
  const smooth=c=>c?.subType==='lodowkowa'?fridgeKeys(c).length>0&&fridgeKeys(c).every(key=>flat(c.fridgeFinishes?.[key])):flat(c);
  const acrylic=id=>/^(aqua|rehau)\./.test(id);
  const catalog=()=>FC.catalogStore?.getSubcontractors?.()||[];
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const index=rows=>new Map(rows.map(r=>[r.id,r]));
  const labels={aqua:'AQUAAKRYL',rehau:'REHAU · MAGO',paint:'Lakier',fee:'Usługi lakiernicze',option:'Dodatki AQUAAKRYL'};
  const units={m2:'m²',szt:'szt.',order:'zlecenie','%':'%'};
  function title(row,short=false){
    const [brand,code,mm,side]=row.id.split('.');
    return acrylic(row.id)?[labels[brand],code,row.name,mm+' mm',short?'':side==='1'?'jednostronny':'dwustronny'].filter(Boolean).join(' · '):row.name;
  }
  function expected(id){
    if(/^(aqua|rehau)\.[A-Za-z0-9_-]{1,48}\.[1-9]\d?\.[12]$/.test(id))return 'm2';
    if(/^paint\.(smooth\.(matt|gloss)\.(white|pastel|deep)|(english|ribbed)\.matt\.(pastel|deep)|(smooth|english|ribbed)\.super\.all|bent|bentRibbed|special|rawEnglish|rawRibbed|veneer)$/.test(id))return 'm2';
    if(/^(fee\.(supplied|thick)|option\.gold(19\.[12]|38))$/.test(id))return 'm2';
    if(/^(fee\.(matt|gloss)|option\.(grain|express))$/.test(id))return '%';
    if(/^fee\.(ukw|partial|sample|drilling)$/.test(id))return 'szt';
    return id==='fee.small'?'order':null;
  }
  function validate(rows){
    const bad=()=>{throw Error('Nieprawidłowy cennik usług. Sprawdź identyfikatory, jednostki, źródło i kwoty.');};
    const amount=v=>Number.isFinite(v)&&v>=0&&v<=1e7;
    const seen=new Set();
    if(!Array.isArray(rows)||!rows.length||rows.length>4096)bad();
    for(const row of rows){
      if(!row||Object.keys(row).some(k=>!['id','unit','name','source','vat','markup','net','threshold'].includes(k)))bad();
      const {id,unit,name,source,vat,markup,net,threshold}=row;
      if(typeof id!=='string'||seen.has(id)||!expected(id)||expected(id)!==unit)bad();
      seen.add(id);
      if([name,source].some(v=>typeof v!=='string'||!v.trim()||v.length>150||/[<>\x00-\x1f]/.test(v)))bad();
      if(!amount(vat)||vat>100||!amount(markup)||net!==null&&!amount(id==='fee.supplied'?-net:net))bad();
      if(unit==='order'?!(amount(threshold)&&threshold>0):threshold!==undefined)bad();
    }
    return rows;
  }
  function feeId(id){
    return id.split('.')[2]==='gloss'?'fee.gloss':'fee.matt';
  }
  function sides(id,book){
    if(acrylic(id))return [1,2].filter(n=>book.has(id+'.'+n));
    if(id==='paint.veneer')return [2];
    return /^paint\.(smooth|english|ribbed)\./.test(id)?[1,2]:[1];
  }
  const both=(s,key)=>s.sides?.[key]??!!s.double;
  const keyFor=(p,i)=>p.sourceRefs?.[i]?.partRoleId;
  // Expand a batch into the real doors/drawers, in cut-list order, before grouping.
  function faces(parts,c,room){
    const result=[];
    for(const p of parts||[]){
      if(p.name!=='Front'&&p.sourceFamily!=='front')continue;
      for(let i=0;i<Number(p.qty);i++)result.push({part:p,key:(!c?.setId&&(keyFor(p,i)||p.partRoleIds?.[i]))||'front-'+(result.length+1),area:p.a*p.b/10000});
    }
    if(c?.subType==='szuflady'&&result.length){
      const {panels}=FC.cabinetCutlist.requireDrawerFrontGeometry(c,room);
      if(panels.length!==result.length)throw Error('Sprawdź liczbę frontów szuflad.');
      return panels.map(({heightMm,widthMm},i)=>{
        const k=result.findIndex(f=>Math.round(f.part.b*10)===Math.round(heightMm)&&Math.round(f.part.a*10)===Math.round(widthMm));
        if(k<0)throw Error('Sprawdź kolejność frontów szuflad.');
        return {...result.splice(k,1)[0],key:'front-'+(i+1)};
      });
    }
    return result;
  }
  // Fractional rates can leave a half cent just below the tie in binary.
  // Snap only within floating-point precision, keeping Math.round's signed rule.
  function wholeCents(value){
    if(Number.isInteger(value))return value;
    const half=Math.floor(value)+0.5;
    return Math.round(Math.abs(value-half)<=2*Number.EPSILON*Math.abs(value)?half:value);
  }
  function component(row,base=1){
    if(!row||!Number.isFinite(row.net))throw Error('Uzupełnij stawkę w cenniku usług'+(row?' · '+title(row):'')+'.');
    const net=row.unit==='%'?base*row.net/100:row.net;
    const grossCents=wholeCents(net*(100+row.vat));
    const saleCents=grossCents+wholeCents(grossCents*row.markup/100);
    return {row,net,gross:grossCents/100,sale:saleCents/100};
  }
  function price(book,c,double){
    const s=c.frontService,id=s.id,isAcrylic=acrylic(id);
    if(!sides(id,book).includes(double?2:1)||c.frontMaterial!==(isAcrylic?'akryl':'lakier'))
      throw Error('Sprawdź wariant i liczbę stron frontu w cenniku usług.');
    const first=book.get(isAcrylic?id+(double?'.2':'.1'):id);
    if(first?.unit!=='m2'||!isAcrylic&&!id.startsWith('paint.'))throw Error('Brak ceny podstawowej frontu.');
    if(isAcrylic&&(s.supplied||s.thick||s.drilling||s.samples)||!id.startsWith('aqua.')&&(s.gold||s.grain||s.express))
      throw Error('Sprawdź zgodność dopłat z wybranym frontem.');
    const base=component(first),items=[base];
    const add=(code,value=base.net)=>items.push(component(book.get(code),value));
    if(isAcrylic){
      if(s.gold)add(id.endsWith('.19')?'option.gold19.'+(double?2:1):'option.gold38');
      if(s.grain)add('option.grain');
      if(s.express)add('option.express',items.reduce((sum,x)=>sum+x.net,0));
    }else{
      if(double&&id!=='paint.veneer')add(feeId(id));
      if(s.supplied)add('fee.supplied');
      if(s.thick)add('fee.thick');
    }
    if(items.some(x=>x.row.vat!==first.vat))throw Error('Sprawdź zgodność VAT składników ceny frontu.');
    const sum=field=>round(items.reduce((n,x)=>n+x[field],0));
    if(sum('gross')<0||sum('sale')<0)throw Error('Rabat przekracza cenę frontu.');
    return {row:first,gross:sum('gross'),sale:sum('sale'),items};
  }
  function describe(items){
    return items.map(({row})=>row.name+' '+row.net+(row.unit==='%'?'%':' zł netto')+' · VAT '+row.vat+'% · narzut '+row.markup+'%').join(' / ');
  }
  function summary(s){
    if(!s)return '';
    const book=index(catalog());
    const row=book.get(s.id)||book.get(s.id+'.1')||book.get(s.id+'.2');
    const label=row?title(row,true):s.id;
    return label+' · '+(Object.keys(s.sides||{}).length?'strony według frontu':s.double?'dwustronny':'jednostronny');
  }
  FC.frontServices={full,partial,isMill,smooth,fridgeKeys,acrylic,catalog,index,labels,units,title,validate,sides,both,faces,component,price,describe,round,summary};
})();
