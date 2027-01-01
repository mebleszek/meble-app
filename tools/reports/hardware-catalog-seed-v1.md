# Hardware catalog seed v1 — 2026-05-07

## Akcesoria REJS 01.01.2027

Właściciel skorygował zakres [#274](https://github.com/mebleszek/meble-app/pull/274). [Zasady Projektanta](../../docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku). 434 pozycje startowe. Cztery przywrócone z aca493de z identycznymi ID, źródłami, cenami z 23.12 i narzutami. Wraca NTM dla drugiej ociekarki. W katalogu pozostają także zamienniki z 31.12 i 76 przeniesionych ofert.

Próba na katalogach 8671d41b i aca493de potwierdziła dołączenie czterech brakujących pozycji lub zachowanie już obecnych. Wycofane pozostaje 108 pozycji. Kolejna próba bez zmian. Bez zapisu do projektów i ofert. Ponowne przeliczenie włączonego wkładu korzysta z PRO. Jawnie przypisane produkty ociekarek i segregatorów zachowują swój identyfikator.

Lokalnie sprawdzono katalog, ochronę własnych ofert, cztery standardy, galerię, szuflady i cenę wkładu (również po zmianie ceny i przy niedostępności). Aktualizacja starszej instalacji Android z kontrolą zachowanych rekordów wymaga Linux CI.

## Dostawcy 31.12.2026

Właściciel zlecił przeniesienie zgodnych ofert do preferowanych sklepów, wycofanie całej marki REJS i wydanie. Bez przerabiania projektów. Zmiana dotyczy katalogu akcesoriów. Zapisane wyceny pozostają bez zmian. Ponowne przeliczenie starego projektu może wymagać wyboru dostępnego okucia.

- Baza aca493de. Z 538 pozycji wycofano 112 REJS. [Cztery zamienniki](../../docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku) mają nowe ID. Nowy katalog ma 430 pozycji.
- MAGO przejmuje 49 kompletów Axis Pro, 8 par Modern Slide, 5 par GX, 7 uchwytów UZ-819, 3 HEXA i ściemniacz z przewodem 2 m. Bivert przejmuje T60H4570, T60H4140 i 833.89.106. Meble.pl pozostaje z 2 pozycjami. Źródła i ceny brutto w rekordach. Identyfikator może zawierać historyczny sklep, o dostawcy decyduje pole supplierId.
- Aktualizacja wspólnego katalogu zastępuje tylko identyczne wcześniejsze ceny startowe z całym niezmienionym rekordem i aktywnym docelowym dostawcą bez indywidualnego rabatu. Wycofanie REJS dotyczy wszystkich akcesoriów tej marki, w tym ręcznych. Bez zmian reguł Firebase ani bezpośrednich operacji administracyjnych.
- Próba na publicznym katalogu poprzedniej wersji potwierdziła 76 przenosin i zgodność replik, ponowna próba bez zmian. Testy katalogu, preferencji, szuflad, Projektanta, aplikacji i statyczny Preflight przeszły. Po pierwszej próbie skorygowano oczekiwanego dostawcę i szerokość szafki testowej Axis Pro. Integracja Chromium z D-Bus wymaga Linux CI.

Kontrola aktualizacji Androida w [pierwszym CI](https://github.com/mebleszek/meble-app/actions/runs/53000193495/job/164104312324) wykryła dwa zachowane rekordy REJS w starszym mechanizmie scalania. Odtworzono 432 zamiast 430 pozycji. Wycofanie poprzedza dołączenie nowych pozycji. Dla każdego zachowanego starego wpisu nadal obowiązuje kontrola dokładnego zapisu.

[Druga próba](https://github.com/mebleszek/meble-app/actions/runs/53001215983/job/164108314865) wykryła ponowne dodawanie pięciu nieużywanych sklepów. Z fabrycznej listy usunięto Intago, BIMEB, NTM, Mexle i Art-Meb. Już zapisane słowniki dostawców i rabaty pozostają. Kontrola zakupów ręcznych i zgodności wszystkich dostawców z produktami obejmuje także poprzednią wersję katalogu.

## Baza historyczna

Start: `site_hardware_bundle_inputs_v1.zip`.

## Zakres z maja 2026

- Dodano `js/app/catalog/hardware-catalog-seed-data.js` jako osobny moduł danych seedów oraz `js/app/catalog/hardware-catalog-seeds.js` jako osobny moduł merge.
- Podłączono seed do `catalog-store.js` przez `FC.hardwareCatalogSeeds.mergeAccessorySeeds()`.
- Seed dodaje pozycje Blum/GTV/Peka/Nomet/Rejs bez nadpisywania ręcznie edytowanych rekordów.
- Usuwany jest wyłącznie dokładny placeholder `a1 / Blum / B1 / Zawias Blum`, jeżeli nie ma źródła i notatki.

## Pozycje seed

- Blum: CLIP top BLUMOTION 110°, wpuszczany 110°, zerowy uskok 155°, 170° narożny, TANDEMBOX.
- GTV: zawias 110° cichy domyk oraz Modern Box.
- Peka: cargo SNELLO / SNELLO FIORO.
- Nomet: cargo 150 Standard Pro oraz Cargo MAXI.
- Rejs: Comfort Box / Comfort Box Plus.

## Audyt danych/chmury

- Brak nowych bezpośrednich zapisów do `localStorage`.
- Seed zostaje katalogiem użytkownika, a nie snapshotem projektu/oferty.
- Stabilne ID seedów przygotowują późniejsze mapowanie do dokumentów katalogowych w chmurze.

## Testy

- `node --check js/app/catalog/hardware-catalog-seed-data.js`
- `node --check js/app/catalog/hardware-catalog-seeds.js`
- `node --check js/app/catalog/catalog-store.js`
- `node --check js/app/catalog/catalog-migration.js`
- `node --check tools/app-dev-smoke.js`
- `node tools/check-index-load-groups.js`
- `node tools/app-dev-smoke.js`
- `node tools/rozrys-dev-smoke.js`
- `node tools/local-storage-source-audit.js`
- `node tools/dependency-source-audit.js`
- `node tools/wycena-architecture-audit.js`
