# OPTIMIZATION_PLAN — dawne i przyszłe propozycje optymalizacji

> **PLAN / HISTORIA, NIE STATUS WYKONANIA.** Przed ponowną implementacją porównaj ten plan z [CURRENT_STATE.md](CURRENT_STATE.md), [ROADMAP.md](ROADMAP.md) i [QUOTE_CALCULATION_REGISTER.md](QUOTE_CALCULATION_REGISTER.md). Część pomysłów jest już wydana.

## 2026-06-28 — Plan: brakujące zjadacze czasu w wycenie

Status: **analiza, bez wdrożenia matematyki**. Raport `tools/reports/time-eaters-quote-analysis-v1.md` wskazuje potencjalne braki w czasie pracy: pomiar i ryzyko wnęk, kontakt z klientem i poprawki koncepcji, zamawianie materiałów/okuć, kontrola dostaw, oklejanie/czyszczenie, montaż frontów i regulacja, wycięcia, pakowanie, sprzątanie oraz bufor ryzyka.

Rekomendowana kolejność: najpierw automaty montażu frontów/zawiasów/prowadnic/podnośników i regulacji, potem wycięcia/blendy/trudne wnęki, później logistyka zakupowa i pakowanie.

# OPTIMIZATION_PLAN — plan wspólnych mechanik i porządkowania

## 2026-06-13 — PDF / wydruk oferty klienta — etap końcowy

Status: **odłożone na końcowy etap programu**. W bieżących etapach nie przebudowywać PDF-a klienta. Najpierw dopracować i ustabilizować podgląd oferty w aplikacji: zakres, materiały, kolory, strefy, akcesoria z ilościami oraz jedną cenę końcową bez kosztorysu operacyjnego.

Docelowy PDF/wydruk oferty klienta ma korzystać z tego samego modelu danych co podgląd, ale będzie osobnym etapem po ustabilizowaniu WYCENY, materiałów, okuć, transportu, usług dodatkowych i treści handlowej. PDF ma być dopracowany wizualnie dopiero na końcu programu, żeby nie mieszać layoutu wydruku z bieżącymi zmianami logiki i danych.

Wymagania na przyszłość:
- klient widzi zakres i jedną cenę końcową, bez kilometrów, stawek godzinowych, arkuszy, metrów PCV i cen jednostkowych,
- klient widzi modele oraz ilości akcesoriów/okuć, kolory korpusów i frontów, PCV opisowo oraz podział na strefy,
- szczegóły kosztowe zostają tylko w WYCENIE wewnętrznej,
- PDF ma mieć ten sam zakres co zatwierdzony podgląd oferty, a nie osobną logikę treści.

Ten plik trzyma plan optymalizacji, scalania duplikacji i kolejności porządkowania. `DEV.md` zostaje krótką mapą zasad pracy, `CLOUD_MIGRATION.md` trzyma decyzje dotyczące danych, storage i przyszłej chmury, a `DEPENDENCY_MAP.md` trzyma mapę zależności oraz wpływu zmian między plikami.

## 2026-06-05 — Plan późniejszy: mieszane fronty / siatka frontów

Status: **odłożone na później**. Nie wdrażać przed ustabilizowaniem WYCENY i pełnego liczenia ceny mebli.

Cel przyszły: obsłużyć szafki typu **Szuflady + drzwiczki**, czyli układy mieszane, gdzie część frontów jest frontami szuflad, a część drzwiczkami na zawiasach. Przykłady:

- 1 szuflada u góry + 1 drzwiczki pod spodem,
- 1 szuflada u góry + 2 drzwiczki pod spodem,
- 2 szuflady jedna pod drugą + 1 drzwiczki pod spodem,
- 2 szuflady jedna pod drugą + 2 drzwiczki pod spodem,
- układ dwukolumnowy: szuflady w górnych rzędach, drzwiczki w dolnym rzędzie.

Docelowo nie robić tego przez proste `frontCount`, `drawerCount`, `doorCount`, bo to znowu miesza fronty materiałowe z frontami zawiasowymi. Każdy wygenerowany front musi mieć jawnie określoną rolę:

```js
frontRole: 'drawer' // front szuflady: materiał/PCV + prowadnice/system szuflady, bez zawiasów
frontRole: 'door'   // drzwiczki: materiał/PCV + zawiasy, bez prowadnic szuflady
```

Rekomendowana architektura danych na przyszłość: wewnętrznie od razu trzymać układ jako listę/siatkę frontów z rolami, nawet jeśli UI na początku pokaże tylko kilka gotowych presetów. Przykładowy kierunek:

```js
mixedFrontLayout: {
  preset: 'two_columns_drawers_top_doors_bottom',
  rows: [
    [ { role: 'drawer', col: 1, row: 1 }, { role: 'drawer', col: 2, row: 1 } ],
    [ { role: 'drawer', col: 1, row: 2 }, { role: 'drawer', col: 2, row: 2 } ],
    [ { role: 'door',   col: 1, row: 3 }, { role: 'door',   col: 2, row: 3 } ]
  ]
}
```

Pierwszy etap UI, gdy temat wróci: dodać w WYWIADZIE osobny wariant pod `Szuflady`:

```text
Szuflady
Szuflady + drzwiczki
```

Po wejściu w `Szuflady + drzwiczki` pokazać tylko gotowe presety, bez pełnego edytora siatki. Pełny edytor `Własny układ frontów` zostawić na dalszy etap.

Warunki przed rozpoczęciem tego etapu:

1. WYCENA musi stabilnie liczyć cenę mebli z jednego źródła prawdy.
2. MATERIAŁ, WYCENA, audyt i historia muszą używać tego samego generatora frontów.
3. Istniejące reguły zawiasów i prowadnic muszą rozróżniać `frontRole`, a nie zgadywać po liczbie frontów.
4. Testy muszą obejmować: front szuflady bez zawiasów, drzwiczki z zawiasami, prowadnice tylko dla szuflad, brak duplikacji w MATERIAŁACH i zgodną WYCENĘ.


## Cel

Porządkować aplikację etapami bez robienia jednego wielkiego modułu `shared` na wszystko. Wspólne mechaniki łączyć tylko wtedy, gdy mają realnie wspólny kontrakt, testy i podobną odpowiedzialność.

## Zasady scalania

1. Najpierw mapa zależności, potem kontrakt/test, potem refaktor.
2. Łączyć mechaniki naprawdę wspólne, nie tylko podobnie wyglądające.
3. Nie przenosić logiki na siłę, jeśli działy mają podobny UI, ale inną logikę biznesową.
4. Nie tworzyć dużego `shared`-worka. Moduły wspólne mają być małe i nazwane odpowiedzialnością.
5. UI można ujednolicać tylko według zatwierdzonych wzorców aplikacji i bez samowolnej zmiany wyglądu.
6. Dane i storage traktować zgodnie z `CLOUD_MIGRATION.md`: user data, cache, UI state i test data muszą mieć jasne granice.

## Mapa wspólnych mechanik

### UI

- modale: potwierdzenia, informacje, panelowe okna wyboru, modale formularzy,
- przyciski: `Wyjdź`, `Wróć`, `Anuluj`, `Zapisz`, `Zatwierdź`, `Dodaj`, akcje destrukcyjne,
- accordiony i listy rozwijane,
- checkbox/chip/select launchery,
- ikony SVG,
- raporty i widoki wyników testów,
- formularze edycji/dodawania rekordów.

### Dane i domena

- storage/repozytoria/adapters,
- import/export/backup/snapshoty,
- formatki, okleiny i materiały,
- projekty, pomieszczenia i powiązanie z inwestorem,
- statusy projektu i ofert,
- katalogi/cenniki/zlecenia usługowe,
- geometria i wizualizacja RYSUNEK/ROZRYS — tylko ostrożnie, po testach kontraktowych.

## Duplikacje i wspólne obszary

| Obszary | Kandydat do wspólnej mechaniki | Ryzyko | Kolejny bezpieczny krok |
| --- | --- | --- | --- |
| Materiał + ROZRYS | formatki, okleiny, materiały, snapshot wejściowy | średnie | najpierw wspólny model danych i testy porównujące wynik |
| Inwestor + Wycena | status projektu, zaakceptowane oferty, historia ofert | wysokie | kontrakt statusów i testy synchronizacji przed dalszym splittem |
| Backup + Testy | raporty danych, audyt pamięci, cleanup testów | niskie/średnie | utrzymać narzędzia pamięci w jednym wejściu `dev_tests.html` i w małych modułach |
| Cenniki + Zlecenia usługowe + Wycena | katalogi, ceny, stawki, snapshot wartości użytych w ofercie | średnie | lokalne repo katalogów i granica snapshotu ofertowego |
| ROZRYS + RYSUNEK | geometria/wizualizacja | wysokie | nie łączyć przed usunięciem długów RYSUNKU i testami kontraktowymi |
| UI modali w działach | shell modala, stopka akcji, close/discard flow | średnie | wydzielać tylko mechanikę, nie zmieniać wyglądu bez zgody |

## Kolejność optymalizacji

### Etap 1 — niskie ryzyko

1. Utrzymać split toolingowy `tools/app-dev-smoke.js`, żeby runner APP nie mieszał listy plików, mini-DOM, storage mocka i orkiestracji.
2. Utrzymywać źródłowy audyt storage przez `tools/local-storage-source-audit.js`.
3. Przy każdej większej paczce sprawdzać, czy nowy kod nie dokłada bezpośredniego, rozproszonego `localStorage`.
4. Porządkować raporty/testy tylko w obrębie istniejącego wejścia `dev_tests.html`. Etap splitu testów ROZRYS jest wykonany: runner `js/testing/rozrys/tests.js` ma pozostać cienki, a suite'y są w `js/testing/rozrys/suites/*`.
5. Reload/restore wyjęty z `app.js` do `js/app/bootstrap/reload-restore.js`; kolejne podobne kroki mają wyciągać poboczne mechaniki app shell bez zmiany UI.
6. Przed wyborem kolejnego splitu uruchomić/odświeżyć `node tools/dependency-source-audit.js` i sprawdzić `DEPENDENCY_MAP.md`, żeby ocenić wpływ drugiego poziomu.
7. `project-autosave.js` został rozstrzygnięty jako aktywny runtime boundary i nie jest już kandydatem do usunięcia jako martwy plik.

### Etap 2 — dane i katalogi

1. Materiał + ROZRYS: wspólny model formatek i oklein.
2. Cenniki/katalogi: jednoznaczne repozytoria lokalne i snapshot wartości użytych w ofercie.
3. Projekty/inwestorzy: stopniowo ograniczać stare równoległe sloty projektów bez ukrytej migracji danych.

### Etap 3 — większe moduły

1. RYSUNEK: najpierw usunąć systemowe dialogi i wzmocnić testy, dopiero potem ciąć monolit.
2. ROZRYS/RYSUNEK: rozważać wspólne helpery geometryczne dopiero po rozdzieleniu renderu, interakcji i domeny.
3. Wspólne UI: konsolidować tylko sprawdzone mechaniki modali/accordionów/list, bez zmiany zatwierdzonych styli.

## Kandydaci na przyszłe moduły wspólne

- `js/app/shared/ui/modal-actions.js` — logika stopki `Wyjdź/Anuluj/Zapisz` po zatwierdzeniu kontraktu.
- `js/app/shared/ui/accordion.js` — wspólna mechanika accordionów bez narzucania wyglądu.
- `js/app/shared/ui/icons.js` albo dalsze rozwinięcie `js/app/ui/app-icons.js`.
- `js/app/shared/data/storage-source-audit.js` — tylko jeśli audyt storage ma trafić także do UI, nie tylko do Node tooling.
- `js/app/shared/domain/material-parts.js` — formatki/płyty/elementy na styku Materiał + ROZRYS.
- `js/app/shared/domain/edges.js` — model oklein i stron oklejania.
- `js/app/shared/domain/project-status.js` — statusy projektu/ofert po ustabilizowaniu kontraktu.
- `js/app/shared/domain/export-import.js` — jeśli backup/export/import zaczną mieć wspólne kontrakty poza obecnym data-safety.

## Audyt źródeł storage — stan 2026-04-26

Źródłowy audyt uruchamiany komendą:

```bash
node tools/local-storage-source-audit.js
```

Bieżący wynik dla katalogu `js`:

- pliki z użyciem storage: 25,
- referencje storage razem: 229,
- największa część to test tooling: 150 referencji,
- `js/app.js` został zdjęty z listy bezpośrednich referencji storage,
- kontrolowane granice storage: `js/app/shared/storage.js`, `js/app/bootstrap/reload-restore.js`, `data-storage-*`, `data-backup-*`, store domenowe i `investor/session.js`,
- obszary do dalszego wygaszania bezpośrednich zapisów: `js/boot.js`, `js/app/investor/investor-project.js`, `js/app/material/*`, `js/app/rozrys/*`.

Wniosek: nie trzeba robić ukrytej migracji w tej paczce, ale każdy następny etap danych powinien przesuwać zapis/odczyt do store/repository/adaptera zamiast dopisywać kolejne bezpośrednie użycia `localStorage`.

## PRO100 service import — dalszy plan

- Obecny etap dodaje parser i UI importu bez osobnego storage. Następne prace powinny iść przez istniejący model zleceń usługowych.
- Jeśli import PRO100 zacznie obsługiwać dodatkowe operacje z nazw (`NUT`, `FREZ`, `ROZCIĄĆ`, `FRONT ZAWIASY`), nie dokładać tego do parsera bazowego. Dodać osobny moduł rozpoznawania operacji i osobne testy.
- `service-order-detail.js` ma ok. 300 linii i jest plikiem ostrożności. Przy następnej większej zmianie UI usług rozdzielić formularz podstawowy, listę formatek i akcje rozrysu.

## Szczegółowe dowody

[Historia optymalizacji i poprzednie pomiary](docs/archive/OPTIMIZATION_PLAN_20261225.md). Dobieraj dawne pomiary do konkretnej regresji. Przed zmianą sprawdź istniejącą granicę odpowiedzialności. Aktywne decyzje o źródłach danych są w [rejestrze](CLOUD_DATA_REGISTER.md).
