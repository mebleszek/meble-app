# Dalsze etapy pracy na urządzeniach

[Zasady wspólne i P0](LOCAL_FIRST_ROADMAP.md). Kolejność z [planu głównego](../../ROADMAP.md). Dawne etykiety wykonania nie rozstrzygają aktualnego stanu. Podgląd klienta wymaga osobnego zakresu.

## P1 — inteligentna synchronizacja

**Status: W TRAKCIE — CODE_READY dla zatwierdzonego zakresu bez UI, CI_PENDING / RELEASE_BLOCKED (zgoda 21.11.2026).** Zatwierdzony zakres nie zmienia UI. Ręczne „Synchronizuj teraz” ma przygotowane jawne API; dodanie lub podłączenie przycisku wymaga osobnej zgody na UI. P2 pozostaje PLAN.

**Uzupełnienie AUTH, 21.11.2026.** Stos właściciela ujawnił pozostawienie połączeń i obserwatorów starej lease po nowym zatwierdzeniu. Test bootstrapu RED→GREEN; nowa lease wymaga rebind, stare callbacki są odpinane, a revoked oznacza unconfirmed bez osłabiania guardów. Brak zmian UI/Rules i Firebase LIVE. CI_PENDING / PHONE_PENDING; rzeczywisty scenariusz DEMO reauth/dotyk/delivery 1/1 PASS. [Dowody](../../tools/reports/exit-reopen-investor-20261121.md).

**Odbiór i regresja Wyjdź, 21.11.2026.** P1 opublikowano przez PR #155: #1368 PASS i exact Pages dla `662fb163da73e1990f69c376eb4f5b61fa161cd6`. Nowe zgłoszenie telefonu nadal wymaga potwierdzenia przyczyny. W DEMO wykryto i naprawiono rozdzielenie czystego Wyjdź na dwa checkpointy: teraz sesja i nawigacja zatwierdzają się atomowo, bez okna dla incoming między nimi. Nowe negatywy abortu i realne ponowne otwieranie/Projekty należą do istniejącego obowiązkowego CI. Bez zmian UI, reguł synchronizacji 2/5 minut i Firebase LIVE. [Dowody i ograniczenia](../../tools/reports/exit-reopen-investor-20261121.md).

**Aktualizacja #1367, 21.11.2026.** Po zatwierdzonej jednej próbie PR #155 Ready: 75 PASS / 6 FAIL / 2 SKIPPED, bez merge/Pages. Naprawa testowego flush offline i kolejności nawigacji oraz rzeczywistej regresji P1: wykrycie przejętego edytora przed odroczeniem queued po restarcie. Odczyt nie publikuje danych; CAS i istniejące recovery pozostają. Celowane normal-clean/staging/signed-clean 3/3 i P1 timer/delivery 2/2 PASS; kontrole cache, CI, manifestu i aktualizacji SW PASS. CI_PENDING / RELEASE_BLOCKED. Optymalizacja CI zachowuje wszystkie asercje, 36 grup i rzeczywisty timer 120 s; cache publicznych zależności i kalibracja według pomiarów nie są gwarancją celu 4 minut. [Dowody i ograniczenia](../../tools/reports/preflight-1367-repair-speed-20261121.md). Nowe CI/wydanie wymaga osobnej zgody na nowe SHA.

**Cel i kontrakt.** Każde główne Zapisz najpierw potwierdza atomowy commit projektu, obrazu aplikacji, RAW i kolejki w IndexedDB. Tylko kolejne zwykłe zapisy tego samego projektu-pomieszczenia mogą być grupowane: 2 minuty bez nowego zapisu, maksymalnie 5 minut od pierwszego oczekującego zapisu przy działającej aplikacji i dostępnym połączeniu. Wyjdź rozpoczyna wcześniejszą próbę i zwalnia blokadę dopiero po rzeczywistym ACK. Zawieszenie karty i offline nie gwarantują wykonania timera; wznowienie ponownie sprawdza trwały termin. Zmiana zegara wstecz nie przedłuża oczekiwania bez końca.

**WDROŻONE na gałęzi.** Metadane terminu i zastąpienie wyłącznie ostatniej operacji queued są częścią tej samej transakcji. Pełna zastąpiona operacja pozostaje w archiwum control, wraz z dotychczasowym chronionym RAW; archiwum nie jest ACK. Zachowane identyfikatory operacji odmawiają ponownego użycia z inną treścią. Zmiana urządzenia/epoch, CAS, pinów katalogów, historii, zależności lub recovery wyklucza takie scalanie. Zastąpienie queued w trakcie odczytowego prepare jest rozpoznawane tylko po dokładnym archiwum i RAW; porzucony pakiet nie wykonuje WRITE, a najnowszy jest ponownie planowany. Nieznany konflikt nadal odmawia. inflight/uncertain nie są scalane ani ślepo odtwarzane. Zapis kartoteki, katalogów, początkowego projektu oraz operacje statusów/usuwania i niezmienne oferty pozostają poza opóźnieniem. Źródła nowej oferty kończą oczekującą zatwierdzoną partię przed odczytem potwierdzonych pinów; walidacja źródeł, historii i cen pozostaje obowiązkowa. localOnly i szkice szafek bez głównego Zapisz nie zyskują operacji synchronizacji.

**Kryteria odbioru i testy.** Zegar jednostkowy sprawdza 2/5 minut, późniejsze zapisy, jawny flush, handover, cofnięcie zegara, offline/wake i cleanup. Rzeczywisty Chromium/IndexedDB sprawdza restart, abort, RAW, idempotencję oraz nietykalność inflight/uncertain. Cztery osobne obowiązkowe segmenty DEMO obejmują rzeczywisty timer i równoległe pomieszczenia oraz Wyjdź, crash przed ACK, offline/restart i źródła niezmiennej oferty. Lokalnie PASS: 4/4 scenariusze UI DEMO (timer, dostarczenie/ACK/offline, podpisana wycena i wycena po restarcie niewysłanego zapisu), room-storage 5/5, kopia ratunkowa 12/12, zegar 2/5 minut i regresje CAS/scoped-wake. Nowe archiwum ma ścisłą walidację w odczytowej kopii ratunkowej; nie może udawać ACK. Pełny Preflight i fizyczny odbiór nowej wersji pozostają odrębnymi bramkami; wcześniejszy P0-B PASS nie jest P1 PASS.

**Ryzyka.** Opóźnienie timera przez system, konflikty po dłuższym offline i brak kontaktu z serwerem nie oznaczają potwierdzenia wysyłki. Archiwum zwiększa lokalny rozmiar danych i nie jest automatycznie czyszczone. Nie ma gwarancji wysyłki po zamknięciu aplikacji; zatwierdzone dane, kolejka i terminy muszą przetrwać restart. Niewysłane zmiany pozostają wyłącznie na swoim urządzeniu do ACK. Bez zmian Rules, schematu Firestore, płatnych usług i aktywacji LIVE w tym pakiecie.

## P2 — wskaźnik synchronizacji

**Status: PLAN.**

**Cel.** Wskaźnik po **prawej stronie nazwy pomieszczenia**. Stany: **szkic lokalny**, **oczekuje**, **zsynchronizowano**, **wymaga uwagi**. Kliknięcie pokazuje szczegóły. Menu główne pokazuje status zbiorczy.

**Kryteria odbioru.** Wskaźnik odróżnia trwały szkic, operację w kolejce, potwierdzony ACK i stan wymagający działania. Inne urządzenia pokazują ostatnią potwierdzoną rewizję i ostatni znany stan edytora. Opis jednoznacznie wskazuje zakres wiedzy urządzenia o niewysłanych zmianach.

**Ryzyka.** Pozorny sukces, mylenie ostatniej znanej rewizji z bieżącą edycją, nadmiar komunikatów.

## Później — podgląd online dla klienta

**Status: PLAN.**

**Cel.** Odrębny podgląd projektu dla klienta, niezależny od trwałej synchronizacji.

**Kryteria odbioru.** Przed implementacją ustalić zakres udostępnianych danych i reguły dostępu. Podgląd nie zmienia szkicu, kolejki ani zaakceptowanych ofert.

**Ryzyka.** Ujawnienie roboczej rewizji lub danych właściciela, powiązanie podglądu z uprawnieniami edytora.
