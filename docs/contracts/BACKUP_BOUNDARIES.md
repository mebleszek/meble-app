# Granice odzyskiwania i zgodność danych

[Indeks tematu](../../BACKUP.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

# CLOUD-2B.4a — techniczny dowód profilu a kopia danych

## CLOUD-4.4 — kontrola posiadania rollbacku

`rollbackReadiness()` przyjmuje rzeczywisty prywatny Buffer i wykorzystuje istniejący `productionRollbackPlan()` do kontroli 635 B i SHA; sam hash, brak pliku lub template 755 B oznacza BLOCKED. Nie przechowuje źródła ani nie wykonuje rollbacku. Źródła nie udostępniono w tej próbie; pozytywnych testów prywatnych nie uznaje się za PASS. [Stan i procedura](../../tools/reports/cloud-4-4-gate2-technical-preparation.md). Backupy danych aplikacji pozostają bez zmian.

## CLOUD-4.3b — przyszły wierny rollback (2026-10-20)

Właściciel zatwierdził historyczny 635 B baseline WYŁĄCZNIE do przygotowania następnej bramki. Dokładne prywatne źródło Rules pozostaje poza GitHubem i backupem fc_*; plik z repo o rozmiarze 755 B nie jest bajtowo wiernym rollbackiem. Przed jakimkolwiek przyszłym wdrożeniem wymagana jest dostępna, prywatna i hash-zweryfikowana kopia 635 B; brak kopii = STOP. Zgoda na przygotowanie nie zatwierdza deployu ani rollbacku. [Raport](../../tools/reports/cloud-4-3b-gate1-closure.md).


## CLOUD-4.3a — prywatny punkt odniesienia Firestore Rules

Oryginalne 635 B źródła z REST dostarczonego przez właściciela są odrębnym
prywatnym artefaktem infrastruktury, poza standardowym backupem aplikacji.
Nie obejmuje to danych fc_*, profilu dostępu ani sesji. Repo publikuje tylko
metadane/SHA i nieaktywny plan; nie publikuje oryginalnego produkcyjnego źródła.
Plik `cloud42-rules-rollback.json` nadal wskazuje template 755 B i NIE jest
bajtowo wiernym rollbackiem do produkcji 635 B. Prywatny plik należy zachować
niezmieniony i sprawdzić ponownie przed przyszłą operacją. Brak artefaktu = STOP.
[Źródło decyzji, tożsamość i ograniczenia](../../tools/reports/cloud-4-3a-production-rules-baseline.md).

## 2026-10-19 — odzyskiwanie istniejących intencji statusu

`meta.pendingDomainOperation` pozostaje w kanonicznym rekordzie `fc_projects_v1` i nadal trafia
do istniejącego backupu. Format v1 oraz klucze, retencja, eksport/import i restore pozostają bez zmian.
Odzyskiwanie nie usuwa intencji bez świeżego potwierdzenia celów; brak dwóch opcjonalnych pól
lustra jest porównywany wyłącznie z kontraktowymi wartościami domyślnymi (`''` i `false`).
Nie jest to migracja danych ani procedura ręcznego czyszczenia blokady.
[Zakres i dowody](../../tools/reports/offer-status-recovery-lifecycle.md).


Rozszerzony pakiet przechowuje rozstrzygający, techniczny rekord dostępu w IndexedDB `meble-access-profile-v1` / `ownership` / `owner`. Nie zawiera projektu ani kopii katalogów: tylko wersję, UID, stan pending/active i identyfikator próby. Standardowy eksport danych **nie obejmuje tej bazy**, tak samo jak nie przenosi sesji Firebase lub uprawnień. Nie dołączać jej do selektywnego pilota chmurowego jako źródła biznesowego.

Oryginalny v2 w localStorage pozostaje niezmieniony podczas bezpiecznego potwierdzenia tego samego właściciela. Nowe odnośniki v3 wymagają aktywnego rekordu IndexedDB; nie odtwarzać ich ręcznie jako sposobu nadania dostępu. Brak/uszkodzenie koordynacji blokuje wejście zamiast resetowania danych. Cofnięcie wydania musi zachować moduł obsługujący ten dowód albo pozostawić bramkę zamkniętą — stare logowanie nie powinno omijać nierozstrzygniętej rezerwacji. Nie usuwać bazy lub znaczników jako obejścia.

Nie zmieniono formatu, retencji, kolektora, restore ani żadnego istniejącego backupu. Poniższa historyczna tabela nadal opisuje rzeczywiste wykluczenia eksportu; zgoda właściciela na kopię nie jest technicznym dowodem jej kompletności. [Kontrakt i testy](../../tools/reports/cloud-2b4a-technical-2c.md).

## CLOUD-2B.3 — dopuszczenie profilu: rzeczywiste granice kopii (2026-10-17)

Ten dopisek opisuje kod; **nie zmienia formatu eksportu, retencji ani mechanizmu backupu**. Checkbox na ekranie dopuszczenia jest oświadczeniem właściciela o kopii, nie technicznym potwierdzeniem jej zawartości, kompletności lub istnienia pliku.

Źródła: `dataSettingsBackupActions` → `dataBackupStore.exportCurrent()` → `dataBackupSnapshot.collectSnapshot()` → `dataBackupExport.makeExportPayload()` / `downloadJson()`. O zakresie decydują `dataStorageKeys.isAppDataKey()`, `SNAPSHOT_EXCLUDED_KEYS`, `VOLATILE_KEYS` i `isProjectSlotBackupKey()`.

| Dane | Standardowe „Eksportuj wszystkie dane” | Ryzyko / zabezpieczenie przed publikacją |
|---|---|---|
| Zapisane `fc_*` nieobjęte wykluczeniami | Tak, wartości RAW w `snapshot.keys` | Dotyczy m.in. projektów/inwestorów, globalnych cenników/stawek, katalogów, słowników/ustawień, zamienników w katalogach, magazynu `fc_sheets_v1`, historii i draftów ofert, PCV w projekcie, legacy PCV i globalnych słojów/rotacji. Sprawdzić obecność potrzebnych kluczy i treści w pobranym pliku; nie zakładać jej na podstawie samej nazwy przycisku. |
| `hardwareSettings`, `hardwareCategories`, `hardwareSuppliers`, `hardwareTechnicalParams`, `hardwareTypes` | **Nie** — brak prefiksu `fc_` | Mogą zawierać wartościowe historyczne globalne dane. Nie zakładać identyczności z kanonicznymi `fc_hardware_*` ani samoczynnego ich przeniesienia. Pozostają tylko w profilu, o ile nie ma osobnej zweryfikowanej kopii. |
| `fc_data_backups_v1` | **Nie** | Historyczne backupy mogą zawierać jedyne starsze stany danych. Istniejący przycisk „Eksportuj” przy konkretnym backupie pozwala pobrać go osobno (`dataBackupStore.exportBackup`), bez „Przywróć”. Nie obiecywać pełnego RAW archiwum na podstawie takiego pojedynczego pliku. |
| `fc_project_backup_v1`, `fc_project_backup_meta_v1`, `fc_investors_backup_v1`, `fc_investors_backup_meta_v1`, `fc_project_inv_*_backup_v1`, `fc_project_inv_*_backup_meta_v1` | **Nie** | Kopie ratunkowe i metadane — nie bieżący autorytet, lecz potencjalnie istotne do odzyskania danych. Nie kasować. Wymagają osobnej kopii, jeśli mają być zabezpieczone poza przeglądarką. |
| `fc_edit_session_v1` | **Nie** | Trwały snapshot, oryginalny stan rollbacku i stan niezakończonej edycji. Sam eksport bieżącego projektu nie zabezpiecza sesji. Dopuszczenie zachowuje go bez zmian. |
| Całe sessionStorage (w tym właściwy `fc_reload_restore_v1`) oraz zmiany tylko w RAM | **Nie** | Kolektor odczytuje tylko localStorage. RAM nie jest trwałą kopią; przed publikacją świadomie zakończyć edycję potwierdzonym Zapisz/Anuluj, jeśli jest to bezpieczne. Bez automatycznego Cancel lub wymuszonego odświeżenia. |
| `fc_rozrys_plan_cache_v1`, `fc_rozrys_plan_cache_v2` | **Nie** | Legacy/odtwarzalny cache, nie źródło projektu. Nie mylić z zawierającymi decyzje `fc_rozrys_grain_state_v1` / `fc_rozrys_overrides_v1`, które nie są wykluczone. |
| Dowód i blokada `meble_access_profile_*`, Firebase SDK persistence / tokeny | **Nie** | Celowo nie są przenoszone jako biznesowy backup lub uprawnienie. Nowe uruchomienie wymaga prawdziwej autoryzacji; nie kopiować tokenów i nie usuwać blokady, aby obejść zgodę. |

**Dodatkowa luka kompletności obecnego eksportera:** `listStorageKeys()` przechwytuje błąd enumeracji, a `collectSnapshot()` przechwytuje błędy poszczególnych odczytów. Może powstać częściowy plik bez jawnej odmowy. W tej korekcie nie zmieniono kolektora; oddzielna diagnostyka poza repozytorium odtwarza pominięcie jednego katalogu przy błędzie odczytu. Nie jest to obowiązkowy PASS wymagający zachowania błędu. Poprawny JSON i checkbox nie dowodzą zgodności kopii ze źródłem.

**Warunek publikacji:** prywatny plik poza pamięcią witryny, porównanie zakresu i RAW wymaganych danych ze źródłem, a dla istotnych pominięć dodatkowe zabezpieczenie. Jeżeli kompletność nie jest potwierdzona albo wartościowa pominięta domena nie ma kopii, **publikacja pozostaje wstrzymana**. Nie odczytano rzeczywistych danych właściciela i nie stwierdzono, czy takie domeny u niego występują. Pełny backup może zawierać sekret ORS w `fc_company_profile_v1.transport.apiKey` i prywatne dane — nie uploadować go do Firebase/GitHuba/czatu.

**Minimalna propozycja osobno do zatwierdzenia (nie zaimplementowano):** jednorazowa prywatna kopia ratunkowa RAW `fc_*` oraz pięciu aliasów z localStorage i sessionStorage, również archiwum backupów/kopii ratunkowych i sesji. Bez normalizacji, importu, zapisów źródła, tokenów Auth lub dowodów dostępu. Ścisły odczyt z odmową przy każdym błędzie, jawny wykaz kluczy/rozmiarów, integralność pliku, końcowe sprawdzenie niezmienności i weryfikacja ponownie odczytanego pobranego pliku. To odrębny kontrakt kopii ratunkowej, nie cicha zmiana obecnego formatu backupu ani workflow chmurowy. Nie odzyska zmian istniejących wyłącznie w RAM. Nie dodano teraz nowego eksportera/kontrolki i nie uruchomiono biznesu przed zgodą.

---

# Dopisek CLOUD-1A — 2026-10-15, bez zmian mechanizmu

Aktualna mapa wszystkich magazynów, ich właścicieli i granic migracji: [CLOUD_DATA_REGISTER.md](../../CLOUD_DATA_REGISTER.md). Pełny lokalny backup opisany poniżej **nie jest** selektywnym eksportem pilotażu CLOUD-1 (jeden testowy I/P).

- Obecny RAW collector nie usuwa `fc_company_profile_v1.transport.apiKey` ORS; kopia tego sekretu może też znajdować się w starszych backupach. Nie publikować/uploadować pełnego backupu jako pilotażu. W tym zadaniu nie czytano wartości i nie zmieniono filtrowania.
- Pięć aliasów `hardwareSuppliers`, `hardwareSettings`, `hardwareCategories`, `hardwareTypes`, `hardwareTechnicalParams` nie zaczyna się od fc_ i nie jest objętych obecnym snapshotem fc_*. Nadal są chronionymi globalnymi danymi; główny klucz ma pierwszeństwo, a usunięcie aliasu wymaga potwierdzonego zapisu głównego według istniejącej polityki katalogu.
- `fc_material_part_options_v1` i `fc_rozrys_grain_state_v1` zawierają realne decyzje produkcyjne; etykieta technical nie daje zgody na czyszczenie. Projektowe PCV znajduje się już wewnątrz fc_projects_v1, a dawne fc_edge_v1 nie jest automatycznie importowane.
- `fc_projects_v1` jest kanoniczny; fc_project_v1 i sloty per inwestor są historyczne, a nie równorzędne źródła bieżącego projektu. Starsze wpisy poniżej zachowano jako historię.
- Retencja i awaryjna kompaktacja quota pozostają bez zmian. Ich optymalizacja jest odłożona do czasu po migracji. Export/restore pełnego backupu nie może zastąpić przyszłego kontrolowanego eksportu/pobrania I/P.

---

## 2026-06-11 — Transport: scalanie ceny startowej i osobny total WYCENY

- Nie dodano nowego klucza backupu ani nowego magazynu danych.
- Cena transportu nadal jest częścią istniejącego cennika `fc_quote_rates_v1` / legacy `fc_services_v1`, więc trafia do backupu razem ze stawkami wyceny.
- Jeżeli użytkownik ma zdublowaną pozycję **Transport do klienta**, konsolidacja przy starcie katalogu przenosi cenę użytkownika na kanoniczne `transport_distance_km` zamiast wymagać resetu danych.
- Snapshot oferty może mieć nowy mały total `totals.transport` i sekcję rejestru `transport`; to jest rozdzielenie istniejącej linii transportowej w WYCENIE, nie osobny storage.

## 2026-06-10 — Backup: osobne automaty AGD

- Zmiana nie dodaje nowego magazynu backupu.
- Nowe automaty AGD są pozycjami istniejącego cennika robocizny `quoteRates`, więc mieszczą się w dotychczasowym zakresie backupu katalogów/cenników.
- Źródła `appliance.<typ>.count` są definicjami systemowymi w kodzie, nie osobnym zapisem użytkownika.


## 2026-06-10 — Robocizna: podgląd reguły i warunki zastosowania

- Podgląd działania reguły robocizny nie dodaje żadnych nowych danych do backupu.
- Warunki `conditions[]` nadal są częścią istniejącego cennika robocizny i backupują się razem z katalogiem/stawkami.
- Nie dodano nowego klucza `localStorage`.

## 2026-06-10 — WYCENA: strukturalne pola robocizny w audycie

- Nie dodano nowego klucza `localStorage`.
- Lekkie snapshoty ofert zachowują dodatkowe małe pola robocizny (`hours`, `hourlyRate`, `baseHours`, `multiplier`, `volumeM3`, `sourceRole`, `sourceKind`), żeby modal audytu mógł pokazywać czynności jedno pod drugim bez parsowania długich opisów tekstowych.
- Zmiana nie zmienia zakresu backupu; dane są nadal częścią istniejących snapshotów ofert i rejestru wyliczeń.

## 2026-06-10 — Szuflady/prowadnice jako jawne wymagania

- Nie dodano nowego klucza `localStorage` ani nowego magazynu backupu.
- `drawerRequirements`, jeżeli wystąpią w przyszłym kreatorze korpusów, są częścią rekordu szafki w projekcie i trafiają do backupu razem z projektem.
- Legacy pola `drawerCount`, `drawers` i ukryte `innerDrawerCount` bez realnego wariantu nie są już traktowane jako źródło prawdy do WYCENY.
- Świeże drafty i zapis szafki czyszczą śmieci szufladowe, zamiast utrzymywać zgodność z dawnymi testowymi danymi.

## 2026-06-10 — WYCENA: martwa sesja edycji i fingerprint snapshotu

- `fc_edit_session_v1` nadal jest kluczem lotnym/sesyjnym i nie wchodzi do backupu.
- Przed zapisem historii WYCENY program może usunąć tylko martwą sesję edycji z zakładki WYCENA: aktywną, ale bez trybu, bez pokoju i bez otwartego modala/dialogu. Nie dotyczy to realnej edycji szafki/inwestora.
- `meta.quoteFingerprint` w snapshotach ofert jest teraz kompaktowym odciskiem `qfp2`, a nie pełnym JSON-em porównawczym. Zmiana zmniejsza rozmiar historii i nie dodaje nowego klucza backupu.


## 2026-06-10 — Awaryjne odchudzanie backupów przy zapisie historii WYCENY

- `quote-snapshot-storage-maintenance` może odchudzić `fc_data_backups_v1` tylko wtedy, gdy zapis historii WYCENY do `localStorage` nie mieści się w limicie.
- Najpierw usuwane są cache/klucze techniczne, potem nadmiar backupów testowych i starszych backupów aplikacji.
- Bieżące dane projektu, inwestorzy, katalogi i cenniki nie są czyszczone przez ten mechanizm.
- To jest lokalny bezpiecznik do czasu migracji chmurowej; docelowo historia ofert ma być osobną kolekcją/dokumentami, a backupy nie powinny blokować zapisu ofert.


## 2026-06-09 — Źródło ilości w cenniku robocizny v1

- Pole `quantitySource` jest częścią istniejących pozycji `quoteRates`, więc trafia do backupu razem z cennikiem robocizny.
- Nie dodano nowego klucza backupu ani osobnego magazynu faktów szafki.

# BACKUP — zakres, testy i zasady zmian

Ten plik jest obowiązkową mapą mechanizmu backupu danych w meble-app. Czytać go przed każdą zmianą, która dotyczy danych, storage, backupów, importu/eksportu, testów danych, katalogów/cenników, projektów, inwestorów albo przyszłej chmury.
