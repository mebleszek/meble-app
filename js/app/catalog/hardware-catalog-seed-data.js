// js/app/catalog/hardware-catalog-seed-data.js
// Lista realnych startowych pozycji katalogu okuć. To są dane seedów, bez logiki storage/merge.
(function(){
  'use strict';
  window.FC = window.FC || {};

  const PRICE_DATE = '2026-05-07';
  const DEFAULT_MARKUP = 20;

  function seed(row){
    return Object.assign({
      hardwareCategory:'Inne',
      hardwareUnit:'szt.',
      supplierId:'bivert',
      vatRate:23,
      supplierDiscountPercent:0,
      quoteBase:'catalogGross',
      pricingMode:'markup',
      markupPercent:DEFAULT_MARKUP,
      priceUpdatedAt:PRICE_DATE,
      status:'active',
      bundleCostMode:'ownPrice',
      bundleItems:[],
      starterPrice:true,
    }, row || {});
  }

  const handleRows=[
    ['UA-HEXA-32-20M',50,'32',4.35,'bivert','Bivert','https://bivert.pl/gtv-ua-hexa-32-20m-uchwyt-meblowy-hexa-c-32mm-cz,3,1642,148532'],
    ['UA-HEXA-64-20M',96,'64',4.35,'mago','MAGO','https://magolodz.pl/krawedziowe-uchwyty-meblowe-do-szuflad-szaf-komody/11842-uchwyt-do-mebli-hexa-gtv-32-96-160-192-256-320-mm.html'],
    ['UA-HEXA-160-20M',190,'160',7.36,'bivert','Bivert','https://bivert.pl/gtv-uchwyt-meblowy-hexa-c-160mm-l-190mm-czarny,3,1642,151156'],
    ['UA-HEXA-192-20M',225,'192',7.58,'bivert','Bivert','https://bivert.pl/gtv-ua-hexa-160-20m-uchwyt-meblowy-hexa-c-192mm,3,1642,150942'],
    ['UA-HEXA-256-20M',290,'256',9.94,'bivert','Bivert','https://bivert.pl/gtv-ua-hexa-256-20m-uchwyt-meblowy-hexa-c-256mm,3,2528,150937'],
    ['UA-HEXA-320-20M',360,'320',11.96,'bivert','Bivert','https://bivert.pl/gtv-ua-hexa-320-20m-uchwyt-meblowy-hexa-c-320mm,3,1642,150940'],
    ['UA-HEXA-256-596-20M',596,'2 × 256',17.56,'mago','MAGO','https://magolodz.pl/krawedziowe-uchwyty-meblowe-do-szuflad-szaf-komody/11842-uchwyt-do-mebli-hexa-gtv-32-96-160-192-256-320-mm.html'],
    ['UA-HEXA-352-796-20M',796,'2 × 352',23.02,'mago','MAGO','https://magolodz.pl/krawedziowe-uchwyty-meblowe-do-szuflad-szaf-komody/11842-uchwyt-do-mebli-hexa-gtv-32-96-160-192-256-320-mm.html'],
    ['UA-HEXA-1200-20M',1200,'3 × 352',35.42,'bivert','Bivert','https://bivert.pl/uchwyt-meblowy-hexa-c-3x352mm-l-1200mm-czarny-m,3,1642,151392'],
    ['UZ-819096-20',129,'96',6.8,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819128-20',161,'128',6.08,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819160-20',193,'160',7.78,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819192-20',225,'192',9.26,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819256-20',289,'256',10.45,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819320-20',353,'320',12.05,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819416-20',439,'416',22.07,'mago','MAGO','https://magolodz.pl/uchwyty-meblowe-uniwersalne/11786-uchwyt-meblowy-uz-819.html'],
    ['UZ-819480-20',511,'480',25.99,'trawers_hurt','Trawers (Allegro)','https://allegro.pl/produkt/uchwyt-meblowy-klasyczny-czarny-czarne-51-1-x-7-6-x-2-75-cm-0dc7d7a1-8367-4efe-bc0e-15aa2122c7c1'],
  ];
  const handleSeeds=handleRows.map(([symbol,length,spacing,gross,supplierId,supplier,url])=>{
    const hexa=symbol.startsWith('UA-HEXA-'),series=hexa?'HEXA':'UZ-819',priceDate=supplierId==='mago'?'2026-12-31':'2026-12-13';
    const technicalNote=`L ${length} mm · rozstaw ${spacing} mm · ${hexa?'aluminium, czarny mat, krawędziowy':'ZnAl, czarny, nakładany'}`;
    return seed({id:'hw_gtv_'+symbol.toLowerCase().replaceAll('-','_'),manufacturer:'GTV',symbol,series,
      name:`Uchwyt GTV ${series} ${length} mm czarny`,hardwareCategory:'Uchwyty / profile',hardwareColor:hexa?'czarny mat':'czarny',
      technicalNote,supplierId,catalogPriceGross:gross,purchasePriceGross:gross,priceSource:supplier,priceUpdatedAt:priceDate,
      supplierPrices:[{supplierId,catalogPriceGross:gross,enteredPriceType:'gross',priceDate,priceStatus:'current',useForQuote:true}],
      note:`Cena startowa brutto za sztukę. ${technicalNote}. Źródło ceny: ${url}`});
  });

  const ACCESSORY_SEEDS = [
    ...handleSeeds,
    seed({id:'hw_realization_cleaner',manufacturer:'LcM',symbol:'221112-222',name:'Czyścik LC 1/18 AN CLEANER Jabłko',
      hardwareCategory:'Drobnica',supplierId:'sas',quoteBase:'purchaseGross',purchasePriceGross:25,catalogPriceGross:25,
      priceSource:'SAS · cena startowa z raportu 39 ustaleń',priceUpdatedAt:'2026-12-13',priceStatus:'review',
      technicalParams:{cleaner_ml_per_sheet:{from:80,to:''},cleaner_capacity_ml:{from:1000,to:''}},
      note:'Budżet startowy 25 zł brutto za 1 l. Zużycie proporcjonalne do powierzchni laminatu przeznaczonego do produkcji.'}),
    seed({id:'hw_realization_film',manufacturer:'Bez marki',symbol:'STRETCH-23-50',name:'Folia stretch 50 cm / 23 µm',
      hardwareCategory:'Drobnica',supplierId:'dominopack',quoteBase:'purchaseGross',purchasePriceGross:25.12,catalogPriceGross:25.12,
      priceSource:'Dominopack · cena startowa z raportu 39 ustaleń',priceUpdatedAt:'2026-12-13',priceStatus:'review',
      technicalParams:Object.fromEntries(Object.entries({film_width_cm:50,film_microns:23,film_gross_kg:2.25,film_core_kg:0.25,film_overlap_cm:10,film_extra_turns:1}).map(([key,from])=>[key,{from,to:''}])),
      note:'Cena startowa za rolkę. Masa i wydajność są założeniami budżetu; zweryfikuj rolkę i gilzę przed użyciem.'}),
    seed({id:'hw_realization_counter_pcv',manufacturer:'Bez marki',name:'PCV blat',hardwareUnit:'mb',hardwareCategory:'Drobnica',
      supplierId:'local',quoteBase:'purchaseGross',catalogPriceGross:5,purchasePriceGross:5,markupPercent:500,
      priceUpdatedAt:'2026-12-07',priceSource:'Stawki właściciela'}),
    seed({id:'hw_realization_counter_profile_angle',manufacturer:'Folmag',name:'Listwa aluminiowa kątowa do blatu 38 mm, 920 mm',
      hardwareCategory:'Uchwyty / profile',supplierId:'meble_pl',quoteBase:'purchaseGross',purchasePriceGross:40.59,catalogPriceGross:40.59,
      priceUpdatedAt:'2026-12-07',priceSource:'Meble.pl',note:'https://centrum.meble.pl/p5263307,listwa-katowa-egger-38-92-cm-aluminium.html'}),
    seed({id:'hw_realization_counter_profile_straight',manufacturer:'Folmag',name:'Listwa aluminiowa szczelinowa do blatu 38 mm, 920 mm',
      hardwareCategory:'Uchwyty / profile',supplierId:'meble_pl',quoteBase:'purchaseGross',purchasePriceGross:34.99,catalogPriceGross:34.99,
      priceUpdatedAt:'2026-12-07',priceSource:'Meble.pl',note:'https://centrum.meble.pl/p5263735,listwa-szczelinowa-do-blatu-o-grubosci-38-mm-dlugosc-92-cm-aluminium.html'}),
    seed({
      id:'hw_realization_silicone',manufacturer:'Mapei',symbol:'8022452010200',
      name:'Silikon Mapei Mapesil AC 114 antracyt 310 ml',hardwareCategory:'Drobnica',
      supplierId:'castorama',quoteBase:'purchaseGross',catalogPriceGross:54.98,purchasePriceGross:54.98,
      priceUpdatedAt:'2026-12-05',priceSource:'Castorama',
      note:'Cena brutto za kartusz 310 ml. Do wyceny przyjęto spoinę narożną 5 × 5 mm: 25 mb/kartusz według tabeli zużycia Mapei. https://www.castorama.pl/silikon-mapei-mapesil-ac-114-antracyt-310-ml/8022452010200_CAPL.prd',
    }),
    seed({
      id:'hw_realization_cutout_silicone',manufacturer:'Mapei',symbol:'8022452010408',
      name:'Silikon Mapei Mapesil AC 999 bezbarwny 310 ml',hardwareCategory:'Drobnica',
      supplierId:'castorama',quoteBase:'purchaseGross',catalogPriceGross:52.48,purchasePriceGross:52.48,
      priceUpdatedAt:'2026-12-13',priceSource:'Castorama',
      note:'Cena startowa za 310 ml. Zużycie wg normy wycięcia w cenniku robocizny. Przygotowanie podłoża wg karty producenta. https://www.castorama.pl/silikon-mapei-mapesil-ac-999-bezbarwny-310-ml/8022452010408_CAPL.prd',
    }),
    seed({
      id:'hw_seed_blum_71b3550_173l6100',
      manufacturer:'Blum',
      symbol:'71B3550+173L6100',
      name:'Zawias nakładany CLIP TOP BLUMOTION 110° + prowadnik',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'CLIP top BLUMOTION',
      catalogPriceGross:11.37,
      purchasePriceGross:11.37,
      priceSource:'Bivert',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'CLIP top' },
        nalozenie:{ value:'nakładany' },
        kat_rzeczywisty:{ from:110, to:'' },
        klasa_kata:{ value:'standardowy 90–120°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'standardowy' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert; przed realną ofertą sprawdzić aktualność i własny rabat.'
    }),
    seed({
      id:'hw_seed_blum_71b3750_110_inset',
      manufacturer:'Blum',
      symbol:'71B3750',
      name:'Zawias wpuszczany CLIP TOP BLUMOTION 110°',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'szt.',
      series:'CLIP top BLUMOTION',
      catalogPriceGross:12.85,
      purchasePriceGross:12.85,
      priceSource:'Bivert',
      technicalParams:{
        rola_kompletu:{ value:'zawias' },
        system_kompatybilnosci:{ value:'CLIP top' },
        nalozenie:{ value:'wpuszczany' },
        kat_rzeczywisty:{ from:110, to:'' },
        klasa_kata:{ value:'standardowy 90–120°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'standardowy' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'osobno' }
      },
      note:'Seed katalogu okuć. Pozycja do frontów wpuszczanych; przed ofertą dobrać właściwy prowadnik i sprawdzić cenę kompletu.'
    }),
    seed({
      id:'hw_seed_blum_71b7550_155_zero',
      manufacturer:'Blum',
      symbol:'71B7550+173L6100',
      name:'Zawias CLIP TOP BLUMOTION 155° zerowy uskok + prowadnik',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'CLIP top BLUMOTION',
      catalogPriceGross:22.51,
      purchasePriceGross:22.51,
      priceSource:'Bivert',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'CLIP top' },
        nalozenie:{ value:'nakładany' },
        kat_rzeczywisty:{ from:155, to:'' },
        klasa_kata:{ value:'zerowy uskok 155°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'standardowy' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed katalogu okuć. Zerowy uskok 155°; cena startowa brutto z Bivert.'
    }),
    seed({
      id:'hw_seed_blum_71t6550_170_corner',
      manufacturer:'Blum',
      symbol:'71T6550+174E6100',
      name:'Zawias CLIP TOP 170° do narożnej szafki L + prowadnik',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'CLIP top',
      catalogPriceGross:13.48,
      purchasePriceGross:13.48,
      priceSource:'Bivert',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'CLIP top' },
        nalozenie:{ value:'nakładany' },
        kat_rzeczywisty:{ from:170, to:'' },
        klasa_kata:{ value:'narożny 170°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'specjalny' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed katalogu okuć. Do szerokiego otwarcia / narożnych rozwiązań; dobrać zgodnie z konstrukcją szafki.'
    }),
    seed({
      id:'hw_seed_blum_79b9550_173l6130_parallel_inset',
      manufacturer:'Blum',
      symbol:'79B9550+173L6130',
      name:'Zawias równoległy wpuszczany CLIP TOP BLUMOTION 95° + prowadnik',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'CLIP top BLUMOTION',
      catalogPriceGross:16.25,
      purchasePriceGross:16.25,
      priceSource:'Bivert',
      priceUpdatedAt:'2026-05-26',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'CLIP top' },
        nalozenie:{ value:'równoległy wpuszczany' },
        kat_rzeczywisty:{ from:95, to:'' },
        klasa_kata:{ value:'równoległy wpuszczany 95°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'specjalny' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed katalogu okuć. Realna pozycja Bivert dla rogowej ślepej: zawias równoległy wpuszczany 95° z prowadnikiem. Przed ofertą sprawdzić aktualność ceny.'
    }),
    seed({
      id:'hw_seed_blum_91k9550_194k6100_fridge_overlay',
      manufacturer:'Blum',
      symbol:'91K9550+194K6100',
      name:'Zawias lodówkowy nakładany MODUL 95° + prowadnik',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'MODUL',
      catalogPriceGross:8.14,
      purchasePriceGross:8.14,
      priceSource:'Bivert',
      priceUpdatedAt:'2026-05-26',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'MODUL' },
        nalozenie:{ value:'lodówkowy nakładany' },
        kat_rzeczywisty:{ from:95, to:'' },
        klasa_kata:{ value:'lodówkowy 95°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'lodówkowy' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed katalogu okuć. Realny komplet Bivert do frontów lodówki: zawias 91K9550 + prowadnik 194K6100E. Przed ofertą sprawdzić aktualność ceny.'
    }),
    seed({
      id:'hw_seed_gtv_fchc_110_soft_euro',
      manufacturer:'GTV',
      symbol:'FCHC 110° + euro',
      name:'Zawias GTV 110° cichy domyk clip-on + eurowkręty',
      hardwareCategory:'Zawiasy',
      hardwareUnit:'kpl.',
      series:'GTV FCHC',
      supplierId:'local',
      catalogPriceGross:8.00,
      purchasePriceGross:8.00,
      priceSource:'Filon / cena do weryfikacji',
      technicalParams:{
        rola_kompletu:{ value:'komplet zawiasowy' },
        system_kompatybilnosci:{ value:'GTV euro' },
        nalozenie:{ value:'nakładany' },
        kat_rzeczywisty:{ from:110, to:'' },
        klasa_kata:{ value:'standardowy 90–120°' },
        hamulec:{ value:true },
        sprezyna:{ value:true },
        typ_prowadnika:{ value:'standardowy' },
        forma_prowadnika:{ value:'krzyżowy' },
        pokrycie_prowadnika:{ value:'w komplecie' }
      },
      note:'Seed odpowiednika GTV. Nie jest to pozycja Bivert; przed ofertą sprawdzić realne źródło zakupu i czy wariant ma wymaganą regulację.'
    }),
    seed({
      id:'hw_seed_blum_tandembox_m_450_30kg',
      manufacturer:'Blum',
      symbol:'TANDEMBOX M 450 30kg',
      name:'Szuflada TANDEMBOX z BLUMOTION M 450 mm 30 kg',
      hardwareCategory:'Szuflady / prowadnice',
      hardwareUnit:'kpl.',
      series:'TANDEMBOX antaro',
      catalogPriceGross:126.45,
      purchasePriceGross:126.45,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Komplet startowy do późniejszego wyboru szuflad; kolor/wysokość/długość sprawdzić przed ofertą.'
    }),
    seed({
      id:'hw_seed_blum_tandembox_d_300_30kg',
      manufacturer:'Blum',
      symbol:'TANDEMBOX D 300 30kg',
      name:'Szuflada TANDEMBOX z BLUMOTION D 300 mm 30 kg',
      hardwareCategory:'Szuflady / prowadnice',
      hardwareUnit:'kpl.',
      series:'TANDEMBOX antaro',
      catalogPriceGross:151.99,
      purchasePriceGross:151.99,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert; wariant do weryfikacji przy konkretnym projekcie.'
    }),
    seed({
      id:'hw_seed_gtv_modern_box_b_500',
      manufacturer:'GTV',
      symbol:'PB-KW-KPL500B',
      name:'Szuflada GTV Modern Box średnia L500 szara',
      hardwareCategory:'Szuflady / prowadnice',
      hardwareUnit:'kpl.',
      series:'Modern Box',
      supplierId:'local',
      catalogPriceGross:83.69,
      purchasePriceGross:83.69,
      priceSource:'Akcesoria za grosze / do weryfikacji',
      note:'Seed odpowiednika GTV. Cena startowa do porównania z Blum; przed ofertą sprawdzić realnego dostawcę.'
    }),
    seed({
      id:'hw_seed_peka_snello_150_white',
      manufacturer:'Peka',
      symbol:'04.801.B',
      name:'PEKA Cargo SNELLO 150 białe',
      hardwareCategory:'Cargo / organizery',
      hardwareUnit:'kpl.',
      series:'SNELLO',
      catalogPriceGross:416.80,
      purchasePriceGross:416.80,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert; szerokość i kolor dobrać do projektu.'
    }),
    seed({
      id:'hw_seed_peka_snello_fioro_200_anthracite',
      manufacturer:'Peka',
      symbol:'04.2802.KPL',
      name:'PEKA SNELLO FIORO 200 antracyt podblatowe cargo',
      hardwareCategory:'Cargo / organizery',
      hardwareUnit:'kpl.',
      series:'SNELLO FIORO',
      catalogPriceGross:758.89,
      purchasePriceGross:758.89,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert; traktować jako wariant premium cargo podblatowego.'
    }),
    seed({
      id:'hw_seed_nomet_w2334m_150l_p22',
      manufacturer:'Nomet',
      symbol:'W-2334M-150L.P22',
      name:'NOMET cargo 150 Standard Pro 3 poziomy lewe srebrne',
      hardwareCategory:'Cargo / organizery',
      hardwareUnit:'kpl.',
      series:'STANDARD PRO',
      catalogPriceGross:211.08,
      purchasePriceGross:211.08,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert; wariant tańszy od Peka do porównań.'
    }),
    seed({
      id:'hw_seed_nomet_w5600_500_g2',
      manufacturer:'Nomet',
      symbol:'W-5600-500.G2',
      name:'NOMET Cargo MAXI 500 Prestige 6 półek chrom',
      hardwareCategory:'Cargo / organizery',
      hardwareUnit:'kpl.',
      series:'PRESTIGE',
      catalogPriceGross:1874.21,
      purchasePriceGross:1874.21,
      priceSource:'Bivert',
      note:'Seed katalogu okuć. Cena startowa brutto z Bivert dla wysokiego cargo; przed ofertą sprawdzić wysokość i wersję.'
    })
  ];


  const kitchenDate='2026-12-23';
  // Nominal cabinet width, white PRO SKU and gross price in the manufacturer's shop.
  const cutleryPro=[
    [300,'TE13.2664.05.013',19.46], [400,'TE13.2665.05.013',21.76],
    [500,'TE13.2666.05.013',27.23], [600,'TE13.2667.05.013',31.12],
    [700,'TE13.2671.05.013',35.62], [800,'TE13.2668.05.013',38.63],
    [900,'TE13.2669.05.013',41.98],
  ].map(([width,symbol,gross])=>({width,symbol,gross,key:width===600?'cutlery':'cutlery_'+width}));
  // Width is nominal cabinet width, not the clear span between sides.
  const rackSpecs=[];
  function rackRange(series,levels,name,page,depth,prefix,finish,prices){
    for(const [index,width] of [400,450,500,600,700,800,900].entries()){
      if(!prices[index])continue;
      const symbol='WE06.'+prefix+[23,24,25,26,51,27,28][index]+'.01.'+finish+
        (series==='white'?([400,500,600].includes(width)?'-2':'-1'):'');
      const code=levels===1?'rack':'rack2';
      const key=width===600&&['black','white'].includes(series)?code:code+'_'+series+'_'+width;
      rackSpecs.push({id:'hw_realization_kitchen_'+key,key,width,levels,series,name,depth,symbol,
        gross:prices[index],source:'https://e-rejs.eu/ociekarka-'+page});
    }
  }
  rackRange('black',1,'Czarny mat','jednopoziomowa',270,'59','061',[55.31,72.59,62.99,79.69,0,102.63,117.38]);
  rackRange('chrome',1,'Chrom','jednopoziomowa',270,'59','001',[70.90,103.70,0,0,148.49,128.72,146.51]);
  rackRange('effect',1,'Efekt chrom','jednopoziomowa',270,'59','062',[29.52,36.90,0,0,0,0,56.89]);
  rackRange('white',2,'Variant 1 · biały','variant-1',270,'08','010',[42.23,42.98,45.20,51.56,55.93,63.73,66.60]);
  rackRange('v3black',2,'Variant 3 · czarny mat','variant-3',280,'58','061',[58.56,65.71,0,0,95.14,105.68,0]);
  rackRange('v3chrome',2,'Variant 3 · chrom','variant-3',280,'58','001',[75.80,83.43,88.76,107.91,0,0,162.78]);
  rackRange('v3effect',2,'Variant 3 · efekt chrom','variant-3',280,'58','062',[39.36,41.21,0,0,63.35,0,73.80]);
  for(const [key,manufacturer,name,supplierId,gross,source,symbol] of [
    ["nerka","GTV","Nerka 450/900","krakow",693.99,"https://www.okuciakrakow.pl/pl/p/POLKA-NAROZNA-GTV-900-NERKA-Antracyt-LEWA-Magic/1277"],
    ["magic_corner","Peka","Magic Corner Arena Classic 450/900","gral",1991.44,"https://phu-gral.eu/kosze-do-szafek-naroznych/peka/magic-corner-standard-arena-classic-silver-450-900-lewy?msg=79061ca755"],
    ...rackSpecs.map(({key,levels,name,width,gross,source,symbol})=>[key,'Rejs',
      key==='rack'?'Ociekarka jednopoziomowa 600, czarny mat':key==='rack2'?'Ociekarka dwupoziomowa Variant 1 600, biała':
        'Ociekarka '+(levels===1?'jednopoziomowa ':'dwupoziomowa ')+width+' · '+name,'rejs',gross,source,symbol]),
    ...cutleryPro.map(({key,width,gross,symbol})=>[key,'Rejs','Wkład na sztućce PRO '+width+', biały','rejs',gross,
      'Szerokość '+(width-100)+'–'+(width-70)+' mm, głębokość 450–490 mm, wysokość 45 mm. Prowadnice 450 lub 500 mm. https://e-rejs.eu/wklad-szufladowy-pro',symbol]),
    ['sorter','Rejs','Segregator PRAKTIKO 600, podwójny, H300, srebrny','rejs',116.49,'https://e-rejs.eu/pojemnik-na-odpady-praktiko-60-podwojny','WE14.1821.05.049'],
    ["seal","Kazi-Meb","Uszczelka cokołu 18 mm, 3 m","kazi",10.24,"https://kazi-meb.pl/produkt/uszczelka-cokolowa-18mm-transparentna-3m/"],
    ["servo","Blum","SERVO-DRIVE uno do szuflady zlewowej","mf_akcesoria",604.19,"https://mf-akcesoria.pl/blum-akcesoria-i-elementy-szuflad/1644-blum-servo-drive-uno-do-szuflady-zlewozmywakowej.html"],
    ["switch","Häfele","Włącznik kołyskowy Loox5","bivert",16.81,"https://bivert.pl/hafele-833-89-107-przelacznik-naciskowy-d-12-h-13%2C3%2C1649%2C147483","833.89.106"],
    ["dimmer","GTV","Ściemniacz bezdotykowy do profilu COB","mago",20.35,"https://magodlastolarstwa.pl/sterowniki-i-kontrolery-led/4043-gtv-wlacznik-bezdotykowy-do-profili-led-z-konektorem-cob-5902801641787.html","AE-WLPRKON-60P200"],
    ["mill","MDF","Frezowanie uchwytu J w lakierze","torun",36.9,"https://frontlakierowany.pl/"],
    ["junior","Peka","Cargo Junior 300","tiboni",1106,"https://tiboni.pl/pl/c/Wyposazenie-szuflad-i-szafek-kuchennych/159/3/full"],
    ["hpl","HPL Centrum","Obróbka HPL 12 mm za odcinek","hpl_centrum",1000,"Szacunek właściciela, zastąp wyceną dostawcy."],
  ]){
    const priceDate=key.startsWith('rack')&&key.includes('_')?'2027-01-02':supplierId==='rejs'?'2027-01-01':symbol?'2026-12-31':kitchenDate,priceStatus=symbol?'current':'review';
    ACCESSORY_SEEDS.push(seed({
    id:'hw_realization_kitchen_'+key,manufacturer,name,supplierId,symbol:symbol||'',
    ...(['switch','dimmer'].includes(key)?{markupPercent:100}:{}),
    ...(key==='seal'?{technicalParams:{purchase_segment_mm:{from:3000},purchase_pack_gross:{from:10.24}}}:{}),
    quoteBase:'purchaseGross',catalogPriceGross:gross,purchasePriceGross:gross,
    priceUpdatedAt:priceDate,priceStatus,
    supplierPrices:[{supplierId,catalogPriceGross:gross,enteredPriceType:'gross',priceDate,priceStatus,useForQuote:true}],
    note:symbol?source:'Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. '+source,
    }));
  }

  const glassDate='2026-12-22';
  const frameEstimate='Porównanie dla 600 × 1200 mm, profil A-3/A18 zamiast F11, cennik z 2022 r. Cena zależy od obwodu i wypełnienia. https://www.stolmar-astin.pl/download/pdf/cenniki/Cennik%20ramki.pdf#page=3';
  for(const [key,name,gross,basis] of [
    ['mirror_4','Lustro srebrne 4 mm do naklejania',250,'Porównanie cen lustra na wymiar bez montażu. https://szybka.pl/cennik'],
    ['shelf_6','Półka szklana bezbarwna 6 mm',250,'Stawka startowa jak za lustro 4 mm według ustalenia właściciela. Potwierdź koszt szlifu. Porównanie obróbki https://blog.glasstechnika.pl/cena-szkla-hartowanego-na-wymiar-koszty-i-wycena'],
    ['f1_optiwhite','Gotowy front F1 czarny z szybą Optiwhite',400,'Szacunek właściciela za kompletny front. Przykład profilu https://topal.com.pl/pl/products/front-szklany-w-ramie-aluminiowej-f1-czarny-mat-konfigurator-na-wymiar-2079.html'],
    ['f11_mirror','Gotowy front F11 z lustrem srebrnym',700,frameEstimate],
    ['f11_lacobel','Gotowy front F11 z Lacobelem',760,frameEstimate],
  ])ACCESSORY_SEEDS.push(seed({
    id:'hw_simal_'+key,manufacturer:'Simal',name,hardwareUnit:'m²',supplierId:'simal',
    quoteBase:'purchaseGross',catalogPriceGross:gross,purchasePriceGross:gross,markupPercent:50,
    priceUpdatedAt:glassDate,priceStatus:'review',priceSource:'Simal',
    supplierPrices:[{supplierId:'simal',catalogPriceGross:gross,enteredPriceType:'gross',priceDate:glassDate,priceStatus:'review',useForQuote:true}],
    note:'Orientacyjny zakup brutto za m². Do potwierdzenia w Simalu. '+basis,
  }));

  ACCESSORY_SEEDS.push(
    seed({id:'hw_seed_gtv_hexa_96_black',manufacturer:'GTV',symbol:'UA-HEXA-96-20M',name:'Uchwyt HEXA 150 mm czarny mat',series:'HEXA',catalogPriceGross:5.71,purchasePriceGross:5.71,priceSource:'Bivert',priceUpdatedAt:'2026-11-23',note:'Domyślny HEXA: C=96 mm, L=150 mm, czarny mat. Źródło: https://bivert.pl/gtv-ua-hexa-96-20m-uchwyt-meblowy-hexa-c-96mm-l,3,2528,148506'}),
    seed({id:'hw_seed_blum_tipon_long_956a1004',manufacturer:'Blum',symbol:'956A1004 TIP-ON V1R736',name:'TIP-ON długi Blum 956A1004 szary',series:'TIP-ON',catalogPriceGross:17.9,purchasePriceGross:17.9,priceSource:'Bivert',priceUpdatedAt:'2026-11-23',note:'Do drzwi, wpuszczany, z magnesem. Nie zastępuje TIP-ON BLUMOTION do szuflad. Źródło: https://bivert.pl/blum-tip-on-odpychacz-dlugi-szary-956a1004,3,2503,13043'})
  );
  const tipOnHinges=[
    {sku:'71T3550+173L6100',key:'71t3550_173l6100',base:'hw_seed_blum_71b3550_173l6100',spring:true,set:true,price:6.35,url:'blum-zawias-uzupelniajacy-71t3550-clip-top-komplet,3,1213,122039'},
    {sku:'70T3550',key:'70t3550',base:'hw_seed_blum_71b3550_173l6100',spring:false,price:5.62,url:'blum-zawias-nakladany-110-bez-sprezyny-70t3550-tl,3,1651,13065'},
    {sku:'71T3750',key:'71t3750',base:'hw_seed_blum_71b3750_110_inset',spring:true,price:6.87,url:'blum-clip-top-zawias-standard-110-drzwi-wpuszcz,3,2420,12756'},
    {sku:'70T3750',key:'70t3750',base:'hw_seed_blum_71b3750_110_inset',spring:false,price:6.63,url:'blum-clip-top-zawias-standard-110-drzwi-wpuszcz,3,2420,13072'},
    {sku:'71T7550',key:'71t7550',base:'hw_seed_blum_71b7550_155_zero',spring:true,price:17.28,url:'blum-clip-top-zawias-z-zerowym-uskokiem-drzwi-nak,3,1312,113148'},
    {sku:'70T7550',key:'70t7550',base:'hw_seed_blum_71b7550_155_zero',spring:false,price:17.62,url:'blum-clip-top-zawias-z-zerowym-uskokiem-155-drzw,3,1213,113225'}
  ];
  for(const row of tipOnHinges){
    const base=ACCESSORY_SEEDS.find(item=>item.id===row.base);
    ACCESSORY_SEEDS.push(seed({...base,id:'hw_bivert_blum_'+row.key,symbol:row.sku,series:'CLIP top',
      name:'Zawias CLIP top '+(base.technicalParams.kat_rzeczywisty.from)+'° '+base.technicalParams.nalozenie.value+' '+(row.spring?'ze sprężyną':'bez sprężyny')+(row.set?' + prowadnik':''),
      hardwareUnit:row.set?'kpl.':'szt.',catalogPriceGross:row.price,purchasePriceGross:row.price,priceUpdatedAt:'2026-11-25',
      technicalParams:{...base.technicalParams,hamulec:{value:false},sprezyna:{value:row.spring},rola_kompletu:{value:row.set?'komplet zawiasowy':'zawias'},pokrycie_prowadnika:{value:row.set?'w komplecie':'osobno'}},
      note:'Na wkręty, bez hamulca. '+(row.set?'Prowadnik w komplecie.':'Prowadnik liczony osobno z katalogu.')+' Źródło: https://bivert.pl/'+row.url}));
  }
  ACCESSORY_SEEDS.push(seed({id:'hw_bivert_blum_173l6100',manufacturer:'Blum',symbol:'173L6100',name:'Prowadnik CLIP krzyżakowy0 mm na wkręty',series:'CLIP top',
    hardwareCategory:'Prowadniki',hardwareUnit:'szt.',catalogPriceGross:0.75,purchasePriceGross:0.75,priceUpdatedAt:'2026-11-25',
    technicalParams:{rola_kompletu:{value:'prowadnik'},system_kompatybilnosci:{value:'CLIP top'},typ_prowadnika:{value:'standardowy'},forma_prowadnika:{value:'krzyżowy'}},
    note:'Jedna sztuka prowadnika; nie dodawać do zawiasu sprzedawanego jako komplet z prowadnikiem. Źródło: https://bivert.pl/blum-clip-prowadnik-krzyzakowy-0-mm-stal-wkret,3,2432,12693'}));
  ACCESSORY_SEEDS.push(...window.FC.hardwareSupportCatalog.seeds.concat(window.FC.hardwareLiftCatalog.seeds,window.FC.hardwareCargoCatalog.seeds).map(seed));
  for(const [id,name,unit,base,product] of [
    ['glue','Klej montażowy do paneli','szt.',35],
    ['supply','Zasilacz LED','szt.',60],
    ['switch','Włącznik LED na korpus','szt.',30],
    ['front_switch','Włącznik LED na front','szt.',30],
    ['integrated_switch','Zintegrowany włącznik LED na fronty','szt.',30],
    ['strip','Taśma LED','mb',19.80,{
      technicalParams:{purchase_segment_mm:{from:5000},purchase_pack_gross:{from:99}},
      manufacturer:'Design Light',symbol:'R-COB-480-8-40K-02',priceUpdatedAt:'2026-12-05',
      note:'COB 12 V, 4000 K, 1220 lm/m, 8 mm. Cena referencyjna brutto 99 zł za rolkę 5 m. https://designlight.pl/tasmy-led-cob-12v-dc/tasma-cob-480-ledm-ip20-128wm'
    }],
    ['profile','Profil aluminiowy LED','mb',8.74,{
      technicalParams:{purchase_segment_mm:{from:2000},purchase_pack_gross:{from:17.48}},
      symbol:'LINEM-OP-2M-W',supplierId:'mago',priceUpdatedAt:'2026-12-05',
      note:'LINE aluminium, mleczny klosz, do taśm do 10 mm. Cena referencyjna brutto 17,48 zł za 2 m. https://magolodz.pl/profile-led-oslonki-led/5023-profil-do-tasm-led-line-2m-z-kloszem-mlecznym-5900652144976.html'
    }],
    ['profile_3m','Profil aluminiowy LED 3 m','mb',10.98,{
      technicalParams:{purchase_segment_mm:{from:3000},purchase_pack_gross:{from:32.94}},
      symbol:'LINEM-OP-3M-W',supplierId:'mago',priceUpdatedAt:'2027-01-01',
      note:'MAGO LINE aluminium 14 × 7 mm, klosz mleczny, odbiór własny. Zakup brutto 32,94 zł za 3 m. https://magolodz.pl/profile-led-oslonki-led/5024-profil-aluminiowy-led-klosz-przezroczysty-line-3-m-5900652144983.html'
    }],
  ])ACCESSORY_SEEDS.push(seed({
    id:'hw_realization_'+id,name,symbol:'REALIZATION-'+id.toUpperCase(),
    ...(id==='glue'?{}:{markupPercent:100,manufacturer:'Bez marki'}),
    hardwareCategory:id==='glue'?'Drobnica':'LED / elektryka',hardwareUnit:unit,
    supplierId:'local',quoteBase:'purchaseGross',
    catalogPriceGross:base,purchasePriceGross:base,priceUpdatedAt:'2026-11-29',...product,
  }));
  window.FC.hardwareCatalogSeedData = {
    VERSION:'hardware_catalog_seed_v1',
    PRICE_DATE,
    ACCESSORY_SEEDS,
    cutleryPro,rackSpecs,
    createSeed:seed,
  };
})();
