'use strict';
const assert=require('node:assert/strict');
const {waitForGesturePoint}=require('./browser-test-readiness');

module.exports=async function checkDrawingHandles({browser,tap,fill,until,ready,reviewShot}){
  const evaluate=browser.evaluate;
  const fieldset='.drawing2d-handle-settings';
  const controls=fieldset+' .drawing2d-handle-actions';
  const title='Korekta położenia uchwytów';
  const open=()=>tap('.drawing2d-form-extras button:nth-of-type(3)');
  const center=key=>evaluate(`Number(document.querySelector(${JSON.stringify(fieldset+' input[aria-label*="front '+key+' ("]')}).value)`);
  const room='projectData[uiState.roomType]';
  const layouts=()=>evaluate(room+'.drawing2d.handleLayouts||null');
  const before=await layouts();
  const drag=async (key,dx,dy)=>{
    const target='[data-handle-touch="'+key+'"]';
    const point=await waitForGesturePoint(evaluate,target,{stable:true});
    await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
    await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    let end=point;
    for(let step=1;step<=5;step++){
      end={x:point.x+dx*step/5,y:point.y+dy*step/5};
      await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:1,...end});
    }
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))');
    await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...end});
  };
  await open();
  await until(`document.querySelector(${JSON.stringify(fieldset+' legend')})?.textContent===${JSON.stringify(title)}`);
  const initial=await center(1), other=await center(2);
  assert.ok(initial>0&&other>0);
  const maximum=await evaluate(`Number(document.querySelector('${fieldset} input').max)`);
  const scale=await evaluate('document.querySelector(".drawing2d-canvas").getScreenCTM().a');
  await drag('door-1',(maximum-initial)*scale+12,8);
  assert.equal(await center(1),maximum,'Horizontal drag is clamped at the edge');
  assert.equal(await center(2),other,'The other physical door keeps its center');
  assert.deepEqual(await layouts(),before,'Dragging changes only the pending correction');
  await tap(controls+':last-child button:first-child');
  await open();
  assert.equal(await center(1),initial,'Cancel restores the automatic position');
  await tap(controls+':first-of-type button:nth-child(2)');
  const automaticVertical=await center(1);
  await drag('door-1',8,25);
  const manual=await center(1);
  assert.ok(manual>automaticVertical,'Vertical drag changes distance from the top');
  assert.equal(await center(2),automaticVertical);
  await tap(fieldset+' .drawing2d-handle-front:nth-of-type(2) button:last-child');
  assert.equal(await center(1),automaticVertical,'Reset affects only that front');
  await fill(fieldset+' input',String(automaticVertical+20));
  await reviewShot('11-korekta-uchwytu');
  await tap(controls+':last-child button:last-child');
  await ready();
  const result=await layouts();
  assert.equal(Object.values(result)[0].overrides['door-1'].orientation,'vertical');
  assert.equal(Object.values(result)[0].overrides['door-1'].center,automaticVertical+20);
  assert.equal(Object.values(result)[0].overrides['door-2'],undefined);
  console.log('PASS HEXA: native horizontal and vertical drag, bounds, independent doors, cancel, reset and durable drawing draft');
};
