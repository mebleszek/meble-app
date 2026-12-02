(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const edges=['start','end','near','far'];

  function valid(value){
    if(value===undefined)return true;
    return !!value && typeof value==='object' && !Array.isArray(value)
      && Object.keys(value).length>0
      && Object.entries(value).every(([key,mm])=>edges.includes(key)&&Number.isSafeInteger(mm)&&mm>0);
  }

  function blank(width,height,allowance,swap=false){
    const along=(allowance?.start||0)+(allowance?.end||0);
    const across=(allowance?.near||0)+(allowance?.far||0);
    return [width+(swap?across:along),height+(swap?along:across)];
  }

  function fields(data,prefix,current){
    const values=Object.fromEntries(edges.map(edge=>{
      const field=prefix+edge;
      const mm=data.has(field)?Number(data.get(field)):current?.[edge]||0;
      if(!Number.isSafeInteger(mm)||mm<0)throw Error('Podaj naddatek w pełnych milimetrach.');
      return [edge,mm];
    }).filter(([,mm])=>mm>0));
    return Object.keys(values).length?values:undefined;
  }

  const drawingLabels=flat=>['Początek odcinka','Koniec odcinka',flat?'Od ściany':'Górna krawędź',flat?'Przednia krawędź':'Dolna krawędź'];
  const partLabels=['2A · lewa','2B · prawa','1A · górna','1B · dolna'];
  const note=(value,labels)=>edges.filter(edge=>value?.[edge]).map(edge=>labels[edges.indexOf(edge)]+' +'+value[edge]+' mm').join(', ');
  const key=value=>value?'|naddatek:'+edges.map(edge=>value[edge]||0).join(','):'';

  FC.cutAllowance={edges,valid,blank,fields,drawingLabels,partLabels,note,key};
})(window);
