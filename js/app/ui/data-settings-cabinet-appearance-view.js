(function(){
  'use strict';
  const FC = window.FC;
  const {h,info,makeAccordion} = FC.dataSettingsDom;

  function render(scroll){
    const A = FC.cabinetAppearance;
    const draft = {...A.read()};
    const card = h('section',{class:'data-settings-card'});
    card.append(h('h3',{text:'Wzorzec szafek'}),h('p',{class:'muted',text:'Grafika jest wspólna dla wszystkich projektów w tym profilu.'}));
    const rows = A.catalog();
    for(const [type,label] of [['stojąca','Szafki stojące'],['moduł','Moduły'],['wisząca','Szafki wiszące']]){
      const fields = rows.filter(row=>row.type===type).map(row=>{
        const select = h('select',{class:'cabinet-extra-field__control','aria-label':label+' · '+row.name},
          Object.entries(A.styles).map(([value,text])=>h('option',{value,text})));
        const preview = h('span',{class:'cabinet-pattern-sample'});
        const refresh = ()=>preview.replaceChildren(FC.cabinetAppearanceSvg.preview(row.sample,{style:select.value}));
        select.value = Object.hasOwn(A.styles,draft[row.key]) ? draft[row.key] : 'technical';
        select.onchange = ()=>{ draft[row.key]=select.value; refresh(); };
        refresh();
        return h('label',{class:'cabinet-pattern-row'},[preview,h('span',{text:row.name}),select]);
      });
      card.appendChild(makeAccordion(label,fields,{open:type==='stojąca'}));
    }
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
