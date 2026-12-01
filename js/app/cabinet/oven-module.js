(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const types = Object.freeze({
    tall:{ label:'Piekarnik wysoki', heightMm:600 },
    compact:{ label:'Piekarnik niski', heightMm:450 },
    microwave:{ label:'Mikrofala', heightMm:380 }
  });
  const isModule = cab => cab?.type === 'moduł' && cab.subType === 'piekarnikowa';
  const toMm = value => Math.round(Number(value)*10);

  function layout(cab){
    const config = cab.details?.ovenModule;
    const widthMm = toMm(cab.width), heightMm = toMm(cab.height);
    if(!config || !Number.isSafeInteger(widthMm) || widthMm<2 || !Number.isSafeInteger(heightMm) || heightMm<1) return null;
    if(Object.keys(config).sort().join(',')!=='appliances,cover')return null;
    const { appliances, cover } = config;
    if(!Array.isArray(appliances) || !appliances.length || appliances.length>2 || !['door','flap'].includes(cover)) return null;
    const frontCount = Number(cab.frontCount);
    if(![0,1,2].includes(frontCount) || cover==='flap' && frontCount>1) return null;
    const kinds = new Set();
    const rows = [];
    let remainingMm = heightMm;
    for(const appliance of appliances){
      if(!appliance || Object.keys(appliance).sort().join(',')!=='heightMm,kind') return null;
      const {kind,heightMm:slotHeight} = appliance;
      const category = kind==='microwave' ? kind : 'oven';
      if(!Object.hasOwn(types,kind) || kinds.has(category) || !Number.isSafeInteger(slotHeight) || slotHeight<1) return null;
      kinds.add(category);
      remainingMm -= slotHeight;
      rows.push({kind,heightMm:slotHeight,label:types[kind].label});
    }
    if(remainingMm<0 || (frontCount>0)!==(remainingMm>0) || frontCount>widthMm) return null;
    const fronts = Array.from({length:frontCount},(_,index)=>{
      const left = Math.round(widthMm*index/frontCount);
      const right = Math.round(widthMm*(index+1)/frontCount);
      return {
        leftMm:left,width:(right-left)/10,height:remainingMm/10,
        role:cover==='flap' ? 'front.flap.single' : frontCount===1 ? 'front.door.single' : 'front.door.'+(index===0?'left':'right'),
        note:cover==='flap' ? 'Klapa nad urządzeniami' : frontCount===1 ? 'Front nad urządzeniami' : 'Front nad urządzeniami '+(index+1)+'/2'
      };
    });
    return {widthMm,heightMm,remainingMm,rows,fronts,cover};
  }

  function select(appliances,kind){
    if(!Object.hasOwn(types,kind)) return appliances;
    const group = value => value==='microwave' ? 'microwave' : 'oven';
    const index = appliances.findIndex(row=>group(row.kind)===group(kind));
    if(index>=0 && appliances[index].kind===kind) return appliances;
    const next = appliances.slice();
    const row = {kind,heightMm:types[kind].heightMm};
    if(index>=0) next[index]=row;
    else if(kind==='microwave') next.unshift(row);
    else next.push(row);
    return next;
  }

  function swap(appliances,from,to){
    if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||!appliances[from]||!appliances[to]) return appliances;
    return appliances.map((row,index)=>index===from?appliances[to]:index===to?appliances[from]:row);
  }

  // Use the ordinary cabinet hardware path for the wardrobe space above the appliances.
  function coverCabinet(cab){
    const model = layout(cab);
    if(!model?.fronts.length) return null;
    return {...cab,height:model.remainingMm/10,subType:model.cover==='flap'?'uchylne':'standardowa'};
  }

  FC.ovenModule = { types,isModule,layout,select,swap,coverCabinet };
})(typeof window !== 'undefined' ? window : globalThis);
