'use strict';
const assert=require('node:assert/strict');

module.exports=async function checkDesignTools({browser,tap,fill,until,ready,reviewShot,action,value}){
  const evaluate=browser.evaluate;
  const initial=await evaluate(value);
  const cabinetIds=await evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)');
  const byText=async (selector,label)=>{
    const marked=await evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(row=>row.textContent===${JSON.stringify(label)});if(!e)return false;e.dataset.designTest=true;return true;})()`);
    assert.ok(marked,label);await tap(`${selector}[data-design-test=true]`);
    await evaluate('document.querySelector("[data-design-test]")?.removeAttribute("data-design-test");true');
  };
  await tap('.drawing2d-menu summary[aria-label="Ściany"]');await tap(action('survey'));
  await until('!!document.querySelector(".drawing-survey")');
  assert.ok(await evaluate('!!document.querySelector(".drawing-survey [name=p500]")'));
  await fill('.drawing-survey [name=value]','2998');await fill('.drawing-survey [name=note]','Odczyt przy listwie');
  await tap('.drawing-survey button[type=submit]');
  assert.match(await evaluate('document.querySelector(".drawing-survey").textContent'),/Najmniejsza zmierzona szerokość · 2998 mm/);
  await byText('.drawing-survey button','Zatwierdź wersję pomiaru');await ready();
  await until('!document.querySelector(".drawing-survey")');
  const withSurvey=await evaluate(value);
  assert.deepEqual(withSurvey.walls,initial.walls);assert.deepEqual(withSurvey.placements,initial.placements);
  assert.equal(withSurvey.survey.readings[0].value,2998);assert.deepEqual(withSurvey.survey.revisions,[1]);
  await tap(action('suggest-layout'));await until('!!document.querySelector(".panel-box [name=appliance]")');
  assert.equal(await evaluate('document.querySelector(".drawing-layout-form [name=layout-mode]").value'),'new');
  for(const [role,alt] of [['fridge','zabudowa'],['hood','z_szufladka'],['hob','gas-hob']]){
    const pick=id=>'.drawing-layout-form [name=appliance][value="'+id+'"]';
    const options=[pick(role),pick(role+':'+alt)];
    const original=await evaluate(JSON.stringify(options)+'.map(s=>document.querySelector(s).checked)');
    for(const i of [1,0]){
      await tap(options[i]);
      if(!await evaluate('document.querySelector('+JSON.stringify(options[i])+').checked'))await tap(options[i]);
      assert.deepEqual(await evaluate(JSON.stringify(options)+'.map(s=>document.querySelector(s).checked)'),[i===0,i===1]);
    }
    if(!original[0])await tap(options[original[1]?1:0]);
  }
  await fill('.drawing-layout-form [name=budget]','15000');
  await tap('.panel-box [name=appliance][value=dishwasher]');await byText('.panel-box button','Pokaż propozycje');
  await until('!!document.querySelector(".layout-table button:enabled")',90000);
  assert.equal(await evaluate('document.querySelectorAll(".drawing-layout-variant").length'),0);
  assert.equal(await evaluate('!!document.querySelector(".layout-table button:disabled")'),true);
  const firstPrice=await evaluate('document.querySelector(".layout-table tr:nth-child(2) td:last-child").textContent');
  await tap('.layout-table tr:nth-child(2) button');
  assert.equal(await evaluate('document.querySelectorAll(".layout-table tr").length>=5'),true);
  await tap('.drawing-layout-variant .layout-views button:nth-child(2)');
  await until('!!document.querySelector(".drawing-layout-variant .drawing2d-canvas")');
  await tap('.drawing-layout-variant .layout-views button:first-child');
  assert.deepEqual(await evaluate(value),withSurvey);
  await tap('.drawing-layout-variant .layout-views button:last-child');
  await until('!!document.querySelector(".drawing-layout-variant .drawing-3d-canvas")');
  assert.equal(await evaluate('!!document.querySelector(".layout-table button:disabled")'),true);
  await tap('.panel-box__close');await until('!document.querySelector(".panel-box")');
  assert.match(await evaluate(`document.querySelector('[data-drawing-action="suggest-layout"]').textContent`),/ · [1-4]\/4$/);
  await tap(action('suggest-layout'));await until('!!document.querySelector(".layout-table button:enabled")');
  assert.equal(await evaluate('document.querySelector(".layout-table tr:nth-child(2) td:last-child").textContent'),firstPrice);
  assert.equal(await evaluate('document.querySelector(".drawing-layout-form [name=budget]").value'),'15000');
  // Reopen the last view automatically while subsequent quotes arrive.
  await until('!!document.querySelector(".drawing-layout-variant .drawing-3d-canvas")');
  for(let i=2;i<=5;i++)await until(`document.querySelector(".layout-table tr:nth-child(${i}) td:last-child")?.textContent.includes("zł")`,90000);
  await until('document.querySelector(".layout-table")?.parentElement.parentElement.dataset.ready==="yes"');
  assert.equal(await evaluate('!!document.querySelector(".drawing-layout-variant .drawing-3d-canvas")'),true);
  assert.match(await evaluate(`document.querySelector('[data-drawing-action="suggest-layout"]').textContent`),/ · 4\/4$/);
  const prices=[];
  for(let i=2;i<=5;i++){
    await tap('.layout-table tr:nth-child('+i+') button');
    assert.equal(await evaluate('document.querySelectorAll(".drawing-layout-variant").length'),1);
    assert.equal(await evaluate('document.querySelector(".drawing-layout-variant").textContent.includes("Dopasowanie do budżetu")'),true);
    prices.push(await evaluate('document.querySelector(".drawing-layout-variant .layout-amount").textContent'));
  }
  await tap('.layout-table tr:nth-child(2) button');
  assert.equal(await evaluate('document.querySelector(".layout-save-as").disabled'),false);
  assert.equal(prices.length,4);
  assert.equal(new Set(prices).size,4);
  assert.ok(prices.every(price=>price.includes('zł brutto')));
  assert.ok(prices.slice(0,3).every(price=>price.includes('zostaje')));
  assert.ok(prices[3].includes('przekroczono'),'Premium must report the shortfall for a usable minimum');
  const equipment=await evaluate('Array.from(document.querySelectorAll(".layout-table tr")).slice(1).map(row=>Array.from(row.cells).slice(1,4).map(cell=>Number(cell.textContent)))');
  assert.ok(equipment.every(([lower,upper,drawers])=>lower>0&&upper>=1&&drawers>=1));
  assert.ok(equipment[0][1]>1,'Budget profile retained multiple wall cabinets');
  const counts=equipment[0];
  assert.deepEqual(await evaluate(value),withSurvey);
  await reviewShot('design-wariant-kuchni');
  await byText('.panel-box button','Zastosuj wariant');await ready();
  assert.deepEqual(await evaluate(value),withSurvey);
  await tap('.drawing-layout-variant .layout-confirm .btn-success');await ready();
  await until('!document.querySelector(".panel-box")');
  await tap(action('suggest-layout'));await until('!!document.querySelector(".drawing-layout-form")');
  assert.equal(await evaluate('!!document.querySelector(".layout-summary")'),false);
  await tap('.panel-box__close');await until('!document.querySelector(".panel-box")');
  const planned=await evaluate(value);
  assert.deepEqual(planned.survey,withSurvey.survey);
  assert.deepEqual(await evaluate(`(()=>{const cabinets=projectData[uiState.roomType].cabinets;
    const floor=cabinets.filter(c=>c.type==='stojąca');
    return [floor.length,cabinets.filter(c=>c.type==='wisząca').length,floor.filter(c=>c.subType==='szuflady').length];})()`),counts);
  assert.ok((await evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)')).every(id=>!cabinetIds.includes(id)));
  assert.ok(planned.placements.length>2&&planned.surfaces.some(s=>s.kind==='countertop'));
  assert.equal(await evaluate('projectData[uiState.roomType].cabinets.some(c=>c.subType==="zmywarkowa"&&c.width===45)'),true);
  await tap(action('undo'));await ready();
  assert.deepEqual(await evaluate(value),withSurvey);
  assert.deepEqual(await evaluate('projectData[uiState.roomType].cabinets.map(c=>c.id)'),cabinetIds);
  await tap(action('view',1));await tap(action('panel','cabinet-list'));
  await tap(action('cabinet',cabinetIds[0]));await ready();
  const withCabinet=await evaluate(value);
  assert.equal(withCabinet.placements.length,1);
  await evaluate(`(async()=>{
    const api=await window.FC.designTools.prepare('motion'),controls=api.controls;
    api.controls=(scene,options,replace,input)=>controls(scene,options,mesh=>{
      window.designMotionChange=mesh.some((n,i)=>n!==scene.mesh[i]);
      window.designHardwareVisible=!!scene.fittings?.mesh.length&&!scene.fittings.unavailable;
      replace(mesh);
    },input);
  })()`);
  await tap(action('view','3d'));
  await until('!!document.querySelector(".drawing-3d-canvas")');
  const percentField='.drawing-3d-opening input';
  const openingButton='[aria-label="Otwieranie"]',panButton='[aria-label="Tryb przesuwania 3D"]';
  assert.equal(await evaluate('document.querySelector(".drawing-3d-opening input").value'),'100');
  assert.equal(await evaluate('document.querySelector(".drawing-3d-opening").hidden'),true);
  assert.equal(await evaluate('document.querySelectorAll(".drawing-3d-special select,.drawing-3d-special input[type=range]").length'),0);
  const point=await evaluate(`(()=>{
    const FC=window.FC,room=projectData[uiState.roomType],walls=FC.drawingGeometry.walls(room.drawing2d);
    const items=FC.drawingCanvas.itemsForRoom(room,walls);
    const scene=FC.drawing3dScene.build({walls,items,room,obstacles:[],surfaces:[]});
    const front=scene.motions[0],r=document.querySelector(".drawing-3d-canvas").getBoundingClientRect();
    const sy=Math.sin(.52),cy=Math.cos(.52),sp=Math.sin(.65),cp=Math.cos(.65);
    const right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp],forward=[-sy*cp,-sp,-cy*cp];
    const world=[(front.origin.x+front.far.x)/2,(front.bottom+front.top)/2,(front.origin.y+front.far.y)/2];
    const rel=world.map((n,i)=>n-scene.center[i]+forward[i]*scene.span*1.14/Math.min(1,r.width/r.height));
    const dot=v=>v.reduce((sum,n,i)=>sum+n*rel[i],0);
    return {x:r.x+r.width/2+r.height*.9*dot(right)/dot(forward),y:r.y+r.height/2-r.height*.9*dot(up)/dot(forward)};
  })()`);
  const clickCabinet=async()=>{
    await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
  };
  await clickCabinet();
  assert.equal(await evaluate('window.designMotionChange'),undefined,'A new view starts with opening disabled');
  await tap(panButton);await tap(panButton);
  assert.deepEqual(await evaluate(`(()=>{const b=document.querySelector('${panButton}');return [b.getAttribute('aria-pressed'),getComputedStyle(b).backgroundColor];})()`),
    ['false','rgb(255, 255, 255)']);
  await tap(openingButton);
  assert.equal(await evaluate('document.querySelector(".drawing-3d-opening").hidden'),false);
  await clickCabinet();
  try{await until('window.designMotionChange===true',3000);}
  catch(error){
    await reviewShot('design-front-hit-failure');
    const observed=await evaluate(`({changed:window.designMotionChange,target:document.elementFromPoint(${point.x},${point.y})?.outerHTML.slice(0,200),motion:typeof FC.drawing3dMotion})`);
    throw Error(JSON.stringify({point,observed}),{cause:error});
  }
  assert.equal(await evaluate('window.designHardwareVisible'),true);
  await clickCabinet();
  await until('window.designMotionChange===false');
  assert.equal(await evaluate('window.designHardwareVisible'),false);
  await fill(percentField,35);
  await clickCabinet();
  await until('window.designMotionChange===true');
  await tap(openingButton);
  await until('window.designMotionChange===false');
  await tap(openingButton);
  await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
  await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:point.x+32,y:point.y+12});
  await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:point.x+32,y:point.y+12});
  assert.equal(await evaluate('window.designMotionChange'),false,'Dragging must not toggle the front');
  const slide=await evaluate(`(()=>{
    const FC=window.FC,original=projectData[uiState.roomType],room=structuredClone(original);
    const id=room.drawing2d.placements[0].cabinetId,cabinet=room.cabinets.find(cab=>cab.id===id);
    Object.assign(cabinet,{subType:'szuflady',width:40,depth:51,frontCount:3,details:{...cabinet.details,drawerLayout:'3_equal',
      drawerSystem:'systemowe',drawerBrand:'gtv',drawerModel:'axis_pro',drawerBottomColor:'white',shelves:2}});
    room.fronts=(room.fronts||[]).filter(row=>row.cabId!==id).concat(FC.cabinetFronts.previewFrontsForCabinet(room,cabinet).map(row=>({...row,cabId:id})));
    const walls=FC.drawingGeometry.walls(room.drawing2d),items=FC.drawingCanvas.itemsForRoom(room,walls);
    const options={walls,items,room,obstacles:[],surfaces:[]},scene=FC.drawing3dScene.build(options);
    const index=scene.motions.findIndex(row=>row.travel),row=scene.motions[index];
    if(!row)return {count:0};
    let updated;
    const input=Object.assign(document.createElement('input'),{type:'number',min:0,max:100,value:100});
    const controls=FC.drawing3dMotion.controls(scene,options,mesh=>updated=mesh,input);
    controls.toggleHit(row.item,row.start);
    const displacement=()=>Math.hypot(updated[row.start]-scene.mesh[row.start],updated[row.start+2]-scene.mesh[row.start+2]);
    const delta=displacement();
    input.value=50;input.dispatchEvent(new Event('input'));
    const half=displacement();
    controls.toggleHit(row.item,row.start);
    const minDepth=Math.min(...FC.drawing3dMotion.vertices(scene.mesh,row,0).map(p=>
      (p.x-row.origin.x)*(row.outside.x-row.origin.x)+(p.y-row.origin.y)*(row.outside.y-row.origin.y)));
    cabinet.details.shelves=0;
    const withoutGhost=FC.drawing3dScene.build(options);
    return {delta,half,travel:row.travel,minDepth,count:scene.motions.filter(e=>e.travel).length,
      sameWithoutShelves:withoutGhost.mesh.length===scene.mesh.length,
      restored:updated.every((value,index)=>value===scene.mesh[index])};
  })()`);
  assert.equal(slide.count,3);
  assert.ok(Math.abs(slide.delta-slide.travel)<.001);
  assert.ok(Math.abs(slide.half-slide.travel/2)<.001);
  assert.equal(slide.restored,true);
  assert.ok(slide.minDepth<-300,'Drawer mesh contains the box, not only the front');
  assert.equal(slide.sameWithoutShelves,true,'A legacy shelf count does not render shelves in a drawer cabinet');
  const dishwasher=await evaluate(`(()=>{
    const F=window.FC,room=structuredClone(projectData[uiState.roomType]);
    const id=room.drawing2d.placements[0].cabinetId,cabinet=room.cabinets.find(cab=>cab.id===id);
    Object.assign(cabinet,{subType:'zmywarkowa',width:45,height:82,openingSystem:'uchwyt klienta',frontCount:1});
    room.fronts=(room.fronts||[]).filter(row=>row.cabId!==id).concat({cabId:id,width:45,height:72});
    const walls=F.drawingGeometry.walls(room.drawing2d),items=F.drawingCanvas.itemsForRoom(room,walls);
    const scene=F.drawing3dScene.build({walls,items,room,obstacles:[],surfaces:[]}),row=scene.motions[0];
    if(!row)return {};
    const closed=F.drawing3dMotion.vertices(scene.mesh,row,0),open=F.drawing3dMotion.vertices(scene.mesh,row,90);
    const handle=closed.findIndex(p=>(p.x-row.origin.x)*(row.outside.x-row.origin.x)+(p.y-row.origin.y)*(row.outside.y-row.origin.y)>14);
    const floor=F.drawingGeometry.bottom(row.item.p,row.item.dimensions);
    const minHeight=Math.min(...Array.from({length:91},(_,angle)=>Math.min(...F.drawing3dMotion.vertices(scene.mesh,row,angle).map(p=>p.height))));
    return {axis:row.axis,handleMoves:handle>=0&&Math.hypot(open[handle].x-closed[handle].x,open[handle].y-closed[handle].y)>100,minHeight,floor};
  })()`);
  assert.equal(dishwasher.axis,'bottom');
  assert.equal(dishwasher.handleMoves,true);
  assert.ok(dishwasher.minHeight>=dishwasher.floor,'Dishwasher door and handle stay above the floor throughout the swing');
  await tap('.drawing-3d-controls [aria-label="Wizualizacja"]');
  await byText('.drawing-3d-special button','Tryb nocny');
  await until('!!document.querySelector(".drawing-3d-special button[aria-pressed=true]")');
  await until('document.querySelector(".drawing-3d-special")?.textContent.includes("dostępny jest podgląd 3D")');
  await reviewShot('design-wizualizacja-noc');
  await byText('.drawing-3d-special button','Teksturowany');
  await until('Array.from(document.querySelectorAll(".drawing-3d-special button[aria-pressed=true]")).length===2');
  await until('/Próbki |Brak dopasowanych/.test(document.querySelector(".drawing-3d-special").textContent)');
  assert.equal(await evaluate('document.querySelector(".drawing-3d-canvas").getContext("webgl").getError()'),0);
  await byText('.drawing-3d-special button','Teksturowany');
  assert.deepEqual(await evaluate(value),withCabinet);
  await tap(action('view',withCabinet.placements[0].wallId));await ready();
  const marks='[...document.querySelectorAll("[data-opening-direction]")].filter(mark=>mark.style.display!=="none").length';
  const markCount=await evaluate(marks);
  assert.ok(markCount,'The placed cabinet has door symbols in its elevation');
  await tap('.drawing2d-menu summary[aria-label="Widok"]');await tap(action('layer','opening'));
  assert.equal(await evaluate(marks),0,'The direction layer hides the symbols');
  await tap(action('layer','opening'));
  assert.equal(await evaluate(marks),markCount,'The direction layer restores the symbols');
  const print=await evaluate(`(()=>{
    const F=window.FC,room=projectData[uiState.roomType],original=F.quotePdf.openPrintView;
    const versions=[];
    F.quotePdf.openPrintView=source=>versions.push(new DOMParser().parseFromString(source,'text/html'));
    try{F.drawingCanvas.printInstallation(room,'Test');F.drawingCanvas.printInstallation(room,'Test',new Set(['opening']));}
    finally{F.quotePdf.openPrintView=original;}
    const [visible,hidden]=versions.map(doc=>[...doc.querySelectorAll('[data-opening-direction]')]);
    const box=document.querySelector('[data-opening-direction]').getBBox();
    return {wide:box.width>200,tall:box.height>500,shown:visible.some(mark=>mark.style.display!=='none'),
      hidden:hidden.length>0&&hidden.every(mark=>mark.style.display==='none')};
  })()`);
  assert.deepEqual(print,{wide:true,tall:true,shown:true,hidden:true});
  await tap('.drawing2d-menu summary[aria-label="Widok"]');
  await tap(action('view',0));await ready();await tap(action('undo'));await ready();
  assert.deepEqual(await evaluate(value),withSurvey);
  console.log('PASS real drawing measurements, non-mutating proposed layout, door and drawer motion, night visualization and desktop AR fallback');
};
