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

30.12.2026 • Po [#268](https://github.com/mebleszek/meble-app/pull/268) właściciel zlecił zmianę priorytetów i wydanie. Redukcja wyposażenia w jednym rozstawie potrafiła zostawić kuchnię bez górnych szafek i szuflad. Teraz przy przekroczeniu budżetu Projektant najpierw wycenia inne układy blatów. Dopiero później ogranicza dodatki, liczbę zestawów szuflad, nadstawki i długość obu rzędów. Chroni ostatnią dostępną szafkę szufladową i górną szafkę do przechowywania. Okap i same nadstawki nie zastępują szafki. Obowiązują wybrane materiały, blokady oraz jawne ustawienia, również bez szuflad albo bez góry.

Na wybranych zmierzonych ścianach sprawdza m.in. dwa przeciwległe ciągi zamiast U, krótsze L, dwa osobne blaty bez szafki narożnej zamiast L i jedną ścianę. Uwzględnia przejście, dostępny blat roboczy, odległości od płyty, przypisane AGD i przyłącza. Pomiar pozostaje ten sam. Zmiana układu dotyczy projektowania od nowa. Przy wspólnym rozstawie lub uzupełnianiu istniejącej kuchni nie przenosi ciągów. Do dziesięciu dodatkowych wycen na wariant, bez gwarancji optimum. Gdy nie ma wyniku pod limitem, pokazuje przekroczenie. Bez limitu i przy wystarczającej kwocie nie skraca zabudowy. W słupku bez zgodnego zestawu wewnętrznego nadal stosuje opisane półki zgodnie z #268.

### Przeglądanie w trakcie wyceny

30.12.2026 • Po [#269](https://github.com/mebleszek/meble-app/pull/269) właściciel zatwierdził trzy poprawki i wydanie. Na nagraniu podczas liczenia brakowało dostępu do gotowych propozycji. Na zrzutach były trzy identyczne wyniki, przerwa przed słupkiem i pojedyncze górne szafki.

- Przy jednym standardzie porównujemy układ dolnych szafek i pozycje sprzętów po dopasowaniu. Z jednej serii wycen można pokazać do trzech różnych układów. Mniej wyników, jeśli brakuje różnych propozycji. Tryb porównania zachowuje każdy wybrany standard.
- Przy skracaniu zabudowy chronimy dostępny ciąg dwóch górnych szafek i zabudowę nad zlewem ze zmywarką. Gdy pozwala pomiar, wolny blok słupków przesuwa się jako całość do sąsiedniego ciągu. Pozostają ograniczenia montażowe i przypisane pozycje.
- Wycena na kopii oddaje sterowanie między partiami obliczeń. Źródła i katalogi wracają do zwykłego stanu przed każdym oczekiwaniem. Dane ilościowe są prywatne dla jednej wyceny. Bez zmiany stawek i wzorów. Tabela otwiera jeden gotowy podgląd. Zamknięcie okna pozwala wrócić do obliczeń w tym samym rysunku. Zastosowanie, zmiana danych lub wyjście z rysunku unieważniają propozycje. Tylko RAM. Dotychczasowy świadomy zapis nazwanego wariantu działa oddzielnie.

W izolowanym Chrome na Windows dla zamodelowanych ścian 2950 / 2250 / 2350 mm i dwóch przeciwległych ciągów przy limicie 18 000 zł wariant budżetowy kosztował 17 988,61 zł. Zlew 600 i zmywarka 450 miały nad sobą ciąg 600 + 450 mm. Słupek z piekarnikiem zaczynał się od 1050 mm. Standardowa i Premium przekroczyły limit. Przypięcie do 1130 mm w teście geometrii pozostaje wiążące. Osobna próba Premium na pomiarze L dała trzy różne rzuty po sześciu wycenach i trzy strony podglądu PDF z ceną, rzutem i 3D.

W próbie kontrolnej U bez limitu kwoty 30 149,59 zł i 89 150,76 zł pozostały takie same. Najdłuższe zadanie przeglądarki w pomiarze obu wycen spadło z ok. 1,95 s do 0,21 s. Nie jest to czas całej optymalizacji ani pomiar na telefonie. Test Rysunku sprawdza pierwszą cenę i przełączanie podglądów podczas liczenia, powrót po zamknięciu, brak zmiany projektu przed wyborem, zastosowanie i Cofnij. Dane syntetyczne, bez konta właściciela.

[Próba wydania #270](https://github.com/mebleszek/meble-app/actions/runs/52709135254/job/163126944535) zatrzymała się na kontroli osobnej pozycji wnoszenia. Kolektor pozostał oddzielny, ale po zmianie deklaracji na funkcję strzałkową test nie znajdował nazwy w kodzie. Przywrócono deklaracje nazwane i zachowano oryginalny test. Lokalnie przeszły kontrole wnoszenia, przygotowania projektu, Projektanta oraz statyczny Preflight.

### Wynik po połączeniu z wykończeniami

[W pierwszej próbie #269](https://github.com/mebleszek/meble-app/actions/runs/52670291255/job/163005299008) testy przeszły, a publikację zatrzymała zmiana podstawy na 301b1d2a z [#265](https://github.com/mebleszek/meble-app/pull/265). Właściciel zlecił połączenie obu zmian, testy i wydanie. Uzgodniono wersje modułów i manifest oraz połączono testy szuflad i bocznych cokołów. Nowy Start i elementy wykończenia pozostają w wersji z main.

Odizolowany Chrome na Windows potwierdził Start, panele, naddatki, rozdzielenie elementów, ceny, zastosowanie propozycji, Cofnij, widok 3D i restart offline. Na tym samym sztucznym pomiarze L w formularzu aplikacji otrzymano poniższe kwoty brutto. W nawiasie podano liczbę szafek dolnych, górnych i szufladowych wśród dolnych.

| Standard | Limit 15 000 zł | Limit 32 000 zł |
|---|---:|---:|
| Budżetowa | 14 129,64 (5 / 4 / 1) | 23 012,37 (8 / 8 / 1) |
| Standardowa | 14 296,48 (5 / 1 / 2) | 31 551,40 (8 / 7 / 2) |
| Komfortowa | 14 505,19 (3 / 2 / 1) | 31 036,43 (7 / 6 / 1) |
| Premium | 20 430,61 (3 / 1 / 1) | 31 980,44 (6 / 4 / 1) |

Premium zgłosiła przekroczenie niższego limitu o 5 430,61 zł. Przy wyższym limicie sprawdzono dokument przed drukiem, cztery zgodne kwoty, rzuty oraz obrazy 3D.

Na trzech ścianach 3200, 2400 i 2900 mm Budżetowa przy 28 000 zł wybrała równoległe ciągi za 27 217,34 zł zamiast U za 30 149,59 zł. Komfortowa przy 40 000 zł przeszła z U za 54 159,85 zł na L za 39 184,52 zł. Na dwóch ścianach Komfortowa przy 32 000 zł rozdzieliła blaty i uzyskała 31 216,07 zł. W trzech próbach ponowna wycena potwierdziła cenę. Zachowano położenie zlewu i boczne cokoły. To próby syntetyczne, bez zapisu w projekcie klienta.

### Koszt różnych układów przed połączeniem

Porównanie pełnych standardów w odizolowanym Chrome na Windows. Syntetyczne ściany 3200, 2400 i 2900 mm, zlew na ścianie A od 750 mm, zmywarka 450 mm, piekarnik, płyta, okap i lodówka. Kwoty w zł według kalkulatora aplikacji, zaokrąglone osobno. Razem obejmuje również inne pozycje wyceny, w tym usługi. Zmiana dotyczy całej kuchni, łącznie z liczbą szafek i wyposażeniem.

| Standard | Układ | Materiały | Robocizna | Akcesoria | Razem brutto |
|---|---|---:|---:|---:|---:|
| Budżetowa | U | 8 304 | 10 652 | 1 645 | 30 125 |
| Budżetowa | Równoległy | 7 695 | 9 611 | 1 492 | 27 205 |
| Budżetowa | L | 6 412 | 7 926 | 1 244 | 23 337 |
| Standardowa | U | 16 986 | 11 350 | 3 799 | 44 163 |
| Standardowa | Równoległy | 15 105 | 10 290 | 3 632 | 39 623 |
| Standardowa | L | 12 964 | 8 571 | 3 346 | 34 191 |
| Komfortowa | U | 21 763 | 11 824 | 6 210 | 54 143 |
| Komfortowa | Równoległy | 21 512 | 11 232 | 7 042 | 52 210 |
| Komfortowa | L | 17 196 | 7 858 | 5 114 | 40 866 |
| Premium | U | 37 641 | 15 177 | 17 313 | 89 134 |
| Premium | Równoległy | 37 467 | 14 992 | 12 062 | 81 592 |
| Premium | L | 32 275 | 11 312 | 11 289 | 69 273 |

W Budżetowej dominowała robocizna, w pozostałych materiały. W Premium przy dwóch równoległych ciągach największa z trzech różnic dotyczyła akcesoriów. W Komfortowej równoległa zabudowa miała droższe akcesoria niż U. W oddzielnych próbach na tym samym U Komfortowym pozostawienie jednej z trzech szafek szufladowych dało ok. 1 792 zł oszczędności, pominięcie cargo i nerki 1 697 zł, LED i witryny 2 266 zł, sortera i wkładu 563 zł. Wyników odrębnych prób nie należy sumować.

### Kontrola dopasowania przed połączeniem

Przy 28 000 zł Budżetowa wybrała dwa równoległe ciągi za 27 205,05 zł. Przy 40 000 zł Komfortowa wybrała krótsze L za 39 163,59 zł. Przy dwóch ścianach i 32 000 zł Komfortowa rozdzieliła blaty i uzyskała 31 191,49 zł. Kontrola w module obejmuje również brak rozwiązania, blokady, wymagane i wyłączone wyposażenie, anulowanie, brak cen, grosze i zachowanie pomiarów.

Na osobnym przykładzie L 3200 × 2400 mm w formularzu aplikacji przy 15 000 zł w kolejności od Budżetowej do Premium uzyskano 14 999,80 / 14 284,19 / 14 480,61 / 20 406,03 zł. W Premium jeden poziom zamiast dwóch obniżył wynik o 2 144,91 zł. Cztery kwoty potwierdzono w dokumencie przed wydrukiem z rzutami i obrazami 3D. Po zmianie limitu na 32 000 zł wyniki wyniosły 22 987,79 / 31 526,82 / 31 966,62 / 31 955,86 zł. Zachowano co najmniej jedną szafkę szufladową oraz górną we wszystkich ośmiu wynikach. Testy na danych syntetycznych nie obejmują oryginalnego pomiaru właściciela ani odbioru na telefonie.

Dla porównania w [#268](https://github.com/mebleszek/meble-app/pull/268) wyniki były następujące. Na syntetycznej kuchni L 3200 × 2400 mm w odizolowanym Chrome z kalkulatorem aplikacji, przy 15 000 zł brutto, po kolei od Budżetowej do Premium uzyskano 14 208,21 / 14 901,04 / 14 959,68 / 14 316,29 zł. Potwierdzono wybór, zastosowanie i Cofnij. Test modułu obejmuje m.in. różne limity, grosze, brak rozwiązania, blokady, wymagane wyposażenie, niepełne ceny, anulowanie, brak mutacji i zapis kopii. To nie jest pomiar ze zrzutu ani odbiór fizycznego telefonu.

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

## Okucia 3D

31.12.2026 · baza 0c6cef87. Zgoda właściciela na realizację, zrzuty na Windows i wydanie. [Zasady](../../docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku). Podgląd korzysta z istniejących szafek, ruchu i geometrii szuflad. Kształty pobierane przy otwieraniu lub po rozwinięciu podglądu okucia. Brak zmian cen, zapisu, synchronizacji i reguł Firebase.

Lokalny Preflight statyczny oraz design-tools-smoke przeszły. Sprawdzono cztery standardy, brak mutacji pokoju, kosze, zawiasy, systemy szuflad, ruch dwóch poziomów z frontem, zerowanie ruchu i rodziny z cennika. W próbce MERIVOBOX 400 × 510 mm obie skrzynki mają potwierdzony dobór. Przy głębokości 560 mm rozkrój nie potwierdził kompletu. Obrys i komunikat w podglądzie zachowują odmowę doboru.

Chrome na Windows, odizolowany profil i dane testowe. Zrzuty lokalne z interakcji z rzeczywistym widokiem oraz z komponentu cennika. Pierwszą próbę przerwał timeout na etapie przygotowania przed odświeżeniem manifestu. Dodatkowy adapter zrzutów ingerował w obszar gestów kolejnych scenariuszy, więc oddzielono zrzuty od odbioru gestów. Na zrzutach sprawdzono 12 konfiguracji, detal zawiasu oraz podgląd nerki. Bez pobierania modeli producentów i bez badania na fizycznym telefonie. Jedna próba bez zrzutów zatrzymała się na identyfikatorze przeszkody 2D. Po wyłączeniu płynnego przewijania i ograniczania pracy w tle przez testowy Chrome oraz dodaniu odczytu diagnostycznego pełna ścieżka --drawing-only przeszła, w tym przeszkody i restart offline. Nie rozstrzygnięto przyczyny pojedynczego niepowodzenia. Asercje bez zmian.

## AGD i wykończenia

31.12.2026 · baza 2d748705. [Zasady](../../docs/plans/KITCHEN.md). Rozłączne odmiany lodówki, płyty i okapu. Piekarnik 45 lub 60 cm, w słupku również mikrofalówka. Ruch części AGD w trybie otwierania 3D. Poglądowe wymiary, wycięcia, wentylacja i ruch wymagają sprawdzenia z instrukcją. Bez zmian stawek i synchronizacji. Nowa geometria, ilości płyt i wyposażenie wpływają na przeliczenie.

Windows, osobny profil Chrome. W 16 wynikach z czterech profili bez limitu i z trzema limitami uzyskano kompletne ceny, szuflady pod blatem, 20 mm do zabudowy i poprawną walidację projektu. Próby wykryły brak miejsca na uchwyt lodówki, panel wyższy od formatu płyty i brak luzu po uzupełnieniu szafek. Uchwyt dobierany z katalogu, panel dzielony, a rezerwa kontrolowana także przy wypełnianiu. Test pozycji ręcznej ujawnił zbyt ścisłą blokadę, zachowano zadane położenie z informacją o luzie.

Testy celowane w design-tools-smoke, local-cabinet-validation, material-catalog-authority i ścieżce Chrome --drawing-only obejmują ruch, pozycje profilu, materiały, wybór sprzętów, porównanie, powrót do 3D i restart offline. Test sprzętowy telefonu pozostaje osobny.

[Próba #272](https://github.com/mebleszek/meble-app/actions/runs/52922155194/job/163848696560) · testy aplikacji i publikacja Pages dla 3010a65a przeszły. Kontrola publiczna zatrzymana po 159/619 przez HTTP 503 na room-project-picker.js. Kolejny odczyt tego pliku zwrócił 200 i identyczne bajty. Podobny 503 w poprzednim wydaniu dotyczył innego pliku. Dodano odstęp 240 ms pomiędzy kolejnymi plikami w każdym z czterech równoległych odczytów. Jedna próba na URL, pełne porównanie zawartości i zatrzymanie po błędzie pozostają wymagane. Regresja ci-release-speed-smoke sprawdza także odmowę 503. Niezależny odczyt na Windows z odstępem dla 3010a65a potwierdził 619/619 w 66,2 s. Status pierwotnego zadania CI pozostaje FAIL.

Windows · 63 wyniki na kopii pomiaru, 11 rozstawów dołu. Wszystkie z szufladówką pod blatem i szafkami przy okapie. W głównej serii 44 wyników brak przecięć bocznego cokołu z wnęką zmywarki, 33 panele za płytą bez przerw do spodu szafek. Uzupełnienie widoku o liczby szafek nad blatem na ścianach, postęp na pasku rysunku i wskazówkę o polu czasu trasy. Próba Chrome --drawing-only potwierdza licznik po powrocie i po zakończeniu wycen.
