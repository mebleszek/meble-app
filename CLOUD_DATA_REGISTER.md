# CLOUD-1A — kanoniczny rejestr danych Meble-App

Czytaj wpis dotyczący zmienianego źródła i konsumentów. Stan realizacji potwierdź w [dzienniku](CURRENT_STATE.md).

- [Stałe magazyny i ich przeznaczenie](docs/contracts/FIXED_STORES.md)
- [Rodziny dynamiczne, projekt i eksport](docs/contracts/PROJECT_DATA.md)

## 23.12.2026 — reguły kuchni

Opcjonalne kitchenDesigner w ustawieniach programu obejmuje cztery profile, liczby graniczne i kolejność oszczędności. Projekt przechowuje zastosowane pola details.kitchen oraz parametry obróbki w work powierzchni. Starszy projekt bez tych pól pozostaje czytelny. Katalog startowy dopisuje brakujące identyfikatory przez mechanizm pricing-factory-additions. Bez nowej kolekcji, zmiany reguł dostępu i ręcznego zapisu na produkcji.


### RYSUNEK • zapisane warianty • 15.12.2026

Opcjonalne layoutVariants w pomieszczeniu należy do danych projektu. Wiersz ma id, name, createdAt, total (brutto lub null), missing (braki ceny) oraz plan. Plan zawiera cabinets, fronts, sets, drawing2d i opcjonalnie production i layout. Identyfikatory właścicieli są lokalne dla planu. Kopia geometrii pozwala wykryć zmianę pomiaru. Przy zastosowaniu obowiązuje bieżący pomiar i historia odczytów. Brak pola oznacza pustą listę. Zapis i anulowanie sesji, uprawnienia, kolejka i limit rozmiaru projektu obowiązują jak dotąd. Walidacja odrzuca zagnieżdżone biblioteki i błędne powiązania. Kopia odzyskiwanego pomieszczenia przenosi również odwołania w wariantach.

### RYSUNEK • warianty i wyposażenie • 14.12.2026

Formularz, budżet klienta, kalkulacje i podglądy istnieją w pamięci otwartego okna. Dopiero zastosowanie przenosi wariant do edytowanego pomieszczenia. W istniejącym obiekcie cabinet.details pole cargoModel zawiera kod systemu z katalogu. Opcjonalne layoutExtra opisuje wyposażenie jednej szafki przez kind (nerka, magic_corner, sorter, rack lub glass) oraz item (id akcesorium) albo price (własna dopłata brutto w zł za komplet). Korzysta z dotychczasowego zapisu, cofania, eksportu i synchronizacji projektu. Brak pól w starszych danych niczego nie dodaje. Bez migracji, nowego magazynu danych lub zapisów do katalogów i ofert.

### RYSUNEK • 14.12.2026

W istniejącym rysunku pomieszczenia pole drawing2d.obstacles dopuszcza dwa rodzaje punktów instalacji. drain oznacza odpływ, socket gniazdko. Współrzędne along i elevation określają środek w mm na ścianie wallId. Oba wymiary width i height wynoszą zero. Punkty nie zajmują objętości. Obowiązuje ten sam zapis projektu, eksport i kolejka synchronizacji. Brak nowych kluczy, migracji i odrębnych żądań. Do otwarcia projektu zawierającego nowe rodzaje punktów wymagana jest wersja obsługująca ich walidację na każdym urządzeniu.

### Koszty firmy • 14.12.2026

W istniejącej domenie businessCosts pole jobs[].purchases[].stockSuggestion.cutsMm jest opcjonalną listą długości wymaganych odcinków LED w mm. Pochodzi z oferty i służy wyłącznie do przeliczenia pozostałych zakupów. Starsze wpisy bez tej listy są poprawne. Bez nowej domeny, ścieżek, uprawnień, automatycznego zapisu lub migracji.

> **Jedyny kanoniczny rejestr własności domen danych.** Historyczne wdrożenia nie stanowią zgody na Firebase LIVE. Aktualne etapy i blokery: [CURRENT_STATE.md](CURRENT_STATE.md).

## LOCAL-FIRST SYNC — dopisek magazynowy, 28.10.2026

Wznowienie implementacji zatwierdzone przez właściciela; wcześniejsze wstrzymanie jest historyczne. Bez nowego rejestru domen: `sources`/schematy CLOUD-3 pozostają jedynym kontraktem 14 domen. Dozwolone pola są zachowane, nieznane niezatwierdzone pola odmawiają publikacji bez kasowania RAW; pięć aliasów i legacy nadal kontrolują oryginalne walidatory. `transport.apiKey`, sesje, tokeny, cache i backupy nie wchodzą do payloadu globalnego.

Dodatkowy, odizolowany magazyn `meble-local-first-v1` (schema1): `control` — UID/device/instance; `replicas` — pełny model, SHA, lokalna wersja, potwierdzony head i fence edytora; `outbox` — ID operacji, zależność poprzednika, queued/inflight/uncertain/verified/blocked/conflict, oczekiwana rewizja i receipt; `protected` — nieusuwane wersje RAW per operacja, tylko lokalnie. Nie jest backupem ani bazą Auth. Odbiornik nie zastępuje rzeczywistego localStorage.

Projektowy payload jest istniejącym profilem native-project-v1 CLOUD-1B/2B i pełną przypiętą rewizją 14 domen. Kandydat emulatorowy `users/{uid}/localFirstProjects/{pid}` i `localFirstEditors/{pid}` nie jest wdrożony. Kopie źródłowych `fc_projects_v1`/`fc_investors_v1` zachowujemy lokalnie; nie są zbiorczym payloadem chmurowym. Obecność `fc_edge_v1`, `fc_material_part_options_v1`, `fc_rozrys_grain_state_v1`, `fc_rozrys_overrides_v1`, `fc_quote_snapshots_v1` lub `fc_quote_offer_drafts_v1` pozostawia dane lokalnie i blokuje publikację projektu kodem `LF_PROJECT_OWNERSHIP_PENDING`. Brak mapowania nie oznacza zgody na ich pominięcie w migracji. Pozostałe domeny poza profilem, np. tombstones/zlecenia, nadal wymagają osobnej kwalifikacji.

Bez zmiany historycznych 46 kluczy/3 rodzin, danych właściciela i polityki archiwum. [Pełny raport](tools/reports/local-first-sync-20261028.md). **CODE_READY / CI_PENDING / LIVE_BLOCKED.**

## Lokalny magazyn archiwum backupów — IndexedDB v1 (25.10.2026)

**STORAGE RECOVERY / INDEXEDDB — PRIORYTET 1; CLOUD / FIREBASE LIVE / rozwój SYNCHRONIZACJI — WSTRZYMANE.** Nie zmieniamy dotychczasowych domen i dowodów chmury.

| Magazyn | Właściciel i rola | Zakres / ochrona |
|---|---|---|
| IndexedDB `meble-business-backups-v1`, schema1, `records` / `sources` / `control` | Lokalny profil biznesowy właściciela po istniejącym dopuszczeniu Auth. Archiwum kopii, nie autorytet projektów i nie uprawnienie dostępu. | Rekord per backup, zachowane ID, oryginalne RAW elementu i całego źródła UTF-16LE/SHA-256; journal COPIED/SWITCH_PENDING/ACTIVE, revision i potwierdzone transakcje. LOKALNIE, bez Firestore/synchronizacji. |
| `fc_data_backups_v1` | Istniejący magazyn legacy; do etapu E nadal zachowane źródło. | Kopiowanie nie usuwa ani nie normalizuje RAW. COPIED zamraża zwykłe writery, E wymaga osobnej decyzji i niezależnego pliku; później brak fallbacku do tego klucza. |
| `meble_backup_archive_backend_v1` | Mały techniczny marker routingu po osobno zatwierdzonym E, bez danych i poświadczeń. | Stały JSON `{"v":1,"backend":"indexeddb"}`, zapis i read-back przed jakimkolwiek usunięciem źródła. Po utracie IDB blokuje fallback. Nie wchodzi do standardowego biznesowego restore, nie jest prawem dostępu. Brak miejsca na marker = STOP. |

Baza profilu `meble-access-profile-v1`, Firebase persistence, tokeny i dowody dostępu nie są kopiowane. Prywatny plik ratunkowy nie przywraca autoryzacji. [BACKUP](BACKUP.md#android-storage-recovery--indexeddb-v1) i [raport](tools/reports/android-storage-recovery-indexeddb-v1.md) opisują dokładną migrację, ograniczenia i testy; historyczna inwentaryzacja poniżej pozostaje punktem odniesienia.


## CLOUD-SYNC-1 — wykorzystanie istniejących 14 domen

Nie powstają nowe źródła prawdy ani klucze `fc_*`. Koordynator `sync/global-data-sync.mjs` używa bez zmian tabeli `sources` i schematów CLOUD-3 opisanych poniżej: robocizna/quote rates, materiały/okucia i ich zależności, magazyn, domyślne, profil bez `transport.apiKey`, koszty firmy — pełne 14 domen na emulatorach. Historyczne aliasy/legacy mają kontrolę konfliktów, nie osobne kopie chmurowe. Odbiór jest wyłącznie pamięciowy; realne globalne magazyny użytkownika i dane projektowe nie są zastępowane. Issue #47, edge/material part options/rozrys grain/overrides pozostają nierozstrzygnięte i wyłączone. [Implementacja, wykluczenia i kompatybilność](tools/reports/cloud-sync-1-global-data.md). **RELEASED / LIVE_BLOCKED** (PR #78), bez migracji; nowe LOCAL-FIRST ma własne CI_PENDING.

## CLOUD-4.6E — niezmieniona granica danych

Połączenie operatora dotyczy wyłącznie syntetycznych `cloud4-investor-v1` / `cloud4-project-v1` i istniejących administracyjnych dokumentów grantu/STOP. Nie otrzymuje magazynu aplikacji ani eksportera danych firmy. Cenniki, zamienniki/kompatybilność, katalogi, magazyn, ustawienia globalne, historia ofert oraz WYCENA pozostają poza testem i migracją. Prywatny journal poza repo zawiera identyfikatory/hashy/statusy, bez payloadu, tokenów i Rules; nie tworzy nowej domeny `fc_*`. Właściciel potwierdził kompletną aktualną kopię danych i brak późniejszych zmian — bez nowej przesłanki nie zleca się kolejnego backupu ani pełnego audytu. [Bramki operatora](tools/reports/cloud-4-6d-live-execution-preparation.md#cloud-46e--połączenie-operatora).

## CLOUD-4.3 — bez rozszerzenia zakresu danych (2026-10-20)

Przegląd bieżących kontraktów nie zmienia klasyfikacji danych poniżej. Pilot to
nadal wyłącznie stały syntetyczny inwestor/projekt, 6797 bajtów kanonicznego
payloadu. Nieznane istotne pole jest odmową eksportu, nigdy cichym pominięciem.
Żadne dane właściciela, sesje, techniczne dowody dostępu, backupy, sekrety profilu
ani globalne katalogi nie są źródłem pilota. Nie mapowano globalnych słojów do
projektu i nie ruszano aliasów legacy. Frozen oferty/drafty wymagają odrębnej
własności i kontraktu przed migracją. [Dowody CLOUD-4.3](tools/reports/cloud-4-3-live-readiness-refresh.md).

## Dopisek lokalnej spójności kontekstu — 2026-10-19

Bez nowych kluczy, domen lub zmian formatu. `__projectOverride` nie jest autorytetem aktywnego
projektu; WYCENA renderuje/diagnozuje bez automatycznego zapisu rewizji, sanitizacji draftu
lub relinku historii. Stary `fc_project_v1` i sloty pozostają nietkniętymi danymi legacy.
Licznik unieważnienia obliczenia jest wyłącznie stanem RAM, nie danymi do backupu/chmury.
[Raport, izolacja i testy](tools/reports/project-context-coherence-fix.md).

## Aktualizacja po PR #62 — CLOUD-4.1 scalone, CLOUD-4.2 w przygotowaniu

GitHub potwierdził merge PR #62 do main `d517d598917e5ccd6f1460950697c9ab27f1db1c`,
wydaniowe CI i Pages SUCCESS. CLOUD-4.1: 13/13 live-readiness, 10/10 prywatny pilot,
71/71 SDK, 3/3 startup, 38/38 Chromium, Preflight PASS, bez pominięć.
Starsze nagłówki o blokadzie poniżej są zapisem historycznym sprzed weryfikacji.
CLOUD-4.2 przygotowuje pakiet offline i próby emulatorowe przyszłego LIVE na osobnej
branży, bez produkcyjnych Rules, grantów, zapisów, odczytów ani zmiany UI/autorytetu.
[Artefakty, bramki zgody, procedura i statusy](tools/reports/cloud-4-2-live-pilot-preparation.md).
Aktualny wynik CLOUD-4.2 wymaga zakończonego CI tej gałęzi; nie jest odziedziczonym PASS.

## CLOUD-3 — model domenowy bez transferu danych właściciela

Stan bazy po PR #59 (`65085d18`): CI/auto-merge/Pages PASS, Android zaakceptowany przez właściciela. Nowa gałąź CLOUD-3 nie dodaje kluczy localStorage/IndexedDB ani nie zmienia historycznych liczb inwentaryzacji CLOUD-1A. Przygotowuje niezarejestrowany kontrakt i transport 14 domen: materiały, okucia, producenci, dostawcy, kategorie, typy, parametry techniczne, ustawienia okuć, robocizna/stawki, usługi warsztatowe, magazyn, domyślne programu, profil firmy bez ORS apiKey, koszty firmy.

Właścicielem przyszłej przestrzeni globalnej jest zatwierdzony UID, niezależnie od investorId/projectId. Fizyczne rekordy są immutable, a jeden manifest CAS zatwierdza kompletny zestaw. Źródłowe ID, nazwy-klucze słowników, ceny, parametry i referencje pozostają bez normalizacji; pięć aliasów oraz legacy materials/services mają kontrolę rozbieżności. Nie powstaje druga chmurowa kolekcja kopii kompatybilności. [Tabela źródeł, walidacja, ścieżki, limity i testy CLOUD-3](tools/reports/cloud-3-global-data-foundation.md).

**LOKALNIE i DO WYJAŚNIENIA nadal nie są automatycznie transferowane.** Dotyczy to zwłaszcza fc_edge_v1, globalnych słojów/rotacji (Issue #47), fc_rozrys_overrides_v1, draftów ofert, technicznych dowodów dostępu, sesji, cache i backupów. Zlecenia usługowe, tombstones inwestorów i frozen historia to odrębne domeny biznesowe, nie katalogi globalne; nie są objęte nowym adapterem. Magazyn material keys, domyślne materiałowe i nieużyte kategorie definicji wymagają jawnego rozpoznania zależności przed kalkulacją na pustym urządzeniu. Nie zgadujemy ich mapowania ani nie dopisujemy brakujących danych.


## Lokalne usuwanie inwestorów — techniczny dziennik (31.10.2026)

`meble-investor-delete-v1` / `operations`, schema1 — LOKALNIE, osobny techniczny IndexedDB z transakcjami `strict`, intencjami `pending` i zachowanymi dowodami `completed`. `meble_investor_delete_journal_v1` to dodatkowy lokalny marker/fence. Intencja wielokluczowego usunięcia obejmuje: wersja, operationId, wybrane ID i dokładne RAW przed/po dla docelowych kluczy. Nie jest nową domeną biznesową, tokenem Auth, backupem ani payloadem chmurowym; nie eksportować/importować przez zwykłe kopie. Podczas obecności blokuje biznesowe odczyty/zapisy, a loader kończy zgodną operację przed inicjalizacją modeli/recovery. Konflikt zatrzymuje dokończenie bez nadpisania. Nie kasować ręcznie jako obejścia. Usunięcie markera następuje dopiero po pełnym read-back i trwałym dowodzie completed. Kopie przed/po pozostają prywatnie w dzienniku odzyskiwania. Brak markera po awarii nie pomija dziennika IDB; odtworzone stare aktywne dane wymagają zgodnego dokończenia albo blokady, bez nadpisania późniejszych legalnych zmian. Istniejący `fc_investor_removed_ids_v1` dodatkowo zapobiega automatycznemu odtwarzaniu, obok rzeczywistego usunięcia aktywnych inwestorów/projektów/ofert/draftów. Pełne kopie i wspólne nierozstrzygnięte RAW pozostają nietknięte. Obecność innej bazy IndexedDB, w tym LOCAL-FIRST, blokuje kasowanie; ten pakiet nie usuwa outbox ani chronionych rewizji.

## CLOUD-2B.4a / techniczne CLOUD-2C — atomowy dowód profilu (gałąź robocza)

Nowy **techniczny IndexedDB** `meble-access-profile-v1`, store `ownership`, singleton `owner`: zamknięty rekord `{version:1,uid,state:'pending'|'active',attemptId}`. Rola: rozstrzygający dowód dostępu do tego profilu przeglądarki; **nie** projekt, token, grant Firebase lub własność poszczególnych danych. Właściciel UID jest niezmienny w publicznym API. Rezerwacja i aktywacja używają transakcji readwrite z strict durability; request success nie zastępuje transaction complete. Brak dostępu/błąd/nieznany rekord = odmowa, bez fallbacku do localStorage. Klasyfikacja: **LOKALNIE**, poza chmurą, selektywnym eksportem i backupem danych biznesowych; bez TTL, resetu lub automatycznego usuwania.

`meble_access_profile_v1` zachowuje istniejący poprawny v2 bajt w bajt przy przejściu do IndexedDB po świeżej autoryzacji tego samego UID. Nowe dopuszczenia zapisują odnośnik **v3** `{version:3,uid,attemptId}` — sam v3 bez aktywnego rekordu IndexedDB nigdy nie uprawnia do wejścia. `meble_access_profile_pending_v1` pozostaje dodatkowym wetem; nawet brak lokalnego weta po nieudanej transakcji nie pokona `pending` w IndexedDB. Historyczny v1 wymaga zgody; uszkodzenie lub obcy UID oznacza odmowę. Nie stosować starszego loadera ufającego wyłącznie v2 jako zamiennika tej kontroli.

Moduły: `js/app/cloud/local-access-profile.js`, `js/main-login.js`. Dopuszczenie nadal nie zmienia `fc_*`, aliasów, sesji, backupów ani katalogów i nie wysyła danych. Lokalny dowód nie jest serwerowym ACL ani ochroną przed DevTools/XSS/właścicielem profilu systemowego. Te nowe wpisy nie zmieniają historycznej liczby 46 nazw local/sessionStorage z CLOUD-1A. [Raport i testy](tools/reports/cloud-2b4a-technical-2c.md).


## Historia CLOUD-2B.3 — lokalny dowód przed atomową koordynacją

`meble_access_profile_v1` — lokalny dowód `{version:2, uid, attemptId}` w localStorage, zarządzany przez `js/app/cloud/local-access-profile.js` i główne wejście `js/main-login.js`. Rola: dostęp do profilu przeglądarki, **nie** własność rekordów, grant serwera, token lub drugi autorytet danych biznesowych. Zaufany tylko przy braku blokady opisanej poniżej i po świeżym proofie serwerowym. Pusty profil wiązany jest po proofie; istniejący wymaga osobnej zgody właściciela i oświadczenia o kopii. Historyczny format v1 jest niezaufany (nie odróżniał sukcesu od awarii) i wymaga ponownej zgody, bez resetu danych. Inny UID lub korupcja blokują dostęp.

`meble_access_profile_pending_v1` — **nowa techniczna blokada operacji**, `{version:1, uid, attemptId}`, localStorage, ten sam moduł i Web Lock. Zapisana i sprawdzona przed kandydatem dowodu. Pozostaje po błędzie, nie jest czyszczona przy logout/reload; unieważnia także poprawnie wyglądający kandydat v2. Usuwana wyłącznie jako ostatnia operacja poprawnie potwierdzonego dopuszczenia, po read-back i kontroli danych, albo zastępowana nową próbą tego samego UID po świeżej autoryzacji i zgodzie. Nie usuwać ręcznie jako obejścia; obcy UID/uszkodzona blokada oznaczają odmowę. Nie jest magazynem projektu ani kopią jego treści.

Oba klucze: **LOKALNIE**, bez odwzorowania Firestore, poza selektywnym eksportem i standardowym backupem `fc_*`, chronione przez powłokę przed zwykłym zapisem/usunięciem. Nie odtwarzać z backupu innego profilu. Wartości `fc_*` i pięciu aliasów są porównywane tylko w RAM na czas dopuszczenia, bez zapisu/normalizacji. Blokada oraz dowód nie zastępują Rules ani zabezpieczenia profilu systemowego przed DevTools/XSS. [Kontrakt, wyniki i ograniczenia](tools/reports/cloud-2b3-main-login.md). Liczby historycznej inwentaryzacji CLOUD-1A poniżej nie obejmują tych dwóch późniejszych kluczy.


Stan źródeł: **2026-10-15**, `main` **f3b6905e** po PR #46. Etap wyłącznie analityczny/dokumentacyjny. Żadnych odczytów browser storage użytkownika, eksportów jego danych, migracji ani zmian runtime. Rejestr zastępuje starsze ogólne listy magazynów jako mapa **obecnego kodu**, nie zastępuje `PROJECT_DECISIONS.md` ani historii raportów.

> **CLOUD-2B.1 — dodatek dotyczący tylko testu Auth:** `auth-test.html` korzysta z własnego persistence Firebase SDK (preferowany IndexedDB `firebaseLocalStorageDb`, fallback SDK browser-local). To sesja uwierzytelniania z danymi wrażliwymi/tokenami zarządzanymi wyłącznie przez SDK, nie projekt ani nowy autorytet danych biznesowych. Nie kopiować jej do eksportera/backupów, raportów lub repo. Normalny `index.html` nie inicjuje Auth. Nie zmieniono 46 nazw i 3 rodzin magazynów aplikacji z audytu; SDK-owned storage jest oddzielne od `fc_*`. [Zakres i blokery CLOUD-2B.1](tools/reports/cloud-2b1-google-login.md).

## 1. Status decyzji i ograniczenie pilotażu

**ZATWIERDZONE w bieżącym poleceniu:** jedno autorytatywne źródło projektu; pilot tylko **jeden testowy inwestor I + jeden fizyczny projekt P**, jego pokoje, szafki, zestawy i zapisane projektowe PCV. Globalne słoje, katalogi/cenniki, magazyn płyt, ustawienia firmy, historia i drafty ofert, kopie ratunkowe, sesje/cache i sekrety **nie wchodzą** do testowego eksportu.

**Nie jest to pełny transfer aplikacji między urządzeniami.** Projekt nadal może odwoływać się do nazw/ID lokalnych materiałów i globalnych domyślnych. Ich wykluczenie nie gwarantuje identycznej WYCENY na pustym urządzeniu. Nie spłaszczać tych zależności przez kopiowanie całych katalogów ani derivedFacts do projektu.

**Granica źródeł decyzji:** użytkownik wskazuje zatwierdzony kontrakt CLOUD-1 z 15.10.2026, ale osobnego tekstu kontraktu nie znaleziono w main ani w odczytanej gałęzi PR #41. Obecne polecenie stanowi potwierdzenie powyższej granicy. Szczegółowy format eksportu, znaczenie kolejnych podetapów, metoda logowania i finalne kolekcje Firestore pozostają do potwierdzenia — nie przypisujemy im pozornej wcześniejszej akceptacji.

Wskazana gałąź `docs/collaboration-rules-20261014` została tylko odczytana; nie zmieniono PR #41. Jej oznaczenia PCV „DO WDROŻENIA” są już historyczne wobec scalonych PR #40, #43, #45 i #46. Aktualny kod i późniejsze decyzje mają pierwszeństwo.

## 2. Metoda, liczby i kompletność

- `node tools/local-storage-source-audit.js`: **339** referencji w **41** plikach `js`; **204** to test/tooling (9 plików), **135** to pozostałe źródła (32 pliki). To liczba linii wykrytych przez scanner, **nie liczba kluczy ani pełna liczba wywołań repository**. Wrappery `FC.storage` mogą nie zawierać słowa localStorage w call-site.
- Kontrola uzupełniająca: literalne `fc_*` w produkcyjnym JS, `constants.STORAGE_KEYS`, bootstrapowe fallbacki, classifier, aliasy `catalogStoragePolicy.LEGACY_KEYS`, konstruowanie slotów i przegląd wszystkich 32 plików z referencjami poza testami. Przeszukano także HTML pod bezpośrednimi wywołaniami storage.
- **46 stałych nazw**: 41 `fc_*` (40 nazw localStorage + `fc_reload_restore_v1` w sessionStorage, również znany historyczny cleanup target w localStorage) oraz **5 historycznych nazw bez fc_**.
- **3 rodziny dynamiczne** projektu opisane osobno: slot inwestora i dwa rodzaje jego kopii. Razem **49 pozycji głównego rejestru**; nie sumujemy nieskończonej liczby możliwych investorId.
- Dodatkowo 2 testowe nazwy osadzone w payloadach backupów i ogólny wzorzec nieznanych/importowanych `fc_*` — poza licznikiem 49, bez twierdzenia, że istnieją u użytkownika. Prefiksy `fc_rozrys_`, `fc_rozrys_plan_cache_v` są detektorami rodzin, nie dodatkowymi kluczami.
- Na bazie main: 824 śledzone pliki, 524 JS, 261 Markdown, 118 `tools/*-smoke.js`. Nowy rejestr dodaje jeden Markdown; statystyki powyżej odnoszą się do bazy, nie do przyszłych commitów.

Podział 49 głównych pozycji według przeznaczenia: **PILOT: 2**, **PÓŹNIEJ: 24**, **LOKALNIE: 18**, **DO WYJAŚNIENIA: 5**. Licznik dotyczy nazw/rodzin, nie par (storage, key), wpisów w JSON ani rzeczywistych danych urządzenia.

### Legenda ochrony i propozycji Firestore

Dziś magazyny są lokalne dla origin/przeglądarki/urządzenia, bez konta chmurowego. „Użytkownik globalnie” oznacza logiczną własność konfiguracji instalacji, nie już istniejący Firebase uid ani własność aktualnego inwestora.

`P` = tylko świadomie wybrany, spójny i potwierdzony zakres pilotażu. `D` = dane biznesowe; brak zgody na reset w tym etapie. `G` = bezwzględna ochrona wypracowanych globalnych danych i zgodności wstecznej. `H` = zamrożona historia, nie przeliczać z nowego projektu/cennika. `F` = decyzja produkcyjna o nieustalonej własności, zachować bez zgadywania. `L` = historyczny zapis/kopia, nie importować automatycznie. `T` = lokalna technika, wykluczyć z pilotażu, nie oznacza zgody na jej usuwanie. `S` = może zawierać sekret lub jego kopię; wartości nie są czytane ani podawane w raporcie.

Wszystkie odwzorowania niżej są **PROPOZYCJAMI DOMENOWYMI**, nie zatwierdzonym schematem Firestore. Ilustracja po ustaleniu uwierzytelnienia: osobno dane inwestorów i projektów w przestrzeni użytkownika, np. `users/{uid}/investors/{investorId}` oraz `users/{uid}/projects/{projectId}`; katalogi/ustawienia i historia w odrębnych domenach. Nie wybrano loginu, dokładnych ścieżek, podkolekcji ani strategii synchronizacji. Należy sprawdzić limit dokumentu Firestore (1 MiB) przed decyzją o fizycznym podziale P; nie zapisywać równorzędnej pełnej kopii P.
