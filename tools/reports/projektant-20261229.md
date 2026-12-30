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

## Start i wykończenia

30.12.2026, baza 19d9a2f8. Właściciel zatwierdził pierwszy pakiet i wydanie, w tym jednakowe zakrycie panelu przez oba rodzaje frontu. [Geometria i rozkrój](../../docs/plans/KITCHEN.md#panel-blendy-i-boczny-cokół--30122026). Bez biblioteki modeli, zmian cen jednostkowych lub migracji zapisanych ofert.

Start lokalny odkładał całe wejście w Projekty meblowe do końca inicjalizacji. Teraz podczas oczekiwania na dostępne dane udostępnia menu, zapamiętuje ostatni wybór, pokazuje pracę przycisku i po potwierdzeniu dostępu przekazuje wybór do zwykłej nawigacji. Lista inwestorów daje pierwszeństwo oczekującym kontaktom, pojedynczy wybór zawęża je do inwestora i pokoju. Nie przerywa bieżącej operacji ani sprawdzenia katalogu.

W teście przed poprawką pasek 100 mm dawał 128 mm do rozkroju. Po poprawce 100 mm. Regresje obejmują 4 warianty na danych syntetycznych, geometrię scen i świecące profile, odcinki boczne, zmianę wysunięcia na −5 mm, naddatek 0, położenie frezu i sprawdzenie okapu. Oddzielny Chrome Windows z tymczasowym profilem i atrapą połączenia potwierdził lokalny Start, wybór listy przed gotowością, jednokrotne otwarcie i zachowanie danych. Sprawdzono także formularze rysunku, kolejkę, normy i preferencje. Pełny wynik wydania według Actions dla SHA. Czas na fizycznym telefonie i dopasowanie do konkretnego okapu pozostają do odbioru.

[Próba 1, kontrola 20](https://github.com/mebleszek/meble-app/actions/runs/52644409639/job/162914115992) zatrzymała wydanie w `android-globals-recovery-smoke.js`. Po zmianie kontraktu projektu wygenerowany pakiet zawierał poprzedni skrót pliku. Odświeżono go generatorem i odtworzono manifest. Porównanie całych sekcji modelu i reguł potwierdziło ich identyczność. Zmiana dotyczy tylko metadanych źródeł. Test odzyskiwania przeszedł lokalnie.

[Próba 2](https://github.com/mebleszek/meble-app/actions/runs/52645347461) zakończyła Preflight, bieżące testy Firebase, historyczne CLOUD i bramkę źródeł. Zmiana podstawy przez [#266](https://github.com/mebleszek/meble-app/pull/266) wstrzymała publikację (APPROVED_HEAD_BASE_OR_STATE_CHANGED). Właściciel zatwierdził połączenie obu pakietów na bazie 88e28b37 i ponowne wydanie w [#265](https://github.com/mebleszek/meble-app/pull/265).

Właściciel potwierdził zachowanie dobowej kontroli próbnika [#267](https://github.com/mebleszek/meble-app/pull/267) i dopasowania kuchni do budżetu [#268](https://github.com/mebleszek/meble-app/pull/268) oraz wspólne wydanie z bazy 2189dbd4. Połączone moduły standardów, generatora propozycji i ich ładowania otrzymały wspólną nową wersję.

W izolowanym Chrome Windows przy limicie 15 000 zł brutto w tym samym syntetycznym przypadku L uzyskano 14 232,79 / 14 925,62 / 14 984,26 / 14 340,87 zł. Warianty mają odpowiednio 9, 7, 6 i 3 szafki oraz po dwa cokoły boczne. Przedstawione kwoty uwzględniają różny zakres zabudowy. W próbie po naprawie podziału wykonano 29 kalkulacji w ok. 21 s od otwarcia propozycji do czterech wycen. To pomiar lokalny, bez gwarancji czasu na telefonie.

Próba rysunku ujawniła blokadę zmiany orientacji nowego panelu oraz brak podziału po odsunięciu szafki. Obie wynikały z traktowania 18 mm jak niepodzielnego naddatku. Sprawdzono zmianę orientacji, ochronę edycji, podział 1412 mm na 612 i 800 mm z zachowaniem naddatków oraz Cofnij. Test modułu obejmuje także zero, 26 mm, różne wartości i naddatek końcowy.

Windows, Chrome z tymczasowym profilem i lokalnym adapterem uruchomienia. Pierwsza próba restartu zatrzymała się na połączeniu z poprzednim portem testowym. Po odłożeniu starego pliku portu w profilu testowym pełna próba `android-local-first-browser-smoke --drawing-only` zakończona pomyślnie. Powtórzenie czterech wycen dało te same ceny w ok. 29 s. Codzienną kontrolę próbnika pokrywa test z symulacją Dysku. Bez połączenia z kontem właściciela.
