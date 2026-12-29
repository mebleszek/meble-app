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
