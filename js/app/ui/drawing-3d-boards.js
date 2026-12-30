// Board-local axes come from the closed mesh. Opening changes positions, never UVs.
(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const up=[0,1,0];
  const minus=(a,b)=>a.map((v,i)=>v-b[i]);
  const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
  function axes(slab,plane){
    const p=slab.point(0,0),q=slab.point(1,0);
    const across=unit([q.x-p.x,0,q.y-p.y]),depth=[-across[2],0,across[0]];
    if(plane==='flat')return [across,depth];
    if(plane==='side')return [up,depth];
    if(plane==='drawer-side')return [depth,up];
    return [across,up];
  }
  function recorder(mesh){
    const boards=[];
    function add(start,axes,ref){
      if(mesh.length>start)boards.push({start,end:mesh.length,axes,...ref});
    }
    function wrap(slab,cab){
      if(!slab)return slab;
      return Object.assign(function(from,to,bottom,top,back,front,color,role,plane){
        const start=mesh.length;
        slab(from,to,bottom,top,back,front,color);
        if(role)add(start,axes(slab,plane),{cab,role,plane,part:typeof role==='object'?role:null});
      },slab);
    }
    function face(start,slab,cab,name,width,height){
      add(start,axes(slab),{cab,name,width,height,plane:'front'});
    }
    function surface(start,wall,kind,material,flat=false){
      const along=[wall.dx,0,wall.dy],depth=[-wall.dy,0,wall.dx];
      add(start,flat||kind==='countertop'?[along,depth]:[kind==='closing-side'?depth:along,up],
        {material,plane:kind});
    }
    function studio(start,point,part,material){
      const o=point([0,0],0);
      add(start,[unit(minus(point([1,0],0),o)),unit(minus(point([0,1],0),o))],
        {material,direction:part.grain,plane:'studio'});
    }
    return {boards,wrap,face,surface,studio};
  }
  function cutPart(board,parts){
    if(board.part)return board.part;
    if(board.plane==='front'){
      const matches=parts.filter(p=>p.name==='Front'&&Math.abs(p.a*10-board.width)<6&&Math.abs(p.b*10-board.height)<6);
      if(matches.length===1)return matches[0];
      return matches.find(p=>FC.materialPartOptions?.normalizeMaterialKey(p.material)===board.name);
    }
    return parts.find(p=>p.partRoleIds?.includes(board.role)||p.sourceGroupRoles?.some(g=>g.groupRoleId===board.role));
  }
  function plan(scene){
    const cuts=new Map(),catalog=new Map(),used=new Map(),groups=[];
    const selectors=FC.catalogSelectors,options=FC.materialPartOptions;
    const rows=selectors?.getSheetMaterials?.();
    const uv=new Float32Array(scene.mesh.length/2);
    let unknown=0;
    for(const board of scene.boards||[]){
      const cab=board.cab;
      if(cab&&!cuts.has(cab)){
        let parts=[];
        try{parts=FC.cabinetCutlist.getCabinetCutList(cab,scene.textureRoom)||[];}
        catch(_){ /* Incomplete draft: keep visible materials and default axes. */ }
        cuts.set(cab,parts);
      }
      const part=cutPart(board,cuts.get(cab)||[]);
      const name=board.name||options?.normalizeMaterialKey(part?.material)||
        (board.role==='body.back'?cab?.backMaterial:cab?.bodyColor);
      if(!board.material&&name&&!catalog.has(name))catalog.set(name,selectors?.findSheetMaterial?.(name,rows));
      const material=board.material||catalog.get(name);
      const desc=FC.drawing3dDecor.describe(material);
      if(!desc){unknown++;continue;}
      const direction=board.direction||(part&&options?.getDirection(options.signatureFromPart(part)));
      const vertical=direction==='vertical'||(direction!=='horizontal'&&
        ['front','side-filler','closing-side','body-back','drawer-side'].includes(board.plane));
      const key=desc.offset||desc.key;
      if(!used.has(key))used.set(key,desc);
      coordinates(scene.mesh,uv,board,desc,vertical,groups.length);
      groups.push({first:board.start/6,count:(board.end-board.start)/6,key});
    }
    return {used,groups,uv,unknown};
  }
  function coordinates(mesh,uv,board,desc,vertical,index){
    // U follows the source image's horizontal axis, V its vertical axis.
    const [a,b]=board.axes,normal=cross(a,b);
    const swap=vertical===!!desc.alongX;
    const first=mesh.slice(board.start,board.start+3);
    // Keep small parts inside one scan so a mirrored seam never splits a knot.
    const uAxis=swap?b:a,vAxis=swap?a:b;
    let left=0,right=0,top=0,bottom=0;
    for(let i=board.start;i<board.end;i+=6){
      const delta=minus(mesh.slice(i,i+3),first);
      const x=dot(delta,uAxis)/desc.w,y=-dot(delta,vAxis)/desc.h;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const shiftX=-left+Math.max(0,1-right+left)*((.13+index*.381966)%1);
    const shiftY=-top+Math.max(0,1-bottom+top)*((.19+index*.236068)%1);
    for(let i=board.start;i<board.end;i+=18){
      const p=mesh.slice(i,i+3);
      const n=unit(cross(minus(mesh.slice(i+6,i+9),p),minus(mesh.slice(i+12,i+15),p)));
      // On a thin edge project through the thickness instead of stretching one pixel.
      const ax=Math.abs(dot(a,n))>.87?normal:a,by=Math.abs(dot(b,n))>.87?normal:b;
      const shade=.83+.17*Math.abs(n[1])+.065*Math.abs(n[2]);
      for(let j=i;j<i+18;j+=6){
        const delta=minus(mesh.slice(j,j+3),first);
        const x=dot(delta,ax),y=dot(delta,by);
        uv[j/2]=shiftX+(swap?y:x)/desc.w;
        uv[j/2+1]=shiftY-(swap?x:y)/desc.h;
        uv[j/2+2]=shade;
      }
    }
  }
  FC.drawing3dBoards={recorder,plan,coordinates};
})(window);
