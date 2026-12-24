(function(root){
  'use strict';
  const FC=root.FC;
  const frontNames={left:'Drzwi lewe',right:'Drzwi prawe',flap:'Klapa',drawers:'Front szufladowy',fixed:'Front stały',doors:'Drzwi'};
  const leaf=(id,shelves=0)=>({id,shelves,inset:0,clearance:0,front:'none',fronts:1});

  function defaultInterior(bays,shelves){
    function next(index){
      const first=leaf('bay-'+index,shelves),remaining=bays-index;
      return remaining===1?first:{id:'split-'+index,axis:'x',fixedMm:0,share:0,first,second:next(index+1)};
    }
    return next(0);
  }

  function build(recipe,add,invalid,compartment){
    const {width:w,depth:d,height:h,thickness:t,gap}=recipe;
    const desk=recipe.kind==='desk';
    const interior=recipe.interior||defaultInterior(desk?1:recipe.bays,recipe.shelves);
    const hasFront=node=>node.axis?hasFront(node.first)||hasFront(node.second):node.front!=='none';
    const regional=hasFront(interior),frontOffset=regional||recipe.fronts?t:0;
    if(regional&&recipe.fronts)invalid('Wybierz fronty wspólne albo fronty poszczególnych komór.');
    const width=desk?recipe.pedestal:w,height=desk?h-t:h;
    if(desk&&(width<=2*t||width+t>=w||recipe.topHeightRight))invalid('Sprawdź szerokość kontenerka i miejsce na nogi.');
    const slope=recipe.topHeightRight!==undefined,at=x=>slope?Math.round(height+(recipe.topHeightRight-height)*x/width):height;
    const ceiling=(x,a)=>Math.min(at(x),at(x+a));
    const overlay=recipe.crowns==='overlay'&&!slope;
    const back=recipe.back||(recipe.kind==='bookcase'||desk?'none':'internal');
    const backY=d-(back==='none'?0:t),sideDepth=(back==='external'?backY:d)-frontOffset;
    const usable=backY-frontOffset;
    const open=ceiling(t,width-2*t)-t-(slope?0:t);
    if(width<=2*t||open<=0||usable<=0||sideDepth<=0)invalid('Brakuje miejsca na korpus po uwzględnieniu grubości płyt.');
    if(slope&&back!=='none')invalid('Dla otwartej zabudowy pod skosem wybierz brak pleców.');
    add('left','Bok lewy','yz',0,frontOffset,overlay?t:0,sideDepth,ceiling(0,t)-(overlay?2*t:0));
    add('right','Bok prawy','yz',width-t,frontOffset,overlay?t:0,sideDepth,ceiling(width-t,t)-(overlay?2*t:0));
    const crownStart=overlay?0:t,crownWidth=width-2*crownStart;
    add('bottom','Wieniec dolny','xy',crownStart,frontOffset,0,crownWidth,usable);
    if(!slope)add('top','Wieniec górny','xy',crownStart,frontOffset,height-t,crownWidth,usable);
    if(back!=='none')add('back','Plecy','xz',back==='external'?0:t,backY,back==='external'?0:t,
      back==='external'?width:width-2*t,back==='external'?height:height-2*t);

    function front(role,name,x,z,a,commonHeight,followSlope){
      const left=followSlope?at(x)-z-gap:commonHeight,right=followSlope?at(x+a)-z-gap:commonHeight;
      if(left<=0||right<=0)invalid('Front nie mieści się w otworze.');
      const profile=left===right?null:{outline:[[0,0],[a,0],[a,right],[0,left]],holes:[],pcv:[false,false,false,false]};
      add('front-'+role,name,'xz',x,0,z,a,Math.max(left,right),profile);
    }

    function placeFronts(node,region){
      const mode=node.front,count=['doors','drawers'].includes(mode)?node.fronts:1;
      if(mode==='none')return;
      if(region.y!==frontOffset)invalid('Front może być przypisany tylko do komory dostępnej od przodu.');
      if(mode==='drawers'){
        compartment?.(node.id,region,count);
        const height=region.zSize-(count+1)*gap;
        for(let i=0;i<count;i++){
          const begin=Math.floor(i*height/count),end=Math.floor((i+1)*height/count);
          front(node.id+'-'+i,frontNames[mode]+' '+(i+1),region.x+gap,region.z+(i+1)*gap+begin,region.xSize-2*gap,end-begin,false);
        }
      }else{
        const horizontal=region.xSize-(count+1)*gap;
        for(let i=0;i<count;i++){
          const begin=Math.floor(i*horizontal/count),end=Math.floor((i+1)*horizontal/count);
          front(node.id+'-'+i,frontNames[mode]+(count>1?' '+(i+1):''),region.x+(i+1)*gap+begin,region.z+gap,
            end-begin,region.zSize-2*gap,node.followsSlope===true);
        }
      }
    }

    function place(node,region,trail,followSlope){
      const {x,y,z,xSize,ySize}=region,zSize=followSlope?ceiling(x,xSize)-z:region.zSize;
      if(Math.min(xSize,ySize,zSize)<=0)invalid('Brakuje miejsca w komorze '+trail+'.');
      if(node.axis){
        const axis=node.axis,spanKey=axis+'Size',clear=(axis==='z'?zSize:region[spanKey])-t;
        const count=child=>child.axis===axis&&!child.fixedMm&&!child.share?count(child.first)+count(child.second):1;
        const first=count(node.first),second=count(node.second);
        const even=Math.floor((clear-(first+second-2)*t)*first/(first+second))+(first-1)*t;
        const firstSize=node.fixedMm||(node.share?Math.floor(clear*node.share/100):even),secondSize=clear-firstSize;
        if(firstSize<1||secondSize<1)invalid('Podział '+trail+' nie mieści się w dostępnej przestrzeni.');
        const boundary=region[axis]+firstSize,label='Przegroda '+trail;
        if(axis==='x')add('divider-'+node.id,label,'yz',boundary,y,z,ySize,followSlope?ceiling(boundary,t)-z:zSize);
        if(axis==='y')add('divider-'+node.id,label,'xz',x,boundary,z,xSize,zSize);
        if(axis==='z')add('divider-'+node.id,label,'xy',x,y,boundary,xSize,ySize);
        place(node.first,{...region,[spanKey]:firstSize,zSize:axis==='z'?firstSize:zSize},trail+'.1',followSlope&&axis!=='z');
        place(node.second,{...region,[axis]:boundary+t,[spanKey]:secondSize,zSize:axis==='z'?secondSize:zSize},trail+'.2',followSlope);
        return;
      }
      const rise=zSize-node.shelves*t;
      if(node.shelves&&(rise<=0||xSize<=node.clearance*2||ySize<=node.inset))invalid('Sprawdź półki i luzy w komorze '+trail+'.');
      for(let i=0;i<node.shelves;i++){
        add('shelf-'+node.id+'-'+i,'Półka '+trail+'.'+(i+1),'xy',x+node.clearance,y+node.inset,
          z+i*t+Math.floor((i+1)*rise/(node.shelves+1)),xSize-2*node.clearance,ySize-node.inset);
      }
      placeFronts({...node,followsSlope:followSlope},{...region,zSize});
    }

    place(interior,{x:t,y:frontOffset,z:t,xSize:width-2*t,ySize:usable,zSize:open},'1',slope);
    for(let i=0;i<recipe.fronts;i++){
      const clear=width-(recipe.fronts+1)*gap,from=Math.floor(i*clear/recipe.fronts),to=Math.floor((i+1)*clear/recipe.fronts);
      front(String(i),'Front '+(i+1),gap*(i+1)+from,gap,to-from,height-2*gap,slope);
    }
    if(desk){
      add('support','Podpora prawa','yz',w-t,0,0,d,height);
      add('worktop','Blat','xy',0,0,height,w,d);
    }
  }
  function drawerCompartments(recipe){
    const out=[];
    if(recipe?.interior)build(recipe,()=>{},message=>{throw Error(message);},(id,region,count)=>out.push({id,region,count}));
    return out;
  }
  FC.studioParametric={build,defaultInterior,leaf,frontNames,drawerCompartments};
})(window);
