// Independent sRGB swatches. Generate only when the picker is used.
// ML1 ids, order and shade steps are stable. Saved projects also keep the actual swatch.
(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const romans = ['','I','II','III','IV','V'];
  const names = ['Czerwony','Ceglasty','Pomarańczowy','Bursztynowy','Żółty','Limonkowy',
    'Seledynowy','Trawiasty','Zielony','Szmaragdowy','Miętowy','Morski','Turkusowy','Błękitny',
    'Niebieski','Chabrowy','Indygo','Fioletowy','Lawendowy','Wrzosowy','Purpurowy','Fuksjowy','Różowy','Malinowy'];
  const families = ['czerwony','czerwony','pomarańczowy','żółty','żółty','zielony',
    'zielony','zielony','zielony','zielony','zielony','turkusowy','turkusowy','niebieski',
    'niebieski','niebieski','niebieski','fioletowy','fioletowy','fioletowy','fioletowy','różowy','różowy','czerwony'];
  const special = [
    ['Biały','FFFFFF'],['Czarny','000000'],['Antracyt','353B40'],['Grafit','51555A'],['Kaszmir','D1C4B7'],
    ['Beżowy','D6C1A1'],['Piaskowy','DCC7A4'],['Kremowy','FFF0CC'],['Kość słoniowa','F8F3DE'],
    ['Waniliowy','F8E8B8'],['Perłowy','E8E6E0'],['Srebrny','C0C4C6'],['Popielaty','A6AAAD'],
    ['Szary ciepły','B5AFA7'],['Szary chłodny','A5B0B9'],['Brązowy','825334'],['Czekoladowy','52332A'],
    ['Karmelowy','B77C45'],['Kawowy','725346'],['Orzechowy','80543C'],['Oliwkowy','84834A'],
    ['Szałwiowy','A2B397'],['Zieleń butelkowa','184D3C'],['Pistacjowy','C6DB96'],['Granatowy','172D58'],
    ['Błękit','77B9E4'],['Bordowy','742535'],['Pudrowy róż','E9BCC3'],['Terakota','B75A40']
  ];
  const aliases = ['biały biel','czarny czerń','szary antracytowy','szary grafitowy','beżowy kaszmirowy',
    'beż','beżowy','beżowy','biały','kremowy','biały','szary','szary','szary','szary',
    'brąz','brązowy','brązowy','brązowy','brązowy','zielony','zielony','zielony butelkowy',
    'zielony','niebieski granat','niebieski','czerwony bordo','różowy','pomarańczowy'];
  const norm = s=>String(s||'').trim().toLowerCase().replace(/ł/g,'l').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
  const hex = rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
  const channels = h=>h.slice(1).match(/../g).map(v=>parseInt(v,16));
  function hsl(h,s,l){
    const c = (1-Math.abs(2*l-1))*s;
    const x = c*(1-Math.abs((h/60)%2-1));
    return [[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(h/60)]
      .map(n=>Math.round((n+l-c/2)*255));
  }
  // Squared Euclidean distance in OKLab, using linear-light sRGB.
  const linear = Array.from({length:256},(_,i)=>i<=10 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
  function lab(rgb){
    const [r,g,b] = rgb.map(n=>linear[n]);
    const l = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
    const m = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
    const s = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,
      .0259040371*l+.7827717662*m-.808675766*s];
  }
  const shade = step=>step===0 ? '' : (step>0?' jasny ':' ciemny ')+romans[Math.abs(step)];
  let rows, byId;
  function all(){
    if(rows) return rows;
    rows = [];
    byId = new Map();
    function add(name,rgb,extra,step=0,rank=0){
      const id = 'ML1-'+String(rows.length+1).padStart(5,'0');
      const row = {id,name,hex:hex(rgb),step,rank,lab:lab(rgb),words:norm(name+' '+extra)};
      rows.push(row);
      byId.set(id,row);
    }
    special.forEach(([name,code],i)=>add(name,channels('#'+code),aliases[i]));
    for(let i=-5;i<=5;i++)add('Szary'+shade(i),Array(3).fill(Math.round(127.5+24*i)),'szarość',i,Math.abs(i));
    // Fewer hues near the grey axis to prevent 8-bit rounding collisions.
    // 1,360 hue/saturation combinations × 11 lightness levels + 40 named neutrals and accents.
    for(let band=1;band<=15;band++){
      const count = band===15 ? 100 : 12*band;
      const intensity = band<=2?' szarawy':band<=5?' przygaszony':band<=10?'':band<=13?' intensywny':' żywy';
      for(let j=0;j<count;j++){
        const hue = 360*j/count, index = Math.round(hue/15)%24;
        for(let i=-5;i<=5;i++){
          const tint = i>=2 && band>=6 && band<=9 ? ' pastelowy' : intensity;
          const name = names[index]+tint+shade(i);
          const rgb = hsl(hue,band===15?1:band*.065,.5+i*.08);
          const rank = Math.abs(i)*100+Math.abs(band-10)*3+Math.abs(hue/15-Math.round(hue/15));
          add(name,rgb,families[index]+(index===14?' błękit':''),i,rank);
        }
      }
    }
    return rows;
  }
  function get(id){ all();return byId.get(id); }
  // Editorial preview choices in our own ML1 palette. Values are the numeric
  // suffix of an ML1 id, never a manufacturer's RGB value or an order code.
  const classicChoices = Object.freeze({
    1000:1489, 1001:2127, 1002:3843, 1003:12278, 1004:7471, 1005:8944,
    1006:10518, 1007:12245, 1011:2092, 1012:7504, 1013:11, 1014:3855,
    1015:3867, 1016:10630, 1017:12225, 1018:12323, 1019:201, 1020:915,
    1021:12300, 1023:14049, 1024:2917, 1026:14094, 1027:12287, 1028:14027,
    1032:8945, 1033:12224, 1034:8881, 1035:200, 1036:3850, 1037:10497,
    2000:7416, 2001:7371, 2002:8801, 2003:13973, 2004:12157, 2005:13950,
    2007:14005, 2008:12147, 2009:10430, 2010:6052, 2011:10485, 2012:6031,
    2013:7370, 2017:13961,
    3000:4808, 3001:10373, 3002:12012, 3003:5973, 3004:5939, 3005:3717,
    3007:1340, 3009:4861, 3011:10394, 3012:2071, 3013:3741, 3014:4789,
    3015:8729, 3016:6018, 3017:5965, 3018:5964, 3020:10363, 3022:6020,
    3024:13907, 3026:14995, 3027:8691, 3028:7317, 3031:7272, 3032:27,
    3033:2829,
    4001:771, 4002:2784, 4003:4711, 4004:5884, 4005:1234, 4006:8580,
    4007:1912, 4008:1904, 4009:421, 4010:11903, 4011:376, 4012:144,
    5000:1760, 5001:3343, 5002:5544, 5003:6730, 5004:1186, 5005:14519,
    5007:1750, 5008:681, 5009:8095, 5010:13111, 5011:1153, 5012:9626,
    5013:25, 5014:673, 5015:6722, 5017:9669, 5018:8030, 5019:14508,
    5020:6675, 5021:13001, 5022:1803, 5023:2476, 5024:1124, 5025:3311,
    5026:2529,
    6000:2365, 6001:5268, 6002:2309, 6003:923, 6004:4255, 6005:23,
    6006:504, 6007:515, 6008:218, 6009:603, 6010:1573, 6011:540,
    6012:2418, 6013:507, 6014:472, 6015:32, 6016:5323, 6017:1563,
    6018:5094, 6019:1545, 6020:263, 6021:564, 6022:900, 6024:5291,
    6025:2222, 6026:4223, 6027:2413, 6028:1649, 6029:7908, 6032:14398,
    6033:1673, 6034:1697, 6035:12835, 6036:3233, 6037:7854, 6038:12728,
    6039:3940,
    7000:112, 7001:113, 7002:496, 7003:221, 7004:36, 7005:111,
    7006:199, 7008:1441, 7009:77, 7010:99, 7011:319, 7012:110,
    7013:187, 7015:132, 7016:3, 7021:108, 7022:65, 7023:79,
    7024:4, 7026:131, 7030:69, 7031:331, 7032:224, 7033:90,
    7034:211, 7035:94, 7036:58, 7037:35, 7038:93, 7039:34,
    7040:15, 7042:102, 7043:33, 7044:225, 7045:124, 7046:135,
    7047:127, 7048:189,
    8000:1431, 8001:3829, 8002:19, 8003:2882, 8004:2047, 8007:7424,
    8008:7446, 8011:2056, 8012:2848, 8014:450, 8015:2045, 8016:17,
    8017:1417, 8019:43, 8022:217, 8023:4863, 8024:20, 8025:452,
    8028:868, 8029:3773,
    9001:3857, 9002:512, 9003:40, 9004:119, 9005:30, 9006:13,
    9007:57, 9010:9, 9011:130, 9012:3923, 9016:1, 9017:31,
    9018:105, 9022:80, 9023:123,
  });
  const luminous = new Set([1026,2005,2007,3024,3026,6038]);
  const pearl = new Set([1035,1036,2013,3032,3033,4011,4012,5025,5026,6035,6036,7048,8029,9022,9023]);
  function classic(code){
    const pick=classicChoices[code], n=Number(code);
    const effect=luminous.has(n)?'fluorescencji':pearl.has(n)?'efektu perłowego':
      n===9006||n===9007?'efektu metalicznego':'';
    return {kind:'ral',code,swatchId:pick?'ML1-'+String(pick).padStart(5,'0'):null,effect};
  }
  function parse(input){
    const raw = String(input||'').trim(), value = norm(raw);
    const code = /^#?([a-f0-9]{6})$|^#([a-f0-9]{3})$/.exec(value);
    if(code)return {kind:'hex',rgb:channels('#'+(code[1]||code[2].replace(/./g,'$&$&')))};
    const rgb = /^(?:rgb\s*)?\(?\s*(\d{1,3})[ ,;]+(\d{1,3})[ ,;]+(\d{1,3})\s*\)?$/.exec(value);
    if(rgb&&rgb.slice(1).every(n=>Number(n)<=255))return {kind:'rgb',rgb:rgb.slice(1).map(Number)};
    const ral=/^(?:ral(?:\s*-\s*|\s*))?(\d{4})$/.exec(value);
    if(ral)return classic(ral[1]);
    if(/^(?:ncs|s?\s*\d{4}\s*-?\s*[nyrbg])/.test(value)){
      const sample = FC.lacquerNcs(raw);
      return sample ? {kind:'ncs',rgb:sample} : {kind:'invalid'};
    }
    if(/^(?:rgb|ral|#|\d)/.test(value))return {kind:'invalid'};
    return {kind:'text',value};
  }
  function nearest(rgb){
    const [l,a,b]=lab(rgb), best=[];
    for(const row of all()){
      const d=(row.lab[0]-l)**2+(row.lab[1]-a)**2+(row.lab[2]-b)**2;
      if(best.length===5&&best[4].d<=d)continue;
      let i=0;
      while(i<best.length&&best[i].d<=d)i++;
      best.splice(i,0,{row,d});
      if(best.length>5)best.pop();
    }
    return best.map(m=>m.row);
  }
  function search(query){
    const parsed=parse(query);
    if(parsed.kind==='ral'){
      const first=parsed.swatchId&&get(parsed.swatchId);
      return first?nearest(channels(first.hex)):[];
    }
    if(parsed.rgb)return nearest(parsed.rgb);
    if(parsed.kind==='invalid')return [];
    const value=parsed.value||'';
    const words=value.split(' ').filter(Boolean);
    const results=all().filter(row=>!value||row.id.toLowerCase()===value||words.every(word=>
      /^[iv]+$/.test(word)?row.words.split(' ').includes(word):row.words.includes(word)));
    // Exact names first, then a cross-section of hue and saturation, before subtler variations.
    const distinct=[],rest=[],seen=new Set(), signature=words.slice().sort().join(' ');
    results.sort((a,b)=>a.rank-b.rank);
    for(const row of results){
      if(seen.has(row.name))rest.push(row);
      else if(value&&norm(row.name).split(' ').sort().join(' ')===signature)distinct.unshift(row);
      else distinct.push(row);
      seen.add(row.name);
    }
    return distinct.concat(rest);
  }
  function paint(cab,part){
    if(cab?.subType==='lodowkowa'){
      const finish=cab.fridgeFinishes?.[part?.fridgePart];
      return finish?.frontMaterial==='lakier'&&part?.material==='lakier'&&/^#[0-9a-f]{6}$/i.test(finish.frontLacquer?.hex)?finish.frontLacquer.hex:null;
    }
    const entry=cab?.frontLacquer;
    if(!entry || cab.frontMaterial!=='lakier' || (part?.material&&part.material!=='lakier') ||
        (part?.color&&part.color!==cab.frontColor) || cab.subType==='lodowkowa' ||
        FC.cabinetFronts?.isOpenStandard?.(cab))return null;
    return /^#[0-9a-f]{6}$/i.test(entry.hex) ? entry.hex : null;
  }
  function adjacent(row,step){
    const index=Number(row.id.slice(4))-1;
    if(index>=special.length&&Math.abs(row.step+step)<=5)return all()[index+step];
    const rgb=channels(row.hex).map(n=>Math.max(0,Math.min(255,n+step*20)));
    return nearest(rgb).find(r=>step*(r.lab[0]-row.lab[0])>0)||row;
  }
  FC.lacquerPalette = {all,get,search,parse,nearest,channels,hex,paint,adjacent};
})();
