# Odczyt i zapis statusów, labor, oferty

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## Czynności labor UI adjust v1 — 2026-05-03

- Poprawka jest UI-only: nie dodaje nowego storage, nie zmienia modelu `cabinet.laborItems`, nie zmienia katalogu `quoteRates` ani snapshotów ofert.
- Zachowany kierunek cloud-ready: zakładka `CZYNNOŚCI` jest workspace robocizny, ale dane nadal idą przez istniejące store/selekcje i draft oferty, bez nowych trwałych kluczy lokalnych.


## Pricing labor display fix v1 — 2026-05-03

- Poprawka nie dodaje nowego storage i nie zmienia formatu danych. Zachowuje istniejące `quoteRates` jako katalog użytkownika oraz `cabinet.laborItems` jako dane przypięte do konkretnej szafki.
- Dla przyszłej chmury ważny kontrakt: katalog robocizny jest czytany przez selektory/repository boundary, a WYCENA zapisuje wynik w snapshotach ofert; UI nie powinien czytać bezpośrednio z localStorage.
- `catalogStore.getPriceList(kind)` pozostaje bazowym adapterem lokalnym, ale publiczne aliasy `getQuoteRates` itp. są utrzymane dla kompatybilności modułów domenowych.

## Audyt źródeł storage — 2026-04-26

Dodano narzędzie `tools/local-storage-source-audit.js`, które skanuje źródła `js` pod kątem bezpośrednich referencji do `localStorage` i `sessionStorage`.

Aktualny wynik po etapie `app shell storage boundary stage 1`:

- 25 plików z referencjami do storage,
- 229 referencji storage razem,
- 150 referencji w testach i narzędziach testowych,
- `js/app.js` nie ma już bezpośredniego `localStorage` ani `sessionStorage`; reload/restore jest w `js/app/bootstrap/reload-restore.js`,
- kontrolowane granice: `js/app/shared/storage.js`, `js/app/bootstrap/reload-restore.js`, `js/app/shared/data-storage-*`, `js/app/shared/data-backup-*`, store domenowe i `js/app/investor/session.js`,
- obszary do dalszego wygaszania bezpośrednich zapisów: `js/boot.js` jako boot-level wyjątek, `js/app/investor/investor-project.js`, `js/app/material/*`, `js/app/rozrys/*`.

Decyzja po stage 1: `fc_reload_restore_v1` zostaje technicznym, sesyjnym stanem UI i nie jest danymi użytkownika. Może być obsługiwany przez session boundary, nie przez repozytorium projektów.

Decyzja: nie robić ukrytej migracji danych w paczkach porządkowych. Przy następnych zmianach danych lokalnie przesuwać zapisy/odczyty do store/repository/adaptera, jeśli zmiana jest mała i nie zmienia UI ani zachowania biznesowego. Większe przepięcia projektów, inwestorów i cenników robić jako osobne etapy z testami kontraktowymi.

## Bieżące długi do pilnowania

- `fc_project_v1`, `fc_projects_v1` i `fc_project_inv_*_v1` nadal pokazują historyczną duplikację modelu projektu. Nie dokładać nowych mechanizmów, które ją pogłębiają.
- `fc_edge_v1` jest relatywnie duże i może wymagać później powiązania z konkretnym projektem/pomieszczeniem zamiast globalnego rośnięcia bez kontroli.
- Backup lokalny działa, ale przy wielu inwestorach nie może być traktowany jako docelowa chmura. To tylko zabezpieczenie lokalne.
- Testy i narzędzia pamięci muszą dalej pilnować, czy dane techniczne/cache nie trafiają do backupu użytkownika.

## Decyzja status/meta Wyceny — 2026-04-26

- `projectData.meta` jest częścią modelu projektu i normalizacja projektu nie może go gubić. `meta.projectStatus` pozostaje lustrem statusu używanym przez Wycena/status bridge oraz przyszły adapter chmurowy.
- Testy cleanup/izolacji nie mogą interpretować inwestorów odbudowanych z realnych snapshotów Wyceny jako danych testowych. Przy testach należy izolować źródła recovery i przywracać je po zakończeniu, bez kasowania danych użytkownika i bez dotykania backupów.

## Wycena status contract v1

Dodane testy statusów utrwalają zasadę cloud-ready: snapshot oferty, status pokoju, `projectStore.status` i `loadedProject.meta.projectStatus` muszą być spójne według exact-scope. To ogranicza ryzyko późniejszej migracji do zdalnego repozytorium, gdzie stan pokoju i historia ofert nie mogą rozjeżdżać się przez lokalne fallbacki.

## Wycena contracts audit v1 — 2026-04-27

- Etap był audytowo-testowy: bez zmian runtime, modelu danych, storage i backupów.
- Kontrakty Wyceny utrwalają granice istotne pod chmurę: snapshot oferty, exact-scope pokojów, status projektu/pokoju i fasady `quoteSnapshotStore` / `projectStatusSync` muszą pozostać spójne przy przyszłych splitach.
- Przyszły split `quote-snapshot-store.js` albo `project-status-sync.js` wymaga porównania old/new na danych fixture przed wydaniem, bo te moduły są bezpośrednio związane z docelowym modelem `quotes` i statusem projektu w Firestore.

## Wycena snapshot scope split v1 — 2026-04-28

- Wydzielono czyste helpery scope snapshotów do `js/app/quote/quote-snapshot-scope.js` bez dodawania storage i bez zmiany modelu danych.
- To poprawia cloud-readiness historii ofert: zakres pokoi, etykiety, materialScope, exact-scope i overlap są teraz oddzielone od trwałego store, więc późniejszy adapter Firestore może użyć tej samej logiki bez mieszania z localStorage.
- `quote-snapshot-store.js` nadal pozostaje lokalnym repozytorium snapshotów i nie powinien dostać nowej logiki statusów ani UI. Kolejny etap danych Wyceny powinien osobno zabezpieczyć selection/rejected/accepted flow.

## 2026-04-28 — Wycena snapshot selection split v1

- Split selection snapshotów nie dodaje nowego storage ani nowego formatu danych.
- `quote-snapshot-selection.js` dostaje `readAll/writeAll/getById/listForProject` przez dependency injection ze store, co utrzymuje granicę przyszłego repozytorium/adaptera.
- To jest korzystne pod chmurę: logika wyboru/akceptacji oferty jest oddzielona od konkretnej implementacji lokalnego storage.
- Nie zmieniono polityki rejected/selected ani modelu snapshotu, więc nie jest wymagana migracja danych.

## 2026-04-28 — Wycena core selection split v1

- Split selection/validation Wyceny nie dodaje nowego storage, nie zmienia modelu snapshotów i nie wymaga migracji danych.
- `wycena-core-selection.js` oddziela wybór pomieszczeń i material scope od collect/build snapshot, co ułatwia przyszłe mapowanie Wyceny na repozytorium/adapter chmurowy.
- Publiczne wejścia `FC.wycenaCore` pozostają bez zmian, więc późniejszy adapter Firestore może być wprowadzany etapowo bez zmiany UI.

## 2026-04-28 — Project status scope split v1

- Split status scope nie dodaje storage, nie zmienia modelu danych i nie wymaga migracji.
- `project-status-scope.js` oddziela wyliczanie zakresów/statusów od zapisu mirrorów w `project-status-sync.js`, co poprawia przyszłą mapowalność statusów pokoi/projektów do Firestore.
- Granica zapisu pozostaje w `project-status-sync.js` przez istniejące store/fasady; nie wprowadzono nowych bezpośrednich zapisów do `localStorage`.
- Dalsze prace przy statusach muszą zachować spójność: status pokoju, status projektu, zaakceptowana oferta i snapshot historii ofert.


## 2026-04-30 — Investor store boundary v1

- `FC.investors` pozostaje publiczną fasadą, ale model/normalizacja, lokalne storage i recovery zostały rozdzielone do osobnych modułów.
- `js/app/investor/investors-local-repository.js` jest teraz jawną lokalną granicą dla `fc_investors_v1`, `fc_current_investor_v1`, `fc_investor_removed_ids_v1` oraz odczytów źródeł recovery.
- `js/app/investor/investors-recovery.js` nie powinien zapisywać danych użytkownika; ma tylko budować listę kandydatów recovery i filtrować testowe źródła.
- Nie zmieniono formatu danych, więc etap nie wymaga migracji. Przy przyszłym adapterze Firestore można wymieniać repository bez zmiany publicznej fasady `FC.investors`.
- Nadal nie rozwiązuje to długu `js/app/investor/investor-project.js`, który ma własne bezpośrednie użycia `localStorage` i powinien być kolejnym kandydatem danych inwestora/projektu.

## 2026-04-30 — Investor project boundary v1

- `investor-project.js` nie zapisuje już samodzielnie per-inwestorowych slotów i nie miesza storage z patchowaniem API. Lokalna granica `fc_project_inv_*_v1` została wydzielona do `js/app/investor/investor-project-repository.js`.
- Nie zmieniono formatu danych: nadal istnieją `fc_project_v1`, `fc_projects_v1` i legacy sloty `fc_project_inv_*_v1`, ale nowe odwołania w obszarze inwestor/projekt powinny przechodzić przez repository/runtime zamiast rozproszonego `localStorage`.
- To jest etap przygotowawczy pod przyszły adapter chmurowy: `investor-project-runtime.js` obsługuje aktywny projekt i zachowuje dotychczasowe publiczne wejścia, a repository jest miejscem późniejszej wymiany lokalnych slotów na Firestore/remote sync.
- Nadal nie robiono ukrytej migracji ani automatycznego czyszczenia backupów/slotów; polityka backupów pozostaje bez zmian.

## Decyzja — status boundary v1 (`site_project_status_boundary_v1.zip`)

- Synchronizacja statusu projektu/pomieszczeń została rozdzielona bez zmiany formatu danych i bez nowego `localStorage`.
- Zapis luster statusów idzie przez istniejące granice `FC.investorPersistence`, `FC.investors`, `FC.projectStore` i `FC.project.save`; `project-status-sync.js` nie powinien bezpośrednio zapisywać storage.
- Workflow zaakceptowanych ofert/snapshotów jest osobnym modułem `project-status-snapshot-flow.js`, co ułatwia późniejsze mapowanie statusów i historii ofert na dokumenty Firestore.

## 2026-05-01 — Orphan fixture cleanup v1

- Testy Wyceny nie mogą zostawiać trwałych `fc_project_inv_*_v1`, bo legacy sloty projektu są danymi użytkownika/kompatybilności, a nie śmietnikiem testowym.
- Fixture testów przywraca teraz dokładny zestaw legacy slotów sprzed testu, co ogranicza sztuczne osierocone dane i ułatwia późniejsze rozdzielenie lokalnych slotów od docelowego repozytorium chmurowego.
- Nie zmieniono modelu danych ani nie dodano migracji; poprawka dotyczy izolacji testów i ręcznego sprzątania osieroconych slotów.


## 2026-05-01 — Retencja backupów testowych

- Automatyczne backupy testowe `before-tests` są danymi technicznymi/testowymi, nie docelowym archiwum użytkownika.
- Ustalono twardy lokalny limit: maksymalnie 10 najnowszych backupów testowych; najstarsze testowe kopie są automatycznie usuwane przy zapisie kolejnych.
- Ręczne backupy programu pozostają na wcześniejszej, bezpieczniejszej polityce retencji i nie są ograniczane tym limitem.

## 2026-05-01 — Wycena core platform split v1

- `wycena-core.js` został odchudzony do orchestratorka bez bezpośredniego storage i bez UI.
- Logika Wyceny została rozdzielona na warstwy przydatne do przyszłej chmury:
  - `wycena-core-catalog.js` — katalog/usługi/ceny jako przyszła granica adaptera katalogu,
  - `wycena-core-source.js` — odczyt aktywnego projektu, pokojów i agregacji jako granica źródeł danych,
  - `wycena-core-material-plan.js` — most Wycena ↔ ROZRYS dla liczenia arkuszy,
  - `wycena-core-offer.js` — draft handlowy i stawki oferty,
  - `wycena-core-lines.js` — budowa linii oferty bez zapisu danych.
- Nie dodano nowych bezpośrednich użyć `localStorage`/`sessionStorage` w Wycena core. Dalsze zmiany cennika/ofert powinny iść przez repozytoria/adapters, żeby łatwo mapować dane do Firestore.

## 2026-05-01 — Test cleanup boundary v1

- Sprzątanie danych testowych zostało domknięte jako osobny testowy boundary, bez zmiany produkcyjnego modelu danych.
- Testowe rekordy inwestorów/projektów mają stabilne markery i mogą później mapować się do osobnej przestrzeni technicznej w chmurze zamiast mieszać się z realnymi dokumentami użytkownika.
- Cleanup testów usuwa powiązania po `investorId` i `projectId`, co odpowiada przyszłemu podejściu repozytoryjnemu/adapterowemu: usunięcie technicznego rekordu testowego musi usuwać też jego podrzędne dokumenty techniczne.


## 2026-05-01 — Quote scope entry boundary v1

- Split `quote-scope-entry.js` nie dodaje storage i nie zmienia modelu danych snapshotów/ofert.
- Zakres wejścia do Wyceny (`roomIds`, exact-scope, nazwy wersji) został odseparowany od modali i flow tworzenia snapshotu, co ułatwia późniejsze mapowanie ofert na dokumenty chmurowe.
- `quote-scope-entry-flow.js` nadal używa istniejących fasad `quoteOfferStore`, `quoteSnapshotStore`, `wycenaCore`, `projectStore` i `projectStatusSync`; nie wolno w tym flow dodawać bezpośrednich zapisów do `localStorage`.

## 2026-05-01 — Status po pomiarze jako oczekiwanie na wycenę końcową

- Dla przyszłej chmury i harmonogramu status `wycena` po etapie `pomiar` należy traktować jako procesowy stan „czeka na wycenę końcową po pomiarze”, a nie jako zmianę decyzji klienta wobec wstępnej oferty.
- Zaakceptowana wycena wstępna pozostaje dokumentem historycznym/punktem odniesienia; nie jest automatycznie oznaczana jako odrzucona przy przejściu do końcowej wyceny.
- Przy późniejszym modelu Firestore rozdzielać dokument/status oferty (`selectedByClient`, `rejectedAt`, `acceptedStage`) od procesu projektu/pokoju (`pomiar`, `wycena`, `zaakceptowany`).

## 2026-05-02 — Wycena selection split v1

- Split wyboru zakresu Wyceny nie dodaje storage, nie zmienia modelu danych i nie wymaga migracji.
- `wycena-tab-selection-scope.js` trzyma normalizację zakresu pomieszczeń i summary, a `wycena-tab-selection-version.js` trzyma nazwy wersji/snapshotów. Dzięki temu przyszły adapter chmurowy może mapować scope i historię ofert bez zależności od renderu/pickerów.
- `wycena-tab-selection-pickers.js` i `wycena-tab-selection-render.js` są warstwami UI bez zapisów danych; zmiany w nich nie powinny dodawać bezpośredniego `localStorage` ani zmieniać semantyki snapshotów.


## 2026-05-02 — Wycena tab boundary v1

- Split `tabs/wycena.js` nie dodał żadnych nowych zapisów ani odczytów `localStorage`/`sessionStorage`.
- Dostęp zakładki WYCENA do bieżącego projektu, inwestora, historii snapshotów i draftu oferty jest zamknięty w `js/app/wycena/wycena-tab-data.js`.
- Ten adapter jest przygotowany jako przyszły punkt wymiany źródła danych na repository/chmurę; pozostałe warstwy zakładki nie powinny znać szczegółów storage.
- Stan UI zakładki (`previewSnapshotId`, przywracanie scrolla, otwarcie edytora) jest w `wycena-tab-state.js` i nie jest traktowany jako dane użytkownika do synchronizacji.

## 2026-05-02 — Multi-room quote scope in manual status guard

- Zmiana nie dodaje pól, migracji ani nowych zapisów storage; używa istniejącego `scope.selectedRooms` snapshotów Wyceny.
- Dla przyszłej chmury ważna zasada: status pokoju może być oparty na ofercie/snapshotcie obejmującym więcej niż jeden pokój, jeśli ten pokój należy do scope zaakceptowanej oferty.
- Nie mieszać tego z duplikowaniem ofert per pokój. Wspólna oferta powinna pozostać jednym dokumentem z wieloma `roomIds`, a guard statusu ma rozpoznawać przynależność pokoju do tego scope.



## 2026-05-02 — Status / quote scope v1

- Zmiana nie dodaje nowych pól storage ani migracji danych; wykorzystuje istniejące statusy pomieszczeń/projektu oraz `scope.selectedRooms` snapshotów Wyceny.
- Dla przyszłej chmury utrwalono rozdział: oferta/snapshot jest dokumentem z zakresem `roomIds`, a status procesu pokoju/projektu może istnieć także bez wyceny wstępnej.
- `Pomiar` i `Wycena` bez wyceny wstępnej są legalnym stanem procesowym, który późniejszy harmonogram może filtrować jako: trzeba umówić pomiar albo trzeba przygotować wycenę końcową po pomiarze.
- Przy kilku zaakceptowanych zakresach obejmujących pokój decyzja statusu jest jawna i runtime'owa; nie duplikować dokumentów ofert per pokój tylko po to, żeby rozstrzygać status.
- `wycena-room-availability.js` rozdziela kalkulację oferty od procesu: pomieszczenie bez szafek może mieć status `Pomiar/Wycena`, ale nie wchodzi do kalkulacji Wyceny, dopóki nie ma elementów do policzenia.
- Nie dodano bezpośrednich zapisów do `localStorage`/`sessionStorage`; zmiany idą przez istniejące fasady statusu, persistence i selection.

## 2026-05-02 — Manual status preserve v1

- Nie zmieniono formatu danych ani kluczy storage.
- Doprecyzowano semantykę statusów pokoi: ręczna zmiana statusu jednego pokoju jest operacją scoped i nie może przepisywać statusów innych pokoi fallbackiem z braku ofert.
- To wspiera przyszłą chmurę, bo rozdziela dwa typy zdarzeń: ręczne ustawienie statusu pokoju oraz rekonsyliację wynikającą ze zmiany/usunięcia zaakceptowanej oferty. Te zdarzenia powinny w przyszłości być osobnymi zapisami/komendami w repozytorium.


## 2026-05-02 — Schedule status prep v1

- Nie dodano nowych kluczy storage ani migracji.
- Przyszły harmonogram ma być zasilany z read-only API `FC.projectScheduleStatus`, które składa dane z istniejących rekordów inwestora, projektu i snapshotów Wyceny.
- Semantyka pod chmurę: status pokoju jest stanem procesu, a oferta/snapshot jest dokumentem handlowym ze scope `roomIds`; nie duplikować wspólnych ofert per pokój.
- `Pomiar` i `Wycena` bez wyceny wstępnej są legalnymi stanami procesowymi i powinny być zapisywane jako osobne komendy/statusy pokoju, nie jako sztuczne snapshoty.
- Pomieszczenie bez szafek może istnieć w kolejce `finalQuote`, ale kalkulacja Wyceny musi nadal sprawdzać dostępność przez `wycena-room-availability`.


## Statusy scoped pod harmonogram — 2026-05-02

- Status pokoju i historia ofert pozostają osobnymi warstwami danych: oferta ma `scope`, a status pokoju może wynikać z oferty albo z ręcznej decyzji procesowej.
- Rekonsyliacja po akceptacji oferty jest zakresowa: zapis statusu dotyka tylko pokoi z zakresu oferty oraz świadomie zwolnionych pokoi po zmianie zaakceptowanego zakresu. Nie wolno globalnie wyliczać `Nowy` dla wszystkich pokoi inwestora tylko dlatego, że nie mają snapshotu.
- To jest ważne pod przyszłą chmurę/harmonogram: zadania `Pomiar` i `Wycena` mogą istnieć bez wyceny wstępnej, a późniejszy kalendarz ma czytać statusy procesowe przez boundary, nie przez ponowną interpretację historii ofert w UI.
