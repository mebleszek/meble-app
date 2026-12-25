# Dostęp i odzyskiwanie — decyzje właściciela

[Plan główny](../../ROADMAP.md) · [Stan i granice zgody](../../CURRENT_STATE.md). Czytaj właściwe kryteria i zależności. Datowane statusy dotyczą dnia ustalenia. Kolejność bieżąca z planu głównego, reguły pracy z AGENTS.

## WSPÓLNY PIN MEBLE-APP — PRZEJĘCIE PROJEKTU I ODROCZONE ZASTOSOWANIA

**Decyzja właściciela z 17.11.2026.** Zastępuje wcześniejszy wymóg zaufanej usługi dla przejmowania projektu. Standardowa aplikacja sprawdza PIN po stronie klienta. Zmodyfikowany klient może ominąć sprawdzenie lub odgadnąć PIN z odczytanej pochodnej. Firestore osobno egzekwuje dostęp właściciela, CAS, aktualną generację i jedną blokadę projektu.

Zaufanie urządzenia pozostaje świadomą decyzją zalogowanego i zatwierdzonego właściciela. Niezaufana sesja komputera nadal ma limit 5 minut bezczynności i wymaga nowego logowania po zamknięciu przeglądarki.

**Docelowy UX i kontrakt:**
- Jeden czterocyfrowy PIN właściciela wspólny dla telefonu, komputera i tabletu. Klient wymaga PIN-u przy przejęciu aktywnej blokady innego urządzenia. Zajęcie wolnego projektu, zwykłe „Wyjdź” i odzyskanie własnej ważnej blokady korzystają z dotychczasowej autoryzacji.
- Właściciel ustala własny PIN w sekcji Bezpieczeństwo po udostępnieniu funkcji. Brak fabrycznego PIN-u.
- **Odroczone zastosowanie.** Po zalogowaniu Google i świeżym sprawdzeniu uprawnień zaznaczenie „Zaufaj temu urządzeniu” wymaga poprawnego PIN-u przed zapisaniem lokalnego zaufania.
- **Odroczone zastosowanie.** Zatwierdzenie trwałego usuwania inwestorów będzie wymagało tego samego PIN-u aplikacji, który potwierdza nadanie zaufania urządzeniu. Wymaganie odroczone do wspólnego mechanizmu PIN; obecnie bez implementacji PIN-u ani dodatkowego okna autoryzacji.
- Trybik → Ustawienia → Bezpieczeństwo. Zmiana wymaga obecnego PIN-u, nowej wartości i jej powtórzenia.
- Firestore synchronizuje pochodną PIN-u, losową sól i rewizję ustawienia. Cyfry pozostają w pamięci podczas weryfikacji. Ustawienie i zmiana przechodzą przez CAS i odczyt potwierdzający. PIN nie jest warunkiem Firestore Rules. Zatwierdzone przejęcie atomowo zmienia właściciela i zwiększa generację blokady.
- Wspólny PIN i przejęcie korzystają z istniejącego Firebase. Aktywacja wymaga osobnego przejścia na rejestr projektów i potwierdzenia zgodności starszych writerów.

**Status przejęcia: kandydat DEMO / BLOCKED aktywacji / LIVE_BLOCKED.** Obecne wydanie zaufanego telefonu i sesji komputera zachowuje własne, odrębne bramki CI, wydania i testu fizycznego Androida.

## LOCAL-FIRST SYNC — bieżący pakiet 28.10.2026

Właściciel wznowił implementację produktu. Wcześniejsze wstrzymanie z 25.10 jest historyczne; Firebase LIVE, migracja i wydanie nadal mają osobne bramki. PR #77/#78/#83 są wydane (dla #83 właściciel potwierdził Pixel). Nie powtarzamy ich CI ani operatora CLOUD-4.6F.

Zaimplementowano oddzielną transakcyjną IndexedDB danych/outbox/RAW, koordynator automatyczny, przepływ 14 domen CLOUD-3, projektowe chunki CLOUD-2B, trwały fence edytora, przekazanie bez timeout oraz rozstrzyganie ACK bez ponowienia mutacji. Przygotowano rzeczywisty binder globalnego Firebase wymagający podpisanej, odrębnej aktywacji i dowodu migracji. Nowe kontrolowane podłączenie obrazu aplikacji, Zapisz i apply opisuje [raport E2E](../../tools/reports/local-first-application-e2e-20261030.md). Produkcyjny startup i migracja pozostają nieaktywne; niezintegrowane writery odmawiają zamiast udawać transakcję IDB.

Najbliższy pakiet dowodowy: osobno zatwierdzone CI dla HEAD/BASE tej gałęzi (nowe regresje rzeczywistej IDB i Auth/Firestore + zachowane stare testy). Następnie rozstrzygnięcie profilu realnych projektów i nierozstrzygniętych domen, ochrony starych writerów oraz bezstratne podłączenie zatwierdzania sesji. Dopiero z tymi dowodami: zgody na Rules/granty/migrację, kontrolowane LIVE i uruchomienie na telefonie/tablecie/komputerze. Sukces syntetycznego pilota nie oznacza synchronizacji aplikacji. Bez wymogu obsługi Windowsa.

**CODE_READY / CI_PENDING / RELEASE_BLOCKED / LIVE_BLOCKED.** [Dokładny zakres i pozostałe warunki](../../tools/reports/local-first-sync-20261028.md). Poniższa kolejność architektoniczna pozostaje aktualna; jej opisy „przyszła implementacja” należy czytać z powyższym zakresem już przygotowanego kodu.

## STORAGE RECOVERY / INDEXEDDB — PRIORYTET 1 (25.10.2026)

**Decyzja właściciela: najpierw ratowanie pamięci Androida i lokalne archiwum backupów. CLOUD / CLOUD-4.6F / FIREBASE LIVE / rozwój SYNCHRONIZACJI — WSTRZYMANE do osobnej decyzji.** Nie usuwamy planów ani wyników poniżej; ten wpis aktualizuje ich bieżącą kolejność.

1. Zatwierdzony pakiet lokalny: Tryb ratunkowy w tej samej karcie, prywatny szyfrowany eksport z kontrolą pobranego pliku, kopia `fc_data_backups_v1` do dedykowanej biznesowej IndexedDB i weryfikacja bez usuwania źródła. [Kontrakt i bramki](../../BACKUP.md#android-storage-recovery--indexeddb-v1).
2. Osobna zgoda wydaniowa i akceptacja fizycznego telefonu, z uprzednim rozstrzygnięciem niezabezpieczonego RAM; bez wymuszonego restartu. Osobna świadoma decyzja E dla dokładnego archiwum dopiero po komplecie dowodów. Samo kopiowanie nie zwalnia miejsca ani nie odblokowuje sesji.
3. Dopiero po potwierdzonym przełączeniu i zwolnieniu miejsca: pomiar i istniejący bezpieczny protokół ponowienia pierwszego begin. Brak dowodu baseline pozostawia edycję zablokowaną.
4. Później, niezależnie i za osobną zgodą: historia ofert, projekty lub inne domeny. Obecny v1 ich nie migruje i nie zmienia modelu danych/synchronizacji.

To wcześniejsze, ograniczone wykonanie części etapu LOCAL-FIRST „Trwały zapis lokalny / Pamięć i ratowanie danych”, **nie** wykonanie pełnego LOCAL-FIRST ani zastąpienie jego warunków. Obowiązkowy POST-CLOUD-STORAGE-RESILIENCE nadal obejmuje wieloletni wzrost wszystkich domen, retencję i recovery; archiwum backupów nie zamyka tego wymagania. Dalsze zależności chmurowe zachowujemy na czas późniejszego wznowienia. [Raport implementacji](../../tools/reports/android-storage-recovery-indexeddb-v1.md).

## LOCAL-FIRST

**Decyzja właściciela z 21.10.2026 — przyszła implementacja, jeszcze niewdrożona.** Obowiązuje [pełny kontrakt w CLOUD_MIGRATION.md](../../CLOUD_MIGRATION.md#local-first): LOCAL-FIRST, automatyczna synchronizacja, jeden aktywny edytor na projekt i bezpieczna praca offline. Ta sekcja aktualizuje kolejność dalszych prac bez ponawiania CLOUD-1/2/3/4. Starsze wpisy poniżej zachowują historię; ich sformułowania o przełączeniu autorytetu wyłącznie na chmurę należy czytać w świetle nowego kontraktu. Nie jest to zgoda na implementację, migrację ani LIVE.

| Kolejność / zależność | Przyszły zakres | Warunek przejścia |
|---|---|---|
| Osobno: CLOUD-4.6 | Kontrola gotowości pierwszego syntetycznego Firebase LIVE z wykorzystaniem istniejącego CLOUD-4.4. | Własny zatwierdzony zakres i aktualne dowody; żadnego otwarcia Bramki 2 przez ten dokument. Produkcyjne odczyty, Rules, grant, write/read i zakończenie wymagają odpowiednich osobnych zgód. Sukces pilota nie oznacza synchronizacji. |
| 1. Model danych i zależności | Jeden kanoniczny model, rewizje i właściciele; pełne zależności WYCENY/ROZRYSU, katalogi, stawki, materiały, magazyn i historia. Wykorzystać CLOUD-3 oraz CLOUD_DATA_REGISTER, nie tworzyć konkurencyjnego rejestru. | Rozstrzygnąć Issue #47 (globalne słoje/rotacja), legacy PCV/overrides, aliasy i drafty. Bez zgadywania własności i bez automatycznej migracji. Osobno określić ochronę globalnych writerów i sekretów. |
| 2. Trwały zapis lokalny | Zaprojektować IndexedDB projektów i kolejki zmian, potwierdzenia transakcji, quota, awarie i odzyskiwanie po restarcie. | Projekt i obowiązek publikacji nie mogą się rozchodzić. Oddzielić techniczną bazę profilu dostępu od biznesowej. Przed migracją: osobna zgoda, zweryfikowana kopia również pomijanych przez obecny backup danych/aliasów i dowód bezstratności. Bez resetu lub kasowania jedynej kopii. |
| 3. Dostęp i wyłączność edycji | Jeden aktywny edytor całego projektu, pozostałe urządzenia read-only; bezpieczne przekazanie oraz odrębny kontrakt dostępu i kontynuacji offline. | Nie omijać obecnego Google gate. Udowodnić ochronę zmian przy utracie sieci, cofnięciu dostępu, wygasłym lease i awaryjnym przejęciu; brak dowodu bezstratności = STOP. Nie obiecywać zdalnego zatrzymania odłączonego urządzenia samym timeoutem. |
| 4. Automatyczne uzgadnianie | Po potwierdzeniu lokalnym automatyczna publikacja; odbiór potwierdzonych wersji na uruchomionych urządzeniach. Kontrola rewizji, jednoznaczność operacji i odzyskiwanie niepewnego wyniku. | Zależności 1–3, testy emulatorowe i osobno zatwierdzona aktywacja transportu/domen. Brak ślepego retry, duplikacji, nadpisania kolejki i importu starego RAM. Bez obowiązkowego przycisku „Synchronizuj”. |
| 5. Przygotowanie offline | Przygotowany runtime, projekt i kompletny zestaw zależności na konkretnym urządzeniu/wersji; przyszła pomocnicza opcja „Dostępny offline” i rozdzielone statusy. | Zależności 1–4, dowód lokalnej kompletności, dostępu i prawa edycji. Chmurowy zapis nie potwierdza kopii zamkniętego telefonu; brak danych = odmowa wymagającej ich operacji. Przyszły UX wymaga zatwierdzenia implementacji, obecnego UI nie zmieniamy. |
| 6. Pamięć i ratowanie danych | Pojemność, persist/estimate, utrata bazy, ochrona niesynchronizowanej pracy i odrębna polityka miejsca. | IndexedDB/persist nie gwarantują nieutracalności. Rozróżnić odtwarzalne kopie i jedyne zmiany; bez arbitralnego usuwania projektów po 7/30 dniach. Nie zmieniać istniejącej retencji backupów przy okazji. Bezpieczeństwo to warunek wcześniejszych etapów, a automatyczne zwalnianie miejsca wymaga osobnej decyzji. |
| 7. Akceptacja i kontrolowane włączenie | Dziesięć scenariuszy z kontraktu, właściwe CI, niezależny odczyt oraz telefon/tablet/komputer i fizyczna ergonomia. | [Kryteria przyszłej akceptacji](../../CLOUD_MIGRATION.md#kryteria-przyszłej-akceptacji) są NIEWYKONANE, nie PASS. Chronić PCV/10%, 4/3/6, Zapisz/Anuluj, historię i globalne RAW. Wydanie, rzeczywisty transfer danych i migracja pozostają osobno zatwierdzane. |
| Później, osobny zakres | Tymczasowy, odwoływalny podgląd klienta przez przeglądarkę na żywo. | Wyłącznie read-only, bez wewnętrznych kosztów i danych firmy bez zgody; osobny model uprawnień i projekcji danych. Nie wdrażamy tego teraz. |

Projektowanie zależnych obszarów może być jednym uzgodnionym pakietem, lecz żadna kolejność nie pozwala włączyć offline lub synchronizacji przed udowodnieniem warunków bezpieczeństwa. Nie ustalamy teraz algorytmu przejęcia, schematu IndexedDB, sposobu migracji nierozstrzygniętych danych ani polityki dostępu offline. Cel kosztowy pozostaje Spark i 0 zł stałych opłat bez włączania billingu. Ten pakiet dokumentacyjny ma status `CODE_READY / CI_PENDING / LIVE_BLOCKED`, bez PR i wydania.

### POST-CLOUD-STORAGE-RESILIENCE — trwała odporność pamięci urządzeń

**Decyzja właściciela z 24.10.2026: obowiązkowy, osobny, priorytetowy pakiet po wymaganych etapach CLOUD i pełnym bezpiecznym LOCAL-FIRST, nie luźna propozycja.** Dotyczy telefonu, tabletu i komputera. Wdrożenie wymaga osobnej zgody; obecna zgoda obejmuje analizę i dokumentację. Nie zmienia kolejności etapów powyżej ani zgód LIVE.

Pakiet rozwija istniejący etap **6. Pamięć i ratowanie danych**. Jego wymagania należy uwzględniać już przy projektowaniu **2. Trwałego zapisu lokalnego**, aby nie przenieść niekontrolowanego wzrostu z localStorage do IndexedDB. Zależności: bezstratne domeny i rewizje, działająca synchronizacja z niezależnym odczytem, trwały zapis wraz z kolejką, pojedynczy aktywny edytor, ochrona pracy offline i sprawdzalne odzyskiwanie. Kanoniczny kontrakt, rekomendowaną architekturę i przyszłe testy doprecyzowuje [istniejąca sekcja quota w CLOUD_MIGRATION](../../CLOUD_MIGRATION.md#post-cloud-storage-resilience--wymaganie-z-24102026); rejestr własności pozostaje w CLOUD_DATA_REGISTER.md.

Wymagany rezultat:

- Wieloletni przyrost projektów, ofert, katalogów, backupów i rozkrojów nie prowadzi do cyklicznej blokady edycji przez niekontrolowany rozrost lokalnych danych. Nie obiecujemy nieskończonej pojemności urządzenia; rzeczywisty brak miejsca ma być obsłużony bez utraty informacji i fałszywego potwierdzenia zapisu.
- Odrębne polityki dla bieżących danych biznesowych, zamrożonej historii ofert, niezależnych kopii bezpieczeństwa i danych odtwarzalnych/cache. Sam limit liczby rekordów lub zwiększenie liczby wpisów cache nie wystarcza; potrzebne są budżety rozmiaru i kontrola wzrostu.
- Docelowy podział: mały localStorage na minimalny stan techniczny, transakcyjny trwały magazyn biznesowy i kolejka lokalna, chmura na potwierdzone wersje/archiwum oraz limitowane dane odtwarzalne. Jeden model danych, bez konkurencyjnych autorytetów i obowiązkowych ręcznych eksportów podczas normalnej pracy.
- Ochrona kompletnego zestawu offline, draftów, decyzji PCV/słojów, intencji i niesynchronizowanych zmian. Lokalnej kopii nie wolno zwalniać na podstawie samego uploadu; wymagane są dowody kompletności i odtworzenia właściwej rewizji oraz zachowanie obiecanej dostępności offline.
- Monitoring rozmiarów magazynów, rezerwy na transakcje/zastępowanie danych, ostrzeganie i bezpieczna odmowa przed nieodwracalnymi skutkami. Rzeczywiste limity odróżnić od estymat; progi uzasadnić pomiarami na urządzeniach, bez przyjęcia arbitralnej liczby MB.
- Bezstratna, wznawialna i weryfikowalna migracja: pełna prywatna kopia również pomijanych dziś RAW, kontrola integralności, rewizji i zależności, test awarii w połowie oraz sprawdzone recovery. Bez resetu, usunięcia jedynej kopii i zmiany obecnej retencji przy okazji.
- Akceptacja na fizycznym telefonie Android, tablecie i komputerze: wieloletni wzrost historii/backupów/cache/katalogów, pełna pamięć, utrata ACK/sieci, restarty, migracja i przywrócenie. Kryteria są przyszłe i NIEWYKONANE; nie są PASS z PR #80.

**Osobny tor pilny — obecny Pixel:** [incydent i plan zabezpieczenia](../../CURRENT_STATE.md#android-quota--incydent-z-24102026). Identyfikacja największego klucza i prywatna kopia ratunkowa nie mogą czekać na zakończenie CLOUD. Dopiero po ich weryfikacji osobna decyzja o odzyskaniu miejsca; niniejszy zapis nie uruchamia eksportera, kasowania, migracji, resetu ani Firebase LIVE.
