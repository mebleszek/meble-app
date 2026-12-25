# ROADMAP — decyzje i dalsze prace Meble-App

**Aktualny wynik** jest w [CURRENT_STATE](CURRENT_STATE.md). Ten plik wskazuje cel, warunki i właściwe źródło ustaleń. Nie włączaj ponownie zakończonych etapów tylko dlatego, że zostały opisane jako „następne” w dawnym planie.

## Priorytet właściciela
Bezpieczna praca tej samej osoby na telefonie, komputerze i tablecie, bez konieczności ręcznego eksportu. Inne usprawnienia odroczone do decyzji właściciela. Przed podjęciem punktu sprawdź bieżący stan, uzgodniony zakres i luki w dowodach. Sam plan nie stanowi zlecenia.

## Co pozostaje do rozstrzygnięcia
| Cel | Kryterium lub granica | Gdzie czytać |
|---|---|---|
| Synchronizacja i offline | Trwałość, wyłączność edytora, przejęcie i ponowne połączenie bez dublowania. Zachować wspólny PIN, minimalne uprawnienia, brak utraty danych i ręczny wybór przy konflikcie. | [Kontrakt urządzeń](docs/plans/LOCAL_FIRST_ROADMAP.md), [chmura](CLOUD_MIGRATION.md) |
| Odporność urządzeń | Oddzielna weryfikacja kopii i odzyskania. Nieznane RAW, nowy projekt bez kontaktu z serwerem i import pełnego archiwum wymagają rozstrzygnięcia przed rozszerzeniem zakresu. | [Kopie](BACKUP.md), [rejestr](CLOUD_DATA_REGISTER.md) |
| Kuchnia | Ocenić dopasowanie wariantów, kompletację okuć, dekory, pomiar i realne oferty dostawców. | [Standardy i ograniczenia](docs/plans/KITCHEN.md) |
| Raport 01–39, koszty i magazyn | Rozdzielić warunki już pokryte i brakujące. Otwarte m.in. zakupy wielomiesięczne, dostawy, widoki, pozostałe źródła i pomiary wydajności. | [Zakres i reguły](docs/plans/WORKSHOP.md), [kalkulacja](QUOTE_CALCULATION_REGISTER.md) |
| Studio, RYSUNEK, ROZRYS | Zachować wspólną geometrię, tożsamość części i automatyczne przeliczenia. Sprawdzić pozostałe kryteria M01–M10. Format CNC wymaga osobnych ustaleń. | [Macierz M01–M10](docs/plans/FURNITURE.md), [kreator](CABINET_CREATOR_PLAN.md) |
| Wydajność i QA | Zmierzyć konkretną lukę przed kolejną zmianą. Zachować dowód równoważności i cały wymagany zakres CI. | [Optymalizacja](OPTIMIZATION_PLAN.md), [plan testów](docs/plans/test-strategy-playwright-20261115.md) |

## Zależności i dalsze kierunki
- [PIN, odzyskiwanie i ograniczenia dostępu](docs/plans/ACCESS.md). Kontrole właściciela i wyłączność zapisu obowiązują przed zmianą urządzenia. Rozproszony STOP i płatny VPS są wstrzymane. Issue #47 pozostaje odłożone.
- [Kryteria kolejności etapów 0–5](docs/plans/FOUNDATIONS.md) oraz [kierunki 6–11](docs/plans/PRODUCT.md). Przed pracą odróżnij kryteria od historycznego stanu początkowego. Stare instrukcje rozpoczęcia pilota, braku synchronizacji i niezależnej akceptacji każdego etapu mają nowsze rozstrzygnięcia w CURRENT_STATE i procedurach.
- Bez automatycznego rozszerzania pilota na dane globalne, drugi autorytet danych, płatną infrastrukturę lub podgląd online dla klienta. Przy planie biznesowym obowiązują decyzje właściciela z [PRICING](docs/agents/PRICING.md). Zmianę kolejności zatwierdza właściciel.

## Utrzymanie planu
Przy akceptacji etapu przenieś wykonanie z dowodami do dziennika, a trwałą decyzję utrzymuj w jej kontrakcie. Usuń domknięty krok z kolejki. Otwartą część zostaw z kryterium i zależnością. Wyszukuj wyłącznie właściwy temat.

[Plan i etapy zamknięte do 24.12.2026](docs/archive/ROADMAP_20261225.md). Dawne etykiety PLAN, CI_PENDING czy „najbliższe kroki” są zapisem swojej daty.

## Przeniesione odnośniki

<a id="etap-10--większe-porządki-architektury-i-rysunek"></a>
<a id="post-cloud-storage-resilience--trwała-odporność-pamięci-urządzeń"></a>
<a id="wspólny-pin-meble-app--przejęcie-projektu-i-odroczone-zastosowania"></a>

[etap 10 — większe porządki architektury i rysunek](docs/archive/ROADMAP_20261225.md#etap-10--większe-porządki-architektury-i-rysunek) · [post cloud storage resilience — trwała odporność pamięci urządzeń](docs/archive/ROADMAP_20261225.md#post-cloud-storage-resilience--trwała-odporność-pamięci-urządzeń) · [wspólny pin meble app — przejęcie projektu i odroczone zastosowania](docs/archive/ROADMAP_20261225.md#wspólny-pin-meble-app--przejęcie-projektu-i-odroczone-zastosowania)

<a id="local-first"></a>

[local first](docs/archive/CURRENT_STATE_20261225.md#local-first)
