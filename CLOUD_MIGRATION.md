# CLOUD-1 — zatwierdzony cel chmury i granice pilotażu

**Najpierw odpowiednia bramka.** Dla zmian produkcyjnych ustal faktyczny stan z [CURRENT_STATE §3](CURRENT_STATE.md#local-first), aktualnym artefaktem oraz [ochroną danych](docs/agents/DATA.md). Aktywacja P0-B z 21.11.2026 zastępuje historyczne statusy braku aktywacji. Nie rozszerza uprawnień. Poniżej wejścia do kontraktów według ryzyka. Przy zmianie danych sprawdzaj również [rejestr](CLOUD_DATA_REGISTER.md).

- [Odporność, archiwum i bramki operacyjne](docs/contracts/CLOUD_RECOVERY.md)
- [Projekt, urządzenia, autorytet i offline](docs/contracts/CLOUD_LOCAL.md)
- [Trwałość, kompletność danych i kryteria odbioru](docs/contracts/CLOUD_RESILIENCE.md)
- [Granice przygotowania, Auth i techniczne etapy pilota](docs/contracts/CLOUD_PILOT.md)
- [Decyzje o dostępie, ograniczenia i uprawnienia](docs/contracts/CLOUD_GATES.md)
- [Źródła domenowe, WYCENA i zapis projektu](docs/contracts/CLOUD_DOMAINS.md)
- [Odczyt i zapis statusów, labor, oferty](docs/contracts/CLOUD_STATUS.md)
- [Historia ofert, snapshoty i ręczne czynności](docs/contracts/CLOUD_QUOTES.md)
- [Katalogi, import i ustalenia dostawców](docs/contracts/CLOUD_HARDWARE.md)
- [Zamienniki okuć, materiały i reguły danych](docs/contracts/CLOUD_REPLACEMENTS.md)

> **Obowiązujący kontrakt CLOUD, LOCAL-FIRST i offline.** Dawne CODE_READY / CI_PENDING były migawkami; aktualne PR, bramki i dowody są w [CURRENT_STATE.md](CURRENT_STATE.md). Wydanie kodu nie uruchamia synchronizacji ani LIVE.

## Produkcyjny startup i bezstratny cutover — kontrakt 01.11.2026

Ten sam LOCAL-FIRST uzyskuje osobną, trwałą decyzję `MEBLE_APPLICATION_DEPLOYMENT_V1`: Ed25519 wiąże owner UID, projekt `mebleszek-meble-app`, bazę `(default)`, origin Pages, identyfikator aktywacji, `business-project-v1`, 14 domen, zgodę na migrację/zachowanie źródła i SHA kandydujących Rules. Publiczny slot `application-release.js` pozostaje **pusty**. `tools/application-release-package.js` jedynie sprawdza i pakuje dostarczony publiczny podpis; nie podpisuje, nie publikuje i nie wykonuje GET. Zaufanie do fingerprintu trzeba ustanowić niezależnie. Dotychczasowy krótki permit i odmowa `executeProduction()` pozostają bez zmian.

Codzienny dostęp wykorzystuje rzeczywiste Google Auth i read-only serwerowe `syncAccess/{UID}`, zgodne z administracyjnym `syncConfig/owner`. Krótka odnawiana lease to potwierdzenie aktualnych uprawnień, nie kolejna zgoda administracyjna; offline nie daje prawa do Firestore. Odwołanie grantu blokuje chmurę, zachowując lokalne dane/outbox. Reguły kandydujące `tools/firebase-pilot/application-owner.rules` są deterministyczną kompozycją istniejących walidatorów/CAS; nie zostały wdrożone. Klient nie nadaje ani nie zmienia grantów.

Przed modułami biznesowymi rzeczywisty Service Worker protokołu 2 i Web Lock potwierdzają pojedynczego klienta. Trwały techniczny fence IDB odmawia ładowania kolejnych niezgodnych klientów/skryptów; przenosi własność wyłącznie dla nawigacji właściciela lub po potwierdzonej nieobecności poprzedniego klienta. Nie używa timeout takeover i nie zastępuje epoki edytora projektu. Stary worker bez protokołu oznacza STOP i istniejącą bezpieczną aktualizację po zamknięciu kart, bez wymuszenia reload/skipWaiting. Warunkowe `clients.claim()` dotyczy tylko dowiedzionego samotnego klienta powłoki po trwałym fence, bez wymiany jego dokumentu.

Oryginalne bajty objętych kluczy localStorage pozostają nietknięte; ich kopia/hash/activationId oraz obraz są zatwierdzane atomowo w oddzielnej IDB. Brak potwierdzenia transakcji nie jest sukcesem. Odzyskanie brakującego potwierdzenia cutover wymaga istniejącego zgodnego bindingu, pełnego źródła i obrazu — nie pustej bazy ani regeneracji danych. Każdy dalszy zapis sprawdza fence i niezmienność źródła. Zweryfikowana projekcja aktualizuje także rzeczywisty cache katalogów dopiero po zatwierdzeniu. Nowy pusty odbiorca pobiera istniejącą rewizję i nie publikuje pustych/fabrycznych katalogów na serwerze. Różne niepuste źródła oznaczają jawny konflikt, bez automatycznego scalania.

Bez osobnej zgody nie wykonuje się migracji właściciela, produkcyjnego READ/WRITE ani wdrożenia Rules. Dokładne przygotowane artefakty, testy i kolejność aktywacji: [istniejący raport E2E](tools/reports/local-first-application-e2e-20261030.md#produkcyjna-synchronizacja--pakiet-01112026). Starsze zdania o brakującym kodzie produkcyjnego cutover poniżej opisują historyczne granice wcześniejszych pakietów; aktualne wykonanie wyłącznie CURRENT_STATE. Nie jest to upoważnienie do LIVE.

## Zaufane urządzenia / sesja tymczasowa — pakiet 28.10.2026

Na bazie `951005296780f2b4887ab39b3c065a0beb247c48` przygotowano oddzielny lokalny dostęp, Google Auth i krótkie uprawnienie Firebase. Właściciel zatwierdził checkbox po logowaniu w górnym pasku obok Wyloguj. Zaufanie można świadomie ustanowić na telefonie, tablecie lub laptopie; wymaga ono dowodu WebCrypto/IDB i kompletnej powłoki offline. Niezaznaczona opcja oznacza na każdym urządzeniu sesję tymczasową tylko w pamięci dokumentu, z blokadą po 5 minutach bezczynności. Zmiana nie włącza synchronizacji, nie migruje danych ani nie zmienia PR #84. PR #84 jest scalony w powyższym main; wcześniejsze opisy jego CI_PENDING poniżej są historyczne.

**CODE_READY / CI_PENDING / PHONE_PENDING / RELEASE_BLOCKED / LIVE_BLOCKED.** Nowa macierz Chromium/IDB/offline i SDK/Rules wymaga CI, lokalnie natywny browser jest BLOCKED (`listen EPERM`). [Model, ograniczenia, rzeczywiste kontrole i wymagane dowody](tools/reports/trusted-phone-desktop-offline-auth.md). Nie odświeżać aktywnej karty z niezabezpieczonym RAM.

## LOCAL-FIRST SYNC — wykonany izolowany zakres, 28.10.2026

Decyzja właściciela wznawia implementację synchronizacji; wcześniejsze wstrzymanie STORAGE RECOVERY jest historyczne. CLOUD-SYNC-1 (PR #78) oraz CLOUD-4.6E (PR #77) są wydane; STORAGE RECOVERY (PR #83) ma potwierdzenie CI/Pages i Pixela. Nie przenosimy tych PASS na nowy pakiet.

Nowe moduły `sync/local-first-*.mjs` składają istniejące kontrakty i transporty. Oddzielna IndexedDB `meble-local-first-v1` (w testach `meble-lf-test-*`) ma `control`, `replicas`, `outbox`, `protected`. Atomowy model + lokalna rewizja + operacja, strict durability i transaction complete, zewnętrznie zachowany instanceId, lokalny CAS, zachowane kopie RAW per operacja, brak czyszczenia/fallbacku. Utrata bazy lub bindingu oznacza odmowę. Archiwum `meble-business-backups-v1` nie jest kolejką.

Publikacja używa pełnego bundle 14 domen, oryginalnych immutable records/revisions i manifestu CAS CLOUD-3. Projekt używa oryginalnego formatu CLOUD-2B w odrębnej przestrzeni `localFirstProjects`, przypina kompletną zweryfikowaną rewizję katalogów, chroni epokę edytora przez CAS i kandydujące Rules. Brak dzielenia własności po pokojach, timeout takeover lub automatycznego rozstrzygnięcia konfliktu. Lokalna wersja dirty i wszystkie nierozstrzygnięte operacje blokują odbiór/przekazanie. Po inflight/uncertain działa wyłącznie niezależny odczyt; brak potwierdzenia nie zwalnia operacji do ponownego WRITE.

Koordynator reaguje na online i powiadomienie Firestore; samo powiadomienie nie potwierdza danych. Odbiór zawsze waliduje pełne dane/hash/referencje i lokalny CAS. Po inicjalizacji izolowanego środowiska działa automatycznie bez przycisku; nie ma importu w aplikacji, produkcyjnego startu, migracji localStorage ani zmiany Zapisz/Anuluj.

`sync/firebase-activation.mjs` może związać istniejące, niezależne produkcyjne sesje Web SDK wyłącznie po weryfikacji podpisanej decyzji dla artefaktu, UID, profilu, baseline i zgód migracja/Rules oraz odczytowym sprawdzeniu oficjalnego release/source/release. Nie loguje się, nie pobiera tokenów i nie korzysta z ADC. W tym zadaniu nie wywołano tej ścieżki rzeczywiście. Prywatna decyzja ma krótki termin, nie stanowi wdrożenia stałej automatyki aplikacji.

**Granica realnych projektów:** CLOUD-1B ma obecnie zamknięty profil syntetyczny. Nie dodajemy flag testData do firmowych danych. Historia/drafty, edge, material part options, globalne słoje/rotacja i rozrys overrides pozostają jawnie blokowane oraz zachowane lokalnie. Przygotowany protokół projektu można testować na rzeczywistych emulatorach, ale jego produkcyjne połączenie wymaga zatwierdzonego profilu realnych danych, rozstrzygnięcia własności i dowodu migracji. Przynależność deviceId w obecnym kandydacie jest kooperacyjna pod wspólnym UID, nie sprzętowym poświadczeniem urządzenia.

[Raport API, wszystkie kontrole i warunki aktywacji](tools/reports/local-first-sync-20261028.md). **CODE_READY / CI_PENDING / RELEASE_BLOCKED / LIVE_BLOCKED.** Pozostałe historyczne sekcje nie upoważniają do uruchomienia migracji/LIVE.

## Założenia projektu z pierwszego planu — plan przygotowania meble-app pod chmurę

Ten plik jest stałym punktem odniesienia dla zmian dotyczących danych. `DEV.md` trzyma ogólne zasady pracy, a ten plik trzyma zasady migracji danych, localStorage, backupów i przyszłej synchronizacji.

## Cel

Przygotować aplikację tak, żeby obecny tryb lokalny działał dalej, ale żeby dane można było później przenieść do chmury bez przepisywania całego programu.

> **Sprostowanie 2026-10-15:** poniższa preferencja dostawcy jest historyczna. Obowiązuje porównanie Firebase/Firestore, Supabase i Cloudflare w CLOUD-2A; dostawcy jeszcze nie wybrano.

Docelowy kierunek techniczny: Google/Firebase, najpewniej Firebase Authentication + Cloud Firestore. To nie oznacza natychmiastowego wdrożenia chmury. Najpierw porządkujemy model danych, repozytoria i granice odpowiedzialności.

## Obowiązkowa checklista przy każdej zmianie danych

Przed wydaniem paczki, która tworzy albo mocno zmienia zapis/odczyt danych, sprawdzić:

1. Czy nie powstał nowy bezpośredni zapis do `localStorage` rozsiany po UI albo module domenowym.
2. Czy zapis idzie przez istniejący store/repository/helper albo czy zmiana przynajmniej przesuwa kod w stronę takiej granicy.
3. Czy dane użytkownika są oddzielone od cache, stanu UI i danych technicznych.
4. Czy nie powielamy tego samego inwestora/projektu/szafek w kilku trwałych miejscach bez jasnej potrzeby.
5. Czy rekordy mają stabilne ID, które nadają się później do dokumentów Firestore.
6. Czy model da się mapować na kolekcje/dokumenty, a nie tylko na jeden wielki JSON.
7. Czy import/export/backup jasno obejmują dane użytkownika, a nie przypadkowy cache albo robocze kopie.
8. Czy testy danych nadal oznaczają dane testowe przez `__test:true` i `__testRunId`.
9. Czy zmiana nie utrudnia późniejszej synchronizacji między telefonem, tabletem i komputerem.
10. Czy ewentualny większy problem migracyjny został wpisany tutaj albo zgłoszony użytkownikowi jako osobny etap.

Małe lokalne poprawki cloud-ready robić od razu, jeśli nie zmieniają UI ani zachowania biznesowego. Większe zmiany między domenami zgłaszać jako osobny etap, nie robić ukrytego refaktoru.



## Hardware missing supplier duplicate fix v1 — 2026-05-13

- Import `Ceny_dostawcow` pozostaje w istniejącym boundary import/export i store katalogu; nie dodano nowych kluczy `localStorage`.
- Poprawiono dopasowanie ceny do istniejącego okucia po `producent + symbol`, gdy to samo okucie występuje równocześnie w aktualnym katalogu i w arkuszu `Okucia` z eksportu.
- Brakujący albo nierozpoznany dostawca nie jest zapisywany automatycznie i nie tworzy nowego dostawcy. Wiersz trafia do resolvera wyboru z kontrolowanej listy dostawców albo jest świadomie pomijany.
- Zmiana jest zgodna z przyszłą chmurą: cena dostawcy pozostaje powiązana z istniejącym okuciem i istniejącym dostawcą, bez tworzenia śmieciowych rekordów z literówek lub błędnych komórek XLSX.


## Hardware catalog UX v1 — 2026-05-10

- Status ceny w katalogu okuć jest obecnie wyliczany wyłącznie w UI na podstawie istniejących pól: cena, źródło ceny i data ceny. Nie dodano nowego trwałego pola ani nowego klucza storage.
- Szybkie filtry `Do sprawdzenia cen`/`Brak ceny`/`Stara cena` są runtime UI i nie pogłębiają modelu danych. Jeśli później potrzebny będzie trwały workflow kontroli cen, zrobić to jako osobną zmianę modelu katalogu i przyszłej chmury.
- Import plików dostał lepszą diagnostykę Android/Google Sheets oraz fallback `FileReader`, ale zapis po imporcie nadal przechodzi przez `catalogStore` i wersjonowane klucze `fc_*`.


## Hardware bundle/import UX v1 — 2026-05-09

- Model okuć rozdziela jednostkę od złożoności pozycji: `kpl.` to komplet jako jednostka, a składany zestaw wynika z `bundleItems` / arkusza `Sklad_zestawow`.
- `para` nie jest docelową jednostką danych; legacy/importowane wartości `para` normalizować do `kpl.`, żeby późniejsza chmura nie miała dwóch znaczeń tego samego kompletu.
- Import XLSX nadal zapisuje przez `catalogStore` do wersjonowanych kluczy `fc_*`; nie dodano nowych luźnych kluczy localStorage.
- Tryb importu w UI jest wyborem przed zapisem, a nie osobną akcją zapisującą dane. To ogranicza przypadkowe zastąpienie katalogu przy przyszłej synchronizacji/chmurze.


## Hardware price sources, quote snapshot i zakupy — plan przyszły — 2026-05-10

- Docelowy model okuć nie powinien trzymać jednej płaskiej ceny jako jedynej prawdy. Pozycja katalogowa ma być produktem technicznym, a ceny u dostawców osobnymi rekordami powiązanymi z tym produktem.
- Przykładowe przyszłe kolekcje/namespace'y chmurowe: `hardwareItems`, `hardwareSupplierPrices`, `quoteHardwareSnapshots`, `projectHardwarePurchases`. Lokalny etap przejściowy musi nadal używać wersjonowanych kluczy `fc_*` i istniejącego store/repository boundary.
- `hardwareSupplierPrices` powinno trzymać m.in. dostawcę/źródło, cenę netto/brutto, VAT, rabat, datę ceny, status aktualności, notatkę i informację czy cena nadaje się do wyceny.
- WYCENA nie może zależeć od późniejszej aktualnej ceny w katalogu. Przy generowaniu oferty trzeba zapisać snapshot: okucie, ilość, cena użyta do wyceny, źródło ceny, data, narzut/cena dla klienta oraz ewentualny koszt planowany.
- Domyślna cena do oferty może wynikać z kolejności źródeł, np. lokalna hurtownia → Bivert → MAGO → ręcznie/do sprawdzenia. Ta reguła ma służyć wycenie, nie automatycznemu finalnemu zakupowi.
- Po akceptacji oferty ma powstawać lista zakupów jako osobny etap procesu: system może sugerować najtańsze lub logistycznie najrozsądniejsze źródło zakupu, ale użytkownik zatwierdza gdzie faktycznie kupuje i za ile.
- Raport rentowności ma rozdzielać: koszt przyjęty w ofercie, sugerowany koszt zakupu, rzeczywisty koszt zakupu i różnicę zakupową. Ta różnica nie powinna automatycznie zmieniać zaakceptowanej oferty klienta.
- Przy przyszłej chmurze trzeba zachować historię: zmiana cennika/dostawcy nie może przepisać historycznych ofert, list zakupów ani faktycznych kosztów projektu.


## 2026-06-13 — Zamrożony model oferty klienta a przyszła chmura

- `snapshot.clientOffer` jest świadomie zapisaną częścią historii oferty, a nie nowym bieżącym magazynem danych projektu.
- Model klienta jest budowany przy tworzeniu snapshotu WYCENY i zamraża dane potrzebne do podglądu/PDF: klienta, firmę, zakres, materiały opisowe, okucia, AGD, cenę końcową oraz warunki handlowe.
- Podgląd oferty nie powinien odczytywać aktualnego projektu ani aktualnego inwestora, jeśli pokazuje zapisaną ofertę. To chroni historię przed zmianą po późniejszych poprawkach projektu.
- W chmurze `clientOffer` powinien być polem dokumentu oferty/snapshotu, np. `users/{userId}/quotes/{quoteId}.clientOffer`, a nie osobną prawdą bieżącego projektu.
- PDF klienta w przyszłości ma renderować ten sam `clientOffer`, bez osobnego liczenia i bez ponownego pobierania bieżących danych projektu.

## Podział danych docelowo

### Dane użytkownika — docelowo do chmury

- inwestorzy,
- projekty,
- pomieszczenia,
- szafki i ich parametry,
- materiały, formatki, okleiny i ustawienia użyte w projekcie,
- wyceny, historia ofert i drafty ofert,
- zlecenia usługowe,
- cenniki materiałów, akcesoriów, usług i stawek wyceny,
- świadomie zapisane backupy/snapshoty, jeśli później zdecydujemy się na backupy chmurowe.

### Dane techniczne — lokalne albo pomocnicze

- stan UI,
- rozwinięcia accordionów,
- aktywna zakładka,
- cache ROZRYS,
- tymczasowe dane sesji edycji,
- techniczne flagi restore/reload,
- raporty diagnostyczne,
- dane testowe.

Dane techniczne nie powinny być mieszane z danymi użytkownika. Backup użytkownika nie powinien obejmować cache, tymczasowych sesji ani roboczych kopii awaryjnych.

## Obecne lokalne magazyny i kierunek migracji

### Inwestorzy

Obecnie: `fc_investors_v1` oraz mechanizmy recovery/removed IDs.

Kierunek: kolekcja `users/{userId}/investors/{investorId}`. Inwestor powinien mieć stabilne ID i podstawowe dane kontaktowe. Usunięcia/recovery trzeba docelowo rozwiązać przez status/soft delete albo osobną historię operacji.

### Projekty

Obecnie występują równolegle m.in. `fc_project_v1`, `fc_projects_v1` i sloty `fc_project_inv_*_v1`.

Kierunek: jedno kanoniczne repozytorium projektów. Docelowo `users/{userId}/projects/{projectId}` z powiązaniem do inwestora i pomieszczenia. Stare sloty per inwestor traktować jako dług migracyjny i nie dokładać nowych trwałych duplikatów bez wyraźnej potrzeby.

### Wyceny i oferty

Obecnie: snapshoty/drafty ofert oraz store wyceny.

Kierunek: oddzielić bieżący stan wyceny od historii zaakceptowanych/zapisanych ofert. Historia ofert może być osobną kolekcją, np. `users/{userId}/quotes/{quoteId}` albo podkolekcją projektu.

### Cenniki i katalogi

Obecnie: różne klucze katalogowe/cennikowe i część legacy.

Kierunek: repozytorium katalogów z wersjonowaniem albo jasnym podziałem na katalog użytkownika i wartości domyślne. Nie mieszać katalogów z konkretnymi projektami, poza snapshotem wartości użytych w ofercie/projekcie.

### ROZRYS

Dane wejściowe do ROZRYS mogą być użytkowe, ale wygenerowany cache planu jest techniczny.

Kierunek: w chmurze trzymać dane wejściowe i ewentualnie zapisany wynik tylko wtedy, gdy użytkownik świadomie go zapisuje. Cache generowany automatycznie zostaje lokalny.

### Backupy

Szczegółowy aktualny kontrakt lokalnego backupu jest w `BACKUP.md`. Przy każdej zmianie backupu, storage, eksportu/importu danych i testów bezpieczeństwa danych czytać `BACKUP.md` razem z tym plikiem.

Obecnie: `fc_data_backups_v1` w localStorage, z retencją programu i testów.

Kierunek: krótkoterminowo zostaje lokalnie. Później możliwy osobny mechanizm backupów chmurowych, ale nie przez wrzucanie całego localStorage jako jednego trwałego dokumentu bez kontroli rozmiaru i zakresu.

## Proponowane etapy migracji

### Etap 1 — audyt i granice danych

- wypisać wszystkie bezpośrednie użycia `localStorage`,
- oznaczyć je jako user/technical/cache/test,
- wskazać, które powinny przejść za repozytorium,
- nie zmieniać UI ani zachowania biznesowego.

### Etap 2 — lokalne repozytoria/adaptery

- wprowadzać cienkie repozytoria danych dla inwestorów, projektów, wycen, zleceń i katalogów,
- najpierw adapter nadal zapisuje do localStorage,
- UI i domeny nie powinny pisać bezpośrednio do localStorage.

### Etap 3 — model Firestore

- zaprojektować kolekcje i dokumenty,
- ustalić limity dokumentów i wielkości projektów,
- zdecydować, które dane są dokumentami, a które podkolekcjami,
- przygotować reguły bezpieczeństwa i logowanie.

### Etap 4 — ręczna synchronizacja/pilotaż (plan historyczny, zastąpiony)

**Sprostowanie 2026-10-15:** poniższe przyciski nie są zatwierdzonym UI. Dopuszczono wyłącznie techniczne wywołania wysłania/pobrania przez testy; docelowo obowiązuje automatyczna synchronizacja bez zmiany interfejsu. Stare punkty zachowano jako zapis poprzedniego planu.

- dodać logowanie,
- dodać ręczne `Wyślij do chmury` / `Pobierz z chmury`,
- nie robić od razu pełnej dwukierunkowej synchronizacji,
- dodać raport porównania lokalne vs chmura.

### Etap 5 — pełniejsza synchronizacja

- auto-save,
- offline cache,
- rozwiązywanie konfliktów,
- historia zmian,
- backup chmurowy.

## Zasady zakazane

- Nie dodawać nowego trwałego klucza `localStorage` bez sprawdzenia, czy nie powinien być częścią istniejącego store/repository.
- Nie wrzucać całego programu do jednego dokumentu chmury jako jeden JSON.
- Nie mieszać cache i danych użytkownika w jednym rekordzie bez wyraźnego powodu.
- Nie ukrywać dużej migracji danych w paczce, która miała być zwykłą poprawką UI.
- Nie tworzyć kolejnych trwałych kopii projektu tylko po to, żeby „na szybko” coś przywrócić.

## Przeniesione odnośniki

<a id="local-first"></a>

[local first](docs/archive/CURRENT_STATE_20261225.md#local-first)

<a id="kryteria-przyszłej-akceptacji"></a>
<a id="post-cloud-storage-resilience--wymaganie-z-24102026"></a>

[kryteria przyszłej akceptacji](docs/contracts/CLOUD_RESILIENCE.md#kryteria-przyszłej-akceptacji) · [post cloud storage resilience — wymaganie z 24102026](docs/contracts/CLOUD_RESILIENCE.md#post-cloud-storage-resilience--wymaganie-z-24102026)

<a id="cloud-1b--wymagania-bezpieczeństwa-do-przyszłej-implementacji"></a>

[cloud 1b — wymagania bezpieczeństwa do przyszłej implementacji](docs/contracts/CLOUD_GATES.md#cloud-1b--wymagania-bezpieczeństwa-do-przyszłej-implementacji)
