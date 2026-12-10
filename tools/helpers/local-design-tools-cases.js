'use strict';
const assert=require('node:assert/strict');

module.exports=async function checkDesignTools({browser,tap,fill,until,ready,reviewShot,action,value}){
  const evaluate=browser.evaluate;
  const initial=await evaluate(value);
  const byText=async (selector,label)=>{
    const marked=await evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(row=>row.textContent===${JSON.stringify(label)});if(!e)return false;e.dataset.designTest=true;return true;})()`);
    assert.ok(marked,label);await tap(`${selector}[data-design-test=true]`);
    await evaluate('document.querySelector("[data-design-test]")?.removeAttribute("data-design-test");true');
  };
  await tap('.drawing2d-menu summary[aria-label="Ściany"]');await tap(action('survey'));
  await until('!!document.querySelector(".drawing-survey")');
  await fill('.drawing-survey [name=value]','2998');await fill('.drawing-survey [name=note]','Odczyt przy listwie');
  await tap('.drawing-survey button[type=submit]');
  assert.match(await evaluate('document.querySelector(".drawing-survey").textContent'),/Najmniejsza zmierzona szerokość · 2998 mm/);
  await byText('.drawing-survey button','Zatwierdź wersję pomiaru');await ready();
  await until('!document.querySelector(".drawing-survey")');
  const withSurvey=await evaluate(value);
  assert.deepEqual(withSurvey.walls,initial.walls);assert.deepEqual(withSurvey.placements,initial.placements);
  assert.equal(withSurvey.survey.readings[0].value,2998);assert.deepEqual(withSurvey.survey.revisions,[1]);
  await tap(action('suggest-layout'));await until('!!document.querySelector(".panel-box [name=cabinet]")');
  await tap('.panel-box [name=cabinet]');await byText('.panel-box button','Pokaż propozycje');
  await until('document.querySelector(".panel-box")?.textContent.includes("Wariant 1")');
  assert.deepEqual(await evaluate(value),withSurvey);
  await byText('.panel-box button','Zastosuj wariant');await ready();
  const withCabinet=await evaluate(value);
  assert.equal(withCabinet.placements.length,1);
  await tap(action('view','3d'));
  await until('!!document.querySelector(".drawing-3d-canvas")');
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
  const motionStatus='document.querySelector(".drawing-3d-special output")?.textContent';
  await clickCabinet();
  try{await until(motionStatus+'?.startsWith("Otwarcie 90°")',3000);}
  catch(error){
    await reviewShot('design-front-hit-failure');
    const observed=await evaluate(`({status:${motionStatus},target:document.elementFromPoint(${point.x},${point.y})?.outerHTML.slice(0,200),motion:typeof FC.drawing3dMotion})`);
    throw Error(JSON.stringify({point,observed}),{cause:error});
  }
  await clickCabinet();
  await until(motionStatus+'?.startsWith("Otwarcie 0°")');
  await fill('.drawing-3d-special input[type=range]',35);
  await clickCabinet();
  await until(motionStatus+'?.startsWith("Otwarcie 35°")');
  await clickCabinet();
  await until(motionStatus+'?.startsWith("Otwarcie 0° · ustawiony kąt 35°")');
  await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
  await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:point.x+32,y:point.y+12});
  await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:point.x+32,y:point.y+12});
  assert.match(await evaluate(motionStatus),/^Otwarcie 0°/,'Dragging must not toggle the front');
  await tap('.drawing-3d-controls [aria-label="Wizualizacja"]');
  await byText('.drawing-3d-special button','Tryb nocny');
  await until('!!document.querySelector(".drawing-3d-special button[aria-pressed=true]")');
  await until('document.querySelector(".drawing-3d-special")?.textContent.includes("dostępny jest podgląd 3D")');
  await reviewShot('design-wizualizacja-noc');
  assert.deepEqual(await evaluate(value),withCabinet);
  await tap(action('view',0));await ready();await tap(action('undo'));await ready();
  assert.deepEqual(await evaluate(value),withSurvey);
  console.log('PASS real drawing measurements, non-mutating proposed layout, enabled motion mode, night visualization and desktop AR fallback');
};
