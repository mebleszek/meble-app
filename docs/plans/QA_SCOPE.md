# Architektura QA, pomiary i braki

[Indeks tematu](test-strategy-playwright-20261115.md) · [Stan i dowody](../../CURRENT_STATE.md). Wymagania i kryteria planu. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## 1. Ustalenia z kodu i rzeczywistych logów

### 1.1. Architektura bieżącego wydania

- Workflow .github/workflows/preflight-js.yml uruchamia: kontrolę SHA/źródła, statyczny preflight, **7 shardów smoke**, **3 batche Firebase Current**, historyczne smoke i SDK, agregację, automatyczny merge i weryfikację Pages. Zadania niezależne uruchamiane są równolegle.
- tools/preflight.js odkrywa pliki *-smoke.js automatycznie; tools/ci-smoke-shards.js przydziela je według ręcznie zadeklarowanych wag. tools/ci-sharding-smoke.js weryfikuje dokładnie jeden przydział każdego testu, 7 rozłącznych grup, test przyszłego pliku oraz izolację historycznych.
- Projekt ma zainstalowaną zależność **playwright-core 1.64.1** w tools/firebase-pilot/package.json. Istniejące realne testy Chromium wykorzystują w wielu miejscach własną orkiestrację CDP i Node; nie są automatycznie równoważne pełnym scenariuszom UI w Playwright.
- GitHub Actions ma gotowy Chromium; weryfikacja przeglądarki i instalacja zamrożonych zależności Firebase już istnieją. Nie zakładać globalnej instalacji Playwright poza środowiskiem tools/firebase-pilot.

### 1.2. Pomiar czasu — nie szacunki

W wykonaniu #43651112609 całkowity czas od rozpoczęcia do finalizacji procesu (łącznie z merge/Pages) wyniósł **10 min 31 s**. Siedem shardów wykonało **221 unikalnych plików smoke**: liczby na shardach [1, 1, 1, 55, 56, 53, 54].

| Job | Suma czasów poszczególnych smoke | Czas job przybliżony |
| --- | ---: | ---: |
| smoke 1 | 114,9 s | 2:06 |
| smoke 2 | 29,2 s | 0:40 |
| smoke 3 | 41,6 s | 0:52 |
| smoke 4 | 334,9 s | 5:50 |
| smoke 5 | 294,3 s | 5:17 |
| smoke 6 | 77,0 s | 1:29 |
| **smoke 7** | **523,4 s** | **9:03** |

Szczególnie kosztowne testy:

| Plik | Czas wykonania (1 pomiar) | Obecna zadeklarowana waga |
| --- | ---: | ---: |
| quote-exact-calculations-smoke.js | **220,6 s** | **12 s** |
| wycena-labor-pdf-smoke.js | **175,1 s** | **domyślnie 1 s** |
| wycena-labor-norms-smoke.js | **156,1 s** | **8 s** |
| quote-performance-smoke.js | 114,9 s | 74 s |
| quote-final-corrections-smoke.js | 71,3 s | domyślnie 1 s |
| android-startup-auth-browser-smoke.js | 59,0 s | domyślnie 1 s |
| android-local-first-browser-smoke.js | 58,5 s | domyślnie 1 s |
| local-cabinet-native-browser-smoke.js | 55,4 s | domyślnie 1 s |
| android-safe-sw-update-smoke.js | 51,5 s | domyślnie 1 s |

**Wniosek potwierdzony:** sharding jest wadliwie wyważony przez nieaktualne wagi. Nie potrzeba usuwać testów, aby najpierw uzyskać istotną poprawę.

**Symulacja, nie wynik CI:** aktualizacja wag dla testów trwających >=4,5 s daje na tych samych pomiarach cztery grupy mieszane o obciążeniu ok. 311 / 305 / 305 / 308 s, zamiast 335 / 294 / 77 / 523 s. Teoretyczne dolne ograniczenie dla czterech grup mieszanych wynosi około 307 s. Realny czas może odbiegać od symulacji z powodu współdzielonego runnera, cache, zmienności Chromium i zmian innych branchy. Nie deklarować PASS ani osiągniętego przyspieszenia przed CI.

### 1.3. Braki jakościowe, których nie rozwiązuje sama liczba testów

- Rzeczywisty test android-local-first-browser-smoke.js klika m.in. zapis inwestora, szafki, zapisy i „Wyceń”, ale działa w **localOnly**. Pokrycie tej ścieżki nie potwierdza pracy synchronizowanej.
- Testy dwóch przeglądarek i emulatorów sprawdzają autoryzację, CAS, outbox i transfer. W przejrzanych scenariuszach nie odtwarzają pełnego łańcucha **klik formularza inwestora → zapis → ponowne otwarcie** i **klik „Wyceń” → trwała historia ofert** w trybie synchronizowanym.
- W kodzie aplikacji istnieją ścieżki zależne od localOnly dla inwestorów, ustawień oferty, pomieszczeń i kończenia edycji. To **wymaga testu integracyjnego**; nie uprawnia do arbitralnego rozszerzania dozwolonych kluczy lub wyłączenia ochrony danych.
- Nagranie fizycznego telefonu wskazało m.in. błędy zapisu inwestora, LF_APPLICATION_SCOPE_REFUSED przy wycenie oraz fałszywie widoczną historię po odrzuconej transakcji. Te fakty mają stać się kryteriami regresji.
- Sama obecność wyniku wyceny w DOM **nie jest dowodem** zapisu w IndexedDB. Sukces musi oznaczać trwały commit, readback po odtworzeniu kontekstu i właściwy zakres danych.

## 2. Decyzja: nie „usunąć testy i dodać Playwright”, tylko zmienić strukturę dowodów

### Co zachować

1. Niezależne testy matematyczne ceny/czasu, geometrii szafek, materiałów, zerowych wartości, formularzy cennika — Playwright nie jest lepszym narzędziem do sprawdzania arytmetyki.
2. Negatywne kontrakty IndexedDB/CAS/rollback, outbox/ACK/uncertain, drugi edytor, granice właściciela, 14 domen, nieruszalne dane globalne i zaakceptowane oferty.
3. Kontrole SHA/BASE, źródła, pinów SDK, kompatybilności skryptów, SW, Pages oraz niezależną bramkę Firebase DEMO.

### Co zmienić

1. **Playwright** staje się podstawowym dowodem **funkcjonalnym E2E**, z prawdziwymi gestami użytkownika, a nie syntetycznym wywołaniem repository zamiast kliknięcia.
2. **Szybkie jednostkowe/kontraktowe** zostają jako tanie, celowe asercje, ale długie powtarzanie inicjalizacji fixture i nieuzasadnione duplikaty należy zoptymalizować.
3. **Historyczne i szerokie przekrojowe** ocenić test po teście. Nie usuwać z release gate bez wykazania równoważnego pokrycia i zachowania negatywów. „Stary test” nie oznacza „niepotrzebny test”.
4. Raport CI ma pokazywać wyniki według **umiejętności użytkownika** (zapis inwestora, szafki, wycena, restart, sync), nie tylko numery shardów i setki PASS.
