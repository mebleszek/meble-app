(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};
  const dom = root.FC.dataSettingsDom || {};
  const icons = root.FC.appIcons || {};
  const h = dom.h;

  const INFO = {
    kitchenDesigner:'Ustaw domyślne materiały, sprzęty i wyposażenie czterech standardów oraz kolejność szukania oszczędności. Zmiany dotyczą kolejnych propozycji w RYSUNKU. Zapisane oferty zachowują swoje ceny.',
    cabinetAppearance:'Tutaj obejrzysz modele szafek w 2D i 3D oraz sprawdzisz ich wygląd.',
    workers:'Wybierz osoby przypisane do stawek. Koszt stałego etatu obciąża miesiąc, pomoc dorywczą rozliczasz za godziny.',
    vehicles:'Koszt kilometra obejmuje paliwo i utrzymanie auta. Ustaw też stawki za dostawy z hurtowni.',
    equipment:'Różnicę między wymianą i odsprzedażą rozkładamy na miesiące użytkowania. Dodajemy średni koszt serwisu.',
    consumables:'Do stawek bierzemy średnią z 12 miesięcy. W miesiącu zakupu rozliczamy faktyczny wydatek.',
    profitability:'Przychód bez VAT pomniejszamy o zakupy, zatrudnienie i udział kosztów firmy. Wykonanie zastępuje odpowiednią część planu.',
    growth:'Porównanie korzysta z otwartych przyjętych robót albo ręcznej kolejki. Zmiany w symulatorze nie zapisują się w kosztach firmy.',
    security:'Ustawienie PIN do świadomego przejęcia projektu.',
    sessionDiagnostics:'Podgląd stanu bieżącej sesji i zgodności katalogów.',
    patterns:'Wzorce UI są źródłem prawdy dla nowych elementów interfejsu. Przed tworzeniem nowego modala, przycisku, pola lub ikony należy użyć istniejącego wzorca zamiast tworzyć lokalny wariant.',
    backup:'Kopie danych służą do zabezpieczenia aktualnego stanu programu oraz przenoszenia danych między urządzeniami. Raport pamięci jest w narzędziach testów.',
    defaults:'Globalne domyślne materiały i marki okuć są fallbackiem programu. Preferencje konkretnego pomieszczenia mają pierwszeństwo.',
    company:'Dane firmy, adres startowy transportu, telefon, e-mail i klucz OpenRouteService do darmowego przeliczania trasy.',
    businessCosts:'Koszty firmy to lista kosztów stałych i pomocniczych: lokal, media, księgowa, ochrona, samochód, programy i inne.',
    hourlyRates:'Stawki godzinowe firmy to profile używane przez czynności zależne od czasu: warsztat, montaż, specjalistyczna, pomocnik i własne.',
    tests:'Testy aplikacji prowadzą do dwóch obszarów: narzędzi pamięci oraz testów regresyjnych dokładanych w trakcie rozwoju programu.',
    workSources:'Źródła danych do czynności to centralny słownik nazw: techniczna nazwa, ludzka nazwa i opis, skąd program bierze wartość. To nie jest drugi zapis danych w szafkach.',
  };

  function addTileActivation(tile, onClick){
    if(typeof onClick !== 'function') return;
    tile.setAttribute('role', 'button');
    tile.setAttribute('tabindex', '0');
    tile.addEventListener('click', onClick);
    tile.addEventListener('keydown', (event)=>{
      const key = event && (event.key || event.code);
      if(key === 'Enter' || key === ' ' || key === 'Spacebar'){
        event.preventDefault();
        onClick(event);
      }
    });
  }

  function buildIcon(name){
    const wrap = h('span', { class:'data-settings-menu-tile__icon' });
    if(icons && typeof icons.create === 'function') wrap.appendChild(icons.create(name, 'app-ui-icon data-settings-menu-tile__svg'));
    else wrap.textContent = name === 'backup' ? 'B' : (name === 'tests' ? 'T' : (name === 'settings' ? 'U' : 'D'));
    return wrap;
  }

  function buildTitle(title, infoKey){
    const row = h('span', { class:'data-settings-menu-tile__title-row' }, [
      h('span', { class:'data-settings-menu-tile__title', text:title }),
    ]);
    const message = INFO[infoKey];
    if(message){
      if(FC.helpRegistry && typeof FC.helpRegistry.createTrigger === 'function') row.appendChild(FC.helpRegistry.createTrigger({ key:'dataSettings.menu.' + (FC.helpRegistry.safeKey ? FC.helpRegistry.safeKey(title) : title), title:title, message:message, scope:'dataSettings', className:'info-trigger data-settings-menu-tile__info', stop:true }));
      else {
        const infoBtn = h('button', { type:'button', class:'info-trigger data-settings-menu-tile__info', 'aria-label':`Pokaż informację: ${title}` });
        infoBtn.addEventListener('click', (event)=>{
          try{ event.preventDefault(); event.stopPropagation(); }catch(_){ }
          if(dom && typeof dom.info === 'function') dom.info(title, message);
        });
        row.appendChild(infoBtn);
      }
    }
    return row;
  }

  function buildTile(opts){
    const tile = h('div', { class:'data-settings-menu-tile' + (opts.disabled ? ' data-settings-menu-tile--disabled' : ''), 'data-settings-section':opts.section || '' }, [
      buildIcon(opts.icon),
      buildTitle(opts.title, opts.infoKey||opts.section),
      h('span', { class:'data-settings-menu-tile__sub', text:opts.sub }),
    ]);
    if(opts.disabled) tile.setAttribute('aria-disabled', 'true');
    else addTileActivation(tile, opts.onClick);
    return tile;
  }

  function render(scroll, setView){
    if(!(scroll && h)) return;
    scroll.innerHTML = '';
    const card = h('section', { class:'data-settings-card data-settings-menu-card' });
    const system = [buildTile({
      icon:'databaseBackup',
      title:'Backup i dane',
      sub:'Kopie danych, eksport i import danych programu.',
      section:'backup',
      infoKey:'backup',
      onClick:()=> setView('backup'),
    })];
    if(typeof root.FC.sessionDiagnostics?.open === 'function'){
      system.push(buildTile({
        icon:'activity',
        title:'Diagnostyka sesji',
        sub:'Raport o sesji i zgodności katalogów.',
        section:'sessionDiagnostics',
        onClick:()=>{
          root.FC.panelBox.close();
          return root.FC.sessionDiagnostics.open();
        },
      }));
    }
    const design = [buildTile({
      icon:'kitchen',
      title:'Projektant kuchni',
      sub:'Standardy, dekory, ergonomia i kolejność oszczędności.',
      section:'kitchenDesigner',
      onClick:()=>root.FC.designTools.open('layouts',()=>root.FC.kitchenSettings.open(scroll,setView),()=>scroll.isConnected),
    }),buildTile({
      icon:'box',
      title:'Wzorzec szafek',
      sub:'Grafika szafek używana we wszystkich projektach.',
      section:'cabinetAppearance',
      onClick:()=> setView('cabinetAppearance'),
    }),buildTile({
      icon:'layers',
      title:'Domyślne materiały i okucia',
      sub:'Globalny korpus, front, plecy oraz marki okuć używane jako fallback programu.',
      section:'defaults',
      infoKey:'defaults',
      onClick:()=> setView('defaults'),
    }),buildTile({
      icon:'calculator',
      title:'Dane do czynności i wyceny',
      sub:'Nazwa techniczna, nazwa przyjazna i opis, jak program ma czytać dane z szafek.',
      section:'workSources',
      infoKey:'workSources',
      onClick:()=> setView('workSources'),
    })];
    if(root.FC.projectTakeoverPin)system.splice(1,0,buildTile({
      icon:'shield',
      title:'Bezpieczeństwo',
      sub:'Wspólny PIN do świadomego przejęcia projektu.',
      section:'security',
      onClick:()=> setView('security'),
    }));
    const finance = [buildTile({
      icon:'building',
      title:'Dane firmy',
      sub:'Dane kontaktowe i ustawienia tras.',
      section:'company',
      infoKey:'company',
      onClick:()=> setView('company'),
    }),buildTile({
      icon:'wallet',
      title:'Koszty firmy',
      sub:'Czynsz, media, księgowa, ochrona, transport, narzędzia i pozostałe koszty stałe.',
      section:'businessCosts',
      infoKey:'businessCosts',
      onClick:()=> setView('businessCosts'),
    }),buildTile({
      icon:'people',title:'Pracownicy',sub:'Wynagrodzenia, dostępność i składy ekip.',section:'workers',
      onClick:()=>setView('workers'),
    }),buildTile({
      icon:'clock',
      title:'Stawki i przerwy',
      sub:'Stawki godzinowe, czas i próg przerwy oraz długość dnia pracy.',
      section:'hourlyRates',
      infoKey:'hourlyRates',
      onClick:()=> setView('hourlyRates'),
    }),buildTile({
      icon:'truck',title:'Samochody i transport',sub:'Pojazdy, paliwo, utrzymanie i koszt kilometra.',section:'vehicles',
      onClick:()=>setView('vehicles'),
    }),buildTile({
      icon:'wrench',title:'Maszyny i narzędzia',sub:'Rezerwa na wymianę i koszty serwisu.',section:'equipment',
      onClick:()=>setView('equipment'),
    }),buildTile({
      icon:'package',title:'Materiały eksploatacyjne',sub:'Taśmy, drobnica i zakupy według miesięcy.',section:'consumables',
      onClick:()=>setView('consumables'),
    }),buildTile({
      icon:'chart',title:'Statystyki i rentowność',sub:'Wyniki robót i porównanie czasu.',section:'profitability',
      onClick:()=>setView('profitability'),
    }),buildTile({
      icon:'trend',title:'Symulator rozwoju firmy',sub:'Zespół, kolejka i przepustowość warsztatu.',section:'growth',
      onClick:()=>setView('growth'),
    })];
    system.push(buildTile({
      icon:'tests',
      title:'Testy aplikacji',
      sub:'Narzędzia pamięci, smoke testy i sprawdzanie regresji.',
      section:'tests',
      infoKey:'tests',
      onClick:()=> { root.location.href = 'dev_tests.html'; },
    }));
    system.push(buildTile({
      icon:'layout',
      title:'Wzorce UI',
      sub:'Wzorcowe modale, przyciski, pola, ikony i elementy interfejsu do kopiowania 1:1.',
      section:'patterns',
      infoKey:'patterns',
      onClick:()=> { root.location.href = 'dev_ui_patterns.html'; },
    }));
    for(const [title,tiles] of [['Firma i finanse',finance],['Projektowanie i wycena',design],['System i bezpieczeństwo',system]]){
      const section=h('section',{class:'data-settings-menu-group'},[h('h3',{text:title})]);
      section.appendChild(h('div',{class:'data-settings-menu-grid'},tiles));card.appendChild(section);
    }
    scroll.appendChild(card);
  }

  root.FC.dataSettingsMenuView = { render };
})();
