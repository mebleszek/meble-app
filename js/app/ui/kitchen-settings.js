(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const types=['economy','standard','comfort','premium'];
  const systems={axis_pro:'GTV Axis Pro',tandembox_antaro:'Blum TANDEMBOX',merivobox:'Blum MERIVOBOX',legrabox:'Blum LEGRABOX'};
  const openings={uz:'GTV UZ-819',hexa:'GTV HEXA',mill:'Frez J',push:'TIP-ON'};
  const upper={standard:'720 mm',fascia:'Blenda 100 mm',ceiling:'Pod sufit',double:'Dwa poziomy',none:'Bez górnych'};
  const stages={lighting:'LED dodatkowe',glass:'Witryny',servo:'Napęd szuflady',corner:'Wyposażenie narożników',
    cargo:'Cargo i spiżarnia',system:'System szuflad',quantity:'Liczba szuflad',top:'Blat',front:'Fronty',body:'Korpusy'};
  const lengths={worktop:['Blat roboczy między zlewem i płytą',600],clearance:['Przejście między ciągami',900],gap:['Blat obok płyty',300],
    doorWidth:['Maks. szerokość drzwi',600],drawerWidth:['Maks. szerokość szuflad',1000],minimumDrawer:['Min. szerokość szuflad',400],
    corner:['Blenda narożna',40],returnCorner:['Blenda przy piekarniku',60]};
  function factory(){
    const base=Object.fromEntries(Object.entries(lengths).map(([k,[,n]])=>[k,n]));
    base.order=Object.keys(stages);
    types.forEach((type,i)=>{
      base[type]={
        body:['m_kitchen_alaska','m1','m1','m_kitchen_cash'][i],front:['m_kitchen_alaska','m1','m_kitchen_acrylic','m_kitchen_lacquer'][i],
        back:i===3?'m_kitchen_anth':'m4',top:['m_worktop_d4225_ov','m_worktop_d4225_ov','m_worktop_f800_st9','m_kitchen_hpl'][i],
        panel:['none','m1','m_kitchen_panel','m_kitchen_panel_hpl'][i],opening:['uz','hexa','hexa','mill'][i],
        upper:['standard','fascia','ceiling','double'][i],drawers:Object.keys(systems)[i],banks:[1,2,3,99][i],dishwasher:[0,450,600,600][i],
        cargo:i>0,nerka:i===2,magic_corner:i===3,rack:i<2,sorter:i>0,led:i>=2,glass:i>=2,lift:false,
        cutlery:i>0,servo:i===3,pantry:i>=2,pantryLed:i===3
      };
    });
    return base;
  }
  function read(){
    const value=FC.programDefaults?.read?.().kitchenDesigner||{},rules=factory();
    for(const k of types)Object.assign(rules[k],value[k]);
    for(const k of Object.keys(lengths))if(value[k]>0)rules[k]=value[k];
    if(value.order?.length===rules.order.length&&rules.order.every(k=>value.order.includes(k)))rules.order=value.order.slice();
    return rules;
  }
  function materials(){
    return (FC.catalogSelectors?.getSheetMaterials?.()||[]).filter(row=>!row.id.startsWith('m_drawer_bottom_'));
  }
  function open(scroll,setView){
    const {node}=FC.drawingEditorControls;
    const draft=read(),box=node('form',{class:'data-settings-card kitchen-editor'}),info=node('p',{role:'status'});
    const goBack=()=>setView('menu');
    const button=(label,fn)=>{const b=node('button',{type:'button',class:'btn'},label);b.onclick=fn;return b;};
    function draw(active){
      box.replaceChildren(node('h3',{},'Projektant kuchni'),node('p',{},'Domyślne ustawienia nowych propozycji. Wymogi klienta wybierzesz w RYSUNKU.'));
      function section(title){
        const d=node('details',{name:'kitchen-section'});d.open=active===title;
        d.append(node('summary',{},title));box.append(d);
        d.ontoggle=()=>{if(d.open)scroll.scrollTop+=d.getBoundingClientRect().top-scroll.getBoundingClientRect().top;};
        return d;
      }
      function field(group,title,obj,k,choices){
        const el=node('label',{},title);
        const input=node(choices?'select':'input',choices?{}:{type:'number',min:1,max:3000,required:''});
        if(choices){
          for(const [key,label] of Object.entries(choices))input.append(node('option',{value:key},label));
          if(!Object.hasOwn(choices,obj[k]))input.append(node('option',{value:obj[k]},'Brak w katalogu · '+obj[k]));
        }
        input.value=obj[k];input.oninput=()=>{obj[k]=typeof obj[k]==='number'?Number(input.value):input.value;};
        el.append(input);group.append(el);
      }
      const list=materials();
      for(const type of types){
        const d=section(FC.layoutOptions.profiles[type][0]),rule=draft[type];
        for(const [key,title,allowed] of [['body','Korpus',['laminat']],['front','Front',['laminat','lakier','akryl']],['back','Plecy',['hdf','laminat']],
          ['top','Blat',['blat']],['panel','Panel ścienny',['laminat','splashback']]]){
          const opts=key==='panel'?{none:'Bez panelu'}:{};
          for(const row of list.filter(r=>allowed.includes(r.materialType)))opts[row.id]=row.name;
          field(d,title,rule,key,opts);
        }
        field(d,'Otwieranie dolnych',rule,'opening',openings);field(d,'Szuflady',rule,'drawers',systems);
        field(d,'Liczba szafek szufladowych',rule,'banks',{0:'Bez szuflad',1:'1',2:'2',3:'3',4:'4',5:'5',99:'Maksymalnie dużo'});
        field(d,'Górne',rule,'upper',upper);field(d,'Zmywarka',rule,'dishwasher',{0:'Bez zmywarki',450:'45 cm',600:'60 cm'});
        for(const [k,name] of Object.entries(FC.layoutOptions.names)){
          const label=node('label',{class:'drawing-layout-check'},name),check=node('input',{type:'checkbox'});
          check.checked=rule[k];check.onchange=()=>{rule[k]=check.checked;};label.prepend(check);d.append(label);
        }
      }
      const ergonomic=section('Ergonomia i wymiary (mm)');
      for(const [key,[title]] of Object.entries(lengths))field(ergonomic,title,draft,key);
      const order=section('Kolejność oszczędności');
      const reorder=()=>{
        while(order.children.length>1)order.lastChild.remove();
        draft.order.forEach((key,i)=>{
          const line=node('div',{class:'layout-views'},(i+1)+'. '+stages[key]);
          for(const step of [-1,1])if(draft.order[i+step])line.append(button(step<0?'↑':'↓',()=>{
            draft.order.splice(i,1);draft.order.splice(i+step,0,key);reorder();
          }));
          order.append(line);
        });
      };reorder();
      const save=node('button',{class:'btn btn-success',type:'submit'},'Zapisz');
      box.append(info,button('Domyślne',()=>{Object.assign(draft,factory());draw();info.textContent='Przywrócono w formularzu. Zapisz, aby zachować.';}),
        button('Anuluj',goBack),save);
    }
    const save=(FC.applicationWrite?.handler||((fn)=>fn))(()=>{
      if(draft.minimumDrawer>draft.drawerWidth||draft.returnCorner<draft.corner){info.textContent='Sprawdź zakresy szerokości szuflad i blend.';return;}
      if(!FC.programDefaults.writeKitchenDesigner(draft)){info.textContent='Nie zapisano ustawień.';return;}
      goBack();
    });
    box.onsubmit=e=>{e.preventDefault();return save();};
    draw();scroll.replaceChildren(box);scroll.scrollTop=0;
  }
  FC.kitchenSettings={types,systems,openings,upper,stages,factory,read,open,materials};
})(window);
