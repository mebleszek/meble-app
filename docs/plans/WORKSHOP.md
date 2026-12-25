# Warsztat — kryteria i decyzje

[Plan główny](../../ROADMAP.md) · [Stan i granice zgody](../../CURRENT_STATE.md). Czytaj właściwe kryteria i zależności. Datowane statusy dotyczą dnia ustalenia. Kolejność bieżąca z planu głównego, reguły pracy z AGENTS.

## Raport 01–39 • odbiór 14.12.2026

Po pakietach #230–237 kontrola obejmuje rozchód odcinków LED, podgląd przypisania faktury, źródła i kompletność wyniku, rozbicie odchyleń od planu, faktyczną dostępność ekip oraz pomoc w ustawieniach. Granice i odniesienia do poprzednich pakietów opisano w CURRENT_STATE.md. Symulacja pozostaje osobna od harmonogramów i stawek.

## Analiza finansowa stolarni — uzgodnienie 04.12.2026

Rozbudowa istniejących Kosztów firmy, sugerowane stawki brutto i osobne rozliczenie planu oraz wykonania przyjętych ofert. W WYCENIE przewidywany wynik otwierany na życzenie. Zatwierdzanie cen odbywa się w Stawkach i przerwach. Stan przygotowania pakietu i przypadek liczbowy opisuje CURRENT_STATE.

**Zgoda właściciela 13.12.2026 — raport 39 ustaleń, pierwsza paczka.** Wdrożenie dotyczy składów i kosztów ekip, jednoznacznego rozliczenia dni montażowych, kosztów jednorazowych, stawek cięcia i cięcia zewnętrznego oraz korekt PCV, akcesoriów, czynności ręcznych i montażu sprzętów. W kolejnych paczkach pozostają między innymi import faktur, odrębne rozliczenie rabatów i nowych kosztów bezpośrednich, pełna historia miesięczna, powiązanie pojazdów i załadunku z kalkulacją, rezerwacje magazynowe oraz pozostałe usprawnienia Studio, ROZRYSU i statystyk. Zgoda na publikację pozostaje osobną decyzją dla gotowego pakietu.

**Kolejna paczka raportu 39 ustaleń.** M02–M03 obejmują wspólny silnik rozkroju i wybór źródła cięcia w Studio. Punkt 36 obejmuje przekazanie liczby kursów do harmonogramu oraz ręczną korektę. Rozliczenie kilometrów nadal korzysta z istniejącej trasy i cennika. Osobne profile kosztowe pojazdów F08 pozostają otwarte. R09 obejmuje osobny materiał, czas i obwód zabezpieczania wycięć, a F05 pokazuje wykonane czynności w harmonogramie. Pozostałe warunki odbioru z raportu trafiają do kolejnych paczek objętych poleceniem właściciela.

**Pakiet rabatów, kosztów dodatkowych i reguł.** F06 rozdziela okna, dodaje pozycje zakupu i świadome wykorzystanie istniejących danych. R06 obejmuje progi ułamkowe, a R07 przeliczenie kwoty na normę i zachowanie czasu bez opłaty. Konwersja istniejących pozycji kwotowych nadal wymaga ustalenia ich przeznaczenia. R09 obejmuje ręczny wybór normy dla rur, przepustów i kratek. E02 nalicza czyścik ze wspólnego rozkroju, wraz z materiałem użytym z zapasów. Punkt 39 wprowadza podział dostępnych funkcji oraz ich ikony. Pozostałe osobne kafelki pojawią się razem z odpowiadającymi im widokami.

**Pakiet wyposażenia i materiałów eksploatacyjnych.** E01 korzysta z danych pakowania albo wymiarów elementów, E03–E04 obejmują historię zakupów drobnicy, E05 rezerwę na wymianę i serwis sprzętu. 38A porównuje warianty zatrudnienia przy ograniczeniach ekipy, stanowisk i popytu. Kolejka z aplikacji obejmuje przyjęte roboty z użytecznym rozliczeniem. Otwarte są powiązania zakupów wielomiesięcznych, modele dostaw z hurtowni i pozostałe osobne widoki z raportu.

**Samochody i kursy.** F08 i 36 obejmują powiązanie kosztu kilometra z pomiarami, dostawą, montażem i wyborem auta w symulatorze. R08 wprowadza osobne dostawy płyt i akcesoriów z możliwością nadpisania liczby. Ustawienia firmy po okresach i rozliczenia rzeczywistych wydatków na transport pozostają powiązane z F09 i S01.

**Materiał i cenniki.** F07 uzupełnia wskazane braki cen zakupu, M01 warianty uchwytów, a M04 materiał panelu LED w rysunku i kalkulacji. R02 umożliwia przeniesienie powiązanych czynności przed wyłączeniem stawki. R04 dodaje ilości z geometrii blatów, cokołów, wycięć i frezowań. R05 rozdziela masę rozłączonych elementów oraz jedno pakowanie korpusu szufladowego.

**Rozliczenia i okresy.** F09 obejmuje datowane koszty cykliczne, składy ekip i parametry wynagrodzeń. S01 prowadzi eksport do zewnętrznej analizy i zatwierdzanie części faktur. S02–S03 obejmują wykonanie warsztatu, montażu, pomocnika oraz oddzielne godziny pomiaru, projektu, transportu i wnoszenia. Statystyki pokazują kompletność danych osobno dla czasu i wyniku finansowego.

**Magazyn.** Punkt 37 dodaje kategorie i porównanie potrzebnych odcinków z fizycznym zapasem. Pozycje użyte w ROZRYSIE i materiały przypisane do zakupu można rozliczyć po wskazaniu partii.

**Dostawy i źródła robocze.** R08 rozlicza oddzielne dostawy bez wprowadzania odrzuconych dodatkowych norm. R04 dodaje źródła wspólnego planu z rysunku, R02 zapewnia przekierowanie czynności przed dezaktywacją stawki. Całościowa kontrola pozostałych źródeł i pomiary wydajności z R03 pozostają planem dalszej kontroli.

> **Jak czytać:** `ROADMAP.md` przechowuje plan, zależności i decyzje przyszłe. **Aktualny stan wykonania, zaliczone CI/Pages, blokery i jeden następny ruch są wyłącznie w [CURRENT_STATE.md](../../CURRENT_STATE.md)**. Nie aktualizować obu plików równoległymi kopiami statusów. Starsze sekcje poniżej są historią planowania i nie anulują późniejszych wydań.

## Dostawa i pojemność pojazdu — decyzja właściciela 07.11.2026

**Przyszły zakres, bez implementacji estymatora teraz:** szacowanie liczby kursów na podstawie pojemności ładunkowej pojazdu i kubatury mebli. Właściciel doprecyzował: ekipa dwóch monterów jedzie z meblami i montuje tego samego dnia; dostawa, wnoszenie i montaż współdzielą przejazd. Załadunek i rozładunek to **łącznie 5 minut na korpus**, jednorazowo według aktualnej stawki montażowej obejmującej dwie osoby. To zastępuje proponowane wcześniej stałe 30 minut/opłatę na pomieszczenie — nie naliczać obu. Przejazdy wyznacza wspólny harmonogram montażu, nie liczba checkboxów lub pomieszczeń; czas jazdy i ewentualne km mają istniejące pozycje. Nowy estymator wymaga osobnego zatwierdzenia modelu, danych pojazdu i testów.

## LED i poziomowanie — decyzje właściciela 05.11.2026

**LED odłożone do RYSUNKU — bez implementacji w bieżącym pakiecie norm.** Prace warsztatowe: frezowanie, lutowanie, montaż profilu aluminiowego i wklejanie LED, przygotowanie paneli LED i oświetlenia wnętrza szafek. Prace montażowe: dopasowanie/montaż paneli u klienta, podłączenie przewodów do zasilacza i zasilacza do gniazdka. RYSUNEK ma dostarczyć rzeczywiste odcinki, profile, panele i punkty podłączeń; nie wyprowadzać ich z nazw szafek ani zgadywanych długości. Normy z PDF pozostają źródłem przyszłego zakresu, bez nowych liczników lub zmian UI teraz.

Poziomowanie obecnie dotyczy wyłącznie szafek na nóżkach lub zawieszkach. Nie planować podkładania pod inne szafki. Małe regulatory meblowe mogą zostać dodane w przyszłości, po osobnej decyzji o ich modelu i ilościach.
