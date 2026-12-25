# Fundamenty — wymagania etapów 0–5

[Plan główny](../../ROADMAP.md) · [Stan i granice zgody](../../CURRENT_STATE.md). Czytaj właściwe kryteria i zależności. Datowane statusy dotyczą dnia ustalenia. Kolejność bieżąca z planu głównego, reguły pracy z AGENTS.

## Zasada nadrzędna

Program rozwijamy małymi etapami. **Najpierw opis zmian, zakres, ryzyko i testy. Modyfikacja dopiero po komendzie użytkownika „do dzieła”.**

Ta roadmapa łączy aktualne, nadal ważne cele rozsiane dotąd po `DEV.md`, `README.md`, `CLOUD_MIGRATION.md`, `OPTIMIZATION_PLAN.md`, `CABINET_CREATOR_PLAN.md` i `QUOTE_CALCULATION_REGISTER.md`.

Nie realizować starych wpisów historycznych bez sprawdzenia, czy nie zostały już wdrożone.

---

# ETAP 0 — wiarygodny punkt startowy

**Stan historycznego Etapu 0:** dokumenty istnieją; aktualizacja CLOUD-1A została scalona w PR #48.

Cel:

- jedna aktualna mapa programu (`CURRENT_STATE.md`),
- jedna roadmapa,
- jawny baseline testów (`TEST_BASELINE.md`).

Nie zmieniać runtime.

**Tryb pracy:** Chat — GPT-5.6 Sol, High.

**Warunek zakończenia:** wiemy, co jest aktualne, co historyczne i co naprawdę jest do zrobienia.

---

# ETAP 1 — stabilizacja testów i jeden preflight

**Stan: Etap 1 wykonany.** Aktualny baseline 118/118 smoke, APP 110/110; pełny preflight i świadomie uruchamiane CI już są w main. Poniższe punkty zachowują historyczny cel, nie listę nowych zadań.

## 1A. Uporządkowanie obecnych FAIL-i

Najpierw poprawić wyłącznie testy/kontrakty, które są historyczne lub kruche. Osobno rozstrzygnąć wersję `BUILD` diagnostyki WYCENY.

Historyczny cel: 76/76 smoke; aktualny wynik i zakres określa CURRENT_STATE.md / CLOUD_DATA_REGISTER.md.

## 1B. Jedno polecenie kontrolne

Przygotować jeden preflight uruchamiający minimum:

- `node --check` dla JS,
- load-order,
- APP smoke,
- ważne smoke domenowe,
- storage audit,
- dependency audit.

## 1C. GitHub Actions

Dopiero po zielonym lokalnym baseline rozszerzyć `.github/workflows/preflight-js.yml`, żeby GitHub sprawdzał realną regresję, a nie tylko składnię.

**Tryb:** pierwszą diagnozę/projekt testów można robić w Chat. Zmiany wielu plików testowych i uruchamianie całego pakietu wygodniej później w Codexie. Work nie jest potrzebny.

**Warunek przejścia dalej:** zielony i powtarzalny baseline.

---

# ETAP 2 — audyt cloud-ready i domknięcie granic danych

Nie podłączać jeszcze Firebase.

**Aktualizacja:** mapa storage i domen jest opracowana w CLOUD-1A. Dalsza implementacja adapterów nie wynika automatycznie z tego audytu.

## 2A. Aktualny audyt storage

Dla każdej referencji do trwałego storage ustalić:

- dane użytkownika,
- cache,
- UI/session,
- test/tooling,
- legalny store/repository,
- direct/legacy do wygaszenia.

## 2B. Mapa domen → repository

Przygotować tabelę:

`domena → źródło prawdy → obecny store/repository → stabilne ID → docelowy Firestore → backup`.

Domeny co najmniej:

- inwestor,
- projekt,
- pomieszczenie,
- szafka,
- wycena/oferta,
- katalogi,
- zlecenia usługowe,
- ustawienia programu,
- transport/wnoszenie,
- przyszłe zakupy.

## 2C. Wygaszanie direct storage

Tylko małymi zmianami. UI/domena ma wołać repository/store, a adapter nadal może zapisywać do localStorage.

Nie robić jednej wielkiej migracji.

**Tryb:** analiza — Chat GPT-5.6 Sol High. Szeroki audyt wielu plików może być sensownym zadaniem Work (GPT-6 Astra / Work) tylko wtedy, gdy potrzebna będzie agentowa analiza całego repo i dokumentacji. Implementacja granic danych — Codex.

**Warunek:** Firebase można później podłączyć przez wymianę adaptera, bez przepisywania UI.

---

# ETAP 3 — domknięcie „jednej prawdy” WYCENA / MATERIAŁ / ROZRYS

To etap ważniejszy niż kosmetyczne refaktory.

## 3A. WYCENA

Potwierdzić, że każda złotówka ma pozycję w `quoteCalculationRegister`, a snapshot oferty zamraża wynik historyczny.

## 3B. MATERIAŁ ↔ ROZRYS

**Część PCV wykonana:** projektowy resolver, normalny UI i obliczenia są scalone. Własność słojów/rotacji i niejednoznaczne źródła pozostają osobno; nie powtarzać zakończonego zakresu.

Ujednolicić kontrakty dla:

- formatek,
- materiałów,
- oklein/PCV,
- jednostek i wymiarów,
- arkuszy / powierzchni / metrów bieżących.

Nie tworzyć dwóch niezależnych kalkulatorów tych samych danych.

## 3C. Elementy wykończeniowe

Dopiero na stabilnym modelu przygotować pełniejszy model:

- blend,
- paneli,
- cokołów,
- blatów i docinek,
- trudnych wycięć.

**Tryb:** analiza kontraktów — Chat High. Implementacja wieloplikowa + regresje — Codex. Work tylko przy pełnym przekrojowym audycie wielu domen.

---

# ETAP 4 — pełniejsze liczenie realnej pracy

**Decyzja właściciela 23.11.2026:** zatwierdzony odrębny pakiet dna szuflad 10 mm (białe/szare, start 200 zł/arkusz, m² i osobny ROZRYS), katalogu Bivert i otwierania/robocizny. [Zakres, postęp i pytania](../../tools/reports/drawer-bottom-opening-pricing-20261123.md). GOLA odroczone: docelowo zakup całej sztangi na podstawie rysunku; teraz nie naliczać fikcyjnej długości ani materiału. Pozostałe reguły UKW/cargo/drążków/mocowań wymagają osobnego podsumowania i decyzji. Nie nadpisywać indywidualnych cenników ani zaakceptowanych ofert.

W kolejności zapisanej w planie:

1. montaż frontów,
2. zawiasy i regulacja,
3. prowadnice / systemy szuflad / podnośniki,
4. wycięcia i frezowania,
5. blendy / trudne wnęki,
6. zamawianie materiałów i okuć,
7. kontrola dostaw,
8. pakowanie / załadunek / sprzątanie,
9. dopiero później kontrolowany bufor ryzyka.

Każda czynność powinna mieć jawne `quantitySource`, warunki oraz test, a nie ukryty mnożnik.

**Tryb:** logika biznesowa najpierw Chat High z użytkownikiem; implementacja Codex.
