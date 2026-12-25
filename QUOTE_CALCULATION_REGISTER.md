## 23.12.2026 — porównanie standardów kuchni

Czytaj wpis dotyczący zmienianego źródła i konsumentów. Stan realizacji potwierdź w [dzienniku](CURRENT_STATE.md).

- [Źródła i zależności obliczeń](docs/contracts/QUOTE_SOURCES.md)
- [Materiały, robocizna i reguły kalkulacji](docs/contracts/QUOTE_RULES.md)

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
