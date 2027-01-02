(function(root){
  'use strict';
  const FC=root.FC=root.FC||{},clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  // These are visual envelopes, never machining data or part lists.
  function hinge(g,angle,straight,black,gtv,plain){
    const {nickel,steel,dark,ink,titanium,amber}=FC.fittingShapes.palette;
    const metal=black?dark:steel,cap=black?titanium:nickel;
    const door=g.turn(0,0,angle),c=Math.cos(angle),s=Math.sin(angle);
    const screw=(x,y,z)=>{g.rod([x,y,z],[x+2,y,z],4,cap);g.box(x+2,x+2.6,y-.7,y+.7,z-2.7,z+2.7,ink);};
    g.box(16,21,-8,8,-69,-10,metal);
    if(!straight)g.box(16,21,-24,24,-47,-30,metal);
    for(const sign of [-1,1])screw(21,straight?0:sign*16,-38+sign*(straight?24:0));
    g.box(21,31,-7,7,-60,-22,metal);
    g.box(31,32,-5,5,-58,-31,cap);
    screw(32,0,-38);
    door.box(10,36,-28,28,-2,.6,metal);
    door.rod([23,0,0],[23,0,-4],18,cap,18);
    door.rod([23,0,-4],[23,0,-5],14,ink,18);
    for(const y of [-22,22])door.rod([24,y,-2],[24,y,-4],3.7,cap);
    const end=[22*c+6*s,0,22*s-6*c];
    for(const y of [-5,5]){
      const elbow=[14+2*c,y,-4+7*s];
      g.rod([26,y,-30],elbow,4.4,metal);
      g.rod(elbow,[end[0],y,end[2]],3.8,cap);
    }
    g.rod([14+2*c,-9,-4+7*s],[14+2*c,9,-4+7*s],3.7,titanium);
    if(!plain)g.box(31,33,-3,3,-30,-24,gtv?dark:amber);
  }
  function lift(g,w,h,depth,t,single){
    const {ink,dark,steel,nickel,titanium}=FC.fittingShapes.palette;
    const angle=t*Math.PI/2,run=Math.min(h*.57,230);
    for(const side of single?[0]:[0,1]){
      const a=g.group(([x,y,z])=>[side?w-x:x,y,z]);
      const len=Math.min(192,depth-30),base=-Math.min(60,h*.2);
      a.box(19,47,base-40,base+32,-len,-18,dark);
      a.box(47,50,base-34,base+26,-len+6,-23,titanium);
      const tip=[39,-run*Math.cos(angle),run*Math.sin(angle)-5];
      const joint=[39,base-60+65*t,-14+run*.48*t];
      a.rod([39,base,-59],joint,9,steel);
      a.rod(joint,tip,6,nickel);
      a.rod([29,joint[1],joint[2]],[49,joint[1],joint[2]],8,ink);
      a.rod([25,tip[1],tip[2]],[45,tip[1],tip[2]],7,dark);
    }
  }
  function basket(g,w,d,tint,railHeight=84){
    const {lining,nickel,ink}=FC.fittingShapes.palette;
    const l=-w/2,r=-l,z=-d/2,f=-z;
    g.box(l,r,0,10,z,f,tint);g.box(l+6,r-6,10,12,z+6,f-6,lining);
    for(const x of [l+3,r-3]){
      g.box(x-3,x+3,8,27,z,f,tint);
      for(const depth of [z+5,f-5])g.box(x-3,x+3,8,railHeight+2,depth-3,depth+3,tint);
      g.rod([x,railHeight,z+4],[x,railHeight,f-4],3,nickel);
    }
    for(const depth of [z+4,f-4]){
      g.box(l,r,9,29,depth-3,depth+3,tint);
      g.box(l+5,r-5,11,14,depth-3,depth+3,ink);
      for(const y of [railHeight*.61,railHeight])g.rod([l+3,y,depth],[r-3,y,depth],3,nickel);
    }
  }
  function runners(g,l,r,z,d,y){
    const {ink,steel,nickel}=FC.fittingShapes.palette;
    for(const x of [l,r]){
      g.box(x-8,x+8,y,y+21,-d,-10,ink);
      g.box(x-7,x+7,y+6,y+23,z/2-d+4,z/2-9,steel);
      g.box(x-6,x+6,y+13,y+27,z-d+9,z-2,nickel);
    }
  }
  function cargo(g,w,h,d,z,model){
    const {steel,pearl,dark,titanium}=FC.fittingShapes.palette;
    const darkMode=/fioro|prestige|graphite|antracyt/i.test(model),paint=darkMode?dark:pearl;
    const levels=/prestige/.test(model)?6:/standard_pro/.test(model)?3:2;
    const lift=(h-108)/(levels===2?2:levels-0.45);
    runners(g,31,w-31,z,d,21);
    const u=g.shift(w/2,48,z-d/2-6);
    for(const x of [-w/2+27,w/2-27]){
      u.box(x-6,x+6,0,Math.min(h-78,(levels-1)*lift+90),d/2-19,d/2,paint);
      u.box(x-6,x+6,0,(levels-1)*lift+60,-d/2,-d/2+13,titanium);
    }
    for(let i=0;i<levels;i++)basket(u.shift(0,i*lift,0),w-64,d-28,paint,Math.min(96,lift*.44));
    u.box(-w/2+22,w/2-22,-10,0,-d/2,d/2,steel);
  }
  function kidney(g,w,d){
    const {nickel,lining,dark,titanium}=FC.fittingShapes.palette;
    const path=[];
    for(let i=0;i<40;i++){
      const a=i/40*Math.PI*2,x=Math.cos(a),z=Math.sin(a);
      path.push([w*.5*x,d*(.46*z-(z>0?.36*Math.exp(-((x+.18)**2)/.115)*z:0))]);
    }
    g.tray(path,0,15,lining);
    path.forEach(([x,z],i)=>{
      const [a,b]=path[(i+1)%path.length];
      g.rod([x,12,z],[a,12,b],4,dark,5);g.rod([x,59,z],[a,59,b],3.7,nickel,6);
      if(i%5===0)g.rod([x,14,z],[x,60,z],4,titanium);
    });
  }
  function corner(g,type,w,h,d,t){
    const {dark,titanium,steel,nickel}=FC.fittingShapes.palette;
    const progress=clamp((t-.52)/.48,0,1), magic=type==='magic_corner';
    const depth=Math.min(d-72,460),span=w-68;
    const frontX=w/2+progress*span*.42,frontZ=-d/2+progress*(d*.5+depth*.56);
    const rearX=-w/2+Math.max(0,progress-.48)*w*1.9;
    if(magic){
      for(const x of [rearX-span/2,frontX-span/2]){
        const z=x===rearX-span/2?-d+48:frontZ-depth/2;
        g.box(x,x+15,28,h*.54+88,z,z+22,dark);
      }
    }else g.rod([36,19,-64],[36,h-19,-64],13,nickel,12);
    for(const y of [58,h*.50]){
      if(magic){
        g.box(-w+31,w-31,y-27,y-6,-d+26,-d+45,titanium);
        basket(g.shift(rearX,y,-d/2),span-10,depth-20,dark,110);
        basket(g.shift(frontX,y,frontZ),span-10,depth-20,titanium,110);
      }else{
        const turn=progress*1.18,across=span*1.58;
        const x=span*(.17+.59*progress),z=-d*.49+progress*(d*.5+span*.73);
        g.rod([36,y-14,-64],[x,y-14,z],10,steel);
        g.rod([x,y-25,z],[x,y+2,z],17,dark);
        kidney(g.shift(0,y,0).turn(x,z,turn),across,depth*.84);
      }
    }
  }
  function bins(g,w,h,d){
    const {lining,ink,dark,pearl,titanium}=FC.fittingShapes.palette;
    const gap=9,bw=(w-gap)/2;
    for(let i=0;i<2;i++){
      const x=i*(bw+gap),bin=g.shift(x,0,0),paint=i?lining:titanium;
      bin.box(2,bw-2,0,5,-d,0,ink);
      for(const side of [0,bw-6]){
        bin.box(side,side+6,2,h,-d,0,paint);
        bin.box(side-2,side+8,h-12,h,-d,0,dark);
      }
      for(const z of [-d,-6]){
        bin.box(0,bw,2,h,z,z+6,paint);
        bin.box(-2,bw+2,h-12,h,z-2,z+8,dark);
        bin.box(20,bw-20,h-8,h-4,z+8,z+10,i?pearl:[.43,.67,.67]);
      }
    }
  }
  function tray(g,w,d,h){
    const {pearl,titanium}=FC.fittingShapes.palette;
    g.box(0,w,0,4,-d,0,titanium);
    for(const x of [0,w*.22,w*.44,w*.66,w-4])g.box(x,x+4,4,h,-d,0,pearl);
    for(const z of [-d,-4])g.box(0,w,4,h,z,z+4,pearl);
    g.box(0,w*.66,4,h,-d*.76,-d*.76+4,pearl);
    g.box(w*.66,w,4,h,-d*.44,-d*.44+4,pearl);
  }
  function rack(g,w,d,finish,tray=true){
    const {titanium}=FC.fittingShapes.palette,steel=finish||FC.fittingShapes.palette.steel,nickel=finish||FC.fittingShapes.palette.nickel;
    if(tray)g.box(0,w,0,8,-d,0,titanium);
    for(const z of [-d+8,-10])g.rod([0,24,z],[w,24,z],5,steel);
    for(let x=6;x<w;x+=24){
      g.rod([x,24,-d+8],[x,24,-d*.28],2.5,nickel);
      g.rod([x,24,-d*.28],[x,71,-d*.14],2.5,nickel);
      g.rod([x,71,-d*.14],[x,24,-10],2.5,nickel);
    }
  }
  function servo(g,w,h,d,t){
    const {dark,steel,amber}=FC.fittingShapes.palette;
    const y=h*.35;
    g.box(w/2-17,w/2+17,19,h-19,-d,-d+12,steel);
    g.box(w/2-56,w/2+56,y-31,y+31,-d+10,-d+45,dark);
    g.box(w/2+23,w/2+44,y+6,y+19,-d+45,-d+47,amber);
    g.rod([w/2-32,y,-d+45],[w/2+8,y+12,-d+47+Math.sin(Math.PI*t)*24],7,steel);
  }
  FC.fittingModels={hinge,lift,cargo,corner,runners,basket,tray,bins,rack,servo};
})(window);
