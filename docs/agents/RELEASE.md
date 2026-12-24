# PR, CI, wydanie i przekazanie

Szczegóły obowiązujących zasad z [AGENTS.md](../../AGENTS.md); dokument jest jego częścią, nie osobnym źródłem zgód. Numeracja § odsyła do AGENTS.md. Czytaj tylko przy pracy objętej poniższym zakresem. Przeniesione procedury zachowują daty decyzji.

## 12. PR, CI i scalanie — zatwierdzona procedura (2026-10-15)

Ta sekcja jest obowiązująca również **na początku nowych wątków**. W razie rozbieżności ze starszymi raportami lub planami o Draft PR decyduje aktualna procedura i rzeczywisty plik `.github/workflows/preflight-js.yml`.

- **Nie twórz Draft PR jako domyślnego etapu.** Po ukończeniu i przeglądzie zmiany, jeżeli użytkownik wyraźnie zatwierdził próbę scalenia/wydania, utwórz PR od razu jako **Ready** (bez zbędnego Draft). Samo zlecenie kodowania **„do dzieła”** nie jest automatycznie zgodą na Ready, auto-merge ani publikację — sprawdź zakres zgody.
- Jeżeli nie ma jeszcze zgody na scalenie, pozostań przy gałęzi roboczej; Draft PR dopuszczalny tylko wtedy, gdy rzeczywiście jest potrzebny do przeglądu i użytkownik go chce. Jeśli zaakceptowany PR już jest Draft, wystarczy przełączyć go na Ready; nie twórz duplikatu.
- **„Wydaj” obejmuje kolejne próby tego samego pakietu (decyzja właściciela 05.12.2026).** Codex prowadzi wydanie do pomyślnego CI, auto-merge i potwierdzonych publicznych plików. Przy FAIL od razu diagnozuje przyczynę, naprawia ją, wykonuje testy celowane i ponawia wydanie. Przed każdą próbą weryfikuje repo, gałąź, dokładne HEAD/BASE i spójność zakresu. Własna poprawka i kolejna próba są objęte zgodą na wydanie tego pakietu. Rozszerzenie zakresu lub zmiana HEAD/BASE przez innego wykonawcę wymagają osobnej decyzji. Odrębność Firebase LIVE pozostaje w mocy.
- **Obsługa PR.** Wykonawca korzysta z istniejącego PR. Nowy otwiera jako Ready wyłącznie wtedy, gdy pakiet nie ma PR. Do kolejnego Preflightu po nieudanej próbie używa zdarzenia `ready_for_review` na tym samym PR. Jeżeli rolę wydawniczą przejmuje ChatGPT, weryfikuje SHA, diff i pokrycie, obsługuje stan PR, po czym obserwuje CI, auto-merge i Pages. Naprawę implementuje Codex.
- **Naprawa FAIL istniejącego PR.** Codex zachowuje pierwszy błąd i przyczynę. Pracuje na gałęzi tego samego PR, od zweryfikowanego HEAD/BASE. Przed pushem ponownie sprawdza GitHub. Przy obcej zmianie zachowuje lokalną pracę i zgłasza konflikt. Po testach celowanych dostarcza spójny commit zwykłym pushem i potwierdza zdalny HEAD. Zgoda na wydanie pozwala kontynuować na poprawionej rewizji zgodnie z bramkami CI i Pages.
- **Jedno uruchomienie CI na zatwierdzoną próbę:** `opened` dla niedraftowego PR albo `ready_for_review` (Draft → Ready). Decyzja właściciela 22.11.2026: dokładny diff HEAD/BASE dobiera `documents`, `tests` lub `full` według zamkniętej tabeli w [TESTING.md](TESTING.md). Dokumentacja ma kontrole treści/odnośników/źródeł; samodzielne testy mają komplet zmienionych przypadków, statykę i zabezpieczenia planu CI. Kod aplikacji, wspólny harness, polityka/workflow i nieznany zakres wymagają `full`. Nowe/usunięte/przeniesione pliki i zmiany trybu nie korzystają ze skrótu. Każdy tryb zachowuje SHA/Ready/425 pinów/manifest/auto-merge/exact Pages; brak dowodu albo nieznany tryb = RELEASE_BLOCKED. Niezastosowanych testów aplikacji/SDK nie wykonuje się i nie raportuje jako PASS. Push, Draft i merge nie ponawiają Preflightu. Bez zgody wydaniowej `CODE_READY / CI_PENDING`, bez lokalnego dublowania pełnej regresji.
- Przed Ready sprawdź faktyczne pokrycie wymaganych testów dla zatwierdzonego HEAD/BASE oraz wykonanie przeglądu i dostosowania istniejących testów powiązanych ze zmianą, zgodnie z AGENTS.md §3 (w tym statycznych kontroli, fixture i zależności). Jeżeli brakuje zadania wysokiego ryzyka, przygotuj właściwą kontrolę CI w uzgodnionym zakresie przed próbą wydania; nie zastępuj jej deklaracją ani PASS innej gałęzi. Ręczny `workflow_dispatch` nie stanowi obejścia zgody ani powodu do ponownego pełnego CI.
- Workflow po wszystkich obowiązkowych kontrolach właściwych dla zweryfikowanego zakresu (`full`, `documents` albo `tests`) **automatycznie scala** PR, wyłącznie jeśli `head SHA` i `base SHA` są identyczne ze stanem zatwierdzonej próby. Błąd, brak dowodu zakresu, zmiana gałęzi lub cofnięcie do Draft blokują merge. Nie wykonuj drugiego, ręcznego merge „dla pewności” i nie omijaj zabezpieczeń.
- Po merge workflow sprawdza GitHub Pages **dla dokładnego merge SHA**, następnie publiczne bajty całego manifestu oraz offline-worker.js i sw-update.html względem tego samego commita, bez kolejnego pełnego Preflightu. Checkout musi wskazywać dokładny merge, a drzewo zatwierdzonego HEAD być identyczne z drzewem merge. Brak, błąd albo pominięcie kontroli plików blokuje końcowe RELEASE_READY; nie zastępuje się jej samym Pages PASS. Rozróżniaj PR scalony, CI PASS, Pages PASS i publiczne pliki PASS. Nie powtarzaj całej kontroli ręcznie po jej udokumentowanym PASS dla tych samych SHA.
- Każda kolejna próba ma udokumentowaną przyczynę poprzedniego FAIL i jej naprawę. Push sam nie uruchamia Preflightu. Wymagane kontrole, auto-merge i weryfikacja Pages obowiązują przy każdej próbie.
- Każdy nowy wątek dotyczący Meble-App powinien przed proponowaniem Ready/merge sprawdzić aktualne `AGENTS.md`, `CURRENT_STATE.md`, dokumenty decyzji i faktyczny workflow. Starsze zasady „obowiązkowy Draft PR” nie są już aktualne. Pozostałe zasady ochrony danych, UI oraz planowania zmian pozostają w mocy.

## 16. Wydania: aktualizacja klienta, monolity, równoległe CI — decyzja 31.10.2026

**Organizacja wykonania — zatwierdzona optymalizacja 22.11.2026:** zachowane 36 logicznych grup smoke wykonuje się na 24 runnerach według `tools/ci-smoke-batches.js`: 12 cięższych osobno, pozostałe sekwencyjnie parami. Każda grupa zachowuje własny proces, katalog tymczasowy, log i pomiar budżetu; błąd pierwszej nie pomija drugiej, a każdy błąd wykonania/logowania blokuje cały runner. Pełny przydział wszystkich jednostek jest obowiązkowy. `ci-summary` kończy się przed scaleniem, a istniejący job `auto-merge` wykonuje kolejno chronione scalenie, kontrolę Pages dla dokładnego SHA i raport; brak dodatkowych runnerów między tymi trzema czynnościami. Każda czynność ma własny warunek i wynik, wszystkie dotychczasowe bramki pozostają. Odczyt Pages co 3 s, maksymalnie 200 prób (ten sam nominalny budżet 10 minut); nie jest to retry testów ani ponowne wydanie. Zysk czasu jest szacunkiem do pomiaru w GitHub Actions, nie dowodem osiągnięcia 4 minut.

Uzupełnienie 22.11.2026 po pomiarze #1382: dobór 12 cięższych grup i pozostałych par opiera się na przypiętych czasach CI oraz hashach składu grup w tools/ci-smoke-run-times-1382.json. Zachowane 36 grup i 24 runnery; zmiana składu nie może używać niezgodnego pomiaru. Pełne pokrycie, negatywy oraz dotychczasowe ograniczenia pozostają. [Dowód i granice szacunku](../../tools/reports/quote-history-variant-flow-20261122.md#optymalizacja-oparta-na-pomiarze-1382).

**Optymalizacja 24.11.2026:** ten sam job auto-merge po exact Pages wykonuje kontrolę publicznych plików przez tools/ci-public-assets.js, bez osobnego runnera lub oczekiwania na operatora. Odczyty publiczne mają najwyżej cztery równoległe żądania, bez retry; liczy się zgodność każdego pliku, nie sam procent postępu. Po pierwszej odmowie nie kolejkuje się dalszych żądań, kończą się już rozpoczęte; wynik jest FAIL z liczbą niepotwierdzonych plików, nigdy częściowy PASS. Raport JSON w logu i job summary zawierają dokładne HEAD/merge, manifest, liczbę plików oraz czas początku/końca. Nie jest to aktywacja Firebase ani dowód aktualizacji już otwartej przeglądarki użytkownika.

Próba przygotowania gotowych katalogów fixture nie wykazała istotnego zysku i została wycofana; testy katalogów/startu/wycen zachowują dotychczasowe przygotowanie i pełne asercje. Nie utrzymuj skrótu tylko dlatego, że przeszedł funkcjonalnie — wymagany jest również pomiar korzyści. [Pomiary i zakres](../plans/test-strategy-playwright-20261115.md#optymalizacja-24112026--przygotowanie-katalogów-i-koniec-wydania).

**Wersja widoczna u użytkownika jest obowiązkową częścią wydania, niezależną od PASS GitHub Pages.** Przy zmianie aplikacji aktualizuj spójnie wersje zasobów `?v=`, manifest offline i powiązane sumy integralności; nie wystarczy sam merge. Mechanizm aktualizacji wykrywa wydanie i sprawdza pliki przed komunikatem **„Nowa wersja gotowa”**. Zgodnie z decyzją właściciela z 27.11.2026 użytkownik wybiera **„Aktualizuj”** lub **„Później”**. Aktualizator przełącza i sam przeładowuje kartę dopiero po sprawdzeniu gotowości aplikacji, aktualnej blokady zapisu i wyłączności tej jednej karty. Gdy druga karta blokuje przełączenie, użytkownik może ją zamknąć i ponowić próbę. Strona odzyskiwania `sw-update.html` zachowuje odczytową diagnostykę i dotychczasową instrukcję dla starszych wersji. Obowiązkowe przełączenie dopuszczamy wyłącznie przy wykazanej niezgodności starego klienta z synchronizacją, w odrębnie zatwierdzonym pakiecie. Nie wolno wymuszać przeładowania podczas niezapisanego formularza, aktywnej edycji lub niepotwierdzonego zapisu offline. Usuwanie starych zasobów dopiero po dowodzie, że nie kontrolują już aktywnej sesji. Żadnego czyszczenia IndexedDB, localStorage inwestorów/projektów/cenników, resetów urządzenia ani ukrytych migracji. Wymagana regresja real Chromium: **stary worker i dane tego samego profilu → nowy deploy → wykrycie wersji → bezpieczna aktualizacja → widoczna nowa funkcja + zachowane dane**. Odbiór aktualizacji jednoklikowej wymaga potwierdzenia rzeczywistej zmiany kontrolera przeglądarki, przeładowania i odczytu nowej wersji. Samo pobranie plików lub zmiana parametru wersji skryptu nie zalicza tego odbioru.

**Kontrola rozrostu kodu i odpowiedzialności:** bazą są istniejące progi z `tools/dependency-audit-lib/scan-dependencies.js`: **250+ linii = ostrożność, 400+ = ostrzeżenie/analiza, 600+ = wysoki koszt ryzyka i konieczność uzasadnienia przed rozbudową**. Nie mieszać w jednym nowym module renderowania/UI, bezpośredniego storage, domeny, recovery i orkiestracji. Przekroczenie progu 600 linii przez nowy moduł produkcyjny lub rozrost starego modułu 600+ z mieszaną odpowiedzialnością jest blokowane przez kontrolę przyrostu, zamiast blokowania istniejącego kodu tylko za jego rozmiar. Wyjątki wymagają uprzedniej, osobnej decyzji właściciela oraz kontraktu regresji; sam wzrost liczby linii nie usprawiedliwia automatycznego refaktoru. Kontrola obejmuje też raportowanie rozrostu kodu testowego. Nie dokładać funkcji do monolitu wyłącznie dlatego, że łatwiej ją tam umieścić.

**Budżet wydajności GitHub CI:** akceptacyjna granica **poniżej 120 s wykonywania każdej grupy/niepodzielnego scenariusza**, docelowo **75–90 s** z zapasem; po **75 s** i **90 s** pokazywać czytelne ostrzeżenie z prośbą o ocenę/optymalizację. **Przekroczenie czasu wymaga dalszej optymalizacji i ponownego pomiaru, ale nigdy samo nie daje FAIL, nie przerywa testu ani nie unieważnia PASS.** Realne FAIL to błąd testu, integralności, niepełne pokrycie, niepotwierdzona grupa albo brak wymaganych zabezpieczeń. Czas uruchomienia runnera, instalacji zależności, scalenia i Pages mierzyć i raportować osobno od czasu samych testów; nie obiecywać 90 s całego wydania.

**W pełnej regresji wszystkie długie testy uruchamiać równolegle tam, gdzie są niezależne:** Preflight ma 36 deterministycznych grup smoke, obejmujących wszystkie pliki, także kompletne części dawnych testów >120 s; kontroluje pełny przydział każdego wariantu, z izolacją przeglądarek. Firebase Current obejmuje osiem niezależnych, obowiązkowych segmentów emulatora DEMO (dwa dla pierwotnej grupy 1, jeden dla grupy 2 i pięć dla grupy 3); historyczny smoke i SDK to osobne zadania. Każdy test i plik SDK musi należeć do dokładnie jednej obowiązkowej grupy, również po dodaniu nowych testów. Brak grupy, pominięcie/skipped, failed, niekompletne TAP, zmieniony HEAD/BASE, 425 pinów, naruszenie immutability historycznej lub błąd ochrony danych = **RELEASE_BLOCKED**. `ci-summary` i auto-merge uwzględniają kompletny wymagany zakres: wszystkie zestawy w `full`, osobny dowód w `documents`/`tests`; nigdy sam najszybszy shard. Grupa poza udowodnionym zakresem nie otrzymuje PASS. Każda próba CI zachowuje pełne pokrycie. Kolejne wydanie po naprawie prowadź zgodnie z §12. Kalkuluj również koszt większej liczby runnerów. Zmiany workflow nie uruchamiają ani ponawiają CI bez osobnej zgody właściciela na konkretne HEAD/BASE.

**Czas wydania — decyzja właściciela 24.12.2026:** szczegóły pozostaw w dokumentacji wydania lub w podlinkowanym przebiegu Actions. Wykorzystaj istniejące znaczniki czasu przygotowania i PR, kontroli wstępnej, kolejki, instalacji, testów, podsumowania, scalenia i weryfikacji dokładnego SHA na Pages. Przy braku czasu zgody licz od pierwszego znanego zdarzenia. Przy FAIL licz do końca próby. W odpowiedzi właścicielowi pomiń rozpisywanie czasów, chyba że o nie poprosi.

Cel to maksymalnie **4 minuty całego wydania**. Powyżej 240 s obowiązkowo wskaż dominujące opóźnienia i zaproponuj konkretne optymalizacje z dowodami, szacowanym zyskiem oraz ograniczeniami; nie wdrażaj zmian bez zgody właściciela. Zachowaj 36 logicznych grup i wszystkie przypadki; plan kalibruj rzeczywistymi pomiarami, jawnie oznaczając szacunki. Cache dopuszczalny wyłącznie dla publicznych pobrań przypiętych zależności: npm ci z integralnością oraz JAR sprawdzony według metadanych przypiętego CLI. Bez cache danych aplikacji/profili/poświadczeń, skracania asercji czasu rzeczywistego, retry ani pomijania bramek. Cache miss nie jest FAIL, uszkodzony cache odmawia. Kolejki GitHuba i zimny cache mogą przekroczyć cel; nie gwarantuj 4 minut bez pomiaru kompletnego wydania. [Pomiar #1367 i ograniczenia](../../tools/reports/preflight-1367-repair-speed-20261121.md).

**Rozdział wykonania i zgód:** te zasady są trwałe we wszystkich kolejnych wątkach; ChatGPT kontroluje ich przestrzeganie niezależnie od pamięci konwersacji. Standardowo programuje Codex, ale po **odrębnej, wyraźnej zgodzie na określony zakres** ChatGPT może wyjątkowo implementować kod i zapisać osobną gałąź/commit; nie daje to domyślnej zgody na PR Ready, CI, merge, Pages, migrację lub Firebase LIVE.

## 20. Stały protokół przekazania do wydania — decyzja właściciela 03.11.2026

Po zakończeniu każdego zatwierdzonego zadania Codex:

1. Kończy implementację, wykonuje wymagane testy celowane i aktualizuje `CURRENT_STATE.md` oraz właściwy istniejący raport. Nie dubluje pełnego CI (AGENTS.md §3).
2. Wykonuje commit i push na gałąź roboczą oraz potwierdza czyste drzewo. Przy zatwierdzonej naprawie FAIL istniejącego PR jest to domyślnie bezpośrednio gałąź tego PR, z ponowną kontrolą wejściowych HEAD/BASE i STOP przy obcej zmianie (§12).
3. Bezpośrednio przed przekazaniem sprawdza aktualny GitHub: dokładny HEAD gałęzi roboczej oraz BASE docelowego `main`. Podaje pełne SHA 40 znaków potwierdzone zdalnie; nie używa nieaktualnych SHA z pamięci lub dokumentacji.
4. Przekazuje krótki raport gotowy do skopiowania do ChatGPT, według wzoru poniżej, z aktualnym HEAD/BASE, faktycznymi testami i stanem PR. Wyniki dotyczą faktycznie wykonanych kontroli; wcześniejszy PASS oznacza wraz z jego SHA i nie przypisuje go automatycznie do nowego HEAD (AGENTS.md §10). Dla zmian wyłącznie dokumentacyjnych wystarcza właściwa kontrola diffu; nie ponawia testów aplikacji bez nowej przyczyny.
5. Jeżeli właściciel polecił wydanie, wykonawca kontynuuje na tym samym PR aż do potwierdzenia publikacji zgodnie z §12. Gdy zgoda obejmuje wyłącznie implementację, przekazuje pakiet i pozostawia go na gałęzi roboczej. Firebase LIVE zachowuje odrębną zgodę.

W trakcie wydania FAIL blokuje bieżącą próbę i uruchamia postępowanie z §12. Raportuj **BLOCKED**, gdy rzeczywista przeszkoda uniemożliwia dalszy postęp. `CODE_READY / CI_PENDING / RELEASE_BLOCKED` opisują stan przed wydaniem.

Obowiązkowy format przekazania (pola w nawiasach zastąpić faktami):

```text
MEBLE-APP — PAKIET DO WYDANIA

Repo: mebleszek/meble-app
Gałąź: [nazwa]
HEAD: [pełny SHA 40 znaków]
BASE/main: [pełny SHA 40 znaków]
PR: [numer albo brak; otwarty/zamknięty, Draft/Ready, scalony/niescalony]

Status: CODE_READY / CI_PENDING / RELEASE_BLOCKED

Zmiany:
[2–4 zdania, co faktycznie zrobiono]

Testy:
[nazwy i rzeczywiste wyniki PASS/FAIL; BLOCKED, jeśli wymaganej kontroli celowanej nie wykonano]

Ograniczenia:
[co nadal nie działa, co jest zablokowane]

Drzewo robocze: CLEAN
Commit i push: POTWIERDZONE

Przekazanie: Pakiet gotowy do kontroli wydania. Kontynuacja według zgody właściciela na ten pakiet i §12.
```

Dla pakietu zablokowanego zastąp status i zdanie „Przekazanie” jednoznacznym **BLOCKED** z przyczyną; nie deklaruj CLEAN/push, jeżeli nie zostały faktycznie potwierdzone.
