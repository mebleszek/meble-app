# Granice przygotowania, Auth i techniczne etapy pilota

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## CLOUD-4.4 — techniczny kontrakt nieaktywnej Bramki 2

`tools/firebase-pilot/cloud44-gate2.js` wykorzystuje dotychczasowe walidatory baseline i pakiet CLOUD-4.2. Historyczny STOP CLOUD-4.3a i późniejsza zgoda CLOUD-4.3b na przygotowanie są odrębne i niezmienione. Wykonawca produkcyjny zawsze odmawia; tylko demo/loopback dopuszcza próby operatora. Role writer/reader i termin klienta nie są serwerową separacją uprawnień ani TTL. CAS dokumentów grantu pozostaje transakcją Firestore, nie CAS publikacji Rules. [Dokładny kontrakt i bramki](../../tools/reports/cloud-4-4-gate2-technical-preparation.md). Bez nowych magazynów, transportu LIVE, migracji lub zmiany lokalnego autorytetu.

## 2026-10-20 — CLOUD-4.3b: zgoda wyłącznie na PRZYGOTOWANIE Bramki 2

Dwa oficjalne GET Firebase Rules HTTP 200 właściciela i niezależny przegląd prywatnego MHTML potwierdziły produkcyjny Auth-only ruleset 635 B/SHA-256 oraz zgodne metadane. Właściciel następnie wyraźnie zatwierdził ten historyczny baseline tylko do przygotowania Bramki 2. Historyczne cloud43a-production-baseline.json i runtime baselineApprovedForGate2:false pozostały nietknięte jako nieaktywna blokada wykonania; osobny cloud43b-preparation-approval.json rejestruje najnowszą decyzję bez uprawnień LIVE. Bez zmiany UI, autorytetu danych, Firebase Rules, grantów czy sync. [Raport](../../tools/reports/cloud-4-3b-gate1-closure.md).


## CLOUD-4.3a — jawne role artefaktów Rules (2026-10-20)

Rozdzielono historyczny produkcyjny baseline 635 B, repozytoryjny Auth-only 755 B
i minimalne Rules pilota. Dotychczasowe pliki Rules, konfiguracja rollbacku,
425 pinów, sesja/lease i writer/reader pozostają niezmienione.
`verifyDeployedRules('auth-only', ...)` odmawia jako niejednoznaczne. Jawny
`repository-auth-only-template` potwierdza tylko template; produkcyjny baseline
wymaga pełnych metadanych i bajtów. `rollbackRulesSha256` usunięto z proof na rzecz
oddzielnych `repositoryAuthOnlyTemplateSha256` i `productionAuthOnlyBaselineSha256`.
Nie jest to automatyczne zatwierdzenie nowego wzorca lub zaliczenie bramki.
[Kontrakt, konsumenty i rollback](../../tools/reports/cloud-4-3a-production-rules-baseline.md).

## CLOUD-4.3 — zgodność pakietu z aktualnym main (2026-10-20)

Istniejący pakiet CLOUD-4.2 pozostaje nazwany `cloud42-*` dla zgodności konsumentów.
Zmieniono jego bazę i dowód przeglądu źródeł, nie transport aplikacji ani modele.
Rejestr `cloud43-source-review.json` dokumentuje 35 zmienionych i 2 dodane źródła
względem wydania PR #63; kontrola obejmuje 425 pinów i wszystkie skrypty aplikacji.
Worker nadal tworzy wyłącznie syntetyczne dane w MemoryStorage; niezależny reader
zwraca model do odizolowanego RAM, bez importu do lokalnych projektów.
Termin zgody operatora <=15 minut nie jest serwerowym TTL grantu; niezbędny jest
zatwierdzony administracyjny STOP. [Bramki, ograniczenia i dowody](../../tools/reports/cloud-4-3-live-readiness-refresh.md).

## 2026-10-19 — lokalna intencja statusowa, bez zmiany autorytetu

Naprawa `offerStatus` na gałęzi `fix/offer-status-recovery-lifecycle` zachowuje kanoniczny
`fc_projects_v1` i stary format intencji v1. Nie dodaje magazynu, klucza, synchronizatora ani migracji.
Lustra pozostają projekcjami z kontrolą konfliktu; historia kalkulacji nie jest przeliczana.
Nie aktywuje CLOUD-4.2 lub Firebase LIVE. Zmienione SHA nieaktywnego pakietu operatorskiego
są wiązaniem nowych źródeł, nie zgodą na jego produkcyjne użycie.
[Dowody i testy](../../tools/reports/offer-status-recovery-lifecycle.md).


## Lokalny kontekst kalkulacji — 2026-10-19

`fc_projects_v1` pozostaje jedynym autorytetem projektu. Naprawa po PR #64 usuwa selekcję
według liczby szafek/pokojów i automatyczną naprawę danych z renderu WYCENY. Świadek rewizji,
właściciel i zakres unieważniają stary wynik po zmianie kontekstu; licznik istnieje tylko w RAM.
Nie powstał nowy store, klucz storage, trwała kopia ani migracja. Legacy i zaakceptowana historia
pozostają przy swoich ID. [Kontrakt i testy](../../tools/reports/project-context-coherence-fix.md).
Aktualizacja pinów nieaktywnego pakietu CLOUD-4.2 wymaga osobnej ponownej oceny przed LIVE;
nie zmienia transportu, Rules lub bramek zgody.

## Aktualizacja po PR #62 — CLOUD-4.1 scalone, CLOUD-4.2 w przygotowaniu

GitHub potwierdził merge PR #62 do main `d517d598917e5ccd6f1460950697c9ab27f1db1c`,
wydaniowe CI i Pages SUCCESS. CLOUD-4.1: 13/13 live-readiness, 10/10 prywatny pilot,
71/71 SDK, 3/3 startup, 38/38 Chromium, Preflight PASS, bez pominięć.
Starsze nagłówki o blokadzie poniżej są zapisem historycznym sprzed weryfikacji.
CLOUD-4.2 przygotowuje pakiet offline i próby emulatorowe przyszłego LIVE na osobnej
branży, bez produkcyjnych Rules, grantów, zapisów, odczytów ani zmiany UI/autorytetu.
[Artefakty, bramki zgody, procedura i statusy](../../tools/reports/cloud-4-2-live-pilot-preparation.md).
Aktualny wynik CLOUD-4.2 wymaga zakończonego CI tej gałęzi; nie jest odziedziczonym PASS.

## CLOUD-4.1 — techniczna gałąź prywatnego wykonania

Na bazie main `62f80433` przygotowano operatorski call-site w sprawdzonej kopii main-login budowanej wyłącznie w RAM. Korzysta z tej samej prywatnej sesji/lease i istniejących CLOUD-1B/2C/4, bez publicznych getterów, startupowej rejestracji i drugiego modelu danych. Jedna próba zapisu albo odczytu na uchwyt; odczyt na osobnym kliencie SDK, wyłącznie do RAM. Zwykły program, jego pliki startowe, lokalne dane, Rules i granty pozostają nietknięte.

**CLOUD-4.1 nie jest jeszcze w pełni zweryfikowane:** Preflight PASS, ale pobranie emulatora Firestore zablokowane w środowisku (403), więc nowych testów roundtrip/odmów nie uznano za PASS. [Raport i warunki wznowienia](../../tools/reports/cloud-4-1-private-pilot-execution.md). Wykonawca przyjmuje tylko loopback/demo; także lokalna konfiguracja live-auth jest odrzucana przed inicjalizacją. Techniczna gałąź nie daje zgody na usunięcie tej blokady, produkcyjne odczyty, zapisy, Rules lub granty. Nadal obowiązują osobne cztery zgody CLOUD-4 i jeden autorytet danych; operator nie jest docelowym ręcznym workflow synchronizacji użytkownika.

## CLOUD-4 — przygotowanie pilota, bez aktywacji LIVE

Baza **`0cafb432f18bcd052672aac020d36128155388a7` po PR #60**. Właściciel potwierdził: **PR #60 scalony, CI/Pages PASS, Android zaakceptowany**, cenniki/materiały/okucia zachowane. Pojedynczy pierwszy `AUTH_STARTUP_FAILED` nie ma potwierdzonej przyczyny; nie dodano retry ani przebudowy logowania.

Gałąź `cloud-4-live-pilot-readiness` przygotowuje niezarejestrowany, prywatny kontrakt przekazania istniejącej sesji/lease, izolowane natywne źródło syntetyczne CLOUD-1B, minimalne first-publication-only Rules z Auth-only i singletonem jednego UID oraz procedurę ograniczonego grantu. Testy dotyczą wyłącznie emulatorów i Chromium. Nie ma prywatnego call-site uruchamiającego LIVE w main-login, nowego UI, deployu Rules, grantu, uploadu, synchronizacji ani zmiany lokalnego autorytetu. Globalne dane CLOUD-3 pozostają poza pilotem.

[Raport CLOUD-4: dokładny Rules SHA, źródło, testy, budżet Spark, plan zapisu/odczytu i zatrzymania](../../tools/reports/cloud-4-live-pilot-readiness.md). Przed rzeczywistym uruchomieniem potrzebne są **cztery osobne zgody**: (1) Ready/auto-merge/Pages kodu, (2) deploy dokładnych Rules, (3) administracyjny grant syntetycznego scope, (4) pierwszy zapis i niezależny odczyt przez przejrzany prywatny launcher. Żadna zgoda nie obejmuje automatycznie kolejnej.

## CLOUD-3 — scalone PR #60, nie aktywna migracja

Baza po PR #59 `65085d18`: **CI PASS, auto-merge PASS, Pages PASS, Android zaakceptowany** — potwierdzenie właściciela. Działający Google Auth/Auth-only nie został zmieniony. Biznesowe Rules i chmurowy autorytet nadal niewdrożone.

Scalony CLOUD-3 implementuje 14 zamkniętych domen z [rejestru](../../CLOUD_DATA_REGISTER.md), bezstratne rekordy immutable, grupowy CAS manifest, niezależny odczyt i emulatorowe Rules z oddzielnym `globalDataEnabled/globalSchemaVersion`. Nowy `cloudDataSession.borrow` opisuje minimalne przyszłe pożyczenie prywatnej sesji main-login; nie jest rejestrowany ani wywoływany przez program. Stary `create({target:'live'})` nadal odmawia. Nie dodano importera, transportu offline z kolejką, automatycznego uploadu albo nowego UI. Szczegóły: [raport CLOUD-3](../../tools/reports/cloud-3-global-data-foundation.md).

Projektowe PCV pozostaje w CLOUD-1B; globalne słoje/rotacja Issue #47, legacy PCV/overrides i drafty o nieustalonej własności pozostają nietknięte, poza transferem. Globalny kontrakt wyklucza znany ORS apiKey przed serializacją; nie kopiuje pełnego backupu. Zamrożone oferty nadal odczytuje dotychczasowy magazyn, bez przeliczenia cen. Kontrakt przyszłej historii/inwestorów opisano bez tworzenia nowego eksportera tych domen.

Przed LIVE: osobna zgoda na prywatną integrację sesji, Rules i grant syntetycznego zakresu, zweryfikowany backup wraz z aliasami, ocena granicy zaufania klienta (Rules nie walidują SHA/JSON/pełnych relacji), budżetu Spark i zależności kalkulacji. Przełączenie każdej domeny na jeden autorytet wymaga oddzielnego zatwierdzenia. Odtworzenie modelu na drugim kliencie SDK **nie dowodzi** identycznej WYCENY ani produkcyjnej synchronizacji.


## CLOUD-2B.4a + techniczne CLOUD-2C — scalone PR #59, LIVE nadal nieaktywny

**Rozszerzenie pakietu zatwierdzone przez właściciela:** naprawiono wyścig dopuszczenia profilu przez transakcyjny rekord właściciela IndexedDB (`meble-access-profile-v1`, store `ownership`, klucz `owner`). Stan pending nie daje dostępu; poprawny v2 przechodzi bez przepisywania danych, nowe powiązanie v3 nie jest samodzielnym uprawnieniem. Usunięto produkcyjny przycisk/wyświetlanie UID, zachowując wewnętrzną autoryzację. Końcowa weryfikacja: Emulator Suite **41/41**, Chromium **28/28** (w tym 100 prób bez podwójnego dopuszczenia), profil **36/36**, pełny Preflight **PASS** (543/543 składnia, 122/122 smoke, APP 110/110), syntax/diff check PASS. Bez zgody na Ready/merge/Pages lub Firebase LIVE.

Baza: `6c5ca364` po PR #58 (obowiązujące AGENTS §13). **CLOUD-2B.3 jest scalone w PR #57 (`90bd5349`), CI i Pages PASS, Android zaakceptowany; produkcyjny profil Auth-only działa** — status potwierdzony przez właściciela. Starsze opisy „bez publikacji” / „deny-all całej bazy” dotyczą poprzednich etapów. Biznesowe Rules, grant uploadu, synchronizacja i chmurowy autorytet projektu nadal nie są wdrożone.

Ten pakiet przygotowuje niezarejestrowany adapter pożyczający istniejące App/Auth/Firestore oraz niezależny odczyt manifestu, rewizji i fragmentów do RAM z pełną walidacją CLOUD-1B. Zapis/odczyt sprawdzamy wyłącznie na syntetycznych danych i emulatorach. Adapter LIVE nie należy do manifestów; dotychczasowe `create({target:'live'})` nadal odmawia. Rozszerzenie zmienia wyłącznie kontrolę lokalnego profilu w istniejącym logowaniu i usuwa kontrolkę UID; nie zmienia Google Auth, danych biznesowych, Rules ani grantów. **To techniczne przygotowanie CLOUD-2C, nie produkcyjne zakończenie odczytu ani zgoda na upload.** [Kontrakt, testy i ograniczenia](../../tools/reports/cloud-2b4a-technical-2c.md).

## Historia przygotowania CLOUD-2B.3 — opis sprzed scalenia PR #57

Baza: main po PR #56. Użytkownik potwierdził istnienie dwóch administracyjnych dokumentów dostępu; nie tworzymy ich ponownie, produkcyjne Rules nadal deny-all. Gałąź `cloud-2b3-main-login` przygotowuje jeden ekran pod `index.html`, serwerową autoryzację oraz loader biznesu dopiero po zgodzie. Nie wdrożono Rules, synchronizacji ani zmian danych. **Właściciel zatwierdził dostęp do swojego istniejącego profilu.** Przygotowano jednorazowe dopuszczenie po świeżej autoryzacji serwerowej, potwierdzeniu zachowania kopii i świadomej zgodzie właściciela. Zapisuje dowód `meble_access_profile_v1` w wersji 2 oraz techniczną blokadę `meble_access_profile_pending_v1` do czasu potwierdzenia operacji, bez przepisywania `fc_*` lub aliasów. Niedokończona próba pozostaje zablokowana również po restarcie; stary dowód v1 wymaga ponownej zgody. Nowy pusty profil nadal wymaga potwierdzonego proofu. Publikacja i Rules pozostają osobno zatwierdzane; kopię trzeba wykonać przed publikacją, a akceptację Android — po uzgodnionym wdrożeniu. [Raport, ograniczenia, procedura Rules i rollback](../../tools/reports/cloud-2b3-main-login.md).

Stan decyzji: **2026-10-15**. Baza: `main` po **scaleniu CLOUD-1B w PR #50** (merge `732c9833`); CLOUD-1A scalono w PR #48. Kanoniczna mapa obecnych magazynów: **[CLOUD_DATA_REGISTER.md](../../CLOUD_DATA_REGISTER.md)**. Zatwierdzone wybory CLOUD-2A to Firebase Spark / Cloud Firestore oraz logowanie Google. Szczegółowy dokumentacyjny projekt (jeszcze nie wdrożony): [CLOUD-2A](../../tools/reports/cloud-2a-firebase-google-architecture.md). Poniższa aktywna część ma pierwszeństwo przed wpisami historycznymi.
