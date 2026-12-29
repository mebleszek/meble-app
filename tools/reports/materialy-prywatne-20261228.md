# Prywatny import materiałów, 28.12.2026

Właściciel zlecił wydanie kodu i oddzielny import przez własny komputer. Pliki źródłowe i gotowy arkusz pozostają poza Git i Pages. Wersja nie usuwa publicznych stawek przykładowych z historii. Synchronizacja korzysta z istniejącego konta i jego prywatnego katalogu. Bez zmian Rules, IAM, rozliczeń ani domyślnych danych innych użytkowników.

## Obsługa
W istniejącym imporcie XLSX cennika arkusz Aktualizacja_cen obsługuje rodzaj katalog_materialow_v1. Każdy wiersz podaje liczebność paczki, typ, producenta, symbol, nazwę, format w mm, jednostkę, zakup brutto za arkusz lub sztukę, VAT 23%, narzut, kierunkowość, datę i źródło. Data cennika pozostaje datą ceny. Obowiązuje [weryfikacja cen](../../docs/agents/PRICING.md). Nie importować ponownie w celu sztucznego odświeżenia daty.

Podgląd przed zapisem. Rozpoznanie po producencie, rodzaju, symbolu i wymiarach. Zgodne pozycje są pomijane. Konflikt, niekompletna paczka lub zmiana podglądu blokuje zatwierdzenie. Pozostają identyfikatory, dotychczasowe narzuty, ręczne ceny i zamrożone oferty. Zapis przez wspólną transakcję danych globalnych. Weryfikować ponownym podglądem i wynikiem synchronizacji, oddzielnie od wydania. Przed otwieraniem zmienionego katalogu zaktualizować pozostałe urządzenia z zachowaniem szkiców.

## Transport i regresje
Kolejne nowe materiały matpack_ są grupowane do 50 sztuk z kontrolą rozmiaru UTF-8. Stary format dla pozostałych rekordów, kolejność i identyfikatory zachowane. Limit 1024 dotyczy fizycznych rekordów całego katalogu. Nadal obowiązują granice rozmiaru, właściciel, weryfikacja skrótów, walidacja i ponowne pakowanie. Starszy klient może odrzucić nową rewizję. Nie przywracać starego katalogu nad nowym.

Lokalnie na bazie e4c6e7bb uruchomiono node tools/hardware-import-export-deep-smoke.js oraz node tools/cloud-global-data-smoke.js. Oba PASS, w tym ponowny odczyt, kontrola danych wejściowych, ponad 1024 pozycje logiczne oraz zmiana pojedynczej paczki. Testy używają syntetycznych danych. Pełny Preflight i potwierdzenie publicznych plików należą do Actions dla dokładnej rewizji.

## Korekta i synchronizacja
Na bazie ae0d6409. Ręczna synchronizacja odświeża cały rejestr również podczas zapytania częściowego i sprawdza wszystkie kanały mimo niepustej kolejki. Przy ponownej obserwacji usunięcia sprawdza integralność pierwotnego archiwum i zgodność zapisu usunięcia bez ponownego kopiowania edytora. Odmowa nadal blokuje potwierdzenie. Komunikat podaje etap i ograniczony kod, bez treści błędu dostawcy. Błąd rejestru wystąpił jeszcze przed importem. Odbiór wymaga osobnego sprawdzenia na urządzeniu.

W arkuszu Aktualizacja_cen osobny rodzaj zakup_materialu_v1 pozwala jawnie zastąpić chroniony zakup na podstawie danych z pakietu oraz id, poprzednia_nazwa, poprzednia_cena, poprzednia_data i poprzednia_edycja (priceUserEditedAt). Puste daty wymagają pustych komórek. Podgląd i zapis sprawdzają tożsamość oraz poprzedni stan. Zachować ręczną sprzedaż, narzuty i powiązania. Zwykła paczka nadal odrzuca konflikt. Po zapisie porównać eksport, w tym obie listy materiałów, przed potwierdzeniem wyniku.

Lokalnie sprawdzono import syntetyczny, odmowę rejestru i obsługę przycisku. Próba testu terminal tombstone na Windows zatrzymała się przed startem przeglądarki. Izolowaną regresję Chromium wykonał Linux w [Preflight #258](https://github.com/mebleszek/meble-app/actions/runs/52355977385), zadanie P0-B storage.

Odbiór na Windows po publikacji 3e250b27. Ręczna synchronizacja przed i po korekcie bez odmowy. Diagnostyka potwierdziła wszystkie projekty, bez błędu startu i konfliktu aliasów. Porównanie kopii wykazało zmianę wyłącznie obu zgodnych list materiałów. Pełna zgodność zakupu, dat i VAT z pakietem. Identyfikatory, ręczna sprzedaż, narzuty, projekty i historia zachowane. Stary komunikat nie zawierał przyczyny źródłowej.

Przy starcie z lokalnej kopii etap ready wyprzedza zakończenie synchronizacji. Raport pozostawał w checking, ponieważ rejestrował wynik tylko podczas initial-project-revisions. Końcowy wynik skanowania, wznowienia online i ręcznej kontroli aktualizuje teraz stan cyklu niezależnie od gotowości ekranu. Nadal chronione są pierwszy błąd i stan blocked. Lokalnie PASS first-sync-error-diagnostics-smoke i header Sync z p0b-quote-access, w tym awaria obserwatora.

## Próbnik materiałów

29.12.2026 · feat/material-gallery-20261229. Miniatura przy wierszu materiału otwiera widok producenta. Próbnik współdzieli filtr, grupuje warianty, pozwala zestawić dwa dekory i nie wyświetla cen. To widok tylko do odczytu. Brak zgodności producenta, typu, kodu lub struktury pozostawia zwykły wiersz. Dane nie są dopasowywane przez podobieństwo nazwy. Struktura G8 uwzględnia oznaczenie STG8.

W publicznym kodzie są odwołania do katalogów EGGER i SWISS KRONO. Przeglądarka pobiera zdjęcia na żądanie bez adresu odsyłającego. Dostępność zależy od serwerów producentów. Pliki źródłowe, katalog z sumami kontrolnymi i samodzielny próbnik offline pozostają prywatne. Nie publikować materiałów źródłowych w repozytorium. W razie pomyłki na stronie produktu zastosowano płaską próbkę identycznego dekoru i struktury. Skala według [M09](../../docs/plans/FURNITURE.md).

29.12.2026 · Po [wydaniu próbnika](https://github.com/mebleszek/meble-app/actions/runs/52465443780) uzupełniono dwa lokalne widoki. D70060 TO wykorzystuje jeden pomniejszony plik WebP z próbnika offline (980 × 664 px, 68 596 bajtów). HDF SWISS KRONO 28-3-24-110 ma jednolitą białą próbkę koloru. Oryginał Terrazzo Fresco pozostaje w archiwum. W kopii cennika potwierdzono przypisania dla 357 pozycji EGGER i 351 SWISS KRONO. Chrome na Windows przy 390 i 1280 px potwierdził listę, podgląd i porównanie obu próbek online oraz po instalacji zasobów przez offline-worker.js i odłączeniu sieci. Test katalogu sprawdza również błędne kody i producentów.

Sprawdzone w izolowanym oknie Chromium przy szerokości 390 i 1280 px. Odczyt, filtrowanie, porównanie między różnymi wyszukiwaniami, powiększenie, zamknięcie i powrót do listy. Pierwsza próba zgubiła kliknięcie po zmianie wyszukiwania. Usunięto powtórne renderowanie przy utracie fokusu dla niezmienionego zapytania. Po naprawie oba rozmiary przeszły. Test katalogu chroni dokładne struktury, nieznane symbole, adresy i rozdzielenie wymiarów obrazu od wymiarów fizycznych. Bez zmian synchronizacji, wyceny i rozkroju. Odbiór na fizycznym telefonie i wynik publikacji osobno.

[Próba 1568](https://github.com/mebleszek/meble-app/actions/runs/52463989257) zatrzymana. Grupy 6, 10 i 16 wykryły automatyczne żądania obrazów przy pracy lokalnej, czystej instalacji i wycenie. Przy samych dekorach startowych zdjęcia otwiera „Pokaż wzór” albo „Próbnik”. Po imporcie dodatkowych dekorów miniatury wczytują się automatycznie. Offline aplikacja wstrzymuje pobieranie i ponawia je po odzyskaniu sieci dla otwartego widoku. Próby na Windows przy 390 i 1280 px potwierdziły brak żądań przed otwarciem wzoru w katalogu startowym oraz offline, a także wznowienie i obsługę niedostępnego zdjęcia. Bez wyjątków w kontrolach ruchu sieciowego.
