## 23.12.2026 — porównanie standardów kuchni

RYSUNEK tworzy odrębne dane szafek, frontów i powierzchni. WYCENA pobiera materiały, akcesoria, robociznę i wspólny transport od unikalnego dostawcy według wyższej obowiązującej stawki. Obróbka odcinków HPL, dopasowanie blend, rozcięcie pasa narożnego 200 mm, LED, frezy i utrudniony montaż mają osobne źródła ilości. Bez mnożnika za nazwę standardu. Szczegóły w docs/agents/PRICING.md.

## 2026-11-05 — PDF robocizny z 27.10, implementacja części jednoznacznej

Źródło: `Meble-App_podsumowanie_ustalen_2026-10-27.pdf` (21 stron), SHA-256 `b621e9601d5ba7c3ae502d99b4fe8d90f1cd6ff674c6bde783a4202de016fe49`. Użytkownik zatwierdził implementację przy zachowaniu istniejącego UI cennika. Poniższe reguły zastępują pokrywające się normy z 23.10 **wyłącznie przy obecności nowych definicji w aktywnym katalogu**. Bez migracji istniejącego LOCAL-FIRST i bez przeliczenia zamrożonych ofert.

| Nowa czynność / rodzina ID | Ilość i norma | Profil |
|---|---|---|
| `pdf_door_adjust` | dla dodatniej liczby regulowanych zawiasów drzwiowych: 1 min/korpus + 1 min/zawias; 4 drzwi/8 zawiasów → 9 min | montaż |
| `pdf_site_join` | 5 min na każdą szafkę, również stojącą osobno; nie n−1 | montaż |
| `pdf_standing_place` | 5 min rozfoliowania/wstawienia na stojącą | montaż |
| `pdf_hanging_*` | HDF: 5 przygotowania szyny + 2 kołki × 1 + 5 zawieszenia + 5 poziomu + liczba zawieszek × 1; z łączeniem: 24 min przy 2 zawieszkach | montaż |
| `pdf_solid_back_*` | wisząca 18 mm: 5 ustawienia + 5 przygotowania + 2 mocowania × 5; z łączeniem: 25 min, bez wariantu HDF | montaż |
| `pdf_drawer_*` warsztat | wspólne przygotowania raz/korpus; trzy systemowe zewnętrzne: 40+22×3=106 min; skrzynkowe kulkowe/rolkowe: 35+55×3=200; dolny montaż: 40+44×3=172 | warsztat |
| `pdf_drawer_inner_*` | systemowe: start cięcia 5/korpus + 1/cięcie + 15/złożenie; skrzynkowe: złożenie 15 + front 5; wewnętrzne wpięcie 1; prowadnice i przygotowania według wspólnych operacji | warsztat |
| `pdf_drawer_site_adjust` | 5 min na każdą szufladę, także wewnętrzną; niezależnie od warsztatowego przypisania ręcznego | montaż |
| `pdf_dishwasher_*` | wstawienie 30/urządzenie + przygotowanie 15/front + montaż 30/front; jeden front: 75, dwa: 120; bez hydrauliki | montaż |
| `pdf_oven_*`, `pdf_microwave_*` | piekarnik 15+15=30; mikrofala 5+30=35; istniejące wyłączenie montażu nadal zeruje pracę | montaż |
| `pdf_wall_fix` (ręcznie) | 15 min/rzeczywisty dodatkowy punkt stojącej, bez startu | montaż |
| `pdf_handle_*` (ręcznie) | ustalenia 30 raz/zlecenie + 5/uchwyt + 1/śruba; 20 uchwytów po 2 śruby → 170 min | montaż |

Normy korzystają wyłącznie z dotychczasowych bloków 1/5/15/30/60 min, `time`, `timeStartStep`, aktualnej stawki i centralnych wymagań. 20 min frontu kulkowego to oddzielne 15+5; mocowania liczą rzeczywiste operacje 2×1/2×5, bez dodawania bloków do selektora. Wymagania szuflad określają system, prowadnice i użycie frontu; brak jednoznacznego technicznego opisu daje STOP, bez dopasowania po nazwie. Role centralnych generowanych wierszy określa ich zamknięty kod źródłowy, ponieważ obecny generator nie zachowuje pola `usage`; jawny rekord prywatny musi podać własne dane techniczne.

Stare ID/normy i ręczne przypisania pozostają niezmienione. Mapa zastępuje wyłącznie automat: stare regulacje → `pdf_door_adjust`, ogólny montaż szuflady → nowe warsztatowe etapy, zmywarka/piekarnik/mikrofala → ich nowe etapy. Stara ręczna praca nie wyłącza niezależnej regulacji szuflad u klienta. Prywatne konkurencyjne normy nadal wymagają jawnej decyzji i są audytowane.

**Doprecyzowanie właściciela 05.11:** okap ma 60 korpusu + dodatkowe60 + osobne przygotowanie30 = **150 min warsztatowych**; wyłączenie montażu AGD u klienta nie usuwa dostosowania korpusu. Poziomowanie tylko na nóżkach lub zawieszkach, bez podkładania pod inne korpusy: stojące z4/6 nóżkami mają34/36 min montażu, przy0 nie dostają początkowego15 ani końcowego5. Wisząca z0 zawieszek nie dostaje przygotowania poziomowania ani regulacji. Przygotowanie punktów mocowania pleców18 pozostaje pracą mocowania, nie regulacją wysokości. Cargo i instalacja podnośników są warsztatowe. HK-XS korzysta z pełnego cyklu zwykłego frontu; HK-S/HK top mają przygotowanie5, montaż15 z frontem, pakowanie5 i u klienta ponowne założenie1+mechanizmy, regulację1+mechanizmy oraz siłę5/front. Liczba podnośników pochodzi z bieżącego doboru AVENTOS; obsługujemy automatycznie tylko jednoznaczny jeden front i HK-XS/HK-S/HK top, bez zgadywania frontu łamanego. Cargo ma ręczne rzeczywiste ilości w dotychczasowym edytorze, bez zgadywania dwóch prowadnic z samej nazwy.

**Wstrzymane:** LED (wyraźnie odłożone do RYSUNKU; profile i plan zapisano w ROADMAP); nieustalone i robocze normy PDF; RYSUNEK i zależne od niego ilości. Przed automatyzacją lodówek trzeba rozstrzygnąć jednostkę regulacji własnych zawiasów, a przed płytą rozróżnić indukcję od gazu w istniejącym modelu. Nie zgadujemy typu z ogólnej nazwy. Cokoły, blendy, blaty i odcinki LED pozostają odłożone; można po potwierdzeniu dodać ręczne operacje z faktyczną ilością w istniejącym edytorze, bez nowego UI.

**Katalog urządzenia — zatwierdzone automatyczne uzupełnianie, 05.11:** właściciel odrzucił udostępnianie „Zapisz” bez edycji. Przycisk nadal pojawia się wyłącznie przy dodawaniu lub edytowaniu pozycji. W LOCAL-FIRST/localOnly brakujące fabryczne ID są dopisywane przy czystym starcie, po kontroli właściciela/binding i przez istniejącą transakcję globals/CAS, przed udostępnieniem cennika i WYCENY. Źródłem są te same `DEFAULT_HOURLY_RATES` i `DEFAULT_LABOR_DEFINITIONS` co w `ensureDefaultDefinitions`, ale istniejące rekordy nie są przekazywane do jego normalizacji/deduplikacji/przeliczania stawek: zachowujemy ich wszystkie pola, także nieaktywność, ID,45 min i ceny bez znacznika edycji. Normalizowane są wyłącznie nowe definicje. Pełne validateBundle14 domen pozostaje obowiązkowe; sprzecznych aliasów nie naprawiamy. Po commicie cache jest odtwarzany z potwierdzonego obrazu, więc cennik i WYCENA mają te same wartości. Powtórne uruchomienie nie dopisuje rekordów ponownie. Fizyczne oryginały/receipt, projekty, oferty oraz replicas/protected/outbox nie są zmieniane tą operacją. Nie uruchamiamy kanału Firebase ani nie oznaczamy danych jako zsynchronizowanych.

Przy przywracaniu trwałego draftu automatyczne uzupełnienie jest odłożone do następnego czystego startu; nie zmieniamy jego katalogowego punktu odniesienia, snapshotu ani RAM i nie wymuszamy odświeżenia. Nie naprawiamy przy tym brakujących całych domen, uszkodzonych danych lub konfliktów. Wyjątek dotyczy wyłącznie brakujących definicji w poprawnym istniejącym katalogu. Zakres runtime cloud pozostaje odrębny i nie uzyskał zgody na automatyczną publikację globals.

**CODE_READY / CI_PENDING / PHONE_PENDING.** [Testy i raport](tools/reports/wycena-labor-20261023.md).

## 2026-10-23 — zatwierdzone normy WYCENA-LABOR

> **Kanoniczny kontrakt norm i źródeł kalkulacji WYCENY, nie lista zadań.** Nie przeliczać zamrożonych ofert podczas porządków. Stan wykonania: [CURRENT_STATE.md](CURRENT_STATE.md).

Ten wpis zastępuje wcześniejsze normy pokrywających się automatów. Decyzje doprecyzowane przez właściciela w tej sesji: **starsze półki są regulowane, puszki wierci własny warsztat; standardowa wisząca HDF ma 2 własne NUT-y, 2 otwory HDF i 2 podcięcia boków**. Odczyt stosuje te wartości bez przepisywania starych szafek. Zamrożone oferty nie są przeliczane.

| Czynność / ID | Źródło ilości, jednostka | Norma w minutach | Stawka |
|---|---|---|---|
| `labor_body_h090` | `cabinet.count`, korpus; wysokość `cabinet.body_height_mm` | 60 do 900 mm samego korpusu | warsztat |
| `labor_legs_install` | `leg.count`, nóżka | 5 przygotowania + 1 × n, dla n=0: 0 | warsztat |
| `labor_hangers_install` | `hanger.count`, zawieszka | 5 przygotowania + 1 × n, dla n=0: 0 | warsztat |
| `labor_hdf_cutouts` | `hdf.cutout_count`, otwór/podcięcie | 5 wspólnego przygotowania + 1 × n; standard 2+2: 9 | warsztat |
| `labor_nuts_workshop` | `nut.workshop_count`, kompletny NUT | 5 przygotowania piły/przeniesienia + 1 × n; standard 2: 7 | warsztat |
| `labor_shelves_adjustable` | `shelf.adjustable_count`, półka | dla n>0: 15 × (1 + ceil(max(0,n−2)/3)); 12 otworów/półkę | warsztat |
| `labor_shelves_fixed` | `shelf.fixed_count`, półka na podpórkach | dla n>0: 15 × (1 + ceil(max(0,n−5)/7)); 4 otwory/półkę | warsztat |
| `labor_shelves_place` | `shelf.count`, półka | 5 przygotowania + 1 × n; 4→9, 8→13, 0→0 | montaż |
| `labor_hinge_drill` | `hinge.drill_count`, własna puszka | 5 wspólnego przygotowania + 1 × suma zawiasów | warsztat |
| `labor_hinge_layout` | `hinge.extra_drill_count`, dodatkowy zawias konkretnego frontu | 5 × Σ max(0,hᵢ−2); bez ponownego przygotowania | warsztat |
| `labor_hinge_fastening` | `hinge.fitting_count`, fizyczna operacja na zawiasie/prowadniku | 5 wspólnego przygotowania + 1 × n; 4 komplety = 8 operacji = 13 min | warsztat |
| `labor_door_trial` | `hinge.door_hinge_count`, zawias drzwiowy | 1 × n, bez przygotowania/regulacji | warsztat |
| `labor_door_pack` | `hinge.door_count`, front drzwiowy | 5 × n, ze zdjęciem, zabezpieczeniem i odłożeniem | warsztat |
| `labor_door_rehang` | `hinge.door_cycle_count`, front + jego zawiasy | 1 × (fronty + zawiasy), bez regulacji | montaż |
| `labor_door_adjust` | `hinge.door_cycle_count`, front + jego zawiasy | 1 × (fronty + zawiasy); 4 fronty/8 zawiasów = 12 min | montaż |

Wszystkie ilości 0 dają 0 minut i 0 kwoty, również w kalkulatorze ogólnym i audycie. Przygotowanie nalicza się raz na korpus dla danej operacji. Własne wiercenie 2/3/4/5 zawiasów jednego frontu daje 7/13/19/25 min; dwa fronty po dwa zawiasy dają 9 min. Puszki gotowe (`details.hingeDrilling=predrilled`) zerują oba składniki własnego wiercenia, zachowując materiałowe komplety zawiasowe.

### Jedna prawda ilości i wariant konstrukcyjny

- `cabinetHardwareRequirements.supportQuantities()` jest wspólnym odczytem dla MATERIAŁU i robocizny. Stojąca: szerokość <20 / 20–80 / >80 cm daje 1/2/3 nóżki w rzędzie; głębokość <20 / ≥20 cm daje 1/2 rzędy. Domyślne zmywarkowa/lodówkowa/piekarnikowa: 0/4/4. `details.additionalLegs` dodaje nieujemną całkowitą liczbę nóżek do tego samego wyniku.
- Wisząca z HDF ma domyślnie 2 zawieszki, z plecami 18 mm lub bez HDF — 0. `details.hangerCount` jest nadpisaniem całkowitym; brak pola oznacza automat. Szerokość >80 cm nie dodaje trzeciej zawieszki. Dolna podblatowa i moduł nie są szafką do zawieszenia.
- Automaty obróbek dotyczą zatwierdzonego **standardowego** wiszącego korpusu (`standardowa`/`standard`) z HDF: 2 otwory + 2 podcięcia, 2 własne NUT-y. Pozostałe konstrukcje nie dostają tych obróbek przez sam typ „wisząca”. Nadpisanie liczby zawieszek nie zmienia zapisanej technologii standardu HDF; zawieszka przy plecach 18 mm nie uruchamia HDF/NUT. Przy innym zakresie obróbek pozostają jawne ręczne ilości czynności. Typowa wisząca HDF: 7+9+7=23 min.
- `shelf.count` preferuje rzeczywiste półki z cutlisty. Stojąca/moduł szufladowy nie dostaje półek ze starych nieaktywnych pól. Jawne 0 nie jest zastępowane inną dodatnią wartością legacy. `details.shelfType` jest jednym wyborem na korpus: `adjustable` / `fixed`; domyślnie `adjustable`. Pakiety zawierają przygotowanie, rozmierzanie, szablon i wiercenie. Półki osadzane są dopiero u klienta.
- Zawiasy pochodzą z `getHingeRequirementsWithQty()`, z zachowaniem kluczy lewych/prawych drzwiczek przed agregacją. Warianty TIP-ON ze sprężyną i bez niej są grupowane ponownie po oryginalnym `doorKey`; dopłatę za trzeci zawias liczymy dopiero z sumy dla tego frontu. Brak identyfikacji frontów tworzy jawną pozycję audytu `automatic-blocked` z ostrzeżeniem STOP, zamiast szacowania z sumy korpusu.
- Fizyczne komplety materiałowe nie są podwajane. Źródło `hinge.fitting_count` opisuje dwie operacje na komplecie. Cykl drzwi pomija fronty szuflad i pomocnicze zawiasy podnośników.

### Cennik, zastępowanie automatów i dane

Nowe normy używają istniejących `time`, `timeStartStep`, `startHours`, `startQty`, `stepEveryQty`, `stepHours`, profili stawek i warunków. Minimalna zmiana modelu: **`startQty=0`** oznacza przygotowanie + krok za każdą sztukę, dopiero przy dodatniej ilości. Pozostałe normy, stawki użytkownika, dopłaty szerokości i gabarytoczasy wyższych korpusów pozostają zachowane. 150/250 zł/h to wyłącznie stawki startowe; przykład 50 zł regulacji nie jest stałą kwotą.

Doprecyzowanie kompatybilności WYCENA-LABOR-REPAIR (24.10.2026): brak `startQty`, `null` i pusty zapis zachowują historyczne domyślne **1**; wyłącznie jawne zero oznacza **0**. Odczyt/obliczenie nie przepisuje źródłowego rekordu. Stara norma 15 min startu + 5 min/krok, n=1, ma 15 min / 37,50 zł przy 150 zł/h; przygotowanie 5 min z jawnym zerem + 1 min/szt., n=4, ma 9 min.

`LABOR_REPLACEMENTS` zachowuje znaczenie i dane starych ID:

- `labor_mount_front` → `labor_door_trial` (pierwsze założenie na warsztacie);
- `labor_mount_hinge` → `labor_hinge_fastening`;
- `labor_adjust_front` → `labor_door_adjust`;
- `labor_loose_shelves` → oba wzajemnie wykluczające się pakiety wiercenia.

Pakowanie i ponowne założenie drzwi oraz osadzenie półek u klienta są odrębnymi operacjami; stare ręczne pozycje warsztatowe ich nie wyłączają. Przy obecności nowych definicji stary automat nie działa równolegle, również gdy nowe definicje zostały świadomie wyłączone. Stare pozycje pozostają dostępne dla istniejących ręcznych przypisań. Aktywne ręczne przypisanie przy szafce lub w ofercie zastępuje automat tego samego ID i jego jawnie zmapowane następniki. Pozycje `automatic-suppressed` pokazują źródłową ilość, zastępujące ręczne ID i zerową naliczoną kwotę; ręczny wpis zachowuje własną ilość, normę, notatkę i kwotę. Niespełniony warunek lub nieaktywna pozycja ręczna nie blokuje nowej automatyki. Nie identyfikujemy pozycji prywatnych po podobieństwie nazwy. Deduplikacja nowych/systemowych pozycji działa po dokładnym ID, idempotentnie.

Prywatna norma używająca tego samego operacyjnego źródła ilości co nowa norma systemowa wymaga jednoznacznego przypisania. Dwa konkurencyjne automaty otrzymują `automatic-blocked`, zero naliczenia i widoczny STOP z ID w centralnym audycie. Wybór ręczny normy o jednoznacznej roli zastępuje odpowiadające automaty bez zmiany prywatnych rekordów. Sam wspólny licznik nie rozstrzyga między ponownym założeniem a regulacją drzwi. Historyczny prywatny pakiet `shelf.count` o stawce `workshop` może kolidować wyłącznie z warsztatowymi wariantami wiercenia; ani konflikt, ani ręczne przypisanie tego pakietu nie wyłącza niezależnego `labor_shelves_place` o stawce montażowej. Niejednoznaczność wariantu warsztatowego pozostaje audytowana bez przenoszenia konfliktu na osadzenie u klienta. Jawne stare ID nadal korzystają wyłącznie z mapy powyżej. Nazwa i profil stawki nie służą do cichego scalania; zmiana profilu stawki nie pozwala naliczyć ponownie tej samej operacji. Niezależne czynności o innych rolach pozostają naliczane.

Transport zachowuje prywatne ID i przypisania. Przy nieedytowanym systemowym zerze startowym automat może użyć jednej jednoznacznej prywatnej stawki ze źródłem `transport.distance_km` (regresja: 5 zł/km × 12 km = 60 zł). Jawnie edytowana stawka systemowa, także zero, jest decyzją użytkownika; ręczne przypisanie stawki kilometrowej zastępuje automat. Konkurujące stawki bez jednoznacznej decyzji dają widoczny STOP, bez arbitralnego wyboru i bez przepisywania cennika. Wyłączenie automatu i brak dodatnich kilometrów zachowują dotychczasowe znaczenie.

Niedopasowane wymagania nóg/zawieszek pozostają w MATERIALE z ilością i ostrzeżeniami, lecz bez fikcyjnego ID lub symbolu `"false"`; prawidłowe dopasowanie nadal korzysta z katalogu i dotychczasowych preferencji.

Planowanie nadal oferuje wyłącznie 1/5/15/30/60 minut. Zapisane 45 minut pozostaje 45 w polach czasu, pakietach, formularzu i zapisie; formularz pokazuje je jako nieaktywną opcję „Zapisany czas”, bez dodawania nowego bloku do wyboru. Zapisane 60 pozostaje 60, a wyniki 45/75 nie są zaokrąglane. Pomoc czasu zawiera dokładny zatwierdzony tekst.

### Dokładność opisów działań — 24.10.2026

Opis WYCENY nie zaokrągla czasu do dwóch miejsc w godzinach przed pokazaniem działania. Preferuje minuty, zachowuje mnożnik, pełne źródłowe objętości i stawki oraz przygotowanie/kroki/progi. Całe pokazane działanie musi odtwarzać istniejącą kwotę do grosza; skrócenie śladowych błędów reprezentacji norm minutowych jest dopuszczone tylko po sprawdzeniu zgodności całego działania. Brak kompletnego rozbicia oznacza jawną informację o kwocie źródłowej, zamiast wymyślonego wzoru. Nie zmienia to kalkulatorów, norm, prywatnych stawek ani kwot.

Obowiązująca, zachowana reguła rejestru: wyświetlane kwoty używają `Math.round(kwota × 100) ÷ 100`; sumę działu zaokrągla się po dodaniu źródłowych kwot jego pozycji, a sumę przed rabatem tworzą zaokrąglone działy. Dlatego suma samych wyświetlonych groszy pozycji może różnić się od działu. Rabat jest obliczany od sumy przed rabatem i ograniczany do jej wysokości; rabat oraz wynik odejmowania niezaokrąglonego rabatu są zaokrąglane niezależnie. Audyt pokazuje te źródłowe wartości. Nie wprowadzono nowej polityki finansowej ani przeliczenia historii.

Przykłady: `2 × 5 min × 150 zł/h ÷ 60 = 25,00 zł`; `(2 + 4) × 1 min × 250 zł/h ÷ 60 = 25,00 zł`; `(5 + 2 × 1) min × 250 zł/h ÷ 60 = 29,17 zł`. Gabarytoczas: `(60 min + 0,20352 m³ × 15 min/m³) × 150 zł/h ÷ 60 = 157,63 zł`. Archiwalne dane pozostają zamrożone: widok może objaśnić zapisane liczby bez pobierania dzisiejszych cen i bez przepisywania zapisanej oferty. [Zakres, regresje i brakujące dowody](tools/reports/session-quota-exact-calculations.md).

Nowe pola szafki przechodzą istniejący zapis `fc_projects_v1` i zamknięty kontrakt eksportu projektu (tylko 2 nieujemne liczby całkowite oraz 2 zamknięte enumy). Brak drugiego storage i destrukcyjnej migracji. Nowe normy nie wymagają nowych pól CLOUD-3, zmiany transportu/CAS/Rules ani automatycznego zastosowania danych. `quoteCalculationRegister` przechowuje ilość, przygotowanie, kroki, wynik, stawkę, kwotę i źródło; snapshot zamraża wynik.

### Zakres i weryfikacja

60 minut skręcania obejmuje dokumentację, znalezienie/przeniesienie formatek, instruktaż, standardowe wiercenia konstrukcyjne, złożenie/skręcenie i plecy. Przygotowanie piły do NUT jest osobną operacją. Nie dodajemy cen własnych usług 10 zł/puszkę ani 7/3,50 zł za metr NUT. Nie dodajemy norm szuflad, podnośników, załadunku, wieszania szafek/szyn, poziomowania, przegród i planowania nawiertów. Nie zmieniamy projektowego PCV z pojedynczym zapasem 10%, ROZRYS 4/3/6, magazynu ani historii ofert.

Testy i granice dowodów, w tym CI oraz akceptacja fizycznego Androida/Windows: [raport implementacyjny](tools/reports/wycena-labor-20261023.md). Pełne CI uruchamia GitHub Actions dopiero po osobnej zgodzie właściciela. Wpis zasad nie oznacza CI_PASS, wydania ani zgody LIVE.


## 2026-10-19 — jedno obliczenie na niezmieniony przebieg WYCENY

Bez zmiany rejestru, algorytmu pakowania, cen lub zapasu PCV 10%. Wersja nazwana po
obliczeniu używa tej samej matematyki tylko przy niezmienionych wejściach; pierwotny builder
ponownie buduje metadane i proof. Inna cena, rabat, zakres, geometria lub konfiguracja wymaga
nowego obliczenia/odmowy. Współdzielenie walidacji PCV kończy się przed await i sprawdza
niezmienność danych. 24/24 porównania zapisanych wartości i fingerprintów bazowego main
przechodzą; historyczne snapshoty nie są przeliczane.
[Metoda, brak ceny jednego syntetycznego dekoru i osobna pełna wycena](tools/reports/quote-performance-auth-renewal.md).

## 2026-06-28 — Szuflady a rejestr wyliczeń v1

- Cutlista szafki dodaje wymagania okuć `Szuflady / prowadnice`, więc WYCENA dobiera prowadnice/system szuflady z katalogu tak jak inne okucia.
- Dla szuflad skrzynkowych formatki 18 mm i dno 10 mm zwiększają materiały oraz `cabinet.part_count`, więc wpływają też na projekt techniczny liczony od formatek.
- Szuflady systemowe nie generują fałszywych formatek skrzynkowych; rejestr powinien pokazać okucie systemowe albo brak ceny w katalogu.

Cache-busting: `20260628_drawer_systems_materials_v1`.

## 2026-06-28 — Podgląd klienta a rejestr wyliczeń

- Podgląd oferty klienta nadal nie pokazuje rejestru wyliczeń ani technicznych linii kosztowych.
- Na podstawie `totals` i `lines` model klienta buduje jedynie opisową listę `includedServices`, czyli zakres usług ujętych w cenie bez stawek, godzin, kilometrów i cen jednostkowych.
- Rejestr pozostaje jedynym źródłem kwot. `clientOffer.sections.includedServices` jest zamrożonym opisem handlowym, nie dodatkową matematyką.

## 2026-06-18 — WYCENA: retry zależności bez zmiany rejestru

- Rejestr wyliczeń WYCENY nie zmienia struktury ani matematyki.
- Poprawka dotyczy wyłącznie startu modułów `wycena-core-*`: przy chwilowo brakującej zależności moduł nie rzuca czerwonego błędu, tylko ponawia ładowanie.
- Sekcje `project`, `labor`, `carrying`, `quoteRates`, materiały i akcesoria pozostają w tym samym modelu.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-16 — CZYNNOŚCI a Projekt i przygotowanie v1

- Rejestr WYCENY bez zmian trzyma `Projekt i przygotowanie` w sekcji `project`.
- Zakładka CZYNNOŚCI używa tego samego kolektora `collectProjectPreparationLines`, żeby pokazać normoczas projektu technicznego w `Inne czynności`.
- Dzięki temu koszt projektu nie wraca do `Robocizny szafek`, ale czas projektu jest widoczny przy planowaniu pracy.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-15 — projekt techniczny z formatek v1

- W MATERIALE przy każdej szafce dodano podsumowanie `Formatki: X szt.` liczone z pozycji materiałowych szafki, razem z frontami i HDF/plecami.
- W modalu szafki dodano ptaszek `Nietypowy projekt`.
- Dodano źródła do cennika robocizny:
  - `cabinet.part_count` — ilość formatek szafki,
  - `cabinet.unusual_project_count` — 1, gdy szafka ma zaznaczony nietypowy projekt.
- Dodano opcję czasu `1 min` do wyboru czasu bazowego, czasu startowego i czasu za krok.
- Dodano startowe pozycje w cenniku:
  - `Projekt techniczny — formatki`: 1 min × stawka specjalistyczna × ilość formatek,
  - `Projekt techniczny — nietypowa szafka`: 15 min + gabarytoczas 1 h/m³ dla szafki z ptaszkiem.
- Podbito wersję `derivedFacts`, żeby stare cache bez nowych faktów nie były używane jako aktualne.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-15 — wysokość korpusu bez nóg + nowe skręcanie v1

- Dla stojących szafek formatki korpusu liczą teraz wysokość korpusu bez nóżek/cokołu: `body_height = height - legHeight`.
- W modalu stojącej szafki dodano pole `Wys. nóżek / cokołu`; domyślnie bierze wartość z ustawień pomieszczenia, a w konkretnej szafce zapisuje się tylko indywidualne nadpisanie.
- Dodano źródła robocizny: `cabinet.body_height_mm` i `cabinet.body_volume_m3`.
- Cennik startowy skręcania korpusów został zastąpiony nowym czystym zestawem: progi 90/150/210/230/powyżej 230 cm po `body_height` oraz dopłaty za szerokość.
- Stare startowe pozycje skręcania oparte o pełne `cabinet.height_mm` są usuwane przez migrację/deduplikację cennika, a nie zostawiane jako wyłączone śmieci.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-14 — CZYNNOŚCI: Inne czynności + czas dojazdu v1

- W zakładce CZYNNOŚCI pod `Czynności dodane ręcznie` dodano akordeon `Inne czynności`.
- Do `Inne czynności` trafiają ogólne czynności mebli niezwiązane z konkretną szafką. Na tym etapie automatycznie trafia tam `Czas dojazdu` z Inwestora.
- W CZYNNOŚCIACH dla transportu pokazywany jest czas dojazdu, bez kilometrów.
- W WYCENIE dodano osobną pozycję transportową `Czas dojazdu`, liczoną z czasu dojazdu przy inwestorze i stawki montażowej.
- Kilometry transportu zostają w osobnej pozycji `Transport do klienta`.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-14 — WYCENA: wnoszenie jako osobny dział v1

- Wnoszenie/logistyka mebli zostały wyjęte z działu `Robocizna szafek` w WYCENIE.
- Automaty `labor_carrying_cabinet`, `labor_carrying_disassembly` oraz wnoszenie wysokich frontów dalej korzystają z tych samych cenników i stawek, ale ich wynik trafia do osobnego działu `Wnoszenie mebli`.
- `quoteCalculationRegister`, snapshot, podsumowanie WYCENY i modal szczegółów mają osobny total `carrying`.
- Nie usuwano żadnych trybów robocizny ani stawek; zmiana dotyczy klasyfikacji wyniku w WYCENIE.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.


## 2026-06-09 — Źródła ilości robocizny w rejestrze v1

- Paczka: `site_labor_quantity_values_link_v1.zip`.
- Linie robocizny szafek w `quoteCalculationRegister` zachowują teraz metadane `quantitySource`, `quantitySourceLabel`, `quantitySourceValue` i `quantitySourceDisplay`.
- Nota/audyt linii robocizny pokazuje, z którego źródła pochodzi ilość, np. `Liczba zawiasów (hinge.count) = 4 szt.`.
- Rejestr zapisuje wynik użyty w ofercie jako snapshot kalkulacji, ale nie tworzy drugiej prawdy w aktualnych danych szafki.
- Źródła są odczytywane przez `FC.workQuantityFacts` podczas generowania WYCENY.

## 2026-06-06 — Rejestr jako kotwica nowych sum WYCENY v1

- Paczka: `site_quote_single_truth_pre_labor_tests_v1.zip`.
- `quoteCalculationRegister` jest traktowany jako główne źródło nowych sum WYCENY: materiały, akcesoria, robocizna szafek, robocizna/stawki, montaż AGD, rabat, suma przed rabatem i razem.
- `quoteSnapshot.buildSnapshot()` ma brać `totals` z `calculationRegister`, jeżeli rejestr jest dostępny. Fallbacki zostają tylko dla starszych snapshotów.
- Audyt WYCENY ma preferować `snapshot.calculationRegister`, żeby historia/oferty i szczegóły korzystały z tego samego wyniku.
- Dodano regresję `tools/quote-single-truth-pre-labor-smoke.js`, która pilnuje tej ścieżki przed podpięciem właściwego liczenia robocizny.

## 2026-06-04 — Zawias + prowadnik jako komplet lub składane części v1

- Paczka: `site_hinge_driver_components_v1.zip`.
- Dodano kategorię okuć `Prowadniki` oraz jawne parametry techniczne do parowania bez osobnej tabeli zgodności: `rola_kompletu`, `system_kompatybilnosci`, `typ_prowadnika`, `forma_prowadnika`, `pokrycie_prowadnika`.
- `Osobno` nie jest już typem prowadnika; jest sposobem pokrycia prowadnika (`w komplecie` / `osobno` / `bez prowadnika`). Typ prowadnika i forma prowadnika są osobnymi cechami technicznymi.
- `Zerowy uskok` pozostaje cechą zawiasu / klasy zawiasu, nie cechą prowadnika.
- WYCENA może pokryć `Komplet zawiasowy` gotowym kompletem z katalogu albo, gdy wybrany zawias wymaga prowadnika osobno, dobrać osobny prowadnik po tym samym producencie, systemie kompatybilności, typie i formie prowadnika. Nie dodano słownika zgodności — parowanie jest jawne po parametrach.
- W formularzu okucia brakujące obowiązkowe dane techniczne są oznaczane bezpośrednio przy polach: czerwona obwódka/tło i opis `Wymagane do wyceny`.
- Pola boolean, np. hamulec i sprężyna, rozróżniają `Nie ustawiono`, `Tak` i `Nie`; puste pole nie jest już traktowane jak `nie`.
- Dodano test `tools/hinge-driver-components-smoke.js` i rozszerzono testy kompletności danych technicznych.
- Cache-busting: `20260604_hinge_driver_components_v1`. Raport: `tools/reports/hinge-driver-components-v1.md`.

## 2026-06-04 — Zawias 107° jako zamiennik 110° + filtr danych technicznych v1

- Paczka: `site_hinge_107_tech_todo_filter_v1.zip`.
- Naprawiono dobór zawiasów w WYCENIE: `catalogOptionSourceItemIds` i bezpośrednie źródła opcji nie mogą blokować preferowanego producenta. Jeżeli preferencja w WYWIADZIE wskazuje np. GTV, a GTV ma zawias 107° z klasą `standardowy 90–120°` i tymi samymi cechami (`nakładany`, `prowadnik`, `hamulec`, `sprężyna`), WYCENA może dobrać GTV zamiast Bluma 110°.
- Opcje katalogowe zawiasów kanonicznych są grupowane po funkcji/klasie, a nie po samym kącie rzeczywistym. Kąt rzeczywisty jest rankingiem w obrębie tej samej klasy, nie blokadą zamiennika.
- Dodano centralny status kompletności danych technicznych `evaluateItemTechnicalStatus`. Pozycja z brakującymi wymaganymi parametrami technicznymi jest oznaczana jako `Do uzupełnienia tech.` i nie bierze udziału w automatycznym doborze WYCENY ani w podglądzie zamienników jako poprawny kandydat.
- W katalogu `Okucia i akcesoria` dodano jeden szybki filtr `Do uzupełnienia tech.` obejmujący zarówno brak danych, jak i dane niepełne.
- Na karcie okucia dodano czerwony chip `Do uzupełnienia tech.` dla pozycji problemowych. W modalu edycji, w sekcji `Dane techniczne`, program pokazuje listę brakujących parametrów do automatycznej wyceny.
- Dodano test `tools/hardware-technical-completeness-smoke.js` oraz rozbudowano test WYCENY, żeby pilnować przypadku GTV 107° vs Blum 110° i blokowania pozycji z niepełnymi danymi.
- Cache-busting: `20260604_hinge_107_tech_todo_filter_v1`. Raport: `tools/reports/hinge-107-tech-todo-filter-v1.md`.

## 2026-06-03 — Zawiasy: kąt rzeczywisty i klasa zamienności kąta v1

- Paczka: `site_hinge_angle_class_resolver_v1.zip`.
- Rozdzielono w danych technicznych zawiasów dwa znaczenia kąta: `kat_rzeczywisty` jako nominalny/rzeczywisty kąt konkretnego produktu oraz `klasa_kata` jako słownikowa klasa zamienności, np. `standardowy 90–120°`, `zerowy uskok 155°`, `narożny 170°`, `równoległy wpuszczany 95°`, `lodówkowy 95°`.
- Stare pole `kat_otwarcia` jest traktowane jako legacy/źródło migracyjne. Nie powinno być głównym polem edycji dla zawiasów; przy odczycie program przenosi jego wartość do `kat_rzeczywisty` i wylicza `klasa_kata`, jeśli jej brakuje.
- Dobór WYCENY porównuje cechy zawiasów łącznie: nałożenie, klasę zamienności kąta, prowadnik, hamulec/domyk, sprężynę i inne kluczowe parametry. Kąt rzeczywisty służy do rankingu: najpierw dokładny, potem najbliższy w tej samej klasie.
- Zawias 107° z klasą `standardowy 90–120°` może spełnić wymaganie zwykłego 110° przy tym samym nałożeniu/prowadniku/hamulcu. Zawias 170° narożny nie może spełnić wymagania 110°, bo ma inną klasę funkcjonalną.
- W technicznych definicjach zawiasów `Prowadnik / montaż` jest cechą kluczową i ma być porównywany, a nie ignorowany.
- Dodano/rozbudowano test `tools/wycena-hinge-requirement-override-smoke.js`: pilnuje, że GTV 107° w klasie 90–120° może zastąpić wymagane 110°, a 170° narożny nie jest dobierany jako zwykły zawias.
- Cache-busting: `20260603_hinge_angle_class_resolver_v1`. Raport: `tools/reports/hinge-angle-class-resolver-v1.md`.

## 2026-06-03 — WYCENA: ścisły dobór wariantu zawiasu po wymaganiu v1

- Paczka: `site_wycena_hinge_strict_resolver_v1.zip`.
- Naprawiono dobór konkretnego okucia w WYCENIE dla wymagań zawiasów bez `catalogOptionSourceItemIds` albo ze starszych danych. Wymaganie `110° nakładany` nie może dobrać zawiasu `170° narożny` tylko dlatego, że ogólny parametr kąta został potraktowany jako „minimum taki sam albo większy”.
- Resolver WYCENY dla `hardwareGroup: hinges` najpierw sprawdza kanoniczny typ techniczny kandydata: `110° nakładany`, `110° wpuszczany`, `155° zerowy uskok`, `170° narożny`, `równoległy wpuszczany`, `lodówkowy nakładany`. Jeżeli wymaganie jest kanoniczne, kandydat innego typu jest odrzucany.
- Zachowano wcześniejszą zasadę: aktualne wymagania zawiasów idą do WYCENY z centralnego helpera `cabinet-hardware-requirements`, a nie z opisowej kopii cutlisty.
- Rozbudowano test `tools/wycena-hinge-requirement-override-smoke.js`: legacy wymaganie `Zawias 110° nakładany` bez source IDs musi dobrać `71B3550+173L6100`, a nie `71T6550+174E6100`.
- Cache-busting: `20260603_wycena_hinge_strict_resolver_v1`. Raport: `tools/reports/wycena-hinge-strict-resolver-v1.md`.

## 2026-06-03 — WYCENA bierze ręczne wymagania zawiasów z jednej prawdy v1

- Paczka: `site_wycena_hinge_override_source_v1.zip`.
- Naprawiono ścieżkę `WYWIAD → wymagania zawiasów → WYCENA`: ręczne nadpisanie wymagań kompletu zawiasowego w modalu szafki musi zmieniać pozycję dobraną w WYCENIE i wynik finansowy, jeśli wybrany wariant ma inną cenę.
- `WYCENA` zbiera wymagania zawiasów bezpośrednio z centralnego helpera `cabinet-hardware-requirements`, a nie z opisowej/starej kopii w cutliście. Cutlista nadal może pokazywać okucia w MATERIAŁ/ROZRYS, ale dla zawiasów WYCENA ma źródło w wymaganiu technicznym szafki.
- Resolver WYCENY najpierw korzysta z `catalogOptionSourceItemIds` zapisanych przy wymaganiu z katalogu/słowników okuć. Dzięki temu wariant wybrany w panelu, np. równoległy wpuszczany albo lodówkowy, wskazuje konkretną pozycję katalogową wspierającą ten wariant, z preferencją producenta z WYWIADU.
- Różne wymagania lewych i prawych drzwiczek generują osobne linie akcesoriów w WYCENIE, z osobnymi cenami i ilościami. Nie wolno zlewać ich z powrotem do domyślnego `110° nakładany`.
- Dodano test `tools/wycena-hinge-requirement-override-smoke.js`, który symuluje stary/stale cutlist i sprawdza, że WYCENA nadal bierze aktualny override z centralnej logiki szafki.
- Cache-busting: `20260603_wycena_hinge_override_source_v1`. Raport: `tools/reports/wycena-hinge-override-source-v1.md`.

## 2026-06-03 — Wspólne przyciski zawiasów jeden pod drugim v1

- Paczka: `site_hinge_requirements_pair_buttons_stacked_v1.zip`.
- W panelu `Wymagania techniczne do wyceny` dla korpusu dwudrzwiowego wspólne akcje pod kolumnami `Lewe drzwiczki │ Prawe drzwiczki` mają teraz pełną szerokość i są ułożone jedna pod drugą: `Zmień oba`, a pod nim `Przywróć domyślne dla obu`.
- Osobne przyciski per strona (`Zmień`, `Przywróć domyślne`) zostają bez zmian, żeby nadal można było ustawić inne wymagania dla lewych i prawych drzwiczek.
- Zmiana dotyczy tylko układu UI przycisków wspólnych; nie zmieniono logiki wymagań zawiasów, kaskadowego wyboru, katalogu okuć ani danych override.
- Cache-busting: `20260603_hinge_requirements_pair_buttons_stacked_v1`. Raport: `tools/reports/hinge-requirements-pair-buttons-stacked-v1.md`.

## 2026-06-03 — Wspólne akcje zawiasów dla szafki dwudrzwiowej v1

- Paczka: `site_hinge_requirements_pair_actions_v1.zip`.
- W skróconym panelu `Wymagania techniczne do wyceny` dla korpusu dwudrzwiowego zostają osobne akcje per strona: `Zmień` i `Przywróć domyślne` dla lewych oraz prawych drzwiczek.
- Pod obydwoma kolumnami dodano wspólne akcje: `Zmień oba` oraz `Przywróć domyślne dla obu`, żeby jednym wyborem ustawić ten sam komplet zawiasowy na lewą i prawą stronę albo zresetować oba override.
- Wspólna akcja nie zastępuje wyboru per strona. Asymetryczne wymagania nadal są możliwe, a układ `Lewe drzwiczki │ Prawe drzwiczki` pozostaje bez zmian.
- `Zmień oba` korzysta z tego samego kaskadowego wyboru wymagań technicznych: typ/nakładanie → kąt → prowadnik → hamulec/domyk. Nadal nie wybieramy producenta, modelu ani symbolu katalogowego w modalu szafki.
- Cache-busting: `20260603_hinge_requirements_pair_actions_v1`. Raport: `tools/reports/hinge-requirements-pair-actions-v1.md`.

## 2026-06-03 — Kaskadowy wybór wymagań zawiasów w panelu szafki

- Wymagania `komplet zawiasowy` w WYWIADZIE są nadal technicznym wejściem dla WYCENY, nie wyborem produktu.
- Wybór ręcznego override zawiasów ma być kaskadowy po cechach: typ/nakładanie → kąt → prowadnik → hamulec/domyk. To zabezpiecza przyszłe katalogi z większą liczbą wariantów, bez długiej listy produktów.
- Wariant katalogowy nie niesie ilości kompletów. Ilość wynika wyłącznie z geometrii i strony drzwiczek konkretnej szafki. Audyt i WYCENA mają pokazywać tę ilość z centralnego wymagania szafki.
- Dla dwóch drzwiczek override lewy/prawy musi pozostać osobny. Zmiana jednej strony nie może scalać wymagań do jednego bloku ani gubić układu lewe/prawe.
- Cache-busting: `20260603_hinge_requirements_cascade_keep_doors_v1`. Raport: `tools/reports/hinge-requirements-cascade-keep-doors-v1.md`.

## 2026-06-03 — Skrócony widok wymagań zawiasów w WYWIADZIE

- Widok wymagań zawiasów w modalu szafki ma być prosty: skrót + status `Domyślnie`/`Ręcznie` + przyciski `Zmień` i `Przywróć domyślne`.
- Pełna technika nie ma zaśmiecać prostej szafki na starcie. Szczegóły są dostępne dopiero po akcji `Zmień`.
- `Przywróć domyślne` usuwa override dla konkretnych drzwiczek i przywraca regułę centralną, bez ręcznego kasowania danych.
- WYCENA nadal ma korzystać z centralnego wymagania `komplet zawiasowy`; modal szafki nie wybiera producenta/modelu.
- Cache-busting: `20260603_hinge_requirements_cascade_keep_doors_v1`. Raport: `tools/reports/hinge-requirements-compact-actions-v1.md`.

## 2026-06-03 — Wymagania zawiasów z katalogu okuć v1

- Panel szafki ma budować listę wymagań zawiasów z katalogu okuć/akcesoriów i parametrów technicznych, nie z ręcznie wpisanej listy presetów.
- Deduplikacja odbywa się po cechach technicznych wymagania, dzięki czemu np. Blum i GTV o tych samych cechach dają jedną opcję techniczną `110° nakładany`.
- Wymaganie zawiasowe w danych szafki to `komplet zawiasowy`, czyli potrzeba techniczna zawias + prowadnik z cechami, a nie osobne luźne wpisy `zawias` i `prowadnik`.
- WYCENA ma później pokryć to wymaganie gotowym kompletem katalogowym albo składnikami, zachowując ostrzeżenia, jeśli czegoś nie da się dobrać.
- Cutlista nie powinna zaszywać producenta w źródłowym materiale okucia; dla zawiasów używać `Okucia: komplet zawiasowy`.
- Cache-busting: `20260603_hinge_requirements_cascade_keep_doors_v1`. Raport: `tools/reports/hinge-catalog-requirement-options-v1.md`.

## 2026-06-02 — Doprecyzowanie: wymaganie techniczne a pokrycie katalogowe okuć

- Wymaganie techniczne szafki nie jest tym samym co pozycja katalogowa. Szafka ma zapisywać potrzebę funkcjonalno-montażową, a WYCENA ma dopiero znaleźć sposób pokrycia tej potrzeby w katalogu.
- Dla drzwiczek właściwym wymaganiem jest `komplet zawiasowy`, nie dwa luźne wymagania `zawias` i `prowadnik`. `Komplet zawiasowy` zawiera cechy: typ/nakładanie, kąt otwarcia, wymagany prowadnik, hamulec i ilość kompletów na dane drzwiczki.
- Katalog może spełnić to wymaganie jedną pozycją typu komplet `zawias + prowadnik` albo kilkoma pozycjami składowymi, np. osobny zawias i osobny prowadnik. To jest decyzja resolvera WYCENY, a nie modala szafki.
- Strategia resolvera: najpierw szukać gotowego kompletu spełniającego wszystkie cechy, potem — jeśli komplet nie istnieje — próbować dobrać wymagane składniki osobno. Jeśli brakuje składnika, audyt ma pokazać brak pokrycia wymagania.
- Nie wolno łatać tego ogólnym tekstem typu `zawiasy Blum` albo `prowadnik standardowy` bez powiązania z wymaganiem technicznym.
- Ta sama zasada ma obowiązywać przyszłe okucia: prowadnice/szuflady, podnośniki, cargo, systemy narożne, profile LED, drążki i inne akcesoria. Wymaganie opisuje funkcję i cechy, katalog może ją pokrywać kompletem lub elementami.
- Lista wyboru wymagań w panelu szafki ma być budowana z danych systemu: słowników/kategorii okuć, katalogu i `technicalParams`, z deduplikacją po cechach. Nie dodawać hardcodowanych presetów jako źródła prawdy.

## 2026-06-02 — Wymagania zawiasów per drzwiczki w WYWIADZIE

- Panel `Wymagania techniczne do wyceny` w modalu szafki pokazuje i zapisuje wymagania zawiasów jako dane techniczne szafki, nie jako konkretny produkt katalogowy.
- Dla korpusu dwudrzwiowego wymagania lewych i prawych drzwiczek mogą być inne. WYCENA ma dobierać produkty po tych wymaganiach, a nie po ogólnym tekście typu `zawiasy Blum`.
- Zmiana typu zawiasu w panelu jest przygotowaniem pod przyszłe przeliczanie geometrii frontu dla zawiasów wpuszczanych/nakładanych.

# Rejestr wyliczeń oferty — ustalenia i zakres v1

Plik opisuje ustalenia dla etapu `site_quote_calculation_register_v1.zip`. Czytać przed dalszymi zmianami w WYCENIE, cennikach materiałów, robociznie i snapshotach ofert.

## Cel

WYCENA nie ma już liczyć kosztów „bokiem” i potem tylko pokazywać sum. Każda złotówka w podsumowaniu oferty ma mieć pozycję źródłową w centralnym rejestrze wyliczeń. Podsumowanie w WYCENIE ma wyświetlać sumy z tego rejestru, a kliknięcie zwykłej linijki podsumowania ma otwierać wewnętrzny modal audytu.

Szczegóły są tylko dla użytkownika programu. PDF dla klienta pozostaje prosty, bez pełnego rozbicia kosztów.

## Zasady cennika materiałów

Każda pozycja materiałowa w cenniku ma jawnie ustawioną jednostkę ceny:

- `arkusz` — płyty/laminaty i materiały arkuszowe liczone z ROZRYSU,
- `m²` — gotowe fronty lakierowane/akrylowe oraz HDF/plecy,
- `mb` — obrzeża,
- `szt.` — blaty i inne całe sztuki.

WYCENA nie zgaduje jednostki po samej nazwie, tylko bazuje na polu `priceUnit`. Fallback po nazwie/typie istnieje wyłącznie zabezpieczająco dla starych danych.

## Zasady liczenia materiałów

- Laminaty / płyta meblowa: liczba arkuszy z ROZRYSU × cena za arkusz.
- Korpus i front z tego samego realnego materiału mają trafić do wspólnego rozkroju, bo koszt może spaść przy wspólnym arkuszu.
- Front lakierowany / akrylowy: m² gotowego frontu × cena za m². Nie mnożyć przez dwie strony.
- HDF / plecy: m² × cena za m².
- Obrzeża: realne mb oklejanych krawędzi + 10% zapasu × cena za mb. W szczegółach ma być widać metry z elementów i metry po doliczeniu 10%.
- Blaty: całe sztuki, startowo jako blat 4,1 m.
- Procent odpadów z arkuszy zostaje odłożony na później — w v1 nie dodawać osobnego narzutu odpadów.

## Cena startowa

Ceny startowe nie są ukryte. Mają być normalnymi pozycjami w cennikach, widocznymi i edytowalnymi.

Etykieta `Cena startowa` ma być widoczna przy pozycji na liście cennika, a nie dopiero w środku formularza edycji.

Zasada:

- pozycja startowa ma `starterPrice: true` i brak `priceUserEditedAt`,
- po pierwszym ręcznym zapisie/edycji pozycja dostaje `starterPrice: false` oraz `priceUserEditedAt`,
- wtedy etykieta `Cena startowa` znika.

To oznacza, że program sprawdza, czy pozycja była choć raz ręcznie edytowana.

## Robocizna szafek

Robocizna szafek ma być pokazywana po numerach szafek z WYWIADU. Modal szczegółów ma pokazać każdą szafkę i czynności przy niej, np. skręcenie korpusu, półki, ręczne czynności, później montaż frontów, zawiasów, regulację, szuflady, podnośniki, cargo.

W v1 działa istniejące rozbicie robocizny po szafkach oraz szczegóły reguł, które już są w modelu robocizny. Automaty dla montażu frontów, zawiasów, regulacji, szuflad, podnośników i cargo jako pełne wykrywanie z konstrukcji szafki są do dopracowania w kolejnych etapach.

## Modal szczegółów WYCENY

Klikalne są zwykłe linijki podsumowania. Nie zmieniać ich wizualnie na przyciski ani akordeony.

Kliknięcie otwiera modal:

- `Materiały` — podział na arkusze/rozkrój, m²/gotowe fronty, HDF, obrzeża, sztuki/blaty.
- `Akcesoria` — okucia i akcesoria z ilością, jednostką, ceną i ostrzeżeniami.
- `Robocizna szafek` — grupowanie po szafkach.
- `Robocizna / stawki wyceny` — ręczne stawki/pozycje robocizny.
- `Montaż AGD` — urządzenia z zaznaczonym montażem.
- `Razem` — analiza oferty, ranking największych kosztów, procentowy podział i ostrzeżenia.

Przy pozycjach mają być ikony `?` z opisem algorytmu liczenia.

## Ostrzeżenia

Rejestr wyliczeń ma pokazywać ostrzeżenia, m.in.:

- brak ceny jednostkowej,
- suma działu 0 zł,
- cena startowa,
- brak pozycji w danym dziale,
- brak cennika obrzeża mimo wykrytych mb obrzeża.


## Doprecyzowanie po testach modala — 2026-06-01

- W modalach szczegółów działy mają działać jako akordeony aplikacyjne: otwarcie jednego zwija pozostałe, a środkowa część modala ma własny scroll. Treść nie może być ucinana przez stopkę z przyciskiem `Wróć`.
- Ostrzeżenia mają być przypisane do właściwego działu. Widok `Razem` może zbierać wszystkie ostrzeżenia, ale `Materiały`, `Akcesoria`, `Robocizna szafek`, `Robocizna / stawki wyceny` i `Montaż AGD` pokazują tylko swoje sprawy.
- Obrzeże startowe w cenniku materiałów: używać `Obrzeże PCV standard`. Nie dodawać osobnej pozycji ABS jako startowej, bo ABS traktujemy jako zamienny i niepotrzebny na tym etapie.
- Akcesoria muszą być rozpoznawane po wymaganiu technicznym, nie po ogólnym napisie. Dla pozycji z cutlist/formatki musi być przekazywane `hardwareRequirement`: grupa, kategoria, cechy techniczne, reguła źródłowa i ilość. WYCENA ma próbować dobrać konkretną pozycję katalogową z producenta/preferencji i cech. Jeżeli się nie da, ma pokazać wymaganie i ostrzeżenie zamiast udawać, że `zawiasy Blum` jest konkretnym produktem.
- Jeżeli dla jakiegoś rodzaju szafki/akcesorium brakuje `hardwareRequirement`, zapisać to jako regresję/odłożone zadanie i poprawiać całościowo dla wszystkich typów szafek, nie jednorazową łatą pod jeden przypadek.

## Doprecyzowanie PCV: jedna prawda MATERIAŁ → WYCENA — 2026-06-01

- Ilość obrzeża w WYCENIE musi pochodzić z tej samej logiki co `Okleiny — suma mb` w MATERIAŁ. WYCENA nie może liczyć PCV niezależnie z agregatu ROZRYSU.
- PCV / obrzeże jest właściwością realnego materiału formatki, nie typu elementu. Bok, półka, front, wieniec lub inna formatka może mieć PCV tylko wtedy, gdy jej materiał ma typ `laminat`.
- Dla lakieru, akrylu, HDF, blatów, okuć i innych materiałów nie-laminatowych checkboxy PCV w MATERIAŁ nie są dostępne, a stare zapisane krawędzie są ignorowane w obliczeniach.
- W audycie WYCENY linia obrzeża pokazuje: realne mb z elementów, zapas +10%, mb do wyceny, cenę za mb i koszt.
- Startowe obrzeże pozostaje tylko jako `Obrzeże PCV standard`. Nie dodawać ABS.


## Doprecyzowanie WYWIAD → WYCENA: wymagania techniczne widoczne przy szafce — 2026-06-02

- Modal dodawania/edycji szafki ma pokazywać sekcję `Wymagania techniczne do wyceny`, żeby użytkownik widział, jakie cechy techniczne dana szafka przekazuje później do WYCENY.
- Sekcja nie może pokazywać konkretnych produktów katalogowych ani producentów typu `Blum zawias nakładany`. Pokazuje wymagania: np. zawias, cecha/nakładanie, kąt otwarcia, prowadnik, hamulec, ilość i reguła źródłowa.
- Źródłem tej sekcji jest centralny helper `cabinet-hardware-requirements`. Modal nie ma tworzyć własnej logiki okuć; jest widokiem tej samej prawdy, z której później korzysta WYCENA.
- Jeżeli szafka nie wymaga zawiasów, panel ma pokazać jawny powód, np. szafka szufladowa, zmywarka, lodówka bez włączonych zawiasów meblowych.
- Dla kolejnego etapu prowadnice/szuflady mają zostać dodane do centralnych wymagań technicznych per szuflada. Domyślna długość prowadnicy ma wynikać z głębokości: szuflada frontowa `głębokość - 1 cm`, szuflada wewnętrzna `głębokość - 3 cm`. Ręczna zmiana może być mniejsza, ale nie większa niż dozwolony limit.


## Odłożone na później

Nie zrobione w v1 i nie zgubić przy kolejnych etapach:

1. Pełny automat robocizny frontów, zawiasów, regulacji, szuflad/prowadnic, podnośników i cargo wynikający bezpośrednio z konstrukcji szafki.
2. Osobny model blend, paneli i cokołów: materiałowo jak fronty/laminat, robocizna w osobnym dziale „Robocizna dodatkowa / elementy wykończeniowe”.
3. Procent odpadów arkuszowych i analiza wykorzystania arkusza.
4. Dokładniejszy model blatów, gdy pojawią się realne długości i docinki.
5. Szczegółowy PDF dla klienta jako opcjonalny tryb — nie domyślnie.
6. Lista zakupowa i zestawienia wykonawcze generowane z tego samego rejestru, po potwierdzeniu poprawności audytu.
7. Porządkowy refaktor `quote-snapshot-store.js` dopiero po stabilizacji rejestru.


## Doprecyzowanie po kontroli ilości — 2026-06-01

- Główny widok WYCENY nie może dublować szczegółów rejestru. Widoczne zostają metadane oferty, podsumowanie i historia; szczegóły materiałów/akcesoriów/robocizny są tylko w modalach audytu.
- Agregat ROZRYS przechowuje wymiary formatek w mm (`w/h`), natomiast zakładka MATERIAŁ liczy powierzchnie i okleiny ze źródłowych części w cm (`a/b`). Rejestr WYCENY musi konwertować mm na m²/mb poprawnie, żeby HDF, fronty i obrzeża nie były zawyżone ×100.
- Startowe obrzeże PCV ma zostać dopisane do istniejących cenników użytkownika, jeżeli nie ma żadnej pozycji obrzeża/mb. To jest normalna, widoczna pozycja startowa w cenniku, nie ukryty fallback.

## 2026-06-09 — Robocizna: quantitySource + conditions

Robocizna szafek w WYCENIE używa modelu:

- `quantitySource` — nazwane źródło ilości, np. `cabinet.count`, `front.count`, `hinge.count`, `shelf.count`, `drawer.count`.
- `conditions` — warunki zastosowania reguły, aktualnie numeryczne zakresy `range`, np. wysokość korpusu:

```json
{
  "source": "cabinet.height_mm",
  "operator": "range",
  "min": 721,
  "max": 1500
}
```

Brak `conditions` oznacza regułę ogólną. Jeżeli `conditions` istnieją, wszystkie muszą być spełnione (`AND`). Warunek nie może być po cichu pominięty: jeżeli WYCENA nie potrafi odczytać wartości źródła warunku, reguła nie jest liczona.

Rejestr wyliczeń dla robocizny zachowuje:

- `quantitySource`, `quantitySourceLabel`, `quantitySourceValue`, `quantitySourceDisplay`,
- `conditions`,
- `matchedConditions`,
- `skippedReason` dla diagnostyki pominiętych reguł, jeżeli informacja trafi do linii audytu.

Stare `autoRole` nie jest aktywnym modelem rejestru i nie jest używane do automatycznego odtwarzania nowych reguł. Nowe obliczenia mają wynikać wyłącznie z jawnego `quantitySource` oraz jawnych `conditions`.

## 2026-06-09 — UI warunków robocizny jako kaskada

Model danych `conditions[]` pozostaje czysty: każdy zapisany warunek ma `source`, `operator: "range"`, `min` i `max`. Zmieniono wyłącznie sposób edycji w UI:

- użytkownik nie klika `Dodaj warunek`,
- formularz pokazuje pierwszy pusty wybór warunku od razu,
- wybranie warunku odsłania `Minimum / od` i `Maksimum / do`,
- wybranie jednego warunku automatycznie tworzy kolejny pusty wybór,
- puste końcowe pole wyboru nie trafia do rejestru ani do katalogu,
- wybrany warunek bez żadnej granicy zakresu jest blokowany przy zapisie.

Rejestr wyceny nadal zapisuje wyłącznie realnie zapisane i spełnione warunki. Pusta pozycja końcowa w formularzu jest tylko elementem UI i nie jest stanem domenowym.
