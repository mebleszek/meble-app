# Zamienniki okuć, materiały i reguły danych

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## Hardware replacement engine preview v1 — 2026-05-22

- Etap nie dodaje nowych kluczy storage, nie zmienia adapterów danych i nie zapisuje wyników podglądu zamienników.
- `js/app/catalog/hardware-replacement-engine.js` jest czystą warstwą domenową: wejściem są rekord źródłowego okucia, lista kandydatów, definicje parametrów technicznych i opcje porównania; wyjściem jest raport zgodności.
- Przy przyszłej chmurze silnik może działać po danych pobranych z `users/{userId}/catalogs/hardware/*` bez zmiany kontraktu: nie wymaga osobnego dokumentu ani kolekcji dla wyników podglądu.
- Wyniki `compareItems()` / `findCandidates()` są stanem runtime/raportem UI. Nie synchronizować ich jako danych użytkownika, chyba że później powstanie świadoma historia decyzji zamiany z osobnym modelem.
- Brak ceny dostawcy `Do wyceny` jest na razie atrybutem raportu, nie zmianą danych katalogu.


## Hinge angle class resolver v1 — 2026-06-03

- Model danych technicznych zawiasów rozdziela nominalny `kat_rzeczywisty` od słownikowej `klasa_kata`. To jest zmiana cloud-ready: zakres zamienności nie jest wpisywanym tekstem ani losowym zakresem od-do, tylko kontrolowaną wartością słownikową możliwą do mapowania na przyszły dokument Firestore.
- Stare `kat_otwarcia` pozostaje obsługiwane jako legacy przy odczycie/normalizacji, bez tworzenia nowego rozproszonego storage.
- Dobór WYCENY dla zawiasów porównuje pełny zestaw cech technicznych, a nie tylko kąt. Dzięki temu cena/snapshot opiera się na tej samej decyzji technicznej co WYWIAD i katalog okuć.



## Hinge 107 tech todo filter v1 — 2026-06-04

- Dodano centralną ocenę kompletności danych technicznych pozycji katalogowych. To jest cloud-ready: status nie jest nowym trwałym polem w storage, tylko wyliczanym widokiem z definicji parametrów i `technicalParams` pozycji.
- Pozycje niepełne nie są automatycznie używane w WYCENIE jako dobrane okucia. W przyszłej chmurze filtr `Do uzupełnienia tech.` może działać jako widok kontrolny katalogu bez dodawania osobnej flagi do dokumentów.
- Dobór zawiasów preferuje producenta z WYWIADU, ale nadal wymaga pełnych parametrów technicznych i tej samej klasy funkcjonalnej kąta.


## Hinge driver components v1 — 2026-06-04

- Dodano cloud-ready model jawnego parowania zawiasu z osobnym prowadnikiem: producent + `system_kompatybilnosci` + `typ_prowadnika` + `forma_prowadnika`. Nie wprowadzono osobnego słownika zgodności między systemami.
- Model danych rozdziela `rola_kompletu` (`komplet zawiasowy`, `zawias`, `prowadnik`) od sposobu pokrycia prowadnika (`pokrycie_prowadnika`).
- Kategoria `Prowadniki` jest osobną kategorią katalogu okuć i może być eksportowana/importowana przez istniejący mechanizm dynamicznych parametrów.
- Booleany w danych technicznych zachowują stan nieustawiony, żeby przyszła synchronizacja z chmurą nie myliła braku danych z wartością `false`.
- Cache-busting: `20260604_hinge_driver_components_v1`.

## 2026-06-09 — Profile stawek godzinowych robocizny

Etap `site_labor_rate_profiles_restore_clean_v1.zip` nie dodaje nowego trwałego klucza localStorage. Profile stawek godzinowych pozostają częścią istniejącego katalogu `quoteRates` i są normalizowane po stałym kodzie technicznym (`rateKey`/`rateCode`). Dla przyszłej chmury kod stawki jest stabilnym kluczem domenowym, a nazwa przyjazna i kwota są edytowalnymi właściwościami użytkownika.


## Źródła danych do czynności i wyceny — clean v1 — 2026-06-09

- Etap `site_work_quantity_sources_settings_clean_v1.zip` nie dodaje nowego trwałego storage i nie tworzy drugiej kopii danych szafek.
- `workQuantitySources` jest słownikiem systemowych nazw/kontraktów odczytu, a nie repozytorium danych użytkownika.
- Podpięcie do szafek, WYCENY i quoteCalculationRegister musi pozostać osobnym etapem z zasadą jednej prawdy.


## 2026-06-09 — Podgląd faktów szafek poza modalem

- Podgląd w trybiku `Dane do czynności i wyceny` nie dodaje nowego storage ani nowych trwałych kluczy `localStorage`.
- Dane są odczytywane na żądanie z aktualnego projektu przez `FC.workQuantityFacts`; nie powstaje drugi zapis wartości szafki.
- Etap jest zgodny z kierunkiem cloud-ready: nazwy źródeł i fakty szafki są widokiem/adaptacją danych projektu, a nie osobnym modelem zapisu.

## 2026-06-09 — Robocizna: autoRole nie jest migrowane do nowych reguł

Dla przyszłej chmury `autoRole` nie jest docelowym kontraktem domenowym i nie powinno być mapowane automatycznie na nowe reguły. Program jest jeszcze budowany, więc zamiast utrzymywać stare automaty, nowe i edytowane dokumenty `quoteRates` mają używać czystego modelu:

- `quantitySource` — stabilny kod źródła ilości,
- `conditions` — lista warunków zastosowania reguły,
- `conditions[].min` / `conditions[].max` — uniwersalne granice zakresu niezależne od wybranego faktu.

Stare `autoRole` może zostać usunięte/pominięte przy porządkowaniu danych; nie wolno z niego odtwarzać aktywnych reguł robocizny po cichu.

Warunki dostępne w UI powinny pochodzić tylko z aktywnych, zaimplementowanych i liczbowych źródeł `workQuantitySources`. Źródła planowane, tekstowe lub bez kalkulatora nie powinny być wybieralne jako aktywny warunek w cenniku. Nie dodawać nowych aktywnych warunków, takich jak osobne maksymalne wymiary frontu, bez osobnej decyzji użytkownika.

## 2026-06-09 — Robocizna: zapis warunków z kaskadowego UI

Dla przyszłej chmury kaskadowy wygląd formularza nie zmienia kontraktu danych. Dokument `quoteRates` przechowuje tylko jawne, kompletne warunki:

- `conditions[].source`,
- `conditions[].operator = range`,
- `conditions[].min`,
- `conditions[].max`.

Pusty końcowy launcher wyboru warunku nie jest danym do zapisu i nie powinien istnieć w API/chmurze. Walidacja klienta blokuje zapis warunku, jeżeli wybrano `source`, ale nie podano ani `min`, ani `max`.


## 2026-06-10 — Robocizna: edytor warunków i podgląd reguły

- Nie dodano nowego klucza `localStorage` ani nowego magazynu faktów szafki.
- `conditions[]` i `quantitySource` pozostają częścią istniejących pozycji cennika robocizny (`quoteRates`).
- Podgląd działania reguły jest wyłącznie UI/runtime i nie zapisuje osobnych danych.
- WYCENA nadal czyta wartości przez read-only adapter `FC.workQuantityFacts`, więc nie powstaje druga prawda dla wymiarów, frontów, zawiasów, półek ani szuflad.


## 2026-06-11 — Porządek kategorii AGD / Montaż AGD

- Zmiana nie dodaje nowego klucza `localStorage`.
- Stare seedowane pozycje robocizny w kategorii `AGD` są odcinane podczas normalizacji katalogu stawek wyceny, bo były wygenerowanymi danymi startowymi programu, nie osobnym modelem użytkownika.
- Docelowy model chmurowy powinien traktować `Montaż AGD` jako kategorię robocizny, a konkretne automaty jako stabilne techniczne kody typu `oven_mount`, `dishwasher_mount`, `hood_under_cabinet_mount`.
