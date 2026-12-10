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
  await tap('.drawing-3d-controls [aria-label="Otwieranie"]');
  await until('!!document.querySelector(".drawing-3d-special select")');
  if(await evaluate('!document.querySelector(".drawing-3d-special input[type=range]").disabled')){
    await fill('.drawing-3d-special input[type=range]',35);
    assert.match(await evaluate('document.querySelector(".drawing-3d-special output").textContent'),/35°/);
  }else assert.match(await evaluate('document.querySelector(".drawing-3d-special output").textContent'),/Brak potwierdzonego kąta/);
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
