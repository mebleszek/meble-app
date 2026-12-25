# Trwałość, kompletność danych i kryteria odbioru

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

#### POST-CLOUD-STORAGE-RESILIENCE — wymaganie z 24.10.2026

**Obowiązkowy priorytet po wymaganych etapach CLOUD i bezpiecznym LOCAL-FIRST.** [ROADMAP](../../ROADMAP.md#post-cloud-storage-resilience--trwała-odporność-pamięci-urządzeń) określa kolejność; projektowanie modelu miejsca jest już warunkiem trwałego zapisu lokalnego. To wymaganie przyszłe i rekomendacja architektoniczna, bez zgody na implementację, schemat baz, politykę kasowania, migrację lub LIVE. Pilne zabezpieczenie zablokowanego telefonu jest niezależne od tej kolejności i opisane w [CURRENT_STATE](../../CURRENT_STATE.md#android-quota--incydent-z-24102026).

**Synchronizacja do Firebase sama w sobie nie zwalnia pamięci telefonu.** Dane potrzebne offline nadal muszą być lokalne, ale nie wszystkie historyczne oferty, odtwarzalne kopie i cache powinny bez ograniczeń pozostawać w localStorage. IndexedDB jest docelowym kandydatem na trwały magazyn biznesowy zgodnie z LOCAL-FIRST, lecz również ma limity, podlega błędom i możliwemu usunięciu przez przeglądarkę. Wymaga recovery; `persist()` ani `estimate()` nie dają gwarancji. Estymata origin obejmuje inne mechanizmy pamięci i nie jest dowodem wolnego miejsca w localStorage. Web Storage jest współdzielony przez origin, nie wydzielony ścieżką `/meble-app/`.

Rekomendowany podział odpowiedzialności (bez wyboru fizycznego schematu; własność domen nadal określa CLOUD_DATA_REGISTER.md):

| Warstwa | Docelowa odpowiedzialność i granica |
|---|---|
| Mały localStorage | Minimalne wskaźniki i niekrytyczne preferencje. Bez monolitycznego magazynu historii, katalogów i wielu pełnych kopii. Dowód dostępu/Auth nie staje się danymi biznesowymi i nie jest przenoszony tym pakietem. |
| Trwały lokalny magazyn biznesowy (IndexedDB) | Jedyny lokalny autorytet zatwierdzonych danych oraz odzyskiwalny obowiązek publikacji w jednej transakcyjnej granicy. Dane aktywnej pracy, pełne zależności offline, chronione drafty i intencje; odrębnie oznaczone potwierdzone repliki. RAM jest roboczy, nie potwierdza trwałości. |
| Automatyczna synchronizacja / chmura | Uzgadnianie konkretnych rewizji, niezależny odczyt kompletnego zestawu i kontrola integralności według istniejących kontraktów CLOUD. Brak drugiego kanonicznego modelu; niepewny ACK pozostawia lokalną wersję i kolejkę chronione. Sam CAS manifestu nie dowodzi możliwości odtworzenia wszystkich danych. |
| Zamrożona historia i archiwum | Niezmienne wersje ofert z ID, cenami, obliczeniami, wariantami, statusami i zależnościami niezbędnymi do odtworzenia. Indeks/paginacja zamiast pobrania całej historii. Bieżące i jawnie przygotowane offline wersje pozostają lokalnie; pozostałe mogą być pobierane dopiero ze sprawdzonego archiwum, bez przeliczania dzisiejszym cennikiem. |
| Kopie bezpieczeństwa | Niezależne od bieżącej repliki; historia odzyskania również po błędnej synchronizacji/usunięciu. Budżet rozmiaru, weryfikacja i odtworzenie poza źródłowym magazynem. Nie mnożyć pełnych kopii tej samej historii na każdym urządzeniu. Konkretna retencja i miejsce archiwum wymagają osobnej decyzji oraz kontroli kosztów/Spark. |
| Cache / dane odtwarzalne | Limitowane rozmiarem i kosztem obliczeń, z kontrolą pojedynczego wpisu oraz zastępowaniem najmniej potrzebnych odtwarzalnych wyników. Nigdy wspólna pula z jedynymi decyzjami PCV, wyjątkami słojów, produkcją, draftami lub kolejką. Mechanizm runtime offline ma własny budżet i wersję. |

Zasady przyszłej odporności:

1. Klasy miejsca: potrzebne natychmiast; przypięte do bieżącej pracy offline; potwierdzone repliki możliwe do ponownego pobrania; archiwum; wyłącznie odtwarzalne. Klasa wynika ze sprawdzonych dowodów wersji i zależności, nie wieku, nazwy klucza ani samego uploadu. Niesynchronizowana wersja, draft lub niepewna operacja zawsze pozostają chronione.
2. Historię archiwizować przed ograniczeniem lokalnej rezydencji: niezależny odczyt, zgodność bajtów/semantyki, ID i rewizji, próba odtworzenia oraz indeks dostępności. Nie kasować zatwierdzonych ofert ani ich wariantów. Brak internetu dla nieprzygotowanego archiwum oznacza jawny brak dostępności, nigdy pozorną pustą lub aktualną ofertę. Przed cofnięciem obiecanej dostępności offline potrzebna jest świadoma decyzja.
3. Kopie: rozdzielić checkpointy, przyrostowe wersje i kopię niezależną od urządzenia; deduplikacja/kompresja jest kandydatem, nie decyzją o formacie. Lokalną kopię można przenieść/usunąć dopiero po udowodnieniu, że nie jest jedyną wartościową wersją i że recovery działa. Nie zmieniać teraz reguł 7 dni/min10, ochrony kopii ani awaryjnej kompaktacji. Nie kopiować pełnych backupów jako payloadu synchronizacji.
4. ROZRYS: istniejący limit 100 wpisów v2 ogranicza liczbę, nie ich rozmiar; normalny tryb projektowy omija ten trwały cache. Przyszły budżet obejmuje bajty, największy wpis, wersję algorytmu i komplet danych wejściowych. Zastępowanie wyniku wymaga odtwarzalności z zachowanych wejść. Globalne słoje/rotacja, legacy overrides i PCV mają nierozstrzygniętą własność według Issue #47/rejestru i nie są usuwalnym cache.
5. Monitoring: pomiar per magazyn i największy rekord, przyrost na operację, rezerwa na transakcję, staging i recovery. Lokalny rozmiar tekstu, estymata origin i rzeczywista odmowa quota są różnymi dowodami. Przed kosztownym zapisem ostrzegać/odmawiać według budżetów potwierdzonych badaniami, ale zawsze obsłużyć rzeczywisty błąd zapisu mimo pozytywnej estymaty. Bez prób zapełniania produkcyjnego storage i fałszywego sukcesu. Rezerwa nie gwarantuje miejsca, którego przeglądarka nie potwierdza.
6. Normalny wzrost: setki projektów, tysiące wersji i większe katalogi nie mogą wymagać przepisywania całego magazynu przy jednej edycji ani trzymania całego archiwum na każdym telefonie. Planować porcjowanie/paginację i aktualizacje zmienionych danych, zachowując wspólną rewizję/kompletność. Fizyczne porcjowanie chmury musi respektować limity Firestore (w tym dokument 1 MiB), istniejące CAS/integralność i Spark, bez zwiększania billingu. Długie offline powiększa chronioną kolejkę: brak miejsca oznacza bezpieczne wstrzymanie nowych mutacji i plan ratunkowy, nie wyrzucenie wcześniejszej pracy. Żaden projekt nie zapewni nieskończonej pojemności.
7. Migracja: osobna zgoda i zweryfikowana kopia RAW z pominięciami obecnego eksportera; spis zakresu i hashy, staged zapis, kontrola liczby/relacji/rewizji, znacznik potwierdzonego przełączenia i wznawialność po każdej awarii. Do przełączenia jedno źródło autorytatywne, bez dwóch niezależnych writerów i bez usuwania źródła w celu zrobienia miejsca na jego jedyną kopię. Brak miejsca na bezpieczną migrację = STOP. Auth/profile, sesja i prawo edycji wymagają własnych istniejących dowodów; backup biznesowy ich nie nadaje.

Przyszłe mierzalne kryteria pakietu — NIEWYKONANE, osobno zatwierdzana implementacja i CI:

| Próba | Wymagany dowód |
|---|---|
| Wieloletni wzrost | Syntetyczne poziomy 50/500 projektów, 1000/10000 wersji ofert i 100 pełnych kopii, z dużymi katalogami; są to obciążenia testowe, nie limity produktu. Porównać komplet ID, rewizji, relacji i hashy ze źródłem: 0 utraconych/nieoczekiwanie nadpisanych rekordów. |
| Powtarzany ROZRYS | Co najmniej 10000 generacji, także różne duże plany i bardzo duży pojedynczy wynik. Rezydujący cache nie przekracza uzasadnionego budżetu bajtów/rekordu; brak narastania po kolejnych cyklach. Decyzje PCV/słojów i wyniki 4/3/6 pozostają zgodne. |
| Historia / backupy / katalogi | Archiwizacja i ponowne pobranie wszystkich wariantów bez zmiany cen/kwot; odtworzenie również starszych jedynych wersji. Wzrost archiwum 10× przy stałym komplecie offline nie powoduje proporcjonalnego wzrostu rezydentnych danych ani odczytu całej historii przy otwarciu projektu. |
| Pojemność / wydajność | Na Androidzie, tablecie i komputerze zmierzyć rozmiary, RAM, przyrost zapisu, p50/p95 otwarcia/zapisu/odtworzenia i szczytowy koszt migracji. Publikować syntetyczny zestaw, wersję przeglądarki i wyniki; konkretne budżety oraz dopuszczalny wzrost p95 zatwierdzić przed implementacją. Nie dobierać progów po wyniku ani przyjmować jednej quota dla wszystkich urządzeń. |
| Pełny/prawie pełny magazyn | Błąd przy pierwszym zapisie, zastąpieniu istniejącej wartości, commit i utracie potwierdzenia; także pojedynczy rekord większy od budżetu. 0 fałszywych potwierdzeń, 0 utraty wcześniejszych RAW i nowszych rewizji; możliwość prywatnego zabezpieczenia. Natywna quota przeglądarki oraz kontrolowane awarie transakcji testowane oddzielnie. |
| Migracja i restore | Przerwanie po każdym punkcie granicznym, brak miejsca na staging, uszkodzony/ucięty plik, brak klucza i odmowa odczytu. Nigdy częściowy sukces; ponowienie lub recovery bez duplikatów i utraty źródła. Weryfikacja pobranego pliku poza źródłową przeglądarką oraz odtworzenie w izolowanym środowisku z osobną prawdziwą autoryzacją. |
| Offline i restart | Długie odłączenie, wiele potwierdzonych lokalnie zmian, restart telefonu i awaria dokumentu w czasie zapisu. Zachowany komplet zatwierdzonych wersji i kolejki; draft nie staje się zatwierdzony. Brak zależności offline = jawna odmowa, bez usuwania danych. |
| Kilka urządzeń / niepewny CLOUD | Upload bez ACK, niepełny niezależny odczyt, cofnięte uprawnienia, nowsza rewizja i powrót starego urządzenia. 0 utraty niesynchronizowanych wersji, 0 przejęcia edytora z samego timeoutu, bez zwolnienia miejsca na podstawie niepotwierdzonej kopii. |
| Zgodność i prywatność | Niezmienione Zapisz/Anuluj, historia, jawne zera i prywatne stawki, pełne zależności WYCENY/ROZRYSU; brak danych klientów, tokenów i RAW w logach/repo. Fizyczny telefon/tablet/komputer sprawdzane osobno od emulatorów/Chromium CI. |

### Kompletność danych biznesowych i zgodność wyników

- Kopia na drugim urządzeniu/offline obejmuje zależności potrzebne do prawidłowego działania projektu: materiały i dekory, okucia, stawki, cenniki, katalogi, zamienniki, magazyn, ustawienia, słoje/rotację oraz właściwą wersję algorytmów. Sam transfer szafek nie dowodzi prawidłowej WYCENY. Kompletność i zgodność wersji trzeba potwierdzić przed zadeklarowaniem gotowości danego zakresu.
- Zachować projektowe PCV i jego indywidualne nadpisania, rzeczywiste metry, dekor/kolor, **jeden zapas 10%**, referencję ROZRYSU **4/3/6**, kompatybilność starych danych, ID i relacje. Przy identycznych kompletnych wejściach, ustawieniach i algorytmach wyniki WYCENY/ROZRYSU muszą być identyczne.
- Zamrożone oferty zachowują tożsamość, zakres, wersję, historyczne wartości i ceny; synchronizacja lub aktualizacja katalogów nie przelicza historii. Chronić również drafty i istniejące `Zapisz/Anuluj`, rewizje oraz trwałe intencje niedokończonych operacji. Nie importować ich automatycznie jako gotowej bieżącej sesji na innym urządzeniu.
- Własność globalnych słojów/rotacji **Issue #47**, legacy PCV/overrides, aliasów katalogów i niejednoznacznych draftów nadal wymaga rozstrzygnięcia według CLOUD_DATA_REGISTER.md i raportu CLOUD-3. Nie przypisywać ich automatycznie do projektu i nie klasyfikować decyzji produkcyjnych jako usuwalnego cache. Globalne dane nie mogą mieć konkurencyjnych writerów tylko dlatego, że wyłączność ustalono dla projektu.
- Ochrona danych klientów i firmy, sekretów i kopii ratunkowych pozostaje obowiązkowa. Nie przenosić pełnego backupu, tokenów Auth ani dowodu lokalnego profilu jako payloadu synchronizacji. Wykluczenia pilota CLOUD-4 nie ograniczają docelowej kompletności produktu, ale też nie upoważniają do transferu nowych domen.

### Przyszłe statusy UX i podgląd klienta

Poniższe komunikaty są **wymaganiami przyszłego UX, nie wdrożonym interfejsem**. Rozróżniają fakty, które mogą współistnieć; potwierdzony lokalny zapis nie oznacza potwierdzenia sieci ani aktualności pozostałych urządzeń.

| Status | Wymagany dowód |
|---|---|
| „Zapisano lokalnie” | Potwierdzona lokalna wersja projektu i odzyskiwalny obowiązek synchronizacji na tym urządzeniu. |
| „Oczekuje na synchronizację” | Trwała lokalna zmiana bez potwierdzenia jej publikacji w chmurze; nie oznacza utraty lokalnego zapisu. |
| „Zapisano w chmurze” | Potwierdzona konkretna rewizja w Firebase; nie potwierdza pobrania przez inne urządzenia. |
| „Gotowy offline na tym urządzeniu” | Sprawdzony lokalny komplet projektu, zależności i runtime dla wskazanej wersji; uprawnienia i prawo edycji są sprawdzane osobno. |
| „Błąd zapisu” | Jawna awaria właściwego zapisu, bez fałszywego potwierdzenia; rozróżnić błąd lokalny od publikacji niepotwierdzonej. |
| „Konflikt — wymagana decyzja” | Konkurujące wersje/prawa lub niezgodne podstawy rewizji; chronić wersje, wstrzymać ich zastępowanie. |

W przyszłości klient może dostać **tymczasowy podgląd projektu przez przeglądarkę na żywo**, wyłącznie do odczytu, z możliwością odebrania dostępu. Bez prawa edycji i bez ujawniania wewnętrznych kosztów lub danych firmy bez świadomej zgody. Wymaga osobnego modelu uprawnień i bezpiecznej projekcji danych; cofnięcie przyszłych odczytów nie oznacza usunięcia treści już obejrzanej. Nie wdrażamy tego obecnie ani nie utożsamiamy z historycznym `clientOffer` czy rolą readera pilota.

### Kryteria przyszłej akceptacji

**Wszystkie scenariusze poniżej są wymaganiami przyszłych testów — NIEWYKONANE w tym pakiecie, bez statusu PASS.** Testy automatyczne przypisać odpowiedniemu CI zgodnie z AGENTS; rzeczywiste urządzenia i ergonomię sprawdzić oddzielnie.

1. Komputer online → zatwierdzony zapis lokalny → potwierdzenie chmury → telefon otwiera dokładnie aktualny projekt z pełnymi zależnościami i poprawnym prawem dostępu.
2. Przygotowany i uprawniony telefon offline → wielokrotne dodawanie szafek → potwierdzanie lokalnych zapisów → restart → wszystkie zatwierdzone zmiany i kolejka zachowane.
3. Utrata internetu podczas zapisu → odróżnienie lokalnego potwierdzenia od niepewnej publikacji, bez duplikatów, ślepego retry ani utraty zmian.
4. Powrót połączenia → automatyczna synchronizacja bez ręcznego przycisku → niezależna kontrola pełnej zawartości, rewizji, relacji i hashy.
5. Telefon offline z niesynchronizowanymi zmianami → komputer próbuje przejąć projekt → brak cichego nadpisania, ochrona wersji i sprawdzalne prawo edycji.
6. Awaryjne przejęcie po utracie urządzenia → zachowanie dostępnych wersji konfliktowych, brak pozornego odzyskania niedostępnych bajtów → powrót starego urządzenia nie nadpisuje nowej rewizji i pozwala zabezpieczyć jego pracę.
7. Zapełnienie IndexedDB, odmowa dostępu lub błąd transakcji → czytelny błąd, brak fałszywego sukcesu, możliwość ratowania danych i odmowa kalkulacji udającej aktualność starego projektu. Osobno utrata lokalnej bazy i brak nieodtwarzalnej wersji w chmurze.
8. Inne urządzenie było wyłączone podczas zmian → uruchomione online uzgadnia własną kolejkę i pobiera aktualny stan, bez wymagania pracy w tle podczas wyłączenia.
9. Urządzenie offline bez przygotowanego projektu/zależności → odmowa otwarcia lub operacji wymagającej brakujących danych; nie deklaruje najnowszej wersji ani prawa edycji.
10. Kompletne identyczne zależności i ustawienia na telefonie/tablecie/komputerze → identyczna konfiguracja i wyniki WYCENY/ROZRYSU, PCV/10% i 4/3/6; niezmienione historyczne snapshoty, dane globalne i semantyka Zapisz/Anuluj.

### Bramki i kwestie do zaprojektowania

Następne zakresy wymagają konkretnego protokołu transakcji IndexedDB/kolejki i odzyskiwania, bezstratnej migracji wraz z kompletną kopią, prawa edycji offline i bezpiecznego przejęcia, polityki dostępu offline, spójności wersji zależności, rozstrzygnięcia domen z rejestru oraz polityki miejsca/ratowania danych. Nie wybrano sposobu migracji nierozstrzygniętych domen, mechanizmu przygotowania aplikacji offline ani schema/TTL wyłączności.

**CLOUD-4.6 pozostaje osobnym, przyszłym etapem kontroli gotowości Firebase LIVE.** Przygotowanie pilota CLOUD-4.4, pozytywne emulatory i zapisanie tego kontraktu nie uruchamiają synchronizacji ani nie otwierają Bramki 2. Zgody na wydanie kodu, produkcyjne odczyty, Rules, granty, pilota i migracje pozostają odrębne. Cel: Firebase Spark, 0 zł stałych opłat, bez zgody na billing. Ten pakiet to tylko dokumentacja; bez UI, kodu, testów, workflow, pinów, operacji LIVE i migracji danych.
