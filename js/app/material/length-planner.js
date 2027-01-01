// Wymiary montażowe w mm. Taśma, profil i uszczelka nie dzielą zapasu.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  const olderLengths={'R-COB-480-8-40K-02':5000,'LINEM-OP-2M-W':2000,'LINEM-OP-3M-W':3000};
  function packMm(item){
    const raw=item?.technicalParams?.purchase_segment_mm?.from;
    const value=raw==null||raw===''?(olderLengths[item?.symbol]??(item?.id==='hw_realization_kitchen_seal'?3000:0)):Number(raw);
    return Number.isSafeInteger(value)&&value>0&&value<=100000?value:0;
  }
  function product(item){
    const length=packMm(item);
    if(!length)return null;
    const p=Number(item.purchasePriceGross??item.catalogPriceGross??item.price);
    const meters=item.hardwareUnit==='mb'?length/1000:1;
    const pack=Number(item.technicalParams?.purchase_pack_gross?.from);
    const discount=1-(Number(item.supplierDiscountPercent)||0)/100;
    // Po zmianie oferty przez import stare opakowanie nie nadpisuje nowej ceny.
    const same=pack>0&&Math.round(pack*100/meters)===Math.round(item.catalogPriceGross*100)
      &&Math.round(item.catalogPriceGross*discount*100)===Math.round(p*100);
    const cost=same?pack*discount:(Number.isFinite(p)?p:0)*meters;
    return {item,length,cost:Math.round((cost+1e-8)*100)};
  }
  // Nie łącz krótkich odcinków dla obniżenia ceny. Dla długiego elementu
  // zapewnij minimalną liczbę połączeń, np. 3,5 m = 2+1,5, 4,5 m = 2+2,5.
  function split(required,products){
    const max=products.at(-1).length;
    const cuts=[],joins=[];
    for(let mm of required){
      if(!Number.isSafeInteger(mm)||mm<=0||Math.ceil(mm/max)>1000)
        throw Error('Sprawdź długość odcinka i opakowania w mm.');
      const start=cuts.length;
      while(mm>max){
        const rest=(Math.ceil(mm/max)-1)*max;
        const {length}=products.find(p=>mm-p.length<=rest);
        cuts.push(length);
        mm-=length;
      }
      cuts.push(mm);
      if(cuts.length-start>1)joins.push(cuts.slice(start));
    }
    return {cuts:cuts.sort((a,b)=>b-a),joins};
  }
  // Pierwsze rozwiązanie jest kompletnym planem. Dla małych zleceń
  // porównujemy też inne ułożenia. Limit węzłów nie zależy od czasu CPU.
  function plan(required,items){
    const products=items.map(product).filter(Boolean).sort((a,b)=>a.length-b.length||a.cost-b.cost);
    if(!products.length||!required.length)return null;
    const {cuts,joins}=split(required,products);
    const options=products.slice().sort((a,b)=>a.cost-b.cost||a.length-b.length);
    const bins=[];
    let best=null,visits=0;
    function consider(cost,capacity){
      if(best&&(cost>best.cost||cost===best.cost&&capacity>=best.capacity))return;
      best={cost,capacity,bins:bins.map(b=>({...b,cuts:b.cuts.slice()}))};
    }
    function search(i,cost,capacity){
      if(++visits>6000||best&&cost>best.cost)return;
      if(i===cuts.length){consider(cost,capacity);return;}
      const size=cuts[i],seen=new Set();
      for(const bin of bins.filter(b=>b.left>=size).sort((a,b)=>a.left-b.left)){
        if(seen.has(bin.left))continue;
        seen.add(bin.left);
        bin.left-=size;bin.cuts.push(size);
        search(i+1,cost,capacity);
        bin.cuts.pop();bin.left+=size;
      }
      for(const p of options){
        if(p.length<size||best&&cost+p.cost>best.cost)continue;
        bins.push({product:p,left:p.length-size,cuts:[size]});
        search(i+1,cost+p.cost,capacity+p.length);
        bins.pop();
      }
    }
    if(cuts.length<=64)search(0,0,0);
    else{
      let cost=0,capacity=0;
      for(const mm of cuts){
        let bin=bins.filter(b=>b.left>=mm).sort((a,b)=>a.left-b.left)[0];
        if(!bin){
          const p=options.find(p=>p.length>=mm);
          bin={product:p,cuts:[],left:p.length};
          bins.push(bin);cost+=p.cost;capacity+=p.length;
        }
        bin.left-=mm;bin.cuts.push(mm);
      }
      consider(cost,capacity);
    }
    return {...best,joins};
  }
  FC.lengthPlanner={plan,packMm};
})();
