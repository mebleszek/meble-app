// A read-only view over the already authenticated installation image.
// No editor, write API, storage access, or reuse of the preview as project data.
export function localRooms(rows){
  if(rows.fc_edit_session_v1!=null)return null;
  const removed=new Set(JSON.parse(rows.fc_investor_removed_ids_v1||'[]'));
  const investors=new Map(JSON.parse(rows.fc_investors_v1||'[]').map(inv=>[inv.id,inv]));
  const rooms=[];
  for(const record of JSON.parse(rows.fc_projects_v1||'[]')){
    const {id,investorId,projectData,meta}=record,inv=investors.get(investorId);
    if(!inv||removed.has(investorId)||meta?.roomProject?.removed)continue;
    if(!id||meta?.roomProject?.roomId!==id||projectData?.meta?.assignedInvestorId!==investorId)continue;
    const def=projectData.meta.roomDefs?.[id],room=projectData[id];
    if(!room||def?.id!==id)continue;
    const owner=inv.companyName||inv.name||'Inwestor';
    const title=def.name||def.label||record.title||'Pomieszczenie';
    const cabinets=(room.cabinets||[]).map(item=>{
      const dims=[item.width,item.height,item.depth].map(cm=>Math.round(Number(cm)*10));
      return [item.name||item.type||'Szafka',item.subType,dims.every(mm=>mm>0&&Number.isFinite(mm))?dims.join(' × ')+' mm':''].filter(Boolean).join(' · ');
    });
    rooms.push({id,investorId,label:owner+' · '+title,cabinets});
  }
  return rooms;
}

// Dispatch the ordinary navigation, never an editor write or a synthetic click.
// A room may have disappeared or changed owner during discovery.
export async function continueStart(w,choice,assertAccess){
  const fc=w.FC;
  const navigate=(action,attribute,id)=>{
    assertAccess();
    const element=w.document.createElement('button');
    if(attribute)element.setAttribute(attribute,id);
    return fc.actions.dispatch(action,{element});
  };
  if(!choice||fc.session?.active||!fc.applicationLifecycle)return;
  assertAccess();
  if(!choice.room){
    if(['open-furniture-hub','open-workshop-hub','open-studio-furniture','open-data-settings'].includes(choice.action))return navigate(choice.action);
    return false;
  }
  const {id,investorId}=choice.room;
  const valid=()=>!fc.session?.active&&fc.investors.getById(investorId)
    &&fc.roomProjectStore.list(investorId).some(row=>row.id===id&&row.investorId===investorId);
  if(!valid())return false;
  if(!await navigate('open-investor','data-inv-id',investorId))return false;
  assertAccess();
  if(fc.investors.getCurrentId()!==investorId||!valid())return false;
  // A new investor context can automatically bring up the room picker.
  fc.roomProjectPicker?.close();
  return navigate('open-room','data-room',id);
}

export function mountLocalStart({document:doc,rooms,assertAccess}){
  const shell=doc.getElementById('main-login'),original=shell.querySelector('.auth-card');
  const template=doc.getElementById('business-template').content.querySelector('#homeView');
  const node=(type,classes,text)=>{
    const el=doc.createElement(type);el.className=classes;if(text)el.textContent=text;return el;
  };
  const host=node('div','container'),home=template.cloneNode(true);
  host.id='local-start';home.removeAttribute('id');
  const feedback=node('div','card'),note=node('div','muted');
  note.setAttribute('role','status');
  const bar=node('progress','offline-update-progress');
  bar.setAttribute('aria-label','Postęp synchronizacji');
  const detail=node('div','muted'),list=node('div','home-actions');
  const panel=node('div','card'),preview=node('ol','');
  panel.append(node('h3','','Projekty na tym urządzeniu'),list);
  panel.hidden=true;
  const cancel=node('button','btn','Anuluj wybór');
  cancel.type='button';cancel.hidden=true;
  let choice=null,closed=false;
  const choose=(action,room)=>{
    if(closed)return;
    assertAccess();
    choice=action?{action,room}:null;
    panel.hidden=action!=='open-furniture-hub';
    cancel.hidden=!action;
    preview.replaceChildren();
    if(room){
      detail.textContent=room.label+' · Kopia lokalna. Otworzę po sprawdzeniu danych.';
      for(const line of room.cabinets)preview.append(node('li','',line));
    }
    else if(action)detail.textContent=panel.hidden?'Otworzę po sprawdzeniu danych.':'Wybierz projekt, aby sprawdzić go w pierwszej kolejności.';
    else detail.textContent='Dane lokalne · trwa synchronizacja';
    for(const [button,item] of buttons)button.setAttribute('aria-pressed',String(item===room));
  };
  const buttons=new Map();
  for(const room of rooms){
    const button=node('button','btn home-btn',room.label+' · Szafki: '+room.cabinets.length);
    button.type='button';buttons.set(button,room);
    button.addEventListener('click',()=>{
      choose('open-furniture-hub',room);
      feedback.scrollIntoView({block:'start'});
    });
    list.append(button);
  }
  if(!rooms.length)list.append(node('p','muted','Brak lokalnych projektów.'));
  for(const button of home.querySelectorAll('button')){
    const action=button.getAttribute('data-action');
    button.removeAttribute('data-action');button.removeAttribute('id');button.type='button';
    button.addEventListener('click',()=>{
      choose(action);
      if(!panel.hidden)panel.scrollIntoView({block:'nearest'});
    });
  }
  cancel.addEventListener('click',()=>choose(null));
  choose(null);
  feedback.append(detail,bar,note,cancel,preview);
  const account=doc.getElementById('auth-account'),parent=account.parentNode,anchor=account.nextSibling;
  host.append(home,feedback,panel,account);
  shell.append(host);shell.classList.add('local-start-active');
  original.hidden=true;
  return {
    priority:()=>choice?.room?.id,
    progress(label,max,value){
      if(closed)return;
      note.textContent=label;
      if(max>0){bar.max=max;bar.value=value;}else bar.removeAttribute('value');
    },
    close(){
      if(closed)return;
      closed=true;parent.insertBefore(account,anchor);host.remove();
      original.hidden=false;shell.classList.remove('local-start-active');
      const result=choice;choice=null;return result;
    }
  };
}
