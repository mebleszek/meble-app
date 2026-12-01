(function(){
  'use strict';
  const FC = window.FC;
  const {h,info,makeAccordion} = FC.dataSettingsDom;

  function render(scroll){
    const A = FC.cabinetAppearance;
    const draft = {...A.read()};
    const card = h('section',{class:'data-settings-card'});
    card.append(h('h3',{text:'Wzorzec szafek'}),h('p',{class:'muted',text:'Grafika jest wspólna dla wszystkich projektów w tym profilu.'}));
    function patternRow(name,key,styles,renderPreview,label=name){
      const select = h('select',{class:'cabinet-extra-field__control','aria-label':label},
        Object.entries(styles).map(([value,text])=>h('option',{value,text})));
      const preview = h('span',{class:'cabinet-pattern-sample'});
      const refresh = ()=>preview.replaceChildren(renderPreview(select.value));
      select.value = Object.hasOwn(styles,draft[key]) ? draft[key] : 'technical';
      select.onchange = ()=>{ draft[key]=select.value; refresh(); };
      refresh();
      return h('label',{class:'cabinet-pattern-row'},[preview,h('span',{text:name}),select]);
    }
    const rows = A.catalog();
    for(const [type,label] of [['stojąca','Szafki stojące'],['moduł','Moduły'],['wisząca','Szafki wiszące']]){
      const fields = rows.filter(row=>row.type===type).map(row=>
        patternRow(row.name,row.key,A.styles,style=>FC.cabinetAppearanceSvg.preview(row.sample,{style}),label+' · '+row.name));
      card.appendChild(makeAccordion(label,fields,{open:type==='stojąca'}));
    }
    const sketches = Object.entries(A.appliances).map(([kind,{label}])=>
      patternRow(label,A.applianceKey(kind),A.applianceStyles,style=>FC.cabinetAppearanceSvg.appliancePreview(kind,style)));
    card.appendChild(makeAccordion('Sprzęty i wyposażenie',sketches));
    const cancel = h('button',{class:'btn btn-primary',type:'button',text:'Anuluj zmiany'});
    const save = h('button',{class:'btn btn-success',type:'button',text:'Zapisz'});
    cancel.onclick = ()=>render(scroll);
    save.onclick = ()=>{
      if(!A.write(draft)){info('Nie zapisano ustawień','Wybór pozostał w formularzu.');return;}
      info('Zapisano','Wzorce szafek zostały zapisane.');
    };
    card.appendChild(h('div',{class:'data-settings-actions'},[cancel,save]));
    scroll.replaceChildren(card);
  }

  FC.dataSettingsCabinetAppearanceView = {render};
})();
