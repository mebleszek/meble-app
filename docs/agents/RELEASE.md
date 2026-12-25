# PR, CI, wydanie i przekazanie

Szczegóły obowiązujących zasad z [AGENTS.md](../../AGENTS.md); dokument jest jego częścią, nie osobnym źródłem zgód. Numeracja § odsyła do AGENTS.md. Czytaj tylko przy pracy objętej poniższym zakresem. Przeniesione procedury zachowują daty decyzji.

## 12. PR, CI i scalanie — zatwierdzona procedura (2026-10-15)

Przed obsługą wydania w każdym wątku obowiązuje [AGENTS §12](../../AGENTS.md). W razie sprzeczności z dawnymi raportami lub planem Draft PR rozstrzygają aktualna procedura oraz rzeczywisty [workflow](../../.github/workflows/preflight-js.yml).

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
Przy wznowieniu zastosuj [AGENTS §1 i §7](../../AGENTS.md). Przed Ready potwierdź dokładne HEAD/BASE, decyzje i rzeczywisty workflow.

### Monitorowanie GitHub Actions — 25.12.2026

W trakcie aktywnej obserwacji jeden wykonawca grupuje odczyty statusu dla właściwego PR, SHA i próby, domyślnie co **60 sekund**. Preferuj zdarzenie lub istniejące powiadomienie. Pierwszy odczyt, nowy SHA, zdarzenie końcowe, błąd lub pytanie właściciela uzasadniają wcześniejszą kontrolę. Przy kolejce wydłuż odstęp i respektuj ograniczenia API.

Zacznij od statusu zbiorczego. Zadania pobieraj przy zmianie fazy, blokadzie lub potrzebie dowodu. Po FAIL pobierz wynik wadliwego kroku według [TESTING §3](TESTING.md), zachowaj identyfikator próby i link. Przy tym samym wyniku użyj poprzedniego wycinka. Brak dowodu dla obowiązkowej grupy wymaga wyjaśnienia. Bez powtórnych pełnych pobrań i relacji z każdego odpytywania. Częstotliwość odczytów agenta nie zmienia czasów oczekiwania wewnątrz workflow, warunków naprawy, merge ani weryfikacji publikacji.

## 16. Aktualizacja i organizacja wykonania

Stosuj [DELIVERY §16](DELIVERY.md) przed zmianą klienta, oceną rozrostu modułów, kosztu i czasu CI oraz odbiorem wersji.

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
