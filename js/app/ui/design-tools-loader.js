(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const moduleUrl=path=>new URL('js/app/'+path,document.baseURI).href;
  const sources={
    survey:()=>import(moduleUrl('ui/drawing-survey.js?v=20261228_pomiary_1')).then(()=>FC.drawingSurvey),
    load:()=>import(moduleUrl('investor/delivery-simulator.js?v=transport_wyposazenie')).then(()=>FC.deliverySimulator),
    layouts:()=>Promise.all([import(moduleUrl('ui/kitchen-planner.js?v=20261230_session_1')),import(moduleUrl('ui/kitchen-settings.js?v=kuchnie_1')),
      import(moduleUrl('ui/kitchen-standards.js?v=20261230_fittings_2')),import(moduleUrl('ui/kitchen-comparison-print.js?v=kuchnie_1')),
      import(moduleUrl('ui/kitchen-budget.js?v=20261230_session_1')),
      import(moduleUrl('ui/drawing-layout-library.js?v=20261230_session_1')),
      import(moduleUrl('ui/drawing-layout-mode.js?v=kuchnie_1')),import(moduleUrl('ui/drawing-layout-suggestions.js?v=20261230_session_1')),
      import(moduleUrl('ui/drawing-layout-options.js?v=20261230_session_1')),import(moduleUrl('ui/drawing-layout-comparison.js?v=20261230_session_1'))]).then(()=>FC.drawingLayoutSuggestions),
    motion:()=>Promise.all([import(moduleUrl('ui/drawing-3d-motion.js?v=20261231_mechanisms_1')),
      prepare('fittings')]).then(()=>FC.drawing3dMotion),
    fittings:()=>Promise.all([import(moduleUrl('ui/fitting-shapes.js?v=20261231_mechanisms_1')),
      import(moduleUrl('ui/fitting-models.js?v=20261231_mechanisms_1')),
      import(moduleUrl('ui/drawing-3d-fittings.js?v=20261231_mechanisms_1'))]).then(()=>FC.drawing3dFittings),
    ar:()=>import(moduleUrl('ui/drawing-3d-ar.js?v=20261229_witryna_1')).then(()=>FC.drawingRoomAr),
  };
  const requests=new Map();let warming=false;
  const allowed=()=>root.__FC_MAIN_ACCESS__?.isValid()!==false;
  function prepare(key){
    if(!allowed())return Promise.reject(Error('Sesja już nie jest aktywna.'));
    if(!requests.has(key))requests.set(key,sources[key]().catch(error=>{requests.delete(key);throw error;}));
    return requests.get(key);
  }
  const idle=callback=>root.requestIdleCallback?root.requestIdleCallback(callback,{timeout:350}):root.setTimeout(callback,45);
  function warm(){
    if(warming)return;
    FC.presentationFeatures?.warm();
    const remaining=Object.keys(sources).filter(key=>key!=='motion'&&key!=='fittings');warming=true;
    function next(){
      if(!allowed()||!remaining.length){warming=false;return;}
      void prepare(remaining.shift()).catch(()=>{}).finally(()=>idle(next));
    }
    root.requestAnimationFrame(()=>idle(next));
  }
  async function open(key,show,isCurrent){
    try{const api=await prepare(key);if(allowed()&&isCurrent())show(api);}
    catch(error){if(allowed()&&isCurrent())FC.infoBox.open({title:'Nie udało się otworzyć narzędzia',message:error.message,okOnly:true});}
  }
  function withPresentation(host,create){
    if(FC.drawing3dPreview)return create();
    const loading=document.createElement('p');loading.setAttribute('role','status');loading.textContent='Przygotowanie podglądu…';host.append(loading);
    let active=true,preview;
    Promise.resolve(FC.presentationFeatures?.prepare()).then(()=>{
      if(active&&allowed()&&loading.isConnected){loading.remove();preview=create();}
    }).catch(()=>{if(active)loading.textContent='Podgląd 3D jest obecnie niedostępny.';});
    return {dispose(){active=false;loading.remove();preview?.dispose();}};
  }
  let gallery;
  function fittingPreview(host,item){
    gallery?.dispose();gallery=null;
    if(!host||!item?.id)return;
    const active={};
    gallery=active;
    active.dispose=()=>active.view?.dispose();
    void import(moduleUrl('ui/fitting-gallery.js?v=20261231_mechanisms_1')).then(()=>{
      if(gallery===active&&allowed())active.view=FC.fittingGallery.mount(host,item);
    }).catch(()=>{ /* A preview must never block the price form. */ });
  }
  FC.designTools={warm,prepare,open,withPresentation,fittingPreview,mount3d:(host,options,pose)=>withPresentation(host,()=>FC.drawing3dPreview.mount(host,options,pose))};
})(window);
