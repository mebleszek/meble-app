(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const types={countertop:['blat'],wall:['splashback','laminat']};
  const rowType=row=>String(row?.materialType||'').toLowerCase();
  function accepts(kind,row){return !!row&&!!types[kind]?.includes(rowType(row));}
  function label(row){
    if(!row)return '';
    return [row.manufacturer,row.symbol,row.name,row.thicknessMm?row.thicknessMm+' mm':''].filter(Boolean).join(' • ');
  }
  function rows(kind){
    return (FC.catalogSelectors?.getSheetMaterials?.()||[]).filter(row=>accepts(kind,row)&&!FC.cabinetDrawerRequirements?.isBottomCatalogRow?.(row));
  }
  function reference(surface,room){
    return surface.materialId||room.preferences?.surfaceMaterials?.[surface.kind]||'';
  }
  function options(kind,empty,current){
    const list=rows(kind);
    const result=[{value:'',label:empty},...list.map(row=>({value:row.id,label:label(row)}))];
    if(current&&!list.some(row=>row.id===current))result.push({value:current,label:'Brak pozycji w cenniku • '+current});
    return result;
  }
  function normalize(value){
    return Object.fromEntries(Object.keys(types).filter(kind=>typeof value?.[kind]==='string'&&value[kind].trim())
      .map(kind=>[kind,value[kind].trim()]));
  }
  FC.drawingMaterials={accepts,label,reference,options,normalize};
})(window);
