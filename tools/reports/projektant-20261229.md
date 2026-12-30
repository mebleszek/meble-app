# Projektant kuchni · 29.12.2026

## Ustalone
Cztery standardy, wybór na podstawie kompletnej geometrii, istniejący mechanizm wyceny. Bez zmian projektu źródłowego i bez publikacji danych klienta ani stawek.

## Wdrożone
Sprawdzono lokalnie na Windows w Node, na odizolowanej kopii eksportu z katalogiem właściciela. Wykorzystano moduły aplikacji i środowisko testowe, wskazaną zmywarkę 45 cm, piekarnik w słupku i gazową płytę pod okapem. W próbie właściwej 1,546 s generowania, 0,201 s wyposażania i kontroli, 19,794 s wycen. Kolejno 4,456 / 4,858 / 5,042 / 5,438 s. Cztery dodatnie kwoty, bez brakujących cen. Porównanie kontrolne bez współdzielenia odczytów inwestora i ilości robocizny dało identyczne kwoty do grosza. Potwierdzono ponowne odtworzenie planów po serializacji, kontrolę zgodności pomiaru, kontrakt pomieszczenia oraz skończone współrzędne siatek 3D.

Druga próba z automatyczną zmywarką i parapetem na wysokości laminatu dała brak / 45 / 60 / 60 cm. Budżet pozostał prosty, wyższe warianty dobrały głębszy format. Przy HPL 12 mm pojawiła się informacja o 26 mm różnicy względem poziomu laminatu 38 mm. W próbie granicznej z parapetem na wysokości HPL pozostał tylko pasujący wariant. Testy syntetyczne w tools/design-tools-smoke.js.

## Brakuje
Pomiar obejmuje logikę aplikacji bez malowania interfejsu i sieci. Nie jest odbiorem na telefonie ani kontrolą produkcyjną AGD.

## Proponowane
Na urządzeniu sprawdzić ergonomię wyboru i płynność podczas wyceny. Przed produkcją potwierdzić wycięcia, wentylację i rzeczywiste luzy urządzeń.

## Cokół i fronty

29.12.2026 • gałąź `fix/cokol-podchwyt-20261229`. Przed zmianą test projektanta wykazał tył cokołu 482 zamiast 500 mm od ściany przy korpusie 570 mm. Testy rysunku wykazały dodatkowy uchwyt przy podchwycie. Po korekcie zaliczone `design-tools-smoke`, `local-cabinet-validation-smoke` i trzy celowane próby rysunku w Chrome (HEXA i UZ-819, podchwyt i frez, blendy i cokoły).

Na kopii pomieszczenia w Chrome na Windowsie sprawdzono 4 standardy, po 7 ujęć 3D i 3 widoki ścian. Cokoły zasłaniają nóżki, na wydłużonych frontach brak sztucznego profilu. Zrzuty pozostały lokalnie. Bez migracji dotychczasowych położeń, zmian cenników ani próby na telefonie.

## Witryny 3D

29.12.2026 • `fix/witryna-3d-20261229` na `13aebaaf` zawiera również poprawki `dd4fbe6f` opisane wyżej. W teście przed zmianą brakowało szyby. Szerokość 0–1 porównywano z 90 mm, a w świetle frontu rysowano płytę. Po korekcie osobno renderowane są elementy pełne i przezroczyste. Zachowano ruch frontu, podział korpusów, dane projektu i wycenę. Zaktualizowano też kontrolę wersji skryptów poprzedniej poprawki.

Lokalnie zaliczono cztery przypadki RYSUNKU w Chrome (w tym dwa skrzydła, lustrzane odbicie, piony LED i głębokość szklanych półek), `local-cabinet-validation-smoke`, kontrolę wersji oraz manifestu. Na kopii pomieszczenia sprawdzono widok dzienny, otwieranie przez kliknięcie szyby, powrót do zamkniętego frontu i noc. Warianty bez witryn dały identyczne pliki PNG w porównywanym ujęciu. Zrzuty tylko lokalnie. W pierwszej próbie nocnej brakowało modułu ładowania w izolowanym środowisku testowym. Próba z rzeczywistym modułem zaliczona. Telefon i fizyczne AR niezweryfikowane. CI_PENDING.

## Tekstury 3D

30.12.2026 • M09. Wybierz 3D → Wizualizacja → Teksturowany. „Wczytaj próbnik” przyjmuje oryginalny plik „Próbnik offline.html” z Meble-App / Biblioteka materiałów. Po weryfikacji SHA-256 aplikacja czyta wyłącznie określone zakresy WebP, bez wykonywania HTML. 417 różnych obrazów z próbnika trafia do osobnej lokalnej pamięci multimediów, bez zapisu w projekcie. Przy braku miejsca można użyć ich w bieżącej sesji. Do WebGL trafiają tylko materiały sceny. Brak pliku oznacza wzory zastępcze według kolorów próbek, a brak dopasowania pozostawia kolor projektu. Tryb nocny działa niezależnie. Kliknij ponownie „Wizualizacja”, aby schować panel.

Współrzędne obrazu na formatce liczymy w milimetrach przed otwarciem frontu. Oś A/B wynika z ustawień konkretnej formatki lub geometrii elementu. Nie pobieramy położenia z arkusza cięcia. Dla 208 wpisów z widokiem pełnej płyty EGGER o proporcjach 1024 × 2206 px przyjęto [format skanu 1300 × 2800 mm](https://easyformstudio.com/docs/web/en/start/a04-decors/). To założenie o pełnym skanie, bez gwarancji zgodności każdej partii. Dla SWISS KRONO uwzględniamy wymiary w nazwie pliku przy zgodnych proporcjach. Zdjęcia perspektywiczne wykorzystują fragment górnej powierzchni. Te skale i pozostałe niepotwierdzone kadry są poglądowe.

Kontrola kopii katalogu objęła 708 pozycji obu marek i odczyt 417 obrazów. Izolowana próba Chrome na Windows na geometrii ośmiu szafek z witryną, blatem, panelem i cokołem. Sprawdzono cztery przypisane wzory, błędny plik, import, ponowne otwarcie, ruch frontu, noc, eksport oraz schowanie ustawień w widoku 390 px. Testy projektanta weryfikują obrót osi na froncie 600 × 720 mm, skalę i oddzielenie szkła. Telefon i fizyczne porównanie wymiarów ze wzornikiem pozostają osobnym odbiorem.

## Próbnik z Dysku Google

30.12.2026 • Od [#264](https://github.com/mebleszek/meble-app/pull/264) dostępne są tekstury. Po zgodzie właściciela włączono Drive API, Google Picker API i zakres [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth). Google pozwala na edycję wskazanego pliku. Kod aplikacji używa tylko GET. Identyfikatory są stałe, a próbnik pozostaje prywatny. Bez zmian w cenach, ofertach, zasadach dostępu do danych aplikacji i rozliczeniach.

Przy pierwszym podłączeniu po zalogowaniu otwórz 3D → Wizualizacja → Teksturowany → Połącz Dysk Google. Można też wejść przez [łącze do podłączenia](https://mebleszek.github.io/meble-app/#polacz-probnik). Wybór dotyczy tylko „Próbnik offline.html” w Meble-App / Biblioteka materiałów. Kolejne urządzenie wymaga tego samego konta z dostępem. Po udanej kontroli aplikacja sprawdza wersję ponownie po 24 godzinach, kiedy ma dostęp do Dysku. Uruchomienie aplikacji, nowa karta w tym samym profilu i powrót sieci respektują czas zapisany przy lokalnej kopii próbnika. Pierwsze pobranie i odtworzenie niekompletnej kopii mogą nastąpić od razu. Ręczne sprawdzenie jest dostępne w każdej chwili i po sukcesie zaczyna kolejną dobę. Po odświeżeniu, wznowieniu zaufanej sesji offline lub wygaśnięciu zgody na karcie może być potrzebne ponowne potwierdzenie Google. Aplikacja nie zapisuje tokenu Dysku na urządzeniu.

Aktualizuj zawartość istniejącego pliku, zachowując identyfikator, folder, nazwę, format próbnika i powiązania dekorów. Po zmianie sumy SHA-256 lub braku kopii pobierany jest jeden cały plik. Zmienione wersje muszą zawierać komplet znanych kodów i statyczne obrazy WebP. Kontrola obejmuje rozmiar, integralność, przypisania i dekodowanie. HTML nie jest wykonywany. Zakończenie zapisu obrazów poprzedza przełączenie aktywnej kopii. Cennik, próbnik i 3D współdzielą lokalne grafiki. Ręczne wczytanie nadal rozpoznaje oryginalną wersję.

Weryfikacja lokalna #266 objęła 44 przypadki logowania i uprawnień, w tym obce konto, błędny plik, odmowę, zmianę folderu i przerwanie sesji. W teście zakończenia sesji skorygowano początkowe oczekiwanie pustego stanu na null. W izolowanym Chrome z symulacją Drive sprawdzono prawdziwy próbnik (417 obrazów), pominięcie powtórnego pobierania, zmienione zdjęcie, odrzucenie uszkodzonej wersji i ponowne otwarcie offline. Miniatura, cztery materiały sceny, import ręczny, widok nocny i zapis obrazu przeszły. Testy startu, kolejności skryptów, UI, aktualizacji offline, katalogu, walidacji szafek, narzędzi projektowych i aplikacji przeszły. [Wydanie #266](https://github.com/mebleszek/meble-app/actions/runs/52645326571) potwierdzono dla 88e28b37. W Chrome po wybraniu pliku na Dysku aplikacja potwierdziła aktualny próbnik dostępny offline. Telefon pozostaje do sprawdzenia.

30.12.2026 • Zmiana częstotliwości. Przed poprawką dwie karty w teście wysyłały dwa zapytania. Po poprawce jedno. Zaliczone 45 przypadków logowania i dostępu, kolejność skryptów, start i aktualizator offline. Izolowany Chrome z pełnym próbnikiem i symulacją Dysku oraz upływu czasu potwierdził ponowne otwarcie, powrót sieci, brak zapytania po 23 godzinach, aktualizację po dobie, ręczne sprawdzenie i ponowienie po błędzie. Przy odmowie zapisu czasu ograniczenie działa do zamknięcia sesji. CI dla nowej wersji osobno.

## Budżet kuchni

30.12.2026 • Właściciel zlecił dopasowanie w każdym standardzie i wydanie. Na zrzucie najtańsza propozycja kosztowała 22 034,58 zł przy limicie 15 000 zł. Wcześniej kwota nie uczestniczyła w wyborze zabudowy. Przycisk oszczędności działał na wyposażeniu i materiałach gotowej propozycji.

Przy przekroczeniu limitu automat sprawdza tańsze wyposażenie w ramach standardu, liczbę zestawów szuflad i krótsze ciągi nowych szafek. Zachowuje materiały, sprzęty, wymagane dodatki i blokady. Wspólny rozstaw pozostaje wspólny. Przelicza podpory, blaty, wycięcia, cokoły, fronty i wykończenia. Próbuje przywrócić elementy, gdy wystarczy pieniędzy. Wybiera najbliższą pełną wycenę pod limitem lub najtańszą sprawdzoną z przekroczeniem. Do ośmiu dodatkowych wycen na wariant, bez gwarancji optimum. Wersja wejściowa pozostaje nienaruszona. Bez limitu lub przy wystarczającej kwocie nie ma redukcji. Dalsza ręczna oszczędność korzysta z dopasowanej zabudowy.

Test wykazał brak wewnętrznego LEGRABOX w katalogu zestawów. Powodował odmowę wyceny Premium przy wyznaczaniu formatek do PCV. Gdy system nie ma żadnego takiego zestawu, proponowany słupek otrzymuje cztery półki z opisem. Wewnętrzny MERIVOBOX pozostał. Żadnej zmiany cennika ani istniejących szafek.

Na syntetycznej kuchni L 3200 × 2400 mm w odizolowanym Chrome z kalkulatorem aplikacji, przy 15 000 zł brutto, po kolei od Budżetowej do Premium uzyskano 14 208,21 / 14 901,04 / 14 959,68 / 14 316,29 zł. Potwierdzono wybór, zastosowanie i Cofnij. Test modułu obejmuje m.in. różne limity, grosze, brak rozwiązania, blokady, wymagane wyposażenie, niepełne ceny, anulowanie, brak mutacji i zapis kopii. To nie jest pomiar ze zrzutu ani odbiór fizycznego telefonu.
