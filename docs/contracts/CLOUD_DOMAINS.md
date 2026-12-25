# Źródła domenowe, WYCENA i zapis projektu

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## Historia i wcześniejsze kierunki (zachowane)

Poniższe wpisy opisują stan swoich dat. Ich nazwy kolekcji/etapów i stare stwierdzenia o równoległych projektach nie zastępują powyższego stanu oraz aktualnego kodu. Dawna etykieta „technical” dla globalnych wyjątków nie pozwala uznać decyzji produkcyjnych za kasowalny cache. **Poniższy dawny wybór Google/Firebase i ręczne przyciski Wyślij/Pobierz zostały zastąpione decyzją 2026-10-15 powyżej**; zachowujemy je wyłącznie jako historię planowania, bez zgody na ich implementację.

## 2026-06-28 — Szuflady jako wymagania i formatki pochodne v1

- Preferencja systemu szuflad jest zapisywana w `room.preferences.hardwareDrawerSystems.drawers`. Jest to ustawienie pomieszczenia, a nie wynik wyceny.
- Szafka nadal zapisuje wybór typu/systemu w `details`, a wymagania okuć i formatki szuflad są pochodne z danych szafki.
- Formatki szuflad skrzynkowych oraz materiał dna 10 mm można odtworzyć z cutlisty; nie są nową niezależną prawdą danych.
- Szuflady systemowe zapisują wymaganie katalogowe systemu. Dane techniczne producenta powinny docelowo pochodzić z katalogu okuć/specyfikacji systemu.

Cache-busting: `20260628_drawer_systems_materials_v1`.

## 2026-06-28 — clientOffer.sections.includedServices v1

- Snapshot oferty klienta może zawierać `snapshot.clientOffer.sections.includedServices`.
- Pole jest zamrożonym, handlowym opisem usług ujętych w cenie: projekt techniczny, robocizna, wnoszenie/logistyka, transport, montaż AGD, usługi dodatkowe.
- To nie jest źródło matematyki. Kwoty nadal wynikają z rejestru WYCENY i `snapshot.totals/lines`.
- Celem pola jest stabilny podgląd klienta i przyszły PDF, żeby stara oferta po zmianie projektu nie zmieniała opisowego zakresu.

## 2026-06-18 — WYCENA: retry ładowania modułów po wznowieniu karty

- Zmiana nie dodaje żadnych nowych danych ani migracji danych użytkownika.
- Dotyczy tylko odporności frontendu: moduły WYCENY przy chwilowo brakujących zależnościach ponawiają rejestrację zamiast rzucać błędem startowym.
- W modelu chmurowym nie powstaje nowe źródło prawdy; WYCENA i CZYNNOŚCI nadal korzystają z dotychczasowych kolektorów i rejestru.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-16 — CZYNNOŚCI: normoczas projektu z tego samego kolektora v1

- Zakładka CZYNNOŚCI czyta czas projektu technicznego przez `FC.wycenaCoreLabor.collectProjectPreparationLines`.
- To utrzymuje jedną prawdę: WYCENA zapisuje osobny dział `Projekt i przygotowanie`, a CZYNNOŚCI pokazują ten sam normoczas w `Inne czynności` bez osobnego modelu danych.
- Dla przyszłego planowania dni pracy projekt techniczny jest traktowany jako czas ogólny projektu, a nie jako robocizna szafek.

Cache-busting: `20260618_wycena_boot_dependency_retry_v1`.

## 2026-06-15 — projekt techniczny jako fakty pochodne

- `cabinet.part_count` jest faktem pochodnym z aktualnej cutlisty szafki, a nie ręcznie zapisywaną drugą prawdą.
- `details.projectUnusual = '1'` jest zapisywane tylko wtedy, gdy konkretna szafka ma ptaszek `Nietypowy projekt`.
- W przyszłej chmurze synchronizacji wymaga tylko flagowanie nietypowego projektu; ilość formatek można odtworzyć z cutlisty.

## 2026-06-15 — globalne przeliczenie projektu

- `Przelicz projekt` nie tworzy nowej prawdy danych. Wymusza ponowne wyliczenie cache/faktów pochodnych `derivedFacts` z aktualnych danych projektu, cenników i ustawień.
- W chmurze ten mechanizm powinien być traktowany jak lokalny rebuild cache: dane wejściowe zostają te same, a wynik można odtworzyć po stronie klienta lub serwera.

## 2026-06-15 — wysokość z nogami jako decyzja szafki

- `details.heightIncludesLegs = '0'` jest zapisywane tylko wtedy, gdy konkretna stojąca szafka ma wysokość wpisaną jako sam korpus bez nóg.
- Brak tej wartości oznacza domyślne zachowanie: wysokość stojącej szafki zawiera nogi/cokół i program odejmuje efektywną wysokość nóg.
- Fakty `cabinet.body_height_mm` i `cabinet.body_volume_m3` pozostają pochodne i odtwarzalne.

## 2026-06-15 — body height jako fakt pochodny szafki

- Nie dodano nowego obowiązkowego źródła prawdy dla każdego korpusu. `cabinet.body_height_mm` i `cabinet.body_volume_m3` są faktami pochodnymi z istniejącej wysokości szafki oraz efektywnej wysokości nóg.
- Indywidualna wysokość nóg jest zapisywana tylko wtedy, gdy różni się od domyślnej wartości z ustawień pomieszczenia.
- W przyszłej chmurze synchronizacji wymaga tylko ewentualne nadpisanie `details.legHeightCm`; fakty body height/body volume można odtworić.

## 2026-06-14 — Czas dojazdu jako pozycja transportowa

- Nie dodano nowego źródła danych wejściowych. Czas dojazdu jest odczytywany z istniejącego `investor.transport.durationMin`.
- W snapshot/rejestrze WYCENY czas dojazdu jest osobną linią w sekcji `Transport`, a w CZYNNOŚCIACH jest prezentowany jako ogólna czynność `Inne czynności`.
- Dane chmurowe nadal synchronizują transport inwestora i snapshot wyceny; nie powstała osobna prawda dla czasu dojazdu.

## 2026-06-14 — Wnoszenie jako osobny total WYCENY

- Nie dodano nowej prawdy danych wejściowych. `carrying` jest osobnym wynikiem rejestru/snapshotu, wyliczanym z tych samych faktów logistycznych szafki i z tych samych pozycji cennika.
- W przyszłej chmurze można synchronizować `carrying` jak pozostałe totals snapshotu; fakty logistyczne nadal są cachem możliwym do przeliczenia.

## 2026-06-14 — Czynności bez zmiany modelu danych

- Ręczne czynności szafki pozostają w dotychczasowym polu szafki; zmieniono tylko przepuszczanie ich do widoku CZYNNOŚCI i czytelność czasu.
- Nie dodano nowego źródła prawdy ani nowej struktury storage. Brak czasu jest stanem prezentacji/audytu, nie osobną migracją danych.
- Zmiana jest neutralna dla przyszłej chmury: nie zwiększa zakresu synchronizacji i nie przywraca ciężkich snapshotów.

## 2026-06-14 — Diagnostyka do pliku bez zmiany modelu danych

- Zapis raportu diagnostycznego WYCENY do `.txt` jest akcją przeglądarki i nie dodaje nowego trwałego klucza `localStorage`.
- Usunięcie dolnego bloku robocizny z WYWIADU jest zmianą prezentacji; nie zmienia modelu szafki, cache faktów ani snapshotów.
- `MD_CLEANUP_AUDIT.md` wskazuje pliki dokumentacji do przyszłego odchudzenia. Nie usunięto historii na ślepo, żeby nie zgubić aktywnych decyzji projektowych.

## 2026-06-14 — Fakty pochodne szafki/cache v1

`cabinet.derivedFacts` jest technicznym cachem wyniku kalkulatorów, a nie nowym źródłem prawdy. W przyszłej chmurze można go przechowywać jako cache dokumentu szafki albo pominąć przy migracji i przeliczyć po stronie aplikacji/workerem.

Zasady migracyjne:
- źródłem prawdy zostają dane szafki, dane inwestora `carrying`, katalogi/cenniki i ustawienia projektu; cache ma tylko `version` + `inputHash`,
- brak cache, stary hash albo stara wersja kalkulatora oznacza przeliczenie faktów, nie błąd danych,
- nie dodano nowego klucza `localStorage`; cache siedzi przy szafce w istniejącym modelu projektu,
- hash obejmuje znormalizowane dane wnoszenia inwestora, więc zmiana piętra/windy może unieważnić logistykę wszystkich szafek bez ręcznej mapy zależności,
- snapshoty ofert nadal powinny przechowywać wynik wyceny/historyczną ofertę, a nie odwołanie do bieżącego cache szafki,
- przy backendzie/chmurze trzeba wersjonować kalkulator faktów i móc masowo odświeżyć cache po zmianie algorytmu.

## 2026-06-14 — Wnoszenie wysokich frontów v1

- Wysokie fronty powyżej 2 m są traktowane jako osobne elementy logistyczne, a nie jako część wagi korpusu.
- Dane frontów są odczytywane z centralnych helperów frontów używanych przez MATERIAŁ/WYCENĘ, więc nie powstaje nowy magazyn wymiarów frontów.
- Wynik wnoszenia frontów jest liczony na żądanie do robocizny/WYCENY i snapshotowany w liniach robocizny oferty, tak jak pozostałe pozycje robocizny.
- Przy przyszłej chmurze przechowywać należy dane inwestora (`carrying`) oraz snapshot przeliczonej robocizny; nie duplikować listy wysokich frontów w inwestorze.

## 2026-06-14 — Wnoszenie: rozkręcone elementy i przekątne windy v2

Paczka `site_carrying_disassembled_elements_v2.zip` upraszcza i urealnia automat wnoszenia po praktycznych testach windy/schodów.

Zmiany:
- usunięto z UI, normalizacji danych i logiki pola udźwigu windy oraz szerokości kabiny; przy zapisie danych inwestora te pola nie są już utrzymywane,
- sprawdzanie całego korpusu do windy jest proste: para wymiarów przez drzwi + trzeci wymiar w głębokość windy, bez przekątnych dla całej skrzynki,
- jeżeli korpus wymaga rozkręcenia, program sprawdza duże płaskie elementy z formatek korpusu, m.in. boki, plecy, przegrody i długie wieńce,
- przekątna kabiny `wysokość × głębokość` jest dopuszczona tylko dla płaskich elementów po rozkręceniu i tylko wtedy, gdy drugi wymiar elementu mieści się w szerokości drzwi windy,
- wnoszenie po schodach po rozkręceniu liczone jest tylko dla elementów, które nie weszły do windy; elementy, które weszły do windy, nie podbijają mnożnika schodów,
- dodano fakt `carrying.stairs_item_count` do audytu/źródeł ilości,
- cennik nadal ma dwie osobne pozycje: `labor_carrying_cabinet` oraz `labor_carrying_disassembly`, ale pierwsza opisowo działa teraz jako **Wnoszenie korpusu / elementów**,
- zaktualizowano test `tools/carrying-lift-logistics-smoke.js`.

Nie przebudowano WYCENY, ORS, oferty klienta, PCV, kosztów firmy, `drawer.count`, automatów AGD ani wymagań technicznych szafek. Cache-busting: `20260618_wycena_boot_dependency_retry_v1`. Raport: `tools/reports/carrying-disassembled-elements-v2.md`.

## 2026-06-13 — Wnoszenie i winda v1

- Dodano pole `investor.carrying` w rekordzie inwestora. Dane są częścią inwestora, a nie osobnym storage: `floorNumber`, `elevatorStatus`, `elevator.doorWidthCm`, `elevator.doorHeightCm`, `elevator.cabinDepthCm`, `elevator.cabinHeightCm`, `note`.
- Fakty logistyczne (`cabinet.weight_kg`, `carrying.floor_units`, `carrying.people_count`, `carrying.requires_disassembly`, `carrying.lift_fits`) są wyliczane na żądanie z danych inwestora i szafki. Nie są drugą prawdą zapisaną w projekcie.
- Waga korpusu powstaje z centralnej listy formatek korpusu; fronty, półki luźne, blendy, cokoły i okucia są pomijane przy decyzji logistycznej.
- Snapshot WYCENY powinien przechowywać wynikowe linie robocizny i audyt wnoszenia, tak aby późniejsza zmiana piętra/windy/cennika nie zmieniała starych ofert.
- W przyszłej chmurze `investor.carrying` należy migrować razem z dokumentem inwestora. Kalkulator wnoszenia pozostaje deterministycznym read-only helperem aplikacji.

## 2026-06-13 — ORS: walidacja geokodowania miejscowości

- Nie dodano nowego trwałego klucza `localStorage`; dodatkowe metadane geokodowania są częścią istniejącego `investor.transport`.
- Automatyczne przeliczenie trasy akceptuje tylko wynik geokodowania zgodny z miejscowością/kodem wynikającym z danych inwestora albo firmy.
- Jeżeli geocoder zwróci tylko kandydatów z inną miejscowością, status transportu zmienia się na `geocode_mismatch`, ale poprzednie/ręczne kilometry nie są nadpisywane.
- Zasada pod przyszłą chmurę: backend/proxy ORS też powinien walidować wynik geokodowania przed routingiem, a nie ufać pierwszemu kandydatowi Pelias/ORS.
- Nie dodano ręcznego wyboru kandydatów adresu; automatyka ma działać tylko przy pewnym dopasowaniu, a przy wątpliwości zostaje ręczny fallback.

## 2026-06-13 — OpenRouteService: diagnostyka geokodowania i trasy

- Dane diagnostyczne ORS są częścią istniejącego `investor.transport`, a nie osobnym localStorage: `originGeocode`, `destinationGeocode`, `routeDistanceMeters`, `routeDurationSeconds`, `orsMapsUrl`.
- To są metadane wyniku ostatniego świadomego kliknięcia **Przelicz trasę**. Nie tworzą drugiej prawdy; kanoniczne km do WYCENY nadal idą przez `FC.investorTransport.getCurrentTransportContext()` i źródło `transport.distance_km`.
- Oryginalne adresy firmy i klienta pozostają niezmienione. Oczyszczone zapytanie geokodowania służy tylko do ORS i jest zapisywane diagnostycznie, żeby później dało się wyjaśnić różnice między mapami.
- W przyszłej wersji chmurowej klucz ORS nadal nie powinien być trzymany jawnie we froncie. Docelowy backend/proxy powinien logować/limitować zapytania i zapisywać wynik trasy oraz diagnostykę jako metadane inwestora albo konkretnego projektu.

## 2026-06-13 — OpenRouteService / odległość do klienta

- Nie dodano nowego trwałego klucza `localStorage`; dane trasy są częścią istniejącego rekordu inwestora `transport`, a ustawienia ORS są częścią istniejącego profilu firmy `fc_company_profile_v1`.
- `transport.distanceKm` pozostaje dystansem w jedną stronę, a `transport.distance_km` dla WYCENY jest wyliczane na żądanie przez ustawienia firmy: tryb w jedną stronę / tam i z powrotem, zaokrąglenie i minimum km.
- Wynik ORS zapisuje status, czas, datę, provider/source, profil trasy oraz hash adresu firmy i klienta. Hash służy wyłącznie do wykrywania nieaktualnego wyniku po zmianie adresu; nie jest osobną prawdą danych.
- Testy automatyczne używają mocka odpowiedzi ORS i nie wykonują realnych zapytań sieciowych.
- Lokalny frontend może przechowywać klucz ORS wpisany przez użytkownika, ale w wersji chmurowej klucz nie powinien być trzymany w publicznym froncie. Docelowo routing powinien iść przez backend/proxy użytkownika/aplikacji, z limitem, logowaniem błędów i ochroną klucza.
- Integracja jest darmowa tylko w ramach limitów zewnętrznego dostawcy OpenRouteService; przekroczenie limitów albo błąd usługi musi zostawić ręczny fallback kilometrów.

## 2026-06-13 — PCV korpusu pod kolor frontów

- Nie dodano nowego trwałego klucza `localStorage`; `bodyPcvMode` jest polem istniejących rekordów preferencji strefowych pokoju oraz szafek w projekcie.
- Wartości trybu PCV są proste i przenaszalne do chmury: `body` = PCV pod kolor płyty, `front` = PCV pod kolor frontów.
- Ręczne zaznaczenia oklejanych krawędzi w MATERIAŁACH pozostają dotychczasowym źródłem ilości metrów; nowy tryb tylko rozdziela te metry na dwa strumienie ilościowe.
- Pozycja katalogowa `PCV-FRONT` jest zwykłym rekordem istniejącego katalogu materiałów/obrzeży, więc migruje razem z katalogiem materiałów, nie jako osobna kolekcja.
- Snapshot WYCENY zapisuje wynikowe linie materiałowe dla standardowego PCV i PCV pod kolor frontów, dzięki czemu późniejsza zmiana ceny za mb nie zmienia starych ofert.

## 2026-06-11 — Sposoby naliczania ceny w cenniku

- Nie dodano nowego klucza `localStorage`; tryb naliczania ceny jest polem istniejących rekordów `quoteRates`.
- Nowe pola `pricingMode`, `startPrice` i `includedQty` należą do definicji pozycji cennika robocizny/usług i powinny migrować razem z katalogiem stawek/pozycji.
- `transport_distance_km` pozostaje kanoniczną pozycją katalogu, ale może być liczony jako `startPrice + max(0, km - includedQty) * price`.
- Snapshot oferty ma zapisywać wynik i audyt użytego trybu, w tym płatne km / ilość po odjęciu limitu, żeby późniejsza zmiana cennika nie zmieniała starych ofert.

## 2026-06-11 — Transport w WYCENIE: kanoniczna pozycja i total

- Transport pozostaje rekordem cennika w istniejącym katalogu `quoteRates`, z trwałym ID `transport_distance_km`, więc przyszła chmura powinna traktować go jako element katalogu stawek/pozycji wyceny, a nie jako osobną kolekcję.
- Konsolidacja duplikatów działa w boundary `laborCatalog` / `catalogStore`; UI nie zapisuje dodatkowych kopii ceny transportu.
- `totals.transport` w snapshotach ofert jest jawniejszym podziałem kwot dla użytkownika, ale źródłowa linia nadal pochodzi z `quoteRateLines` i rejestru wyliczeń.

## 2026-06-10 — Robocizna: osobne automaty montażu AGD

- Nie dodano nowego klucza `localStorage`.
- Osobne automaty AGD są definicjami w istniejącym cenniku robocizny `quoteRates`, więc backupują się razem ze stawkami/czynnościami.
- Źródła `appliance.<typ>.count` są odczytem z bieżącej szafki i ustawienia `Z montażem / Bez montażu`; nie tworzą drugiej kopii danych AGD.
- Linie ofertowe `Montaż AGD` zapisują wynik i kod automatu w snapshotcie oferty, co jest zgodne z docelowym modelem chmurowym: oferta przechowuje wynik/audyt decyzji, a nie ponownie cały projekt.

## 2026-06-10 — Cloud-ready audyt robocizny

- Czytelny audyt robocizny opiera się na strukturalnych polach w `quoteCalculationRegister`, a nie na jednym długim stringu z opisem. To ułatwia późniejsze przeniesienie ofert do dokumentów backendowych.
- Nie dodano osobnego magazynu ani drugiej prawdy; dane audytu są częścią snapshotu konkretnej oferty.
- Kierunek dla chmury pozostaje: oferta ma przechowywać wynik i audyt decyzji użytych do tej konkretnej wyceny, a bieżący projekt pozostaje osobnym źródłem danych roboczych.

## 2026-06-10 — Cloud-ready kierunek dla szuflad/prowadnic

- Nie dodano nowego trwałego klucza `localStorage`.
- Jawne `drawerRequirements` są częścią dokumentu/rekordu szafki, więc później mogą zostać przeniesione do chmury razem z projektem bez osobnego magazynu.
- `drawer.count` jest odczytem z centralnego modułu wymagań, a nie z luźnych legacy pól. To zmniejsza ryzyko rozjechania danych między lokalnym projektem, ofertą i przyszłą chmurą.
- Legacy pola szufladowe są czyszczone przy draftach/klonowaniu/zapisie, bo aplikacja jest w trakcie tworzenia i nie utrzymujemy zgodności ze starymi testowymi śmieciami.

## 2026-06-10 — WYCENA: przygotowanie historii ofert pod chmurę

- Historia ofert została dalej odchudzona bez zmiany wyniku wyceny: snapshot ma zachować dane potrzebne do podglądu, audytu i statusów, ale nie powinien trzymać ciężkich technicznych odcisków porównawczych.
- `quoteFingerprint` jest kompaktowy i deterministyczny, więc nadaje się jako lokalny/przyszły backendowy indeks porównania wariantów, zamiast zapisywać pełny JSON porównawczy w dokumencie oferty.
- Diagnostyka `topKeys` pomaga oddzielać dane użytkownika od cache/sesji technicznych przed migracją do backendu.


## WYCENA — historia ofert i lokalny storage maintenance — 2026-06-10

- Historia ofert nadal jest lokalna, ale model został przygotowany pod późniejszą chmurę: `quoteSnapshotStore` przechowuje lekkie snapshoty ofert zamiast pełnych katalogów/projektów/cache.
- Docelowy kierunek chmurowy pozostaje: indeks ofert i szczegóły oferty powinny być osobnymi dokumentami/kolekcjami, a nie jednym wielkim JSON-em localStorage.
- Lokalny etap `quote-snapshot-storage-maintenance` usuwa wyłącznie śmieci techniczne/cache oraz nadmiar lokalnych backupów przy błędzie quota. Nie dodaje nowego trwałego klucza i nie miesza cache z danymi użytkownika.
- Limit 30 ofert na projekt jest lokalnym zabezpieczeniem przed puchnięciem `localStorage`; w chmurze odpowiednikiem powinno być stronicowanie/paginacja historii ofert.


## 2026-06-10 — WYCENA: pełny magazyn nie może ukrywać policzonego wyniku

- Zapis historii ofert nadal idzie przez istniejący `quoteSnapshotStore` i klucz snapshotów; nie dodano nowego trwałego klucza `localStorage`.
- Jeżeli zapis historii WYCENY nie powiedzie się przez limit magazynu albo stare ciężkie dane, wynik może być pokazany jako niezapisany podgląd runtime. Taki podgląd nie jest nową prawdą danych i nie udaje zapisanego snapshotu.
- Docelowe czyszczenie starych ciężkich snapshotów/backupu powinno być osobnym, jawnym etapem z raportem danych, a nie ukrytą migracją przy kliknięciu `Wyceń`.


## 2026-06-09 — Źródła ilości robocizny a przyszła chmura

- `quantitySource` w cenniku robocizny jest konfiguracją użytkownika w istniejącym katalogu stawek/czynności.
- Odczyt wartości przez `FC.workQuantityFacts` nie dodaje nowego trwałego klucza storage i nie zapisuje kopii danych szafki.
- W snapshotach/ofertach i `quoteCalculationRegister` wolno zapisać wynik oraz metadane użytego źródła, bo to jest historia konkretnej oferty, a nie druga prawda bieżącej szafki.
- Przyszły kreator nietypowych korpusów ma wystawiać te same źródła ilości co zwykłe szafki, aby WYCENA nie musiała mieć osobnej logiki dla korpusów użytkownika.


## 2026-06-09 — Źródło ilości w cenniku robocizny v1

- Dodano wyłącznie pole konfiguracyjne `quantitySource` w pozycjach `quoteRates`.
- `quantitySource` jest kodem technicznym wskazującym istniejące źródło danych, np. `front.count` albo `hinge.count`; nie tworzy nowego magazynu danych ani drugiej prawdy w szafce.
- Etap nie dodaje nowego klucza `localStorage`, nie zmienia modelu projektu i nie zapisuje faktów szafki poza istniejącym cennikiem robocizny.
- WYCENA i `quoteCalculationRegister` nie zostały jeszcze przełączone na użycie `quantitySource`.


## 2026-06-09 — Work quantity facts reader v1

- Dodano `FC.workQuantityFacts` jako read-only adapter danych szafki do przyszłych czynności i WYCENY.
- Adapter nie tworzy nowych kluczy localStorage, nie zapisuje danych w projekcie i nie dubluje pól szafki.
- Fakty są wyliczane na żądanie z istniejących danych WYWIADU oraz centralnych helperów frontów/zawiasów/AGD.
- To jest warstwa odczytu, nie nowy magazyn danych. Do chmury/snapshotów nie dochodzi nowa struktura trwała.
