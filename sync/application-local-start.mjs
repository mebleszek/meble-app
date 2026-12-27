// A read-only replica of Start. Only the authenticated runtime can navigate.
export async function continueStart(w,choice,assertAccess){
  const fc=w.FC;
  if(!choice||fc.session?.active||!fc.applicationLifecycle)return;
  assertAccess();
  if(!['open-furniture-hub','open-workshop-hub','open-studio-furniture','open-data-settings'].includes(choice.action))return false;
  return fc.actions.dispatch(choice.action,{element:w.document.createElement('button')});
}

export function mountLocalStart({document:doc,assertAccess,work}){
  const shell=doc.getElementById('main-login'),original=shell.querySelector('.auth-card');
  const template=doc.getElementById('business-template').content.querySelector('#homeView');
  const host=doc.createElement('div'),home=template.cloneNode(true);
  host.id='local-start';host.className='container';home.removeAttribute('id');
  let choice=null,closed=false,finish;
  for(const button of home.querySelectorAll('button')){
    const action=button.getAttribute('data-action');
    button.removeAttribute('data-action');button.removeAttribute('id');button.type='button';
    button.addEventListener('click',()=>{
      if(closed||choice?.action===action)return;
      assertAccess();finish?.();choice={action};finish=work.begin(button,'Otwieranie…');
    });
  }
  const account=doc.getElementById('main-auth-bar'),parent=account.parentNode,anchor=account.nextSibling;
  const spacer=doc.createElement('header'),left=doc.createElement('div');
  spacer.setAttribute('aria-hidden','true');left.className='left';spacer.append(left,doc.createElement('div'));
  doc.getElementById('auth-theme').disabled=true;
  host.append(home);shell.append(account,spacer,host);shell.classList.add('local-start-active');
  original.hidden=true;account.hidden=false;
  return {close(){
    if(closed)return;
    closed=true;finish?.();parent.insertBefore(account,anchor);host.remove();spacer.remove();
    original.hidden=false;shell.classList.remove('local-start-active');
    const result=choice;choice=null;return result;
  }};
}
