(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};

  function fixtureFields(parent,section,index){
    const {node,field}=FC.drawingEditorControls;
    for(const [role,title] of [['sink','Zlew'],['hob','Płyta grzewcza']]){
      const kind=role==='hob'&&section.fixtures?.['gas-hob']?'gas-hob':role;
      const saved=section.fixtures?.[kind], prefix='fixture'+index+role;
      const box=node('details');
      box.open=!!saved;
      box.append(node('summary',{},title+' na blacie'));
      const picker=node('select',{name:prefix+'kind'});
      const values=role==='sink'?[['','Brak'],['sink','Zlew']]:[['','Brak'],['hob','Płyta elektryczna'],['gas-hob','Płyta gazowa']];
      for(const [value,name] of values)picker.append(node('option',{value},name));
      picker.value=saved?kind:'';
      const label=node('label',{},'Sprzęt');
      label.append(picker);box.append(label);
      field(box,'Od początku odcinka',prefix+'along',saved?.along||0,0);
      field(box,'Od tylnej krawędzi',prefix+'inset',saved?.inset||0,0);
      const inputs={
        width:field(box,'Szerokość obrysu sprzętu',prefix+'width',saved?.width,1),
        depth:field(box,'Głębokość obrysu sprzętu',prefix+'depth',saved?.depth,1)
      };
      const locks=Object.fromEntries(Object.keys(inputs).map(key=>{
        const hidden=node('input',{type:'hidden',name:prefix+key+'Locked'});
        box.append(hidden);
        return [key,hidden];
      }));
      function defaults(useSaved){
        const sizes=FC.cabinetAppearance?.equipmentDimensions(picker.value||kind)||{};
        for(const [key,input] of Object.entries(inputs)){
          if(!useSaved||!saved)input.value=sizes[key]?.mm||1;
          input.readOnly=!!picker.value&&(useSaved&&saved?saved.dimensionLocks?.[key]===true:sizes[key]?.locked===true);
          input.title=input.readOnly?'Wymiar zablokowany we wzorcu':'';
          locks[key].value=input.readOnly?'1':'';
        }
      }
      defaults(true);
      picker.addEventListener('change',()=>defaults(picker.value===kind&&!!saved));
      const confirm=node('label',{},'Potwierdź wycięcie do wyceny');
      const check=node('input',{type:'checkbox',name:prefix+'confirmed'});
      check.checked=!!saved?.confirmed;
      confirm.prepend(check);box.append(confirm);
      const cutout=node('fieldset',{class:'studio-grid'});
      cutout.append(node('legend',{},'Rzeczywiste wycięcie do zabezpieczenia krawędzi'));
      const cutInputs=[
        field(cutout,'Szerokość wycięcia',prefix+'cutWidth',saved?.cutout?.width??'',1),
        field(cutout,'Głębokość wycięcia',prefix+'cutDepth',saved?.cutout?.depth??'',1),
      ];
      for(const input of cutInputs)input.required=false;
      box.append(cutout);parent.append(box);
      const syncCutout=()=>{
        cutout.hidden=!check.checked||!picker.value;
        cutout.disabled=cutout.hidden;
      };
      check.addEventListener('change',syncCutout);
      picker.addEventListener('change',syncCutout);
      syncCutout();
    }
  }

  function readFixtures(data,index,section,validate=true){
    const fixtures={};
    for(const role of ['sink','hob']){
      const prefix='fixture'+index+role, kind=data.get(prefix+'kind');
      if(!kind)continue;
      const row=Object.fromEntries(['along','inset','width','depth'].map(key=>[key,Number(data.get(prefix+key))]));
      row.confirmed=data.has(prefix+'confirmed');
      const cutWidth=data.get(prefix+'cutWidth'),cutDepth=data.get(prefix+'cutDepth');
      if(cutWidth||cutDepth){
        const width=Number(cutWidth),depth=Number(cutDepth);
        if(validate&&(!Number.isSafeInteger(width)||!Number.isSafeInteger(depth)||width<=0||depth<=0||width>row.width||depth>row.depth)){
          throw Error('Wpisz oba rzeczywiste wymiary wycięcia. Muszą zmieścić się w obrysie sprzętu.');
        }
        if(width>0&&depth>0)row.cutout={width,depth};
      }
      const locked=['width','depth'].filter(key=>data.get(prefix+key+'Locked')==='1');
      if(locked.length)row.dimensionLocks=Object.fromEntries(locked.map(key=>[key,true]));
      if(validate&&(row.width<=1||row.depth<=1||!FC.drawingSurfaces.fitsFixture(row,section)))
        throw Error('Wpisz wymiary i umieść zlew lub płytę w obrębie odcinka blatu.');
      fixtures[kind]=row;
    }
    return Object.keys(fixtures).length?fixtures:undefined;
  }

  FC.drawingSurfaceFixtures={fixtureFields,readFixtures};
})(window);
