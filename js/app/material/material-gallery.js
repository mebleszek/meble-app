// Read-only views shared by the price list and the sample book.
(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const ctx = FC.priceModalContext;
  const terrazzo = 'assets/decors/d70060-to.webp';
  const white = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="100%" height="100%" fill="white"/></svg>');
  const normal = value => String(value || '').toUpperCase().trim().replace(/\s+/g,' ');
  function lookup(row){
    const brand = normal(row.manufacturer), type = normal(row.materialType);
    const symbol = normal(row.symbol);
    if(brand === 'SWISS KRONO' && type === 'HDF' && symbol === '28-3-24-110'){
      return {key:'S:28-3-24-110:hdf',code:symbol,small:white,large:white,swatch:true,local:true,
        width:640,height:480,board:false,repeatMm:null,grain:false};
    }
    if(!['BLAT','LAMINAT','SPLASHBACK'].includes(type)) return null;
    let key;
    if(brand === 'EGGER'){
      const source = /^[FUHW]\d+$/.test(symbol) && normal(row.name).startsWith('EGGER '+symbol+' ')
        ? normal(row.name).slice(6) : symbol;
      const match = /^([FUHW]\d+) (ST\d+|SM|PM|PA|(?:ST)?G8)(?: |$)/.exec(source);
      if(!match) return null;
      key = 'E:'+match[1]+':'+match[2].replace(/^STG/,'G');
    }else if(brand === 'SWISS KRONO'){
      const match = /^([DKU]?)(\d+) ([A-Z]{2})(?: |$)/.exec(symbol);
      if(!match) return null;
      key = 'S:'+match[2]+':'+match[3]+':'+type.toLowerCase();
      if(key === 'S:70060:TO:laminat' && (!match[1] || match[1] === 'D')){
        return {key,code:'D70060 TO',small:terrazzo,large:terrazzo,local:true,width:980,height:664,
          board:false,repeatMm:null,grain:false};
      }
      if(match[1] && FC.decorSources?.[key]?.[0] !== match[1]) return null;
    }else return null;
    const catalogue = FC.decorSources;
    if(!catalogue?.[key]) return null;
    // A flat swatch is more useful than a perspective product shot of a cut edge.
    // Reuse it only for exactly the same maker, design and finish.
    const flat = key.replace(/:blat$/,':laminat');
    const entry = catalogue[flat]?.[0] === catalogue[key][0] ? catalogue[flat] : catalogue[key];
    // Only catalogue constants may form URLs. No project, customer or price fields.
    const [prefix,thumb,large,width,height,board] = entry;
    const egger = key.startsWith('E:');
    const base = egger ? 'https://cdn.egger.com/img/pim/'+thumb+'/original.jpg?width=' :
      'https://sklep.swisskrono.pl/wp-content/uploads/';
    const [,code,structure] = key.split(':');
    return {key,code:prefix+code+' '+structure.replace(/^G8$/,'STG8'),width,height,board:!!board,
      small:egger ? base+'160&srcext=png' : base+thumb,
      large:egger ? base+'1024&srcext=png' : base+large,
      // Image pixels and sheet format alone do not establish physical repeat size.
      repeatMm:null, grain:row.hasGrain === true};
  }

  function el(tag,css,text){
    const node = document.createElement(tag);
    if(css) node.className = css;
    if(text) node.textContent = text;
    return node;
  }
  function button(css,text,action){
    const btn = el('button',css,text);
    btn.type = 'button';
    btn.addEventListener('click',action);
    return btn;
  }
  // Detached filter results must not queue work or retain the previous catalogue.
  const pending = new WeakMap(), pictures = new WeakMap();
  let opening;
  async function localPhoto(source){
    const api=FC.drawing3dDecor;
    if(!api?.byKey||source.small.startsWith('data:'))return null;
    // A render of the whole sample book shares one cache lookup.
    const book=await (opening??=api.open().finally(()=>{opening=null;}));
    if(!book)return null;
    const blob=await api.byKey(source.key,book);
    if(!blob)return null;
    return new Promise(resolve=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>resolve(null);
      reader.readAsDataURL(blob);
    });
  }
  window.addEventListener?.('meble-decor-updated',()=>{
    for(const node of document.querySelectorAll('.decor-picture'))pictures.get(node)?.();
  });
  window.addEventListener?.('online',()=>{
    for(const node of document.querySelectorAll('.decor-picture[data-offline]')){
      if(node.closest('.decor-panel') || node.closest('#priceModal')?.style.display === 'flex'){
        pending.get(node)?.();
      }
    }
  });
  function picture(source,large){
    const wrap = el('span','decor-picture');
    const img = el('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.loading = large ? 'eager' : 'lazy';
    const status = el('span','decor-status');
    function deferOffline(){
      if(window.navigator?.onLine !== false || source.local || source.small.startsWith('data:')) return false;
      status.textContent = 'Offline';
      wrap.dataset.offline = 'true';
      pending.set(wrap,load);
      return true;
    }
    let revision=0;
    async function load(){
      const id=++revision;
      let cached;
      if(FC.drawing3dDecor?.byKey&&!source.swatch){
        try{cached=await localPhoto(source);}catch(_){ /* Manufacturer fallback. */ }
        if(id!==revision)return;
      }
      if(!cached&&deferOffline()) return;
      pending.delete(wrap);
      delete wrap.dataset.offline;
      status.textContent = large ? 'Wczytywanie…' : '…';
      retried = false;
      wrap.classList.remove('decor-low');
      if(!img.parentNode)wrap.append(img);
      img.src = cached || (large ? source.large : source.small);
    }
    img.onload = ()=>{ status.remove(); img.classList.add('is-ready'); };
    let retried = false;
    img.onerror = ()=>{
      if(!wrap.isConnected || deferOffline()) return;
      if(!retried && large && !source.local){
        retried = true;
        wrap.classList.add('decor-low');
        img.src = source.small;
      }else if(!retried && !source.local){
        retried = true;
        img.src = source.large;
      }else{
        img.remove();
        status.textContent = 'Brak zdjęcia';
      }
    };
    pictures.set(wrap,load);
    wrap.append(img,status);
    load();
    return wrap;
  }
  function nameOf(row){
    return String(row.name || row.symbol || '').replace(/^(?:Egger|Swiss Krono)\s+/i,'').split(' · ')[0];
  }
  function openPreview(items,trigger){
    const content = el('div','decor-preview');
    const grid = el('div','decor-previews');
    for(const {row,source} of items){
      const section = el('section','decor-view');
      const code = row.manufacturer+' · '+source.code;
      const heading = el('div','decor-heading');
      heading.append(el('strong','',nameOf(row)),el('div','muted-tag',code));
      section.append(heading);
      const viewport = el('div','decor-viewport');
      const zoom = button('decor-zoom','',()=>{
        const active = zoom.classList.toggle('is-zoomed');
        zoom.setAttribute('aria-pressed',String(active));
        if(!active) viewport.scrollTo(0,0);
      });
      zoom.setAttribute('aria-pressed','false');
      zoom.setAttribute('aria-label','Powiększenie · '+code);
      zoom.append(picture(source,true));
      viewport.append(zoom);
      section.append(viewport,el('div','muted-tag xs decor-size',
        source.swatch ? 'Próbka koloru · biały' :
          (source.board ? 'Cała płyta' : 'Próbka dekoru')+' · '+source.width+' × '+source.height+' px'));
      grid.append(section);
    }
    content.append(grid,el('div','muted-tag xs','Dotknij wzoru, aby go powiększyć. Kolor na ekranie jest przybliżony. Skala wzoru jest poglądowa.'));
    FC.panelBox.open({title:items.length===2 ? 'Porównanie dekorów' : 'Podgląd dekoru',contentNode:content,
      position:'center',width:'1060px',boxClass:'panel-box--rozrys decor-panel',
      onClose:()=>{ if(trigger.isConnected) trigger.focus({preventScroll:true}); }});
  }
  // Opening the built-in price list alone must not contact manufacturers.
  function isStarterCatalog(rows){
    const starters = FC.catalogStore?.getStarterMaterials?.();
    if(!starters?.length) return false;
    const ids = new Set(starters.map(row=>row.id));
    return rows.every(row=>ids.has(row.id) || !lookup(row));
  }
  function thumbnail(row,onDemand){
    const source = lookup(row);
    if(!source) return null;
    const btn = button('decor-thumb','',()=>openPreview([{row,source}],btn));
    btn.setAttribute('aria-label','Pokaż dekor '+source.code+' · '+nameOf(row));
    if(onDemand && !source.local){
      const wrap = el('span','decor-picture');
      wrap.append(el('span','decor-status','Pokaż wzór'));
      btn.append(wrap);
    }else btn.append(picture(source,false));
    return btn;
  }

  let gallery = false;
  const selected = new Map();
  function reset(){
    gallery = false;
    selected.clear();
  }
  function render(container,kind,rows){
    const toggle = document.getElementById('decorGalleryToggle');
    if(!toggle) return false;
    if(kind !== 'materials') reset();
    toggle.hidden = kind !== 'materials';
    toggle.textContent = gallery ? 'Cennik' : 'Próbnik';
    toggle.setAttribute('aria-pressed',String(gallery));
    toggle.onclick = ()=>{
      gallery = !gallery;
      selected.clear();
      ctx.renderPriceList();
    };
    container.classList.toggle('decor-mode',gallery);
    if(!gallery || !rows.length) return false;
    const entries = new Map();
    for(const row of rows){
      const source = lookup(row);
      if(!source) continue;
      if(!entries.has(source.key)) entries.set(source.key,{row,source,types:new Set()});
      entries.get(source.key).types.add(row.materialType);
    }
    const bar = el('div','decor-bar');
    const count = el('strong','', 'Dekory · '+entries.size);
    count.setAttribute('aria-live','polite');
    const compare = button('btn-primary','',()=>openPreview([...selected.values()],compare));
    const clear = button('btn','Wyczyść wybór',()=>{ selected.clear(); update(); });
    const grid = el('div','decor-grid');
    const controls = [];
    function update(){
      compare.disabled = selected.size!==2;
      compare.textContent = 'Porównaj ('+selected.size+'/2)';
      clear.hidden = !selected.size;
      for(const [key,btn] of controls){
        const picked = selected.has(key);
        btn.textContent = picked ? 'Wybrano ✓' : 'Do porównania';
        btn.setAttribute('aria-pressed',String(picked));
        btn.disabled = !picked && selected.size===2;
      }
    }
    bar.append(count,compare,clear);
    for(const [key,item] of entries){
      const {row,source} = item;
      const card = el('div','decor-card');
      const view = button('decor-sample','',()=>openPreview([item],view));
      view.append(picture(source,false),el('strong','',nameOf(row)),
        el('span','muted-tag xs',row.manufacturer+' · '+source.code+' · '+
          Array.from(item.types,t=>t==='splashback'?'panel ścienny':t).join(', ')));
      const pick = button('btn','',()=>{
        if(selected.has(key)) selected.delete(key);
        else if(selected.size<2) selected.set(key,item);
        update();
      });
      controls.push([key,pick]);
      card.append(view,pick);
      grid.append(card);
    }
    update();
    container.append(bar,grid);
    if(!entries.size) container.append(el('p','muted','Brak potwierdzonych zdjęć dla tego wyboru.'));
    return true;
  }
  FC.materialGallery = Object.freeze({lookup,thumbnail,isStarterCatalog,render,reset});
})();
