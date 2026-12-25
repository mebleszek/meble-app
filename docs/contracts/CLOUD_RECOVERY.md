# Odporność, archiwum i bramki operacyjne

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## Zmiana priorytetu — STORAGE RECOVERY / INDEXEDDB v1 (25.10.2026)

**STORAGE RECOVERY / INDEXEDDB — PRIORYTET 1. CLOUD / CLOUD-4.6F / FIREBASE LIVE / rozwój SYNCHRONIZACJI — WSTRZYMANE do osobnej decyzji właściciela.** Dotychczasowe dowody, kod, kontrakt LOCAL-FIRST, automatycznej synchronizacji i jednego aktywnego edytora pozostają zachowane. Obecny pakiet nie prowadzi dalszych prac chmurowych ani nie aktywuje transportu biznesowego.

Wcześniej niż pełny LOCAL-FIRST realizujemy wyłącznie osobny biznesowy magazyn **archiwum backupów** `meble-business-backups-v1` (schema1). Nie używamy `meble-access-profile-v1` ani baz Firebase. Wersjonowany journal i transakcje chronią kopię/świadome przełączenie jednego klucza `fc_data_backups_v1`; projekty, kolejka synchronizacji, historia i cenniki pozostają w dotychczasowych magazynach. Nie zmienia się autorytet projektu, rewizje, CAS, Auth ani Zapisz/Anuluj. [Dokładny kontrakt, retencja i warunki STOP](../../BACKUP.md#android-storage-recovery--indexeddb-v1).

Po etapie COPIED localStorage pozostaje źródłem historycznej kopii, nie wolno go usuwać ani przepisywać; writery archiwum są wstrzymane. Dopiero osobno zatwierdzony E przełącza jedyny aktywny magazyn na IndexedDB. Mały marker routingu wykrywa utratę bazy i blokuje cichy fallback. Odtworzenie oryginalnego RAW w IndexedDB jest dowodem lokalnej zgodności, nie chmurowego backupu. IndexedDB także ma quota i podlega utracie/ewikcji; potrzebna jest niezależna, zweryfikowana prywatna kopia. Synchronizacja Firebase sama nie zwalnia pamięci urządzenia.

Starsze zdania „nie wdrażamy teraz IndexedDB” poniżej dotyczą historycznych pakietów i przyszłej migracji projektów/kolejki. Nie unieważniają tego osobno zatwierdzonego, ograniczonego v1. Pełny model LOCAL-FIRST oraz obowiązkowa wieloletnia odporność POST-CLOUD-STORAGE-RESILIENCE nadal wymagają dalszych etapów i oddzielnych zgód.


## Kontrolowane zastosowanie LOCAL-FIRST w aplikacji — 30.10.2026

`sync/application-authority.mjs` oraz `sync/application-replication.mjs` łączą istniejące repozytoria z obrazem aplikacji w tej samej bazie IDB/outbox. Import jest nieaktywny; instalacja wymaga demo/loopback, odseparowanej bazy testowej, zgodnego właściciela i istniejącej bramki lokalnego dostępu. Oryginalny RAW pozostaje źródłem recovery bez usuwania/przepisywania. Zapis danych i obowiązku synchronizacji oraz odebranej rewizji i jej projekcji są atomowe z CAS. Widok jest odświeżany dopiero po transakcji i sprawdzeniu niezmienionego RAM. `transport.apiKey` pozostaje wyłącznie lokalny.

Profil `business-project-v1` zachowuje pełne właścicielskie rekordy I/P oraz jednoznacznie przypisane zamrożone oferty. Korzysta z dotychczasowych chunków/hashy/CAS/edytora i walidatorów geometrii, relacji i PCV. Nie nadaje rzeczywistym danym fikcyjnego statusu syntetycznego pilota. Nieobsługiwane konstrukcje oraz nierozstrzygnięte globalne RAW blokują zależny projekt bez częściowego uploadu; Issue #47 pozostaje odłożone. Ten profil nie znosi zamkniętego kontraktu historycznego pilota.

Produkcja nadal odmawia inicjalizacji obrazu bez dowodu wyłączności starych writerów. W kontrolowanej instancji zapis objętego klucza poza transakcją jest odmową; nie jest drugim autorytetem localStorage. Nie deklarujemy przełączenia wszystkich synchronicznych callbacków UI: pozostałe writery są konkretną granicą przed aktywacją produkcyjną. Wznowienie draftu wykorzystuje istniejący walidator i rzeczywiste bajty dowodu sesji; brakujący/uszkodzony dowód powoduje odmowę, bez tworzenia nowego snapshotu. Nie zmieniono archiwum backupów, źródeł właściciela ani operatora C/D/E. [Testy i zakres](../../tools/reports/local-first-application-e2e-20261030.md); bieżące wyniki wyłącznie CURRENT_STATE.

### Normalny startup aplikacji — 01.11.2026

`application-bootstrap.js` jest wywoływany przez istniejący `main-login`, przed i po ładowaniu modułów biznesowych. Jawnie skonfigurowana instalacja demo korzysta z normalnych formularzy, repozytoriów oraz Zapisz/Anuluj. Pierwszy bootstrap zachowuje źródłowe localStorage, następny odtwarza obraz IndexedDB przed normalizatorami legacy. Web Lock + potwierdzony spis klientów SW + hash źródła wykluczają równoczesne stare writery. Brak obrazu, markeru, wyłączności lub zgodności właściciela oznacza odmowę, bez pustego fallbacku. Zapis obrazu i outboxu pozostaje jedną transakcją istniejącego magazynu.

Prawdziwe konteksty Firebase Web SDK używają tej samej tożsamości Google i niezależnego czytnika w pamięci. Wyłącznie świadomie zaufana instalacja może zachować SDK Auth w jego własnym trwałym magazynie; aplikacja nie eksportuje tokenów. Lokalny cold start offline nie tworzy Auth ani nie wymaga serwera. Powrót sieci wymaga świeżego uprawnienia chmurowego; lokalne zaufanie go nie zastępuje. Ręczny logout blokuje writery i usuwa sesję SDK bez kasowania obrazu/outboxu. Potwierdzona odmowa uprawnień cofa lokalne dopuszczenie, niepewność sieciowa nie cofa zaufania.

Obsługiwane zapisy cen, słowników, dostawców, ustawień, magazynu, formularzy inwestora/pomieszczenia i oryginalnej sesji projektu wchodzą przez asynchroniczną granicę. Zadeklarowane aliasy dostają dokładnie tę samą świadomie zapisaną wartość; sprzeczny historyczny RAW nie jest naprawiany automatycznie. Pozostały writer odmawia przed zatwierdzeniem. Kompleksowe usuwanie/import archiwum nie ma protokołu chmurowego tombstone i pozostaje zablokowane w tym trybie. Nowy projekt wymaga pierwszego potwierdzenia online; już potwierdzony edytor zapisuje offline. Zamknięcie czystego lokalnego widoku offline nie zwalnia zdalnej własności; przejęcie przez drugi komputer wymaga potwierdzonego oddania.

Produkcyjny inicjalizator/cutover nadal odmawia. Osobno podpisany zakres `application-data-sync` w istniejącym walidatorze wiąże profil `business-project-v1`, 14 domen, hash obrazu, źródło Rules i oświadczenie wyłączności. Uprawnienie globalne nie wystarcza do projektu, a podpisane oświadczenie nie dowodzi samo z siebie wyłączności. Krótki permit nie jest polityką stałej produkcyjnej synchronizacji. Przed LIVE nadal trzeba zatwierdzić i związać produkcyjny cutover/aktywację oraz uzyskać rzeczywiste dowody wyłączności; to konkretna granica kodu i autoryzacji, nie samo dostarczenie tokenu. Nie uruchomiono żadnej migracji właściciela, Rules ani połączenia produkcyjnego. Obowiązuje FREE-FIRST (§17 AGENTS): bez VPS/CLOUD-4.6G i bez wymaganych opłat; limity Spark muszą powodować odmowę, nie zmianę billingu.

Dowody normalnego startupu i obowiązkowe pokrycie CI: [istniejący raport](../../tools/reports/local-first-application-e2e-20261030.md#jedna-aplikacja--normalny-startup-01112026). Nie przenosić PASS historycznego E2E na tę zmianę.

## CLOUD-SYNC-1 — implementacja przepływu globalnego na emulatorach

`sync/global-data-sync.mjs` składa istniejący kontrakt RAW i transport CLOUD-3, bez nowej przestrzeni Firestore ani rejestru domen. Przepływ kompletu 14 domen używa jawnego owner UID, immutable records/revisions, manifestu CAS oraz niezależnego odczytu, hashy, liczby rekordów i walidacji zależności. Jedynym odbiorcą jest odizolowana pamięć; atomowa podmiana wymaga niezmienionej czystej lokalnej wersji. Sekrety i sporne dane pozostają wyłączone. Nieznane niezatwierdzone pola blokują transfer bez utraty RAW, dozwolone dynamiczne parametry i defaults v1 pozostają bez zmian.

To kontrakt przyszłego apply, nie migracja użytkownika: trwałość po restarcie procesu, transakcyjne połączenie modelu/pending work i podłączenie rzeczywistych setterów wymagają osobnej implementacji i zgody. Odczytowe `resolve` z zachowanego journala nie ponawia mutacji po niepewnym ACK. SDK ograniczono do demo/loopback; kod nie jest rejestrowany w aplikacji. [API, 14 scenariuszy CI i dokładne granice](../../tools/reports/cloud-sync-1-global-data.md). **RELEASED / LIVE_BLOCKED** dla PR #78; nowe rozszerzenia LOCAL-FIRST powyżej pozostają CI_PENDING.

CLOUD-4.6F: prywatny operator **OPERATOR_PARTIAL / LIVE_BLOCKED**, osobny od rozwoju emulatorowego produktu. Nie wykorzystuje się go do obejścia bramek migracji/synchronizacji.

## CLOUD-4.6E — wykonawcze wiązanie prywatnych kontekstów

Nowe, izolowane API operatora ma osobną autoryzację podpisami Ed25519; wykorzystuje fabryki 4.6D, istniejące modele, CAS, Rules i STOP. Połączenie produkcyjne nie jest przełącznikiem transportu demo. Cztery konteksty techniczne, pamięciowe tokeny, zewnętrzny prywatny journal, trwałe zużycie próby i oddzielne recovery nie zmieniają źródła danych aplikacji. PR [#77](https://github.com/mebleszek/meble-app/pull/77) wydany do main `7faf4f097b6be0a8a0edcce922561e6632d9707c`; właściciel potwierdził Preflight, SDK/Rules, auto-merge i Pages PASS. CLOUD-4.6E: **RELEASED / LIVE_BLOCKED**. Bez uruchomienia/odczytów LIVE. [Dokładne API, ograniczenia i wykonanie](../../tools/reports/cloud-4-6d-live-execution-preparation.md#cloud-46e--połączenie-operatora).

Dalsza kolejność: kontrolowany syntetyczny LIVE → bezstratne dane biznesowe i ich synchronizacja → automatyczna synchronizacja projektów między urządzeniami → pełny LOCAL-FIRST/offline. Obowiązuje istniejący kontrakt LOCAL-FIRST poniżej; nie wdrożono żadnego z trzech ostatnich etapów.

## CLOUD-4.6D — wydany kandydat produkcyjny

PR [#76](https://github.com/mebleszek/meble-app/pull/76) wydany do main `4b8ef922a4596372eba4a48b52de1bdff6585f4f`; właściciel potwierdził SUCCESS CI, auto-merge i Pages. CLOUD-4.6D: **RELEASED / LIVE_BLOCKED**. Historyczne CI_PENDING w raporcie opisuje stan sprzed tego wydania.

## CLOUD-4.6C — granica wykonawcy i transportu

Nowa orkiestracja w `tools/firebase-pilot` wykorzystuje istniejący operator CLOUD-4.4, CAS i syntetyczne źródło CLOUD-4. Dopuszcza tylko cztery oddzielne konteksty SDK na `demo-meble-app` / `(default)` / loopback. Niepewność, konflikt, zmiana Rules/tożsamości i STOP podczas await powodują odmowę bez retry; niezależna weryfikacja STOP wymaga flag false i faktycznej odmowy dostępu do pilota. `executeProduction()` oraz dotychczasowy loader pozostają zablokowane. [Kontrakt, ograniczenia dziennika demo i checklista przyszłej aktywacji](../../tools/reports/cloud-4-6c-isolated-executor.md). CLOUD-4.6C wydano w PR #75 (main `fd36b2e6fee433c92676d7619dc672d4361d9d59`, właściciel potwierdził CI/merge/Pages SUCCESS): **RELEASED / LIVE_BLOCKED**. Bez migracji, UI i zmiany autorytetu danych.
