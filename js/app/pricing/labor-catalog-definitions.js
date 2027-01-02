// js/app/pricing/labor-catalog-definitions.js
// Stałe i domyślne definicje robocizny używane przez uniwersalny katalog robocizny.
(function(){
  'use strict';
  window.FC = window.FC || {};

  const RATE_TYPES = [
    { key:'workshop', label:'Warsztatowa', system:true, price:150 },
    { key:'assembly', label:'Montażowa', system:true, price:250 },
    { key:'specialist', label:'Specjalistyczna', system:true, price:300 },
    { key:'specialist_cutting', label:'Rozkrój we własnym warsztacie', system:true, price:300 },
    { key:'helper', label:'Pomocnika', system:true, price:80 },
  ];

  // usage zostaje w modelu wyłącznie jako kompatybilność wsteczna.
  // Nowe czynności są traktowane jako jedna wspólna pula: można je dodać ręcznie w WYCENIE albo przypiąć do szafki.
  const USAGE_TYPES = [
    { key:'universal', label:'Czynność uniwersalna' },
    { key:'manual', label:'Ręcznie w WYCENIE' },
    { key:'cabinet', label:'Szafka — dodatki' },
    { key:'room', label:'Pomieszczenie' },
    { key:'project', label:'Projekt' },
  ];

  const QUANTITY_MODES = [
    { key:'none', label:'Bez ilości' },
    { key:'linear', label:'Liniowo: czas × ilość' },
    { key:'tiers', label:'Pakiety/progi ilościowe' },
    { key:'startStep', label:'Start + kolejne sztuki' },
  ];

  const PRICING_MODES = [
    { key:'fixed', label:'Kwota stała' },
    { key:'perUnit', label:'Cena za ilość' },
    { key:'startPlusUnit', label:'Kwota startowa + cena za ilość' },
    { key:'time', label:'Czas × stawka godzinowa' },
    { key:'timeTiers', label:'Progi czasu' },
    { key:'timeStartStep', label:'Czas startowy + kolejne sztuki' },
    { key:'advanced', label:'Zaawansowane' },
  ];

  const DEFAULT_HOURLY_RATES = [
    { id:'labor_rate_workshop', category:'Stawki godzinowe', name:'Stawka warsztatowa', price:150, rateKey:'workshop', rateCode:'workshop', rateType:'workshop', usage:'universal', active:true, systemRate:true, nonDeletable:true, starterPrice:true, note:'Systemowa stawka godzinowa — można zmienić nazwę przyjazną i kwotę, ale nie usuwać ani zmieniać kodu technicznego.' },
    { id:'labor_rate_assembly', category:'Stawki godzinowe', name:'Stawka montażowa', price:250, rateKey:'assembly', rateCode:'assembly', rateType:'assembly', usage:'universal', active:true, systemRate:true, nonDeletable:true, starterPrice:true, note:'Systemowa stawka godzinowa — można zmienić nazwę przyjazną i kwotę, ale nie usuwać ani zmieniać kodu technicznego.' },
    { id:'labor_rate_specialist', category:'Stawki godzinowe', name:'Stawka specjalistyczna', price:300, rateKey:'specialist', rateCode:'specialist', rateType:'specialist', usage:'universal', active:true, systemRate:true, nonDeletable:true, starterPrice:true, note:'Systemowa stawka godzinowa — można zmienić nazwę przyjazną i kwotę, ale nie usuwać ani zmieniać kodu technicznego.' },
    { id:'labor_rate_specialist_cutting', category:'Stawki godzinowe', name:'Rozkrój we własnym warsztacie', price:300, rateKey:'specialist_cutting', rateCode:'specialist_cutting', rateType:'specialist_cutting', usage:'universal', active:true, systemRate:true, nonDeletable:true, starterPrice:true, note:'Stawka brutto za godzinę ekipy rozkroju. Domyślnie dwie osoby.' },
    { id:'labor_rate_helper', category:'Stawki godzinowe', name:'Stawka pomocnika', price:80, rateKey:'helper', rateCode:'helper', rateType:'helper', usage:'universal', active:true, systemRate:true, nonDeletable:true, starterPrice:true, note:'Systemowa stawka godzinowa — można zmienić nazwę przyjazną i kwotę, ale nie usuwać ani zmieniać kodu technicznego.' },
  ];

  const DEFAULT_LABOR_DEFINITIONS = [
    { id:'labor_body_h090', category:'Korpusy', name:'Skręcenie korpusu do 90 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.body_height_mm', operator:'range', min:null, max:900 }], timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'60 min do 90 cm korpusu bez nóżek/cokołu: dokumentacja, znalezienie i przeniesienie formatek, instruktaż, standardowe nawiercenia konstrukcyjne, złożenie/skręcenie i zamontowanie pleców HDF lub 18 mm. Nie doliczać tych samych prac ponownie.' },
    { id:'labor_body_h150', category:'Korpusy', name:'Skręcenie korpusu do 150 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.body_height_mm', operator:'range', min:901, max:1500 }], timeBlockHours:1, quantityMode:'linear', volumeTimeMode:'perM3', volumeTimePerM3:0.25, active:true, internalOnly:true, starterPrice:true, note:'Baza 60 min + gabarytoczas 0.25 h/m³ liczony z cabinet.body_volume_m3.' },
    { id:'labor_body_h210', category:'Korpusy', name:'Skręcenie korpusu do 210 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.body_height_mm', operator:'range', min:1501, max:2100 }], timeBlockHours:1, quantityMode:'linear', volumeTimeMode:'perM3', volumeTimePerM3:1, active:true, internalOnly:true, starterPrice:true, note:'Baza 60 min + gabarytoczas 1.00 h/m³ liczony z cabinet.body_volume_m3.' },
    { id:'labor_body_h230', category:'Korpusy', name:'Skręcenie korpusu do 230 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.body_height_mm', operator:'range', min:2101, max:2300 }], timeBlockHours:1, quantityMode:'linear', volumeTimeMode:'perM3', volumeTimePerM3:1.25, active:true, internalOnly:true, starterPrice:true, note:'Baza 60 min + gabarytoczas 1.25 h/m³ liczony z cabinet.body_volume_m3.' },
    { id:'labor_body_h999', category:'Korpusy', name:'Skręcenie korpusu powyżej 230 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.body_height_mm', operator:'range', min:2301, max:null }], timeBlockHours:1, quantityMode:'linear', volumeTimeMode:'perM3', volumeTimePerM3:1.5, active:true, internalOnly:true, starterPrice:true, note:'Baza 60 min + gabarytoczas 1.50 h/m³ liczony z cabinet.body_volume_m3.' },
    { id:'labor_body_width_090', category:'Korpusy', name:'Dopłata skręcanie — szerokość 701–900', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.width_mm', operator:'range', min:701, max:900 }], timeBlockHours:0.0833333333, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Dopłata za szerszy korpus: trudniejsze obracanie i dostęp do krawędzi.' },
    { id:'labor_body_width_110', category:'Korpusy', name:'Dopłata skręcanie — szerokość 901–1100', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.width_mm', operator:'range', min:901, max:1100 }], timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Dopłata za szerszy korpus: trudniejsze obracanie i dostęp do krawędzi.' },
    { id:'labor_body_width_130', category:'Korpusy', name:'Dopłata skręcanie — szerokość 1101–1300', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.width_mm', operator:'range', min:1101, max:1300 }], timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Dopłata za szeroki korpus zajmujący stół i utrudniający dojście.' },
    { id:'labor_body_width_999', category:'Korpusy', name:'Dopłata skręcanie — szerokość powyżej 130 cm', price:0, usage:'universal', rateType:'workshop', quantitySource:'cabinet.count', conditions:[{ source:'cabinet.width_mm', operator:'range', min:1301, max:null }], timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Dopłata za bardzo szeroki korpus — kontrola praktyczna po testach produkcji.' },
    { id:'labor_loose_shelves', category:'Elementy szafki', name:'Półki luźne — pakiet', price:0, usage:'universal', rateType:'workshop', quantitySource:'shelf.count', quantityMode:'tiers', quantityTiers:[{ min:1, max:2, hours:0.25 },{ min:3, max:5, hours:0.5 },{ min:6, max:10, hours:1 }], active:true, internalOnly:true, starterPrice:true, note:'Cena startowa — pakiety godzin do sprawdzenia.' },
    { id:'labor_mount_front', category:'Elementy szafki', name:'Montaż frontu / drzwi', price:0, usage:'universal', rateType:'workshop', quantitySource:'front.count', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Do ręcznego przypięcia przy szafce do czasu pełnego automatu frontów.' },
    { id:'labor_mount_hinge', category:'Elementy szafki', name:'Montaż zawiasu', price:0, usage:'universal', rateType:'workshop', quantitySource:'hinge.count', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Ilość odpowiada zawiasom.' },
    { id:'labor_adjust_front', category:'Elementy szafki', name:'Regulacja frontu', price:0, usage:'universal', rateType:'workshop', quantitySource:'hinge.count', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Osobna od ceny gotowego frontu.' },
    { id:'labor_mount_drawer', category:'Elementy szafki', name:'Montaż szuflady / prowadnic', price:0, usage:'universal', rateType:'workshop', quantitySource:'drawer.count', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Do ręcznego przypięcia lub przyszłego automatu szuflad.' },
    { id:'labor_mount_lift', category:'Elementy szafki', name:'Montaż podnośnika', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa.' },
    { id:'labor_mount_cargo', category:'Elementy szafki', name:'Montaż cargo', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa.' },
    { id:'labor_mount_panel', category:'Robocizna dodatkowa', name:'Montaż blendy / panelu', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Robocizna blend/paneli ma trafiać do osobnego działu, nie do skręcenia korpusu.' },
    { id:'labor_mount_plinth', category:'Robocizna dodatkowa', name:'Montaż cokołu', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Cena startowa. Ilość docelowo w mb.' },
    { id:'dishwasher_mount', category:'Montaż AGD', name:'Montaż zmywarki do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.dishwasher.count', timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: dishwasher_mount.' },
    { id:'fridge_mount', category:'Montaż AGD', name:'Montaż lodówki do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.fridge.count', timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: fridge_mount.' },
    { id:'oven_mount', category:'Montaż AGD', name:'Montaż piekarnika do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.oven.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: oven_mount.' },
    { id:'hob_mount', category:'Montaż AGD', name:'Montaż płyty indukcyjnej / ceramicznej', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.hob.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: hob_mount.' },
    { id:'hood_under_cabinet_mount', category:'Montaż AGD', name:'Montaż okapu podszafkowego / teleskopowego', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.hood_under_cabinet.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: hood_under_cabinet_mount.' },
    { id:'hood_chimney_mount', category:'Montaż AGD', name:'Montaż okapu kominowego / wyspowego', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.hood_chimney.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: hood_chimney_mount.' },
    { id:'microwave_mount', category:'Montaż AGD', name:'Montaż mikrofali do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.microwave.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: microwave_mount.' },
    { id:'washer_mount', category:'Montaż AGD', name:'Montaż pralki do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.washer.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: washer_mount.' },
    { id:'dryer_mount', category:'Montaż AGD', name:'Montaż suszarki do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.dryer.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: dryer_mount.' },
    { id:'coffee_machine_mount', category:'Montaż AGD', name:'Montaż ekspresu do zabudowy', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.coffee_machine.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: coffee_machine_mount.' },
    { id:'warming_drawer_mount', category:'Montaż AGD', name:'Montaż podgrzewacza szufladowego', price:0, usage:'universal', rateType:'assembly', quantitySource:'appliance.warming_drawer.count', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Osobny automat AGD. Kod techniczny stały: warming_drawer_mount.' },
    { id:'labor_carrying_cabinet', category:'Transport i logistyka', name:'Wnoszenie korpusu / elementów', price:0, usage:'universal', rateType:'assembly', minimumLevels:1, liftLevels:2, quantitySource:'carrying.floor_units', pricingMode:'timeStartStep', quantityMode:'startStep', startHours:0.25, startQty:1, stepEveryQty:1, stepHours:0.0833333333, active:true, internalOnly:true, starterPrice:true, note:'15 min za pierwszy poziom + 5 min za każdy następny. Jedna szafka, również rozkręcona, jest jedną jednostką wnoszenia. Stawka montażowa obejmuje dwie osoby. Duże fronty wymagające osobnego transportu liczone oddzielnie.' },
    { id:'labor_carrying_disassembly', category:'Transport i logistyka', name:'Rozkręcenie i ponowne skręcenie korpusu', price:0, usage:'universal', rateType:'assembly', quantitySource:'carrying.requires_disassembly', disassemblyWeightKg:45, timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true, starterPrice:true, note:'Rozkręcenie i ponowne skręcenie: łącznie 60 min ponad wnoszenie jednej szafki. Wymagane po przekroczeniu ustawionego progu masy, gdy korpus nie mieści się do windy.' },
    { id:'project_design_concept', category:'Projekt', name:'Projektowanie od podstaw i kontrola', price:0, usage:'universal', rateType:'specialist', quantitySource:'cabinet.design_count', timeBlockHours:5/60, quantityMode:'linear', pricingMode:'time', active:true, internalOnly:true, starterPrice:true, note:'Za rzeczywisty korpus po wybraniu projektowania od podstaw w parametrach pomieszczenia. Dokumentacja technologiczna liczona osobno.' },
    { id:'project_design_adaptation', category:'Projekt', name:'Adaptacja i kontrola projektu klienta', price:0, usage:'universal', rateType:'specialist', quantitySource:'cabinet.adaptation_count', timeBlockHours:1/60, quantityMode:'linear', pricingMode:'time', active:true, internalOnly:true, starterPrice:true, note:'Za rzeczywisty korpus po wybraniu adaptacji w parametrach pomieszczenia. Dokumentacja technologiczna liczona osobno.' },
    { id:'project_design_parts', category:'Projekt', name:'Projekt techniczny — formatki', price:0, usage:'universal', rateType:'specialist', quantitySource:'cabinet.part_count', timeBlockHours:0.0166666667, quantityMode:'linear', pricingMode:'time', active:true, internalOnly:true, starterPrice:true, note:'Projekt techniczny liczony od liczby formatek szafki. 1 min × stawka specjalistyczna 300 zł/h daje około 5 zł za formatkę.' },
    { id:'project_design_unusual', category:'Projekt', name:'Projekt techniczny — nietypowa szafka', price:0, usage:'universal', rateType:'specialist', quantitySource:'cabinet.unusual_project_count', timeBlockHours:0.25, quantityMode:'linear', pricingMode:'advanced', volumeTimeMode:'perM3', volumeTimePerM3:1, volumePricePerM3:0, active:true, internalOnly:true, starterPrice:true, note:'Dopłata projektowa dla szafki z ptaszkiem Nietypowy projekt: 15 min + gabarytoczas 1 h/m³.' },
    { id:'transport_distance_km', unitPriceSource:'fuel', category:'Transport', name:'Transport do klienta', price:0, usage:'project', rateType:'assembly', quantitySource:'transport.distance_km', quantityMode:'linear', pricingMode:'startPlusUnit', startPrice:0, includedQty:0, active:true, internalOnly:false, starterPrice:true, note:'Kwota startowa + cena za 1 km. Ilość kilometrów wynika z Inwestora i ustawień firmy w trybiku.' },
    { id:'transport_travel_time', category:'Transport', name:'Czas dojazdu', price:0, usage:'project', rateType:'assembly', quantitySource:'transport.duration_hours', quantityMode:'linear', pricingMode:'time', timeBlockHours:1, active:true, internalOnly:true, starterPrice:true, note:'Czas dojazdu z Inwestora liczony stawką montażową. Nie używa kilometrów — kilometry zostają w pozycji Transport do klienta.' },
    { id:'labor_hole_fi60', category:'Usługi przy szafce', name:'Otwór fi 60', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.25, quantityMode:'linear', active:true, internalOnly:true },
    { id:'labor_pipe_cutout', category:'Usługi przy szafce', name:'Wcięcie na rury', price:0, usage:'universal', rateType:'workshop', timeBlockHours:0.5, quantityMode:'linear', active:true, internalOnly:true },
    { id:'labor_pipe_boxing', category:'Usługi przy szafce', name:'Zabudowa rur', price:0, usage:'universal', rateType:'workshop', timeBlockHours:1, quantityMode:'linear', active:true, internalOnly:true },
    { id:'labor_vertical_partition_long', category:'Elementy szafki', name:'Przegroda pionowa długa', price:0, usage:'universal', rateType:'workshop', pricingMode:'time', timeBlockHours:37.5/60, customTime:true, quantityMode:'linear', active:true, internalOnly:true },
  ];


  // 2026-10-23: definitions use the existing editable time/start/step model.
  const LABOR_REPLACEMENTS = {
    labor_mount_front:['labor_door_trial'],
    labor_mount_hinge:['labor_hinge_fastening'],
    labor_adjust_front:['labor_door_adjust'],
    labor_loose_shelves:['labor_shelves_adjustable','labor_shelves_fixed']
  };
  function operation(id, name, source, minutes, options){
    return Object.assign({id,category:'Elementy szafki',name,price:0,usage:'universal',rateType:'workshop',quantitySource:source,
      pricingMode:'time',quantityMode:'linear',timeBlockHours:minutes/60,active:true,internalOnly:true,starterPrice:true},options || {});
  }
  function prepared(id, name, source, options){
    return operation(id,name,source,0,Object.assign({pricingMode:'timeStartStep',quantityMode:'startStep',startHours:5/60,startQty:0,stepEveryQty:1,stepHours:1/60},options || {}));
  }
  DEFAULT_LABOR_DEFINITIONS.push(
    operation('labor_channel_install','Montaż korytka','opening.channel_count',30,{rateType:'assembly',note:'30 min na każde korytko, zgodnie z decyzją właściciela 23.11.2026.'}),
    operation('labor_channel_workshop','Przygotowanie korytka w warsztacie','opening.channel_count',5,{note:'Dodatkowe 5 min warsztatowych na każde korytko.'}),
    operation('labor_handle_layout','Rozmierzanie i nawierty uchwytu','opening.handle_count',5,{rateType:'assembly',note:'5 min montażowych na rzeczywisty uchwyt klienta albo HEXA. Bez TIP-ON, podchwytu i korytka.'}),
    operation('labor_handle_install','Przykręcenie uchwytu','opening.handle_count',1,{rateType:'assembly',note:'Decyzja 23.11.2026: 1 min montażowa na uchwyt, niezależnie od liczby śrub.'}),
    prepared('labor_legs_install','Montaż nóżek','leg.count',{note:'5 min przygotowania na korpus + 1 min/nóżkę. Zero nóżek = zero pracy. Poziomowanie poza zakresem.'}),
    prepared('labor_hangers_install','Montaż zawieszek','hanger.count',{note:'5 min przygotowania na korpus + 1 min/zawieszkę. Ilość wspólna z MATERIAŁEM.'}),
    prepared('labor_hdf_cutouts','Wycięcia HDF i podcięcia boków','hdf.cutout_count',{note:'Jedno przygotowanie 5 min + 1 min/otwór HDF + 1 min/podcięcie boku. Standard HDF: 2 + 2 = 9 min.'}),
    prepared('labor_nuts_workshop','NUT-y we własnym warsztacie','nut.workshop_count',{note:'5 min przygotowania piły i przeniesienia elementów + 1 min/kompletny NUT. Bez równoległej usługi zewnętrznej.'}),
    prepared('labor_shelves_adjustable','Półki regulowane — wiercenie','shelf.adjustable_count',{startHours:15/60,startQty:2,stepEveryQty:3,stepHours:15/60,note:'12 otworów/półkę (wysokość oraz ±3 cm). 15 min za pierwsze 1–2 + 15 min/rozpoczęte 3 kolejne; z przygotowaniem, rozmierzaniem i szablonem.'}),
    prepared('labor_shelves_fixed','Półki nieregulowane — wiercenie','shelf.fixed_count',{startHours:15/60,startQty:5,stepEveryQty:7,stepHours:15/60,note:'Półka na podpórkach, jedna wysokość, 4 otwory/półkę. 15 min za pierwsze 1–5 + 15 min/rozpoczęte 7 kolejne; z przygotowaniem, rozmierzaniem i szablonem.'}),
    prepared('labor_shelves_place','Osadzenie półek u klienta','shelf.count',{rateType:'assembly',note:'5 min przygotowania na korpus + 1 min/półkę. Oba rodzaje półek; na warsztacie półek nie wkładamy.'}),
    prepared('labor_hinge_drill','Wiercenie puszek zawiasowych','hinge.drill_count',{note:'5 min przygotowania raz na korpus + 1 min/puszkę. Dodatkowe rozmierzanie per front w osobnej pozycji. Gotowe nawierty: 0.'}),
    operation('labor_hinge_layout','Rozmierzanie trzeciego i kolejnych zawiasów','hinge.extra_drill_count',5,{note:'5 min za trzeci i każdy kolejny zawias konkretnego frontu. Sumowanie TIP-ON według oryginalnego frontu. Gotowe nawierty: 0.'}),
    prepared('labor_hinge_fastening','Przykręcanie zawiasów i prowadników','hinge.fitting_count',{note:'Wspólne 5 min przygotowania + 1 min/zawias + 1 min/prowadnik. Jeden komplet materiałowy, dwie fizyczne operacje.'}),
    operation('labor_door_trial','Pierwsze założenie drzwi na warsztacie','hinge.door_hinge_count',1,{note:'1 min/zawias drzwiowy. Bez przygotowania i regulacji; bez szuflad i podnośników.'}),
    operation('labor_door_pack','Zdjęcie, pakowanie i odłożenie drzwi','hinge.door_count',5,{note:'5 min/front drzwiowy: wypięcie, zdjęcie, zabezpieczenie, pakowanie, przeniesienie i odłożenie. Bez dodatkowej opłaty za zdjęcie/pakowanie i bez załadunku.'}),
    operation('labor_door_rehang','Rozpakowanie i założenie drzwi u klienta','hinge.door_cycle_count',1,{rateType:'assembly',note:'1 min/front + 1 min/zawias. Bez końcowej regulacji.'}),
    operation('labor_door_adjust','Końcowa regulacja drzwi u klienta','hinge.door_cycle_count',1,{rateType:'assembly',note:'1 min/front + 1 min/zawias według aktualnej stawki montażowej.'})
  );

  // 27.10 PDF, with the owner's later corpus-level connection/adjustment rules.
  // Separate IDs preserve historical/manual norms; the replacement map only
  // suppresses old automation when its new definitions are present.
  const PDF_OPERATION_IDS = [];
  function pdf(id,name,source,minutes,rate='workshop',options={}){
    const row=operation('pdf_'+id,name,source,minutes,Object.assign({rateType:rate,category:source.startsWith('labor.agd.')?'Montaż AGD':'Elementy szafki'},options));
    DEFAULT_LABOR_DEFINITIONS.push(row);PDF_OPERATION_IDS.push(row.id);return row.id;
  }
  function pdfStart(id,name,source,start,step,rate='workshop'){
    return pdf(id,name,source,0,rate,{pricingMode:'timeStartStep',quantityMode:'startStep',startHours:start/60,startQty:0,stepEveryQty:1,stepHours:step/60});
  }
  pdfStart('door_adjust','Końcowa regulacja drzwi u klienta','hinge.door_hinge_count',1,1,'assembly');
  LABOR_REPLACEMENTS.labor_door_adjust=['pdf_door_adjust'];
  LABOR_REPLACEMENTS.labor_adjust_front=['pdf_door_adjust'];
  pdf('site_join','Łączenie korpusów u klienta','labor.site.cabinet',5,'assembly',{note:'Raz na każdą szafkę, także stojącą osobno. Bez ustalania sąsiedztwa z RYSUNKU.'});
  pdf('standing_place','Rozfoliowanie i wstawienie stojącej szafki','labor.site.standing',5,'assembly');
  pdf('standing_level_initial','Wstępne poziomowanie stojącej na nóżkach','labor.site.standing_level',15,'assembly');
  pdfStart('standing_level_final','Końcowe poziomowanie stojącej na nóżkach','labor.site.legs',5,1,'assembly');
  pdf('hanging_rail_prepare','Przygotowanie i wyznaczenie szyny','labor.site.hanging_hdf',5,'assembly');
  pdf('hanging_rail_fix','Mocowanie szyny — kołek','labor.site.rail_anchors',1,'assembly');
  pdf('hanging_place','Rozfoliowanie i zawieszenie szafki HDF','labor.site.hanging_hdf',5,'assembly');
  pdf('hanging_level_start','Poziomowanie wiszącej na zawieszkach — przygotowanie','labor.site.hanging_level',5,'assembly');
  pdf('hanging_adjust','Regulacja zawieszek','labor.site.hangers',1,'assembly');
  pdf('solid_back_place','Rozfoliowanie i ustawienie wiszącej z plecami 18 mm','labor.site.hanging_18',5,'assembly');
  pdf('solid_back_prepare','Rozmierzenie punktów mocowania pleców 18 mm','labor.site.hanging_18',5,'assembly');
  pdf('solid_back_fix','Mocowanie wiszącej z plecami 18 mm','labor.site.wall_points',5,'assembly');
  const drawerIds=[];
  const drawer=(...args)=>drawerIds.push(pdf(...args));
  drawer('drawer_prepare','Przygotowanie elementów szuflad','labor.drawer.batch',15);
  drawer('drawer_front_prepare','Znalezienie i rozłożenie frontów meblowych','labor.drawer.external_batch',15);
  drawer('drawer_wrap','Foliowanie gotowej szafki z szufladami','labor.drawer.batch',5);
  drawer('drawer_template','Przymiar i dokumentacja szuflad systemowych','labor.drawer.system_batch',5);
  drawer('drawer_system_assemble','Złożenie szuflady systemowej','labor.drawer.system_external',5);
  drawer('drawer_corpus_runners','Przykręcenie prowadnic do korpusu','labor.drawer.runners',5);
  drawer('drawer_front_catches','Odbicie i przykręcenie zaczepów frontu','labor.drawer.front_catches',1);
  drawer('drawer_system_fit','Wpięcie i regulacja szuflady systemowej z frontem','labor.drawer.system_external',5);
  drawer('drawer_box_assemble','Złożenie skrzynki szuflady z gotowych formatek','labor.drawer.box',15);
  drawer('drawer_box_front_ball','Rozmierzanie frontu szuflady kulkowej lub rolkowej','labor.drawer.box_ball_external',15);
  drawer('drawer_box_front_ball_fix','Przykręcenie frontu szuflady kulkowej lub rolkowej','labor.drawer.box_ball_external',5);
  drawer('drawer_box_front_under','Front meblowy szuflady dolnego montażu','labor.drawer.box_under_external',15);
  drawer('drawer_box_runners','Przykręcenie prowadnic na skrzynce','labor.drawer.box_runners',5);
  drawer('drawer_under_catches','Montaż sprzęgieł dolnego montażu','labor.drawer.under_catches',1);
  drawer('drawer_under_holes','Tylne nawierty pod bolce','labor.drawer.under_holes',1);
  drawer('drawer_under_prepare','Przygotowanie szablonu i wiertła tylnych nawiertów','labor.drawer.under_batch',5);
  drawer('drawer_inner_cut_prepare','Przygotowanie cięcia frontów wewnętrznych producenta','labor.drawer.inner_system_batch',5);
  drawer('drawer_inner_cut','Docięcie frontu wewnętrznego producenta','labor.drawer.system_inner',1);
  drawer('drawer_inner_assemble','Złożenie szuflady systemowej z frontem wewnętrznym','labor.drawer.system_inner',15);
  drawer('drawer_inner_box_front','Montaż wewnętrznego frontu skrzynkowego','labor.drawer.box_inner',5);
  drawer('drawer_inner_fit','Wpięcie i sprawdzenie szuflady wewnętrznej','labor.drawer.inner',1);
  pdf('drawer_site_adjust','Doregulowanie szuflady u klienta','drawer.count',5,'assembly');
  LABOR_REPLACEMENTS.labor_mount_drawer=drawerIds;
  // No automatic work from planned drawing sources, uncertain profiles or
  // provisional norms. Confirmed manual work uses the current quantity editor.
  pdf('wall_fix','Dodatkowe mocowanie stojącej do ściany','',15,'assembly',{note:'Ilość = liczba faktycznych punktów. Bez dodatkowego startu.'});
  // Base automats retain their IDs and any user edits. These operations are additive.
  const fridgeUnpack=pdf('fridge_unpack','Rozpakowanie lodówki','labor.agd.fridge_unpack',15,'assembly');
  const hoodUnpack=pdf('hood_unpack','Rozpakowanie okapu','labor.agd.hood',5,'assembly');
  const APPLIANCE_EXTRAS={
    pdf_fridge_free_mount:[fridgeUnpack],
    fridge_mount:[fridgeUnpack,pdf('fridge_front_mount','Mocowanie frontu bezpośrednio do lodówki nożycowej','labor.agd.fridge_fronts',30,'assembly')],
    hood_under_cabinet_mount:[hoodUnpack,pdf('hood_drawer_adjust','Regulacja szufladki okapu wysuwanego','labor.agd.hood_drawer',15,'assembly')],
    hood_chimney_mount:[hoodUnpack],
    hob_mount:[pdf('hob_unpack','Rozpakowanie płyty indukcyjnej / ceramicznej','labor.agd.hob',5,'assembly')]
  };
  pdf('fridge_free_mount','Ustawienie lodówki wolnostojącej','labor.agd.fridge_free',15,'assembly');
  const dishwasher=[
    pdf('dishwasher_unpack','Rozpakowanie zmywarki','labor.agd.dishwasher',15,'assembly'),
    pdf('dishwasher_place','Wstawienie zmywarki','labor.agd.dishwasher',30,'assembly'),
    pdf('dishwasher_front_prepare','Przygotowanie montażu frontu zmywarki','labor.agd.dishwasher_fronts',15,'assembly'),
    pdf('dishwasher_front_mount','Montaż frontu zmywarki','labor.agd.dishwasher_fronts',30,'assembly')
  ];
  LABOR_REPLACEMENTS.dishwasher_mount=dishwasher;
  LABOR_REPLACEMENTS.oven_mount=[pdf('oven_prepare','Przygotowanie montażu piekarnika','labor.agd.oven',15,'assembly'),pdf('oven_mount','Montaż piekarnika','labor.agd.oven',15,'assembly')];
  LABOR_REPLACEMENTS.microwave_mount=[pdf('microwave_prepare','Przygotowanie montażu mikrofali','labor.agd.microwave',5,'assembly'),pdf('microwave_mount','Montaż mikrofali','labor.agd.microwave',30,'assembly')];
  pdf('handle_agreement','Ustalenia uchwytów z klientem — raz na zlecenie','',30,'assembly',{note:'Ręcznie raz dla całego zlecenia z uchwytami, nie na pomieszczenie ani szafkę.'});
  pdf('handle_drill','Rozmierzanie i nawierty uchwytu','',5,'assembly',{note:'Ilość oznacza uchwyty, nie otwory. Bez zgadywania liczby z RYSUNKU.'});
  pdf('handle_screw','Przykręcenie śruby uchwytu','',1,'assembly',{note:'Ilość oznacza rzeczywistą liczbę śrub. 20 uchwytów dwuśrubowych: 30 + 20×5 + 40×1 = 170 min.'});
  LABOR_REPLACEMENTS.pdf_handle_drill=['labor_handle_layout'];
  LABOR_REPLACEMENTS.pdf_handle_screw=['labor_handle_install'];
  pdf('tipon_drill','Nawiert pod TIP-ON','opening.tipon_count',5,'workshop');
  pdf('tipon_insert','Rozpakowanie i wetknięcie TIP-ON','opening.tipon_count',1,'workshop');
  pdf('tipon_plate','Przykręcenie blaszki TIP-ON do frontu','opening.tipon_count',1,'assembly');
  pdf('hood_corpus_adapt','Dostosowanie korpusu do okapu','labor.workshop.hood',60,'workshop',{note:'Dodatkowe 60 min ponad zwykły korpus. Przygotowanie 30 min jest oddzielne: standardowy korpus 60 + 60 + 30 = 150 min.'});
  pdf('hood_prepare','Przygotowanie zabudowy okapu','labor.workshop.hood',30,'workshop');
  // Cargo quantities without central technical requirements stay manual.
  // Lift counts below come from the existing AVENTOS selector, never a fixed pair.
  pdf('cargo_runner','Montaż prowadnicy wąskiego cargo','',5,'workshop');
  pdf('cargo_catch','Montaż zaczepu frontu cargo','',1,'workshop');
  pdf('cargo_fit','Wpięcie i regulacja wąskiego cargo z frontem','',5,'workshop',{note:'Przykład dwóch prowadnic i dwóch zaczepów: 2×5 + 2×1 + 5 = 17 min. Przygotowania według faktycznie wykonywanych operacji, bez ich podwajania.'});
  for(const [id,name]of [['corner','Magic Corner'],['kidney','Nerka'],['carousel','Karuzela']])pdf('cargo_'+id,'Kompletny montaż — '+name,'',60,'workshop',{note:'Komplet z przygotowaniem, rozmierzeniem i regulacją; nie doliczać ich drugi raz.'});
  pdf('cargo_tall_prepare','Przygotowanie wysokiego cargo','',30,'workshop');
  pdf('cargo_tall_mount','Montaż wysokiego cargo z frontem i regulacją','',60,'workshop');
  // Owner-approved Cargo variant: visible automatic rules; preserve all old
  // manual rows and assignments while preventing a second charge for the work.
  for(const [old,source,minutes]of [['runner','mini_runners',5],['catch','mini_catches',1],['fit','mini_set',5],['tall_prepare','tall_set',30],['tall_mount','tall_set',60]]){
    const legacy=DEFAULT_LABOR_DEFINITIONS.find(row=>row.id==='pdf_cargo_'+old);
    LABOR_REPLACEMENTS[legacy.id]=[pdf('cargo_auto_'+old,legacy.name+' — automat Cargo','labor.cargo.'+source,minutes,'workshop')];
  }
  pdf('lift_hkxs_mount','Montaż podnośnika HK-XS','labor.lift.hkxs',15,'workshop',{note:'Ilość = faktyczna liczba podnośników, nie kompletów. Cykl frontu i regulacja siły są oddzielne.'});
  pdf('lift_hk_prepare','Przygotowanie kompletu HK-S / HK top','labor.lift.hk_set',5,'workshop');
  pdf('lift_hk_mount','Montaż kompletu HK-S / HK top z frontem','labor.lift.hk_set',15,'workshop',{note:'Komplet jednej klapy. Końcowa regulacja i siła podnoszenia u klienta oddzielnie.'});
  pdfStart('lift_gap_adjust','Regulacja szczelin frontu na podnośnikach','labor.lift.mechanisms',1,1,'assembly');
  pdf('lift_force_adjust','Regulacja siły podnoszenia frontu','labor.lift.force',5,'assembly',{note:'Raz na podnoszony komplet frontu, także HK-XS i łamany HF, nie na pojedynczy podnośnik.'});
  pdf('lift_pack','Zdjęcie, pakowanie i odłożenie frontu HK-S / HK top','labor.lift.fronts',5,'workshop');
  pdfStart('lift_rehang','Rozpakowanie i założenie frontu HK-S / HK top u klienta','labor.lift.mechanisms',1,1,'assembly');
  // Owner25.11: additional families and parts. Separate IDs preserve private
  // HK-S preparation/mounting definitions; no hidden overrides of their times.
  pdf('lift_other_prepare','Przygotowanie kompletu HF / HS / HL / DUO','labor.lift.other_prepare',5,'workshop');
  pdf('lift_other_mount','Montaż kompletu HF / HS / HL / HKi / DUO z frontem','labor.lift.other_set',15,'workshop');
  pdf('lift_hki_prepare','Przygotowanie montażu HKi','labor.lift.hki_set',30,'workshop');
  pdf('lift_hki_mill_partial','Frezowanie pod częściowo ukryty HKi','labor.lift.hki_partial',15,'workshop');
  pdf('lift_hki_mill_full','Frezowanie pod całkowicie ukryty HKi','labor.lift.hki_full',30,'workshop');
  pdfStart('lift_arms','Przygotowanie i zapięcie ramion podnośnika','labor.lift.arms',5,1,'workshop');
  pdfStart('lift_stabilizer_cut','Przygotowanie i cięcie stabilizacji HL','labor.lift.stabilizer_cuts',5,1,'workshop');
  pdf('lift_stabilizer_mount','Mocowanie stabilizacji HL','labor.lift.stabilizer_sets',5,'workshop');
  pdf('lift_other_pack','Zdjęcie, pakowanie i odłożenie frontów HF / HS / HL / HKi / DUO','labor.lift.other_fronts',5,'workshop',{note:'HF: dwa fronty po5 minut. Pozostałe: jeden front.'});
  pdfStart('lift_other_rehang','Rozpakowanie i założenie frontu HF / HS / HL / HKi / DUO u klienta','labor.lift.other_mechanisms',1,1,'assembly');
  pdfStart('lift_other_gap_adjust','Regulacja szczelin frontu HF / HS / HL / HKi / DUO','labor.lift.other_mechanisms',1,1,'assembly');
  LABOR_REPLACEMENTS.labor_mount_lift=['pdf_lift_hkxs_mount','pdf_lift_hk_prepare','pdf_lift_hk_mount','pdf_lift_other_mount'];
  DEFAULT_LABOR_DEFINITIONS.push({id:'labor_daily_break', breakAfterHours:4, workdayHours:8,category:'Organizacja pracy',name:'Przerwa',price:0,usage:'universal',rateType:'workshop',billingScope:'day',dailyStages:'both',quantitySource:'',pricingMode:'time',quantityMode:'linear',timeBlockHours:0.5,active:true,internalOnly:true,starterPrice:true,note:'Przerwa po przekroczeniu progu czasu pracy, według stawki wybranej w regule. Czas, próg i długość dnia są wspólne z ustawieniami „Stawki i przerwy”. Przejazdy wchodzą do progu, sama przerwa nie. Krótki ostatni dzień może być bez przerwy.'});
  DEFAULT_LABOR_DEFINITIONS.push({id:'labor_delivery_loading',category:'Transport i logistyka',name:'Załadunek i rozładunek korpusów',price:0,usage:'universal',rateType:'assembly',billingScope:'room',quantitySource:'cabinet.count',pricingMode:'time',quantityMode:'linear',timeBlockHours:5/60,active:true,internalOnly:true,starterPrice:true,note:'Łącznie 5 minut na korpus za załadunek i rozładunek. Jednorazowo dla dostarczanych szafek; stawka montażowa obejmuje całą ekipę dwóch osób. Bez wnoszenia i czasu przejazdu, które mają osobne pozycje.'});
  for(const [kind,label] of [['utility_hole','Otwór pod rury lub przepust kablowy'],['vent_hole','Otwór pod kratkę wentylacyjną']]){
    for(const [rateType,place] of [['workshop','w warsztacie'],['assembly','u klienta']]){
      DEFAULT_LABOR_DEFINITIONS.push({id:`realization_manual_${kind}_${rateType}`,category:'Dopasowanie na montażu',
        name:label+' '+place,price:0,usage:'universal',rateType,automationMode:'manual',pricingMode:'time',quantityMode:'linear',
        timeBlockHours:0.25,active:true,starterPrice:true,note:'Wybierane ręcznie, 15 min na otwór.'});
    }
  }
  DEFAULT_LABOR_DEFINITIONS.push({id:'realization_manual_remove_kitchen',category:'Dopasowanie na montażu',
    name:'Demontaż i wynoszenie starych mebli (godziny ekipy)',price:0,usage:'universal',rateType:'assembly',
    automationMode:'manual',pricingMode:'time',quantityMode:'linear',timeBlockHours:1,active:true,starterPrice:true,
    note:'Podaj przewidywany czas całej ekipy w godzinach. Wycena stosuje obowiązującą stawkę montażową.'});
  function realization(id, name, unit, minutes, rateType, category, options={}){
    DEFAULT_LABOR_DEFINITIONS.push({
      id:'realization_'+id, name, category, rateType, usage:'project', price:0,
      quantitySource:'realization.'+id, pricingMode:'time', quantityMode:'linear',
      timeBlockHours:minutes/60, active:true, internalOnly:true, starterPrice:true,
      ...options,
    });
    return {code:'realization.'+id,label:name,unit,group:category,status:'system'};
  }
  const orderStep=(startQty,stepEveryQty,stepMinutes)=>({
    pricingMode:'timeStartStep',startHours:5/60,startQty,stepEveryQty,stepHours:stepMinutes/60,
  });
  const realizationSources=[
    realization('survey','Pomiar u klienta','min',1,'workshop','Pomiar'),
    realization('survey_travel','Przejazd na pomiar','min',1,'workshop','Pomiar'),
    realization('survey_km','Kilometry przejazdu na pomiar','km',0,'workshop','Pomiar',{pricingMode:'perUnit',unitPriceSource:'fuel'}),
    realization('changes','Uzgodnienia i zmiany projektu','min',1,'specialist','Projekt'),
    realization('order_hardware','Zamówienie i kompletowanie akcesoriów','artykuł',0,'workshop','Zamówienia',orderStep(0,1,1)),
    realization('order_parts','Przygotowanie zamówienia formatek','szt.',0,'workshop','Zamówienia',orderStep(30,30,5)),
    realization('order_boards','Rozpisanie zamówienia według płyt','rodzaj',5,'workshop','Zamówienia'),
    realization('read_cut','Odczyt wymiaru formatki','szt.',1,'specialist_cutting','Cięcie płyt',{note:'Tniemy u nas. Stawka obejmuje pracę dwóch osób.'}),
    realization('own_cut','Wycięcie formatki','szt.',1,'specialist_cutting','Cięcie płyt',{note:'Tniemy u nas. Stawka obejmuje pracę dwóch osób.'}),
    realization('supplier_cut','Cięcie płyty od 10 mm w hurtowni','ark.',0,'workshop','Cięcie płyt',{pricingMode:'perUnit',price:50,note:'Tniemy w hurtowni. Pełna cena również za półarkusz.'}),
    realization('supplier_hdf','Cięcie płyty HDF w hurtowni','ark.',0,'workshop','Cięcie płyt',{pricingMode:'perUnit',price:30,note:'Tniemy w hurtowni. Pełna cena również za półarkusz.'}),
    realization('wrap','Pakowanie korpusów','szt.',5,'workshop','Przygotowanie do dostawy'),
    realization('floor','Zabezpieczenie podłogi','montaż',15,'assembly','Organizacja montażu'),
    realization('tools_in','Wniesienie narzędzi','piętro',0,'assembly','Organizacja montażu',{...orderStep(1,1,5),startHours:0.5}),
    realization('tools_out','Zniesienie narzędzi','piętro',0,'assembly','Organizacja montażu',{...orderStep(1,1,5),startHours:0.5}),
    realization('tools_store','Uporządkowanie narzędzi między dniami','przerwa',15,'assembly','Organizacja montażu'),
    realization('tools_open','Rozłożenie narzędzi po przerwie','przerwa',5,'assembly','Organizacja montażu'),
    realization('tight_ceiling','Zawieszenie korpusu przy luzie poniżej 30 mm','szt.',15,'assembly','Dopasowanie na montażu'),
    realization('straight_adjust','Dodatkowa regulacja prostego prowadnika u klienta','front',5,'assembly','Dopasowanie na montażu'),
    realization('straight_trial','Wstępna regulacja prostego prowadnika','front',5,'workshop','Przygotowanie do dostawy'),
    realization('edge_straight','Proste lub ukośne cięcie przy ścianie','mb',5,'assembly','Dopasowanie na montażu'),
    realization('edge_mark','Trasowanie przy ścianie','mb',5,'assembly','Dopasowanie na montażu'),
    realization('edge_bevel','Podcięcie 15°','mb',5,'assembly','Dopasowanie na montażu'),
    realization('edge_sand','Szlifowanie','mb',5,'assembly','Dopasowanie na montażu'),
    realization('edge_sand_more','Szlifowanie większej nierówności','mb',15,'assembly','Dopasowanie na montażu'),
    realization('edge_check','Precyzyjne pasowanie','mb',5,'assembly','Dopasowanie na montażu'),
    realization('edge_check_more','Pasowanie mocno pofalowanej krawędzi','mb',15,'assembly','Dopasowanie na montażu'),
    realization('side_handling','Operowanie bokiem dekoracyjnym','szt.',15,'assembly','Dopasowanie na montażu'),
    realization('rack_prep','Przygotowanie ociekarki','szt.',5,'workshop','Ociekarki'),
    realization('rack_install','Montaż ociekarki w warsztacie','szt.',30,'workshop','Ociekarki'),
    realization('rack_base','Przykręcenie bazówki 16 mm za HDF','szt.',5,'workshop','Ociekarki'),
    realization('base_router_prep','Przygotowanie frezarki do bazówek','seria',5,'workshop','Blendy'),
    realization('base_route','Frezowanie bazówki','szt.',5,'workshop','Blendy'),
    realization('base_join','Przygotowanie i wklejenie pióra HDF','szt.',5,'workshop','Blendy'),
    realization('corner_prepare','Przygotowanie blendy narożnej','szt.',5,'workshop','Blendy'),
    realization('corner_rip','Rozcięcie na trzy paski','szt.',5,'workshop','Blendy'),
    realization('corner_edge','Dodatkowe oklejenie paska','krawędź',5,'workshop','Blendy'),
    realization('corner_join','Skręcenie blendy narożnej','szt.',15,'workshop','Blendy'),
    realization('corner_fix','Montaż blendy narożnej','szt.',15,'assembly','Blendy'),
    realization('filler_fit','Dopasowanie blendy do ściany','mb',15,'assembly','Dopasowanie na montażu'),
    realization('filler_length','Skrócenie blendy','szt.',5,'assembly','Dopasowanie na montażu'),
    realization('plinth','Montaż cokołu','mb',5,'assembly','Dopasowanie na montażu'),
    realization('plinth_cut','Skrócenie cokołu','szt.',5,'assembly','Dopasowanie na montażu'),
    realization('countertop','Montaż gotowego blatu','mb',15,'assembly','Blaty'),
    realization('hpl_countertop','Montaż gotowego blatu kompaktowego HPL','mb',30,'assembly','Blaty'),
    realization('hpl_join','Dopasowanie i połączenie odcinków HPL','szt.',60,'assembly','Blaty'),
    realization('hpl_template','Wykonanie szablonu pod blat HPL','szt.',60,'assembly','Blaty'),
    realization('hpl_oven_filler','Przygotowanie i montaż blendy 35 mm nad piekarnikiem','szt.',30,'workshop','Blaty'),
    realization('countertop_join','Uszczelnienie i skręcenie blatów','szt.',30,'assembly','Blaty'),
    realization('joint_prep_workshop','Przygotowanie wcinki w warsztacie','szt.',30,'workshop','Blaty'),
    realization('joint_workshop','Wykonanie wcinki w warsztacie','szt.',60,'workshop','Blaty'),
    realization('bolt_workshop','Gniazdo pod śrubę łączącą w warsztacie','szt.',15,'workshop','Blaty'),
    realization('joint_prep_site','Przygotowanie wcinki u klienta','szt.',30,'assembly','Blaty'),
    realization('joint_site','Wykonanie wcinki u klienta','szt.',60,'assembly','Blaty'),
    realization('bolt_site','Gniazdo pod śrubę łączącą u klienta','szt.',15,'assembly','Blaty'),
    realization('joint_butt','Połączenie blatów na styk z uszczelnieniem i skręceniem','szt.',30,'assembly','Blaty'),
    realization('joint_profile','Docięcie, montaż i uszczelnienie listwy aluminiowej','szt.',30,'assembly','Blaty'),
    realization('joint_miter','Uszczelnienie i skręcenie połączenia 45°','szt.',30,'assembly','Blaty'),
    realization('miter_prep_workshop','Przygotowanie połączenia 45° w warsztacie','szt.',30,'workshop','Blaty'),
    realization('miter_workshop','Cięcie połączenia 45° w warsztacie','szt.',60,'workshop','Blaty'),
    realization('miter_prep_site','Przygotowanie połączenia 45° u klienta','szt.',30,'assembly','Blaty'),
    realization('miter_site','Cięcie połączenia 45° u klienta','szt.',60,'assembly','Blaty'),
    realization('gas_hob_unpack','Rozpakowanie płyty gazowej','szt.',5,'assembly','Blaty'),
    realization('gas_hob_mount','Osadzenie płyty gazowej w blacie','szt.',60,'assembly','Blaty'),
    realization('template','Wykonanie szablonu','szt.',30,'assembly','Dopasowanie na montażu'),
    realization('countertop_fit_prep','Przygotowanie blatu do obróbki z szablonu','odcinek',15,'assembly','Blaty'),
    realization('countertop_fit','Obróbka blatu według szablonu','szt.',30,'assembly','Blaty'),
    realization('appliance_cut','Wycięcie pod zlew lub płytę u klienta','szt.',30,'assembly','Blaty'),
    realization('sink','Osadzenie i uszczelnienie zlewu','szt.',60,'assembly','Blaty'),
    realization('sink_under','Osadzenie i uszczelnienie zlewu podwieszanego','szt.',120,'assembly','Blaty',{customTime:true}),
    realization('silicone','Silikonowanie wykończeniowe','mb',15,'assembly','Odbiór montażu'),
    realization('cutout_seal','Zabezpieczenie surowej krawędzi wycięcia w blacie','mb',5,'assembly','Blaty'),
    realization('cleanup','Sprzątanie końcowe','pomieszczenie',30,'assembly','Odbiór montażu'),
    realization('handover','Odbiór zabudowy z klientem','odbiór',15,'assembly','Odbiór montażu'),
    realization('panel_glue_prep','Przygotowanie panelu do wklejenia','szt.',15,'assembly','Panele'),
    realization('panel_glue','Wklejenie panelu','szt.',30,'assembly','Panele'),
    realization('panel_screw','Przykręcenie panelu','mb',15,'assembly','Panele'),
    realization('socket','Wycięcie otworu pod gniazdko','szt.',60,'assembly','Panele'),
    realization('panel_size_prep','Przygotowanie panelu do docinki','szt.',15,'assembly','Panele'),
    realization('panel_size','Docięcie wymiaru panelu','wymiar',15,'assembly','Panele'),
    realization('panel_fit','Dopasowanie nieregularnej krawędzi panelu','mb',15,'assembly','Panele'),
    realization('led_prep_panel','Przygotowanie frezu w panelu LED','szt.',5,'workshop','LED'),
    realization('led_station','Przygotowanie stanowiska do lutowania LED','pom.',15,'workshop','LED'),
    realization('led_solder','Lutowanie przewodów taśmy LED','panel',5,'workshop','LED'),
    realization('led_glue','Wklejenie taśmy LED','panel',1,'workshop','LED'),
    realization('led_drill_switch','Wiercenie pod włącznik LED','szt.',5,'workshop','LED'),
    realization('led_solder_switch','Lutowanie przewodu włącznika LED','szt.',5,'workshop','LED'),
    realization('led_wire_route','Wykonanie frezu pod ukrycie przewodów LED','panel',30,'workshop','LED'),
    realization('led_prep_cabinet','Analiza i przygotowanie elementu LED w szafce','szt.',5,'workshop','LED'),
    realization('led_route','Frezowanie pod LED','mb',15,'workshop','LED'),
    realization('led_profile','Docięcie, nawiercenie i zamocowanie profilu LED','szt.',30,'workshop','LED'),
    realization('led_panel','Podłączenie panelu LED','szt.',30,'assembly','LED'),
    realization('led_cabinet','Podłączenie LED w szafce','szt.',30,'assembly','LED'),
    realization('led_cabinet_strip','Doprowadzenie przewodu do odcinka LED w szafce','szt.',5,'assembly','LED'),
    realization('led_supply','Podłączenie zasilacza','szt.',15,'assembly','LED'),
    realization('led_switch','Podłączenie włącznika LED','szt.',30,'assembly','LED'),
  ];
  const PDF_QUANTITY_SOURCES = [...new Map(DEFAULT_LABOR_DEFINITIONS.filter(row=>String(row.quantitySource || '').startsWith('labor.')).map(row=>[row.quantitySource,{code:row.quantitySource,label:row.name+' — ilość techniczna',unit:'szt.',group:'Normy robocizny',status:'system',calculation:'Odczyt wymagań technicznych szafki; bez zapisywania drugiego licznika.'}])).values()];

  window.FC.laborCatalogDefinitions = {
    APPLIANCE_EXTRAS,
    PDF_OPERATION_IDS,
    PDF_QUANTITY_SOURCES,
    LABOR_REPLACEMENTS,
    RATE_TYPES,
    USAGE_TYPES,
    QUANTITY_MODES,
    PRICING_MODES,
    DEFAULT_HOURLY_RATES,
    DEFAULT_LABOR_DEFINITIONS,
    realizationSources,
  };
})();
