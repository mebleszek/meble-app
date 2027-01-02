(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  // No changes to the product record, prices or stored projects.
  const extras=new Set(['nerka','magic_corner','sorter','servo','rack','rack2','junior']);
  function identify(item){
    const key=String(item.id).replace(/^hw_realization_kitchen_/,'');
    const tray=FC.hardwareCatalogSeedData.cutleryPro.find(row=>item.id==='hw_realization_kitchen_'+row.key);
    const rack=FC.dishRack?.byId(item.id);
    if(rack)return {key:rack.levels===2?'rack2':'rack',rack};
    if(tray)return {key:'cutlery',tray};
    if(item.id==='hw_realization_kitchen_'+key&&extras.has(key))return {key};
    const cargo=FC.hardwareCargoCatalog?.specs.find(c=>c.id===item.id);
    if(cargo)return {key:'cargo',cargo};
    const drawer=FC.hardwareDrawerCatalog?.specFor(item.id);
    if(drawer?.productKind==='system'&&/^(gtv_axis_pro|blum_(merivobox|legrabox|tandembox_antaro))$/.test(drawer.family))
      return {key:'drawer',drawer};
    const p=item.technicalParams||{},name=String(item.name||'');
    if(/^(komplet zawiasowy|zawias)$/i.test(p.rola_kompletu?.value)||/^zawias /i.test(name))
      return {key:'hinge',straight:p.forma_prowadnika?.value==='prosty',
        black:/czarn|ony[xk]|obsydian/i.test([name,p.kolor?.value,p.wykonczenie?.value].join(' ')),
        plain:p.hamulec?.value===false,gtv:/gtv/i.test(item.manufacturer)};
    if(/aventos hk|podnośnik.*hk/i.test(name)&&!/zaślep|mocowanie|ogranicznik/i.test(name))return {key:'lift'};
    return null;
  }
  function sample({key,tray,rack,drawer,cargo,straight,black,plain,gtv}){
    const mesh=[],g=FC.fittingShapes.shapes(mesh),M=FC.fittingModels;
    if(key==='hinge')M.hinge(g,1.3,straight,black,gtv,plain);
    if(key==='lift')M.lift(g,540,350,330,.8,true);
    if(key==='sorter')M.bins(g,490,300,380);
    if(key==='cutlery')M.tray(g,tray.width-70,490,45);
    if(key==='servo')M.servo(g,140,350,100,.7);
    if(key==='nerka'||key==='magic_corner')M.corner(g,key,450,720,560,.93);
    if(key==='rack'||key==='rack2'){
      const width=(rack?.width||600)-40,tint=rack&&FC.dishRack.tint(rack);
      M.rack(g,width,rack?.depth||290,tint);
      if(key==='rack2')M.rack(g.shift(0,315,0),width,225,tint,rack?.series!=='white');
    }
    if(key==='junior'||key==='cargo')M.cargo(g,cargo?.width||300,Math.max(720,cargo?.minHeight||0),cargo?.depth||470,135,cargo?.model||'');
    if(key==='drawer'){
      const d=drawer.lengthMm,h=Math.max(50,drawer.installHeightMm-25),tint=FC.fittingShapes.palette.titanium;
      g.box(10,497,-12,0,120-d,120,tint);
      g.box(10,497,0,h,120-d,132-d,tint);
      FC.drawing3dFittings.drawer(g,{system:true,left:0,right:507,sideT:10,bottom:0,top:h,front:0,rear:-d},
        drawer.family.replace(/^(gtv|blum)_/,''),120,{inner:drawer.usage==='wewnętrzna'});
    }
    const min=[Infinity,Infinity,Infinity],max=min.map(n=>-n);
    for(let i=0;i<mesh.length;i+=6)for(let k=0;k<3;k++){
      min[k]=Math.min(min[k],mesh[i+k]);max[k]=Math.max(max[k],mesh[i+k]);
    }
    const center=min.map((n,k)=>(n+max[k])/2),span=Math.hypot(...min.map((n,k)=>max[k]-n));
    return {mesh,center,span,wallMeshes:[],boards:[],marks:[],motions:[]};
  }
  function mount(host,item){
    const ref=identify(item);
    if(!ref)return;
    const node=(type,cls,text='')=>{
      const el=document.createElement(type);el.className=cls;el.textContent=text;return el;
    };
    const panel=node('div','hardware-tech-accordion'),button=node('button','hardware-tech-accordion__head');
    const body=node('div','hardware-tech-accordion__body'),stage=node('div','');
    button.type='button';button.setAttribute('aria-expanded','false');
    button.append(node('span','','Podgląd okucia 3D'),node('span','hardware-tech-accordion__chevron'));
    body.hidden=true;body.append(stage,node('small','','Poglądowy model mechanizmu. Wymiary montażowe sprawdź w karcie producenta.'));
    panel.append(button,body);host.prepend(panel);
    let revision=0,preview;
    function close(){
      ++revision;preview?.dispose();preview=null;
      body.hidden=true;stage.replaceChildren();button.setAttribute('aria-expanded','false');
    }
    button.onclick=async()=>{
      if(!body.hidden)return close();
      const request=++revision;
      body.hidden=false;button.setAttribute('aria-expanded','true');stage.textContent='Przygotowuję model…';
      try{
        await FC.designTools.prepare('fittings');
        if(request!==revision||!panel.isConnected)return;
        const fittingScene=sample(ref);
        if(!Number.isFinite(fittingScene.span)||!fittingScene.mesh.length)throw Error('MODEL_UNAVAILABLE');
        stage.replaceChildren();
        preview=FC.designTools.mount3d(stage,{sample:{fittingScene}},{pitch:.44,yaw:.61,zoom:1.12});
      }catch{if(request===revision)stage.textContent='Podgląd 3D jest obecnie niedostępny.';}
    };
    return {dispose(){close();panel.remove();}};
  }
  FC.fittingGallery={identify,sample,mount};
})(window);
