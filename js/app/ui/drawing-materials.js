(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const types={countertop:['blat'],wall:['splashback','laminat'],led:['laminat'],filler:['laminat'],side:['laminat'],panel:['laminat'],
    'side-filler':['laminat'],'top-filler':['laminat'],plinth:['laminat'],'closing-side':['laminat']};
  const rowType=row=>String(row?.materialType||'').toLowerCase();
  function accepts(kind,row){return !!row&&!!types[kind]?.includes(rowType(row));}
  function label(row){
    if(!row)return '';
    return [row.manufacturer,row.symbol,row.name,row.thicknessMm?row.thicknessMm+' mm':''].filter(Boolean).join(' • ');
  }
  function rows(kind){
    return (FC.catalogSelectors?.getSheetMaterials?.()||[]).filter(row=>accepts(kind,row)&&!FC.cabinetDrawerRequirements?.isBottomCatalogRow?.(row));
  }
  const hasFormat=row=>row.sheetWidthMm>0&&row.sheetHeightMm>0&&row.thicknessMm>0;
  function programReference(kind,defaults){
    if(kind!=='countertop')return '';
    const saved=(defaults?.general||FC.programDefaults?.getGeneralDefaults())?.countertopMaterialId;
    if(saved)return saved;
    const available=rows(kind).filter(hasFormat);
    return (available.find(row=>row.id==='m_worktop_d4225_ov')||available.find(row=>row.symbol?.trim().toUpperCase()==='D4225 OV')||available[0])?.id||'';
  }
  function roomReference(kind,room){
    if(kind==='led'){
      const prefs=typeof room==='object'?room?.preferences:FC.roomPreferences?.getRoomPreferences(room);
      if(prefs?.surfaceMaterials?.led)return prefs.surfaceMaterials.led;
      const zone=prefs?.ledPanelMaterialZone==='lower'?'lower':'upper';
      const front=FC.roomPreferences?.resolveZoneFrontMaterial(room,zone);
      if(front?.material?.toLowerCase()!=='laminat'||!front.color)return '';
      const row=FC.catalogSelectors?.findSheetMaterial(front.color);
      return accepts(kind,row)&&hasFormat(row)?row.id:'';
    }
    return room?.preferences?.surfaceMaterials?.[kind]||programReference(kind);
  }
  function reference(surface,room){
    return surface.materialId||roomReference(surface.kind,room);
  }
  function material(surface,room){
    const id=reference(surface,room);
    const row=id&&FC.catalogSelectors?.findSheetMaterial?.({materialId:id});
    return accepts(surface.kind,row)?row:null;
  }
  function decorate2d(attributes,surface,{room,mode},finish){
    if(surface.kind!=='led'||mode==='outline')return attributes;
    const color=finish({frontColor:material(surface,room)?.name}).color;
    return color?{...attributes,style:'--surface-fill:'+color}:attributes;
  }
  function options(kind,empty,current,requireFormat=false){
    const list=requireFormat?rows(kind).filter(hasFormat):rows(kind);
    const result=[{value:'',label:empty},...list.map(row=>({value:row.id,label:label(row)}))];
    if(current&&!list.some(row=>row.id===current))result.push({value:current,label:'Brak pozycji w cenniku • '+current});
    return result;
  }
  function normalize(value){
    return Object.fromEntries(['countertop','wall','led'].filter(kind=>typeof value?.[kind]==='string'&&value[kind].trim())
      .map(kind=>[kind,value[kind].trim()]));
  }
  FC.drawingMaterials={accepts,label,programReference,roomReference,reference,material,decorate2d,options,normalize};
})(window);
