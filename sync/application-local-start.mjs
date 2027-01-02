// A read-only replica of Start. Only the authenticated runtime can navigate.
export async function continueStart(w,choice,assertAccess){
  const fc=w.FC;
  if(!choice||fc.session?.active||!fc.applicationLifecycle)return;
  assertAccess();
  if(!['open-furniture-hub','open-workshop-hub','open-studio-furniture','open-data-settings'].includes(choice.action))return false;
  const dispatch=action=>fc.actions.dispatch(action,{element:w.document.querySelector?.('[data-action="'+action+'"]')||w.document.createElement('button')});
  if(!choice.next)return dispatch(choice.action);
  if(choice.action!=='open-furniture-hub'||!fc.workModeHub?.getModeConfig('furnitureProjects').actions.some(row=>row.action===choice.next))return false;
  if(await dispatch(choice.action)===false||fc.session?.active)return false;
  assertAccess();
  return dispatch(choice.next);
}

export function mountLocalStart({document:doc,assertAccess,work}){
  const shell=doc.getElementById('main-login'),original=shell.querySelector('.auth-card');
  const template=doc.getElementById('business-template').content.querySelector('#homeView');
  const host=doc.createElement('div'),home=template.cloneNode(true);
  host.id='local-start';host.className='container';home.removeAttribute('id');
  let choice=null,closed=false,finish;
  const hub=doc.createElement('div'),fc=doc.defaultView.FC;
  const furniture='open-furniture-hub';
  async function showProjects(button){
    const target=choice={action:furniture};
    if(!fc?.workModeHub){
      finish=work.begin(button,'Otwieranie…',true);
      try{await import('../js/app/ui/work-mode-hub.js?v=20270102_front_services_1');}
      catch(_){return;} // Normal dispatch still opens the menu after startup.
    }
    if(closed||choice!==target)return;
    assertAccess();finish?.();finish=null;
    doc.defaultView.FC.workModeHub.renderModeHub('furnitureProjects',hub);
    for(const actionButton of hub.querySelectorAll('button')){
      const next=actionButton.getAttribute('data-action');
      actionButton.removeAttribute('data-action');
      actionButton.addEventListener('click',()=>{
        if(closed||choice?.next===next)return;
        assertAccess();finish?.();finish=null;
        if(next==='close-mode-hub'){
          choice=null;hub.replaceWith(home);button.focus();return;
        }
        choice={action:furniture,next};
        finish=work.begin(actionButton,'Otwieranie…',true);
      });
    }
    home.replaceWith(hub);
  }
  for(const button of home.querySelectorAll('button')){
    const action=button.getAttribute('data-action');
    button.removeAttribute('data-action');button.removeAttribute('id');button.type='button';
    button.addEventListener('click',()=>{
      if(closed||choice?.action===action)return;
      assertAccess();finish?.();
      if(action===furniture){void showProjects(button);return;}
      choice={action};finish=work.begin(button,'Otwieranie…',true);
    });
  }
  const account=doc.getElementById('main-auth-bar'),parent=account.parentNode,anchor=account.nextSibling;
  const spacer=doc.createElement('header'),left=doc.createElement('div');
  spacer.setAttribute('aria-hidden','true');left.className='left';spacer.append(left,doc.createElement('div'));
  doc.getElementById('auth-theme').disabled=true;
  host.append(home);shell.append(account,spacer,host);shell.classList.add('local-start-active');
  original.hidden=true;account.hidden=false;
  return {get investorsFirst(){return choice?.next==='open-investors-list';},close(){
    if(closed)return;
    closed=true;finish?.();parent.insertBefore(account,anchor);host.remove();spacer.remove();
    original.hidden=false;shell.classList.remove('local-start-active');
    const result=choice;choice=null;return result;
  }};
}
