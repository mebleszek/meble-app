(function(){
  'use strict';
  const FC = window.FC;
  const {h,info,makeAccordion} = FC.dataSettingsDom;

  function dimensionFields(sample,draft,refresh){
    const A=FC.cabinetAppearance;
    if(sample.preset)return null;
    const preset=sample.kind?A.applianceKey(sample.kind):A.key(sample.cabinet);
    const defaults=sample.kind?A.equipmentDimensions(sample.kind,{}):{};
    const fields=sample.kind?Object.keys(defaults):Object.keys(A.dimensionNames)
      .filter(field=>field!=='width'||sample.cabinet.subType!=='zmywarkowa');
    if(!fields.length)return null;
    const rows=[];
    if(!sample.kind)rows.push(h('p',{class:'muted',text:'Puste pole korzysta z domyślnych wymiarów nowej szafki.'}));
    for(const field of fields){
      const name=A.dimensionNames[field]+(sample.kind?' sprzętu (mm)':' szafki (mm)');
      const max=sample.kind&&field==='depth'?A.depthLimit(sample.kind):3000;
      const entry=A.presets(preset,draft)[field]||defaults[field];
      const input=h('input',{type:'number',min:1,max,step:1,'aria-label':name});
      const check=h('input',{type:'checkbox','aria-label':'Blokada wymiaru · '+name});
      input.placeholder=sample.cabinet?String(Math.round(sample.cabinet[field]*10)):'';
      input.value=entry?.mm||'';
      check.checked=entry?.locked===true;
      const update=()=>{
        if(!input.validity.valid)return;
        const values=draft[A.dimensionKey] ||= {};
        const row=values[preset] ||= {};
        if(!input.value&&check.checked)input.value=defaults[field]?.mm||input.placeholder;
        if(!input.value)delete row[field];
        else row[field]={mm:input.valueAsNumber,locked:check.checked};
        refresh();
      };
      input.addEventListener('change',update);
      check.addEventListener('change',update);
      rows.push(h('div',{class:'cabinet-pattern-dimension'},[
        h('label',{},[document.createTextNode(name),input]),
        h('label',{},[check,document.createTextNode('Blokada wymiaru')])
      ]));
    }
    return makeAccordion('Parametry domyślne',rows);
  }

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
    const fields=dimensionFields(sample,draft,()=>select(three.getAttribute('aria-pressed')==='true'));
    if(fields)dialog.append(fields);
    let opening,axis;
    const H=FC.cabinetHandles;
    if(H&&(sample.preset||(sample.cabinet&&!sample.kind&&H.hasFurnitureFronts(sample.cabinet)))){
      opening=h('select',{class:'cabinet-extra-field__control','aria-label':'System otwierania w podglądzie'},
        [['','Domyślny'],[H.HEXA,H.titles.hexa],[H.UZ,H.titles.uz]].map(([value,text])=>h('option',{value,text})));
      axis=h('select',{class:'cabinet-extra-field__control','aria-label':'Orientacja uchwytów w podglądzie'},
        [['horizontal','Poziomy'],['vertical','Pionowy']].map(([value,text])=>h('option',{value,text})));
      opening.onchange=axis.onchange=()=>select(three.getAttribute('aria-pressed')==='true');
      group.append(opening,axis);
    }
    card.append(dialog);
    let preview;
    const pose={};
    function select(in3d){
      preview?.dispose();
      preview=null;
      viewer.replaceChildren();
      two.setAttribute('aria-pressed',String(!in3d));
      three.setAttribute('aria-pressed',String(in3d));
      const model={...sample,appearance:draft,opening:opening?.value,handleLayout:axis?{orientation:axis.value}:undefined};
      if(axis)axis.disabled=!opening.value;
      if(model.cabinet){
        model.cabinet={...model.cabinet,details:{...model.cabinet.details}};
        if(model.opening)model.cabinet.openingSystem=model.opening;
        if(!model.kind)FC.cabinetAppearance.applyCabinetSize(model.cabinet,draft);
      }
      if(in3d)preview=FC.designTools.mount3d(viewer,{sample:model},pose);
      else if(model.preset&&model.opening)preview=FC.designTools.withPresentation(viewer,()=>{
        viewer.append(FC.drawing3dScene.sampleSetElevation(model));
      });
      else viewer.append(render2d(model.cabinet,model.handleLayout));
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
        model.onclick=()=>{closeModel();disposeModel=showModel(card,name,sample,draft,(cabinet,handleLayout)=>renderPreview(select.value,cabinet,handleLayout));};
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
      if(!sample)return {kind,equipment:kind};
      const cabinet=device?{...sample,height:device.heightMm/10,frontCount:0}:sample;
      if(kind==='dishwasher')return {kind,cabinet:{...cabinet,height:82}};
      return {kind,cabinet};
    }
    for(const [type,label] of [['stojąca','Szafki stojące'],['moduł','Moduły'],['wisząca','Szafki wiszące']]){
      const fields = rows.filter(row=>row.type===type).map(row=>
        patternRow(row.name,row.key,A.styles,(style,cabinet,handleLayout)=>FC.cabinetAppearanceSvg.preview(cabinet||row.sample,{style,handleLayout}),label+' · '+row.name,
          {cabinet:row.sample}));
      card.appendChild(makeAccordion(label,fields,{open:type==='stojąca'}));
    }
    const sketches = Object.entries(A.appliances).map(([kind,{label}])=>{
      const sample=applianceSample(kind);
      function sketch(style){
        const sizes=A.equipmentDimensions(kind,draft);
        const aspect=sample.cabinet?sample.cabinet.height/sample.cabinet.width:
          sizes.width?sizes.depth.mm/sizes.width.mm:undefined;
        return FC.cabinetAppearanceSvg.appliancePreview(kind,style,{aspect});
      }
      return patternRow(label,A.applianceKey(kind),A.applianceStyles,sketch,label,sample);
    });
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
