# LOCAL-FIRST SYNC — rozdzielenie od archiwum, 28.10.2026

## Wybór źródła przed operacją

[API, retencja i sesja](docs/contracts/ARCHIVE_RETENTION.md)

Kontrakt bezpieczeństwa ma pierwszeństwo przed opisem starego mechanizmu. W archiwum lokalnym sprawdź wersję i autorytet. W starszym formacie sprawdź zakres w [opisie odzyskiwania](docs/contracts/RESTORE.md).

- Klucze według data-storage-keys.js obejmują rozróżnienie magazynu kopii fc_data_backups_v1 i pamięci rozkroju fc_rozrys_plan_cache_v1. Nie włączaj rekursywnie magazynu jego własnych kopii.
- Przy odczycie katalogów sprawdź fc_hardware_technical_params_v1 i historyczne wadliwe wartości „[object Object]”. Wymagaj dowodu poprawności źródła przed zapisem.
- Dla historycznych kopii before-tests sprawdź osobną retencję formatu. Nie stosuj tych limitów do archiwum odtwarzanego według innej wersji.

Przed odtworzeniem sprawdź właściwy format i uprawnienia według [ochrony danych](docs/agents/DATA.md).

- [Granice odzyskiwania i zgodność danych](docs/contracts/BACKUP_BOUNDARIES.md)
- [Format, retencja, przywracanie i wymogi zmian](docs/contracts/RESTORE.md)

> **Kontrakt bezpieczeństwa danych, kopii i odzyskiwania.** Dawne opisy migracji E nie upoważniają do destrukcyjnego przełączenia. Bieżące blokery w [CURRENT_STATE.md](CURRENT_STATE.md).

Rozwój synchronizacji został wznowiony osobną zgodą właściciela. PR #83 STORAGE RECOVERY wydany; CI/Pages i działanie na Pixelu potwierdzone przez właściciela. Poniższe wpisy z 25.10 zachowują historyczne ograniczenia rzeczywistych migracji.

`meble-local-first-v1` jest oddzielną bazą modelu i outboxu. Nie czyta, nie zmienia i nie wykorzystuje `meble-business-backups-v1` ani `fc_data_backups_v1` jako kolejki. Nowa baza nie ma automatycznej retencji, resetu, usuwania jedynej kopii ani fallbacku do localStorage; quota/utrata bazy oznacza odmowę, a nie sukces. Zachowane RAW per operacja nie są niezależnym backupem. Czyszczenie danych przeglądarki może utracić dane IndexedDB; instanceId musi mieć zewnętrznego świadka przed produkcyjną migracją. Nie obiecujemy odzyskania bajtów z usuniętej jedynej bazy lub niedostępnego telefonu.

Właściciel potwierdził aktualną kompletną kopię danych; brak nowej przesłanki do powtarzania backupu/audytu. W tym pakiecie nie odczytywano danych firmy, nie wykonywano migracji ani nie zmieniano istniejących kopii. [Kontrole i granice](tools/reports/local-first-sync-20261028.md).

# ANDROID STORAGE RECOVERY — IndexedDB v1


**Korekta 25.10.2026:** eksport po ACTIVE obejmuje aktualne rekordy IDB (SHA/metadane oraz porównanie rewizji podczas weryfikacji). Diagnostyka zachowuje Kopiuj raport i ma przejście do Trybu ratunkowego. Panel ma teraz sekcję przygotowania E z dokładnym kluczem/hash, dowodem pliku i świadomym potwierdzeniem, ale **wykonanie E pozostaje BLOCKED** z powodu nieudowodnionej wyłączności starych writerów. Brak locków nie jest dowodem braku kart. UI nie wywołuje `activate` po samym checkboxie. W obecnej architekturze nie ma technicznego spisu/fence dla niekooperujących kart; cały cel nie uzyskał CODE_READY. Szczegóły w [raporcie korekty](tools/reports/android-storage-recovery-indexeddb-v1.md#korekta-przed-wydaniem--25102026).

**25.10.2026 — zatwierdzona implementacja, osobne zgody na wydanie i rzeczywiste dane telefonu. STORAGE RECOVERY / INDEXEDDB — PRIORYTET 1; CLOUD / FIREBASE LIVE / rozwój SYNCHRONIZACJI — WSTRZYMANE.** Starsze opisy poniżej zachowują historię; bieżące różnice określa ten kontrakt.

## Nowe archiwum i przerwane przygotowanie — 25.10.2026

**Nowa instalacja / brak starego archiwum:** pierwszy zapis przez FC.dataBackupStore inicjalizuje IDB, zamiast tworzyć fc_data_backups_v1. Brak źródła nie oznacza zgody na usunięcie czegokolwiek: wymagany jest także brak journalu i markera. Pusty journal `INITIALIZING`, z `origin:fresh`, pustym źródłem `[]`, SHA, zerem rekordów i rewizją powstaje w jednej strict transakcji IDB. Odczyt z nowego połączenia poprzedza mały, read-back sprawdzony marker routingu. Następna transakcja CAS ustawia ACTIVE; dopiero osobna transakcja zapisu rekordu może potwierdzić utworzenie pierwszego backupu. Każdy kolejny backup aktualizuje pojedyncze rekordy IDB, bez przepisywania dużego JSON w localStorage. Retencja pozostaje dotychczasowa.

Awaria przed zakończeniem pierwszej transakcji zostawia pustą bazę bez journalu; po journalu, przed ACTIVE — INITIALIZING; po ACTIVE, przed rekordem — pustą aktywną bazę. Nie ma częściowego backupu ani fałszywego sukcesu. Odczyty/otwarcie panelu nie wznawiają inicjalizacji. Ponowny jawny zapis backupu pod tym samym Web Lock może wznowić tylko pusty journal fresh. Nie przepisuje potwierdzonego, niezmienionego markera. Quota markera lub IDB odmawia zapisu bez legacy fallbacku, prób quota, czyszczenia czy zmiany projektu/sesji. Utrata bazy przy obecnym markerze, nieznany journal albo pojawiający się legacy writer = STOP, nigdy przyjęcie nowego pustego archiwum. Kopia ratunkowa może zabezpieczyć także INITIALIZING.

**Anulowanie COPIED:** jawny przycisk w Trybie ratunkowym wywołuje cancelCopy dla dokładnej rewizji i sourceHash. Pod tym samym lockiem sprawdzane są dostęp właściciela, oryginalne SHA/metadane/fragmenty RAW, poprawność i niezmienność aktualnego źródła oraz CAS journalu. Jedna transakcja zmienia wyłącznie COPIED → CANCELLED i zwiększa rewizję. Oryginalne records/sources pozostają nietknięte, także whitespace, nieznane pola i jednostki UTF-16. Obecny fc_data_backups_v1 pozostaje autorytetem, również jeśli starszy writer zdążył do niego dodać poprawne dane; anulowanie go nie cofa ani nie nadpisuje. Wykryta zmiana w trakcie sprawdzania, brak/uszkodzenie źródła, quota, nieaktualna decyzja, utrata Auth lub zajęty lock odmawiają. Nie oznacza to dowodu wyłączności niekooperujących starych kart.

Po CANCELLED zwykłe tworzenie backupów korzysta z dotychczasowego aktywnego źródła localStorage i zasad retencji; zapis ten nadal może odmówić z powodu realnej quota. IDB zachowuje stały historyczny dowód przygotowania, nie staje się drugim aktywnym autorytetem i nie jest usuwana. Pełny prywatny plik obejmuje aktualne lokalne archiwum oraz zachowane RAW IDB. Zmienione źródło nie nadpisuje starego dowodu podczas copy: dotychczasowa odmowa SOURCE_CHANGED pozostaje. Wybrano wymaganą ścieżkę bezstratnego anulowania, nie wymianę historycznego dowodu. SWITCH_PENDING oraz ACTIVE nie mogą być anulowane tą metodą. Historyczny etap E nadal STOP/BLOCKED bez technicznie udowodnionej wyłączności; nie ma automatycznego zwalniania starego klucza.


## Magazyn i jeden autorytet

Dedykowana biznesowa IndexedDB `meble-business-backups-v1`, version1: `records` (keyPath `id`), `sources` (keyPath `sha256`) i `control` (keyPath `key`, singleton `archive`). Nie jest bazą Auth/profilu. `records` zawiera oryginalny RAW pojedynczego elementu, SHA-256, ID i weryfikowane metadane grupy, przypięcia/safe-state i daty; `sources` zachowuje dokładny cały RAW wraz z białymi znakami i jednostkami UTF-16; `control` zawiera schema, phase, sourceHash, count, revision i po E hash zweryfikowanego pliku. Historyczna kopia źródłowa jest stała i nie rośnie z każdym nowym backupem. Nowe rekordy nie przepisują całego archiwum.

Historyczna ścieżka migracji: LEGACY (brak journalu) → COPIED (kopia potwierdzona, źródło zachowane, zwykłe writery zamrożone) → SWITCH_PENDING (trwała bariera etapu E) → ACTIVE (jedyny aktywny magazyn IDB). Każda mutacja używa Web Lock `meble-business-backups-v1`, strict transaction complete i read-back z nowego połączenia. Brak Locks/IDB/inwentaryzacji, quota, utrata Auth lub niezgodność = odmowa. Gdy brak rozpoznanej biznesowej bazy, odczyt nie tworzy jej ukradkiem. `onversionchange` zamyka połączenie; blocked upgrade = STOP.

Po E mały marker `meble_backup_archive_backend_v1` pozwala wykryć utratę bazy. Jest zapisywany i sprawdzany **przed** usunięciem starego klucza; quota markera nie uruchamia kasowania. ACTIVE + utracona IDB lub pojawiający się dawny klucz = STOP, bez fallbacku. Całkowite usunięcie obu magazynów przez przeglądarkę wymaga niezależnej kopii; IndexedDB nie daje gwarancji nieutracalności.

## Migracja A–E i awarie

A. Ścisły odczyt tablicy starego archiwum, unikalnych ID i rozpoznanych snapshotów (v1 lub znany legacy bez pola kind/version), typów metadanych i RAW string/null. Nieznany format/duplikat/uszkodzenie blokuje kopiowanie; RAW nadal może trafić do szyfrowanego eksportu bez normalizacji.

B. Prywatny plik ratunkowy bez tworzenia nowego backupu. Obejmuje wszystkie `fc_*` i pięć aliasów hardware z localStorage i sessionStorage, w tym archiwum, kopie techniczne, sesję, cache, historię/drafty, ustawienia i legacy; rozpoznaną biznesową IDB, znany RAM projektu/UI/dowodów sesji i kontrolki biznesowe bieżącego dokumentu. Nie obejmuje tokenów, baz Auth ani prawa dostępu, niedostępnego RAM innych kart lub niepotwierdzonych kopii w chmurze. Nieznana domena/klucz/baza, niepełny odczyt, zmiana danych lub utrata Auth = BLOCKED. Zakres manifestu jest `CURRENT_DOCUMENT_BUSINESS_RAW`, nie obietnica skopiowania całej sterty JS i innych kart. Dwa odczyty nie są transakcją między domenami i nie dowodzą braku ABA; na czas operacji potrzebna jest wyłączność innych writerów.

Plik szyfruje Web Crypto **AES-256-GCM**, losowy IV12 i salt16, **PBKDF2-SHA256 / 310000** iteracji; hasło minimum12 znaków, osobno bezpiecznie zachowane. Nie stosować krótkiego/ponownie używanego hasła. Zawartość kodowana UTF-16LE (także samotne surrogaty); SHA-256 UTF-16LE per RAW oraz manifestu zakresu i RAM/IDB; SHA-256 całego pobranego kontenera z dokładnych bajtów UTF-8/ASCII (ArrayBuffer, bez normalizacji BOM). Dane prywatne/ORS mogą być w środku: nie wysyłać do GitHuba/czatu/usługi. UI nie loguje wartości/wyjątków; raporty diagnostyczne nadal anonimowe. Utrata hasła uniemożliwia odszyfrowanie.

Właściciel ponownie wskazuje faktycznie pobrany plik w tej samej karcie. Aplikacja sprawdza dokładny hash pliku, odszyfrowanie, tag GCM, manifest, RAW i aktualne źródło, **bez importu**. Dowód pliku jest nietrwałą capability bieżącego dokumentu; po restarcie nie ufa się flagom/checkboxom. Przygotowuje się nowy kompletny plik i sprawdza go ponownie. Świadome zamknięcie innych kart i rozstrzygnięcie ich RAM nie jest zastępowane eksportem z 17.10.

C. Kopiowanie wszystkich rekordów i dokładnego RAW źródła w jednej transakcji IDB. Read-back po zamknięciu/otwarciu bazy potwierdza liczbę, metadane, SHA i oryginalne fragmenty RAW. Nie działa retencja ani sanitizer. Błąd/przerwanie transakcji pozostawia stary klucz; COPIED po restarcie nadal niczego nie usuwa.

D. Panel pokazuje stan IDB, źródła, niezależnego pliku, możliwy rozmiar tekstu do zwolnienia i blokady. Samo COPIED nie zwalnia localStorage. Rozmiary nie są dowodem limitu quota.

E. **Osobna późniejsza zgoda** dla `fc_data_backups_v1`, konkretnego SHA-256, przy aktualnym właścicielu, zgodnym źródle, zweryfikowanej IDB i niezależnym pliku, Web Lock i rozstrzygnięciu innych kart/starych wersji. Handler `backupArchive.activate(decision, receipt)` przygotowano i sprawdzamy syntetycznie, ale **panel pokazuje przygotowanie przełączenia, lecz odmawia wykonania bez technicznego dowodu wyłączności**. Wymaga przyszłego, osobno zatwierdzonego działania właściciela; nie wykonywać poleceń w konsoli. Stare karty sprzed nowego protokołu nie respektują Locks: jeśli nie można potwierdzić ich zamknięcia i zabezpieczenia pracy, E pozostaje BLOCKED.

Przerwanie E przed usunięciem: SWITCH_PENDING + stary RAW, writery odmawiają. Przerwanie po usunięciu, przed ACTIVE: SWITCH_PENDING + oryginał RAW w IDB + marker; nie tworzyć pustego legacy ani nie kończyć automatycznie. Świeży pełny plik może zabezpieczyć oryginał z IDB i bieżące pozostałe dane, a nowa decyzja/receipt pozwala wznowić E. Utrata lub korupcja IDB/źródła, niedostępny niezależny plik albo nierozstrzygnięty writer = STOP. Nie ma automatycznego rollbacku/migracji na starcie.
