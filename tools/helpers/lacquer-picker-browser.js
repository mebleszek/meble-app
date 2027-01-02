'use strict';
// node tools/pcv-ram-quote-mobile-browser.js --lacquer
const assert=require('node:assert/strict');
module.exports=async function({evaluate,send,until,touch,savedProjects,reload}){
 const cab='projectData.room_test_A.cabinets.find(c=>c.id==="one")';
 const edit=()=>evaluate('openCabinetModalForEdit("one")');
 const field=(id,value)=>evaluate(`(()=>{const n=document.getElementById("${id}");n.value=${JSON.stringify(value)};
  n.dispatchEvent(new Event(n.tagName==="SELECT"?"change":"input",{bubbles:true}));})()`);
 const open=()=>touch('#cmLacquer button');
 const query=value=>field('lacquerQuery',value);
 const choose=()=>touch('.lacquer-picker .decor-sample');
 const confirm=()=>touch('.lacquer-selection .btn-primary');
 const picture=async name=>{
   if(process.env.LACQUER_PROOF){
    const data=await send('Page.captureScreenshot',{format:'png'});
    require('node:fs').writeFileSync(require('node:path').join(process.env.LACQUER_PROOF,name+'.png'),Buffer.from(data.data,'base64'));
   }
 };
 const prices=()=>evaluate('JSON.stringify(materials)');
 const raw=await prices();
 await edit();
 assert.equal(await evaluate('document.querySelector("#cmLacquer").hidden'),true);
 await field('cmFrontMaterial','lakier');
 assert.equal(await evaluate('document.querySelector("#cmFrontColor").value'),'Lakier standard');
 await open();
 await query('RAL 7016');
 assert.equal(await evaluate('document.querySelector(".lacquer-caption strong").textContent'),'Antracyt');
 assert.equal(await evaluate('document.querySelectorAll(".lacquer-picker .decor-card").length'),5);
 assert.equal(await evaluate(`!!document.querySelector('.lacquer-preview svg [fill="#353B40"]')`),true);
 assert.equal(await evaluate('!!'+cab+'.frontLacquer'),false);
 await picture('ral-mobile');
 await query('RAL 9999');
 assert.equal(await evaluate('document.querySelectorAll(".lacquer-picker .decor-card").length'),0);
 assert.equal(await evaluate('document.querySelector(".lacquer-selection .btn-primary").disabled'),true);
 await query('RAL 6038');
 assert.ok(await evaluate('document.querySelector(".lacquer-picker [role=status]").textContent.includes("fluorescencji")'));
 await query('RAL 5012');
 assert.equal(await evaluate('document.querySelector(".lacquer-picker .decor-sample[aria-pressed=true]").parentElement.dataset.id'),'ML1-09626');
 await query('#92bde8');
 assert.equal(await evaluate('document.querySelector("#lacquerReference").value'),'RAL 5012');
 assert.equal(await evaluate('document.querySelectorAll(".lacquer-picker .decor-card").length'),5);
 await choose();
 await touch('.lacquer-preview .lacquer-tools button:nth-child(2)');
 assert.equal(await evaluate('document.querySelector(".lacquer-caption strong").textContent'),'Niebieski jasny IV');
 await touch('.lacquer-preview .lacquer-tools button:first-child');
 await evaluate('document.querySelector(".lacquer-picker").closest(".panel-box__body").scrollTop=0');
 await picture('palette-mobile');
 assert.equal(await evaluate('document.querySelector(".lacquer-caption strong").textContent'),'Niebieski jasny III');
 assert.equal(await evaluate(`!!document.querySelector('.lacquer-preview svg [fill="#92BDE8"]')`),true);
 assert.equal(await evaluate('document.querySelector(".lacquer-picker").scrollWidth<=document.querySelector(".panel-box__body").clientWidth'),true);
 await touch('.lacquer-preview [aria-label="Ulubiony kolor"]');
 await confirm();
 assert.equal(await evaluate('!!'+cab+'.frontLacquer'),false);
 await touch('#cabinetModalSave');
 await until(cab+'.frontLacquer?.hex==="#92BDE8"','save swatch');
 const saved=await evaluate(cab);
 assert.equal(saved.frontColor,'Lakier standard');
 assert.equal(saved.frontLacquer.reference,'RAL 5012');
 assert.ok(await evaluate('document.getElementById("cab-one").textContent.includes("RAL 5012")'));
 const pricing=await evaluate(`(()=>{
   const room=projectData.room_test_A,api=window.FC,painted=${cab},base={...painted};
   delete base.frontLacquer;
   const line=c=>{
     const parts=api.frontHardware.getCabinetFrontCutListForMaterials(room,c);
     return api.wycenaCoreMaterialPlan.buildMaterialLine(parts[0].material,parts,materials.find(m=>m.name===c.frontColor));
   };
   return [line(base),line(painted)];
 })()`);
 assert.ok(pricing[0].total>0);
 assert.deepEqual(pricing[0],pricing[1]);
 assert.equal(await evaluate('window.FC.drawingCanvas.cabinetFinish('+cab+').color'),'#92BDE8');
 assert.equal(await evaluate(`(()=>{const m=window.FC.drawing3dScene.sample({cabinet:${cab},appearance:{}}).mesh;
   return m.some((v,i)=>i%6===3&&v>0&&Math.abs(v/m[i+2]-146/232)<1e-6&&Math.abs(m[i+1]/m[i+2]-189/232)<1e-6);})()`),true);
 await edit();
 await open();
 await touch('.lacquer-picker .lacquer-tools button:nth-child(2)');
 assert.equal(await evaluate('document.querySelectorAll(".lacquer-picker .decor-card").length'),1);
 await query('5012');
 assert.equal(await evaluate('document.querySelectorAll(".lacquer-picker .decor-card").length'),5);
 assert.equal(await evaluate('document.querySelector(".lacquer-picker .decor-card").dataset.id'),saved.frontLacquer.id);
 assert.equal(await evaluate('document.querySelector(".lacquer-caption strong").textContent'),saved.frontLacquer.name);
 await evaluate(`(async()=>{
   const photo=document.createElement('canvas');photo.width=photo.height=50;
   const context=photo.getContext('2d');context.fillStyle='#92BDE8';context.fillRect(0,0,50,50);
   const file=new File([await new Promise(r=>photo.toBlob(r))],'sample.png',{type:'image/png'});
   const data=new DataTransfer();data.items.add(file);
   const field=document.querySelector('.lacquer-picker [type=file]');field.files=data.files;
   field.dispatchEvent(new Event('change'));
 })()`);
 await until('!!document.querySelector(".lacquer-photo")','photo sample');
 await touch('.lacquer-photo');
 assert.equal(await evaluate('document.querySelector("#lacquerQuery").value'),'#92BDE8');
 await query('NCS S 5000-N');
 await choose();
 await touch('.lacquer-selection .rozrys-picker-footer-actions .btn:nth-last-child(2)');
 assert.equal(await evaluate('document.querySelector("#cmLacquer").textContent.includes("#92BDE8")'),true);
 await field('cmFrontMaterial','laminat');
 assert.equal(await evaluate('document.querySelector("#cmLacquer").hidden'),true);
 await evaluate('closeCabinetModal()');
 assert.deepEqual(await evaluate(cab),saved);
 await evaluate('window.FC.actions.dispatch("session-save",{});window.FC.infoBox.close()');
 const record=(await savedProjects()).find(r=>r.id==='A');
 assert.deepEqual(record.projectData.room_test_A.cabinets.find(c=>c.id==='one').frontLacquer,saved.frontLacquer);
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:850,deviceScaleFactor:1,mobile:false});
 await reload();
 await until('!!window.FC?.wycenaTabDebug&&typeof projectData!=="undefined"','restart');
 assert.deepEqual(await evaluate(cab+'.frontLacquer'),saved.frontLacquer);
 await edit();
 await open();
 await query('niebieski');
 await choose();
 await evaluate('document.querySelector(".lacquer-picker").closest(".panel-box__body").scrollTop=0');
 await picture('palette-desktop');
 await query('RAL 7016');
 assert.equal(await evaluate(`new Set(Array.from(document.querySelectorAll('.lacquer-picker .decor-card'),n=>n.offsetTop)).size`),1);
 await picture('ral-desktop');
 await confirm();
 assert.deepEqual(await evaluate(cab+'.frontLacquer'),saved.frontLacquer);
 await touch('#cabinetModalSave');
 await until(cab+'.frontLacquer?.reference==="RAL 7016"','automatic swatch saved');
 assert.deepEqual(await evaluate(cab+'.frontLacquer'),{id:'ML1-00003',hex:'#353B40',name:'Antracyt',reference:'RAL 7016'});
 assert.equal(await evaluate(cab+'.frontColor'),saved.frontColor);
 assert.equal(await prices(),raw);
 const services=await evaluate(`(async()=>{
   const api=window.FC,store=api.catalogStore,base=store.getHardwareSettings();
   const row={net:100,vat:23,markup:60,unit:'m2',name:'Test',source:'Dane testowe'};
   const data={format:'front-services-v1',rows:[
     {...row,id:'paint.smooth.matt.white',name:'Gładki · mat · biały'},
     {...row,id:'paint.smooth.matt.deep',name:'Gładki · mat · nasycony'},
     {...row,id:'paint.english.matt.pastel',name:'Angielski · mat · pastelowy'},
     {...row,id:'aqua.M1.19.1',name:'Biały',markup:50},
     {...row,id:'aqua.M1.19.2',name:'Biały',markup:50,net:150},
     {...row,id:'aqua.M2.19.2',name:'Kremowy',markup:50,net:200},
     {...row,id:'fee.matt',unit:'%',net:50},{...row,id:'fee.partial',unit:'szt',net:12},
     {...row,id:'fee.small',unit:'order',threshold:1,net:10}]};
   const show=async()=>{
     api.frontServicesUI.open();
     const f=document.querySelector('.panel-box__body input[type=file]'),dt=new DataTransfer();
     dt.items.add(new File([JSON.stringify(data)],'test.json',{type:'application/json'}));f.files=dt.files;
     await f.onchange();
   };
   await show();api.panelBox.close();
   if(store.getSubcontractors().length)throw Error('Import changed live prices before Save');
   await show();
   const save=()=>[...document.querySelectorAll('.panel-box__body button')].find(x=>x.textContent==='Zapisz');
   const status=()=>document.querySelector('.panel-box__body [role=status]').textContent;
   const b=save();
   if(b.disabled)throw Error(document.querySelector('.panel-box__body').textContent);
   await b.onclick();
   const saved=store.getSubcontractors();
   data.rows=saved.map(row=>Object.fromEntries(Object.entries(row).reverse())).reverse();
   await show();
   if(!save().disabled||!status().includes('Zmienionych stawek 0.')||!status().includes('Nie ma zmian do zapisania.'))
     throw Error('Identical import: '+status());
   api.panelBox.close();
   data.rows[0].net+=1;
   await show();
   if(save().disabled||!status().includes('Zmienionych stawek 1.'))throw Error('Changed import: '+status());
   const concurrent=saved.map(row=>row.id==='fee.small'?{...row,threshold:2}:row);
   store.saveSubcontractors(concurrent);
   await save().onclick();
   if(!status().includes('Cennik zmienił się')||JSON.stringify(store.getSubcontractors())!==JSON.stringify(concurrent))
     throw Error('Concurrent edit was not protected');
   api.panelBox.close();
   store.saveSubcontractors(saved);
   return [store.getSubcontractors().length,JSON.stringify(base)===JSON.stringify(store.getHardwareSettings())];
 })()`);
 assert.deepEqual(services,[9,true]);
 await edit();
 await field('cmServicesType','smooth');
 await field('cmServicesFinish','paint.smooth.matt.deep');
 assert.ok(await evaluate('document.querySelector("#cmOpeningSystem").textContent.includes("Frez UKW wybiórczy")'));
 await field('cmOpeningSystem','Frez UKW wybiórczy');
 await evaluate('document.querySelector("#cmServices input[type=checkbox]").click()');
 assert.ok(await evaluate('document.querySelector("#cmServices").textContent.includes("295,20")'));
 await picture('front-services');
 await touch('#cabinetModalSave');
 await until(cab+'.frontService?.double===true','save front service');
 assert.equal(await evaluate(cab+'.openingSystem'),'Frez UKW wybiórczy');
 const mesh=await evaluate(`(()=>{
   const c=${cab},scene=window.FC.drawing3dScene;
   return ['TIP-ON','Frez UKW','Frez UKW wybiórczy'].map(openingSystem=>{
     const m=scene.sample({cabinet:{...c,openingSystem},appearance:{}}).mesh;
     return m.every(Number.isFinite)?m.length:0;
   });
 })()`);
 assert.ok(mesh[0]>0&&mesh[1]>mesh[0]&&mesh[2]>mesh[1],JSON.stringify(mesh));
 await evaluate('window.FC.actions.dispatch("session-save",{});window.FC.infoBox.close()');
 await reload();
 await until('!!window.FC?.wycenaTabDebug&&typeof projectData!=="undefined"','service restart');
 assert.equal(await evaluate('window.FC.catalogStore.getSubcontractors().length'),9);
 assert.equal(await evaluate(cab+'.frontService.double'),true);
 await edit();
 await field('cmServicesType','english');
 assert.equal(await evaluate('document.querySelector("#cmOpeningSystem").textContent.includes("Frez UKW")'),false);
 assert.equal(await evaluate('document.querySelector("#cmOpeningSystem").value'),'uchwyt klienta');
 await field('cmFrontMaterial','akryl');
 await field('cmServicesType','aqua.M2.19');
 assert.equal(await evaluate('document.querySelector("#cmServices input").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#cmServices input").checked'),true);
 await field('cmServicesType','aqua.M1.19');
 await evaluate('document.querySelectorAll("#cmServices input[type=checkbox]")[1].click()');
 assert.ok(await evaluate('document.querySelector("#cmServices input").indeterminate'));
 await touch('#cabinetModalSave');
 await until(cab+'.frontService?.id==="aqua.M1.19"','acrylic saved');
 assert.equal(await evaluate(cab+'.frontService.sides["front.door.left"]'),true);
 assert.equal(await evaluate('!!'+cab+'.frontLacquer'),false);
 await edit();
 await field('cmSubType','lodowkowa');
 await evaluate(`(()=>{
   const api=window.FC,control=document.querySelector('#cmFridgeFrontCustomMaterialLower');
   if(!control)throw Error('Missing fridge material '+document.querySelector('#cmExtraDetails').textContent);
 })()`);
 await field('cmFridgeFrontCustomMaterialLower','lakier');
 await field('fridgeServicesLowerType','smooth');
 await field('fridgeServicesLowerFinish','paint.smooth.matt.white');
 assert.equal(await evaluate('document.querySelector("#fridgeServicesLowerFinish").value'),'paint.smooth.matt.white');
 await evaluate(`(()=>{
   const draft=cabinetModalState.draft;
   cabinetModalState.chosen='wisząca';
   Object.assign(draft,{type:'wisząca',width:60,height:72,depth:36,frontCount:0,frontMaterial:'lakier',frontColor:'Lakier standard',details:{}});
   delete draft.frontService;
   window.FC.dishRack.configure(draft,'black');
   window.FC.cabinetModal.renderCabinetModal();
 })()`);
 const rackControls=()=>evaluate('[document.querySelector("#cmFrontMaterial").disabled,document.querySelector("#cmServices").hidden,document.querySelector("#cmLacquer").hidden]');
 assert.deepEqual(await rackControls(),[true,true,true]);
 await field('cmFrontCount','2');
 assert.deepEqual(await rackControls(),[false,false,false]);
 await field('cmServicesType','smooth');
 const complete=()=>evaluate('window.FC.cabinetFrontServices.complete(cabinetModalState.draft)');
 assert.equal(await complete(),false);
 await field('cmFrontCount','0');
 assert.deepEqual(await rackControls(),[true,true,true]);
 assert.equal(await complete(),true);
 await evaluate(`(()=>{
   const api=window.FC,room=projectData.room_test_A;
   cabinetModalState.chosen='zestaw';cabinetModalState.setPreset='C';
   api.cabinetModalSetWizard.renderSetWizardMode({});
 })()`);
 await field('setFrontSource','custom');
 await field('setFrontMaterial','lakier');
 await field('setServicesType','smooth');
 await field('setServicesFinish','paint.smooth.matt.deep');
 assert.ok(await evaluate('document.querySelector("#setOpeningSystem").textContent.includes("Frez UKW wybiórczy")'));
 await field('setOpeningSystem','Frez UKW wybiórczy');
 const axisVisible=()=>evaluate('document.getElementById("setHandleOrientation").parentElement.style.display!=="none"');
 assert.ok(await axisVisible());
 await field('setServicesType','english');
 assert.equal(await axisVisible(),false);
 assert.equal(await evaluate('document.querySelector("#setOpeningSystem").textContent.includes("Frez UKW")'),false);
 const zone=await evaluate(`(()=>{
   const api=window.FC,room={preferences:{zones:{lower:{frontMaterial:'lakier',frontColor:'Lakier standard',frontLacquer:${JSON.stringify(saved.frontLacquer)}}}}};
   const draft=api.roomPreferences.applyZoneDefaultsToDraft(room,{type:'stojąca'});
   const choice=api.wywiadRoomPreferences.buildInlineForm('room_test_A',api.roomPreferences.getRoomPreferences(room));
   return [draft.frontLacquer,choice.textContent.includes('RAL 5012')];
 })()`);
 assert.deepEqual(zone,[saved.frontLacquer,true]);
 assert.equal(await prices(),raw);
};
