'use strict';
const assert=require('node:assert/strict');
module.exports=async({browser,tap,fill,until})=>{
 const evaluate=s=>browser.evaluate(s);
 const idle=()=>evaluate('window.FC.applicationWrite.whenIdle()');
 if(await evaluate('!!document.querySelector(".info-box button")'))await tap('.info-box button');
 await idle();
 const before=await evaluate('JSON.stringify(window.FC.catalogStore.getSheetMaterials())');
 await evaluate('window.FC.actions.dispatch("open-sheet-materials",{})');await until('document.getElementById("priceModal").style.display==="flex"');await tap('#clearPriceFiltersBtn');const whiteHdf=await evaluate('window.FC.catalogStore.getSheetMaterials().find(row=>row.id==="m4").name');assert.ok(whiteHdf);await fill('#priceSearch',whiteHdf);await until('document.querySelectorAll("#priceModal .price-modal-list-row").length===1');await tap('#priceModal .price-modal-list-actions button');await until('document.getElementById("priceItemModal").style.display==="flex"');
 const priceVisible=()=>evaluate('getComputedStyle(document.getElementById("formPrice").parentElement).display!=="none"');
 assert.equal(await priceVisible(),true,'Manual price field is visible in manual mode');
 const markupVisible=()=>evaluate('getComputedStyle(document.getElementById("formMaterialMarkup").parentElement).display!=="none"');
 assert.equal(await markupVisible(),false,'Manual price must hide markup');
 await fill('#formPrice','500');await fill('#formMaterialPurchasePrice','299');
 async function mode(last){await tap('#formMaterialPricingModeLaunch button');await until('document.querySelectorAll(".rozrys-choice-option").length===2');await tap('.rozrys-choice-option:'+(last?'last':'first')+'-child');}
 await mode(true);assert.equal(await markupVisible(),true);assert.equal(await priceVisible(),false,'Inactive manual price must be hidden in markup mode');assert.equal(await evaluate('document.getElementById("formMaterialPricePreview").getClientRects().length>0'),true);await fill('#formMaterialMarkup','50');
 assert.equal(await evaluate('document.getElementById("formPrice").value'),'500','Do not overwrite entered manual price');
 assert.match(await evaluate('document.getElementById("formMaterialPricePreview").textContent'),/448\.50 zł brutto.*narzut 149\.50 zł.*netto.*VAT/);
 await mode(false);assert.equal(await markupVisible(),false);assert.equal(await priceVisible(),true);assert.equal(await evaluate('document.getElementById("formMaterialMarkup").value'),'50');assert.equal(await evaluate('document.getElementById("formPrice").value'),'500');
 await mode(true);assert.equal(await markupVisible(),true);assert.equal(await evaluate('document.getElementById("formMaterialMarkup").value'),'50');
 assert.equal(await evaluate('JSON.stringify(window.FC.catalogStore.getSheetMaterials())'),before,'Switch/input cannot save catalog');
 await tap('#priceItemCancelBtn');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-danger');await until('document.getElementById("priceItemModal").style.display!=="flex"');
 await idle();
 assert.equal(await evaluate('JSON.stringify(window.FC.catalogStore.getSheetMaterials())'),before);
 await tap('#priceModal .price-modal-list-actions button');await until('document.getElementById("priceItemModal").style.display==="flex"');
 await fill('#formMaterialPurchasePrice','299');await mode(true);await fill('#formMaterialMarkup','50');
 assert.equal(await evaluate('JSON.stringify(window.FC.catalogStore.getSheetMaterials())'),before);
 await tap('#priceItemSaveBtn');await until('!!document.querySelector(".confirm-box")');await tap('.confirm-box .is-success');await until('document.getElementById("priceItemModal").style.display!=="flex"&&!window.FC.applicationStartup.inspect().transactionPending');
 assert.equal(await evaluate('window.FC.catalogSelectors.findSheetMaterial("HDF 3mm biała").price'),448.5,'Only explicit Save commits the derived price');
 await tap('#priceModal [data-action="close-price"]');await until('document.getElementById("priceModal").style.display!=="flex"');
 await idle();
 const history=await evaluate('JSON.stringify(window.FC.quoteSnapshotStore.readAll())');
 const blocked=await evaluate(`(async()=>{const f=window.FC,read=f.workQuantityFacts.getCabinetFact;f.workQuantityFacts.getCabinetFact=(room,cab,code)=>code==='leg.count'?null:read(room,cab,code);try{const data=await f.wycenaCore.collectQuoteData({selection:{selectedRooms:[f.investors.readAll()[0].rooms[0].id]}});await f.applicationWrite.project(()=>f.quoteSnapshotStore.save(f.quoteSnapshot.buildSnapshot(data)));return {saved:true};}catch(error){return {code:error.code,message:error.message};}finally{f.workQuantityFacts.getCabinetFact=read;}})()`);
 assert.equal(blocked.code,'labor_automation_incomplete');assert.match(blocked.message,/nóż/i);assert.equal(await evaluate('JSON.stringify(window.FC.quoteSnapshotStore.readAll())'),history);
 // Exercise the private panel using a synthetic snapshot without publishing a quote.
 const privateState=await evaluate(`(async()=>{
   const f=window.FC,q={id:'finance-preview-fixture',investor:{id:'finance-owner'},scope:{selectedRooms:['room']},totals:{grand:33296.83},
     financeBasis:{crew:2,vat:23,buyVat:0,deduction:0,planning:{labor:10643.64/148.78,shared:4711.38/148.78,crew:2,vat:23,buyVat:0,deduction:0}},
     schedule:{status:'READY',workshop:{totalMinutes:6000},assembly:{totalMinutes:1463.4},helperHours:0},
     lines:{materials:[{name:'Blat',qty:1,purchaseGrossTotal:8817.11}]}};
   const original=JSON.stringify(q),savedRead=f.businessCosts.read;
   const box=document.createElement('div');document.body.appendChild(box);
   try{
     const show=()=>f.wycenaTabPreview.renderPreview(box,q,{},{
       h:f.dataSettingsDom.h,getMaterialScopeLabel:()=>'',money:f.businessCosts.formatMoney,canAcceptSnapshot:()=>false});
     const toggle=async panel=>{
       const toggled=new Promise(resolve=>panel.addEventListener('toggle',resolve,{once:true}));
       panel.querySelector('summary').click();await toggled;
     };
     const readRows=()=>Array.from(box.querySelectorAll('.quote-finance-statement > div'),row=>
       [row.querySelector('dt').textContent,row.querySelector('dd').textContent]).map(row=>row.map(text=>text.replace(/\\s/g,' ')));
     show();const panel=box.querySelector('.finance-private'),hidden=!panel.open&&!panel.querySelector('.quote-finance-breakdown').textContent;
     await toggle(panel);
     const rows=readRows(),share=panel.querySelector('.quote-finance-share')?.textContent;
     const calcs=panel.querySelector('.quote-finance-calculation');
     const detailsHidden=!calcs.open;
     await toggle(calcs);
     const formulas=Array.from(calcs.querySelectorAll('li'),li=>li.textContent.replace(/\\s/g,' '));
     await toggle(panel);
     const cleared=!panel.querySelector('.quote-finance-breakdown').textContent;
     const unchanged=JSON.stringify(q)===original;
     const job={...f.companyFinance.fromQuote(q),gross:100,vat:0,labor:2.004,shared:1,workshop:1,assembly:0,helper:0,planConfirmed:true,
       purchases:[{kind:'material',plan:10.004,vat:0,deduction:0},{kind:'other',plan:5.004,vat:0,deduction:0}]};
     f.businessCosts.read=()=>({jobs:[job]});
     box.replaceChildren();show();const next=box.querySelector('.finance-private'),reclosed=!next.open;
     await toggle(next);
     return {hidden,detailsHidden,cleared,unchanged,reclosed,rows,share,formulas,rounded:readRows()};
   }finally{f.businessCosts.read=savedRead;box.remove();}
 })()`);
 const {rows,share,formulas,rounded,...privacy}=privateState;
 assert.deepEqual(privacy,{hidden:true,detailsHidden:true,cleared:true,unchanged:true,reclosed:true});
 assert.deepEqual(rows.map(([label,amount])=>[label,amount.replace(/ /g,'')]),[
   ['Cena dla klienta brutto','33296,83zł'],['VAT zawarty w sprzedaży','−6226,24zł'],
   ['Przychód netto (bez VAT)','27070,59zł'],['Materiały i okucia','−8817,11zł'],['Koszt zatrudnienia','−10643,64zł'],
   ['Udział w kosztach firmy','−4711,38zł'],['Przewidywany wynik','2898,46zł'],
 ]);
 assert.match(share,/10,7/);assert.match(formulas[0],/148,78 osobogodz\. × 71,54 zł\/h ≈ 10 643,64 zł/);
 assert.match(formulas[1],/148,78 osobogodz\. × 31,67 zł\/h ≈ 4 ?711,38 zł/);
 assert.deepEqual(rounded.filter(([label])=>['Pozostałe koszty bezpośrednie','Zaokrąglenie','Przewidywany wynik'].includes(label)),
   [['Pozostałe koszty bezpośrednie','−5,00 zł'],['Zaokrąglenie','−0,01 zł'],['Przewidywany wynik','81,99 zł']]);
 assert.equal(await evaluate('JSON.stringify(window.FC.quoteSnapshotStore.readAll())'),history);
 console.log('PASS genuine LOCAL-FIRST: derived material price saved only after confirmation; unavailable automatic source refuses new snapshot and preserves native history');
 console.log('PASS native material modes: visibility, retained markup/manual price, 299 + 50% = 448.50 (+149.50), switch/cancel without catalog save');
};
