# Hardware catalog seed v1 — 2026-05-07

## Ociekarki REJS 02.01.2027

Baza 73769486. [Konstrukcja i reguły](../../docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku). 32 nowe pozycje i dwa dotychczasowe identyfikatory 600 mm. 42 akcesoria REJS w 469 pozycjach fabrycznych. Warianty i ceny zakupu brutto wg sklepu REJS, VAT 23%, narzut startowy 20%. Kody, daty i ceny w [źródle cennika](../../js/app/catalog/hardware-catalog-seed-data.js). Ceny promocyjne do sprawdzenia przy zakupie.

| Sklep producenta | Warianty | Szerokości nominalne łącznie, mm |
|---|---:|---|
| [Jeden poziom](https://e-rejs.eu/ociekarka-jednopoziomowa) | 14 | 400, 450, 500, 600, 700, 800, 900 |
| [Variant 1](https://e-rejs.eu/ociekarka-variant-1) | 7 | 400, 450, 500, 600, 700, 800, 900 |
| [Variant 3](https://e-rejs.eu/ociekarka-variant-3) | 13 | 400, 450, 500, 600, 700, 800, 900 |

Dostępność zależy od wykończenia. Model poglądowy. Przed produkcją sprawdzić wymiary wybranego kompletu i miejsce na naczynia. Przyjęto 75 mm rezerwy nad poziomem kosza, tylną zaślepkę z zakryciem 20 mm aluminium oraz dotychczasowe stawki profili LINE. Cennik nie rozdziela cen profili według kołnierza. Pióro jest w opisie technologicznym i pracy, bez nowej pozycji zakupu.

Próby lokalne na danych syntetycznych, bez operacji LIVE

- [Katalogi](../code-global-catalogs-smoke.js) 15/15. [Kalkulacja](../labor-work-plan-smoke.js) 45 grup. [Próby ociekarki](../helpers/rack-cases.js) obejmują zmianę szerokości i serii, rozkrój, PCV, bazówkę, dopasowanie, światło, zasilanie i sterowanie.
- [Projektant](../design-tools-smoke.js) cztery standardy, dobór 800 zamiast 600 mm, zachowanie starej szafki, jedna cena albo ręczna dopłata, odczyt czterech wariantów LED i geometria 3D. [Galeria](../helpers/fitting-cases.js) wszystkie 34 modele.
- [Walidacja](../local-cabinet-validation-smoke.js) 21 wariantów wraz z odtworzeniem danych projektu. [Chrome 158 Windows](../helpers/local-cabinet-native-cases.js) w oddzielnym profilu DEMO, odmowa 650 mm przed zapisem, zmiana na Variant 3 chrom 900, 26 szafek po restarcie offline. Próba formularza poprzedza ostatnie korekty dopłaty i geometrii LED, które sprawdzono odrębnie w kalkulatorze i scenie.
- [Pierwszy Preflight #278](https://github.com/mebleszek/meble-app/actions/runs/53230228532) zatrzymały trzy testy ze starymi liczebnościami. Porównanie ze zbiorem 73769486 wykazało dokładnie 32 nowe warianty i 6 nowych norm, bez zmian wcześniejszych rekordów. Korekta kontroluje też nazwy ID norm i liczbę nowych wariantów.
- Po korekcie Windows DEMO potwierdził aktualizację ze starego workera i ponowny start. PDF 13/13. Próba cennika potwierdziła 61 → 256 norm, zapis i zachowanie prywatnych wpisów. Później lokalny adapter nie potwierdził zamknięcia Chrome w limicie czasu, pełny wynik tego scenariusza oceniamy w CI. Bez próby na telefonie i na danych właściciela.

## Akcesoria REJS 01.01.2027

Właściciel skorygował zakres [#274](https://github.com/mebleszek/meble-app/pull/274). Najpierw przywrócenie czterech akcesoriów bez 108 pozycji szuflad i prowadnic (7f410be6). Następnie usunięcie czterech zamienników, wszystkie rozmiary wkładów i zakup bezpośrednio w REJS. [Zasady Projektanta](../../docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku). Pozostałe marki tylko do analizy.

436 pozycji startowych. Jeden dostawca REJS (e-rejs.eu), VAT 23%, narzut startowy 20%. Kwoty zakupu brutto za sztukę wg wariantu i SKU sprawdzone 01.01.2027 w sklepie producenta.

- [Wkłady PRO](https://e-rejs.eu/wklad-szufladowy-pro) białe co 100 mm, od 300 do 900 mm. Ceny 19,46 / 21,76 / 27,23 / 31,12 / 35,62 / 38,63 / 41,98 zł. [Wymiary i docinanie](https://api.rejs.eu/uploads/pro_be578b5be7.png).
- [Ociekarka jednopoziomowa](https://e-rejs.eu/ociekarka-jednopoziomowa) czarny mat 600 za 79,69 zł. Wariant chromowany 600 niedostępny w aktualnym wyborze. [Variant 1](https://e-rejs.eu/ociekarka-variant-1) biała 600 za 51,56 zł.
- [PRAKTIKO 60](https://e-rejs.eu/pojemnik-na-odpady-praktiko-60-podwojny) podwójny srebrny H300 za 116,49 zł.

Próby zmiany katalogów 8671d41b, 7f410be6 i aca493de dały zgodne listy ID i 10 pozycji REJS. Powtórzenie bez zmian. Wymiana wyłącznie pełnych zgodnych wpisów fabrycznych, zachowane własne oferty i 76 przenosin z grudnia. Usunięte z oferty fabrycznej ociekarki Nomet, wkład Peka i segregator GTV. Przy ponownym przeliczeniu wcześniejsze odwołania do niedostępnych zamienników wskazują odpowiedni REJS. Bez edycji zapisanych projektów i ofert.

Lokalnie sprawdzono katalog, własne SKU, siedem cen, zmianę rozmiaru, odmowę przy braku pozycji, cztery standardy, galerię i odczyt starego segregatora. Aktualizacja starszej instalacji Android z kontrolą zachowanych rekordów wymaga Linux CI.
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
