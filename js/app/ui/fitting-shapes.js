(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  // All fittings use millimetres. X across the front, Y up, Z out of the cabinet.
  const steel=[.68,.73,.77],nickel=[.85,.88,.90],dark=[.22,.25,.28],ink=[.10,.12,.14],
    pearl=[.91,.92,.90],titanium=[.43,.47,.50],lining=[.34,.38,.40],amber=[.98,.49,.13];
  const palette={steel,nickel,dark,ink,pearl,titanium,lining,amber};
  const move=(x,y,z)=>p=>[p[0]+x,p[1]+y,p[2]+z];
  function turn(x,z,radians){
    const c=Math.cos(radians),s=Math.sin(radians);
    return ([a,b,d])=>[x+a*c-d*s,b,z+a*s+d*c];
  }
  function shapes(mesh,transform=p=>p){
    function tri(a,b,c,color,scale){
      const r=color[0]*scale,g=color[1]*scale,t=color[2]*scale;
      for(const p of [a,b,c])mesh.push(p[0],p[1],p[2],r,g,t);
    }
    function quad(a,b,c,d,tint,k){
      tri(a,b,c,tint,k);tri(a,c,d,tint,k);
    }
    function box(l,r,b,t,n,f,color=steel){
      if(!(r>l&&t>b&&f>n))return;
      const a=transform([l,b,n]),v=transform([r,b,n]),c=transform([r,t,n]),d=transform([l,t,n]),
        e=transform([l,b,f]),g=transform([r,b,f]),h=transform([r,t,f]),i=transform([l,t,f]);
      quad(a,v,c,d,color,.81);quad(e,g,h,i,color,.96);
      quad(a,d,i,e,color,.76);quad(v,c,h,g,color,.87);
      quad(a,v,g,e,color,.59);quad(d,c,h,i,color,1.08);
    }
    function rod(a,b,r,color=steel,count=8){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
      if(!(len>.01&&r>0))return;
      const flat=Math.hypot(dx,dz),u=flat>0?[dz/flat,0,-dx/flat]:[1,0,0];
      const v=[dy*u[2]/len,flat/len,-dy*u[0]/len];
      const start=transform(a),end=transform(b);
      let prev,next;
      for(let j=0;j<=count;j++){
        const angle=j*Math.PI*2/count,co=r*Math.cos(angle),si=r*Math.sin(angle);
        const delta=u.map((n,k)=>co*n+si*v[k]);
        const p=transform(a.map((n,k)=>n+delta[k])),q=transform(b.map((n,k)=>n+delta[k]));
        if(j){
          quad(prev,next,q,p,color,.85+.25*Math.sin(angle)+.14*Math.sin(3*angle));
          tri(start,prev,p,color,.79);tri(end,q,next,color,1.02);
        }
        prev=p;next=q;
      }
    }
    function tray(points,y,h,color){
      const faces=FC.drawing3dScene.triangles(points.map(([x,z])=>({x,y:z})));
      for(const face of faces){
        for(const [dy,k] of [[0,.66],[h,1]])
          tri(...face.map(p=>transform([p.x,y+dy,p.y])),color,k);
      }
      points.forEach(([x,z],i)=>{
        const [a,b]=points[(i+1)%points.length];
        quad(transform([x,y,z]),transform([a,y,b]),transform([a,y+h,b]),transform([x,y+h,z]),color,.76);
      });
    }
    const group=local=>shapes(mesh,p=>transform(local(p)));
    return {box,rod,tray,group,shift:(x,y,z)=>group(move(x,y,z)),turn:(x,z,a)=>group(turn(x,z,a))};
  }
  FC.fittingShapes={shapes,palette,turn};
})(window);
