# AGENTS.md — Meble-App

## 1. Start i zgoda

Obowiązuje też w nowych wątkach. Na początku zadania obowiązkowo AGENTS i cały aktywny [CURRENT_STATE](CURRENT_STATE.md). Wykorzystaj dostępną treść tej samej wersji. Przed analizą, propozycją, zmianą lub wydaniem sprawdź wcześniejsze decyzje, właściwy fragment planu i faktyczny Git (main, HEAD/BASE, gałąź, właściwe PR/CI/Pages). GitHub rozstrzyga stan wydania. Nie proś o odtwarzanie znanych ustaleń.

Decyzje 15 i 19.11.2026. Codex diagnozuje i proponuje prostym językiem zakres, cel, pliki, skutki uboczne i sprawdzenie. Do zatwierdzenia tylko analiza. „Do dzieła” uruchamia uzgodniony pakiet. Bez ponawiania tej samej zgody. Zachowuj obowiązujące ograniczenia prywatności i bezpieczeństwa także przy pilnym zadaniu. Dodatek, sprzeczność, brak reguły biznesowej, utrata danych lub zagrożenie bezpieczeństwa → STOP w zagrożonym zakresie, dowód, wpływ, rekomendacja i decyzja właściciela. Poza pakietem właściciel zatwierdza osobno każdą poprawkę. Ustalenie w rozmowie nie upoważnia do zapisu w GitHubie.

Raportuj **USTALONE → WDROŻONE → BRAKUJE → PROPONOWANE**. Porównaj wykonanie z całym zakresem. Oddziel decyzję, kod, testy, publikację i odbiór sprzętowy. Nie zmieniaj przyjętej kolejności ani kontraktu po cichu. Przy rozbieżności pokaż dotychczasową decyzję, kod, konsekwencje i ryzyko zmiany. Poprzedni plan obowiązuje do świadomej decyzji.

## 2. Jeden pakiet

Bez obowiązku niezależnego audytu GPT. Brak dostępu = BLOCKED i jedno praktyczne odblokowanie bez obchodzenia ochrony.
Jeden wykonawca, największy spójny i odwracalny zakres, bez pobocznego porządkowania kodu. Chroń zgodność projektów, ofert i ustawień. Kwestionuj błędne założenia, oceniaj korzyść dla stolarni. Drugi wykonawca tylko dla uzgodnionej luki, bez równoległych edycji. Szczegóły i odpowiedzialność w [COLLABORATION](docs/agents/COLLABORATION.md).

## 3. Testy
Przed doborem kontroli, przy FAIL i przed raportem stosuj [TESTING](docs/agents/TESTING.md). Tam są obowiązujące zasady doboru, powtarzania, logów i CI. Oszczędności nie znoszą wymaganych dowodów.

Nie obchodź zabezpieczeń dla zielonego wyniku. Syntetyczny przypadek nie potwierdza prawdziwych danych. Chromium nie zastępuje telefonu.

## 4. Wycena
Przy zmianie ilości, kosztu, czasu, cennika lub oferty obowiązuje [PRICING](docs/agents/PRICING.md). Jeden kalkulator WYCENY, CZYNNOŚCI i HARMONOGRAMU, jawne edytowalne reguły, zamrożone oferty. Bez ukrytych stawek i zmian w tle.

## 5–6 i 8. Dane i dostęp
Przed zapisem, odzyskiwaniem, diagnostyką, logowaniem lub zmianą modelu przeczytaj właściwą część [DATA](docs/agents/DATA.md). Zawsze chroń oryginalne cenniki, katalogi, zamienniki, RAW, IndexedDB, oferty, szkice i kolejkę offline. Zachowuj Zapisz/Anuluj, jeden autorytet projektu i LOCAL-FIRST. Bez resetu, utraty danych, kasowania starszych pól ani ukrytej migracji. Zgody na kod, UI, odczyt, wydanie i operację LIVE są rozłączne.

## 7. Jak dobierać kontekst
Po starcie wyszukaj nagłówki i symbole, odczytaj tylko potrzebne sekcje, kontrakty, zależności oraz kryteria odbioru. Dobierz łącznie wszystkie dotknięte domeny. [ROADMAP](ROADMAP.md) dla kolejności i decyzji, [mapa zależności](DEPENDENCY_MAP.md) dla wpływu, [baza regresji](TEST_BASELINE.md) dla kontroli. Archiwum tylko po konkretny dowód, zgodę, dawny kontrakt lub wyjaśnienie rozbieżności. Nie odtwarzaj zakończonych audytów bez nowej przyczyny.

Jeżeli treść pozostaje w kontekście i wersja jest ta sama, użyj jej. Przy wznowieniu porównaj SHA lub skrót treści, uwzględnij niezapisany diff. Po zmianie czytaj różnicę i odpowiednią sekcję. Po utracie kontekstu odtwórz oba pliki startowe i wymagane zasady. Nowe ryzyko, zmiana zakresu, dostępu lub sprzeczność wymagają ponownego sprawdzenia właściwych źródeł. README/DEV mogą być historyczne.

## 9–10. Wynik

`CODE_READY`: uzgodniony zakres bez zmian pobocznych; dane/kompatybilność lub uzgodniona migracja zachowane; regresje przygotowane, diff sprawdzony, weryfikacja przypisana, braki ujawnione. Nie potwierdza jakości/produkcji.

[Statusy i odbiór](docs/agents/TESTING.md) rozstrzygają, co wolno zgłosić. Właściciel dostaje krótki wynik, stan publiczny, blokadę i jeden kolejny krok. Dowody techniczne pod linkiem.

## 11. Granice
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

## 12. Wydanie

Zasady procedury z 15 i 21.10 oraz 05.12.2026 stosuj do zatwierdzonego HEAD/BASE. Obcy ruch HEAD/BASE lub poszerzenie zakresu wymaga decyzji.

Wydanie wymaga osobnej zgody. Przed propozycją Ready lub obsługą wydania przeczytaj [RELEASE](docs/agents/RELEASE.md), decyzje i rzeczywisty [workflow](.github/workflows/preflight-js.yml). Obowiązuje zatwierdzona procedura dla dokładnych SHA wraz z naprawami w zakresie wydania, automatycznym scaleniem i potwierdzeniem publicznych plików. Bez ręcznego merge ani omijania bramek. Obserwacja CI jest tylko do odczytu.

## 13. UI/UX
**UI/UX:** bez wcześniejszej konkretnej zgody nie dodawaj, nie usuwaj, nie ukrywaj, nie przenoś ani nie przemianowuj przycisków, pól, etykiet, modali, akordeonów, układu, wyglądu, nawigacji i zachowania interakcji. Zgoda na element nie obejmuje zakładki; zmiana logiki nie upoważnia do ulepszania UI. Jedyny wyjątek naprawczy B: niezbędne przywrócenie jednoznacznie wcześniej zaakceptowanego zachowania w zatwierdzonej naprawie, bez nowych funkcji, kroków, wyglądu czy własnych ulepszeń ergonomii. Niejednoznaczność = STOP i decyzja właściciela.

Przy zatwierdzonej zmianie UI kopiuj cały odpowiedni wzorzec z **trybik → Wzorce UI** ([dev_ui_patterns.html](dev_ui_patterns.html)): wygląd, strukturę, klasy, stany i zachowanie, bez lokalnych wariantów. Brak wzorca = najpierw decyzja właściciela; zatwierdzony nowy element dodaj też do galerii. Wzorzec nie rozszerza zgody.

## 14–15. Role i aktualizacja
Właściciel decyduje o biznesie, zakresie, wydaniu, produkcji i odbiorze. Procedura [współpracy](docs/agents/COLLABORATION.md) określa role, wznowienie i zapis w jedynym bieżącym dzienniku.

## 16–17. Aktualizacje i kierunek
Przed zmianami zasobów, aktualizatora lub wielkości modułu stosuj [DELIVERY §16](docs/agents/DELIVERY.md). Bez przeładowania niezapisanej edycji lub niepotwierdzonego offline. Bezpieczna synchronizacja urządzeń ma pierwszeństwo. FREE-FIRST, 0 zł obowiązkowych opłat, koszt wymaga osobnej decyzji. Granice produkcji w DATA §17.

## 18. Kontrola rozrostu
Przed zamknięciem pakietu obowiązuje [kontrola dokumentów](docs/agents/COLLABORATION.md#kontrola-rozrostu). Zastępuj nieaktualne informacje. Każda reguła ma jedno miejsce do edycji. [Historia decyzji i numeracji](docs/archive/AGENTS_20261225.md) (tylko do weryfikacji wcześniejszych decyzji). Odsyłacze w tym pliku wskazują obowiązkowe procedury, bez rozszerzenia zgód.

## 19–20. Przekazanie

Po implementacji/kontrolach celowanych/dzienniku i raporcie: commit/push gałęzi, potwierdzenie CLEAN i świeżych zdalnych 40-znakowych HEAD/BASE main. Dla dokumentacji wystarcza kontrola diffu, bez testów aplikacji bez nowej przyczyny.

[Szablon techniczny](docs/agents/RELEASE.md) stosuj przy przekazaniu pracy innemu wykonawcy. W odpowiedzi właścicielowi stosuj §9. Przy zmianie SHA aktualizuj dowody i stosuj §12.

Codex przygotowuje kompletny, sprawdzony pakiet. GPT obsługuje wyłącznie wydanie po osobnej zgodzie na dokładne SHA. Bez wymaganej konsultacji lub audytu GPT i bez samodzielnego uruchamiania Actions/merge/Firebase LIVE.
