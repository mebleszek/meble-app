(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};

  function open({address,name,qty,width,height,isCurrent,onSave}){
    const policy=()=>FC.projectPcvGuard.read({roomId:address.roomId,edit:true});
    const access=()=>{
      const state=policy();
      if(!state.ok)return state;
      if(state.mode!=='project'||state.projectId!==address.projectId||!isCurrent())
        return {ok:false,code:'PROJECT_WRITE_CONFLICT'};
      return FC.projectPcvOverrides.getAllowance(address);
    };
    const value=access();
    if(!value.ok){FC.projectPcvGuard.notify(value);return;}
    const allowance=FC.cutAllowance, {node,field}=FC.drawingEditorControls;
    const form=node('form',{class:'material-part-options panel-box-form'});
    const scroll=node('div',{class:'panel-box-form__scroll'});
    scroll.append(node('h3',{},name+(qty>1?' · '+qty+' szt.':'')));
    const summary=node('p',{'aria-live':'polite'}), initial=allowance.key(value.cutAllowance);
    const fields=node('fieldset',{class:'drawing2d-surface-size'});
    fields.append(node('legend',{},'Krawędź naddatku'));
    allowance.edges.forEach((key,i)=>field(fields,allowance.partLabels[i],key,value.cutAllowance?.[key]||0,0));
    scroll.append(fields,summary);
    const footer=node('div',{class:'panel-box-form__footer'});
    const cancel=node('button',{class:'btn btn-danger',type:'button'},'Anuluj');
    const save=node('button',{class:'btn btn-success',type:'submit'},'Zapisz');
    footer.append(cancel,save);form.append(scroll,footer);
    const read=()=>allowance.fields(new FormData(form),'');
    let saving=false;

    function refresh(){
      let next;
      try{next=read();}catch(_){save.disabled=true;return;}
      const [w,h]=allowance.blank(width,height,next);
      summary.textContent='Po montażu '+width+' × '+height+' mm · Do rozkroju '+w+' × '+h+' mm';
      save.disabled=saving||allowance.key(next)===initial||![w,h].every(Number.isSafeInteger);
    }

    function write(next){
      const result=access();
      if(!result.ok)return result;
      return FC.projectPcvOverrides.setAllowance(address,next);
    }

    form.addEventListener('input',refresh);
    function mayClose(){
      if(saving)return false;
      try{if(allowance.key(read())===initial)return true;}catch(_){}
      return FC.confirmBox.ask({title:'Anulować zmianę naddatku?',message:'Wpisane wartości zostaną utracone.',
        confirmText:'Anuluj zmiany',cancelText:'Wróć',confirmTone:'danger'});
    }

    cancel.addEventListener('click',async()=>{if(await mayClose())FC.panelBox.close();});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(saving||save.disabled||!form.reportValidity())return;
      const next=read();
      saving=true;refresh();
      try{
        const writer=FC.applicationWrite;
        const result=writer?await writer.draftHandler(()=>write(next))():write(next);
        if(result?.ok){FC.panelBox.close();onSave();}
        else if(result)FC.projectPcvGuard.notify(result);
      }finally{saving=false;refresh();}
    });
    refresh();
    FC.panelBox.open({title:'Naddatek do docinki',contentNode:form,width:'720px',
      dismissOnOverlay:false,beforeClose:mayClose});
  }

  FC.materialCutAllowanceView={open};
})(window);
