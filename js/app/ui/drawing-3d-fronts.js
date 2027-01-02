(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function purchasedHandle(panel,front,result,mirrored,depth,thickness){
    if(!result||result.issue||result.kind==='ukw')return;
    const {model,orientation,center,cross,kind,edge}=result, vertical=orientation==='vertical';
    const color=[.13,.14,.15];
    const start=center-model.length/2,end=center+model.length/2;
    const coords=(along,across)=>{
      const x=vertical?across:along,y=vertical?along:across;
      return [mirrored?1-x/front.width:x/front.width,1-y/front.height];
    };
    if(kind==='uz'){
      const box=(from,to,back,outside)=>{
        const [u0,v0]=coords(from,cross-4.25),[u1,v1]=coords(to,cross+4.25);
        panel(Math.min(u0,u1),Math.max(u0,u1),Math.min(v0,v1),Math.max(v0,v1),back,outside,color);
      };
      const span=FC.cabinetHandles.mountedSpan(model);
      for(const screw of [center-span/2,center+span/2])box(screw-4.25,screw+4.25,depth,depth+21);
      const bar=[{x:-3,y:21},{x:3,y:21},{x:4.25,y:22.25},{x:4.25,y:26.25},
        {x:3,y:27.5},{x:-3,y:27.5},{x:-4.25,y:26.25},{x:-4.25,y:22.25}];
      panel.profile(start,end,bar,(point,along,across,outside)=>
        panel.xyz(point,...coords(along,cross+across),depth+outside),color,2);
      return;
    }
    const sign=edge==='top'||edge==='left'?1:-1;
    const seatedEdge=vertical&&front.paired?cross+2*sign:cross;
    const overlap=Math.max(depth+4,40);
    const profile=[
      [15,-1.7],[15,0],[-.25,0],[-.25,overlap-8],[.25,overlap-5],[1.75,overlap-2],
      [4.5,overlap-.4],[7,overlap],[7.3,overlap-1.6],[5.3,overlap-2],[3,overlap-3.5],
      [.8,overlap-6],[-1.85,overlap-8],[-1.85,-1.7]
    ].map(([x,y])=>({x,y}));
    // Round the two exposed tips, keeping the full catalogue length at the mounting edge.
    const radius=4;
    panel.profile(start,end,profile,(point,along,across,outside)=>{
      const rise=Math.max(0,outside-overlap+radius);
      const trim=radius-Math.sqrt(Math.max(0,radius*radius-rise*rise));
      const u=along===start?start+trim:along===end?end-trim:along;
      return panel.xyz(point,...coords(u,seatedEdge+sign*across),depth-thickness+outside);
    },color,radius,[.7,.74,.72,.84,1,1.35,1.65,1.23,.9,.82,.95,1.3,1.1,.8]);
  }
  function frontThickness(c,part){
    const material=FC.catalogSelectors?.findSheetMaterial?.(part.color||c.frontColor);
    const thickness=Number(material?.thicknessMm??material?.thickness);
    return thickness>=10&&thickness<=35?thickness:18;
  }
  // Visual J section in the front finish, entirely inside the original panel envelope.
  function milledFace(panel,height,back,front,color,part,cut,mirror){
    if(cut?.issue){panel(0,1,0,1,back,front,color);return;}
    const vertical=cut?.orientation==='vertical';
    const span=vertical?part.width:height,depth=front-back,lip=Math.min(24,span/3);
    let a=0,b=1;
    if(cut){
      const axis=vertical?part.height:part.width;
      a=Math.max(0,(cut.center-cut.model.length/2)/axis);
      b=Math.min(1,(cut.center+cut.model.length/2)/axis);
      if(!vertical&&mirror)[a,b]=[1-b,1-a];
      if(vertical){
        if(a>0)panel(0,1,1-a,1,back,front,color);
        if(b<1)panel(0,1,0,1-b,back,front,color);
      }else{
        if(a>0)panel(0,a,0,1,back,front,color);
        if(b<1)panel(b,1,0,1,back,front,color);
      }
    }
    const profile=[[0,0],[.28,0],[.28,.6],[.34,.78],[.52,.88],[.7,.8],
      [.81,.61],[.81,.38],[.94,.38],[1,.44],[1,span/lip],[0,span/lip]];
    panel.profile(a,b,profile.map(([x,y])=>({x,y})),(point,along,x,y)=>{
      const t=y*lip/span;
      const u=vertical?((cut.edge==='left')!==!!mirror?t:1-t):along;
      const v=vertical?1-along:cut?.edge==='bottom'?t:1-t;
      return panel.xyz(point,u,v,back+x*depth);
    },color,0,
      [1,.51,.55,.63,.79,.91,.85,1,.95,.89,.72,.82]);
  }
  FC.drawing3dFronts={purchasedHandle,frontThickness,milledFace};
})(window);
