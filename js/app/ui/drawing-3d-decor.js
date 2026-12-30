// Private offline swatch book. Only validated WebP bytes enter the local media cache.
(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const digest='7aca5b3298afff355b825497a57c2dea0b05990f0adcd27b4765aa42cfbc0b1d';
  const cacheName='meble-decor-'+digest;
  // Byte offset/length in the approved book, mean RGB, pattern, horizontal grain,
  // photographed width/height in mm and calibration source. No photographs here.
  const table={
    "E:F021:ST75":[44403,247107,"98958e","stone",0,1300,2800,"scan"],"E:F030:ST75":[291513,96167,"e2ceb5","wood",0,1300,2800,"scan"],"E:F031:ST78":[387683,155535,"c3bfbb","stone",0,1300,2800,"scan"],
    "E:F032:ST78":[543221,179439,"6e6b65","stone",0,1300,2800,"scan"],"E:F052:ST75":[722663,141387,"c1b7af","stone",0,1300,2800,"scan"],"E:F093:ST7":[864053,187471,"938d86","stone",0,1300,2800,"scan"],
    "E:F095:ST87":[1051527,201295,"948b82","stone",0,1300,2800,"scan"],"E:F108:ST9":[1252825,112231,"ded4c1","stone",0,1300,2800,"scan"],"E:F121:ST87":[1365059,87539,"5b5752","stone",0,1300,2800,"scan"],
    "E:F128:PA":[1452601,206971,"474644","stone",0,1300,2800,"scan"],"E:F129:PA":[1659575,158911,"ddd1c0","stone",0,1300,2800,"scan"],"E:F1861:ST9":[1818489,42459,"9a9693","stone",0,1300,2800,"scan"],
    "E:F186:ST9":[1818489,42459,"9a9693","stone",0,1300,2800,"scan"],"E:F187:ST9":[1860951,29159,"605547","stone",0,1300,2800,"scan"],"E:F199:PA":[1890113,15151,"2f2a29","solid",0,1300,2800,"scan"],
    "E:F205:ST9":[1905267,78679,"655d54","stone",0,1300,2800,"scan"],"E:F206:PM":[1983949,65587,"322e2f","stone",0,1300,2800,"scan"],"E:F206:ST9":[2049539,66963,"322e2f","stone",0,1300,2800,"scan"],
    "E:F208:ST75":[2116505,73327,"7d7976","stone",0,1300,2800,"scan"],"E:F221:ST87":[2189835,90951,"bbb3a1","stone",0,1300,2800,"scan"],"E:F226:ST78":[2280789,102231,"8a745e","stone",0,1300,2800,"scan"],
    "E:F227:ST78":[2383023,90263,"61574c","stone",0,1300,2800,"scan"],"E:F228:ST78":[2473289,75411,"3b332f","stone",0,1300,2800,"scan"],"E:F229:ST75":[2548703,14631,"e9e3da","solid",0,1300,2800,"scan"],
    "E:F230:ST75":[2563337,55427,"bcb4a8","stone",0,1300,2800,"scan"],"E:F234:ST76":[2618767,33719,"b1aca9","solid",0,1300,2800,"scan"],"E:F235:ST76":[2652489,72575,"454243","stone",0,1300,2800,"scan"],
    "E:F237:ST76":[2725067,107871,"312b28","stone",0,1300,2800,"scan"],"E:F243:ST76":[2832941,120679,"a9a4a1","stone",0,1300,2800,"scan"],"E:F244:ST76":[2953623,126535,"5a5858","stone",0,1300,2800,"scan"],
    "E:F247:ST76":[3080161,76727,"2e2a29","stone",0,1300,2800,"scan"],"E:F251:ST9":[3156891,34143,"7c7568","stone",0,1300,2800,"scan"],"E:F267:ST76":[3191037,123415,"6d6158","stone",0,1300,2800,"scan"],
    "E:F275:ST9":[3314455,60723,"5e5855","stone",0,1300,2800,"scan"],"E:F302:ST87":[3375181,125483,"6e5748","stone",0,1300,2800,"scan"],"E:F311:ST87":[3500667,73575,"39342e","stone",0,1300,2800,"scan"],
    "E:F323:ST20":[3574245,37295,"886c54","solid",0,1300,2800,"scan"],"E:F352:ST76":[3611543,95319,"6a6255","stone",0,1300,2800,"scan"],"E:F416:ST10":[3706865,82151,"d0c2a9","stone",0,1300,2800,"scan"],
    "E:F433:ST10":[3789019,14483,"817a76","solid",0,1300,2800,"scan"],"E:F486:ST76":[3803505,36599,"d2cbc0","stone",0,1300,2800,"scan"],"E:F502:ST7":[3840107,2707,"918e86","solid",0,1300,2800,"scan"],
    "E:F528:ST20":[3842817,2143,"6b513c","solid",0,1300,2800,"scan"],"E:F620:ST87":[3844963,208727,"686460","stone",0,1300,2800,"scan"],"E:F638:ST10":[4053693,16799,"a29a93","solid",0,1300,2800,"scan"],
    "E:F661:ST76":[4070495,10079,"d5c3b4","solid",0,1300,2800,"scan"],"E:F662:ST76":[4080577,18095,"b2a399","solid",0,1300,2800,"scan"],"E:F675:ST75":[4098675,23091,"d6d0c9","wood",0,1300,2800,"scan"],
    "E:F676:ST75":[4121769,27507,"d3c8bd","wood",0,1300,2800,"scan"],"E:F685:ST10":[4149279,228879,"bba586","wood",0,1300,2800,"scan"],"E:F765:ST20":[4378161,14343,"a7a5a1","solid",0,1300,2800,"scan"],
    "E:F8001:ST9":[4392507,31195,"ece8e3","stone",0,1300,2800,"scan"],"E:F800:ST9":[4423705,31315,"eeeae4","stone",0,1300,2800,"scan"],"E:F812:ST9":[4455023,13079,"eceae6","wood",0,1300,2800,"scan"],
    "E:F836:ST75":[4468105,71871,"c6c0bb","stone",0,1300,2800,"scan"],"E:H011:G8":[4539979,130615,"ad906d","wood",0,1300,2800,"scan"],"E:H1113:ST10":[4670597,102383,"a88562","wood",0,1300,2800,"scan"],
    "E:H1142:ST36":[4772983,107079,"bb9b74","wood",0,1300,2800,"scan"],"E:H1145:ST10":[4880065,119651,"c1a385","wood",0,1300,2800,"scan"],"E:H1176:ST37":[4999719,81303,"c4b29b","wood",0,1300,2800,"scan"],
    "E:H1180:ST37":[5081025,106387,"b59570","wood",0,1300,2800,"scan"],"E:H1181:ST37":[5187415,142671,"886c51","wood",0,1300,2800,"scan"],"E:H1199:ST12":[5330089,85415,"2d2119","wood",0,1300,2800,"scan"],
    "E:H1223:ST19":[5415507,28823,"e8dbca","wood",0,1300,2800,"scan"],"E:H1225:ST12":[5444333,27183,"efebe7","solid",0,1300,2800,"scan"],"E:H1242:ST10":[5471519,63915,"caa882","wood",0,1300,2800,"scan"],
    "E:H1250:ST36":[5535437,42663,"d2bda5","wood",0,1300,2800,"scan"],"E:H1277:ST9":[5578103,28351,"dcc3a9","wood",0,1300,2800,"scan"],"E:H1303:ST12":[5606457,152903,"896e54","wood",0,1300,2800,"scan"],
    "E:H1307:ST19":[5759363,56555,"60402c","wood",0,1300,2800,"scan"],"E:H1312:ST10":[5815921,90663,"c8b7a4","wood",0,1300,2800,"scan"],"E:H1313:ST10":[5906587,122423,"7e726e","wood",0,1300,2800,"scan"],
    "E:H1316:ST17":[6029013,45591,"c0976e","wood",0,1300,2800,"scan"],"E:H1318:ST10":[6074607,49527,"bf976c","wood",0,1300,2800,"scan"],"E:H1330:ST10":[6124137,124071,"79634d","wood",0,1300,2800,"scan"],
    "E:H1344:ST32":[6248211,119503,"936c41","wood",0,1300,2800,"scan"],"E:H1346:ST32":[6367717,114503,"5b4d47","wood",0,1300,2800,"scan"],"E:H1357:ST10":[6482223,135599,"ab9780","wood",0,1300,2800,"scan"],
    "E:H1362:ST12":[6617825,70667,"c3a88e","wood",0,1300,2800,"scan"],"E:H1367:ST40":[6688495,58475,"ceb08b","wood",0,1300,2800,"scan"],"E:H1385:ST40":[6746973,60815,"b68e66","wood",0,1300,2800,"scan"],
    "E:H1386:ST40":[6807791,60199,"8f6c4d","wood",0,1300,2800,"scan"],"E:H1399:ST10":[6867993,84375,"998670","wood",0,1300,2800,"scan"],"E:H1401:ST22":[6952371,47423,"d5cfc3","wood",0,1300,2800,"scan"],
    "E:H1487:ST22":[6999797,87303,"b18e6b","wood",0,1300,2800,"scan"],"E:H1636:ST12":[7087103,31487,"ab7141","wood",0,1300,2800,"scan"],"E:H1708:ST17":[7118593,64303,"b08e72","wood",0,1300,2800,"scan"],
    "E:H1710:ST10":[7182899,55911,"c9b298","wood",0,1300,2800,"scan"],"E:H1714:ST19":[7238813,41239,"725034","wood",0,1300,2800,"scan"],"E:H1715:ST12":[7280055,55279,"c49874","wood",0,1300,2800,"scan"],
    "E:H1732:ST9":[7335337,23343,"e7cfb0","wood",0,1300,2800,"scan"],"E:H1910:ST9":[7358683,22463,"d4a873","wood",0,1300,2800,"scan"],"E:H193:ST12":[7381149,84215,"bea986","wood",0,1300,2800,"scan"],
    "E:H197:ST10":[7465367,135927,"9c7a57","wood",0,1300,2800,"scan"],"E:H2032:ST10":[7601297,173047,"98764e","wood",0,1300,2800,"scan"],"E:H2033:ST10":[7774347,93147,"725235","wood",0,1300,2800,"scan"],
    "E:H2409:G8":[7867497,99775,"473528","wood",0,1300,2800,"scan"],"E:H3003:ST19":[7967275,84111,"64594f","wood",0,1300,2800,"scan"],"E:H3012:ST22":[8051389,78023,"caaa7f","wood",0,1300,2800,"scan"],
    "E:H3043:ST12":[8129415,32675,"241815","wood",0,1300,2800,"scan"],"E:H305:ST12":[8162093,78263,"bea58b","wood",0,1300,2800,"scan"],"E:H309:ST12":[8240359,71863,"71533e","wood",0,1300,2800,"scan"],
    "E:H3131:ST12":[8312225,69535,"c5ae8b","wood",0,1300,2800,"scan"],"E:H3133:ST12":[8381763,68495,"866c58","wood",0,1300,2800,"scan"],"E:H3146:ST19":[8450261,57535,"aa9b89","wood",0,1300,2800,"scan"],
    "E:H3152:ST19":[8507799,40095,"e1bc93","wood",0,1300,2800,"scan"],"E:H3154:ST36":[8547897,93519,"74573e","wood",0,1300,2800,"scan"],"E:H3156:ST12":[8641419,89095,"a08875","wood",0,1300,2800,"scan"],
    "E:H3157:ST12":[8730517,52243,"d1b287","wood",0,1300,2800,"scan"],"E:H3170:ST12":[8782763,44135,"bca081","wood",0,1300,2800,"scan"],"E:H3176:ST37":[8826901,154499,"81634a","wood",0,1300,2800,"scan"],
    "E:H3190:ST19":[8981403,32139,"3f3a37","wood",0,1300,2800,"scan"],"E:H3195:ST19":[9013545,16279,"ebe9e4","solid",0,1300,2800,"scan"],"E:H3197:ST19":[9029827,52431,"a0968f","wood",0,1300,2800,"scan"],
    "E:H3198:ST19":[9082261,43807,"635850","wood",0,1300,2800,"scan"],"E:H3303:ST10":[9126071,38695,"be9e70","wood",0,1300,2800,"scan"],"E:H3309:ST28":[9164769,96311,"c6aa89","wood",0,1300,2800,"scan"],
    "E:H3317:ST28":[9261083,52979,"ad8a67","wood",0,1300,2800,"scan"],"E:H3322:ST17":[9314065,98151,"bfa27d","wood",0,1300,2800,"scan"],"E:H3325:ST28":[9412219,71311,"625143","wood",0,1300,2800,"scan"],
    "E:H3331:ST10":[9483533,99679,"c1a37d","wood",0,1300,2800,"scan"],"E:H3359:ST32":[9583215,97271,"c1a17e","wood",0,1300,2800,"scan"],"E:H3395:ST12":[9680489,52451,"bd935e","wood",0,1300,2800,"scan"],
    "E:H3398:ST12":[9732943,51427,"91663e","wood",0,1300,2800,"scan"],"E:H3430:ST22":[9784373,56991,"d1c3b2","wood",0,1300,2800,"scan"],"E:H3433:ST22":[9841367,16059,"e6dcca","solid",0,1300,2800,"scan"],
    "E:H3450:ST22":[9857429,36255,"e2d3be","wood",0,1300,2800,"scan"],"E:H3700:ST10":[9893687,84655,"b2926e","wood",0,1300,2800,"scan"],"E:H3702:ST10":[9978345,42571,"614b37","wood",0,1300,2800,"scan"],
    "E:H3710:ST12":[10020919,65031,"795f48","wood",0,1300,2800,"scan"],"E:H3730:ST10":[10085953,70959,"c49f70","wood",0,1300,2800,"scan"],"E:H3734:ST9":[10156915,71755,"8c6039","wood",0,1300,2800,"scan"],
    "E:H3786:ST19":[10228673,37807,"9e7b65","wood",0,1300,2800,"scan"],"E:H3787:ST19":[10266483,46063,"6e4e3a","wood",0,1300,2800,"scan"],"E:H3840:ST9":[10312549,22839,"dec098","wood",0,1300,2800,"scan"],
    "E:H3860:ST9":[10335391,25423,"e1cfbb","wood",0,1300,2800,"scan"],"E:H7586:ST17":[10360817,48411,"64432e","wood",0,1300,2800,"scan"],"E:U104:ST9":[10409231,1723,"fdf8e3","solid",0,1300,2800,"scan"],
    "E:U113:ST9":[10410957,1727,"fceccf","solid",0,1300,2800,"scan"],"E:U115:ST9":[10412687,1719,"efe1c6","solid",0,1300,2800,"scan"],"E:U125:ST9":[10414409,1727,"e4be8f","solid",0,1300,2800,"scan"],
    "E:U156:ST9":[10416139,1719,"e6d4c1","solid",0,1300,2800,"scan"],"E:U163:ST9":[10417861,1727,"e2af3a","solid",0,1300,2800,"scan"],"E:U201:ST9":[10419591,1719,"b5ad9d","solid",0,1300,2800,"scan"],
    "E:U211:ST9":[10421313,1723,"b4a092","solid",0,1300,2800,"scan"],"E:U216:ST9":[10423039,1711,"f8efde","solid",0,1300,2800,"scan"],"E:U220:ST9":[10424753,1827,"ede4d9","solid",0,1300,2800,"scan"],
    "E:U222:ST9":[10426583,1731,"fdf1dc","solid",0,1300,2800,"scan"],"E:U250:ST9":[10428317,2535,"a6896c","solid",0,1413,2000,"approx"],"E:U311:ST9":[10430855,1727,"6f080b","solid",0,1300,2800,"scan"],
    "E:U321:ST9":[10432585,1727,"c71518","solid",0,1300,2800,"scan"],"E:U325:ST9":[10434315,1715,"c39b94","solid",0,1300,2800,"scan"],"E:U335:ST9":[10436033,1719,"8a554e","solid",0,1300,2800,"scan"],
    "E:U350:ST9":[10437755,1727,"d06b00","solid",0,1300,2800,"scan"],"E:U502:ST9":[10439485,1899,"556f84","solid",0,1300,2800,"scan"],"E:U504:ST9":[10441387,1727,"38516d","solid",0,1300,2800,"scan"],
    "E:U525:ST9":[10443117,1727,"005aa7","solid",0,1300,2800,"scan"],"E:U540:ST9":[10444847,1711,"92a4b3","solid",0,1300,2800,"scan"],"E:U599:ST9":[10446561,1711,"252c37","solid",0,1300,2800,"scan"],
    "E:U604:ST9":[10448275,1703,"747d73","solid",0,1300,2800,"scan"],"E:U630:ST9":[10449981,1719,"a8c849","solid",0,1300,2800,"scan"],"E:U636:ST9":[10451703,1715,"8e9b9b","solid",0,1300,2800,"scan"],
    "E:U638:ST9":[10453421,1711,"beb9a2","solid",0,1300,2800,"scan"],"E:U665:ST9":[10455135,1707,"50605f","solid",0,1300,2800,"scan"],"E:U669:ST9":[10456845,2527,"7b7973","solid",0,1413,2000,"approx"],
    "E:U699:ST9":[10459375,1707,"1b3427","solid",0,1300,2800,"scan"],"E:U702:ST78":[10461085,1727,"d6c8ba","solid",0,1300,2800,"scan"],"E:U702:ST9":[10461085,1727,"d6c8ba","solid",0,1300,2800,"scan"],
    "E:U705:ST9":[10462815,1719,"e1dacf","solid",0,1300,2800,"scan"],"E:U707:ST9":[10464537,1703,"e4e0db","solid",0,1300,2800,"scan"],"E:U7081:ST76":[10466243,1715,"d3cdc8","solid",0,1300,2800,"scan"],
    "E:U708:ST9":[10466243,1715,"d3cdc8","solid",0,1300,2800,"scan"],"E:U727:ST9":[10467961,1727,"a59888","solid",0,1300,2800,"scan"],"E:U732:ST9":[10469691,1695,"828582","solid",0,1300,2800,"scan"],
    "E:U740:ST9":[10471389,1707,"8e8578","solid",0,1300,2800,"scan"],"E:U741:ST9":[10473099,1715,"5e564f","solid",0,1300,2800,"scan"],"E:U748:ST9":[10474817,1735,"675950","solid",0,1300,2800,"scan"],
    "E:U750:ST9":[10476555,1719,"d0c7b8","solid",0,1300,2800,"scan"],"E:U755:ST9":[10478277,1711,"4d4445","solid",0,1300,2800,"scan"],"E:U763:ST76":[10479991,1707,"c2beb9","solid",0,1300,2800,"scan"],
    "E:U763:ST9":[10479991,1707,"c2beb9","solid",0,1300,2800,"scan"],"E:U767:ST9":[10481701,1707,"877d73","solid",0,1300,2800,"scan"],"E:U775:ST9":[10483411,1703,"e6e3dd","solid",0,1300,2800,"scan"],
    "E:U780:ST9":[10485117,1707,"757b84","solid",0,1300,2800,"scan"],"E:U788:ST9":[10486827,1703,"979390","solid",0,1300,2800,"scan"],"E:U818:ST9":[10488533,1807,"54362a","solid",0,1300,2800,"scan"],
    "E:U830:ST9":[10490343,1735,"c7825c","solid",0,1300,2800,"scan"],"E:U899:ST9":[10492081,1703,"3a3633","solid",0,1300,2800,"scan"],"E:U960:ST9":[10493787,1707,"696766","solid",0,1300,2800,"scan"],
    "E:U961:PM":[10495497,1711,"3d3936","solid",0,1300,2800,"scan"],"E:U961:ST7":[10495497,1711,"3d3936","solid",0,1300,2800,"scan"],"E:U963:ST9":[10497211,1699,"484848","solid",0,1300,2800,"scan"],
    "E:U968:ST9":[10498913,2947,"36383c","solid",0,1300,2800,"scan"],"E:U998:ST38":[10501863,1707,"020204","solid",0,1300,2800,"scan"],"E:U999:PM":[10501863,1707,"020204","solid",0,1300,2800,"scan"],
    "E:U999:ST19":[10501863,1707,"020204","solid",0,1300,2800,"scan"],"E:U999:ST7":[10501863,1707,"020204","solid",0,1300,2800,"scan"],"E:U999:ST76":[10501863,1707,"020204","solid",0,1300,2800,"scan"],
    "E:U999:ST78":[10501863,1707,"020204","solid",0,1300,2800,"scan"],"E:W1000:ST19":[10503573,1715,"f9faf3","solid",0,1300,2800,"scan"],"E:W1000:ST38":[10503573,1715,"f9faf3","solid",0,1300,2800,"scan"],
    "E:W1000:ST76":[10503573,1715,"f9faf3","solid",0,1300,2800,"scan"],"E:W1000:ST9":[10503573,1715,"f9faf3","solid",0,1300,2800,"scan"],"E:W1100:PM":[10505291,1711,"fdfdf9","solid",0,1300,2800,"scan"],
    "E:W1100:ST9":[10505291,1711,"fdfdf9","solid",0,1300,2800,"scan"],"E:W1101:ST76":[10505291,1711,"fdfdf9","solid",0,1300,2800,"scan"],"E:W1200:ST9":[10507005,1719,"f6efe4","solid",0,1300,2800,"scan"],
    "E:W960:SM":[10508727,2115,"f4f2ee","solid",0,1300,2800,"scan"],"E:W960:ST7":[10508727,2115,"f4f2ee","solid",0,1300,2800,"scan"],"E:W980:ST7":[10510845,1715,"fbf9ec","solid",0,1300,2800,"scan"],
    "S:10010:VL:laminat":[10512563,1751,"ccb79c","solid",0,600,1300,"file"],"S:10020:VL:laminat":[10514317,1759,"9e5140","solid",0,600,1300,"file"],"S:10030:VL:laminat":[10516079,1703,"898e88","solid",1,600,1300,"file"],
    "S:1003:PE:blat":[10517785,60511,"d8cbbb","stone",1,2400,1310,"approx"],"S:10040:VL:laminat":[10578299,1731,"515f6a","solid",1,600,1300,"file"],"S:1004:LP:blat":[10580033,57863,"6e7070","stone",1,1050,250,"crop"],
    "S:1007:SA:blat":[10637899,47039,"6e6d70","wood",1,1050,250,"crop"],"S:1008:KM:blat":[10684941,42111,"e1dcca","solid",1,1050,250,"crop"],"S:101:KM:blat":[10727055,33383,"f6f8f8","stone",1,1050,250,"crop"],
    "S:101:PE:blat":[10760441,10195,"f8f5ec","stone",1,2000,2000,"approx"],"S:101:PE:laminat":[10760441,10195,"f8f5ec","stone",1,2000,2000,"approx"],"S:101:SE:laminat":[10770639,735,"f4f2ee","solid",1,2400,1310,"approx"],
    "S:1035:OW:blat":[10771377,84295,"93724d","wood",1,2400,1308,"approx"],"S:1035:OW:laminat":[10771377,84295,"93724d","wood",1,2400,1308,"approx"],"S:1036:OW:blat":[10855675,74343,"ae9770","wood",1,1050,250,"crop"],
    "S:1038:BS:laminat":[10930021,103135,"959197","stone",1,2400,1308,"approx"],"S:1038:SK:blat":[11033159,64871,"928d8f","wood",1,1050,250,"crop"],"S:1039:OW:blat":[11098033,51371,"584436","wood",1,2400,1308,"approx"],
    "S:1039:OW:laminat":[11098033,51371,"584436","wood",1,2400,1308,"approx"],"S:1041:OW:blat":[11149407,73615,"aa8760","wood",1,2400,1308,"approx"],"S:1041:OW:laminat":[11149407,73615,"aa8760","wood",1,2400,1308,"approx"],
    "S:1043:BL:blat":[11223025,46559,"dcdad1","solid",1,1050,250,"crop"],"S:1045:OW:blat":[11269587,78847,"a18656","wood",1,1050,250,"crop"],"S:1047:BZ:blat":[11348437,60871,"c9b49b","stone",1,2400,1310,"approx"],
    "S:1051:VL:blat":[11409311,38055,"d6d2c6","stone",1,2400,1310,"approx"],"S:1052:BL:blat":[11447369,55227,"67625f","wood",1,1050,250,"crop"],"S:1079:IS:blat":[11502599,53639,"cdc6be","stone",1,2400,1310,"approx"],
    "S:1082:SM:blat":[11556241,50643,"817976","stone",1,2400,1310,"approx"],"S:1083:BT:blat":[11606887,51479,"97928b","stone",1,2400,1310,"approx"],"S:1087:PE:blat":[11658369,43659,"e4d8ce","stone",1,1050,250,"crop"],
    "S:1088:SA:blat":[11702031,56639,"97948e","stone",1,2400,1310,"approx"],"S:1089:NA:blat":[11758673,110139,"b9997f","wood",1,1050,250,"crop"],"S:1089:OV:laminat":[11868815,177971,"9a8367","wood",0,696,1310,"file"],
    "S:1091:SK:blat":[12046789,71167,"ccbaaa","stone",1,1050,250,"crop"],"S:1092:OW:blat":[12117959,92815,"95785c","wood",0,680,1300,"file"],"S:1092:OW:laminat":[12117959,92815,"95785c","wood",0,680,1300,"file"],
    "S:1093:IS:blat":[12210777,44115,"1c1d1f","solid",1,1050,250,"crop"],"S:1094:NA:blat":[12254895,70807,"c4aa95","wood",1,1050,250,"crop"],"S:1094:OV:laminat":[12325705,96511,"a2866a","wood",0,600,1300,"file"],
    "S:1095:VL:blat":[12422219,37771,"e4dfda","wood",1,1050,250,"crop"],"S:1096:NA:blat":[12459993,71515,"94847d","wood",1,1050,250,"crop"],"S:1096:OV:laminat":[12531511,75831,"726a5e","wood",0,600,1300,"file"],
    "S:1097:SM:blat":[12607345,54015,"c9c0b7","wood",1,1050,250,"crop"],"S:1102:VL:blat":[12661363,67219,"e4e1d9","stone",1,1050,250,"crop"],"S:110:SM:laminat":[10770639,735,"f4f2ee","solid",1,2400,1310,"approx"],
    "S:112:PE:laminat":[12728585,739,"d5cfca","solid",1,2400,1310,"approx"],"S:112:VL:laminat":[12729327,547,"c3c5c7","solid",1,2400,1718,"approx"],"S:119:PE:laminat":[12729877,759,"e4d6c8","solid",1,2400,1310,"approx"],
    "S:119:VL:laminat":[12730639,22335,"ddccb6","stone",1,2400,1310,"approx"],"S:1202:SA:blat":[12752977,54715,"ddd9d2","stone",1,1050,250,"crop"],"S:120:VL:laminat":[12807695,563,"6485a7","solid",1,2400,1718,"approx"],
    "S:1301:PE:laminat":[12808261,767,"f6edd0","solid",1,2400,1310,"approx"],"S:141:VL:laminat":[12809031,559,"fdd8cc","solid",1,2400,1718,"approx"],"S:162:VL:laminat":[12809593,543,"575350","solid",1,2400,1718,"approx"],
    "S:164:KM:blat":[12810139,30659,"454342","solid",1,1050,250,"crop"],"S:164:PE:laminat":[12840801,743,"474544","solid",1,2400,1310,"approx"],"S:164:VL:laminat":[12840801,743,"474544","solid",1,2400,1310,"approx"],
    "S:171:VL:laminat":[12841547,739,"908b8f","solid",1,2400,1310,"approx"],"S:190:KM:blat":[12842289,38771,"625d5a","stone",1,2400,1310,"approx"],"S:190:PE:laminat":[12881063,739,"151517","solid",1,2400,1310,"approx"],
    "S:190:SE:laminat":[12881063,739,"151517","solid",1,2400,1310,"approx"],"S:190:VL:laminat":[12881805,539,"111111","solid",1,2400,1718,"approx"],"S:1972:SE:laminat":[12882347,18807,"7d5336","wood",1,2400,1310,"approx"],
    "S:20110:OV:blat":[12901157,55735,"bdab93","wood",0,600,1300,"file"],"S:20110:OV:laminat":[12901157,55735,"bdab93","wood",0,600,1300,"file"],"S:20120:OV:laminat":[12956895,46123,"d5c3b2","wood",0,600,1300,"file"],
    "S:20130:OV:laminat":[13003021,78003,"c4b096","wood",0,600,1300,"file"],"S:20140:OV:blat":[13081027,141731,"ab9a79","wood",0,914,1310,"file"],"S:20140:OV:laminat":[13081027,141731,"ab9a79","wood",0,914,1310,"file"],
    "S:20150:OW:laminat":[13222761,71679,"60554a","wood",0,1030,1310,"file"],"S:20200:MX:laminat":[13294443,36699,"bcaa84","wood",0,2400,1364,"approx"],"S:20210:MX:laminat":[13331145,46007,"755b3a","wood",0,2400,1364,"approx"],
    "S:20230:OV:blat":[13377155,67291,"c8b398","wood",0,600,1300,"file"],"S:20230:OV:laminat":[13377155,67291,"c8b398","wood",0,600,1300,"file"],"S:20240:CX:laminat":[13444449,44527,"b4956c","wood",0,2400,1641,"approx"],
    "S:20240:OV:blat":[13488979,179895,"836e51","stone",1,2000,2000,"approx"],"S:20250:CX:laminat":[13668877,54735,"b08857","wood",0,2400,1641,"approx"],"S:20250:OV:blat":[13723615,209643,"826846","stone",1,2000,2000,"approx"],
    "S:20260:CX:laminat":[13933261,44167,"c5af8f","wood",0,2400,1641,"approx"],"S:20270:CX:laminat":[13977431,36655,"c5b6a5","wood",0,2400,1638,"approx"],"S:20280:CX:laminat":[14014089,48823,"d7c7ae","wood",0,2400,1641,"approx"],
    "S:20280:OV:blat":[14062915,186051,"978c79","stone",1,2000,2000,"approx"],"S:20290:CX:laminat":[14248969,57679,"b8986c","wood",0,2400,1641,"approx"],"S:20290:OV:blat":[14306651,205827,"867052","stone",1,2000,2000,"approx"],
    "S:20300:CX:laminat":[14512481,58587,"a98b65","wood",0,2400,1641,"approx"],"S:20310:CX:laminat":[14571071,41587,"93724e","wood",0,2400,1641,"approx"],"S:20320:CX:laminat":[14612661,42755,"604d3b","wood",0,2400,1641,"approx"],
    "S:20320:OV:blat":[14655419,107455,"41392c","stone",1,2000,2000,"approx"],"S:20551:OV:blat":[14762877,115271,"b49267","wood",0,763,1300,"file"],"S:20551:OV:laminat":[14762877,115271,"b49267","wood",0,763,1300,"file"],
    "S:20571:OV:laminat":[14878151,97883,"c0ab8d","wood",0,820,1300,"file"],"S:20734:OV:laminat":[14976037,148663,"c6ae92","wood",0,770,1300,"file"],"S:20744:OV:blat":[15124703,148591,"bb9d73","wood",0,630,1300,"file"],
    "S:20744:OV:laminat":[15124703,148591,"bb9d73","wood",0,630,1300,"file"],"S:20754:OV:blat":[15273297,104359,"cbb691","wood",0,610,1300,"file"],"S:20754:OV:laminat":[15273297,104359,"cbb691","wood",0,610,1300,"file"],
    "S:20764:VL:laminat":[15377659,37063,"403225","wood",0,642,1300,"file"],"S:2226:BS:laminat":[15414725,13347,"341f1e","solid",0,2400,1310,"approx"],"S:2360:BS:laminat":[15428075,95431,"82461e","wood",0,2400,1310,"approx"],
    "S:2419:OW:laminat":[15523509,48803,"83603c","wood",0,2400,1310,"approx"],"S:2508:VL:laminat":[15572315,551,"67623f","solid",1,2400,1718,"approx"],"S:2609:MX:laminat":[15572869,34167,"d6c1ab","wood",0,2400,1310,"approx"],
    "S:2653:VL:laminat":[15607039,547,"d0cecc","solid",1,2400,1718,"approx"],"S:2713:BS:laminat":[15607589,46019,"6f4020","wood",0,2400,1310,"approx"],"S:2840:OW:laminat":[15653611,56891,"b5977d","wood",0,2400,1310,"approx"],
    "S:2841:BS:laminat":[15710505,48375,"916a44","wood",0,2400,1310,"approx"],"S:30080:TO:laminat":[15758883,161935,"8d9290","stone",0,625,1300,"file"],"S:30090:TO:blat":[15920821,9279,"bcb3b0","solid",0,625,1300,"file"],
    "S:30090:TO:laminat":[15920821,9279,"bcb3b0","solid",0,625,1300,"file"],"S:300:SM:laminat":[15930103,739,"fcf9f1","solid",1,2400,1310,"approx"],"S:30100:TO:laminat":[15930845,46807,"c2b2a6","solid",0,600,1300,"file"],
    "S:30160:TO:blat":[15977655,66439,"d6d2cc","wood",0,1025,1300,"file"],"S:30160:TO:laminat":[15977655,66439,"d6d2cc","wood",0,1025,1300,"file"],"S:30170:TO:laminat":[16044097,140007,"b0a498","stone",1,1310,1310,"file"],
    "S:30180:TO:laminat":[16184107,150887,"464546","stone",1,1310,1310,"file"],"S:30190:VL:laminat":[16334997,248623,"6d5c4c","wood",0,1622,2000,"approx"],"S:30220:TO:blat":[16583623,58419,"c7b6a7","stone",0,923,2000,"approx"],
    "S:30220:TO:laminat":[16583623,58419,"c7b6a7","stone",0,923,2000,"approx"],"S:3025:OW:blat":[16642045,71063,"ccb69c","wood",0,2400,1310,"approx"],"S:3025:OW:laminat":[16642045,71063,"ccb69c","wood",0,2400,1310,"approx"],
    "S:3053:PE:laminat":[16713111,763,"a99285","solid",1,2400,1310,"approx"],"S:3053:VL:laminat":[16713877,559,"aa9484","solid",0,2400,1718,"approx"],"S:3055:OW:laminat":[16714439,51775,"8d6437","wood",0,2400,1310,"approx"],
    "S:3057:VL:laminat":[16766217,539,"939393","solid",1,2400,1718,"approx"],"S:3114:PE:laminat":[16766759,739,"4c4a4b","solid",1,2400,1310,"approx"],"S:3158:MX:blat":[16767501,16443,"c9bcb7","wood",0,2400,1310,"approx"],
    "S:3158:MX:laminat":[16767501,16443,"c9bcb7","wood",0,2400,1310,"approx"],"S:3166:MX:laminat":[16783947,20443,"bfb6ab","wood",0,2400,1310,"approx"],"S:3168:MX:laminat":[16804393,28239,"dfdcdd","wood",0,2400,1310,"approx"],
    "S:3188:VL:laminat":[16832635,563,"b29b91","solid",0,2400,1718,"approx"],"S:3189:VL:laminat":[16833201,571,"8c7662","solid",1,2400,1718,"approx"],"S:3261:VL:laminat":[16833775,563,"fef7ea","solid",1,2400,1718,"approx"],
    "S:3265:BS:laminat":[16834341,110831,"3c3434","stone",1,2400,1310,"approx"],"S:3265:BT:blat":[16945175,42579,"776e69","stone",1,2400,1310,"approx"],"S:3266:PE:laminat":[16987757,743,"f3ebd9","solid",1,2400,1310,"approx"],
    "S:3269:SM:laminat":[16988503,86003,"d4d4d0","stone",1,2400,1310,"approx"],"S:3271:PE:laminat":[17074509,1659,"a4b8bc","solid",1,2400,1599,"approx"],"S:3271:VL:laminat":[17074509,1659,"a4b8bc","solid",1,2400,1599,"approx"],
    "S:3273:MX:blat":[17076171,107079,"a39177","wood",0,2400,1310,"approx"],"S:3273:MX:laminat":[17076171,107079,"a39177","wood",0,2400,1310,"approx"],"S:3274:BS:laminat":[17183253,82879,"908f8a","stone",1,2400,1310,"approx"],
    "S:3274:VL:blat":[17266135,67999,"dcd7d4","stone",1,1050,250,"crop"],"S:3275:MX:laminat":[17334137,51639,"d3d1cb","wood",0,2400,1310,"approx"],"S:3276:MX:laminat":[17385779,65711,"b1ab9f","wood",0,2400,1310,"approx"],
    "S:3293:SM:laminat":[17451493,735,"ffffff","solid",1,2400,1310,"approx"],"S:3311:SD:laminat":[17452231,101535,"7a5f3e","wood",0,2400,1310,"approx"],"S:3312:SD:laminat":[17553769,86783,"796c57","wood",1,2400,1310,"approx"],
    "S:3313:SD:laminat":[17640555,80423,"ac9d86","wood",1,2400,1310,"approx"],"S:3314:SD:laminat":[17720981,114015,"a2936e","wood",0,2400,1310,"approx"],"S:3315:SD:laminat":[17834999,88823,"ada598","wood",1,2400,1310,"approx"],
    "S:3316:SD:laminat":[17923825,63079,"d5cec2","wood",1,2400,1310,"approx"],"S:3349:MX:laminat":[17986907,85487,"b6a68e","wood",0,2400,1310,"approx"],"S:375:SE:laminat":[18072397,14343,"d8c09c","wood",0,2400,1310,"approx"],
    "S:3798:CL:laminat":[18086743,42135,"bea47b","wood",1,2400,1310,"approx"],"S:3799:CL:laminat":[18128881,47603,"9e8d79","wood",1,2400,1310,"approx"],"S:3800:CL:laminat":[18176487,24723,"f1ede3","wood",1,2400,1310,"approx"],
    "S:3801:CL:laminat":[18201213,29527,"cabba0","wood",1,2400,1310,"approx"],"S:3806:OW:blat":[18230743,26455,"b5a489","wood",1,2400,1310,"approx"],"S:3806:OW:laminat":[18230743,26455,"b5a489","wood",1,2400,1310,"approx"],
    "S:3807:OW:laminat":[18257201,20519,"d3cdbf","wood",1,2400,1310,"approx"],"S:3810:OW:blat":[18277723,33347,"77634a","wood",1,2400,1310,"approx"],"S:3810:OW:laminat":[18277723,33347,"77634a","wood",1,2400,1310,"approx"],
    "S:3811:OW:laminat":[18311073,41391,"a38863","wood",1,2400,1310,"approx"],"S:3813:OW:laminat":[18352467,46259,"877b6c","wood",1,2400,1310,"approx"],"S:3818:OW:laminat":[18398729,21779,"d4ccc3","wood",1,2400,1310,"approx"],
    "S:381:SE:laminat":[18420511,22447,"b68a68","wood",0,2400,1310,"approx"],"S:3820:OW:laminat":[18442961,31743,"a9967b","wood",1,2400,1310,"approx"],"S:3821:OW:blat":[18474707,88651,"7c6a51","wood",0,2400,1310,"approx"],
    "S:3821:OW:laminat":[18474707,88651,"7c6a51","wood",0,2400,1310,"approx"],"S:3823:OW:blat":[18563361,57575,"beaa8b","wood",1,2400,1310,"approx"],"S:3823:OW:laminat":[18563361,57575,"beaa8b","wood",1,2400,1310,"approx"],
    "S:3824:VL:laminat":[18620939,567,"004b6a","solid",1,2400,1718,"approx"],"S:3963:SK:blat":[18621509,52923,"b8b8ba","wood",1,1050,250,"crop"],"S:4031:CL:laminat":[18674435,31943,"3f2d21","solid",1,2400,1308,"approx"],
    "S:4032:OW:blat":[18706381,63327,"c8b192","wood",1,2400,1308,"approx"],"S:4032:OW:laminat":[18706381,63327,"c8b192","wood",1,2400,1308,"approx"],"S:4033:OW:blat":[18769711,92311,"b19269","wood",1,2400,1308,"approx"],
    "S:4033:OW:laminat":[18769711,92311,"b19269","wood",1,2400,1308,"approx"],"S:4040:MX:blat":[18862025,129123,"b08e68","wood",1,2400,1308,"approx"],"S:4040:MX:laminat":[18862025,129123,"b08e68","wood",1,2400,1308,"approx"],
    "S:4095:OW:laminat":[18991151,43403,"221a13","wood",0,962,2000,"approx"],"S:4096:TO:laminat":[19034557,142695,"867c76","stone",1,625,1300,"file"],"S:4225:OV:blat":[19177255,41639,"b49675","wood",1,2400,1308,"approx"],
    "S:4225:OV:laminat":[19177255,41639,"b49675","wood",1,2400,1308,"approx"],"S:4409:OV:laminat":[19218897,121903,"695142","wood",1,2400,1308,"approx"],"S:440:SE:laminat":[19340803,4527,"d8c0a1","solid",0,2400,1310,"approx"],
    "S:4410:OV:laminat":[19345333,124867,"a18065","wood",1,2400,1308,"approx"],"S:4412:OV:laminat":[19470203,31447,"e9d2b9","wood",1,2400,1308,"approx"],"S:4418:OV:laminat":[19501653,81999,"ceb69a","wood",1,2400,1308,"approx"],
    "S:4419:OV:laminat":[19583655,44783,"e2cfbb","wood",1,2400,1308,"approx"],"S:4426:OV:blat":[19628441,103523,"cfbca9","wood",1,2400,1308,"approx"],"S:4426:OV:laminat":[19628441,103523,"cfbca9","wood",1,2400,1308,"approx"],
    "S:4428:OV:blat":[19731967,99443,"bca283","wood",1,2400,1308,"approx"],"S:4428:OV:laminat":[19731967,99443,"bca283","wood",1,2400,1308,"approx"],"S:4430:OV:laminat":[19831413,47155,"c4b29e","wood",1,2400,1310,"approx"],
    "S:4432:OV:laminat":[19878571,61747,"bda68d","wood",1,2400,1308,"approx"],"S:4435:VL:laminat":[19940321,759,"9dabb6","solid",1,2400,1310,"approx"],"S:4436:VL:laminat":[19941083,763,"a3655b","solid",1,2400,1310,"approx"],
    "S:4439:VL:laminat":[19941849,743,"a29f7e","solid",1,2400,1310,"approx"],"S:4443:BT:blat":[19942595,58439,"a99a8f","stone",1,2400,1310,"approx"],"S:4446:VL:laminat":[20001037,6159,"ce8b82","solid",0,600,1300,"file"],
    "S:4448:SM:blat":[20007199,38143,"e7e3df","solid",1,1050,250,"crop"],"S:4448:VL:laminat":[20045345,33735,"f1f1f1","stone",0,962,2000,"approx"],"S:4452:VL:laminat":[20079083,3151,"625f54","solid",0,600,1300,"file"],
    "S:4454:VL:laminat":[20082237,9583,"595149","solid",0,600,1300,"file"],"S:4809:VL:laminat":[20091823,3339,"637477","solid",0,600,1300,"file"],"S:4810:VL:laminat":[20095165,1711,"262c3c","solid",1,600,1300,"file"],
    "S:4822:OV:laminat":[20096879,65471,"614d36","wood",0,600,1300,"file"],"S:4865:OW:laminat":[20162353,82903,"7d6549","wood",1,2400,1308,"approx"],"S:4865:VL:blat":[20245259,120311,"a88564","wood",1,1050,250,"crop"],
    "S:4871:BS:blat":[20365573,38855,"e3e1e1","wood",1,1050,250,"crop"],"S:4876:SM:blat":[20404431,54119,"dedfda","wood",1,1050,250,"crop"],"S:4878:VL:blat":[20458553,44851,"43413f","stone",1,2400,1308,"approx"],
    "S:4878:VL:laminat":[20458553,44851,"43413f","stone",1,2400,1308,"approx"],"S:511:SM:laminat":[10770639,735,"f4f2ee","solid",1,2400,1310,"approx"],"S:5194:MX:laminat":[20503407,47555,"887664","wood",0,2400,1310,"approx"],
    "S:540:VL:laminat":[20550965,547,"c8c5c6","solid",1,2400,1718,"approx"],"S:544:VL:laminat":[20551515,551,"bfc0ac","solid",1,2400,1718,"approx"],"S:570:VL:laminat":[20552069,543,"fefefe","solid",1,2400,1718,"approx"],
    "S:60654:OV:blat":[20552615,121387,"ac8a59","wood",0,907,2000,"approx"],"S:60654:OV:laminat":[20552615,121387,"ac8a59","wood",0,907,2000,"approx"],"S:60664:OW:blat":[20674005,198759,"6b5446","wood",1,2000,2000,"approx"],
    "S:60674:TO:blat":[20872767,98907,"9b9386","stone",1,2000,2000,"approx"],"S:60684:SA:blat":[20971677,166183,"4c4743","stone",1,2000,2000,"approx"],"S:60694:VL:blat":[21137863,69855,"9e9a91","stone",1,2000,2000,"approx"],
    "S:60704:SM:blat":[21207721,74159,"9c958b","stone",1,2000,2000,"approx"],"S:60714:SM:blat":[21281883,82199,"413e39","stone",1,2000,2000,"approx"],"S:60724:VL:blat":[21364085,78903,"a09c91","stone",1,2000,2000,"approx"],
    "S:60774:OV:blat":[21442991,196959,"937b5c","wood",1,2000,2000,"approx"],"S:60784:VL:blat":[21639953,68343,"aaa69d","stone",1,2000,2000,"approx"],"S:60794:TO:blat":[21708299,172015,"8f887c","stone",1,2000,2000,"approx"],
    "S:60804:TO:blat":[21880317,123011,"a2998c","stone",1,2000,2000,"approx"],"S:60814:SM:blat":[22003331,99931,"969187","stone",1,2000,2000,"approx"],"S:60824:TO:blat":[22103265,233567,"7e786e","stone",1,2000,2000,"approx"],
    "S:60834:TO:blat":[22336835,182847,"a9a396","stone",1,2000,2000,"approx"],"S:60844:SK:blat":[22519685,215111,"47413c","stone",1,2000,2000,"approx"],"S:6915:TO:blat":[22734799,145903,"918b85","stone",1,2000,2000,"approx"],
    "S:6916:TO:blat":[22880705,206135,"585450","stone",1,2000,2000,"approx"],"S:6931:VL:laminat":[23086843,223,"979680","solid",0,600,1300,"file"],"S:6933:VL:laminat":[23087069,223,"9b938d","solid",1,600,1300,"file"],
    "S:70050:OV:laminat":[23087295,59875,"e2be96","wood",0,2400,1626,"approx"],"S:70060:TO:laminat":[23147173,91487,"f5f5f5","stone",1,2400,1626,"approx"],"S:70070:TO:laminat":[23238663,127923,"d7d3c6","stone",1,2400,1626,"approx"],
    "S:70601:SM:blat":[23366589,76815,"9f9d94","stone",1,2000,2000,"approx"],"S:722:SE:laminat":[23443407,40115,"84522a","wood",0,2400,1310,"approx"],"S:8681:KM:blat":[23483525,27863,"f9f9f9","solid",1,1050,250,"crop"],
    "S:8681:SD:laminat":[23511391,539,"ffffff","solid",1,2400,1718,"approx"],"S:8681:SM:laminat":[10770639,735,"f4f2ee","solid",1,2400,1310,"approx"],"S:8681:VL:laminat":[23511391,539,"ffffff","solid",1,2400,1718,"approx"],
    "S:8685:SM:laminat":[17451493,735,"ffffff","solid",1,2400,1310,"approx"],"S:8685:SQ:blat":[23511933,23987,"e7e1da","stone",1,2400,1310,"approx"],"S:881:PE:laminat":[23535923,735,"a5a1a9","solid",1,2400,1310,"approx"],
    "S:9103:OW:laminat":[23536661,17699,"bf8a5f","wood",0,2400,1310,"approx"],"S:9118:SE:laminat":[23554363,32315,"b78c63","wood",0,2400,1310,"approx"],"S:9163:BS:laminat":[23586681,30111,"633a1d","wood",0,2400,1310,"approx"],
    "S:9164:BS:laminat":[23616795,21871,"63320e","wood",0,2400,1310,"approx"],"S:9300:PE:laminat":[23638669,10263,"924a2e","stone",0,2400,1310,"approx"],"S:9310:SE:laminat":[23648935,18671,"ae7042","wood",0,2400,1310,"approx"],
    "S:9311:OW:laminat":[23667609,9455,"a66e3f","wood",0,2400,1310,"approx"],"S:9450:OW:laminat":[23677067,28615,"341504","wood",0,2400,1310,"approx"]
  };
  function describe(row){
    const src=row&&FC.materialGallery?.lookup(row);
    if(!src)return null;
    if(src.swatch)return {key:src.key,code:src.code,color:'ffffff',kind:'solid',w:1,h:1,scale:'solid'};
    const entry=table[src.key];
    if(!entry)return null;
    const [offset,length,color,kind,alongX,w,h,scale]=entry;
    return {key:src.key,code:src.code,offset,length,color,kind,alongX,w,h,scale,local:src.local?src.small:null};
  }
  const slots=[...new Map(Object.values(table).map(entry=>[entry[0],entry])).values()];
  const url=offset=>new URL('assets/decors/book-'+digest+'/'+offset,root.location.href).href;
  const invalid='Wybierz oryginalny plik „Próbnik offline.html” z biblioteki Meble-App.';
  const hashPattern=/^[a-f0-9]{64}$/;
  let temporary,importing=false;
  async function stored(hash){
    if(!hashPattern.test(hash))return null;
    const cache=await root.caches.open('meble-decor-'+hash);
    if((await (await cache.match(url('complete')))?.text())!==hash)return null;
    return {hash,cache};
  }
  async function open(){
    if(temporary)return temporary;
    if(!root.caches)return null;
    try{
      const meta=await root.caches.open(cacheName);
      const active=await (await meta.match(url('active')))?.text();
      return active&&await stored(active)||await stored(digest);
    }catch(_){return null;}
  }
  async function current(hash){
    const book=await open();
    if(book?.hash!==hash)return false;
    if(book.images)return true;
    const keys=new Set((await book.cache.keys()).map(key=>key.url));
    return slots.every(([offset])=>keys.has(url(offset)));
  }
  function decode(value){
    if(typeof value!=='string'||value.length>3000000||!value.startsWith('data:image/webp;base64,'))throw Error(invalid);
    const bytes=Uint8Array.from(atob(value.slice(23)),ch=>ch.charCodeAt(0));
    return new Blob([bytes],{type:'image/webp'});
  }
  // New revisions must cover the existing catalogue. Parse only the two JSON
  // literals. No HTML, URLs, scripts, prices or descriptions enter the app.
  function revised(text){
    function read(start,end){
      const index=text.indexOf(start),from=index+start.length,to=text.indexOf(end,from);
      if(index<0||to<from)throw Error(invalid);
      return JSON.parse(text.slice(from,to));
    }
    const photos=read('<script>const photos=',',cards=');
    const sources=read('window.FC={decorSources:',',priceModalContext:');
    if(!Array.isArray(photos)||photos.length>2000)throw Error(invalid);
    const ids=new Map();
    for(const [key,[offset]] of Object.entries(table)){
      const entry=sources[key],id=entry?.[1];
      if(!Array.isArray(entry)||entry[0]!== (key==='S:70060:TO:laminat'?'D':FC.decorSources?.[key]?.[0])||!Number.isInteger(id)||id<0||id>=photos.length||
        ids.has(offset)&&ids.get(offset)!==id)throw Error(invalid);
      ids.set(offset,id);
    }
    return async offset=>{
      const blob=decode(photos[ids.get(offset)]);
      const head=new DataView(await blob.slice(0,30).arrayBuffer());
      // Bound static VP8 and VP8X (alpha) images before decoding.
      if(head.byteLength<30||head.getUint32(0)!==0x52494646||head.getUint32(4,true)+8!==blob.size||
        head.getUint32(8)!==0x57454250)throw Error(invalid);
      const format=head.getUint32(12);
      if(format===0x56503820){
        if((head.getUint16(26,true)&16383)>2048||(head.getUint16(28,true)&16383)>2048)throw Error(invalid);
      }else if(format!==0x56503858||(head.getUint8(20)&2)||
        (head.getUint32(24,true)&0xffffff)>=2048||(head.getUint32(26,true)>>>8)>=2048)throw Error(invalid);
      const image=await root.createImageBitmap(blob);
      image.close();
      return blob;
    };
  }
  async function save(file,hash,check){
    if(file.size>48000000||!hashPattern.test(hash)||hash===digest&&file.size!==23787620)throw Error(invalid);
    const bytes=await file.arrayBuffer();
    const actual=await root.crypto.subtle.digest('SHA-256',bytes);
    if(Array.from(new Uint8Array(actual),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error(invalid);
    check();
    const read=hash===digest?async (offset,length)=>decode(await file.slice(offset,offset+length).text()):revised(await file.text());
    const images=new Map();
    for(let i=0;i<slots.length;i+=4){
      check();
      await Promise.all(slots.slice(i,i+4).map(async ([offset,length])=>images.set(offset,await read(offset,length))));
    }
    check();
    let cache,meta,previous;
    try{
      meta=await root.caches.open(cacheName);
      previous=await (await meta.match(url('active')))?.text();
      cache=hash===digest?meta:await root.caches.open('meble-decor-'+hash);
      for(let i=0;i<slots.length;i+=6){
        check();
        await Promise.all(slots.slice(i,i+6).map(([offset])=>cache.put(url(offset),new Response(images.get(offset)))));
      }
      check();
      await cache.put(url('complete'),new Response(hash));
      check();
      await meta.put(url('active'),new Response(hash));
    }catch(_){
      check();
      temporary={hash,images};
      return false;
    }
    temporary=null;
    if(hashPattern.test(previous)&&previous!==digest&&previous!==hash){
      await root.caches.delete('meble-decor-'+previous).catch(()=>{});
    }
    return true;
  }
  async function installDrive(file,hash,check){
    if(importing)throw Error('Trwa wczytywanie próbnika.');
    importing=true;
    try{
      const write=()=>save(file,hash,check);
      const saved=await (root.navigator?.locks?.request?root.navigator.locks.request('meble-decor-install',write):write());
      check();
      root.dispatchEvent?.(new Event('meble-decor-updated'));
      return saved;
    }finally{importing=false;}
  }
  function install(file){return installDrive(file,digest,()=>{});}
  async function photo(desc,book){
    if(book&&desc.offset){
      if(book.images)return book.images.get(desc.offset);
      const response=await book.cache.match(url(desc.offset));
      if(response)return response.blob();
    }
    if(desc.local){
      const response=await root.fetch(desc.local);
      if(response.ok)return response.blob();
    }
    return null;
  }
  async function byKey(key,book){
    if(!table[key])return null;
    return photo({offset:table[key][0]},book);
  }
  FC.drawing3dDecor={describe,install,open,photo,byKey,current,installDrive};
})(window);
