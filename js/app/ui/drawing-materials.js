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
    return room?.preferences?.surfaceMaterials?.[kind]||programReference(kind);
  }
  function reference(surface,room){
    return surface.materialId||roomReference(surface.kind,room);
  }
  function options(kind,empty,current,requireFormat=false){
    const list=requireFormat?rows(kind).filter(hasFormat):rows(kind);
    const result=[{value:'',label:empty},...list.map(row=>({value:row.id,label:label(row)}))];
    if(current&&!list.some(row=>row.id===current))result.push({value:current,label:'Brak pozycji w cenniku • '+current});
    return result;
  }
  function normalize(value){
    return Object.fromEntries(['countertop','wall'].filter(kind=>typeof value?.[kind]==='string'&&value[kind].trim())
      .map(kind=>[kind,value[kind].trim()]));
  }
  FC.drawingMaterials={accepts,label,programReference,roomReference,reference,options,normalize};
})(window);
