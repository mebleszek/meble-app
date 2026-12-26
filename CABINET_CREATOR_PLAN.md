# Plan: kreator nietypowych korpusów i dane szafki

> **Plan przyszłego kreatora, nie dowód jego wdrożenia.** Aktualny stan sprawdź w [CURRENT_STATE.md](CURRENT_STATE.md) i [ROADMAP.md](ROADMAP.md); nie traktuj historycznej listy jako nowego zlecenia.

## 09.12.2026 — Studio mebli na ekranie Start

Właściciel zatwierdził panel „Studio mebli” na ekranie Start, obowiązkową kategorię mebla, współdzieloną bibliotekę oraz dodawanie mebla niestandardowego obok szafek dolnych, wiszących, modułów i zestawów. Wybrany mebel z biblioteki jest kopiowany do projektu jako niezależna konstrukcja. Jednorazową konstrukcję nadal można utworzyć bezpośrednio w projekcie.

Pierwszy zakres produkcyjny używa osobnych płyt prostokątnych w trzech płaszczyznach. Płyta ma położenie, wymiar, materiał z katalogu, krawędzie PCV i kierunek słojów. Połączenie wskazuje dwie części, a czynność jedną. Użytkownik wybiera pozycję istniejącego cennika i ilość. Brak technologii pozostawia szkic bez potwierdzonego kosztu. Wycena, rozkrój i PCV mają używać dotychczasowych silników i stawek.

Pełny kreator z prezentacji rozwija dalej adaptery istniejących wzorców, komory z więzami, operacje geometryczne, skosy i kształty nieregularne. Potwierdzenie ich technologii pozostaje warunkiem produkcji. Bieżące wyniki i dowody są w CURRENT_STATE.md.

## 10.12.2026 — rozszerzenie Studio bez CNC

11.12.2026 — import zwykłej szufladówki z projektu układa części płytowe potwierdzonych szuflad skrzynkowych i systemowych. Komplet można dobrać także bezpośrednio w komorze Studio z frontami szufladowymi. „Kopiuj z pomieszczenia” obejmuje cały zestaw A, C lub D ze wspólnymi frontami oraz obsługiwane narożniki. Przy konturze narożnym wymagane jest potwierdzenie robocizny docinki i oklejania. Adapter szuflad wewnętrznych pozostaje dalszym zakresem.

Rozszerzenie obejmuje edycję graficzną, wzorce z przeliczaniem formatek, zespoły z biblioteki, kontury i otwory, naddatki oraz dokumentację warsztatową PDF. Właściciel wyłączył CNC. Przy kopiowaniu zwykłej szafki źródłem formatek jest obecny generator. Automatyczne przenoszenie geometrii montażowej i reguł okuć wszystkich typów wymaga potwierdzonych adapterów.

Pierwszy adapter układu obsługuje prostokątne szafki, których fizyczne części potwierdzają generator i wygląd frontów. Przenosi potwierdzone okucia i normy szafki. Narożniki, zestawy ze wspólnymi frontami oraz warianty bez potwierdzonego układu zachowują ścieżkę kopiowania formatek do ręcznego ułożenia. Dowody i ograniczenia są w [CURRENT_STATE.md](CURRENT_STATE.md).

Komory otrzymały podziały w trzech osiach ze stałym wymiarem lub proporcją, niezależne półki i fronty, wybór wieńców i pleców oraz skos z dwóch wpisanych wysokości. Przesuwalne podzespoły przechowują ID formatek, a koszt i materiały korzystają z płaskiej fizycznej listy. Złożone wyposażenie i rozbudowa adapterów wymagają zweryfikowanej geometrii i mapowania założeń na istniejący katalog. Wydruk pozostaje dokumentacją warsztatową bez CNC.

## 26.12.2026 — zwykłe szafki, zakres zatwierdzony do wydania

- Standardowa stojąca, wisząca i moduł poza zestawem mają 0, 1 lub 2 fronty. Jawne zero oznacza otwartą wnękę. Przy plecach 18 mm wymagany montaż wewnętrzny lub zewnętrzny. Zmiana grupowa zachowuje wcześniejszy wybór, brakujący wymaga decyzji.
- Liczbę półek dla produkcji, kosztów i podglądu określa cabinetCutlist.shelfCount. W module piekarnikowym półki zajmują wyłącznie wolną strefę nad AGD. Wymiar kanału z instrukcji urządzenia jest wymagany przy półkach, projektant nie zakłada uniwersalnej wentylacji.
- Szuflady stojące i modułowe używają drawerLayout w postaci ratio:1:2:2:2 od góry. Geometria resolveDrawerFrontGeometry jest wspólna dla widoków, formatek i doboru okuć. Dawne identyfikatory zachowują własne wymiary, także dwa fronty 283 mm. Rzut pokazuje wymiar montażowy, kierunek otwarcia wierzchołkiem do uchwytu. Naddatki pozostają w danych produkcji i właściwościach.

## Decyzje

1. Kreator nietypowego korpusu ma być dostępny w WYWIADZIE przy dodawaniu szafki, obok obecnych wyborów typu dolna, górna, moduł i zestaw.
2. Trybik ustawień nie ma być głównym miejscem tworzenia jednorazowych nietypowych szafek. Trybik służy do słowników, ustawień, domyślnych danych i przyszłych szablonów.
3. W kreatorze użytkownik tworzy konkretną szafkę dla aktualnego projektu od ręki. Po zapisaniu może opcjonalnie zapisać ją jako szablon do przyszłych projektów.
4. Kreator docelowo musi mieć prosty rysunek/schemat korpusu, bo przegrody, podziały, półki, szuflady i nietypowe układy nie są czytelne jako sam formularz.
5. Kreator nie może tworzyć osobnego systemu wyceny. Ma wystawiać te same źródła danych/fakty robocze co zwykłe szafki, np. `front.count`, `hinge.count`, `shelf.count`, `drawer.count`, `cutout.count`, `routing.count`.

## Przycisk „Dane szafki”

Przy każdej szafce w WYWIADZIE ma docelowo pojawić się osobny przycisk `Dane szafki`.

Po kliknięciu otwiera się osobne aplikacyjne okno/pływający modal tylko do odczytu, poza modalem edycji szafki. Okno pokazuje, jakie wartości dana konkretna szafka zwraca do czynności i wyceny, np.:

- `cabinet.count` — liczba korpusów,
- `cabinet.width_mm` — szerokość,
- `cabinet.height_mm` — wysokość,
- `cabinet.depth_mm` — głębokość,
- `front.count` — liczba frontów,
- `front.dimensions` — wymiary frontów,
- `hinge.count` — liczba zawiasów,
- `shelf.count` — liczba półek,
- `drawer.count` — liczba szuflad,
- `appliance.count` — liczba AGD.

Ten podgląd nie zapisuje drugiej prawdy. Jeśli coś się nie zgadza, poprawia się dane szafki w normalnej edycji, a nie w podglądzie.

## Trybik ustawień

Trybik może mieć później dział z domyślnymi danymi i szablonami korpusów, np.:

- zlewowa: domyślna głębokość 56 cm,
- szufladówka: domyślna głębokość 51 cm,
- typy systemowe dostępne w WYWIADZIE,
- typy użytkownika zapisane z kreatora.

Na start nie robić pełnego kreatora w trybiku. Trybik ma być biblioteką/szablonami i konfiguracją, nie obowiązkowym krokiem przed dodaniem szafki w projekcie.

## Kolejność bezpieczna

1. Najpierw źródła danych i ich odczyt z obecnych szafek.
2. Potem podpięcie źródeł do cennika czynności i WYCENY.
3. Potem osobny przycisk `Dane szafki` poza modalem edycji.
4. Dopiero później projekt kreatora nietypowego korpusu w WYWIADZIE.
5. Na końcu możliwość zapisu nietypowej szafki jako szablonu.

## Zakazy architektoniczne

- Nie dublować danych szafki w osobnym magazynie.
- Nie podpinać podglądu faktów do modala edycji szafki bez osobnego etapu i testów regresji.
- Nie robić kreatora jako drugiego, niezależnego systemu materiałów/czynności/wyceny.
- Nie wymagać przechodzenia do ustawień, żeby stworzyć jednorazową nietypową szafkę w projekcie.

## 2026-06-09 — Kreator nietypowego korpusu a model robocizny

Przyszły kreator nietypowego korpusu ma działać w WYWIADZIE jako opcja dodania nietypowego korpusu do projektu. Użytkownik powinien móc utworzyć jednorazową szafkę nietypową, a dopiero opcjonalnie zapisać ją jako szablon do ponownego użycia.

Kreator nie ma tworzyć drugiego systemu wyceny. Dane nietypowego korpusu muszą zwracać te same fakty robocze (`FC.workQuantityFacts`) i korzystać z tego samego modelu cennika: `quantitySource` określa, ile liczyć, a `conditions` określają, kiedy reguła ma działać.
