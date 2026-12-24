(function(){
  'use strict';
  const FC = window.FC;
  const make = (name,cls,text)=>{
    const node = document.createElement(name);
    if(cls)node.className = cls;
    if(text)node.textContent = text;
    return node;
  };
  const getConfig = draft => draft.details.ovenModule ||= {appliances:[],cover:'door'};

  function refresh(draft,section=document.getElementById('cmOvenModule')){
    if(!section || !FC.ovenModule.isModule(draft))return;
    const config = getConfig(draft), heightMm = Math.round(Number(draft.height)*10);
    const remaining = heightMm-config.appliances.reduce((sum,row)=>sum+row.heightMm,0);
    draft.frontCount = remaining<=0 ? 0 : config.cover==='flap' ? 1 : Number(draft.frontCount)===2?2:1;
    const image = section.querySelector('.oven-module-preview');
    const svg = FC.cabinetAppearanceSvg.preview(draft);
    svg ? image.replaceChildren(svg) : image.replaceChildren();
    for(const slot of svg?.querySelectorAll('[data-cabinet-piece]') || []){
      const index = config.appliances.findIndex(row=>row.kind===slot.dataset.cabinetPiece);
      if(index<0)continue;
      slot.dataset.ovenSlot = index;
      slot.classList.add('oven-module-grip');
      slot.style.pointerEvents = 'all';
      slot.onpointerdown = section.startOvenDrag;
      slot.onpointerup = section.finishOvenDrag;
      slot.onpointercancel = section.cancelOvenDrag;
    }
    const message = section.querySelector('[role=status]');
    message.textContent = remaining<0 ? 'Wybrane urządzenia przekraczają wysokość modułu.' : config.appliances.length ? 'Miejsce nad urządzeniami: '+remaining+' mm' : 'Wybierz urządzenie.';
    section.querySelector('.oven-module-cover').hidden = remaining<=0;
  }

  function render(ctx){
    const {draft,container} = ctx, A = FC.ovenModule, config = getConfig(draft);
    const section = make('section','oven-module');
    section.id = 'cmOvenModule';
    const controls = make('div','oven-module-buttons');
    const button = (label,action)=>{
      const node = make('button','btn btn-primary',label);
      node.type='button';
      node.onclick=action;
      return node;
    };
    const rerender = ()=>{ section.remove(); render(ctx); };
    for(const [kind,row] of Object.entries(A.types)){
      const add=button(row.label,()=>{config.appliances=A.select(config.appliances,kind);rerender();});
      add.setAttribute('aria-pressed',String(config.appliances.some(appliance=>appliance.kind===kind)));
      controls.appendChild(add);
    }
    const preview = make('div','oven-module-preview');
    const list = make('ol','oven-module-slots');
    let pointer = null;
    section.startOvenDrag = event=>{
      if(config.appliances.length<2||event.button!==0)return;
      const target = event.currentTarget;
      pointer={id:event.pointerId,index:Number(target.closest('[data-oven-slot]').dataset.ovenSlot)};
      target.setPointerCapture(event.pointerId);
    };
    section.finishOvenDrag = event=>{
      if(pointer?.id!==event.pointerId)return;
      const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-oven-slot]');
      const from = pointer.index;
      pointer=null;
      if(!target || !section.contains(target))return;
      const next=A.swap(config.appliances,from,Number(target.dataset.ovenSlot));
      if(next!==config.appliances){config.appliances=next;rerender();}
    };
    section.cancelOvenDrag = ()=>{pointer=null;};
    config.appliances.forEach((row,index)=>{
      const slot = make('li','oven-module-slot'), title = make('span','oven-module-grip',A.types[row.kind].label);
      slot.dataset.ovenSlot = index;
      const heightLabel=make('label','cabinet-extra-field__label','Wysokość urządzenia (mm)');
      const height=make('input','cabinet-extra-field__control');
      height.type='number';height.min=1;height.step=1;height.value=row.heightMm;
      heightLabel.appendChild(height);
      const updateHeight=()=>{row.heightMm=Number(height.value);refresh(draft,section);};
      height.oninput=updateHeight;
      const move = button(index===0?'Zamień z dolnym':'Zamień z górnym',()=>{
        config.appliances=A.swap(config.appliances,index,index===0?1:0);rerender();
      });
      move.hidden=config.appliances.length<2;
      title.onpointerdown = section.startOvenDrag;
      title.onpointerup = section.finishOvenDrag;
      title.onpointercancel = section.cancelOvenDrag;
      const remove=button('Usuń',()=>{config.appliances=config.appliances.filter((_,i)=>i!==index);rerender();});
      remove.setAttribute('aria-label','Usuń: '+A.types[row.kind].label);
      slot.append(title,heightLabel);
      FC.cabinetModalFields?.appendEquipmentDepthField(slot,draft,row.kind,{
        isNew:ctx.cabinetModalState?.mode==='add',onChange:ctx.refreshCabinetModalButtons
      });
      slot.append(move,remove);
      list.appendChild(slot);
    });
    const cover=make('label','cabinet-extra-field__label oven-module-cover','Front nad urządzeniami');
    const select=make('select','cabinet-extra-field__control');
    for(const [value,text] of [['door:1','1 drzwi'],['door:2','2 drzwi'],['flap:1','Klapa']]){
      const option=make('option','',text);
      option.value=value;select.appendChild(option);
    }
    select.value=config.cover+':'+(Number(draft.frontCount)===2?2:1);
    select.onchange=()=>{
      const [kind,count]=select.value.split(':');
      config.cover=kind;
      draft.frontCount=Number(count);
      if(kind==='flap'){
        draft.details.flapVendor='blum';
        draft.details.flapKind='HK_top';
      }
      refresh(draft,section);
    };
    cover.appendChild(select);
    const status=make('p','muted xs');
    status.setAttribute('role','status');
    section.append(controls,preview,list,cover,status);
    container.prepend(section);
    refresh(draft,section);
  }
  FC.ovenModuleView = {render,refresh};
})();
