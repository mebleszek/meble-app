(function(root){
  'use strict';
  const FC = root.FC, H = FC.testHarness;
  const walls = [{id:1,length:3200,height:2600},{id:2,length:2400,height:2500}];
  const placements = [{cabinetId:'cab1',wallId:2,along:650,inset:0,elevation:100,rotation:1}];
  const drawing = {version:1,walls,placements};

  function runAll(){
    return H.runSuite('Rysunek 2D',[
      H.makeTest('Rysunek','Zakładka zarejestrowana','Publiczne wejście używa nowego edytora.',()=>{
        H.assert(typeof FC.tabsRysunek?.renderDrawingTab === 'function','Brak renderera');
        H.assert(typeof FC.tabsRouter.get('rysunek')?.render === 'function','Brak zakładki');
      }),
      H.makeTest('Rysunek','Rzut i widok ściany bez zapisu','Odczyt starszego projektu i przełączanie widoków nie modyfikuje danych.',()=>{
        const previous = root.projectData;
        root.projectData = {kuchnia:{layout:{segments:[]},finishes:[],drawing2d:drawing,
          cabinets:[{id:'cab1',type:'stojąca',width:80,height:72,depth:56}]}};
        try{
          const before = JSON.stringify(root.projectData);
          const list = root.document.createElement('div');
          FC.tabsRysunek.renderDrawingTab(list,'kuchnia');
          H.assert(list.querySelector('svg[aria-label="Rzut pomieszczenia z góry"]'),'Brak rzutu');
          list.querySelector('button[data-drawing-action="view"][data-value="2"]').click();
          H.assert(list.querySelector('svg[aria-label="Widok · Ściana B"]'),'Brak widoku ściany');
          const cabinet = list.querySelector('svg [data-cabinet="cab1"]');
          H.assert(cabinet,'Brak tej samej szafki');
          const layers = [...list.querySelectorAll('[data-drawing-action="layer"]')];
          H.assert(layers.map(layer=>layer.dataset.value).join(',')==='lower,upper,module,countertop,led,wall,finishes,dimensions,numbers'&&
            layers.every(layer=>layer.getAttribute('aria-pressed')===String(layer.dataset.value!=='numbers')),
            'Domyślnie pokazuj wszystkie warstwy poza numeracją szafek');
          const lower=()=>list.querySelector('[data-drawing-action="layer"][data-value="lower"]');
          const visibleCabinet=()=>list.querySelector('svg [data-cabinet="cab1"]');
          lower().click();
          H.assert(visibleCabinet().style.display==='none'&&lower().getAttribute('aria-pressed')==='false','Warstwa dolnych szafek się nie ukryła');
          lower().click();
          H.assert(visibleCabinet().style.display===''&&lower().getAttribute('aria-pressed')==='true','Warstwa nie wróciła');
          list.querySelector('[data-drawing-action="wall-form"][data-value="edit"]').click();
          const length = list.querySelector('[data-drawing-form="wall"] input[name="length"]');
          H.assert(!FC.drawingEditor.hasPendingForm(),'Czysty formularz nie powinien blokować Wstecz');
          length.value = String(Number(length.value)+100);
          H.assert(FC.drawingEditor.hasPendingForm(),'Wstecz i odświeżenie muszą chronić wpisany wymiar');
          list.querySelector('[data-drawing-action="cancel-form"]').click();
          H.assert(!FC.drawingEditor.hasPendingForm(),'Anulowany formularz nadal blokuje przejście');
          H.assert(JSON.stringify(root.projectData)===before,'Render zmienił dane');
        }finally{FC.drawingEditor.unmount();root.projectData=previous;}
      }),
      H.makeTest('Rysunek','Wykończenia i moduły w menu Widok','Osobne warstwy działają na rzucie i elewacji, także na wspólnym froncie.',()=>{
        const previous=root.projectData;
        const finishes=['plinth','filler','side-filler','top-filler','closing-side','side'];
        const panels=['wall','panel'];
        const cabinets=[{id:'base',type:'stojąca',setId:'tower',width:60,height:82,depth:55},
          {id:'oven',type:'moduł',setId:'tower',width:60,height:60,depth:55}];
        const room={cabinets,sets:[{id:'tower',presetId:'C'}],fronts:[{setId:'tower',width:60,height:142}],
          settings:{legHeight:10},drawing2d:{...drawing,
            placements:cabinets.map(({id},index)=>({cabinetId:id,wallId:1,along:0,inset:0,elevation:index*820,rotation:0})),
            surfaces:[...finishes,...panels,'countertop'].map((kind,index)=>({id:kind,kind,sections:[{
              wallId:1,cabinetIds:[],along:700+index*150,inset:0,elevation:0,length:100,depth:18,height:100
            }]}))
          }};
        root.projectData={kuchnia:room};
        const host=root.document.createElement('div');
        try{
          const before=JSON.stringify(room);
          FC.tabsRysunek.renderDrawingTab(host,'kuchnia');
          const control=(action,value)=>host.querySelector(`[data-drawing-action="${action}"][data-value="${value}"]`);
          const surface=id=>host.querySelector(`[data-surface="${id}"]`);
          const visible=node=>node&&node.style.display!=='none';
          const module=()=>host.querySelector('[data-cabinet="oven"]');
          const shared=layer=>host.querySelector(`[data-shared-front="tower"][data-drawing-layer="${layer}"]`);
          H.assert(control('layer','finishes')?.textContent==='Cokoły, blendy i boki','Brak osobnej warstwy wykończeń');
          H.assert([...finishes,...panels].every(id=>visible(surface(id)))&&visible(module()),'Brak elementów przed zmianą filtra');
          control('layer','finishes').click();
          control('layer','module').click();
          for(const [action,value] of [['view','1'],['view','0']]){
            control(action,value).click();
            H.assert(finishes.every(id=>surface(id)?.style.display==='none')&&module()?.style.display==='none',
              'Zmiana widoku przywróciła ukryte elementy');
            H.assert([...panels,'countertop'].every(id=>visible(surface(id))),'Filtr wykończeń ukrył panel lub blat');
            if(value==='1')H.assert(shared('module')?.style.display==='none'&&visible(shared('lower')),'Wspólny front nie respektuje warstwy modułów');
          }
          control('layer','finishes').click();
          control('layer','module').click();
          control('layer','wall').click();
          H.assert(finishes.every(id=>visible(surface(id)))&&visible(module())&&panels.every(id=>surface(id)?.style.display==='none'),
            'Warstwa paneli i warstwa wykończeń nie są niezależne');
          H.assert(JSON.stringify(room)===before,'Filtry zmieniły dane projektu');
        }finally{
          FC.drawingEditor.unmount();
          root.projectData=previous;
        }
      }),
      H.makeTest('Rysunek','HEXA i UZ-819 na fizycznych frontach','Elewacja i model 3D korzystają z tych samych wymiarów i SKU.',()=>{
        const handles=FC.cabinetHandles, S=FC.cabinetAppearanceSvg, M=FC.drawing3dScene;
        const cabinet={id:'handle-test',type:'stojąca',subType:'standardowa',width:60,height:82,depth:56,frontCount:2,details:{}};
        const plain=M.sample({cabinet,appearance:{}}).mesh;
        for(const openingSystem of [handles.HEXA,handles.UZ]){
          const cab={...cabinet,openingSystem}, handleLayout={orientation:'vertical'};
          const parts=handles.panelParts(cab,{settings:{legHeight:10}},820).filter(part=>part.handleKey);
          const expected=parts.map(part=>handles.resolve(cab,part,handleLayout));
          H.assert(expected.length===2&&expected[0].edge==='right'&&expected[1].edge==='left','Okucia skrzydeł powinny być lustrzane');
          const elevation=S.preview(cab,{handleLayout});
          H.assert([...elevation.querySelectorAll('[data-handle-sku]')].map(el=>el.dataset.handleSku).join(',')===
            expected.map(result=>result.model.sku).join(','),'Widok 2D rozminął się z doborem');
          const detailed=M.sample({cabinet:cab,appearance:{},handleLayout}).mesh;
          H.assert(detailed.length>plain.length&&detailed.every(Number.isFinite),'Brak geometrii 3D wybranego okucia');
        }
      }),
      H.makeTest('Rysunek','Witryna 3D','Ruch szyby, wyposażenie korpusu i rozdzielenie szkła od płyty.',()=>{
        const M=FC.drawing3dScene,G=FC.drawingGeometry;
        const build=(glassShelves,lights,mirrored=false,count=1)=>{
          const cabinet={id:'display',type:'wisząca',subType:'standardowa',width:60,height:72,depth:36,frontCount:count,
            openingSystem:'TIP-ON',backMaterial:'18 mm pod kolor korpusu',details:{shelves:2,backPosition:'internal',
              kitchen:{glassShelves},cabinetLed:lights,layoutExtra:{kind:'glass',item:'hw_simal_f1_optiwhite'}}};
          const room={cabinets:[cabinet],fronts:[],settings:{}},walls=G.walls({walls:[{id:1,length:2600,height:2500}]});
          const wall=walls[0],p={wallId:1,rotation:0,inset:0,along:0,elevation:1500,mirrored},dimensions=G.size(cabinet,0,room);
          return M.build({room,walls,obstacles:[],surfaces:[],items:[{cabinet,wall,p,dimensions,box:G.planBox(wall,p,dimensions)}]});
        };
        const basic=build(false),premium=build(true,{left:true}),pair=build(true,{left:true,right:true},false,2);
        const panes=(scene,type)=>scene.marks.filter(m=>m.pane===type);
        const strips=scene=>scene.marks.filter(m=>m.led);
        H.assert(panes(basic,'door').length===1&&!panes(basic,'shelf').length&&!strips(basic).length,'Witryna bez LED i ze zwykłymi półkami');
        H.assert(panes(premium,'shelf').length===2&&strips(premium).length===1,'Brak szklanych półek lub lewego LED');
        const shelf=panes(premium,'shelf')[0];
        H.assert(Math.abs(premium.mesh[shelf.start+14]-premium.mesh[shelf.start+2]-337)<.01,'Nieprawidłowa głębokość półki szklanej');
        H.assert(strips(pair).length===2&&panes(pair,'door').length===2,'Dwa osobne skrzydła i dwa piony LED');
        const flipped=build(true,{left:true},true);
        H.assert(premium.mesh[strips(premium)[0].start]<flipped.mesh[strips(flipped)[0].start],'Odbicie LED');
        for(const scene of [basic,premium,pair]){
          H.assert(scene.mesh.every(Number.isFinite),'Błędna geometria witryny');
          const ranges=FC.drawing3dEquipment.batches(scene.marks,scene.mesh.length/6);
          const all=ranges.solid.concat(ranges.panes).sort((a,b)=>a.first-b.first);
          H.assert(all.every((row,i)=>row.first===(i?all[i-1].first+all[i-1].count:0))&&
            all.at(-1).first+all.at(-1).count===scene.mesh.length/6,'Niepełna lub podwójna geometria');
          for(const pane of panes(scene,'door')){
            const motion=scene.motions.find(m=>m.start<=pane.start&&m.end>=pane.end);
            H.assert(motion&&pane.end-pane.start===36,'Szyba poza skrzydłem');
            H.assert(!scene.marks.some(m=>(m.led||m.pane==='shelf')&&m.start<motion.end&&m.end>motion.start),'Wnętrze rusza się z frontem');
            const left=scene.mesh[pane.start],right=scene.mesh[pane.start+6];
            for(let i=motion.start;i<motion.end;i+=18){
              if(i>=pane.start&&i<pane.end)continue;
              const xs=[0,6,12].map(offset=>scene.mesh[i+offset]);
              const ys=[1,7,13].map(offset=>scene.mesh[i+offset]);
              H.assert(Math.max(...xs)<=left||Math.min(...xs)>=right||Math.max(...ys)<=scene.mesh[pane.start+1]||
                Math.min(...ys)>=scene.mesh[pane.start+13],'Pełny front za szkłem');
            }
          }
        }
      }),
      H.makeTest('Rysunek','Podchwyt i frez','Front bez nakładanego uchwytu, frez w grubości płyty.',()=>{
        const S=FC.cabinetAppearanceSvg, M=FC.drawing3dScene;
        const upper={id:'grip',type:'wisząca',subType:'standardowa',width:60,height:72,depth:36,frontCount:1,
          openingSystem:'podchwyt',details:{kitchen:{topExtension:20,bottomExtension:15}}};
        const room={fronts:[{cabId:upper.id,width:59.6,height:75.5}],settings:{}};
        const svg=S.preview(upper,{room});
        H.assert(!svg.querySelector('[data-opening-system]'),'Podchwyt ma fałszywy uchwyt');
        const door=svg.querySelector('[data-cabinet-piece="door"]');
        H.assert(Number(door.getAttribute('y'))===-20&&Number(door.getAttribute('height'))===755,'Źle osadzony front wiszący');
        const model=cabinet=>M.sample({cabinet,appearance:{}}).mesh;
        const plain={...upper,openingSystem:'TIP-ON',details:{}};
        H.assert(model({...plain,openingSystem:'podchwyt'}).length===model(plain).length,'Podchwyt wystaje z frontu w 3D');
        const mill={...plain,type:'stojąca',depth:56,openingSystem:'korytkowy',details:{kitchen:{mill:true}}};
        const recessed=model(mill);
        H.assert(recessed.length>model({...mill,openingSystem:'TIP-ON'}).length&&
          recessed.every((v,i)=>Number.isFinite(v)&&(i%6!==2||v<=578.001)),'Frez musi mieścić się w grubości frontu');
      }),
      H.makeTest('Rysunek','Kuchnia w L','Wspólny narożnik, osie ściany, kierunek frontu i przyciąganie.',()=>{
        const G = FC.drawingGeometry, [a,b] = G.walls(drawing);
        const end = G.toPlan(a,a.length,0);
        H.assert(b.x===end.x && b.y===end.y && b.dx===0 && b.dy===1,'Ściany nie tworzą narożnika');
        const p=placements[0],d=G.size({width:80,depth:56,height:72},p.rotation);
        H.assert(d.span===560 && d.depth===800,'Obrót nie zamienił osi');
        const box=G.planBox(b,p,d), back=G.fromPlan(b,G.toPlan(b,p.along,p.inset));
        H.assert(box.right-box.left===800 && box.bottom-box.top===560 && back.along===650,'Niespójna geometria');
        const near={...p,along:1832,inset:9};
        const corner=G.snap(near,b,d,[],'corner',20);
        H.assert(corner.along===1840 && corner.inset===0,'Brak przyciągania do narożnika');
        H.assert(G.snap(near,b,d,[],'off',20)===near,'Tryb wyłączony zmienia położenie');
      }),
      H.makeTest('Rysunek','Walidacja zapisu','Powiązanie z pomieszczeniem i odmowa nieznanej szafki lub ściany.',()=>{
        FC.projectExportContract.validateDrawing(drawing,[{id:'cab1'}]);
        for(const patch of [{cabinetId:'other'},{wallId:999},{rotation:4}]){
          let refused = false;
          try{FC.projectExportContract.validateDrawing({...drawing,placements:[{...placements[0],...patch}]},[{id:'cab1'}]);}
          catch(error){refused = error.exportFailure===true;}
          H.assert(refused,'Nieprawidłowy rysunek został przyjęty');
        }
      }),
      H.makeTest('Rysunek','Lustrzany narożnik','Odbicie przekłada obrys i oba fronty, ale nie obraca szafki.',()=>{
        const G=FC.drawingGeometry,[wall]=G.walls(drawing);
        const cabinet={id:'L',type:'stojąca',subType:'narozna_l',width:100,depth:80,height:82,
          details:{gl:80,gp:55,st:100,sp:50}};
        const p={cabinetId:'L',wallId:1,along:0,inset:0,elevation:0,rotation:0};
        const dim=G.size(cabinet,0);
        const left=G.planShape(wall,p,dim), right=G.planShape(wall,{...p,mirrored:true},dim);
        H.assert(left.outline.length===6&&left.fronts.length===2,'Zgubiono schodek lub front narożnika');
        H.assert(left.outline.every(({x,y},i)=>x+right.outline[i].x===1000&&y===right.outline[i].y),'Odbicie nie zachowuje osi ściany');
        const narrow={left:700,top:650,right:800,bottom:750};
        H.assert(!left.boxes.some(box=>G.overlapBox(box,narrow))&&right.boxes.some(box=>G.overlapBox(box,narrow)),
          'Kolizja jest liczona dla pustego miejsca w narożniku');
        FC.projectExportContract.validateDrawing({version:1,walls,placements:[{...p,mirrored:true}]},[cabinet]);
      }),
      H.makeTest('Rysunek','Blendy i cokoły','Boczna od podłogi do sufitu, górne i cokoły według kolejnych szafek.',()=>{
        const M=FC.drawingSurfaces;
        const cabinets=['a','b','c'].map(id=>({id,type:'stojąca',width:60,height:82,depth:55}));
        const placements=cabinets.map(({id},i)=>({cabinetId:id,wallId:1,along:[0,600,1500][i],inset:0,elevation:0,rotation:0}));
        const room={cabinets,settings:{legHeight:10},drawing2d:{walls,placements}};
        const side=M.onWall('side-filler',2,room);
        const plinth=M.fit('plinth',room,cabinets.map(row=>row.id));
        const top=M.fit('top-filler',room,cabinets.map(row=>row.id));
        H.assert(side.elevation===0&&side.height===2500,'Stracono wysokość ściany blendy bocznej');
        H.assert(plinth.map(row=>row.length).join(',')==='1200,600'&&plinth.every(row=>row.elevation===0&&row.height===100),
          'Cokół nie respektuje szerokości korpusów albo poziomu podłogi');
        H.assert(plinth.every(row=>row.inset===550-70&&row.inset+row.depth===550-52),'Tył cokołu ma przylegać do nóżek, lico 52 mm od krawędzi');
        const scene={room,walls:FC.drawingGeometry.walls(room.drawing2d),items:[],obstacles:[],mode:'outline',zoom:100,
          surfaces:[{id:'p',kind:'plinth',sections:plinth}]};
        const face=wall=>FC.drawingCanvas.paint(document.createElement('div'),{...scene,wall})
          .querySelector('.drawing2d-surface-face');
        H.assert(face(scene.walls[0]).style.fillOpacity==='1'&&!face(null).style.fillOpacity,'Pełny cokół tylko na elewacji');
        const varied={...room,cabinets:cabinets.map(c=>c.id==='b'?{...c,depth:51}:c)};
        const split=M.fit('plinth',varied,cabinets.map(row=>row.id));
        H.assert(split.map(row=>row.inset).join(',')==='480,440,480','Złączono cokoły z różnych płaszczyzn');
        const manual=M.withOffsets('plinth',room,[{...plinth[0],inset:492,depth:16}]);
        const moved={...room,drawing2d:{walls,placements:placements.map(p=>({...p,inset:30}))}};
        const again=M.refit({kind:'plinth',sections:manual},moved);
        H.assert(again.sections[0].inset===522&&again.sections[0].depth===16,'Utracono ręczne odsunięcie lub grubość cokołu');
        H.assert(top.map(row=>row.length).join(',')==='1200,600'&&top.every(row=>row.elevation===820&&row.height===1780),
          'Blenda górna nie respektuje wymiarów biegu');
      }),
      H.makeTest('Rysunek','Blat i odcinki LED','Dobór szafek według ścian i położenia. Dopasowanie korpusów do przodu blatu.',()=>{
        const M=FC.drawingSurfaces, G=FC.drawingGeometry;
        const positions=[['high',1,1800,1500],['side',2,0,1400],['right',1,600,1400],['gap',1,2000,1400],['left',1,0,1400],['base',1,600,0]];
        const cabinets=positions.map(([id])=>({id,type:id==='base'?'stojąca':'wisząca',width:60,height:82,depth:id==='base'?55:35}));
        const placements=positions.map(([cabinetId,wallId,along,elevation])=>({cabinetId,wallId,along,elevation,inset:0,rotation:0}));
        const room={cabinets,settings:{legHeight:10},drawing2d:{version:1,walls,placements}};
        const ids=cabinets.slice(0,-1).map(cab=>cab.id);
        const sections=M.fit('led',room,ids,'horizontal');
        H.assert(JSON.stringify(sections.map(row=>[row.wallId,row.along,row.length]))==='[[1,0,1200],[1,1800,600],[1,2000,600],[2,0,600]]',
          'Sąsiednie szafki mają się łączyć, a przerwy, poziomy i ściany rozdzielać odcinki');
        const draft={kind:'led',source:'cabinet',ids,sections,plane:'horizontal'};
        const items=placements.map((p,index)=>({p,cabinet:cabinets[index],label:p.cabinetId}));
        const form=FC.drawingSurfaceControls.form(draft,{items,walls,room});
        H.assert([...form.querySelectorAll('[name=support]')].map(e=>e.value).join()==='left,base,right,high,gap,side','Zła kolejność szafek');
        H.assert(form.elements.profilePosition.value==='front'&&form.elements.cut0near.value==='18','Domyślny frez i naddatek');
        form.elements.workLed.checked=false;
        form.elements.cut0near.value='0';
        const updated=FC.drawingSurfaceControls.read(draft,room,new FormData(form));
        H.assert(!updated.work.lighting.enabled&&!updated.sections[0].cutAllowance,'Wyłączenie LED i cięcie na gotowo');
        const filler=FC.drawingSurfaceControls.create(room,1,'side-filler');
        const strip=FC.drawingSurfaceControls.form(filler,{items,walls,room});
        strip.elements.length0.value='18';
        strip.elements.length0.dispatchEvent(new Event('input',{bubbles:true}));
        strip.elements.lip0.value='-5';
        const row=FC.drawingSurfaceControls.read(filler,room,new FormData(strip)).sections[0];
        H.assert(row.stripDepth===100&&!row.baseDepth&&row.lip===-5,'Pasek 18 mm z cofniętym licem');
        H.assert(strip.elements.baseDepth0.disabled&&strip.elements.stripDepth0.min==='42','Parametry paska zamiast bazówki');
        const counter={kind:'countertop',frontClearanceMm:30,sections:M.fit('countertop',room,['base'])};
        const base=M.alignBodies(counter,room).find(row=>row.cabinetId==='base');
        H.assert(counter.sections[0].depth===600&&base.inset===20&&G.size(cabinets.at(-1),0,room).depth===550,'Korpus nie ma 30 mm do przodu blatu');
      }),
      H.makeTest('Rysunek','Różne wysokości pod blatem','Faktyczne górne krawędzie wyznaczają odcinki, także przy połączeniu narożnym.',()=>{
        const M=FC.drawingSurfaces;
        const support=(id,width,height)=>({id,type:'stojąca',width,height,depth:55});
        const place=(cabinetId,wallId,along)=>({cabinetId,wallId,along,inset:0,elevation:0,rotation:0});
        const corners=[{...walls[0],length:1800},walls[1]];
        const cabinets=[support('high',120,82),support('side',120,82),support('low',60,72)];
        const room={cabinets,settings:{bottomHeight:88,legHeight:10,counterThickness:3.8},
          drawing2d:{version:1,walls:corners,placements:[place('high',1,600),place('side',2,0),place('low',1,0)]}};
        const fitted=M.fit('countertop',room,cabinets.map(row=>row.id));
        const signature=sections=>JSON.stringify(sections.map(row=>[row.wallId,row.along,row.elevation,row.length]));
        H.assert(M.onWall('countertop',1,room).elevation===880&&signature(M.fit('countertop',room,['low']))==='[[1,0,720,600]]',
          'Sugerowana wysokość pomieszczenia przestawiła blat nad niższą szafką');
        H.assert(signature(fitted)==='[[1,0,720,600],[1,600,820,1200],[2,600,820,600]]','Blaty nie oparły się na właściwych szafkach');
        const surface={id:'step-counter',kind:'countertop',frontClearanceMm:30,sections:M.withOffsets('countertop',room,fitted),
          connections:{'1-2':{mode:'left',work:'workshop'}}};
        FC.projectExportContract.validateDrawing({...room.drawing2d,surfaces:[surface]},cabinets);
        const plan=FC.drawingCountertopJoints.resolve(surface,corners);
        H.assert(signature(plan.pieces)===signature(fitted)&&plan.joints.length===1&&plan.joints[0].configured,
          'Rozkrój zgubił jeden poziom lub utracił połączenie równych odcinków');
        const sameTop=FC.drawingCountertopJoints.resolve({...surface,connections:{'1-2':{mode:'miter',work:'workshop'}}},corners);
        H.assert(sameTop.joints.length===1&&sameTop.joints[0].mode==='miter','Brak połączenia skośnego na równych blatach');
        const differentTop=FC.drawingCountertopJoints.resolve({...surface,sections:surface.sections.map(row=>
          row.wallId===2?{...row,elevation:720}:row)},corners);
        H.assert(differentTop.pieces.length===3&&differentTop.joints.length===0,'Blaty na różnych poziomach dostały wcinkę');
        const raised={...surface,sections:surface.sections.map(row=>({...row,elevation:row.elevation+10,offsets:{...row.offsets,elevation:10}}))};
        H.assert(signature(M.refit(raised,room).sections)===signature(fitted),'Dopasowanie zachowało szczelinę nad podporami');
        const edited=FC.drawingSurfaceControls.edit(surface,room);
        const form=FC.drawingSurfaceControls.form(edited,{items:[],walls:corners,room});
        H.assert(form.elements.elevation0.readOnly&&Number(form.elements.elevation0.value)===720,'Formularz pozwala odsunąć blat od zaznaczonej podpory');
        H.assert(form.querySelector('button[type=submit]').classList.contains('drawing2d-primary'),'Domyślne zatwierdzenie uruchamia wyrównanie');
        const canvas=FC.drawingCanvas.paint(root.document.createElement('div'),{
          walls:FC.drawingGeometry.walls(room.drawing2d),items:[],obstacles:[],surfaces:[surface],mode:'outline',zoom:100
        });
        const seam=canvas.querySelector('[data-counter-joint]');
        FC.drawingEditorControls.setLayer(canvas,'countertop',false);
        H.assert(seam?.style.display==='none','Ukrycie blatów pozostawiło widoczny styk');
      }),
      H.makeTest('Rysunek','Fronty sprzętów','Grafika pokazuje rzeczywiste wymiary frontu, a sprzęt pod nim jest widoczny.',()=>{
        const base={width:60,height:82,depth:55,frontCount:1,type:'stojąca'};
        const room={settings:{legHeight:10}};
        const svg=cab=>FC.cabinetAppearanceSvg.preview({...base,...cab},{room});
        const hood=svg({type:'wisząca',subType:'okap',details:{hoodVariant:'z_szufladka',hoodDrawerHeightCm:4.5}});
        const under=svg({type:'wisząca',subType:'okap',details:{hoodVariant:'podszafkowa'}});
        const sink=svg({subType:'zlewowa',details:{sinkFront:'drzwi'}});
        const washer=svg({subType:'zmywarkowa'});
        const height=(image,kind)=>Number(image.querySelector(`[data-cabinet-piece="${kind}"]`)?.getAttribute('height'));
        H.assert(height(hood,'door')===775&&Math.abs(height(hood,'drawer')-45)<.01&&hood.querySelector('[data-appliance-ghost]'),'Błędny front lub szufladka okapu');
        H.assert(height(under,'door')===820&&under.querySelector('[data-appliance-ghost]'),'Okap podszafkowy zmienił front');
        H.assert(height(sink,'door')===720&&sink.querySelector('[data-appliance-ghost]'),'Zlew zmienił front');
        H.assert(height(washer,'appliance-front')===720&&!washer.querySelector('[data-cabinet-leg]'),'Zmywarka ma błędny front albo nóżki');
      }),
      H.makeTest('Rysunek','Przyciąganie w rzucie i na ścianie','Wierzchołki szafek oraz podłoga i sufit w widoku ściany.',()=>{
        const G=FC.drawingGeometry,[a,b]=G.walls(drawing);
        const d={span:500,depth:350,height:600}, other={span:600,depth:400,height:700};
        const makeNeighbor=(wall,along,inset,elevation)=>{
          const p={wallId:wall.id,along,inset,elevation};
          return {p,dimensions:other,box:G.planBox(wall,p,other)};
        };
        const p={wallId:1,along:1007,inset:653,elevation:120};
        const anchor=makeNeighbor(a,1500,260,100);
        const plan=G.snap(p,a,d,[anchor],'corner',20);
        H.assert(plan.along===1000&&plan.inset===660&&plan.elevation===120,'Narożniki na rzucie nie spotkały się');
        const across=G.snap({...p,along:2208,inset:1091},a,d,[makeNeighbor(b,500,100,100)],'corner',20);
        H.assert(across.along===2200&&across.inset===1100,'Narożnik szafki na drugiej ścianie nie został przeliczony');
        const side=G.snap({...p,along:993,elevation:807},a,d,[anchor],'corner',20,true);
        H.assert(side.along===1000&&side.elevation===800&&side.inset===p.inset,'Narożniki w widoku ściany nie spotkały się');
        for(const [entered,target] of [[7,0],[1993,2000]]){
          const near={...p,along:8,elevation:entered};
          const edge=G.snap(near,a,d,[anchor],'edge',20,true);
          H.assert(edge.along===0&&edge.elevation===target&&edge.inset===near.inset,'Krawędź ściany lub wysokość nie została dociągnięta');
          H.assert(G.snap(near,a,d,[anchor],'off',20,true)===near,'Tryb wyłączony zmienia położenie');
        }
        const far=G.snap({...p,inset:688},a,d,[anchor],'corner',20);
        H.assert(far.along===1007&&far.inset===688,'Narożnik przyciągnął tylko po jednej osi');
      }),
      H.makeTest('Rysunek','Nóżki na podłodze','Punkt odniesienia uwzględnia sposób podania wysokości i indywidualne nóżki.',()=>{
        const G=FC.drawingGeometry, [wall]=G.walls(drawing);
        const room={settings:{legHeight:10}}, cab={type:'stojąca',subType:'standardowa',width:60,height:72,depth:56,frontCount:2};
        for(const [details,expectedOffset,expectedLeg] of [[{},0,100],[{heightIncludesLegs:'0',legHeightCm:'18'},180,180]]){
          const cabinet={...cab,details};
          const dimensions=G.size(cabinet,0,room);
          const p={cabinetId:'base',wallId:wall.id,along:0,inset:0,rotation:0,elevation:G.elevation(room,cabinet)};
          H.assert(p.elevation===expectedOffset && G.bottom(p,dimensions)===0,'Dolna krawędź nowej szafki nie pokrywa się z podłogą');
          const near={...p,elevation:p.elevation+7};
          for(const mode of ['edge','corner']){
            const snapped=G.snap(near,wall,dimensions,[],mode,15,true);
            H.assert(snapped.elevation===expectedOffset,'Przyciąganie ustawiło korpus zamiast końca nóżek');
          }
          const preview=FC.cabinetAppearanceSvg.preview(cabinet,{room});
          const foot=preview.querySelector('[data-cabinet-leg]');
          H.assert(Number(foot.getAttribute('height'))===expectedLeg,'Inna wysokość nóżek w podglądzie');
          H.assert(Number(foot.getAttribute('y'))+expectedLeg===dimensions.height+expectedOffset,'Nóżki rysują się na innej wysokości');
        }
      }),
      H.makeTest('Rysunek','Przeszkody w kuchni w L','Rzut i wysokość odróżniają kolizję od styku i wolnego miejsca.',()=>{
        const G = FC.drawingGeometry, [a,b] = G.walls(drawing);
        const entries = [
          {id:'window-1',kind:'window',wallId:1,along:500,width:600,elevation:1000,height:600},
          {id:'door-1',kind:'door',wallId:1,along:1500,width:800,elevation:0,height:2100},
          {id:'radiator-1',kind:'radiator',wallId:2,along:200,width:600,elevation:100,height:500,depth:200}
        ];
        const obstacles = G.obstacles({...drawing,obstacles:entries},[a,b]);
        const item = (cabinetId,wall,along,inset,elevation,span=500)=>{
          const p={cabinetId,wallId:wall.id,along,inset,elevation};
          const dimensions={span,depth:430,height:700};
          return {p,wall,dimensions,label:cabinetId,box:G.planBox(wall,p,dimensions)};
        };
        const risks = G.warnings([
          item('upper',a,600,0,1000),item('doorway',a,1700,0,100),item('corner',a,2900,210,100,300)
        ],obstacles);
        H.assert(risks.get('upper')?.some(s=>s.includes('okno')) && risks.has('window-1'),'Brak ostrzeżenia o oknie');
        H.assert(risks.has('doorway') && risks.has('door-1'),'Brak ostrzeżenia o futrynie');
        H.assert(risks.has('corner') && risks.has('radiator-1'),'Brak kolizji z kaloryferem przez narożnik');
        for(const clear of [item('below',a,600,0,300),item('away',a,1700,1,100),
          item('edge',b,200,200,100),item('above',b,210,0,600)]){
          H.assert(!G.warnings([clear],obstacles).has(clear.p.cabinetId),'Fałszywa kolizja dla '+clear.label);
        }
      }),
    ]);
  }
  FC.rysunekDevTests = {runAll};
})(window);
