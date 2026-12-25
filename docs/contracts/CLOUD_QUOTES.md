# Historia ofert, snapshoty i ręczne czynności

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## 2026-05-02 — Status źródłowy oferty przy zastępowaniu zakresów

- Nie zmieniono formatu danych ani storage; poprawka działa na istniejących snapshotach i statusach pokoi.
- Dla przyszłej chmury ważna jest zasada źródła statusu: status pokoju wynikający z zaakceptowanej końcowej oferty może zostać cofnięty, jeśli ta konkretna końcowa oferta zostanie zastąpiona/odrzucona przez zaakceptowaną wycenę wstępną obejmującą ten zakres.
- Ręczny status pokoju pozostaje osobnym źródłem procesu i nie może być nadpisywany globalną rekonsyliacją ofert spoza swojego zakresu.
- Ten podział źródeł będzie istotny przy modelowaniu Firestore: `quotes`/snapshoty ofert i statusy procesowe pokoi muszą być synchronizowane zakresowo, nie globalnie po inwestorze.


## 2026-05-02 — Manual status restore v1

- Dodano pole domenowe pokoju `lastManualProjectStatus` jako lokalny odpowiednik przyszłego zdarzenia/komendy: ostatnia ręczna decyzja procesowa użytkownika dla pomieszczenia.
- To nie jest nowy klucz storage i nie tworzy osobnego magazynu danych; pole jest częścią rekordu pokoju inwestora, więc później może mapować się do dokumentu `rooms/{roomId}` albo do eventu statusowego w Firestore.
- Chmurowy model powinien rozróżniać: status wynikający z zaakceptowanej oferty (`quotes` ze scope) oraz ostatni ręczny status procesu (`lastManualProjectStatus` / event manual status). Rekonsyliacja ma być zakresowa, a nie globalna po inwestorze.
- Gdy pokój wypada ze wspólnej zaakceptowanej oferty, brak aktywnej oferty dla tego pokoju oznacza powrót do ostatniego ręcznego statusu, nie automatyczny reset do `Nowy`.


## 2026-05-02 — App core namespace split v1

- Zmiana nie dodaje nowego klucza storage, migracji ani formatu danych.
- Fallback storage/project został przeniesiony z `app.js` do `js/app/bootstrap/app-core-namespace.js`, ale produkcyjnie nadal korzysta z istniejących granic `FC.storage`, `FC.schema` i `FC.project` / `project-bridge`.
- To poprawia cloud-readiness app shell: bootstrapping namespace jest oddzielony od runtime shellu, a przyszła wymiana lokalnego `FC.project` na adapter zdalny nie będzie wymagała dopisywania logiki do `app.js`.
- Nie zmieniono polityki backupów ani nie ruszono retencji/oczyszczania.


## 2026-05-02 — App legacy bridges split v1

- Wydzielenie `js/app/bootstrap/app-legacy-bridges.js` nie dodało żadnego nowego storage ani nie zmieniło formatu danych.
- `app.js` pozostaje bez bezpośredniego `localStorage/sessionStorage`; globalne delegatory cabinet/material/price są teraz oddzielone od shellu runtime.
- Dla przyszłej chmury ważne: nie dopisywać do `app-legacy-bridges.js` zapisu danych ani adapterów. Ten moduł ma być wyłącznie warstwą zgodności wywołań.


## 2026-05-03 — Optimization checkpoint v1 / test storage isolation

- Nie dodano nowego storage ani nie zmieniono formatu danych runtime.
- Zmieniono tylko izolację testów: suita recovery Inwestora lokalnie czyści i przywraca techniczny klucz `fc_edit_session_v1`, żeby testy odzysku inwestorów z `projectStore`/snapshotów ofert nie odzyskiwały danych z sesji edycji zostawionej przez wcześniejszy test.
- Dla przyszłej chmury wniosek pozostaje taki sam: snapshot sesji edycji jest technicznym stanem tymczasowym i nie może być traktowany jak trwałe źródło domenowe na równi z inwestorem/projektem/ofertą.


## 2026-05-03 — Pricing labor rules v1

- Model robocizny/czynności został dodany jako rozszerzony katalog `quoteRates`, ale bez nowych bezpośrednich zapisów `localStorage`. Dane nadal przechodzą przez istniejący store katalogów.
- Dla przyszłej chmury robocizna powinna być traktowana jako osobny namespace/collection katalogu wycen: stawki godzinowe, definicje robocizny, reguły gabarytu i pakiety ilościowe.
- Wewnętrzne wyliczenia WYCENY zapisują snapshot `lines.labor`; stara oferta ma zachować przeliczone nazwy, normoczasy, stawki, gabaryty i kwoty z dnia wygenerowania. Nie przeliczać historycznych ofert po zmianie katalogu robocizny.
- `labor-catalog-definitions.js` zawiera domyślne seed records, a `labor-catalog.js` normalizację/kalkulację. Przy migracji do chmury te definicje powinny być migracją katalogu użytkownika, nie technicznym cache.
- Dane robocizny przy szafce docelowo mogą trafić do modelu szafki jako referencje do definicji (`laborItems`), ale snapshot oferty musi zapisywać pełne przeliczone szczegóły.
- W tej paczce `laborItems` są już zapisywane przy szafce jako referencje do definicji robocizny z ilością; przy chmurze traktować to jako dane domenowe szafki, nie cache.


## 2026-05-03 — Pricing labor test fix v1

- Zmiana dotyczy tylko testu migracji katalogów po rozszerzeniu `quoteRates` o robociznę.
- Dla przyszłej chmury utrzymujemy zasadę: zapisane katalogi użytkownika mają pierwszeństwo przed legacy kluczami, ale migracja może dołączyć brakujące systemowe/defaultowe definicje katalogu robocizny jako dane użytkownika do dalszej edycji.
- Historyczne oferty nadal muszą trzymać snapshot `lines.labor`, a nie odczytywać po czasie aktualnych definicji katalogu.

## 2026-05-03 — Pricing labor unified picker v1

- Definicje robocizny są traktowane jako wspólny katalog czynności (`usage: universal`). Dla przyszłej chmury nie modelować osobnych kolekcji `manualRates` i `cabinetRates`; lepszy kierunek to jedna kolekcja definicji robocizny z polami zastosowania, `autoRole`, aktywnością i metadanymi.
- Wybory użytkownika pozostają danymi projektu/oferty: czynności ręcznie dodane w WYCENIE są zapisywane jako selekcje oferty, a czynności przy szafce jako dane tej szafki. Definicja katalogowa i użycie w projekcie nie mogą być tym samym dokumentem.
- Montaż AGD wynikający z typu szafki ma jawny override w danych szafki (`applianceMountingMode`): brak wartości oznacza domyślny montaż dla kompatybilności, a `none` oznacza świadome wyłączenie automatycznej pozycji.
- Snapshot oferty powinien nadal zamrażać przeliczone linie robocizny i stawki; zmiana katalogu robocizny w chmurze nie może przeliczać starych ofert.

## Pricing labor manual accordion v1 — 2026-05-03

- Poprawka nie zmienia modelu danych ani storage: `rateSelections` dalej pozostaje częścią draftu/snapshotu oferty.
- Zmiana jest UI/render-only dla WYCENY: ręczne czynności są renderowane w osobnym akordeonie, ale dane pozostają w tym samym cloud-ready kontrakcie oferty.

## 2026-05-03 — Czynności labor workspace v1

- Przeniesienie UI robocizny do zakładki `CZYNNOŚCI` nie dodaje nowego storage. Ręczne czynności nadal zapisują się w istniejącym draft boundary `quoteOfferStore.rateSelections`.
- Podgląd czynności szafek jest wyliczany z aktualnych danych projektu i katalogu robocizny, bez nowego cache. To pozostaje zgodne z przyszłym adapterem chmurowym: źródłami prawdy są projekt/szafki, katalog robocizny i draft oferty.

## Czynności labor calc help v1 — 2026-05-04

- Zmiana dotyczy tylko prezentacji i helperów UI katalogu robocizny oraz podglądu kalkulacji w `CZYNNOŚCI`; nie dodano nowego storage ani nowego klucza danych.
- Do snapshotów robocizny dodano jawne pole `laborPrice` w szczegółach komponentu, żeby widok mógł pokazać rozbicie ceny bez ponownego zgadywania formuły. To jest część przeliczonego snapshotu robocizny, a nie osobny magazyn danych.


## 2026-05-04 — cennik robocizny: reguła gabarytu

- Decyzja danych: w definicji robocizny pola `volumePricePerM3` i `volumeTimeMode` nadal mogą istnieć w modelu, ale runtime nie powinien liczyć ich podwójnie.
- Jeśli `volumeTimeMode` jest aktywny i faktycznie generuje `volumeHours`, kalkulacja ignoruje `volumePricePerM3`; dzięki temu oferta/snapshot nie zawyża kosztu przez dwa nośniki tego samego gabarytu.
- To utrzymuje model gotowy pod chmurę: nie trzeba migrować struktury rekordu, zmienia się interpretacja reguły i snapshot nadal zapisuje gotowy wynik kalkulacji.

## Hardware catalog model v1 — 2026-05-04

- Katalog okuć pozostaje danymi katalogowymi użytkownika, oddzielonymi od projektów i ofert. W przyszłej chmurze powinien mapować się do dokumentów katalogowych użytkownika, np. `users/{userId}/catalogs/hardware/items/{itemId}` oraz osobnej listy producentów albo słownika producentów.
- Dodano nowy lokalny klucz katalogowy `hardwareManufacturers` przez `catalogStore`, nie przez bezpośrednie zapisy UI do `localStorage`.
- Pozycje akcesoriów/okuć trzymają dane handlowe i źródłowe: jednostkę, kategorię, serię, cenę zakupu, narzut, cenę do wyceny, źródło ceny, datę ceny, status i notatkę. Te dane nie są snapshotem oferty — snapshot okuć będzie osobnym późniejszym etapem.
- Przy późniejszym podpięciu do szafek i WYCENY trzeba zapisywać snapshot ceny, jednostki, źródła i daty ceny w ofercie, żeby zmiana katalogu nie przeliczała historii.

## Hardware supplier pricing v1 — 2026-05-04

- Dodano rozdzielenie katalogu okuć na pozycje (`accessories`), producentów (`hardwareManufacturers`), dostawców (`hardwareSuppliers`) i ustawienia cen (`hardwareSettings`). W chmurze powinno to mapować się na osobne dokumenty/słowniki użytkownika, nie na dane projektu.
- Cena do wyceny i koszt firmy są różnymi polami domenowymi. Przyszły snapshot oferty powinien zamrażać obie wartości: cenę dla klienta oraz koszt zakupu firmy z dnia wyceny, żeby raport rentowności działał po zmianach katalogu.
- Rabat dostawcy służy do liczenia realnego kosztu firmy; domyślna baza ceny do wyceny może pozostać `catalogGross`, czyli cena katalogowa bez rabatu + narzut.
- Przyszłe raporty rentowności projektu powinny używać snapshotów kosztów materiałów/okuć/robocizny oraz później wpisanych realnych godzin montażu, liczby ludzi i kosztów dodatkowych. Nie wyliczać raportów z aktualnych cen katalogowych po czasie.



## Hardware catalog seed v1 — 2026-05-07

- Seed realnych okuć jest traktowany jako katalogowy bootstrap użytkownika, nie jako dane projektu i nie jako snapshot oferty.
- Merge seedów działa po stabilnym `id` oraz podpisie producent+symbol+nazwa, żeby można było później mapować pozycje do dokumentów katalogowych w chmurze bez duplikowania.
- Ręcznie zmienione pozycje użytkownika nie są nadpisywane przez seed; wyjątek dotyczy tylko dokładnego starego placeholdera `Zawias Blum`, który nie jest realnym rekordem biznesowym.
- Przy przyszłym snapshotowaniu do WYCENY trzeba zamrażać użyte ceny, źródło i datę ceny z katalogu, bo seedy mogą być później poprawione ręcznie albo zsynchronizowane z chmurą.

## Hardware bundle inputs v1 — 2026-05-05

- Zestawy okuć zapisują `bundleItems` jako referencje do istniejących pozycji katalogowych plus ilości, a nie jako skopiowane pełne rekordy. To jest zgodne z przyszłą chmurą, bo pozwala trzymać katalog jako osobną kolekcję.
- Jednocześnie pozycja zestawu zapisuje podsumowania `bundleComponentsCatalogGross` i `bundleComponentsPurchaseGross`, aby można było łatwo robić podgląd i późniejszy snapshot kosztu w ofercie.
- Przy przyszłym snapshotowaniu do WYCENY trzeba zamrażać cenę zestawu i jego skład z daty oferty, bo późniejsza zmiana ceny składnika nie może zmieniać starej oferty.
- Dane cenowe okuć dalej rozdzielają koszt firmy od ceny do wyceny klienta; to zostaje fundamentem przyszłych raportów rentowności projektu.


## Hardware import/export v1 — 2026-05-07

- Import/eksport katalogu okuć jest traktowany jako boundary danych katalogowych użytkownika, nie jako backup technicznego cache.
- JSON/XLSX obejmuje pozycje okuć, producentów, dostawców i ustawienia cenowe. Te dane powinny w przyszłej chmurze mapować się do katalogu użytkownika, np. `users/{userId}/catalogs/hardware/*`.
- Import zapisuje przez `catalogStore`, więc późniejsza migracja może podmienić lokalny adapter na chmurowy bez przepisywania UI importu.
- Kolumna `id` w XLSX musi pozostać stabilną kotwicą rekordu. Nowe wiersze bez `id` dostają lokalne `hw_user_*`; po przyszłej synchronizacji będą wymagały mapowania lokalnego ID na dokument chmurowy.
- Import `merge` nie usuwa brakujących rekordów, a tryb `replace` jest osobną świadomą operacją. To ogranicza ryzyko utraty danych przed wdrożeniem prawdziwej synchronizacji/chmury.
- Snapshot ofert/WYCENY nadal musi w przyszłości zamrażać użyte ceny i koszt firmy; import katalogu nie może przeliczać starych ofert.

## Reguła kluczy lokalnych pod backup i przyszłą chmurę — 2026-05-07

- Każdy lokalny klucz z danymi użytkownika, katalogów, cenników, inwestorów, projektów, ofert albo ustawień biznesowych, który ma wejść do globalnego backupu, musi zaczynać się od `fc_` i mieć wersję, np. `fc_hardware_suppliers_v1`.
- Luźne klucze bez prefiksu `fc_`, np. `hardwareSuppliers` albo `hardwareSettings`, mogą istnieć tylko jako stare źródła migracji. Nowy kod nie powinien ich używać jako docelowego storage danych biznesowych.
- Migracja ma działać bez utraty danych: odczytać nowy `fc_*`, jeśli istnieje; jeśli nie istnieje, odczytać legacy; zapisać wynik pod nowym `fc_*`; dopiero po tym usunąć dokładny legacy klucz.
- Dla chmury ta zasada jest etapem przejściowym: `fc_*` stanowi lokalny adapter/snapshot użytkownika, a później powinien mapować się do dokumentów/kolekcji Firestore bez przepisywania UI.

## Backup storage keys v1 — 2026-05-07

- Dostawcy okuć migrują z `hardwareSuppliers` do `fc_hardware_suppliers_v1`.
- Ustawienia katalogu okuć migrują z `hardwareSettings` do `fc_hardware_settings_v1`.
- `catalogStore` nadal jest lokalnym adapterem katalogu; nowy `catalog-storage-policy.js` tylko pilnuje nazw kluczy i migracji legacy → `fc_*`.
- Globalny backup Ustawień powinien od tej paczki obejmować pozycje okuć (`fc_accessories_v1`), producentów (`fc_hardware_manufacturers_v1`), dostawców (`fc_hardware_suppliers_v1`) i ustawienia (`fc_hardware_settings_v1`).

## Hardware Excel template v1 — 2026-05-07

- XLSX katalogu okuć jest warstwą wejścia/wyjścia dla danych katalogowych użytkownika, ale źródłem prawdy pozostaje znormalizowany model katalogu po stronie aplikacji.
- Formuły i listy wyboru w Excelu są udogodnieniem roboczym; import nadal przechodzi przez walidację i normalizację `hardware-catalog.js`, co jest zgodne z przyszłą chmurą i późniejszą synchronizacją.
- Nowe wiersze bez `id` dostają lokalne `hw_user_*`. Przy wdrożeniu chmury trzeba będzie utrzymać mapowanie lokalnego ID na dokument w katalogu użytkownika, żeby import z Excela nie tworzył duplikatów.
- Arkusz nie może aktualizować historycznych snapshotów WYCENY. Import zmienia katalog bieżący, a przyszłe oferty muszą zamrażać użyte ceny/koszty osobno.


## Hardware Excel import defaults — 2026-05-09

- Import XLSX katalogu okuć nadal zapisuje dane przez `catalogStore`, a nie bezpośrednio bokiem do `localStorage`; dzięki temu pozostaje przygotowany pod późniejsze zastąpienie lokalnego adaptera chmurą.
- Nowe pozycje z Excela mogą mieć puste `id`; przy imporcie aplikacja nadaje stabilne `hw_user_*`, a kolejne eksporty przenoszą już to ID do końcowej kolumny arkusza.
- Braki pól obowiązkowych są rozwiązywane przed zbudowaniem planu importu, pozycja po pozycji. Do store trafiają dopiero rekordy kompletne albo świadomie pominięte.
- Dane domyślne importu, takie jak VAT, dostawca, rabat, narzut, baza ceny, sposób liczenia i data ceny, pochodzą z ustawień katalogu albo kontrolowanych domysłów importu. Nie tworzyć nowych luźnych kluczy storage dla tych ustawień.

## Hardware file snapshot fix v1 — 2026-05-09

- Import katalogu okuć nadal pozostaje lokalnym boundary danych katalogowych, ale odczyt pliku wejściowego musi być wykonywany natychmiast po wyborze pliku.
- Parser i resolver braków obowiązkowych nie powinny przenosić dalej żywej referencji `File`; mają pracować na snapshocie danych w pamięci, co ułatwia późniejsze przepięcie importu na chmurę lub kolejkę synchronizacji bez zależności od systemowego uchwytu pliku.


## Hardware supplier prices v1 — 2026-05-10

- Wiele cen dostawców jest teraz częścią rekordu okucia w `fc_accessories_v1` jako `supplierPrices`; to pozostaje w lokalnym adapterze katalogu i nie dodaje nowego niebackupowanego klucza.
- Cloud-ready model: w Firestore `supplierPrices` może zostać tablicą przy pozycji katalogu albo podkolekcją `supplierPrices` pod `hardware/items/{itemId}`. Klucz logiczny dla bieżącej ceny to `item + supplier`, a nie ręcznie zarządzane `priceId` w Excelu.
- W katalogu żywym nie utrwalać wartości łatwo wyliczalnych z dostawcy, takich jak VAT/rabat/zakup po rabacie, poza pochodnymi legacy polami kompatybilności. Źródłem prawdy ceny dostawcy jest cena katalogowa netto/brutto, dostawca, data i `useForQuote`.
- Snapshot WYCENY w przyszłym etapie musi zapisać pełne wartości użyte w ofercie: dostawcę ceny, VAT/rabat z dnia wyceny, zakup po rabacie i cenę do wyceny. Nie wolno później przeliczać starej oferty z aktualnego katalogu.
- Import XLSX `Ceny_dostawcow` ma być idempotentny po `okucie + dostawca`: duplikowanie wiersza i zmiana dostawcy/ceny tworzy albo aktualizuje cenę tego dostawcy bez wymagania ręcznego `id_ceny`.

## Hardware supplier price status/types v1 — 2026-05-11

- Dodano katalogowe słowniki `fc_hardware_categories_v1` i `fc_hardware_types_v1`; oba są danymi użytkownika i muszą być objęte globalnym backupem oraz przyszłą synchronizacją/chmurą.
- W przyszłym Firestore kategorie i typy/cechy powinny być oddzielnymi dokumentami/słownikami użytkownika, np. `users/{userId}/catalogs/hardware/categories` i `users/{userId}/catalogs/hardware/types`, a nie twardą listą w kodzie.
- Typ/cecha przechowuje listę dozwolonych kategorii. To mapowanie jest decyzją użytkownika i nie może być zgadywane automatycznie przy imporcie.
- Dla zamienników producentów klucz logiczny ma pozostać prosty: `manufacturer + category + hardwareType`. W aktywnym katalogu użytkownika taka kombinacja powinna wskazywać maksymalnie jedną pozycję.
- Status ceny jest częścią konkretnej ceny dostawcy (`supplierPrices[].priceStatus`), nie globalnym statusem okucia. Snapshot oferty w przyszłości nadal musi zamrażać faktycznie użyty status/źródło/cenę z dnia wyceny.
