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
  function parse(input){
    const raw = String(input||'').trim(), value = norm(raw);
    const code = /^#?([a-f0-9]{6})$|^#([a-f0-9]{3})$/.exec(value);
    if(code)return {kind:'hex',rgb:channels('#'+(code[1]||code[2].replace(/./g,'$&$&')))};
    const rgb = /^(?:rgb\s*)?\(?\s*(\d{1,3})[ ,;]+(\d{1,3})[ ,;]+(\d{1,3})\s*\)?$/.exec(value);
    if(rgb&&rgb.slice(1).every(n=>Number(n)<=255))return {kind:'rgb',rgb:rgb.slice(1).map(Number)};
    if(/^(?:ral[\s-]*)?\d{4}$/.test(value))return {kind:'ral'};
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
