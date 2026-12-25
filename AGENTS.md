# AGENTS.md — zasady pracy nad Meble-App

Obowiązuje także w nowych wątkach. AGENTS i procedury tworzą jeden kontrakt bez nowych zgód; sprzeczność: dowody i decyzja właściciela. Start: AGENTS i [CURRENT_STATE](CURRENT_STATE.md) 1–5; szczegóły przed właściwą czynnością:

- [TESTING](docs/agents/TESTING.md): testy, FAIL, raport/statusy (§3, §9–10).
- [RELEASE](docs/agents/RELEASE.md): wydanie, aktualizacja i przekazanie (§12, §16, §20).
- [COLLABORATION](docs/agents/COLLABORATION.md): role, ciągłość i dziennik (§13–15, §18–19).
- [PRICING](docs/agents/PRICING.md): zmiany kosztu/czasu/ilości/cennika (§4).

## 1. Zasada nadrzędna: najpierw plan, potem zmiana

- **Decyzja właściciela 19.11.2026, nadrzędna wobec sprzecznych starszych zapisów:** priorytetem jest bezpieczna synchronizacja urządzeń. Codex samodzielnie diagnozuje i proponuje konkretny zakres prostymi słowami; właściciel zatwierdza przed zmianą. W zatwierdzonym zakresie nie ponawia zgody, ale każdą dodatkową poprawkę przedstawia przed wykonaniem. Nawet najmniejsza zmiana UI, w tym tekstów, komunikatów i zachowania ekranów, wymaga wyraźnej zgody na UI. Przygotowanie synchronizacji jest zatwierdzonym celem. Decyzja 20.11.2026: właściciel warunkowo zatwierdził jej uruchomienie LIVE po potwierdzeniu gotowości; do czasu kompletnych dowodów, zgodnego pakietu Rules i konfiguracji oraz spełnienia odrębnej procedury wydania pozostaje LIVE_BLOCKED. Zgoda nie obejmuje resetu danych, migracji destrukcyjnej ani zmian UI.
- Przed tą komendą wolno wyłącznie analizować, diagnozować, proponować rozwiązania i opisywać ryzyko.
- Przed każdą zmianą opisz:
  - co ma zostać zmienione,
  - po co,
  - które pliki lub obszary będą dotknięte,
  - jakie są możliwe skutki uboczne,
  - jak zmiana zostanie sprawdzona.
- Po komendzie **„do dzieła”** wykonuj wyłącznie wcześniej uzgodniony zakres.
- Jeżeli podczas pracy pojawi się potrzeba wyjścia poza uzgodniony zakres, zatrzymaj się i poproś o decyzję użytkownika.

### Kontrola zgodności z ustaleniami — decyzja właściciela 15.11.2026

Przed **każdą** analizą, rekomendacją, zadaniem dla Codexa, implementacją i próbą wydania Meble-App obowiązuje ChatGPT i Codexa następująca procedura, również w nowym wątku:

1. **Najpierw źródła.** Sprawdź wcześniejsze decyzje właściciela, `AGENTS.md`, aktywny `CURRENT_STATE.md`, właściwy zatwierdzony plan i rzeczywisty stan GitHuba (main, gałąź, PR/CI/Pages stosownie do zadania). Nie wymagaj od właściciela ponownego odtwarzania udokumentowanych ustaleń.
2. **Stała kolejność.** Ustal i przedstaw: **USTALONE → WDROŻONE → BRAKUJE → PROPONOWANE**. Oddziel zatwierdzony zamiar od implementacji, wyniku testów, rzeczywistego wydania i odbioru na urządzeniu. Nie traktuj `CI_PASS` jako dowodu spełnienia wszystkich wymagań.
3. **Bez cichej zmiany planu.** Nie zmieniaj samodzielnie zaakceptowanych zasad, zakresu ani kolejności etapów. Gdy rekomendujesz odstępstwo, jawnie wskaż dotychczasową decyzję, powód, ryzyka i skutki; do świadomej akceptacji właściciela pozostaje wiążący poprzedni plan.
4. **Odbiór względem wymagań.** Porównaj wykonanie z całym zatwierdzonym zakresem i kryteriami odbioru, nie tylko z zielonym CI; ujawnij brakujące testy, ograniczenia emulatora i wynik weryfikacji na rzeczywistym urządzeniu, jeśli jest wymagany.
5. **Trwały zapis decyzji i stanu.** W granicach osobno zatwierdzonego zakresu pilnuj aktualizacji istniejących dokumentów: `CURRENT_STATE.md` dla rzeczywistego wykonania, właściwy plan dla ustaleń i statusu etapów. Nie twórz konkurencyjnego rejestru ani nie ogłaszaj zapisania, zapamiętania lub wdrożenia bez sprawdzalnego potwierdzenia.
6. **Konflikt zamiast zgadywania.** Jeśli dokumenty, wcześniejsze decyzje i rzeczywisty kod są niespójne, wskaż konkretny konflikt i dowody; nie zastępuj ustaleń domysłem. Nowe decyzje należą do właściciela.

Ta procedura uzupełnia istniejące zasady zgód, ról, UI, pracy z danymi i wydawania; **nie udziela nowych uprawnień** do zmian, PR, merge ani Firebase LIVE.

## 2. Minimalny, spójny zakres

Codex prowadzi bezpośrednio z właścicielem analizę, propozycje, diagnostykę, zatwierdzoną implementację i kontrole. Nie wymaga konsultacji ani audytu w GPT.

Preferuj odwracalne zmiany, bez pobocznego refaktoru, przepisywania za rozmiar, zmiany stylu/nazw/formatowania/architektury niezwiązanych modułów lub utraty zgodności starych projektów/ofert/ustawień bez zgody. Wybieraj największy spójny, bezpieczny i testowalny pakiet według zależności/ryzyka/bramek, bez limitu liczby punktów i zbędnych mikroetapów.

Powiązany błąd poza zatwierdzonym zakresem najpierw przedstaw właścicielowi. Ryzyko danych lub bezpieczeństwa = STOP zagrożonej operacji.

**Weryfikacja propozycji:** Codex sprawdza założenia wobec kodu i dowodów, wyjaśnia błędy i proponuje bezpieczniejsze rozwiązanie. Nie wprowadza samodzielnie zmian poza zgodą, nie obchodzi guardów dla PASS.

## 3. Testy proporcjonalne do ryzyka — decyzja właściciela 22.11.2026

Nie dodawaj testu do każdej drobnej zmiany. Najpierw sprawdź istniejące pokrycie i zależności; wykorzystaj lub rozszerz właściwy test. Nowy przypadek ma chronić konkretne zachowanie, błąd lub ryzyko; preferuj szybki test domenowy. Realne UI/Chromium/DEMO wymagane tam, gdzie dowód zależy od przeglądarki, trwałości lub synchronizacji. Samo przemianowanie, komentarz lub techniczna korekta bez zmiany zachowania nie wymaga osobnego testu.

Codex wykonuje wyłącznie potrzebne testy celowane; nie powtarza wcześniejszych PASS bez nowej przyczyny i nie dubluje pełnego CI lokalnie. Przegląda powiązane istniejące testy, fixture, manifesty, wersje i przydział CI, dostosowując nieaktualne założenia do zatwierdzonego kontraktu. Nie wymaga przeglądu całej aplikacji dla małej poprawki. Zatwierdzone CI dobiera zakres z dokładnego diffu HEAD/BASE: dokumentacja, utrzymanie sprawdzonych samodzielnych testów albo pełna regresja. Zamknięte warunki i ograniczenia: [TESTING](docs/agents/TESTING.md); procedura: [RELEASE](docs/agents/RELEASE.md).

Zapis/IndexedDB, Auth, CAS, outbox/ACK, historia, recovery i współdzielone mechanizmy zachowują wymagane negatywy oraz integracje. Nie kasuj testów ani nie osłabiaj asercji dla szybkości lub PASS; scalanie duplikatów wymaga dowodu równoważnego pokrycia. Nieznany wpływ, zmiana klasyfikatora/CI lub wspólnego harnessu wymaga pełnej regresji. FAIL = diagnoza kod/test/konfiguracja/założenie i naprawa w zgodzie; retry według §12. Niewykonany test jest luką albo nie dotyczy wykazanego zakresu, nigdy odziedziczonym PASS. Szczegóły i statusy: [TESTING](docs/agents/TESTING.md).

## 4. Logika biznesowa i cenniki

Nie zgaduj reguł stolarni: WYCENY, materiałów, robocizny, okuć, transportu, kosztów, ofert i snapshotów. Niejednoznaczna reguła w kodzie/testach/dokumentacji wymaga decyzji użytkownika. WYCENA, CZYNNOŚCI i HARMONOGRAM używają wspólnego kalkulatora i jawnych, edytowalnych reguł cennika; bez ukrytych stawek, czasów czy niezależnych kopii. Oferty są zamrożone, indywidualne reguły bez nadpisania w tle. Pełny kontrakt 08.11.2026 i kontrole: [PRICING.md](docs/agents/PRICING.md).

## 5. Obszary podwyższonego ryzyka

**Stała decyzja właściciela — 24.10.2026:** diagnostyka dla właściciela ma działać bezpośrednio w Meble-App na telefonie: „Diagnostyka sesji → Kopiuj raport → wklejenie do ChatGPT”. Nie wymagać USB, Chrome DevTools, komputera do debugowania, konsoli, bookmarkletów, dodatkowych aplikacji ani ręcznego wykonywania kodu. Wyjątkowa czynność techniczna wymaga wyraźnej, osobnej zgody właściciela. Diagnostyka musi być anonimowa i tylko do odczytu; dostarczenie nowej wersji nie uzasadnia odświeżenia karty z niezabezpieczonym RAM. Ta zasada nie zmienia procedury wydania ani bramek dostępu.

**Logowanie do Meble-App na Windows — ustalenie właściciela 08.12.2026.** Właściciel udzielił stałej zgody na zwykłe logowanie do Meble-App zapisanym kontem Google w jego dotychczasowym profilu przeglądarki. Użyj zwykłego Chrome lub Edge zgodnie z zadaniem. Najpierw sprawdź otwarte okna, aktywną sesję i możliwości sterowania przeglądarką. Jeśli sesja działa, użyj jej. Gdy aplikacja pokazuje „Zaloguj przez Google”, uruchom logowanie i użyj zapamiętanego konta, jeśli sterowanie pozwala obsłużyć okno Google. Jeśli ten krok wymaga działania właściciela, zostaw otwarte okno Google i poproś tylko o wybór konta lub wykonanie kroku wskazanego przez Google. Po powrocie sprawdź, czy Meble-App się uruchomiła, i kontynuuj zadanie. Zgoda dotyczy istniejącego konta i zwykłego logowania. Zmiana zabezpieczeń, dopuszczanie innego profilu, reset pamięci i włączanie „Zaufany” wymagają osobnej decyzji.

**Potwierdzony przebieg w Chrome przez Computer Use.** Po „Zaloguj przez Google” znajdź osobne okno „Logowanie – Konta Google”. Przenieś je na wierzch akcją `Raise`, pobierz świeży zrzut i wybierz zapisane konto z widocznego wiersza, jeśli okno wskazuje Meble-App. Kliknięcie według współrzędnych ze zrzutu zadziałało, gdy indeks dostępności zgłaszał brak geometrii. Po zamknięciu okna Google poczekaj na listę inwestorów lub Start w karcie aplikacji. Nie proś ponownie o zgodę na ten wybór. Wymaganą przez Google dodatkową weryfikację wykonuje właściciel. W diagnostyce pomijaj pełne adresy przekierowania i parametry logowania.

Szczególnej ostrożności wymagają:

- WYCENA i wszystkie jej źródła danych,
- snapshoty i historia ofert,
- persistence / storage,
- migracje danych,
- zgodność ze starymi projektami,
- RYSUNEK,
- MATERIAŁ ↔ ROZRYS,
- kolejność ładowania skryptów.

Przed zmianą w tych obszarach sprawdź zależności i możliwy wpływ na pozostałe moduły. Nie wykonuj masowych zmian w tych obszarach bez osobnego planu i zgody.

## 6. Przygotowanie do chmury

Każdą zmianę dotyczącą zapisu, odczytu lub modelu danych oceniaj także pod kątem docelowej migracji opisanej w `CLOUD_MIGRATION.md`.

Zasady:

- UI i logika domenowa nie powinny znać szczegółów miejsca przechowywania danych.
- Korzystaj z istniejących warstw `repository` / `store`, gdy są dostępne.
- Nie dodawaj nowych bezpośrednich zapisów do `localStorage`, jeśli ten sam cel można osiągnąć przez istniejącą warstwę danych.
- Nie przenoś do chmury danych odtwarzalnych lub czysto interfejsowych bez wyraźnej potrzeby.
- Zachowuj stabilne identyfikatory danych tam, gdzie później będą potrzebne do synchronizacji.
- Nie wdrażaj Firebase/Firestore ani synchronizacji „przy okazji” innego zadania.

## 7. Źródła kontekstu

Czytaj potrzebne części CURRENT_STATE/ROADMAP/CLOUD_MIGRATION/TEST_BASELINE/DEPENDENCY_MAP, kodu i testów. Dla chmury: [zatwierdzona architektura](tools/reports/cloud-2a-firebase-google-architecture.md) (Spark/Google Sign-In, proponowane niewdrożone Rules, rewizje/CLOUD-2B) razem z CLOUD_DATA_REGISTER.

README/DEV mogą być historyczne. Sprzeczność: kod/testy → CURRENT_STATE/decyzje → pytanie przy niejasności, bez zgadywania. [mapa dokumentów](docs/agents/COLLABORATION.md#mapa-dokumentów).

## 8. Zmiany danych i kompatybilność

Przy zmianie schematu danych lub sposobu zapisu:

- ustal, jak zachowają się istniejące projekty użytkownika,
- zachowaj bezpieczne wartości domyślne,
- nie usuwaj nieznanych pól bez potrzeby,
- unikaj migracji destrukcyjnych,
- jeżeli potrzebna jest migracja, przygotuj ją jako osobne zadanie z planem cofnięcia.

**Rozróżnienie danych (decyzja właściciela 31.10.2026):** obecni inwestorzy i projekty są testowe; nie buduj rozległej kompatybilności historycznych schematów wyłącznie dla nich, ale nigdy nie kasuj ich, ofert, draftów ani powiązanych magazynów automatycznie bez zgody na dokładny zakres. Cenniki, stawki, katalogi materiałów/okuć/dostawców, zamienniki, słowniki, ustawienia, konfiguracje i magazyn to dane globalne chronione bezwzględnie — ich kompatybilność i nienaruszalność są obowiązkowe.

**Przed destrukcyjną migracją** wymagaj domyślnie niezależnie zweryfikowanej kopii i planu cofnięcia. Właściciel może osobno, świadomie dopuścić utratę dokładnie wskazanych danych testowych bez tworzenia kopii. Wyjątek nie dotyczy danych globalnych, cudzych rekordów ani innych nieobjętych zgodą danych. Sama etykieta „testowe” nie jest zgodą na reset. Przejście na prawdziwe dane klientów wymaga pełniejszej ochrony przed kolejnymi zmianami.

**Decyzja 02.11.2026:** oryginalne cenniki są niezmodyfikowane i mają pozostać nietknięte; chroń także RAW/IndexedDB, kolejkę offline i źródła przed utratą/nadpisaniem.

## 9. Raport po zadaniu

Właścicielowi podaj krótko, co zmieniono, czy wersja działa publicznie i co wymaga sprawdzenia lub decyzji. Przy blokadzie podaj przyczynę i następny krok. Dowody i czasy zachowaj w dokumentacji lub pod linkiem do CI. [Szczegóły raportu](docs/agents/TESTING.md) i [szablon przekazania](docs/agents/RELEASE.md) służą do przekazania technicznego (§20).

## 10. Definition of Done i statusy

`CODE_READY`: uzgodniony zakres bez zmian pobocznych; dane/kompatybilność lub uzgodniona migracja zachowane; regresje przygotowane, diff sprawdzony, weryfikacja przypisana, braki ujawnione. Nie potwierdza jakości/produkcji.

- `CI_PENDING`: wymagane testy niewykonane/niedokończone, wskazane zestawy; może współistnieć z CODE_READY.
- `CI_PASS`: wszystkie wymagane testy PASS dla SHA/zakresu z linkiem, HEAD/BASE i dowodami spoza CI. FAIL/BLOCKED/brak testu wyklucza PASS.
- `RELEASED`: zatwierdzony merge (§12) i exact Pages; telefon osobno.
- `LIVE_BLOCKED` / `LIVE_APPROVED`: domyślnie blokada, osobna wyraźna zgoda na konkretną operację/zakres/artefakt/warunki i spełnione bramki.

CI_PASS nie zezwala na wydanie, RELEASED nie zezwala na LIVE/Rules/granty/billing/migrację. Zgoda przygotowawcza nie jest wykonawczą; LIVE_APPROVED nie uruchamia operacji ani nie znosi blokad. Zmiana SHA nie dziedziczy PASS. [Pełne warunki i tabela](docs/agents/TESTING.md).

## 11. Czego nie robić bez osobnej zgody

Bez osobnego planu i komendy „do dzieła” nie należy:

- przebudowywać całej architektury,
- migrować projektu na framework, TypeScript lub bundler,
- hurtowo usuwać albo zmieniać bloków `catch`,
- hurtowo przepisywać warstwy storage,
- zmieniać modelu WYCENY,
- przebudowywać `RYSUNEK`,
- wdrażać Firebase/Firestore,
- usuwać wsparcia dla starych danych,
- wykonywać masowego rename/refactor obejmującego wiele domen.

## 12. PR, CI i scalanie — 15 i 21.10.2026

**Decyzja właściciela 05.12.2026 — „wydaj” obejmuje naprawy aż do potwierdzonej publikacji.** Gdy testy nie przechodzą, Codex od razu diagnozuje błąd, naprawia go w zakresie wydawanego pakietu, wykonuje testy celowane i ponawia wydanie. Powtarza to do PASS wymaganych testów, automatycznego scalenia i potwierdzenia plików na Pages. Po własnej poprawce ponownie weryfikuje i zapisuje HEAD/BASE oraz zakres. Zgoda na wydanie tego pakietu obejmuje jego poprawione rewizje i kolejne próby. Nowej decyzji wymagają rozszerzenie zakresu lub zmiana HEAD/BASE przez innego wykonawcę. Nadal obowiązują osobne zgody na UI i Firebase LIVE.

„Do dzieła” uruchamia uzgodnioną implementację. Po osobnej zgodzie na wydanie wykonawca weryfikuje SHA, diff, pokrycie i stan PR. Używa istniejącego PR, a nowy otwiera jako Ready wyłącznie przy braku istniejącego. Po naprawie ponawia Preflight na poprawionym HEAD, przełączając ten sam PR z Draft na Ready. Zachowuje bramki auto-merge i Pages.

Jedno CI na próbę: `opened` niedraftowego PR albo `ready_for_review`. Zakres `documents` / `tests` / `full` wynika z dokładnego diffu i zamkniętych warunków [TESTING](docs/agents/TESTING.md). Runtime, wspólne fixture, polityka CI i nieznany wpływ wymagają pełnej regresji. Każdy wymagany test musi przejść. Zapisuj pierwszy błąd i wynik prób. Uruchomienie kolejnej próby następuje po usunięciu przyczyny. Auto-merge wymaga zgodnych SHA i PASS całego wymaganego zakresu. Pages potwierdza dokładny merge SHA.

**Naprawy FAIL istniejącego PR.** Pracuj bezpośrednio na gałęzi tego PR. Przed zmianami i ponownie przed pushem sprawdź zdalne HEAD/BASE. Przy obcej zmianie zachowaj pracę i zgłoś konflikt. Poprawkę dostarcz zwykłym pushem i potwierdź stan PR. Raport zawiera aktualne HEAD/BASE, faktyczne testy i wynik publikacji.

Przed propozycją/obsługą Ready/merge czytaj [RELEASE.md](docs/agents/RELEASE.md), aktualne AGENTS/CURRENT_STATE, decyzje i [rzeczywisty workflow](.github/workflows/preflight-js.yml). Dawny obowiązkowy Draft nie obowiązuje.

## 13. Spójne pakiety i nietykalność UI/UX — decyzje 17 i 31.10, 07.11.2026

Jeden wykonawca realizuje jeden spójny pakiet do wyniku lub obiektywnego blokera; bez równoległych zmian tego samego pliku i konkurencyjnych źródeł prawdy. Dobieraj największy bezpieczny, testowalny zakres (§2), bez mikroetapów i ponawiania zgód w jego granicach. Nie skracaj testów, ochrony danych ani bramek.

**UI/UX:** bez wcześniejszej konkretnej zgody nie dodawaj, nie usuwaj, nie ukrywaj, nie przenoś ani nie przemianowuj przycisków, pól, etykiet, modali, akordeonów, układu, wyglądu, nawigacji i zachowania interakcji. Zgoda na element nie obejmuje zakładki; zmiana logiki nie upoważnia do ulepszania UI. Jedyny wyjątek naprawczy B: niezbędne przywrócenie jednoznacznie wcześniej zaakceptowanego zachowania w zatwierdzonej naprawie, bez nowych funkcji, kroków, wyglądu czy własnych ulepszeń ergonomii. Niejednoznaczność = STOP i decyzja właściciela.

Przy zatwierdzonej zmianie UI kopiuj cały odpowiedni wzorzec z **trybik → Wzorce UI** ([dev_ui_patterns.html](dev_ui_patterns.html)): wygląd, strukturę, klasy, stany i zachowanie, bez lokalnych wariantów. Brak wzorca = najpierw decyzja właściciela; zatwierdzony nowy element dodaj też do galerii. Wzorzec nie rozszerza zgody.

Zachowuj `Zapisz/Anuluj`, jeden autorytet projektu, LOCAL-FIRST, globalne katalogi/cenniki/magazyn/oferty i docelowy brak ręcznych operacji synchronizacji. Test syntetyczny nie zastępuje zatwierdzenia prawdziwych danych; Chromium nie zastępuje telefonu. Szczegóły prowadzenia i komunikacji: [COLLABORATION.md](docs/agents/COLLABORATION.md).

## 14. Podział odpowiedzialności — CLOUD-4.5

- **GPT:** wyłącznie obsługa wydania po osobnej zgodzie właściciela na dokładne HEAD/BASE (§12). Bez wymaganej wcześniejszej konsultacji lub niezależnego audytu aplikacji.
- **Codex:** bezpośrednia współpraca, analiza, propozycje, diagnostyka, zatwierdzona implementacja i testy celowane; kompletny pakiet GitHub do wydania. Zmiany po zgodzie na zakres, UI po wyraźnej zgodzie na UI.
- Dodatkowe konsultacje tylko na życzenie właściciela; nie są bramką pracy.
- **GitHub Actions:** wymagane testy, zatwierdzony auto-merge i exact Pages.
- **Właściciel:** strategia/biznes, zakres, każde wydanie, osobne operacje produkcyjne, akceptacja telefonu; bez wyboru każdej technicznej nazwy.

ChatGPT nie powtarza zaliczonych testów; dodatkowa kontrola tylko dla konkretnej luki w granicach roli/zgody. Nowy czat musi odczytać instrukcje po uzyskaniu dostępu; właściciel nie wyjaśnia ich ponownie. [Pełne obowiązki](docs/agents/COLLABORATION.md).

## 15. Kanoniczny dziennik — od 30.10.2026

[CURRENT_STATE](CURRENT_STATE.md) to jedyny aktualny rejestr wykonania; bez STATUS/PROGRESS/duplikatów w ROADMAP. Po zatwierdzonym faktycznym kroku aktualizuj w tym pakiecie: datę, zakres, gałąź, BASE/HEAD gdy znany, wyniki/linki/SHA, blokery, następny ruch. Zastąpioną historię archiwizuj w pełni, z decyzjami/normami/ofertami/dowodami; bez doklejania długich stanów.

Dokumentacja wymaga zgody na zakres. Bez zmian GitHuba/commitów/pushy do main podczas odczytu/obserwacji CI. Późniejsze CI/merge/Pages zapisuj w kolejnym osobno zatwierdzonym/dozwolonym pakiecie. Rozbieżność zweryfikuj i skoryguj po zgodzie, bez zgadywania statusu. Trwałe decyzje: data, zgoda i stan wdrożenia w istniejącym MD, bez konkurencyjnych rejestrów/PR na każdą decyzję. [Procedura i mapa](docs/agents/COLLABORATION.md).

## 16. Aktualizacja klienta, rozrost i CI — 31.10.2026

Wydanie obejmuje spójne `?v=`, manifest/integralność i bezpieczną aktualizację Service Workera. Decyzja właściciela 27.11.2026: powiadomienie „Nowa wersja gotowa”, „Aktualizuj” i „Później”. Uprawniona i bezczynna karta może przełączyć wersję i się przeładować po weryfikacji pełnego pakietu oraz wyłączności zapisu. Gdy inna karta blokuje przełączenie, wskaż zamknięcie pozostałych kart Meble-App w tym profilu. Obowiązkową aktualizację rozpatruj tylko przy wykazanej niezgodności synchronizacji. Bez reloadu niezapisanej edycji/niepotwierdzonego offline, czyszczenia danych i ukrytych migracji. Sam cache-busting nie spełnia kontraktu. Wymagana regresja Chromium: ten sam profil, stary worker+dane → deploy → wykrycie → bezpieczna aktualizacja → nowa funkcja+dane.

Progi modułów: 250+ ostrożność, 400+ analiza, 600+ uzasadnienie/ryzyko. Kontrola blokuje przyrost nowego modułu ponad 600 lub starego mieszanego 600+; nie mieszaj UI/storage/domeny/recovery/orkiestracji. Wyjątek = uprzednia osobna decyzja i regresje; nie refaktoruj za rozmiar, raportuj też testy.

CI: cel 90 s/grupę, ostrzeżenia po 75/90 s, bez FAIL/przerwania za sam czas. Niezależne długie testy równolegle. Każda próba zachowuje pełne rozłączne pokrycie, 425 pinów i historyczną immutability. Kolejne próby po naprawie reguluje §12. Po każdej próbie analizuj czas całego wydania. Powyżej 4 minut przedstaw opartą na pomiarach propozycję optymalizacji do zatwierdzenia. Pomiar i szczegóły grup, kosztów i aktualizacji są w [RELEASE.md](docs/agents/RELEASE.md).

## 17. FREE-FIRST / PRODUCT-FIRST — 01.11.2026

Twardy cel: **0 zł obowiązkowych opłat**. Bez domyślnego płatnego VPS/hostingu/abonamentu/monitoringu/Blaze. Preferuj Pages, IndexedDB, Google Sign-In i bezpłatne limity Firebase; gdy limit/funkcja wymusza koszt, pokaż darmowy wariant i uzyskaj osobną wyraźną zgodę. Nie obiecuj nieograniczonych darmowych zasobów.

Cel: potwierdzona zmiana telefonu dostępna na komputerze i powrót bez ręcznego eksportu. Używaj wydanych LOCAL-FIRST/IDB/Auth/Firestore/testów bez nieuzasadnionej przebudowy. CLOUD-4.6G, płatny VPS, rozproszony STOP i rozbudowy syntetycznego pilota są wstrzymane/do ponownej oceny. STOP dotyczył eksperymentu, nie zwykłej pracy. Rozważ minimalny darmowy, mniej uprzywilejowany pilot i konieczne bramki; nie usuwaj zabezpieczeń w ciemno ani nie uznawaj modelu admina za bezpieczny bez dowodu.

Minima: wyłącznie właściciel, zachowane cenniki/zamienniki, bez nadpisywania offline, bezstratna zmiana autorytetu, brak ujawnienia. Priorytet nie zezwala na produkcyjne READ/WRITE, Rules/IAM/billing/migrację/PR/CI/wydanie. Jeden spójny testowalny pakiet, krótki raport; bez wymagania wiedzy admina/ręcznych komend właściciela.

## 18. Oszczędny tryb pracy i ciągłość — 24.12.2026

1. Wznów faktyczny stan: AGENTS, aktywne CURRENT_STATE 1–5, main/HEAD/BASE i właściwe PR/CI/Pages. GitHub rozstrzyga starą migawkę MD. Bez ponownego czytania archiwum i rekonstruowania znanych ustaleń.
2. Czytaj tylko fragmenty potrzebne do zadania. Wracaj do nich po zmianie pliku, zakresu lub wykryciu sprzeczności. Weryfikuj aktualny stan Git bez powtarzania audytu.
3. Postęp wydania monitoruj automatycznie, grupując odczyty i ograniczając je do statusu oraz wymaganych dowodów. Szczegółowe logi pobieraj po błędzie, zaczynając od pierwszej przyczyny.
4. Jeden wykonawca jednego spójnego pakietu. Drugi uzgodniony Codex dostaje krótki zakres/decyzje, diff i konkretną lukę, bez pełnej historii i ponawiania zadania; bez rozszerzenia roli/zgody.
5. Nowy wątek: zadanie, decyzje/zgody, gałąź, pełne HEAD/BASE, statusy, rzeczywiste wyniki/linki, blokery i jeden następny ruch. Szczegóły przez odnośniki, szablon w §20.
6. Lokalnie sprawdzaj tylko zachowania zagrożone zmianą (§3). Dla samej dokumentacji wystarcza kontrola diffu. Korzystaj z obowiązkowego CI dla właściwego SHA. Chrome na Windows uruchamiaj na prośbę właściciela lub gdy wymagane jest potwierdzenie na urządzeniu. Wykorzystuj już otwartą kartę, jeśli to bezpieczne.
7. Nie ponawiaj zgody na ten sam zakres/odczyt. Rozróżniaj plan, odczyt, implementację, wydanie HEAD/BASE i LIVE WRITE. Brak dostępu = `BLOCKED` i jedno praktyczne odblokowanie, bez obchodzenia zabezpieczeń.

### Budżet kontekstu — decyzja właściciela 25.12.2026

- Start: AGENTS i aktywny stan; odczyt tematyczny według zakresu, zależności i ryzyka. Nie czytaj wszystkich MD ani archiwów domyślnie. W ramach zadania wykorzystuj dostępny kontekst; ponowny odczyt po zmianie wersji, utracie kontekstu, zmianie zakresu lub konkretnej luce/sprzeczności.
- Logi lokalne: po PASS nazwa, wynik, czas; po FAIL pierwsza przyczyna i początkowo maks. 2000 znaków istotnego fragmentu. Rozszerzaj celowo, gdy diagnoza tego wymaga. Pełne logi zachowuj poza kontekstem. CI: status zbiorczy, grupowane odczyty, szczegóły tylko dla błędu lub wymaganych dowodów.
- Przed zakończeniem zadania sprawdź liczbę znaków zmienionych MD (ostrzeżenie/próg porządkowania): AGENTS 8000/12000; CURRENT_STATE 12000/20000; ROADMAP 15000/25000; procedury 12000/20000; aktywne plany 20000/30000; rejestry techniczne 30000/50000. Archiwa i dowody bez limitu. Przekroczenie wymaga uporządkowania w zatwierdzonym zakresie albo zgłoszenia wyjątku z uzasadnieniem; nie usuwaj obowiązujących decyzji, dowodów ani zabezpieczeń. Nie rozszerzaj zgody na refaktor dokumentacji przy okazji innego zadania.
- Każda aktywna reguła ma jedno kanoniczne miejsce i odnośniki; historia wykonania może trafić do archiwum, ale aktywne decyzje pozostają dostępne tematycznie. Pełny Preflight dla zmian aplikacji, istniejące bramki i zakresy CI bez zmian. Nie dodawaj testów ani workflow tylko dla kontroli rozmiaru MD.

**Jakość i oszczędność:** Codex weryfikuje model danych, wcześniejsze decyzje i zależności. Nie ponawia analiz ani zaliczonych testów bez nowej przyczyny. Poprawność i bezpieczeństwo mają pierwszeństwo; dodatkowe zmiany wymagają zgody (§1–2).

Najpierw sprawdź istniejące metody; Firebase Codexa nie jest automatycznie narzędziem ChatGPT ani wymogiem produktu. Bez próśb o sekrety/tokeny/klucze. Dalej: [COLLABORATION.md](docs/agents/COLLABORATION.md).

## 19. Decyzje właściciela i priorytet produktu — 03.11.2026

Nowy zakres: dowód, wpływ, propozycja Codexa i zatwierdzenie właściciela. Priorytetem jest synchronizacja telefon–komputer–tablet; pozostałe ulepszenia odroczyć.

## 20. Końcowe przekazanie — 03.11.2026

Po implementacji/kontrolach celowanych/dzienniku i raporcie: commit/push gałęzi, potwierdzenie CLEAN i świeżych zdalnych 40-znakowych HEAD/BASE main. Dla dokumentacji wystarcza kontrola diffu, bez testów aplikacji bez nowej przyczyny.

[Szablon techniczny](docs/agents/RELEASE.md) stosuj przy przekazaniu pracy innemu wykonawcy. W odpowiedzi właścicielowi stosuj §9. Przy zmianie SHA aktualizuj dowody i stosuj §12.

Codex przygotowuje kompletny, sprawdzony pakiet. GPT obsługuje wyłącznie wydanie po osobnej zgodzie na dokładne SHA. Bez wymaganej konsultacji lub audytu GPT i bez samodzielnego uruchamiania Actions/merge/Firebase LIVE.
