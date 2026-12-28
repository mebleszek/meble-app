# Prywatny import materiałów, 28.12.2026

Właściciel zlecił wydanie kodu i oddzielny import przez własny komputer. Pliki źródłowe i gotowy arkusz pozostają poza Git i Pages. Wersja nie usuwa publicznych stawek przykładowych z historii. Synchronizacja korzysta z istniejącego konta i jego prywatnego katalogu. Bez zmian Rules, IAM, rozliczeń ani domyślnych danych innych użytkowników.

## Obsługa
W istniejącym imporcie XLSX cennika arkusz Aktualizacja_cen obsługuje rodzaj katalog_materialow_v1. Każdy wiersz podaje liczebność paczki, typ, producenta, symbol, nazwę, format w mm, jednostkę, zakup brutto za arkusz lub sztukę, VAT 23%, narzut, kierunkowość, datę i źródło. Data cennika pozostaje datą ceny. Obowiązuje [weryfikacja cen](../../docs/agents/PRICING.md). Nie importować ponownie w celu sztucznego odświeżenia daty.

Podgląd przed zapisem. Rozpoznanie po producencie, rodzaju, symbolu i wymiarach. Zgodne pozycje są pomijane. Konflikt, niekompletna paczka lub zmiana podglądu blokuje zatwierdzenie. Pozostają identyfikatory, dotychczasowe narzuty, ręczne ceny i zamrożone oferty. Zapis przez wspólną transakcję danych globalnych. Weryfikować ponownym podglądem i wynikiem synchronizacji, oddzielnie od wydania. Przed otwieraniem zmienionego katalogu zaktualizować pozostałe urządzenia z zachowaniem szkiców.

## Transport i regresje
Kolejne nowe materiały matpack_ są grupowane do 50 sztuk z kontrolą rozmiaru UTF-8. Stary format dla pozostałych rekordów, kolejność i identyfikatory zachowane. Limit 1024 dotyczy fizycznych rekordów całego katalogu. Nadal obowiązują granice rozmiaru, właściciel, weryfikacja skrótów, walidacja i ponowne pakowanie. Starszy klient może odrzucić nową rewizję. Nie przywracać starego katalogu nad nowym.

Lokalnie na bazie e4c6e7bb uruchomiono node tools/hardware-import-export-deep-smoke.js oraz node tools/cloud-global-data-smoke.js. Oba PASS, w tym ponowny odczyt, kontrola danych wejściowych, ponad 1024 pozycje logiczne oraz zmiana pojedynczej paczki. Testy używają syntetycznych danych. Pełny Preflight i potwierdzenie publicznych plików należą do Actions dla dokładnej rewizji.
