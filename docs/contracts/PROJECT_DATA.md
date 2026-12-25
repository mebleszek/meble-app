# Rodziny dynamiczne, projekt i eksport

[Indeks tematu](../../CLOUD_DATA_REGISTER.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## 4. Rodziny dynamiczne (3)

Wszystkie poniższe to **localStorage**, poza pilotem, cel **LOKALNIE**, ochrona `L,T`. Liczba rzeczywistych instancji zależy od historii urządzenia; nie była odczytywana.

| Wzorzec | Właściciel i rola | Read/write / okres życia | Dowód |
|---|---|---|---|
| `fc_project_inv_{investorId}_v1` | Stary slot po investorId, **nie** dowód fizycznego projectId; historyczna kopia projektu | Repository ma publiczne read/write/remove; obecny zwykły runtime używa centralnych metod, nie znaleziono wywołań writeLegacySlotProject. Jawny repair/diagnostyka/cleanup nadal rozpoznają sloty. Orphan cleanup jest osobną akcją, nie częścią pilotażu. | `js/app/investor/investor-project-repository.js` invKey; `js/app/wycena/wycena-context-repair.js`; `js/app/shared/data-storage-audit.js`; `js/app/shared/data-storage-orphan-cleanup.js` |
| `fc_project_inv_{investorId}_backup_v1` | Historyczna kopia ratunkowa slotu | Brak aktualnego writera tworzącego tę rodzinę; obecny kod ją rozpoznaje, wyklucza z backupu, może czyścić przy restore/quota. | `js/app/shared/data-storage-keys.js` isProjectSlotBackupKey; `js/app/quote/quote-snapshot-storage-maintenance.js` |
| `fc_project_inv_{investorId}_backup_meta_v1` | Meta takiej kopii, nie metadane autorytatywnego P | Jak powyżej; nie wyprowadzać projektu/inwestora wyłącznie przez parsowanie nazwy historycznego klucza. | Te same moduły; regex `^fc_project_inv_.+_backup(?:_meta)?_v1$` |

`fc_*` jako **otwarty wzorzec backup/importu**: `dataStorageKeys.isAppDataKey` akceptuje również nieznane nazwy poza listą wykluczeń. To nie czwarta rodzina projektów ani skończony słownik. Nieznany historyczny/importowany klucz ma status **DO WYJAŚNIENIA**, bez automatycznego uploadu/usunięcia. Wrapper `FC.storage` jest ogólnym adapterem i sam nie nadaje własności danym.

Test/tooling: `fc_backup_policy_test` i `fc_backup_delete_test` występują jako nazwy wewnątrz syntetycznych snapshotów w `js/testing/project/tests.js`. Przykłady `fc_project_inv_inv_live_v1`, `...inv_old_v1`, `...inv_keep_backup_v1`, `...inv_keep_backup_meta_v1`, `...inv_real_v1`, `...inv_room_patch_leak_v1` należą już do trzech powyższych rodzin. Dane testów są także oznaczane flagami/ID wewnątrz **normalnych** kluczy, bez nowego storage namespace. Wykluczyć test/tooling z produkcyjnego eksportu; nie usuwać prawdziwych danych na podstawie podobnego prefiksu.

## 5. Wewnątrz jednego projektu: źródło, PCV i cache

`fc_projects_v1` przechowuje tablicę rekordów `{id, investorId, projectData, status, title, meta, ...}`. Jeden fizyczny rekord może zawierać wiele funkcjonalnych projektów/pomieszczeń. investorId **nie jest** projectId; roomId jest kluczem pokoju w projectData. Lista `investor.rooms` i statusy są projekcjami wymagającymi uzgodnionych operacji, nie drugim równorzędnym projektem.

| Pole w rekordzie projektu | Właściciel / znaczenie | Pilot |
|---|---|---|
| `projectData.meta.productionPcvMode = 'project'` | Polityka fizycznego P, wspólna dla MATERIAŁU/ROZRYSU/WYCENY | Zachować wraz z P. Nowy projekt jest oznaczany od utworzenia, istniejący przy bezpiecznym otwarciu; **nie** przy samym renderze. |
| `projectData[roomId].production.partOverrides[cabinetId][partRoleId].edges` | Indywidualny element, np. body.side.left/right | Zachować boolowskie w1/w2/h1/h2, bez odczytu fc_edge_v1. |
| `...production.cabinetGroupOverrides[cabinetId][groupRoleId].edges` | Grupa szablonowa, np. body.shelves, front.drawer.small/large, komponenty szuflad | Jeden override dla wszystkich aktualnych sztuk grupy. Qty i wymiary nie są tożsamością. |
| `...production.setGroupOverrides[setId][groupRoleId].edges` | Rzeczywisty zestaw | Zachować setId; właścicielem nie jest pierwsza szafka zestawu. |
| `cabinet.derivedFacts`, `_derivedFacts` | Odtwarzalne fakty/cache | `projectStore.prepareProjectDataForPersistence` usuwa je z kopii do trwałego zapisu. Nie eksportować/importować jako autorytet. |
| `sourceRefs`, `sourceGroups`, `effectivePcv`, sourceIssues, metry i cutlista | Metadane/wyniki generowane z projektu | Nie zapisywać pełnej listy jako drugiej prawdy. Nierozstrzygnięte źródła wymagają odmowy operacji PCV. |
| `record.meta.pendingDomainOperation` | Intencja odzyskiwania pokoi/statusów/oferty, może zawierać przed/po i historię | **Blokuje eksport**, nie kopiować do cloud dokumentu P ani uruchamiać recovery przez import. |

Dowody: `js/app/project/project-pcv-policy.js`, `project-pcv-overrides.js`, `project-pcv-resolver.js`, `project-store.js`, `project-domain-operations.js`; `js/app/cabinet/part-provenance.js`; raporty `tools/reports/c2-1b2a-project-owned-pcv.md`, `c2-1b2b-effective-project-pcv.md`, `c2-1b2c1-session-save-safety.md`, `c2-1b2c2-project-calculation-adapters.md`, `material-unified-part-options.md`, `material-pcv-save-conflict-hotfix.md`.

Odczyt/podgląd nie nadaje projektu przypadkowemu właścicielowi. SourceRefs pojedynczych sztuk i sourceGroups grup są niezależne od agregacji produkcyjnej. Normalne Opcje mają **jeden przycisk i jeden modal**; projektowe PCV i globalne słoje zapisuje minimalny koordynator. PCV nie zapisuje się w fc_edge_v1. Issue [#47](https://github.com/mebleszek/meble-app/issues/47) pozostaje przyszłą przebudową globalnych słojów według wskazania użytkownika; CLOUD-1A jej nie wdraża.

### Globalne granice zapisu C3.1

`catalog-store.js` chroni uszkodzony RAW blokadą CATALOG_RECOVERY_REQUIRED; widoczne fallbacki nie upoważniają do nadpisania katalogu. Potwierdzenie wymaga nowego zapisu/read-back, nie samego istnienia starego klucza. Operacje wielu katalogów/kopii przekazują partial/confirmedKeys, więc awaria kolejnego klucza nie oznacza „nic nie zapisano”. Migracja globalna musi zachować te dowody i pierwszeństwo kluczy. CLOUD-1A ich nie zmienia ani nie uruchamia.

## 6. Sesja, statusy, oferta i autosave

- Edit scope to **projectId + roomId**; calculationScope = selectedRooms, offerScope = dokładny zakres snapshotu. A, B i A+B pozostają trzema niezależnymi wariantami. Odczyt wielu pokojów nie zmienia właściciela sesji.
- Session.begin wymaga durable payloadu przed mutacją. Potwierdzony projekt to `saveConfirmed(...).ok === true`; compatibility `save()` nadal może zwrócić dane po odmowie i nie stanowi potwierdzenia sukcesu.
- Rollback modyfikuje tylko aktualny rekord/pokój właściciela, nie przywraca całego starego fc_projects_v1. Pozostałe pokoje i fizyczne projekty są zachowane. Niepewna rewizja blokuje Save/commit/nawigację, także po restarcie; bez ślepego przyjęcia najnowszego RAM.
- Sesja monitoruje fc_edge_v1 i fc_material_part_options_v1. Zmiana globalnych decyzji formatek może blokować Cancel kodem UNSCOPED_PART_ROLLBACK_BLOCKED. **Nie** traktować fc_rozrys_grain_state_v1 jako bezpiecznego pokojowego rollbacku tylko z racji etykiety technical; nie należy do tych dwóch globalnych snapshotowanych kluczy.
- `projectDomainOperations` zapisuje minimalną odzyskiwalną intencję w meta rekordu i potwierdza wielomagazynowe operacje pokojów/statusów/historii. Nie eksportować rozpoczętej operacji ani wykorzystywać jej kopii jako drugiego źródła.
- Nowy kandydat oferty wymaga aktualnego proofu projektu/zakresu przed save/replace, również po asynchronicznym dialogu duplikatu. Walidacja fizycznego właściciela jest niezależna od aktualnie wybranego projektu. Odczyt historycznej oferty i dozwolone meta nie wymagają przeliczenia cen. Status wspólnej oferty ma jawny zakres.
- `project-autosave.js` nadal może zapisać niezmieniony projekt po kliknięciu. PR #46 pomija tylko updatedAt **rekordu** w lokalnym świadku edytora formatek; nie usuwa kontroli actual data/conflict ani rewizji sesji. To nie chmurowa transakcja/CAS.

Dowody: `js/app/investor/session.js`, `js/app/ui/session-navigation.js`, `js/app/project/project-bridge.js`, `js/app/project/project-domain-operations.js`, `js/app/quote/quote-snapshot-store.js`, `js/app/quote/quote-snapshot-scope.js`, `js/app/quote/quote-offer-store.js`, `js/app/investor/project-autosave.js`, `js/tabs/material.js`.

## 7. Eksport użytkowy a obecny pełny backup

**Obecny backup** (`data-backup-snapshot.js`, `data-storage-keys.js`, `data-backup-export.js`) zbiera RAW localStorage według fc_* z wykluczeniami. Nie jest gotowym selektywnym eksporterem CLOUD-1. `makeExportPayload()` tylko opakowuje snapshot; nazwa „data-export” nie dowodzi domenowej allowlisty. Restore może usuwać brakujące klucze i wykonywać cleanup — **nie wolno użyć tego jako pilotażowego pobrania P**.

Wykluczone z obecnego snapshotu: magazyn backupów, cztery stałe kopie projektu/inwestorów, dynamiczne backupy slotów, cache planów v1/v2, lokalny klucz sesji i reload restore. sessionStorage nie jest enumerowany. Stan UI, wskaźniki i globalne decyzje słojów nadal mogą wejść do pełnego backupu. Pięć nieprefiksowanych legacy katalogów **nie jest objętych fc_* backupem**, mimo wartości ich danych.

**Ważna luka zakresu, bez zmiany działania:** fc_company_profile_v1 może zawierać transport.apiKey ORS, a obecny kolektor RAW i eksporter **nie filtrują tego pola**. Backupy już zapisane mogą zawierać kopię sekretu. Nie podano ani nie odczytano żadnej jego wartości. Sanitizer backupów odchudza dane/techniczne kopie; nie należy zakładać, że stanowi filtr sekretów. Pełnego lokalnego backupu nie wolno bez sprawdzenia umieszczać w Firestore, załączać publicznie ani używać jako pilot payloadu. Docelowe przechowywanie kluczy usług zewnętrznych wymaga osobnej decyzji; niczego tu nie migrujemy.

**Planowana granica CLOUD-1B (propozycja do potwierdzenia kontraktem):** selektywna allowlista I/P, kontrola aktywnego właściciela, potwierdzonego źródła i zakończonej sesji, brak pendingDomainOperation/niepotwierdzonej rewizji; wykluczenie globalnych kluczy, sekretów, cache, sesji, kopii i historii. Nie wystarczy wyeksportować całej tablicy fc_projects_v1/fc_investors_v1. Pola inwestora, statusy i odsyłacze do niewyeksportowanych ofert wymagają jawnego kontraktu zamiast przypadkowej częściowej rekonstrukcji. Nie wdrożono eksportera w CLOUD-1A.

Retencja i awaryjne odchudzanie lokalnych backupów pozostają bez zmian. Ich optymalizacja jest odłożona do czasu po migracji.

## 8. Osobno: przypadki nierozstrzygnięte i ryzyka

**Pięć pozycji DO WYJAŚNIENIA:** cztery magazyny z nierozstrzygniętą własnością/interpretacją produkcyjną — fc_edge_v1, fc_material_part_options_v1, fc_rozrys_grain_state_v1, fc_rozrys_overrides_v1. Pierwsze trzy zawierają/obsługują decyzje produkcyjne; czwarty nie ma znalezionego konsumenta. Nie wolno ich kasować, przypisywać wybranemu P ani traktować wszystkich jako cache. Nowych użytkowych PCV ta niepewność nie dotyczy — są w P. Piątą pozycją jest fc_quote_offer_drafts_v1: właściciel projektu występuje w modelu, ale findIndex ma fallback po investorId, wymagający rozstrzygnięcia przed przyszłą migracją draftów. To nie dotyczy zamrożonej historii ofert i nie wchodzi do pilotażu.

Dalsze decyzje wymagane przed odpowiednim etapem:

1. Pełny tekst zatwierdzonego kontraktu CLOUD-1 i dokładne definicje CLOUD-1B/2A/2B/2C (nie znalezione w repo).
2. Uwierzytelnienie/identyfikacja właściciela chmury i reguły dostępu, bez samodzielnego wyboru metody loginu.
3. Format/allowlista eksportu I/P, zachowanie ID, statusów i referencji do wyłączonych historii oraz kontrola zgodności katalogowych zależności na docelowym urządzeniu.
4. Finalne dokumenty/podkolekcje Firestore, limit rozmiaru i wersjonowanie. Propozycja użytkownik → inwestor/projekt nie jest decyzją wdrożeniową.
5. Własność słojów/rotacji (Issue #47 i otwarte ograniczenia D1–D6), historyczna zawartość dormant overrides; nie blokuje dokumentacyjnego rejestru ani wąskiego testowego eksportu bez tych danych, ale uniemożliwia deklarację pełnego transferu produkcji.
6. Osobna ochrona sekretów i zabezpieczenie historycznych globalnych aliasów poza fc_* przed szerszym eksportem globalnych danych.

Pozostałe zaobserwowane granice, **bez poprawek runtime**: magazyn płyt `saveAll()` i store zleceń nie mają tego samego kontraktu confirmed co projekt; read/write słojów ROZRYSU bywa best-effort. C3.1 nie oznacza blanket gwarancji wszystkich magazynów. localStorage nie ma atomowego CAS między kartami. To zadania do osobnej decyzji, nie powód do cichego rozszerzenia CLOUD-1A.

## 9. Dowód pokrycia audytu i weryfikacja

Lista poniżej obejmuje wszystkie 32 pliki poza test/tooling wykryte w audycie. Czytanie/writing wrappera z dowolnym kluczem jest rozstrzygnięte przez rejestr, stałe i call-site, nie przez sam scanner. Wartości to liczby referencji źródłowych (łącznie 135).

| Plik | Referencje |
|---|---:|
| `js/app/bootstrap/reload-restore.js` | 3 |
| `js/app/catalog/catalog-storage-policy.js` | 4 |
| `js/app/catalog/catalog-store.js` | 2 |
| `js/app/investor/investor-project-repository.js` | 3 |
| `js/app/investor/investors-local-repository.js` | 9 |
| `js/app/investor/investors-store.js` | 2 |
| `js/app/investor/session.js` | 25 |
| `js/app/material/magazyn.js` | 1 |
| `js/app/material/material-edge-store.js` | 4 |
| `js/app/material/material-part-options.js` | 12 |
| `js/app/project/project-bridge.js` | 1 |
| `js/app/project/project-domain-operations.js` | 3 |
| `js/app/project/project-store.js` | 4 |
| `js/app/quote/quote-snapshot-storage-maintenance.js` | 7 |
| `js/app/quote/quote-snapshot-store.js` | 2 |
| `js/app/rozrys/rozrys-cache.js` | 2 |
| `js/app/rozrys/rozrys-grain.js` | 2 |
| `js/app/rozrys/rozrys-prefs.js` | 2 |
| `js/app/settings/business-costs-store.js` | 1 |
| `js/app/settings/company-profile-store.js` | 1 |
| `js/app/settings/program-defaults-store.js` | 3 |
| `js/app/shared/data-backup-snapshot-apply.js` | 3 |
| `js/app/shared/data-backup-snapshot.js` | 1 |
| `js/app/shared/data-backup-storage.js` | 3 |
| `js/app/shared/data-storage-audit.js` | 4 |
| `js/app/shared/data-storage-keys.js` | 7 |
| `js/app/shared/data-storage-orphan-cleanup.js` | 1 |
| `js/app/shared/storage.js` | 9 |
| `js/app/ui/session-navigation.js` | 6 |
| `js/app/wycena/wycena-context-repair.js` | 4 |
| `js/app/wycena/wycena-diagnostics.js` | 3 |
| `js/boot.js` | 1 |

Powtórzenie audytu: `node tools/local-storage-source-audit.js`. Raport JSON można uzyskać przez `require('./tools/local-storage-source-audit').buildAudit(['js'])` — **nie** używać `--json` jako ścieżki root, bo CLI traktuje argumenty także jako roots. Kontrolę uzupełnić o LEGACY_KEYS, constants i rodziny invKey/backup regex. Żadne narzędzie tu nie odczytuje przeglądarki użytkownika.

Weryfikacja CLOUD-1A: **PRE-FLIGHT PASS** (142,769 s), składnia **524/524**, smoke **118/118**, APP **110/110**, load order **318**, dependency audit **394 domenowe JS / index 318 / dev_tests 346**, storage audit **339 / 41**. Kontrola kompletności potwierdziła 46 unikalnych nazw, pokrycie 41 produkcyjnych literałów fc_* i 5 legacy aliasów, trzy dynamiczne rodziny oraz istnienie wszystkich ścieżek dowodowych tabeli. `git diff --check`: **PASS**. Zmieniono tylko 5 Markdown; brak zmian JS/HTML/CSS/workflows/testów, danych i runtime. Pełny preflight obejmuje dotychczasowe regresje sesji, globalnych danych i kalkulacji 4/3/6; nie dodawano nowych testów ani nie osłabiano ich asercji.

## 10. Propozycja wpisu do istniejącego PROJECT_DECISIONS.md (do przeniesienia osobno)

> **2026-10-15 — CLOUD-1A, propozycja wpisu po akceptacji rejestru:** pilot obejmuje wyłącznie jednego wybranego testowego inwestora i jeden fizyczny projekt z pokojami, szafkami i projektowym PCV. fc_projects_v1 pozostaje jedynym autorytetem P. Globalne słoje, katalogi/cenniki, historia/drafty ofert, backupy, sekrety i stan techniczny są poza pilotem. Globalne dane zachowują ochronę i kompatybilność. CLOUD-1A jest dokumentacją, CLOUD-1B i dalsze etapy wymagają osobnej zgody. Nie wybrano metody logowania ani finalnego schematu Firestore. Bieżący stan po PR #46 opisują CURRENT_STATE.md i CLOUD_DATA_REGISTER.md; historyczne „DO WDROŻENIA” przy PCV i wspólnych Opcjach wymaga sprostowania w osobnym PR dokumentacyjnym.

To wyłącznie propozycja do PR #41/kanonicznego rejestru decyzji, **nie nowy konkurencyjny plik decyzji**. Ręczna akceptacja użytkownika obecnie na Androidzie; tablet/komputer pozostają docelowymi platformami, bez żądania ich ręcznego testu teraz. CLOUD-1A nie uruchamia synchronizacji, UI chmury ani testów na urządzeniach.

### Kontrolowany profil właścicielskiego projektu — 30.10.2026

Nowe zastosowanie istniejącego rejestru w emulatorach: `business-project-v1` przenosi cały wybrany rekord I/P i jednoznacznie przypisane zamrożone oferty, bez syntetycznych flag i bez odrzucania dozwolonych nieznanych pól. Geometria/PCV/relacje i zależności nadal podlegają istniejącym walidatorom; nieobsługiwana konstrukcja blokuje cały zależny projekt. Pięć nierozstrzygniętych RAW i Issue #47 pozostają bez zmiany własności; żadna migracja danych właściciela nie nastąpiła. Pełny kontrakt 14 domen i źródła z tabel powyżej pozostają jedynym rejestrem. [Zakres i dowody E2E](../../tools/reports/local-first-application-e2e-20261030.md); aktualny stan wykonania wyłącznie CURRENT_STATE.
