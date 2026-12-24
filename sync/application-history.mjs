// One same-document history entry protects the application workspace. Leaving
// Start follows ordinary browser history.
export function installApplicationHistory(w){
 const {FC:fc,history}=w;
 if(!history?.pushState)return {update(){},close(){}};
 const key='meble-workspace-navigation-v1';
 let busy=false,settling=false,closed=false;
 const home=()=>w.uiState?.entry==='home';
 function update(){
  if(closed||settling||!w.__FC_MAIN_ACCESS__.isValid())return;
  const inside=history.state?.[key]===true;
  if(home()&&inside){settling=true;history.back();}
  else if(!home()&&!inside)history.pushState({...history.state,[key]:true},'');
 }
 async function back(event){
  if(settling){settling=false;update();return;}
  if(closed||event.state?.[key]===true||home()||!w.__FC_MAIN_ACCESS__.isValid())return;
  // Keep the workspace's entry while the normal Save/Cancel/Return decision
  // runs. A second Back action cannot skip that decision.
  update();
  if(busy)return;
  busy=true;
  try{
   const state=w.uiState;
   if(fc.investorEditorState?.hasUiLock?.()||fc.priceModal?.isItemDirty?.()||fc.drawingEditor?.hasPendingForm?.()||
    w.document.querySelector('.panel-box-backdrop')||w.document.getElementById('cabinetModal')?.style.display==='block'){
    fc.infoBox?.open({title:'Dokończ edycję',message:'Zapisz lub zamknij otwarty formularz, żeby wrócić.',okOnly:true});
    return;
   }
   if(['app','rooms'].includes(state.entry))await fc.actions.dispatch('open-investors-list',{event});
   else if(state.entry==='investorsList')await fc.actions.dispatch('close-investors-list',{event});
   else if(state.entry==='serviceOrdersList')await fc.actions.dispatch('close-service-orders-list',{event});
   else await fc.applicationLifecycle.dispatch('open-home',()=>fc.views.openHome());
  }finally{busy=false;update();}
 }
 const listener=event=>{void back(event).catch(()=>{});};
 w.addEventListener('popstate',listener);update();
 return {update,close(){closed=true;w.removeEventListener('popstate',listener);}};
}
