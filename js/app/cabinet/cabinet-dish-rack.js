(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const specs=()=>FC.hardwareCatalogSeedData.rackSpecs;
  const is=c=>c?.type==='wisząca'&&c.subType==='ociekarka';
  const width=c=>Math.round(Number(c.width)*10);
  const byId=id=>specs().find(row=>row.id===id);
  const selected=c=>byId(c.details?.layoutExtra?.item);
  const match=(c,series)=>specs().find(r=>r.series===series&&r.width===width(c));
  const alternatives=(c,levels)=>specs().filter(s=>s.width===width(c)&&s.levels===levels);
  // 26 mm to the lower fixing, min. 315 mm between fixings. Leave the rack above the tray clear.
  const second=26+315;
  const frameDepth=(row,depth)=>Math.min(row.depth+50,depth-20);
  function check(c,row,room){
    if(!row||row.width!==width(c))return 'Brak takiego zestawu REJS na '+width(c)+' mm. Zmień model lub szerokość szafki.';
    const back=FC.cabinetCutlist.backGeometry(c,room);
    if(!back.ok||back.kind!=='hdf')return 'Do profilu stelaża i bazówki za plecami wybierz plecy HDF.';
    if(back.usableDepthMm<row.depth)return 'Wymagana głębokość do HDF co najmniej '+row.depth+' mm.';
    const shelves=FC.cabinetCutlist.shelfCount(c);
    if(Number(c.height)*10<=18+(row.levels===2?second:26)+75+18*shelves)
      return 'Za mało miejsca nad stelażem. Zwiększ wysokość lub zmniejsz liczbę półek.';
    return '';
  }
  function apply(c,series){
    const row=match(c,series);
    if(row){
      const old=c.details.layoutExtra;
      c.details.layoutExtra={kind:'rack',item:row.id,...(old?.item===row.id&&old.price>0?{price:old.price}:{})};
    }
    else delete c.details.layoutExtra;
    return row;
  }
  function configure(c,series){
    c.subType='ociekarka';
    c.details={...c.details,shelves:0,drawerBottomColor:c.details?.drawerBottomColor||'white'};
    apply(c,series);
  }
  function clear(c){
    pending.delete(c);
    if(is(c)&&c.details?.layoutExtra?.kind==='rack')delete c.details.layoutExtra;
  }
  function plan(c,standard,price,alerts,room){
    const explicit=price?.item&&byId(price.item);
    const levels=standard==='economy'?2:1;
    const series=levels===2?'white':'black';
    const row=price?.item?explicit:match(c,series)||alternatives(c,levels)[0];
    const error=check(c,row,room);
    if(error){alerts.push('Ociekarka pominięta · '+error);return false;}
    if(!explicit&&row.series!==series)alerts.push('Ociekarka '+row.width+' mm · dostępny wariant '+row.name+'.');
    configure(c,row.series);
    if(!explicit&&price?.price>0)c.details.layoutExtra.price=price.price;
    return true;
  }
  // The saved selection is a single catalogue id. Only the open form holds a pending series.
  const pending=new WeakMap();
  function refresh(c,room){
    if(!is(c))return '';
    const series=pending.get(c)||selected(c)?.series||'black';
    pending.set(c,series);
    const row=apply(c,series);
    const error=check(c,row,room);
    const status=root.document?.getElementById('cmDishRackStatus');
    if(status){
      const other=specs().filter(r=>r.width===width(c)).map(r=>r.name);
      status.textContent=error?error+(!row&&other.length?' Dostępne dla tej szerokości · '+other.join(', '):''):
        'REJS · '+row.width+' mm · '+row.symbol;
    }
    return error;
  }
  function fields(ctx){
    const c=ctx.draft,series=pending.get(c)||selected(c)?.series||'black';
    const choices=[...new Map(specs().map(r=>[r.series,r])).values()];
    const levels=choices.find(r=>r.series===series).levels;
    const field=(labelText,key,selectedValue,options,onChangeExtra)=>FC.cabinetModalFields.appendExtraSelectField(
      ctx.container,{draft:{},labelText,key,selectedValue,options,onChangeExtra,onRender:ctx.renderCabinetModal});
    const choose=v=>{pending.set(c,v);apply(c,v);};
    field('Ociekarka REJS','rackLevels',String(levels),[{v:'1',t:'Jeden poziom'},{v:'2',t:'Dwa poziomy'}],
      level=>choose(level==='2'?'white':'black'));
    const control=field('Model i wykończenie','rackModel',series,
      choices.filter(r=>r.levels===levels).map(r=>({v:r.series,t:r.name})),choose);
    const status=root.document.createElement('span');
    status.id='cmDishRackStatus';status.setAttribute('role','status');control.appendChild(status);
    refresh(c,ctx.uiState.roomType);
    ctx.addNumber('Półki nad ociekarką','shelves',0);
    ctx.addSelect('Bazówka za HDF przy panelu · 16 mm','drawerBottomColor',FC.cabinetDrawerRequirements.BOTTOM_COLORS);
  }
  const tint=row=>/black/.test(row.series)?[.22,.25,.28]:row.series==='white'?[.91,.92,.9]:[.68,.73,.77];
  // Visible from underneath even before the motion and fittings modules load.
  function draw(c,slab,low){
    const row=selected(c);
    if(!row)return;
    const edge=18/row.width,side=24/row.width,frame=frameDepth(row,Math.round(c.depth*10));
    const color=tint(row);
    for(const z of [-frame,-26])slab(edge,1-edge,low,low+22,z,z+16,color);
    for(const x of [edge,1-side])slab(x,x+6/row.width,low,low+28,-frame,-10,color);
    slab(side,1-side,low+2,low+10,19-row.depth,-26,[.43,.47,.50]);
    if(c.frontCount===0)for(const y of row.levels===2?[26,second]:[26]){
      for(const z of [-230,-32])slab(side,1-side,low+y,low+y+6,z,z+6,color);
      for(let x=28;x<row.width-28;x+=24)slab(x/row.width,(x+3)/row.width,low+y,low+y+3,-230,-26,color);
    }
  }
  FC.dishRack={draw,tint,frameDepth,is,selected,check,apply,configure,clear,fields,refresh,plan,byId,second};
})(window);
