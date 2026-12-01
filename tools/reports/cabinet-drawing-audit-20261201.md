# Odwzorowanie szafek w RYSUNKU

Stan sprawdzony na `main` `b95ba858e2b9f3ff40b0c5d4e42b4055db6298ba` po PR #186. Porównałem kreator szafek, zapisane parametry, generowanie frontów oraz grafikę w karcie szafki, wzorcu i RYSUNKU. Baza ma 9 typów dolnych, 6 wiszących, 5 modułowych i 3 układy zestawów. Trybik oferuje 44 pozycje wzorców, każdą w trzech stylach.

## Szafki stojące

| Wariant w kreatorze | Co pokazuje wydana wersja | Co powinno wynikać z wyboru |
|---|---|---|
| Standardowa | Jeden lub dwa fronty, obrys i nóżki | Wymiary, liczba frontów, właściwy sposób otwierania i osadzenie. Półki oraz szuflady wewnętrzne są detalem wnętrza. |
| Rogowa ślepa | Fronty i zaślepienie, symbole nerki lub Magic Cornera | Szerokość i strona zaślepienia oraz dostępna część z frontem. Półki, nerka i Magic Corner to wyposażenie za frontem. Przy nerce i Magic Cornerze formularz wymusza jeden front. Przykładowy wzorzec pokazuje dwa. |
| Narożna L | Prostokąt na rzucie i dwie umowne połówki na elewacji | Rzeczywisty obrys z GL, GP, ST i SP oraz wybranym odbiciem. Kreator ma taki szkic. Wymiary dwóch frontów już wynikają z geometrii narożnika i powinny trafić do RYSUNKU. |
| Piekarnikowa dolna | Piekarnik oraz pole na pozostały front. Pozycja góra/dół reaguje na wybór | Pokazać wybraną wysokość urządzenia i cztery układy z szufladą albo klapką nad urządzeniem lub pod nim. Klapkę renderer dziś oznacza jako zwykłe drzwi. Wysokość urządzenia powinna liczyć się względem przestrzeni nad nóżkami. |
| Zlewowa | Drzwi lub szuflada oraz znak zlewu w górnych 26% elewacji | Użyć pełnego frontu z zapisanych wymiarów i oznaczyć funkcję zlewu bez sztucznego poziomego podziału drzwiczek. Półka i szuflady wewnętrzne są wyposażeniem. Typ frontu sam w sobie nie podaje wymiaru misy ani jej położenia w blacie. |
| Zmywarkowa | Symbol urządzenia i uchwyt na całej szerokości | Otwór 450 lub 600 mm, jeden front według konfiguracji i odróżnienie symbolu urządzenia od widocznego frontu meblowego. Przegrody techniczne pozostają w detalach. Wzorzec 45 cm ma dziś przykładową szerokość 60 cm. |
| Lodówkowa | Osobny symbol dla wolnostojącej i do zabudowy, proporcja frontów 2 do 1 | W zabudowie pokazać podział wynikający z istniejących wymiarów frontów oraz oddzielne źródła dekoru górnego i dolnego frontu. Dla wolnostojącej pokazać sam sprzęt, podest albo obudowę zgodnie z wyborem. Rysunek dziś pomija podest i obudowę. |
| Szuflady | Pięć układów, proporcje frontów z geometrii rozkroju przy poprawnej konfiguracji | Zachować 1 dużą, 2 równe, 3 równe, 1 małą i 2 duże oraz 5 równych. Wariant 1 mała i 2 duże ma w geometrii rzeczywiste szczeliny, które renderer gubi, rozciągając układ po całej wysokości. System, model, prowadnice, nośność, szuflady wewnętrzne i kolor dna należą do wyposażenia. |
| Cargo | Jeden front z symbolem cargo | Zachować front i wymiary korpusu. Wybrany model systemu pokazać w wyposażeniu, o ile nie wpływa na rzeczywistą bryłę. |

## Szafki wiszące

| Wariant w kreatorze | Co pokazuje wydana wersja | Co powinno wynikać z wyboru |
|---|---|---|
| Standardowa | Jeden lub dwa fronty i dwa znaczniki zawieszek | Podział frontów i otwieranie. Dwa znaczniki mogą oznaczać rodzaj szafki. Rzeczywistą liczbę zawieszek można podać w parametrach produkcji. |
| Rogowa ślepa | Zaślepienie i widoczne fronty | Pokazać rzeczywistą szerokość zaślepienia i frontów. W kreatorze wiszącej wariant wnętrza to półki. |
| Narożna L | Prostokąt na rzucie, uproszczone fronty na elewacji | Zastosować GL, GP, ST, SP i odbicie tak jak w stojącej narożnej L. |
| Dolna podblatowa | Otwarta, drzwiowa albo szufladowa | Otwarta, jeden lub dwa fronty drzwi albo jedna lub dwie szuflady. W otwartej szafce widać półki lub widoczne wyposażenie. Grafika dziś nie różnicuje wnętrza, pleców ani rodzaju montażu. |
| Okapowa | Okap wbudowany, z szufladką lub podszafkowy | Podszafkowy jako element pod korpusem. Z szufladką z widoczną szczeliną tylko wtedy, gdy wynika z wybranego wariantu. Wbudowany osadzony wewnątrz. Obecne stałe proporcje są symboliczne, a miejsce szufladki wymaga określenia na podstawie konfiguracji. |
| Uchylna | Jeden albo dwa poziome fronty | Jedna klapa lub dwa połączone segmenty dla odpowiedniego systemu. Producent, model, sposób montażu HKi i kąt DUO powinny być dostępne w szczegółach. Dwa segmenty mają dziś tylko jeden wspólny wzorzec. |

## Moduły i zestawy

| Wariant | Co pokazuje wydana wersja | Co powinno wynikać z wyboru |
|---|---|---|
| Moduł standardowy | Jeden lub dwa fronty | Zachować fronty i realną podporę poniżej. |
| Moduł szufladowy | Te same pięć układów co stojąca | Dokładne proporcje bez odejmowania nóżek. Wnętrze i system okuć w szczegółach. |
| Moduł Cargo | Jeden front z symbolem cargo | Zachować model systemu w wyposażeniu i osobno bryłę podpartą przez dolny korpus. |
| Moduł uchylny | Jeden lub dwa poziome fronty | Te same zasady co dla wiszącej uchylnej, bez zawieszek. |
| Moduł piekarnikowy | Odwzorowuje niski albo wysoki piekarnik, mikrofalę, kolejność i wysokości, dwoje drzwi, pojedynczy front lub klapę | Zachować dokładny zapisany układ urządzeń i front nad nimi oraz punkt styku z dolną szafką. Wzorce pokazują tylko po jednym urządzeniu. Moduł z piekarnikiem i mikrofalą dzieli ustawienie stylu z samym piekarnikiem tej wysokości. |
| Zestawy A, C i D | RYSUNEK odczytuje korpusy pojedynczo | A to dwa sąsiednie dolne korpusy pod wspólną górą. C to pion dół i góra. D to pion dół, środek i góra. Jeden lub dwa wspólne fronty powinny obejmować zestaw zgodnie z kreatorem. Na elewacji widok nie korzysta dziś z frontów wspólnych zestawu. |

## Opcje wspólne

- **Montaż i wymiary.** Obrys, podparcie, orientacja, wysokość od podłogi i rzeczywista wysokość nóżek zmieniają geometrię. Dodatkowe nóżki i indywidualna liczba zawieszek są zapisane jako parametry produkcji. Obecne znaczniki graficzne mają stałą liczbę. Wysokość bez nóżek jest uwzględniana przy formatkach korpusu i standardowych frontach szuflad. Generator zwykłych frontów nadal odejmuje domyślną wysokość nóżek pomieszczenia, także gdy wysokość wpisano bez nóżek. To osobna rozbieżność geometrii produkcyjnej do weryfikacji przed zmianą.
- **Otwieranie.** Uchwyt klienta, podchwyt wiszących, TIP-ON, HEXA GTV, UKW i korytkowy są danymi szafki. Grafika „Z uchwytami” rysuje wspólny symbol niezależnie od tych danych. TIP-ON powinien pozostać bez uchwytu, podchwyt przy odpowiedniej krawędzi, a typ uchwytu powinien wynikać z wybranego systemu.
- **Materiały.** Karta, elewacja i rzut powinny używać tego samego źródła dekoru dla widocznej powierzchni. Obecnie RYSUNEK nadaje całej bryle jeden kolor po nazwie frontu lub korpusu. Kolor według nazwy jest przybliżony. Nie rozróżnia koloru m.in. dla dwóch frontów lodówki. Materiał pleców, PCV korpusu i dekor wnętrza mają znaczenie wtedy, gdy daną powierzchnię widać lub użytkownik ogląda detal.
- **Wnętrze, okucia i robocizna.** Rodzaj i liczba półek, dno, prowadnice, nośność, system szuflad wewnętrznych, zawiasy, otwieranie wspomagane, nawierty, okleinowanie, nietypowy projekt oraz czynności i przełącznik montażu sprzętu mają swoje konsekwencje techniczne. W zamkniętym widoku najczytelniej pokazać je w szczegółach. Zakres robocizny sam w sobie nie zmienia grafiki urządzenia.
- **Wzorzec.** Stan wyboru stylu jest wspólny dla projektów w bieżącym profilu. Po kluczu typu i wariantu zmienia wygląd karty i elewacji. Ustawienie stylu jest lokalne. Geometria, fronty, urządzenia i materiały powinny wynikać z projektu również przy zmianie stylu.

## Proponowana kolejność

1. Najpierw wspólna geometria rzutu, elewacji, podglądu i kolizji. Szczególnie narożniki, obustronne fronty narożnika, szafki stojące, połączenie modułu z podstawą i wspólne fronty zestawów.
2. Na elewacji użyć wymiarów i podziałów frontów z istniejących obliczeń, symboli urządzeń z ustawień konkretnej szafki i dekoru przypisanego do każdej powierzchni. Sprawdzić istniejące projekty i zapis po ponownym otwarciu.
3. Przetestować 20 typów, 3 zestawy oraz opcje zmieniające geometrię, wyposażenie i wygląd. Dla każdej reprezentatywnej kombinacji porównać konfigurator, kartę, RYSUNEK i dane formatek. Pokazać szczegóły niewidoczne za frontem bez zagęszczania podstawowej elewacji.

[Lista typów i generowanie frontów](../../js/app/cabinet/cabinet-fronts.js) · [Kreator narożnika](../../js/app/cabinet/corner-sketch.js) · [Warianty wzorców](../../js/app/cabinet/cabinet-appearance.js) · [Rzut i elewacja](../../js/app/ui/drawing-canvas.js) · [Zestawy](../../js/app/cabinet/cabinet-modal-set-wizard.js)
