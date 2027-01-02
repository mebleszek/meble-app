// Replace only the matching physical fronts, leaving cut lists and source ledgers intact.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const refs=p=>[...p.sourceRefs||[],...p.sourceGroups||[]];
  const address=x=>JSON.stringify(x);
  function plan(details,project){
    const api=FC.frontServices;
    const entries=(details||[]).filter(d=>d.cabinet?.frontService||d.cabinet?.fridgeFinishes||api?.isMill(d.cabinet));
    if(!entries.length)return null;
    const fail=reason=>{throw FC.wycenaCoreSelection.createQuoteValidationError('front_service_unresolved','Sprawdź cennik usług podwykonawców',reason);};
    const book=api.index(api.catalog()),removed=new Set(),lines=[];
    let area=0,expected=0,matched=0;
    function line(cost,qty,rooms,label,remark){
      const {row,gross,sale}=cost,unit=api.units[row.unit];
      const calculation=api.describe(cost.items||[cost])+(remark?' · '+remark:'');
      lines.push({type:'material',key:'service-'+row.id+'-'+lines.length,catalogId:row.id,
        name:label||row.name,qty,unit,priceUnit:row.unit==='order'?'szt':row.unit,unitPrice:sale,
        total:api.round(qty*sale),purchaseGrossTotal:api.round(qty*gross),purchaseVat:row.vat,
        purchaseQuantity:qty,purchaseUnit:unit,calculation,rooms});
    }
    function addCabinet({cabinet:c,parts,room}){
      if(c.subType==='lodowkowa'&&c.fridgeFinishes){
        if(api.isMill(c)&&!api.smooth(c))fail('Sprawdź pochwyt na frontach lodówki.');
        for(const p of parts.filter(p=>p.name==='Front')){
          for(const ref of p.sourceRefs||[]){
            const key=ref.partRoleId.split('.')[2],finish=c.fridgeFinishes[key];
            if(!finish?.frontService)continue;
            addCabinet({room,cabinet:{...c,...finish,subType:'standardowa',fridgeFinishes:null},
              parts:[{...p,qty:1,sourceRefs:[ref],sourceGroups:[]}]});
          }
        }
        return;
      }
      const faces=api.faces(parts,c,project?.[room]||room);
      if(!faces.length)return;
      const s=c.frontService;
      if(!s||api.isMill(c)&&!api.smooth(c))fail('Frez UKW wymaga gładkiego frontu lakierowanego.');
      if(Object.keys(s.sides||{}).some(key=>!faces.some(f=>f.key===key)))fail('Po zmianie frontów sprawdź wybór drugiej strony.');
      const rooms=FC.wycenaCoreSource.roomLabel(room);
      const paint=c.frontMaterial==='lakier';
      for(const p of new Set(faces.map(f=>f.part))){
        if(!p.material?.startsWith('Front: '+c.frontMaterial)||refs(p).reduce((sum,r)=>sum+Number(r.qty||1),0)!==Number(p.qty))
          fail('Nie ustalono jednoznacznie materiału lub liczby frontów.');
        for(const ref of refs(p)){
          const key=address(ref);
          if(removed.has(key)&&!ref.groupRoleId)fail('Powtórzony front w rozliczeniu usługi.');
          removed.add(key);
        }
      }
      expected+=faces.length;
      for(const double of [false,true]){
        const group=faces.filter(f=>api.both(s,f.key)===double);
        if(!group.length)continue;
        const qty=Number(group.reduce((sum,f)=>sum+f.area,0).toFixed(8));
        if(!(qty>0))fail('Nie ustalono powierzchni frontu.');
        const cost=api.price(book,c,double);
        const title=api.title(cost.row)+(paint&&s.id!=='paint.veneer'?(double?' · dwustronny':' · jednostronny'):'');
        const finish=paint&&c.frontLacquer?' · '+c.frontLacquer.name:'';
        line(cost,qty,rooms,title+finish,group.length+' szt.');
        if(paint&&!/^paint\.raw/.test(s.id))area+=qty;
      }
      const add=(id,qty)=>line(api.component(book.get(id)),qty,rooms);
      if(api.isMill(c))add(c.openingSystem===api.full?'fee.ukw':'fee.partial',faces.filter(f=>!f.part.handleExcluded).length);
      if(s.drilling){
        const fact=FC.workQuantityFacts?.getCabinetFact(project?.[room]||room,c,'hinge.count');
        if(!fact?.available||!(fact.value>0)||c.details?.hingeDrilling!=='predrilled')fail('Sprawdź liczbę zawiasów i gotowe nawierty.');
        add('fee.drilling',fact.value);
      }
      if(s.samples&&!s.credit)add('fee.sample',s.samples);
    }
    try{
      entries.forEach(addCabinet);
      if(area>0){
        const rule=book.get('fee.small');
        if(!(rule?.threshold>0))fail('Uzupełnij próg małego zlecenia lakierowania.');
        if(Number(area.toFixed(8))<rule.threshold)line(api.component(rule),1,'',rule.name+' < '+rule.threshold+' m²');
      }
    }catch(error){
      if(error?.message)fail(error.message);
      throw error;
    }
    return {
      ordinary(parts){
        return parts.map(p=>{
          const count=refs(p).reduce((n,x)=>n+(removed.has(address(x))?Number(x.qty||1):0),0);
          if(!count)return p;
          if(count>p.qty)fail('Niespójna liczba frontów w wycenie.');
          matched+=count;
          return {...p,qty:p.qty-count};
        }).filter(p=>p.qty>0);
      },
      finish(){
        if(matched!==expected)fail('Nie udało się rozdzielić cen frontów i usług.');
        return lines;
      }
    };
  }
  FC.wycenaFrontServices={plan};
})();
