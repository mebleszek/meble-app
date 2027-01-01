# Kontrakt reguł WYCENY

## Projektant kuchni · 23.12.2026

Wycena przez estimateLayout i istniejące kalkulatory. Zmiana profilu zmienia konkretne elementy. Dopasowanie budżetu przyjmuje wyłącznie przeliczone obniżki, zachowuje blokady i wejściowy wariant. Pozycje startowe ze statusem review są szacunkami. Simal ma 50% narzutu, gotowa ramka z wypełnieniem zastępuje formatkę frontu, półki szklane zastępują półki płytowe. HPL ma osobny koszt materiału i obróbkę 1000 zł brutto z narzutem 20% za odcinek. Każdy zawieszany korpus z luzem 0–29 mm otrzymuje 15 minut utrudnionego montażu. Pomiar od korpusu niezależnie od wydłużenia frontu. Decyduje geometria obecnej wyceny. Bez przeliczania zapisanych ofert.


### Szkło i odbiory od dostawców • 22.12.2026

W całej wycenie licz jeden automatyczny kurs na identyfikator aktywnego dostawcy. Przy wspólnym odbiorze płyt i akcesoriów stosuj wyższą z dwóch ustawionych stawek. Przy remisie pokaż kurs przy płytach. Zachowaj ręczną liczbę kursów, także zero, oraz ostrzeżenia o brakach dostawców.

Simal dostarcza gotowe fronty z wypełnieniem, lustra 4 mm i półki 6 mm. Każda pozycja ma cenę zakupu brutto za m² i narzut 50%. Nie doliczaj ponownie szkła do gotowego frontu. Stawki startowe wymagają potwierdzenia. Dla F11 przyjęto front porównawczy 600 × 1200 mm, czyli 5 mb profilu na m². W [cenniku porównawczym z 2022 r.](https://www.stolmar-astin.pl/download/pdf/cenniki/Cennik%20ramki.pdf#page=3) czarny A-3/A18 kosztował 85 zł netto/mb, lustro 145 zł netto/m², podstawowy Lacobel 195 zł netto/m². Po doliczeniu 23% VAT i zaokrągleniu do dziesiątek daje to 700 i 760 zł brutto/m². Simal nie potwierdził tych cen ani zgodności profili. F1 przyjęto według szacunku właściciela, a półkę na poziomie ceny lustra.

### Zapisane układy • 15.12.2026

Cena brutto zapisana przy nazwanym wariancie ma charakter orientacyjny. Braki cen oznaczają wynik częściowy, błąd kalkulacji pozwala zachować geometrię z pustą kwotą. „Przelicz dziś” liczy na kopii za pomocą estimateLayout. Historyczna cena pozostaje dostępna. Do produkcji i zwykłej wyceny trafia wyłącznie aktywna zabudowa. Zmiana aktywnego układu wymaga potwierdzenia.

### Kalkulacja wariantu kuchni • 14.12.2026

Porównuj pełną WYCENĘ jednego pomieszczenia z korpusami i frontami, włącznie z usługami wynikającymi z bieżących ustawień. W trybie uzupełniania wlicz istniejące elementy. Przy projektowaniu od nowa uwzględnij wyłącznie nową zabudowę na zachowanym pomiarze. estimateLayout przyjmuje kopię pomieszczenia. Podmiana źródła dotyczy tylko synchronicznych odczytów i kończy się w finally przed oczekiwaniem na wynik optymalizatora. Nie twórz ofert, potwierdzeń, rezerwacji ani zapisów przy przeglądaniu. Zmiana formularza lub zamknięcie unieważnia wyliczenia. Po zastosowaniu obowiązuje zwykła WYCENA.

Cargo, szuflady, LED i podnośniki korzystają ze swoich reguł. Opcjonalna dopłata layoutExtra jest jedną pozycją wyposażenia na daną szafkę. Wybór z cennika odczytuje konkretny identyfikator. Alternatywą jest jawna cena brutto podana przez użytkownika, bez zakładania kosztu zakupu. Przeszklenie jest dopłatą do zwykłego frontu. Nie wybieraj niepełnych cen jako mieszczących się w budżecie. Historia pozostaje zamrożona.

### Rozliczenie LED • 14.12.2026

Przechowaj długości cięć razem z wymiarem jednostki handlowej, jeśli jest znany. Po rozchodzie pakuj ponownie tylko według utrwalonej listy cięć i potwierdzonych odcinków. Dla 3 × 1100 mm z profili 2000 mm po wykorzystaniu jednego odcinka 1100 mm pozostają do kupienia 2 profile (4 m). Zakup z faktury zastępuje odpowiednią część tych 4 m. Koszt pobranego odcinka zależy od pochodzenia. Odmów przydziału ponad pozostałe zapotrzebowanie. Bez zmiany ceny klienta, automatycznej rezerwacji i ponownego odczytu bieżącego magazynu dla historii.

Szczegóły obowiązujących zasad z [AGENTS.md](../../AGENTS.md); dokument jest jego częścią, nie osobnym źródłem zgód. Numeracja § odsyła do AGENTS.md. Czytaj tylko przy pracy objętej poniższym zakresem. Przeniesione procedury zachowują daty decyzji.

## 4. Logika biznesowa ma pierwszeństwo przed „ładniejszym kodem”

Meble-App odwzorowuje rzeczywistą pracę stolarni. Nie zgaduj reguł dotyczących m.in.:

- WYCENY,
- materiałów,
- robocizny,
- zawiasów,
- szuflad i prowadnic,
- okuć,
- transportu i wnoszenia,
- kosztów firmy,
- ofert i snapshotów.

Jeżeli reguła biznesowa nie wynika jednoznacznie z aktualnego kodu, testów lub dokumentacji, zatrzymaj się i zapytaj użytkownika zamiast przyjmować własne założenie.

### Jedno źródło reguł WYCENY — decyzja właściciela 08.11.2026

WYCENA, CZYNNOŚCI i HARMONOGRAM muszą korzystać ze wspólnego kalkulatora oraz aktualnych, jawnych reguł cennika. Kod ustala fakty i ilości; nie może potajemnie zastępować stawki, formuły, czasu startowego, progów, kroków, mnożnika, warunków ani zakresu naliczania własnym wyliczeniem. Wszystkie parametry wpływające na koszt lub normoczas muszą być widoczne i ustawiane we właściwym cenniku/ustawieniach, ze wskazanym źródłem, bez niezależnej ukrytej kopii wartości. Techniczne przeliczenia jednostek nie są osobnymi normami biznesowymi.

Gdy właściciel zmienia zasadę (np. wnoszenie według stawki montażowej dwóch osób), należy zmienić właściwą istniejącą definicję reguły w zatwierdzonym zakresie i zapewnić odczyt tej definicji przez kalkulator. Nie wolno zostawić w formularzu 80 zł/h, a naliczać w automacie 250 zł/h. Ustawienie pochodne, np. cena kilometra z paliwa, musi mieć jedno jawne powiązanie z regułą; samo nadpisanie lokalnej kopii definicji w WYCENIE nie zapewnia spójności interfejsu.

Każdą taką zmianę sprawdzaj od edycji reguły przez LOCAL-FIRST do ilości/czasu/kosztu, harmonogramu i zapisu nowej oferty. Sprawdź zero, warunki, mnożnik, zakres i brak podwójnego naliczania. Istniejące oferty pozostają zamrożone. Nie nadpisuj indywidualnych reguł w tle; potrzebną aktualizację istniejących danych przygotuj do osobnego, jawnego zatwierdzenia. Wykryte obecne odstępstwa podlegają diagnozie i decyzji właściciela — ta zasada nie upoważnia do hurtowej naprawy, migracji ani zmian UI.

### Automaty i dodatki — decyzja właściciela 11.11.2026

Standardowe prace wynikające z konstrukcji szafki, szuflad, frontów, okuć i AGD są naliczane automatycznie. Ręczne czynności, np. otwór Ø60 lub wycięcie na rury, są dodatkami i nigdy nie zastępują ani nie wyłączają automatów. Oba selektory korzystają ze wspólnej kwalifikacji według powiązania źródła ilości, zakresu i tożsamości operacji; samo `internalOnly` nie rozstrzyga, bo występuje także w dodatkach. Historyczne przypisania pozostają zapisane, ale nie przejmują automatu ani nie naliczają go drugi raz. Systemowa ochrona przed dublowaniem i konfliktami tej samej operacji pozostaje obowiązkowa.

Jawne `fixedPrice:0` oznacza zero w kalkulatorze, opisie i ręcznej pozycji. Potwierdzona ilość 0 oraz poprawnie niespełniony warunek nie są brakiem danych. Brak wymaganej ilości/warunku lub konflikt automatyki w wybranym zakresie blokuje utworzenie nowej zaniżonej wyceny; nie przelicza starych ofert. Zachowuj zatwierdzone zakresy naliczania i wybór usług. Transport nadal liczy istniejąca ścieżka oferty, nie każda szafka.

W materiale tryb ręcznej ceny ukrywa Narzut (%), a zakup + narzut go pokazuje. Przełączanie zachowuje wpisane wartości i zmienia podgląd bez zapisu katalogu ani nadpisywania ceny ręcznej. Cenę pochodną utrwala wyłącznie jawny Zapisz z istniejącym potwierdzeniem; 299 zł + 50% = 448,50 zł, różnica +149,50 zł. Decyzja nie dodaje norm/cen, migracji ani zgody na zmianę innych elementów UI.

Doprecyzowanie QA 11.11: sam zakres `room`, `quote` lub `day` nie czyni pozycji automatem. Ręczne dodatki mogą korzystać z tych zakresów; systemowa przerwa `labor_daily_break` pozostaje automatyczna dzięki zatwierdzonej definicji. Dla trybów `fixed` i `advanced` formularz pokazuje faktyczną kwotę stałą (`fixedPrice`, jeśli podana), a świadomy zapis ujednolica ją z edytowaną ceną; zero da się zachować i później zmienić.

### Tryb AUTOMAT / RĘCZNA — decyzja właściciela 11.11.2026

W formularzu CZYNNOŚCI tryb jest jawny i niezależny od `billingScope`. Nowe własne czynności są domyślnie ręczne. Przełączenie na automat wymaga aktywnego, liczbowego źródła ilości obsługiwanego przez silnik szafki; bez niego zapis jest blokowany. Źródła transportu i wnoszenia korzystają z osobnych istniejących automatów i nie są dozwolone dla własnego automatu ogólnego. Ręczna czynność nie nalicza się automatycznie, nawet gdy jej rekord zawiera starsze źródło ilości.

Zatwierdzone automaty fabryczne rozpoznaje się wyłącznie przez kanoniczny identyfikator i zatwierdzoną fabryczną definicję, a nie przez nazwę, etykietę ani zmienialne parametry. Formularz pokazuje `AUTOMAT FABRYCZNY` w nieedytowalnym wyborze; użytkownik może modyfikować cenę, formułę, czas i pozostałe parametry, ale nie przełączyć trybu na ręczny. Fabryczne ręczne dodatki pozostają ręczne. Automat fabryczny nie może utracić wymaganego źródła ilości przy zmianie sposobu naliczania.

Katalog przechowuje opcjonalne `automationMode:'manual'|'automatic'` dla zapisanych definicji. Brak pola we wcześniejszej definicji własnej zachowuje dotychczasowe rozpoznawanie przez źródło ilości wyłącznie dla zgodności; przy otwarciu i zapisie formularza tryb staje się jawny. Fabryczne dane źródłowe pozostają bez dopisywania pola do rekordów domyślnych. Kontrakt 14 domen akceptuje nowe pole, bez uruchamiania synchronizacji i bez migracji istniejących danych.

## Katalog pozycji startowych

**Decyzja właściciela 23.12.2026:** nie dodawaj niekompletnych pozycji kupowanych. Cena zakupu brutto, jednostka, źródło i data są wymagane. Jeśli cena nie jest dostępna u znanych dostawców, przedstaw pozycję właścicielowi do decyzji. Jedna reguła aktualności: do 90 dni włącznie, bez klasyfikowania ceny jako szacunkowej w celu dodatkowego ostrzegania przed upływem terminu. Starsza cena lub brak wiarygodnej daty wymaga sprawdzenia. Użytkownik może zaakceptować wycenę mimo ostrzeżenia i pobrać zestawienie z bieżącej oferty albo całego cennika. Zachowuj historię, narzut, ręczną cenę sprzedaży i rabat dostawcy przy aktualizacji.

Przy dodawaniu materiału, okucia lub usługi ręcznie albo z pomocą AI sprawdź najpierw istniejący rekord. Szukaj po stabilnym ID oraz parze producent i SKU. Zachowaj istniejący identyfikator, także gdy zapis użytkownika ma inną nazwę. Przy nowej pozycji zapisz jednostkę i format, grubość, wariant, rozstaw, kierunek dekoru lub inne parametry wymagane do zastosowania. Jeżeli element techniczny podlega sprzedaży, połącz go z dokładną pozycją handlową.

Zapisuj oddzielnie dostawcę, cenę zakupu brutto, VAT, metodę sprzedaży i narzut oraz link i datę sprawdzenia. Porównaj ofertę z konkretnym SKU, wariantem i jednostką. Oszacowanie oznacz jako referencyjne i zapisz jego podstawę. Brak ceny zakupu pozostaw jawny. Przy aktualizacji dopisuj brakujące pozycje i wymieniaj wyłącznie identyczne dawne rekordy fabryczne. Zachowaj prywatne pozycje, świadome zera, ceny i istniejące oferty oraz sprawdź ponowne utworzenie katalogu i aktualizację funkcjonującego profilu.

## Wymiana kosztów faktur z AI

Pozostałą ilość można przyjąć w całości jako osobną partię magazynową o potwierdzonym wymiarze i pozycji z cennika. Jej koszt powstaje z pozostałej kwoty brutto dokumentu po uwzględnieniu odliczenia VAT. Przyjęta ilość zostaje zarezerwowana w dokumencie, a ewentualna korekta tej pozycji wymaga osobnego rozliczenia. Porównanie ceny zakupu jest dostępne dla już zapisanych faktur z jednoznacznym SKU i jednostką. Dla okucia obowiązuje także zgodność dostawcy cennikowego i stawki VAT. Zmiana zachowuje narzut, ręczną cenę sprzedaży i zapisane oferty.

W trybiku otwórz **Koszty firmy → Realizacje i historia wyników → Wymiana rozliczeń faktur z AI**. Pobierz plan zakupów do analizy zewnętrznej. Przekaż go wraz z dokumentami tylko wtedy, gdy chcesz użyć usługi zewnętrznej. Identyfikatory ofert i zakupów wybieraj z eksportu, a ilości i wartości wprowadzaj jako liczby JSON.

Oczekiwany plik to obiekt z polem `schema:"meble-invoices-1"` i tablicą `invoices`. Każdy dokument zawiera `supplier`, `number`, `date` w formacie RRRR-MM-DD oraz `lines`. Pozycja ma stabilne `id`, opcjonalne `sku`, `name`, `unit`, `quantity`, `gross`, `vat` i tablicę `assignments` z polami `jobId`, `purchaseId` oraz `quantity`. Dla nieprzypisanej pozycji użyj pustej tablicy. Jeśli dopasowanie lub jednostka budzi wątpliwość, pozostaw ilość do decyzji właściciela. Aplikacja sama dzieli grosze dokumentu, przelicza VAT, porównuje wynik i stosuje zatwierdzone kwoty po zapisie.

## Zakres projektu i rzeczywiste korpusy

Decyzja z 01.01.2027. W parametrach pomieszczenia można wybrać jeden zakres dodatkowy. Projektowanie od podstaw dodaje 5 minut specjalisty na rzeczywisty korpus. Adaptacja projektu klienta dodaje 1 minutę. Brak zaznaczenia i starsze projekty zostawiają samą dokumentację, która liczy 1 minutę od każdej rzeczywistej formatki. Pomiar i ustalenie koncepcji zachowują własne czynności. Stawki i przerwy pochodzą z cennika. Formularz nie oferuje mnożnika trudności. Dwa wcześniejsze fabryczne przeliczniki zapisano bez zmiany należności jako 37,5 i 120 minut. Edytowane reguły i wcześniejsze oferty pozostają zachowane.

Zmywarka i lodówka wolnostojąca bez obudowy nie tworzą korpusu. Pozostają przewidziane fronty, uchwyty, rzeczywiste boki, osobne nadstawki, podest lub obudowa. Rozpakowanie lodówki, piekarnika i zmywarki zajmuje po 15 minut, płyty, okapu i mikrofalówki po 5. Ustawienie wolnostojącej lodówki trwa 15 minut, osadzenie w korpusie 60 minut. Suwakowa korzysta z zawiasów meblowych Blum MODUL i zwykłych nawiertów. Przy nożycowej bez tych okuć montaż trwa dodatkowo 30 minut za front. Okap wysuwany wymaga 15 minut regulacji poza podstawowym montażem.

Cokół liczy 5 minut na metr długości montażowej. Rysunek ma pierwszeństwo przed ręczną długością. Rozkrój łączy potrzeby odcinków w mm, bez dodawania rzazu. Uszczelka w odcinkach 3 m, profile 2 i 3 m. Długi profil sygnalizuje łączenie. [MAGO, profil LINE 3 m](https://magolodz.pl/profile-led-oslonki-led/5024-profil-aluminiowy-led-klosz-przezroczysty-line-3-m-5900652144983.html) 32,94 zł brutto w dniu 01.01.2027, odbiór osobisty. Cena metra taśmy i profilu wynika z opakowania. Zakup obejmuje pełne opakowania. Rozchód wymaga decyzji użytkownika. Przyjęcie pozostałości z nowych zakupów jest osobne.

Osprzęt LED ma fabryczny narzut 100%. Warsztat nalicza przygotowanie 15 minut raz na oświetlone pomieszczenie, lutowanie 5 minut, wklejenie 1 minutę i frez pod przewody 30 minut na panel. Na włącznik dochodzi 5 minut wiercenia i 5 minut lutowania. Łączenie resztek taśmy nie dodaje czynności. Kontrole obejmują zapis, odczyt starego projektu, wspólny harmonogram, magazyn, rentowność oraz aktualizację fabrycznego katalogu.
