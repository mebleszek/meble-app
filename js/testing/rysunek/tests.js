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
          H.assert(list.querySelector('svg [data-cabinet="cab1"]'),'Brak tej samej szafki');
          H.assert(JSON.stringify(root.projectData)===before,'Render zmienił dane');
        }finally{root.projectData=previous;}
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
