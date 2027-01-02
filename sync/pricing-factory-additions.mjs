import {copy,equal,fail} from './local-first-values.mjs';

// Owner23.11.2026: append missing approved pricing entries after updating.
// Preserve private settings; only exact prior factory defaults may be revised.
const labor=new Set(['project_design_concept','project_design_adaptation','labor_channel_install','labor_channel_workshop','labor_handle_layout','labor_handle_install','pdf_tipon_drill','pdf_tipon_insert','pdf_tipon_plate',
 'pdf_fridge_unpack','pdf_hood_unpack','pdf_fridge_front_mount','pdf_hood_drawer_adjust','pdf_hob_unpack','pdf_fridge_free_mount','pdf_dishwasher_unpack',
 'pdf_lift_other_prepare','pdf_lift_other_mount','pdf_lift_hki_prepare','pdf_lift_hki_mill_partial','pdf_lift_hki_mill_full','pdf_lift_arms',
 'pdf_lift_stabilizer_cut','pdf_lift_stabilizer_mount','pdf_lift_other_pack','pdf_lift_other_rehang','pdf_lift_other_gap_adjust',
 'pdf_cargo_auto_runner','pdf_cargo_auto_catch','pdf_cargo_auto_fit','pdf_cargo_auto_tall_prepare','pdf_cargo_auto_tall_mount']);
const hardware=id=>/^hw_realization_(?:glue|supply|switch|front_switch|integrated_switch|strip|profile)$/.test(id)||/^hw_(?:intago|gral)_runner_\d+$/.test(id)||/^hw_(?:intar|gral|wior)_drawer_\d+$/.test(id)||/^hw_gral_drawer_\d+_[nhkm]\d+$/.test(id)||/^hw_bivert_(?:drawer|runner)_\d+$/.test(id)||/^hw_bimeb_pb_3d0shx18_\d+_h$/.test(id)
 ||id==='hw_realization_profile_3m'
 ||/^hw_realization_kitchen_(?:rack_(?:black|chrome|effect)|rack2_(?:white|v3black|v3chrome|v3effect))_(?:450|[4-9]00)$/.test(id)
 ||/^hw_gtv_(?:ua_hexa_\d+(?:_\d+)?_20m|uz_819\d{3}_20)$/.test(id)
 ||/^hw_realization_kitchen_(?:nerka|magic_corner|rack|rack2|cutlery(?:_[345789]00)?|sorter|seal|servo|switch|dimmer|mill|junior|hpl)$/.test(id)
 ||/^hw_simal_(?:mirror_4|shelf_6|f1_optiwhite|f11_mirror|f11_lacobel)$/.test(id)
 ||/^hw_rik_pb_axispro_(?:p2o_)?kpl\d+[abcd][12]?$/.test(id)
 ||/^hw_rik_pb_0fpo18_\d+$/.test(id)
 ||/^hw_(?:wip_drawer_320[mkhn]\d+(?:c15)?_(?:white|grey)|bimeb_pk_p_h45_\d+_gx)$/.test(id)
 ||['hw_realization_silicone','hw_realization_cutout_silicone','hw_realization_cleaner','hw_realization_film','hw_realization_counter_pcv','hw_realization_counter_profile_angle','hw_realization_counter_profile_straight','hw_seed_gtv_hexa_96_black','hw_seed_blum_tipon_long_956a1004','hw_belmeb_double_450_65_white','hw_belmeb_double_500_65_white','hw_belmeb_double_550_65_white'].includes(id);
const material=id=>/^m_kitchen_(?:alaska|cash|anth|acrylic|lacquer|wide|wide_egger|hpl|panel|panel_hpl)$/.test(id)||/^m_drawer_bottom_(?:10|16)_(?:white|grey)$/.test(id);
const legacyBasicMaterials={
 m1:[280,'Cena startowa — sprawdzić przed realną ofertą.'],
 m2:[380,'Cena startowa za m² gotowego frontu.'],
 m3:[450,'Cena startowa za m² gotowego frontu.'],
 m6:[420,'Cena startowa za całą sztukę blatu 4,1 m.'],
 m_worktop_d4225_ov:[533,'Cena startowa brutto za całą sztukę, 130 zł/mb × 4,1 m. Oferta Kosmaz z 02.12.2026. Sprawdź przed wyceną.'],
 m_worktop_f800_st9:[666.65,'Cena startowa brutto za całą sztukę. Oferta Meble.pl z 02.12.2026. Sprawdź przed wyceną.'],
};
const support=id=>/^hw_bivert_axilo_(?:60|80|100|125|150|180|200)$/.test(id)||/^hw_bivert_camar806_(?:left|right|cover_left|cover_right)$/.test(id)||/^hw_schach_camar816_(?:left|right|cover_white)$/.test(id)||['hw_bivert_cargo_51262','hw_bivert_cargo_51264'].includes(id);
const hinge=id=>/^hw_bivert_blum_(?:71t3550_173l6100|70t3550|71t3750|70t3750|71t7550|70t7550|173l6100)$/.test(id);
const lift=new Set(["hw_gral_lift_duo_37366612","hw_stolmet_lift_duo_37366632","hw_bivert_lift_12528","hw_bivert_lift_12637","hw_bivert_lift_12699","hw_bivert_lift_13076","hw_bivert_lift_13121","hw_bivert_lift_13123","hw_bivert_lift_13125","hw_bivert_lift_13127","hw_bivert_lift_13130","hw_bivert_lift_13132","hw_bivert_lift_121426","hw_bivert_lift_121427","hw_bivert_lift_121428","hw_bivert_lift_121430","hw_bivert_lift_121431","hw_bivert_lift_121432","hw_bivert_lift_121433","hw_bivert_lift_121861","hw_bivert_lift_121862","hw_bivert_lift_125548","hw_bivert_lift_131593","hw_bivert_lift_132821","hw_bivert_lift_140167","hw_bivert_lift_140170","hw_bivert_lift_140506","hw_bivert_lift_148022","hw_bivert_lift_148023","hw_bivert_lift_148024","hw_bivert_lift_148025","hw_bivert_lift_148026","hw_bivert_lift_148027","hw_bivert_lift_148028","hw_bivert_lift_148035","hw_bivert_lift_148036","hw_bivert_lift_148040","hw_bivert_lift_148041","hw_bivert_lift_148042","hw_bivert_lift_148043","hw_bivert_lift_148044","hw_bivert_lift_148045","hw_bivert_lift_148046","hw_bivert_lift_148047","hw_bivert_lift_148049","hw_bivert_lift_148136","hw_bivert_lift_156400","hw_bivert_lift_156401","hw_bivert_lift_156402","hw_bivert_lift_156403","hw_bivert_lift_156404","hw_bivert_lift_156405","hw_bivert_lift_156406","hw_bivert_lift_156407","hw_bivert_lift_156408","hw_bivert_lift_156410","hw_bivert_lift_156918","hw_bivert_lift_156935"]);
// Exact pre-31.12.2026 public offers. Compare the entire normalized row before replacing it.
// IDs retain their historic shop prefixes. The supplier is determined by supplierId only.
const previousOffers=[
 // Pre-REJS-store starter records. Match every field before changing or retiring a row.
 ["hw_realization_kitchen_rack","","belmeb","Belmeb",80.27,98.73,118.48,96.33,19.75,20,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://www.belmeb.pl/18210-ociekarkaosaczarka-jednopoziomowa-600-profil-pod-plecowke-metal-chrom.html","Rejs","Ociekarka jednopoziomowa 600"],
 ["hw_realization_kitchen_rack2","","ntm","NTM",33.74,41.5,49.8,40.49,8.3,20,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://ntmakcesoriameblowe.pl/pl/p/Ociekarka-REJS-Variant-1-60-biala-dwupoziomowa/3974","Rejs","Ociekarka dwupoziomowa 600"],
 ["hw_realization_kitchen_cutlery","","belmeb","Belmeb",19.58,24.08,28.9,23.5,4.82,20.02,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://www.belmeb.pl/16327-wklad-na-sztucce-pro-do-szuflady-600-530x490-bialy.html","Rejs","Wkład na sztućce PRO 600"],
 ["hw_realization_kitchen_sorter","","stolmet","Stolmet",147.12,180.96,217.15,176.54,36.19,20,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://stolmet.pl/pl/producer/REJS/41","Rejs","Segregator PRAKTIKO 600"],
 ["hw_realization_kitchen_rack_nomet","W-2508-600.G2","bivert","Bivert",93.61,115.14,138.17,112.33,23.03,20,"2026-12-31","current","https://bivert.pl/nomet-ociekarka-jednopoziomowa-600-g2-chrom-w-2508%2C3%2C2512%2C136003","Nomet","Ociekarka jednopoziomowa 600 chrom"],
 ["hw_realization_kitchen_rack2_nomet","W-2507-600A.G2","bivert","Bivert",74.54,91.69,110.03,89.46,18.34,20,"2026-12-31","current","https://bivert.pl/nomet-ociekarka-dwupoziomowa-standard-600-g2-chr%2C3%2C1661%2C135992","Nomet","Ociekarka dwupoziomowa 600 chrom"],
 ["hw_realization_kitchen_cutlery_peka","07.6014.CL","bivert","Bivert",45.61,56.1,67.32,54.73,11.22,20,"2026-12-31","current","https://bivert.pl/wklad-classico-kristall-600-540x490-czarny%2C3%2C1662%2C121506","Peka","Wkład na sztućce CLASSICO KRISTALL 600, 540 × 490 mm"],
 ["hw_realization_kitchen_sorter_gtv","PB-AS-600-2X15","mago","MAGO",80.24,98.69,118.43,96.28,19.74,20,"2026-12-31","current","https://magolodz.pl/segregatory-na-smieci/12451-kosz-do-segregacji-smieci-2x15l-gtv-axispace-600-antracyt-5902801478147.html","GTV","Segregator AXISPACE 600 antracyt, 2 × 15 l"],
 ["hw_gtv_ua_hexa_64_20m","UA-HEXA-64-20M","bimeb","BIMEB",4.73,5.82,6.98,5.67,1.16,19.93,"2026-12-13","current","Cena startowa brutto za sztukę. L 96 mm · rozstaw 64 mm · aluminium, czarny mat, krawędziowy. Źródło ceny: https://bimeb.pl/pl/products/uchwyt-meblowy-aluminiowy-gtv-hexa-64-mm-czarny-mat-u145-4416.html"],
 ["hw_gtv_ua_hexa_256_596_20m","UA-HEXA-256-596-20M","bimeb","BIMEB",21.35,26.26,31.51,25.62,5.25,19.99,"2026-12-13","current","Cena startowa brutto za sztukę. L 596 mm · rozstaw 2 × 256 mm · aluminium, czarny mat, krawędziowy. Źródło ceny: https://bimeb.pl/pl/products/uchwyt-meblowy-krawedziowy-gtv-hexa-596-mm-rozstaw-2-x-256-mm-czarny-mat-12131.html"],
 ["hw_gtv_ua_hexa_352_796_20m","UA-HEXA-352-796-20M","rik","RiK Akcesoria meblowe",20.02,24.62,29.54,24.02,4.92,19.98,"2026-12-13","current","Cena startowa brutto za sztukę. L 796 mm · rozstaw 2 × 352 mm · aluminium, czarny mat, krawędziowy. Źródło ceny: https://e-rik.pl/produkt/uchwyt-krawedziowy-hexa-czarny-796mm/"],
 ["hw_gtv_uz_819096_20","UZ-819096-20","art_meb","Art-Meb",6.93,8.53,10.24,8.33,1.71,20.05,"2026-12-13","current","Cena startowa brutto za sztukę. L 129 mm · rozstaw 96 mm · ZnAl, czarny, nakładany. Źródło ceny: https://sklep-art-meb.pl/pl/p/Uchwyt-meblowy-UZ-819096-20-czarny/5712"],
 ["hw_gtv_uz_819128_20","UZ-819128-20","rik","RiK Akcesoria meblowe",6.15,7.57,9.08,7.38,1.51,19.95,"2026-12-13","current","Cena startowa brutto za sztukę. L 161 mm · rozstaw 128 mm · ZnAl, czarny, nakładany. Źródło ceny: https://e-rik.pl/produkt/uchwyt-meblowy-uz-819-l-128-czarny/"],
 ["hw_gtv_uz_819160_20","UZ-819160-20","belmeb","Belmeb",8.28,10.18,12.22,9.93,2.04,20.04,"2026-12-13","current","Cena startowa brutto za sztukę. L 193 mm · rozstaw 160 mm · ZnAl, czarny, nakładany. Źródło ceny: https://www.belmeb.pl/14216-uchwyt-meblowy-uz-819-160mm-czarny.html"],
 ["hw_gtv_uz_819192_20","UZ-819192-20","rik","RiK Akcesoria meblowe",8.89,10.94,13.13,10.67,2.19,20.02,"2026-12-13","current","Cena startowa brutto za sztukę. L 225 mm · rozstaw 192 mm · ZnAl, czarny, nakładany. Źródło ceny: https://e-rik.pl/produkt/uchwyt-meblowy-uz-819-l-192-czarny/"],
 ["hw_gtv_uz_819256_20","UZ-819256-20","rik","RiK Akcesoria meblowe",10.56,12.99,15.59,12.67,2.6,20.02,"2026-12-13","current","Cena startowa brutto za sztukę. L 289 mm · rozstaw 256 mm · ZnAl, czarny, nakładany. Źródło ceny: https://e-rik.pl/produkt/uchwyt-meblowy-uz-819-l-256-czarny/"],
 ["hw_gtv_uz_819320_20","UZ-819320-20","rik","RiK Akcesoria meblowe",10.75,13.22,15.86,12.89,2.64,19.97,"2026-12-13","current","Cena startowa brutto za sztukę. L 353 mm · rozstaw 320 mm · ZnAl, czarny, nakładany. Źródło ceny: https://e-rik.pl/produkt/uchwyt-meblowy-uz-819-l-320-czarny/"],
 ["hw_gtv_uz_819416_20","UZ-819416-20","rik","RiK Akcesoria meblowe",19.72,24.26,29.11,23.67,4.85,19.99,"2026-12-13","current","Cena startowa brutto za sztukę. L 439 mm · rozstaw 416 mm · ZnAl, czarny, nakładany. Źródło ceny: https://e-rik.pl/produkt/uchwyt-meblowy-gtv-819-c416-mm-l439-mm-znal-czarny/"],
 ["hw_realization_kitchen_switch","","mexle","Mexle",13.81,16.99,20.39,16.58,3.4,20.01,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://mexle.pl/pl/p/Przelacznik-kolyskowy-Loox5-Czarny/1541"],
 ["hw_realization_kitchen_dimmer","","bimeb","BIMEB",16.16,19.88,23.86,19.4,3.98,20.02,"2026-12-23","review","Orientacyjna kwota zakupu brutto. Sprawdź model, stronę i wymiary przed zamówieniem. https://bimeb.pl/pl/products/wlacznik-bezdotykowy-gtv-sciemnialny-do-profili-led-z-konektorem-cob-i-przewodem-2m-2x0-20-12v-24v-max-3a-7725.html"],
 ["hw_intago_runner_4258","PK-P-H45-450-GX","intago","Intago",19.51,24,28.8,23.41,4.8,20,"2026-11-24","current","Cena startowa brutto 2026-11-24 za parę L+P. https://www.intago.com.pl/prowadnica-kulkowa-gtv-l-450mm-push-to-open,id4258.html"],
 ["hw_bimeb_pb_3d0shx18_250_h","PB-3D0SHX18-250-H","bimeb","BIMEB",23.77,29.24,35.09,28.53,5.85,20.01,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-250-mm-z-cichym-domykiem-1303.html"],
 ["hw_bimeb_pb_3d0shx18_300_h","PB-3D0SHX18-300-H","bimeb","BIMEB",22.67,27.89,33.47,27.21,5.58,20.01,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-300-mm-z-cichym-domykiem-1217.html"],
 ["hw_bimeb_pb_3d0shx18_350_h","PB-3D0SHX18-350-H","bimeb","BIMEB",21.75,26.75,32.1,26.1,5.35,20,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-350-mm-z-cichym-domykiem-600.html"],
 ["hw_bimeb_pb_3d0shx18_400_h","PB-3D0SHX18-400-H","bimeb","BIMEB",24.86,30.58,36.7,29.84,6.12,20.01,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-400-mm-z-cichym-domykiem-601.html"],
 ["hw_bimeb_pb_3d0shx18_450_h","PB-3D0SHX18-450-H","bimeb","BIMEB",26.03,32.02,38.42,31.24,6.4,19.99,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-450-mm-z-cichym-domykiem-602.html"],
 ["hw_bimeb_pb_3d0shx18_500_h","PB-3D0SHX18-500-H","bimeb","BIMEB",25.14,30.92,37.1,30.16,6.18,19.99,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-500-mm-z-cichym-domykiem-603.html"],
 ["hw_bimeb_pb_3d0shx18_550_h","PB-3D0SHX18-550-H","bimeb","BIMEB",31.1,38.25,45.9,37.32,7.65,20,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-550-mm-z-cichym-domykiem-604.html"],
 ["hw_bimeb_pb_3d0shx18_600_h","PB-3D0SHX18-600-H","bimeb","BIMEB",38.89,47.84,57.41,46.67,9.57,20,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P ze sprzęgłami. https://bimeb.pl/pl/products/prowadnica-dolnego-montazu-ze-spowalniaczem-3d-gtv-modern-slide-tandem-oshx-sprzegla-600-mm-z-cichym-domykiem-1301.html"],
 ["hw_bimeb_pk_p_h45_300_gx","PK-P-H45-300-GX","bimeb","BIMEB",17.67,21.73,26.08,21.2,4.35,20.02,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P. https://bimeb.pl/pl/products/prowadnica-gtv-gx-kulkowa-h45-l300-mm-push-to-open-pelny-wysuw-4433.html"],
 ["hw_bimeb_pk_p_h45_350_gx","PK-P-H45-350-GX","bimeb","BIMEB",19.75,24.29,29.15,23.7,4.86,20.01,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P. https://bimeb.pl/pl/products/prowadnica-gtv-gx-kulkowa-h45-l350-mm-push-to-open-pelny-wysuw-4434.html"],
 ["hw_bimeb_pk_p_h45_400_gx","PK-P-H45-400-GX","bimeb","BIMEB",20.04,24.65,29.58,24.05,4.93,20,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P. https://bimeb.pl/pl/products/prowadnica-gtv-gx-kulkowa-h45-l400-mm-push-to-open-pelny-wysuw-7905.html"],
 ["hw_bimeb_pk_p_h45_500_gx","PK-P-H45-500-GX","bimeb","BIMEB",28.89,35.54,42.65,34.67,7.11,20.01,"2026-11-23","current","Cena startowa brutto 2026-11-23 za parę L+P. https://bimeb.pl/pl/products/prowadnica-gtv-gx-kulkowa-h45-l500-mm-push-to-open-pelny-wysuw-7906.html"],
 ["hw_rik_pb_axispro_kpl250a1","PB-AXISPRO-KPL250A1","rik","RiK Akcesoria meblowe",53.84,66.22,79.46,64.6,13.24,19.99,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-250-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl250b1","PB-AXISPRO-KPL250B1","rik","RiK Akcesoria meblowe",58.94,72.5,87,70.73,14.5,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-250-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl250c1","PB-AXISPRO-KPL250C1","rik","RiK Akcesoria meblowe",69.08,84.97,101.96,82.89,16.99,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-250-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl250d1","PB-AXISPRO-KPL250D1","rik","RiK Akcesoria meblowe",72.11,88.69,106.43,86.53,17.74,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-250-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl300a1","PB-AXISPRO-KPL300A1","rik","RiK Akcesoria meblowe",56.29,69.24,83.09,67.55,13.85,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-300-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl300b1","PB-AXISPRO-KPL300B1","rik","RiK Akcesoria meblowe",61.31,75.41,90.49,73.57,15.08,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-300-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl300c1","PB-AXISPRO-KPL300C1","rik","RiK Akcesoria meblowe",71.15,87.51,105.01,85.37,17.5,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-300-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl300d1","PB-AXISPRO-KPL300D1","rik","RiK Akcesoria meblowe",74.17,91.23,109.48,89.01,18.25,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-300-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl350a1","PB-AXISPRO-KPL350A1","rik","RiK Akcesoria meblowe",60.37,74.26,89.11,72.45,14.85,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-350-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl350b1","PB-AXISPRO-KPL350B1","rik","RiK Akcesoria meblowe",64.33,79.13,94.96,77.2,15.83,20.01,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-350-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl350c1","PB-AXISPRO-KPL350C1","rik","RiK Akcesoria meblowe",73.98,91,109.2,88.78,18.2,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-350-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl350d1","PB-AXISPRO-KPL350D1","rik","RiK Akcesoria meblowe",77.87,95.78,114.94,93.45,19.16,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-350-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl400a1","PB-AXISPRO-KPL400A1","rik","RiK Akcesoria meblowe",63.11,77.62,93.14,75.72,15.52,19.99,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-400-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl400b1","PB-AXISPRO-KPL400B1","rik","RiK Akcesoria meblowe",67.17,82.62,99.14,80.6,16.52,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-400-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl400c1","PB-AXISPRO-KPL400C1","rik","RiK Akcesoria meblowe",79.76,98.1,117.72,95.71,19.62,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-400-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl400d1","PB-AXISPRO-KPL400D1","rik","RiK Akcesoria meblowe",82.02,100.89,121.07,98.43,20.18,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-400-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl450a1","PB-AXISPRO-KPL450A1","rik","RiK Akcesoria meblowe",65.2,80.2,96.24,78.24,16.04,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-450-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl450b1","PB-AXISPRO-KPL450B1","rik","RiK Akcesoria meblowe",69.64,85.66,102.79,83.57,17.13,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-450-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl450c1","PB-AXISPRO-KPL450C1","rik","RiK Akcesoria meblowe",79.85,98.22,117.86,95.82,19.64,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-450-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl450d1","PB-AXISPRO-KPL450D1","rik","RiK Akcesoria meblowe",84.39,103.8,124.56,101.27,20.76,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-450-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl500a1","PB-AXISPRO-KPL500A1","rik","RiK Akcesoria meblowe",67.54,83.08,99.7,81.06,16.62,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-500-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl500b1","PB-AXISPRO-KPL500B1","rik","RiK Akcesoria meblowe",70.5,86.71,104.05,84.59,17.34,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-500-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl500c","PB-AXISPRO-KPL500C","rik","RiK Akcesoria meblowe",82.88,101.94,122.33,99.46,20.39,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-500-mm-antracyt-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl500d1","PB-AXISPRO-KPL500D1","rik","RiK Akcesoria meblowe",86.48,106.37,127.64,103.77,21.27,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-500-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl550a1","PB-AXISPRO-KPL550A1","rik","RiK Akcesoria meblowe",71.15,87.51,105.01,85.37,17.5,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-550-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl550b1","PB-AXISPRO-KPL550B1","rik","RiK Akcesoria meblowe",73.98,91,109.2,88.78,18.2,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-550-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl550c1","PB-AXISPRO-KPL550C1","rik","RiK Akcesoria meblowe",86.96,106.96,128.35,104.35,21.39,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-550-mm-biala-wysoka-h167-gtv/"],
 ["hw_rik_pb_axispro_kpl550d1","PB-AXISPRO-KPL550D1","rik","RiK Akcesoria meblowe",90.92,111.83,134.2,109.11,22.37,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-550-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_kpl600a1","PB-AXISPRO-KPL600A1","rik","RiK Akcesoria meblowe",74.67,91.84,110.21,89.6,18.37,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-600-mm-biala-niska-h84-gtv/"],
 ["hw_rik_pb_axispro_kpl600b1","PB-AXISPRO-KPL600B1","rik","RiK Akcesoria meblowe",77.77,95.66,114.79,93.33,19.13,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-600-mm-biala-srednia-h116-gtv/"],
 ["hw_rik_pb_axispro_kpl600d1","PB-AXISPRO-KPL600D1","rik","RiK Akcesoria meblowe",95.56,117.54,141.05,114.67,23.51,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-axis-pro-600-mm-biala-bardzo-wysoka-h199-gtv/"],
 ["hw_rik_pb_axispro_p2o_kpl300b1","PB-AXISPRO-P2O-KPL300B1","rik","RiK Akcesoria meblowe",67.51,83.04,99.65,81.02,16.61,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-300-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl300c1","PB-AXISPRO-P2O-KPL300C1","rik","RiK Akcesoria meblowe",78.36,96.38,115.66,94.03,19.28,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-300-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl300d1","PB-AXISPRO-P2O-KPL300D1","rik","RiK Akcesoria meblowe",81.68,100.47,120.56,98.02,20.09,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h199-mm-300-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl350b1","PB-AXISPRO-P2O-KPL350B1","rik","RiK Akcesoria meblowe",70.85,87.15,104.58,85.02,17.43,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-350-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl350c1","PB-AXISPRO-P2O-KPL350C1","rik","RiK Akcesoria meblowe",81.47,100.21,120.25,97.76,20.04,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-350-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl350d1","PB-AXISPRO-P2O-KPL350D1","rik","RiK Akcesoria meblowe",65.28,80.3,96.36,78.34,16.06,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h200-mm-350-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl400b1","PB-AXISPRO-P2O-KPL400B1","rik","RiK Akcesoria meblowe",72.28,88.91,106.69,86.74,17.78,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-400-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl400c1","PB-AXISPRO-P2O-KPL400C1","rik","RiK Akcesoria meblowe",83.84,103.12,123.74,100.6,20.62,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-400-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl400d1","PB-AXISPRO-P2O-KPL400D1","rik","RiK Akcesoria meblowe",88.28,108.58,130.3,105.93,21.72,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h199-mm-400-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl450b1","PB-AXISPRO-P2O-KPL450B1","rik","RiK Akcesoria meblowe",73.21,90.05,108.06,87.85,18.01,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-450-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl450c1","PB-AXISPRO-P2O-KPL450C1","rik","RiK Akcesoria meblowe",83.94,103.25,123.9,100.73,20.65,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-450-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl450d1","PB-AXISPRO-P2O-KPL450D1","rik","RiK Akcesoria meblowe",88.71,109.11,130.93,106.45,21.82,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h199-mm-450-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl500b1","PB-AXISPRO-P2O-KPL500B1","rik","RiK Akcesoria meblowe",69.06,84.94,101.93,82.87,16.99,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-500-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl500c1","PB-AXISPRO-P2O-KPL500C1","rik","RiK Akcesoria meblowe",80.87,99.47,119.36,97.04,19.89,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-500-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl500d1","PB-AXISPRO-P2O-KPL500D1","rik","RiK Akcesoria meblowe",86.94,106.94,128.33,104.33,21.39,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h199-mm-500-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl550b1","PB-AXISPRO-P2O-KPL550B1","rik","RiK Akcesoria meblowe",81.47,100.21,120.25,97.76,20.04,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h116-mm-550-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl550c1","PB-AXISPRO-P2O-KPL550C1","rik","RiK Akcesoria meblowe",95.75,117.77,141.32,114.89,23.55,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h167-mm-550-mm-push-to-open-pelny-wysuw-bialy/"],
 ["hw_rik_pb_axispro_p2o_kpl550d","PB-AXISPRO-P2O-KPL550D","rik","RiK Akcesoria meblowe",100.12,123.15,147.78,120.15,24.63,20,"2026-11-23","current","Komplet okuć L+P, mocowania tylne i frontowe; dno i tył16 mm liczone osobno. https://e-rik.pl/produkt/szuflada-gtv-axis-pro-h199-mm-550-mm-push-to-open-pelny-wysuw-antracyt/"],
 ["hw_wior_drawer_12212","T60H4570","wior","Wiór",54.87,67.49,80.99,65.85,13.5,20,"2026-11-24","current","Komplet jednostek i zabieraków L+P wg wskazanego SKU; reling synchronizacji opcjonalny, poza kompletem. OEM zaleca dla optymalnego działania masę całkowitą 35–70 kg. Automatyczny dobór według nośności i długości to standard właściciela. https://wior.pl/merivobox-pojedyncze-elementy/12212-blum-t60h4570-zestaw-jednostka-tip-on-blumotion-zabierak-adapter-do-merivobox-typ-l5-dl-nl-450-650-mm-calkowita-wag-9009494470680.html"],
 ["hw_wior_drawer_12214","T60H4140","wior","Wiór",54.87,67.49,80.99,65.85,13.5,20,"2026-11-24","current","Komplet jednostek i zabieraków L+P wg wskazanego SKU; reling synchronizacji opcjonalny, poza kompletem. OEM zaleca dla optymalnego działania masę całkowitą powyżej10–20 kg. Automatyczny dobór według nośności i długości to standard właściciela. https://wior.pl/merivobox-pojedyncze-elementy/12214-blum-t60h4140-zestaw-jednostka-tip-on-blumotion-zabierak-adapter-do-merivobox-typ-s1-dl-nl-270-349-mm-calkowita-wag-9009494470635.html"]
];

function updateHardware(model,candidate,added){
 const offers=new Map(candidate.hardware.map(row=>[row.id,row]));
 const existing=new Map(model.hardware.map((row,i)=>[row.id,i]));
 const withdrawn=new Set();
 for(const [id,symbol,supplierId,priceSource,catalogPriceNet,catalogPriceGross,price,quotePriceNet,marginGross,effectiveMarkupPercent,priceUpdatedAt,priceStatus,note,manufacturer,name] of previousOffers){
  const target=name?id.replace(/_(nomet|peka|gtv)$/,''):id;
  const index=existing.get(id),fresh=offers.get(target),row=model.hardware[index];
  if(!row||!fresh||row.supplierId!==supplierId)continue;
  if(name ? fresh.supplierId!=='rejs'||fresh.priceUpdatedAt!=='2027-01-01'
          : fresh.priceUpdatedAt!=='2026-12-31'||!['bivert','mago'].includes(fresh.supplierId))continue;
  const supplier=model.suppliers.find(s=>s.id===fresh.supplierId);
  if(!supplier?.active||supplier.defaultDiscountPercent!==0)continue;
  const previous={...fresh,...(name?{id,manufacturer,name}:{}),symbol,supplierId,priceSource,catalogPriceNet,catalogPriceGross,price,quotePriceNet,
   purchasePriceNet:catalogPriceNet,purchasePriceGross:catalogPriceGross,purchasePrice:catalogPriceGross,quotePriceGross:price,
   marginGross,effectiveMarkupPercent,priceUpdatedAt,priceStatus,note,
   supplierPrices:[{supplierId,catalogPriceNet,catalogPriceGross,enteredPriceType:'gross',priceDate:priceUpdatedAt,priceStatus,useForQuote:true}]};
  if(['hw_realization_kitchen_switch','hw_realization_kitchen_dimmer'].includes(id))previous.markupPercent=20;
  if(!equal(row,previous))continue;
  if(target!==id){
   if(!existing.has(target)&&!model.hardware.some(r=>r.manufacturer==='Rejs'&&r.symbol===fresh.symbol))continue;
   if(model.hardware.some(other=>other.bundleItems?.some(part=>Object.values(part).includes(id))))continue;
   withdrawn.add(id);
  }else model.hardware[index]=copy(fresh);
  (added.hardware??=[]).push(id);
 }
 // Keep REJS kitchen equipment and private prices. Retire only drawer systems and runners.
 if(!['rack','rack2','sorter','cutlery'].every(key=>offers.has('hw_realization_kitchen_'+key)))return;
 model.hardware=model.hardware.filter(row=>{
  if(withdrawn.has(row.id))return false;
  if(!/^rejs$/i.test(String(row.manufacturer||'').trim()))return true;
  if(row.hardwareCategory!=='Szuflady / prowadnice'&&!/^hw_(?:seed_rejs_comfort_box_|(?:bimeb|mf)_rejs_th03_)/i.test(row.id))return true;
  (added.hardware??=[]).push(row.id);
  return false;
 });
}
// Read-only proof for two installations starting across the same approved
// upgrade. The remote must equal the exact migration plan from this code;
// changed private prices, unrelated rows or an arbitrary remote seed refuse.
export function matchesApprovedPricingAdditions({current,remote,candidate,contract}){
 contract.validateBundle(remote);
 const plan=planPricingFactoryAdditions({current,candidate,contract});
 return !!plan&&equal(plan.model,remote);
}
export function planPricingFactoryAdditions({current,candidate,contract:c}){
 c.validateBundle(current);c.validateBundle(candidate);
 const model=copy(current),added={};
 function append(domain,rows,key=row=>row.id){
  const seen=new Set(model[domain].map(key));
  for(const row of rows){const id=key(row);if(seen.has(id))continue;seen.add(id);model[domain].push(copy(row));(added[domain]??=[]).push(id);}
 }
 const approvedHardware=candidate.hardware.filter(row=>hardware(row.id)||support(row.id)||hinge(row.id)||lift.has(row.id));
 append('materials',candidate.materials.filter(row=>material(row.id)));
 const approvedLabor=candidate.labor.filter(row=>labor.has(row.id)||row.id.startsWith('realization_'));
 const hourly=row=>row.isHourlyRate||row.systemRate||row.category==='Stawki godzinowe';
 const rateCode=row=>row.rateKey||row.rateCode||row.rateType;
 const existingRates=new Set(model.labor.filter(hourly).map(rateCode));
 const requiredRates=new Set(approvedLabor.filter(row=>row.pricingMode!=='fixed'&&row.rateType).map(row=>row.rateType));
 // References use the rate code, not the factory row ID: a private rate with
 // that code (including an explicit zero) already satisfies the dependency.
 append('labor',candidate.labor.filter(row=>hourly(row)&&requiredRates.has(rateCode(row))&&!existingRates.has(rateCode(row))));
 append('labor',approvedLabor);
 const symbol=row=>String(row.symbol||'').trim().toUpperCase();
 const existingHandles=new Set(current.hardware.filter(row=>String(row.manufacturer||'').trim().toUpperCase()==='GTV').map(symbol));
 const existingRejs=new Set(current.hardware.filter(row=>/^rejs$/i.test(String(row.manufacturer).trim())&&symbol(row)).map(symbol));
 append('hardware',approvedHardware.filter(row=>{
  if(row.manufacturer==='Rejs')return !existingRejs.has(symbol(row));
  return !/^hw_(?:gtv_(?:ua_hexa|uz_819)|seed_gtv_hexa)/.test(row.id)||!existingHandles.has(symbol(row));
 }));
 const suppliers=new Set(approvedHardware.map(row=>row.supplierId));
 append('suppliers',candidate.suppliers.filter(row=>suppliers.has(row.id)));
 const manufacturers=new Set(approvedHardware.map(row=>row.manufacturer));
 append('manufacturers',candidate.manufacturers.filter(name=>manufacturers.has(name)),name=>name);
 const categories=new Set(approvedHardware.map(row=>row.hardwareCategory));
 append('categories',candidate.categories.filter(name=>categories.has(name)),name=>name);
 const required=new Set(approvedHardware.flatMap(row=>Object.keys(row.technicalParams||{}).map(key=>row.hardwareCategory+'\0'+key)));
 append('technicalParams',candidate.technicalParams.filter(row=>required.has(row.category+'\0'+row.key)),row=>row.category+'\0'+row.key);
 // A pre-update enum may lack a new approved profile/colour. Append only the
 // values actually used by these hardware entries; never reset a private
 // definition, remove choices, or reinterpret its field type.
 const extended=new Set();
 for(const item of approvedHardware)for(const [key,value]of Object.entries(item.technicalParams||{})){
  const row=model.technicalParams.find(row=>row.category===item.hardwareCategory&&row.key===key);
  if(row?.fieldType!=='text'||!row.options?.length||!value.value||row.options.includes(value.value))continue;
  row.options.push(value.value);extended.add(row.id);
  const id=row.category+'\0'+row.key;
  if(!added.technicalParams?.includes(id))(added.technicalParams??=[]).push(id);
 }
 // Verify the additive promise independently of the ID matching above.
 for(const domain of Object.keys(current)){
  if(!Array.isArray(current[domain])){if(!equal(model[domain],current[domain]))fail('LF_FACTORY_EXISTING_CHANGED');continue;}
  const prefix=model[domain].slice(0,current[domain].length);
  if(domain==='technicalParams')for(const [index,row]of current[domain].entries()){
   if(!extended.has(row.id))continue;
   if(!equal(prefix[index].options.slice(0,row.options.length),row.options))fail('LF_FACTORY_EXISTING_CHANGED');
   prefix[index]={...prefix[index],options:row.options};
  }
  if(!equal(prefix,current[domain]))fail('LF_FACTORY_EXISTING_CHANGED');
 }
 // Replace only the exact published starter rows. Manual values (including
 // zero), custom supplier rows, names, notes and deletion remain authoritative.
 for(const [id,[price,note]] of Object.entries(legacyBasicMaterials)){
  const index=current.materials.findIndex(row=>row.id===id),fresh=candidate.materials.find(row=>row.id===id);
  if(index<0||!fresh)continue;
  const existing=current.materials[index],previous={...fresh,price,note};
  if(existing.priceUserEditedAt==='')previous.priceUserEditedAt='';
  for(const key of ['purchasePrice','purchaseVat','purchaseEstimated','markupPercent','pricingMode'])delete previous[key];
  if(equal(existing,previous)&&!equal(existing,fresh)){
   model.materials[index]=copy(fresh);
   (added.materials??=[]).push(id);
  }
 }
 // Only exact prior factory prices qualify. A private edit of any field
 // (including the supplier, markup, packaging or notes) wins unchanged.
 const earlierLed={
  strip:[23.76,19.32,3.96,20],profile:[10.49,8.53,1.75,20.02],
  supply:[72,58.54,12,20],switch:[36,29.27,6,20],front_switch:[36,29.27,6,20],integrated_switch:[36,29.27,6,20],
  kitchen_switch:[20.17,16.4,3.36,19.99],kitchen_dimmer:[24.42,19.85,4.07,20],kitchen_seal:[12.29,9.99,2.05,20.02]
 };
 for(const [domain,ids] of [['materials',['m4','m5','m7']],['hardware',Object.keys(earlierLed).map(k=>'hw_realization_'+k)],
  ['labor',['labor_vertical_partition_long','realization_sink','realization_sink_under','realization_silicone','realization_read_cut','realization_own_cut']]]){
  for(const id of ids){
   const index=current[domain].findIndex(row=>row.id===id);
   const fresh=candidate[domain].find(row=>row.id===id);
   if(index<0||!fresh)continue;
   const existing=current[domain][index],previous=copy(fresh);
   let older=null;
   if(domain==='materials'){
    delete previous.purchasePrice;
    if(existing.priceUserEditedAt==='')previous.priceUserEditedAt='';
    if(id==='m4'){previous.manufacturer='Start';previous.note='Cena startowa za m² pleców.';}
    else{
     delete previous.pricingMode;
     delete previous.markupPercent;
     previous.price=id==='m5'?10:20;
     older=copy(previous);
     previous.purchasePrice=fresh.purchasePrice;
    }
   }else if(domain==='labor'){
    if(id==='labor_vertical_partition_long'){
     previous.timeBlockHours=0.5;previous.defaultMultiplier=1.25;delete previous.customTime;
    }else if(id==='realization_sink_under'){
     previous.timeBlockHours=1;previous.defaultMultiplier=2;delete previous.customTime;
    }else if(['realization_sink','realization_silicone'].includes(id))previous.timeBlockHours=0.5;
    else previous.rateType='specialist';
   }else{
    const key=id.slice('hw_realization_'.length);
    const [price,quotePriceNet,marginGross,effectiveMarkupPercent]=earlierLed[key];
    Object.assign(previous,{technicalParams:{},markupPercent:20,price,quotePriceGross:price,quotePriceNet,marginGross,effectiveMarkupPercent});
    if(!['strip','kitchen_switch','kitchen_dimmer','kitchen_seal'].includes(key))previous.manufacturer='';
    const symbol=id==='hw_realization_strip'?'REALIZATION-STRIP':'REALIZATION-PROFILE';
    if(['strip','profile'].includes(key))older=Object.assign(copy(previous),{symbol,manufacturer:'',supplierId:'local',priceSource:'Hurtownia lokalna',note:'',
     supplierPrices:[{supplierId:'local',catalogPriceNet:24.39,catalogPriceGross:30,enteredPriceType:'gross',priceDate:'2026-11-29',priceStatus:'current',useForQuote:true}],
     catalogPriceNet:24.39,catalogPriceGross:30,purchasePriceNet:24.39,purchasePriceGross:30,purchasePrice:30,
     quotePriceNet:29.27,quotePriceGross:36,price:36,marginGross:6,effectiveMarkupPercent:20,priceUpdatedAt:'2026-11-29'});
   }
   if((!equal(existing,previous)&&!(older&&equal(existing,older)))||equal(existing,fresh))continue;
   model[domain][index]=copy(fresh);
   (added[domain]??=[]).push(id);
  }
 }
 updateHardware(model,candidate,added);
 c.validateBundle(model);
 return Object.keys(added).length?{model,added}:null;
}
