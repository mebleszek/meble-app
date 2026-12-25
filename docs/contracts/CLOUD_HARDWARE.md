# Katalogi, import i ustalenia dostawców

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## Hardware supplier price import fix v1 — 2026-05-11

- Import cen dostawców pozostaje idempotentny po kluczu logicznym `hardware item + supplier`; nie dodawać ręcznego `id_ceny` jako wymagania dla użytkownika Excela.
- Dane użytkownika w katalogu mają przechowywać cenę katalogową netto/brutto, dostawcę, datę ceny, status ceny i `useForQuote`. Pochodne wartości mogą być liczone przy normalizacji, a snapshot oferty ma je zamrozić dopiero w WYCENIE.
- Błędy arkusza (`#REF!`, `#VALUE!`, itd.) są traktowane jako śmieci importu, nie jako dane domenowe. Przy przyszłej chmurze nie wolno synchronizować takich wartości do `hardware/items` ani podkolekcji cen.
- Status `current` importowany z `Ceny_dostawcow` jest statusem konkretnej ceny dostawcy, a nie globalnym statusem pozycji. Nie używać go do masowego oznaczania okucia jako `Do sprawdzenia`.


## Hardware import bulk/diff/types fix v1 — 2026-05-11

- Zmiana pozostaje w obecnym lokalnym modelu katalogu i nie dodaje nowych trwałych kluczy storage. Import po analizie zapisuje przez `catalogStore` do istniejących danych katalogu okuć.
- Hurtowy import cen nie wymaga technicznych ID od użytkownika. Dla przyszłej chmury oznacza to jasny kontrakt dopasowania: stabilne ID ma pierwszeństwo, ale użytkowy klucz `producent + symbol + dostawca` jest obsługiwany jako bezpieczny import z cenników hurtowni.
- Podgląd importu liczy realny diff: oddziela okucia bez zmian od okuć zmienionych oraz ceny dodane/zmienione/bez zmian/pominięte. To ogranicza przypadkowe nadpisy przy przyszłej synchronizacji.
- Excel pozostaje formularzem wejściowym bez zapętlonych formuł netto/brutto; obliczenie brakującej strony ceny jest częścią importu/modelu, a nie logiką arkusza.


## Hardware supplier price create item v1 — 2026-05-12

- Zmiana dotyczy lokalnego importu/exportu katalogu okuć i nadal pracuje przez istniejące boundary `catalogStore`; nie dodano nowych kluczy `localStorage`.
- Nowe okucia utworzone z arkusza `Ceny_dostawcow` trafiają do istniejącej kolekcji katalogu okuć `fc_accessories_v1` razem z `supplierPrices` przy pozycji.
- Import nie tworzy nowych producentów ani dostawców z nazw wpisanych w cenach dostawców. Producent i dostawca muszą być rozpoznane z istniejących słowników, co zmniejsza ryzyko rozjazdu danych przy przyszłej synchronizacji chmurowej.
- Klucz użytkowy dla hurtowego importu ceny pozostaje jawny i przenośny do chmury: `producent + symbol + dostawca`. Techniczne `okucie_id` i `dostawca_id` pozostają pomocnicze, nie wymagane w ręcznej pracy z cennikiem.
- Brakująca data ceny jest uzupełniana przy imporcie po stronie aplikacji, a nie formułami arkusza; snapshot przyszłej WYCENY nadal musi zamrażać wartości osobno.

## Hardware import create item resolver v1 — 2026-05-12

- Zmiana dotyczy importu danych katalogu okuć i nie dodaje nowych kluczy storage.
- Nowe kategorie dodawane z modala resolvera importu są zapisywane przez istniejący `catalogStore.saveHardwareCategories()` i nadal trafiają do `fc_hardware_categories_v1`.
- Nowe okucia utworzone z `Ceny_dostawcow` nadal trafiają do istniejącej listy `fc_accessories_v1`; dane cen dostawców pozostają w `supplierPrices` przy okuciu.
- Import nie używa numeru wiersza Excela jako klucza danych. Powiązanie pozostaje po danych użytkowych `producent + symbol + dostawca`, z technicznym `okucie_id` jako opcjonalną szybką ścieżką.
- Zablokowano automatyczne domyślne wartości `Inne`/`szt.` dla nowych okuć z arkusza cen, żeby nie tworzyć brudnych rekordów przed przyszłą synchronizacją/chmurą.



## Hardware import resolver supplier gap v1 — 2026-05-12

- Zmiana dotyczy istniejącego boundary import/export katalogu okuć i nie dodaje nowego storage.
- Uzupełnianie braków przy imporcie nowych okuć z arkusza `Ceny_dostawcow` obejmuje teraz dostawcę, kategorię i jednostkę jako świadome wybory użytkownika. To ogranicza śmiecenie danych domyślnymi wartościami i jest bezpieczniejsze pod przyszłą synchronizację.
- Dopasowanie wielu cen pozostaje oparte na danych użytkowych `producent + symbol + dostawca`, a techniczne `okucie_id`/`dostawca_id` są pomocnicze.
- Nie powstał nowy klucz `localStorage`; słowniki i katalog dalej przechodzą przez `catalogStore` oraz istniejące klucze `fc_*`.


## Hardware supplier missing resolver v1 — 2026-05-12

- Zmiana nie dodaje nowych kluczy storage. Ceny dostawców nadal są częścią rekordu okucia w `fc_accessories_v1`, a dostawcy pozostają w `fc_hardware_suppliers_v1`.
- Brakujący albo nieznany dostawca przy imporcie ceny jest rozwiązywany przed zbudowaniem planu zapisu. Do katalogu nie trafia cena bez jawnie rozpoznanego `supplierId`.
- Resolver nie tworzy dostawców z modala wyboru ceny. Nowy dostawca musi wejść przez kontrolowany słownik programu albo przez arkusz `Dostawcy`, co ogranicza duplikaty nazw przy przyszłej synchronizacji.
- `Ignoruj` i `Ignoruj wszystko` oznaczają świadome pominięcie wierszy importu, nie błąd danych. Podgląd importu liczy takie wiersze jako pominięte ceny.

## Hardware price change confirmation v1 — 2026-05-13

- Zmiana nie dodaje żadnego nowego klucza storage. Potwierdzenia nowych/zmienionych cen dostawców są stanem przejściowym importu w pamięci, przed zapisem przez `catalogStore`.
- Plan importu zawiera jawny diff cen dostawców (`supplierPriceChanges`), co jest zgodne z przyszłą chmurą: klient może pokazać użytkownikowi zmiany przed zapisem/synchronizacją, zamiast wykonywać ciche nadpisania.
- Pominięcie ceny w potwierdzeniu oznacza `__skipImport` na wierszu roboczym importu, a nie trwały stan domenowy. Do Firestore/synchronizacji nie powinny trafiać flagi techniczne resolvera.
- Dodanie lub aktualizacja ceny nadal zapisuje dane w istniejącym modelu `supplierPrices` przy okuciu w `fc_accessories_v1`; dostawcy pozostają w `fc_hardware_suppliers_v1`.
- Potwierdzenie pokazuje szczególnie ceny `Do wyceny`, ale nie zmienia jeszcze snapshotów WYCENY. Przyszły moduł ofert musi nadal zamrażać wartości użyte w ofercie osobno.

## Hardware global VAT + import stabilization v1 — 2026-05-13

Paczka `site_hardware_global_vat_import_stabilization_v1.zip` nie dodaje nowych kluczy storage.

Zmiana modelu danych:

- aktywny VAT dostawcy okuć został usunięty z modelu biznesowego;
- globalny VAT okuć pozostaje w `fc_hardware_settings_v1.defaultVatRate`;
- dostawcy w `fc_hardware_suppliers_v1` przechowują nazwę, rabat domyślny i aktywność;
- legacy pole `defaultVatRate` przy dostawcy jest ignorowane/normalizowane przy odczycie i imporcie;
- eksport XLSX `Dostawcy` nie zawiera już kolumny `vat_domyslny_proc`;
- import XLSX nie powinien wykorzystywać VAT-u dostawcy, nawet jeśli stary plik go posiada.

Stabilizacja chmurowa/importowa:

- `buildImportPlan()` ma być operacją bez skutków ubocznych: przygotowuje plan, ale nie mutuje aktualnych rekordów katalogu;
- zmiany cen dostawców są aplikowane dopiero przez właściwy flow zatwierdzania importu;
- dodano test antyregresyjny chroniący przed mutacją katalogu na etapie podglądu.

W przyszłej migracji chmurowej należy mapować VAT okuć do ustawień tenant/profil firmy, a nie do dokumentów pojedynczych dostawców. Rabat dostawcy pozostaje atrybutem dostawcy.


## 2026-05-14 — Hardware import/export refactor v1

- Refaktor nie dodaje nowych kluczy storage i nie zmienia polityki backupów. Dane katalogu okuć nadal przechodzą przez istniejący `catalogStore` i wersjonowane klucze `fc_*`.
- Import/export został rozdzielony pod przyszłą chmurę na granice: eksport/snapshot, parser pliku, plan importu i finalny apply. To ułatwia późniejsze przeniesienie planu importu do warstwy repository/synchronizacji bez mieszania go z UI.
- Publiczne fasady `FC.hardwareCatalogImportExport` i `FC.hardwareSupplierPriceXlsx` pozostają kompatybilne z obecnym UI, ale ciężka logika nie jest już skupiona w dwóch plikach 400+ linii.
- Nadal obowiązuje zasada: `buildImportPlan()` nie zapisuje danych użytkownika, a zapis następuje dopiero w `applyImportPlan()`.


## 2026-05-14 — Hardware import/export deep tests v1

- Paczka testowa nie dodaje nowych kluczy storage i nie zmienia modelu danych.
- Dodane testy wzmacniają kontrakt wymagany pod przyszłą chmurę: `buildImportPlan()` przygotowuje plan bez zapisu danych użytkownika, a trwały zapis odbywa się dopiero przez `applyImportPlan()`.
- Testy pilnują, żeby techniczne flagi importu typu `__skipImport` pozostały stanem roboczym importu, a nie domenowymi danymi do synchronizacji.
- Testy potwierdzają, że dostawcy nie dostają VAT-u per rekord, globalny VAT pozostaje w ustawieniach, a rabat jest atrybutem dostawcy.

## PRO100 / drobne usługi stolarskie — 2026-05-14

- Import PRO100 nie dostał nowego klucza storage; korzysta z istniejących granic `fc_service_orders_v1` oraz katalogu materiałów zarządzanego przez `catalogStore`.
- Formatki PRO100 są częścią zlecenia usługowego w `cutting.parts`: wymiary, ilość, krawędzie, materiał, grubość, `hasGrain` i źródło `pro100`.
- Brakujące kolory z importu są dopisywane jako zwykłe materiały katalogowe przez `catalogStore.savePriceList('materials')`, dzięki czemu późniejsza chmura może synchronizować je tak jak resztę cennika materiałów.
- Nie tworzyć osobnego, lokalnego storage dla wklejek PRO100. Jeśli później powstanie historia importów, musi dostać wersjonowany klucz `fc_*` albo osobny repository/adapter.


## PRO100 file import v1 — 2026-05-14

- Wczytanie pliku PRO100 nie dodaje nowego storage ani nowych kluczy `localStorage`; jest tylko alternatywnym źródłem wejściowym dla istniejącego parsera i modelu `cutting.parts`.
- Brakujące kolory nadal zapisuje istniejący `catalogStore` materiałów arkuszowych, tak jak w imporcie przez wklejkę; rekordy materiałów pozostają mapowalne do przyszłej chmury.
- Pliki XLSX/CSV/TXT są czytane lokalnie po stronie przeglądarki i nie są utrwalane jako pliki ani cache.

## Room preferences stage1 v1 — 2026-05-15

- `room.preferences` jest częścią modelu konkretnego pokoju/projektu, a nie osobnym magazynem danych. W przyszłej chmurze powinno mapować się na dokument/podpole pokoju, np. `projects/{projectId}/rooms/{roomId}.preferences`.
- Zmiana nie dodaje nowych kluczy `localStorage`, nie zmienia polityki backupów i zapisuje się przez istniejący przepływ projektu/inwestora.
- Migracja V9→V10 dopisuje pusty obiekt preferencji do istniejących pokoi. Brak preferencji pozostaje bezpiecznym stanem i oznacza użycie dotychczasowych fallbacków przy tworzeniu nowej szafki.
- Preferencje są traktowane jako domyślne ustawienia dla nowych szafek. Zapis preferencji nie modyfikuje istniejących szafek ani snapshotów wyceny, dzięki czemu przyszła synchronizacja nie będzie wykonywać ukrytych masowych zmian.
- `hardwareManufacturer` w preferencjach jest na razie tylko preferencją użytkownika. Nie tworzy relacji do pozycji katalogu okuć i nie uruchamia zamiany producentów. Późniejszy silnik zamiany powinien nadal pracować po katalogowym `kategoria + typ/cecha + producent`.

## Program defaults settings v1 — 2026-05-16

- Dodano nowy klucz danych użytkownika `fc_program_defaults_v1` dla globalnych domyślnych materiałów i preferowanych marek okuć.
- Klucz jest wersjonowany prefiksem `fc_`, więc wchodzi do backupów i później może być mapowany jako osobny dokument ustawień użytkownika, np. `users/{userId}/settings/programDefaults`.
- Zapis przechodzi przez `FC.storage` w module `js/app/settings/program-defaults-store.js`; fallback bezpośredni do `localStorage` jest tylko awaryjny w granicy store.
- Dane pozostają oddzielone od `room.preferences`: ustawienia programu są fallbackiem globalnym, a preferencje pomieszczenia/projektu będą rozwijane osobno.
- Nie zmieniono polityki backupów ani istniejących kluczy projektu.

## Program defaults UI fix v1 — 2026-05-16

- Poprawka jest UI-only i nie dodaje nowych kluczy storage.
- Model `fc_program_defaults_v1` zostaje bez zmian; nadal jest globalnym ustawieniem użytkownika mapowalnym w przyszłości na dokument ustawień programu.
- Usunięcie natywnych selectów nie zmienia danych ani kontraktu backupu.


## Room zone preferences v1 — 2026-05-16

- `room.preferences` zostaje w danych projektu/pomieszczenia i jest normalizowane przez schema/migrację do wersji 11.
- Nowy model strefowy używa `preferences.zones.lower|middle|upper`, bez osobnego storage dla preferencji pokoju.
- Globalne fallbacki materiałów/okuć pozostają pod wersjonowanym kluczem `fc_program_defaults_v1`, więc są objęte istniejącym backupem.
- Nie dodano nowych luźnych kluczy `localStorage`; nie zmieniano polityki backupów.

## Front material source v1 — 2026-05-16

- Nie dodano nowych kluczy `localStorage`; etap rozszerza istniejące dane projektu/pomieszczenia, szafek i zestawów.
- `frontMaterialSource` na wygenerowanych frontach jest metadaną pochodną/snapshotową, a źródło decyzji pozostaje w `cab.details` dla lodówek oraz w `set.frontSource` dla zestawów.
- W przyszłej chmurze `set.frontSource` i pola `fridgeFrontSource*` powinny synchronizować się razem z projektem, bez osobnego dokumentu ustawień.
- Brak źródła materiału jest stanem legacy i powinien być interpretowany jako `custom`, z zachowaniem zapisanych `frontMaterial/frontColor`.
- `schemaVersion: 12` nie wymaga przebudowy backupów ani zmiany polityki synchronizacji; to rozszerzenie kontraktu danych projektu.


## Set materials unify v1 — dane projektu — 2026-05-17

- Zmiana dopisuje dane do istniejącego modelu projektu, a nie do osobnego storage: `room.sets[]` zapisuje `bodyColor`, `backMaterial` i `openingSystem` dla zestawu.
- Wygenerowane korpusy w `room.cabinets[]` dostają te same wartości, więc przyszła synchronizacja chmurowa nadal traktuje zestaw jako część dokumentu/projektu.
- Nie dodano nowego klucza `localStorage`; brak migracji między store.
- Przy przyszłym podziale projektu w chmurze trzeba zachować powiązanie `setId` między `room.sets[]`, `room.cabinets[]` i `room.fronts[]`.

## Preferences / front source cleanup v1 — 2026-05-17

- Etap nie dodaje nowego storage ani nowego klucza `localStorage`.
- Uporządkowano logikę odczytu preferencji materiałowych przez centralny resolver domenowy. Dane nadal siedzą w projekcie (`room.preferences`) i globalnym kluczu `fc_program_defaults_v1`.
- Kolejność fallbacku cloud-ready pozostaje jawna: preferencje strefy w projekcie → globalne ustawienia programu → fallback runtime.
- Zmiana ułatwia przyszłą synchronizację/chmurę, bo nowe szafki, zestawy i źródła frontów używają jednego kontraktu, a nie kilku rozproszonych ścieżek.

## Bulk apply zone preferences v1 — dane projektu — 2026-05-17

- Etap nie dodaje nowego storage ani nowego klucza `localStorage`.
- Bulk apply modyfikuje istniejący dokument projektu: `room.cabinets[]`, `room.fronts[]` oraz `room.sets[]`.
- Plan zmian jest stanem UI/runtime i nie wymaga synchronizacji chmurowej jako osobny dokument.
- Źródłem reguł pozostają `room.preferences.zones`, globalne `fc_program_defaults_v1` oraz metadane frontów specjalnych `frontMaterialSource` / `frontSource`.
- Przy przyszłej chmurze operacja bulk powinna być transakcją na projekcie albo zapisem całego projektu po zatwierdzeniu użytkownika. Nie wykonywać częściowego zapisu bez potwierdzenia.
- `custom` na froncie specjalnym jest ręcznym wyjątkiem użytkownika i nie powinien być nadpisywany przez masowe zastosowanie stref.

## Hardware technical data + Excel v1 — 2026-05-18

- Nie dodano nowego storage ani nowych kluczy `localStorage`; techniczne dane okuć są częścią istniejących rekordów katalogu okuć przechowywanych przez `catalogStore`.
- Nowe pola (`hardwareSystem`, `drawerProfile`, `drawerLengthMm`, `drawerLoadKg`, `drawerReinforced`, `hardwareColor`, `hardwareUsage`, `technicalNote`) są mapowalne bezpośrednio na przyszłe pola dokumentu okucia w chmurze.
- Import/export XLSX/JSON przenosi nowe pola jako część rekordu okucia. Arkusz `Ceny_dostawcow` może używać tych pól przy tworzeniu nowego okucia, ale szybka aktualizacja ceny istniejącej pozycji nie nadpisuje danych technicznych.
- `series` pozostaje legacy aliasem dla `hardwareSystem`; przy migracji chmurowej docelowym polem jest `hardwareSystem`.


## 2026-05-20 — hardware_dynamic_technical_params_v1

- Dodano nowy klucz danych użytkownika `fc_hardware_technical_params_v1` dla definicji dynamicznych parametrów technicznych okuć.
- Klucz jest objęty backupem i klasyfikacją danych użytkownika.
- Rekordy okuć mogą zawierać nowe pole `technicalParams`, które będzie potrzebne przy przyszłej chmurze, liście zakupowej i zamianie producentów/systemów okuć.
- Import/export XLSX obsługuje definicje parametrów przez arkusz `Parametry_techniczne` oraz arkusze grupowe `Okucia_<kategoria>`.
- Szybka aktualizacja cen przez `Ceny_dostawcow` pozostaje niezależna od pełnych danych technicznych, żeby nie blokować pracy z cennikami dostawców.

## 2026-05-20 — hardware_technical_params_serialization_fix_v1

- Doprecyzowano normalizację wartości `technicalParams` dla przyszłej chmury: wartości wyborów nie mogą być serializowane jako `"[object Object]"`; powinny być tekstem, liczbą, booleanem albo zakresem `{ from, to }`.
- Stary tekst `"[object Object]"` jest traktowany jako śmieć i nie powinien być utrwalany dalej przy normalizacji katalogu okuć.
- Nie dodano nowych kluczy storage ani nie zmieniono zakresu backupu.

## Hardware compare modes / storage cleanup v1 — 2026-05-21

- Etap nie dodaje nowych kluczy storage i nie zmienia adapterów danych.
- Doprecyzowano semantykę porównywania dynamicznych parametrów technicznych okuć: `withinRange` wymaga pełnego objęcia wymaganej wartości/zakresu przez zamiennik, a luźne przecięcie zakresów zostaje w `rangeOverlap`. To jest ważne dla późniejszej zamiany producentów/systemów bez rozluźniania dopasowania.
- Uzupełniono klasyfikację diagnostyczną kluczy okuć: `fc_hardware_manufacturers_v1`, `fc_hardware_suppliers_v1`, `fc_hardware_settings_v1`, `fc_hardware_categories_v1`, `fc_hardware_types_v1`, `fc_hardware_technical_params_v1`. Wszystkie są danymi użytkownika i powinny być objęte backupem oraz przyszłą synchronizacją chmurową.
- Nie zmieniono polityki backupów, retencji, restore ani import/export Excel.
