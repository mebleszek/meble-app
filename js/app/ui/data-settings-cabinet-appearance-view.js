(function(){
  'use strict';
  const FC = window.FC;
  const {h,info,makeAccordion} = FC.dataSettingsDom;

  function showModel(card,name,sample,draft,render2d){
    const dialog=h('dialog',{class:'cabinet-pattern-inspector','aria-labelledby':'cabinet-pattern-inspector-title'});
    const viewer=h('div',{class:'cabinet-pattern-viewer'});
    const button=(label,action)=> {
      const control=h('button',{class:'btn btn-secondary',type:'button',text:label});
      control.onclick=action;
      return control;
    };
    const two=button('2D',()=>select(false)),three=button('3D',()=>select(true));
    const close=button('Zamknij',()=>dialog.close());
    const group=h('div',{class:'cabinet-pattern-inspector-controls',role:'group','aria-label':'Widok wzorca'},[two,three,close]);
    dialog.append(h('h3',{id:'cabinet-pattern-inspector-title',text:name}),group,viewer);
    card.append(dialog);
    let preview;
    const pose={};
    function select(in3d){
      preview?.dispose();
      preview=null;
      viewer.replaceChildren();
      two.setAttribute('aria-pressed',String(!in3d));
      three.setAttribute('aria-pressed',String(in3d));
      if(in3d)preview=FC.drawing3dPreview.mount(viewer,{sample:{...sample,appearance:draft}},pose);
      else viewer.append(render2d());
    }
    const escape=event=>{
      if(event.key!=='Escape')return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dialog.close();
    };
    const dispose=()=>{
      window.removeEventListener('keydown',escape,true);
      preview?.dispose();
      preview=null;
      dialog.remove();
    };
    dialog.addEventListener('close',dispose,{once:true});
    dialog.showModal();
    window.addEventListener('keydown',escape,true);
    select(true);
    return dispose;
  }

  function render(scroll){
    const A = FC.cabinetAppearance;
    const draft = {...A.read()};
    const resetRows=[];
    const card = h('section',{class:'data-settings-card'});
    card.append(h('h3',{text:'Wzorzec szafek'}),h('p',{class:'muted',text:'Grafika jest wspólna dla wszystkich projektów w tym profilu.'}));
    let disposeModel;
    const closeModel=()=>{disposeModel?.();disposeModel=null;};
    function patternRow(name,key,styles,renderPreview,label=name,sample){
      const select = h('select',{class:'cabinet-extra-field__control','aria-label':label},
        Object.entries(styles).map(([value,text])=>h('option',{value,text})));
      const preview = h('span',{class:'cabinet-pattern-sample'});
      const refresh = ()=>preview.replaceChildren(renderPreview(select.value));
      const reset=()=>{
        select.value=Object.hasOwn(styles,draft[key])?draft[key]:'technical';
        refresh();
      };
      select.onchange = ()=>{ draft[key]=select.value; refresh(); };
      resetRows.push(reset);
      reset();
      const row=h('div',{class:'cabinet-pattern-row'},[preview,h('span',{text:name}),select]);
      if(sample){
        const model=h('button',{class:'btn btn-secondary cabinet-pattern-model',type:'button',text:'Podgląd 2D / 3D','aria-label':name+' · podgląd 2D / 3D'});
        model.onclick=()=>{closeModel();disposeModel=showModel(card,name,sample,draft,()=>renderPreview(select.value));};
        row.append(model);
      }
      return row;
    }
    const rows = A.catalog();
    const pilot = sample=>['lodowkowa','zmywarkowa','piekarnikowa'].includes(sample.subType);
    function applianceSample(kind){
      const sample=rows.find(({sample})=>pilot(sample)
        &&(sample.subType==='piekarnikowa'?sample.type==='moduł'&&A.variant(sample)===kind
          : sample.subType==='zmywarkowa'?kind==='dishwasher'&&A.variant(sample)==='60'
          : kind===(A.variant(sample)==='wolnostojaca'?'free-fridge':'built-in-fridge')))?.sample;
      const device=sample?.details.ovenModule?.appliances[0];
      if(!sample)return {equipment:kind};
      return {cabinet:device?{...sample,height:device.heightMm/10,frontCount:0}:sample};
    }
    for(const [type,label] of [['stojąca','Szafki stojące'],['moduł','Moduły'],['wisząca','Szafki wiszące']]){
      const fields = rows.filter(row=>row.type===type).map(row=>
        patternRow(row.name,row.key,A.styles,style=>FC.cabinetAppearanceSvg.preview(row.sample,{style}),label+' · '+row.name,
          {cabinet:row.sample}));
      card.appendChild(makeAccordion(label,fields,{open:type==='stojąca'}));
    }
    const sketches = Object.entries(A.appliances).map(([kind,{label}])=>
      patternRow(label,A.applianceKey(kind),A.applianceStyles,style=>FC.cabinetAppearanceSvg.appliancePreview(kind,style),label,applianceSample(kind)));
    card.appendChild(makeAccordion('Sprzęty i wyposażenie',sketches));
    const sets=['A','C','D'].map(preset=>{
      const name='Zestaw '+preset, icon='assets/set-presets/preset-'+preset.toLowerCase()+'.svg';
      const sketch=()=>h('img',{src:icon,alt:name});
      const button=h('button',{class:'btn btn-secondary cabinet-pattern-model',type:'button',text:'Podgląd 2D / 3D','aria-label':name+' · podgląd 2D / 3D','data-cabinet-set-preview':preset});
      button.onclick=()=>{closeModel();disposeModel=showModel(card,name,{preset},draft,sketch);};
      return h('div',{class:'cabinet-pattern-row'},[h('span',{class:'cabinet-pattern-sample'},[sketch()]),h('span',{text:name}),button]);
    });
    card.appendChild(makeAccordion('Zestawy',sets));
    const cancel = h('button',{class:'btn btn-primary',type:'button',text:'Anuluj zmiany'});
    const save = h('button',{class:'btn btn-success',type:'button',text:'Zapisz'});
    cancel.onclick = ()=>{
      for(const key of Object.keys(draft))delete draft[key];
      Object.assign(draft,A.read());
      resetRows.forEach(reset=>reset());
    };
    save.onclick = ()=>{
      if(!A.write(draft)){info('Nie zapisano ustawień','Wybór pozostał w formularzu.');return;}
      info('Zapisano','Wzorce szafek zostały zapisane.');
    };
    card.appendChild(h('div',{class:'data-settings-actions'},[cancel,save]));
    scroll.replaceChildren(card);
    return closeModel;
  }

  FC.dataSettingsCabinetAppearanceView = {render};
})();
