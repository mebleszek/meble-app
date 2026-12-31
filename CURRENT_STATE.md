# CURRENT_STATE — Meble-App
Stan na 31.12.2026. [Reguły](AGENTS.md).

## 1. USTALONE
- 31.12.2026 zgoda na [okucia 3D](tools/reports/projektant-20261229.md#okucia-3d), zrzuty z Windows i wydanie. Następnie zgoda na korekty Projektanta po analizie, AGD, LED, testy na kopii pomieszczenia na Windows i wydanie.
- 30.12.2026 zgoda na tekstury 3D 1:1 ze słojami przy znanej skali, próbnik raz na dobę oraz wspólne wydanie Startu, wykończeń i doboru blatów do budżetu z ochroną szufladówki. Zgoda na poprawki propozycji i wydanie.
- 29.12.2026 zgoda na korektę cokołu, uchwytów i drobnych błędów rysowania, następnie na witryny 3D. Bez wydania.
- 29.12.2026 zgoda na pakiet Projektanta, pomiar i wyceny na kopii oraz wydanie po testach.
- 29.12.2026 wydanie miniatur, próbnika i prywatnej biblioteki z Projektantem d1271e64. Skala i rozkrój wg [M09](docs/plans/FURNITURE.md).
- 28.12.2026 zgoda na poprawkę synchronizacji, korektę prywatnych cen zakupu, próbę w aplikacji właściciela i wydanie.
- 28.12.2026 zgoda na prywatny import materiałów na komputerze właściciela, grupowanie nowych pozycji i wydanie kodu. Dane zakupowe poza repozytorium.
- 28.12.2026 zgoda na naprawę i wydanie zapisu parametrów, wysokości z rysunku, braku pleców po wycenie oraz anulowania. Testy Windows dozwolone.
- 28.12.2026 właściciel zatwierdził realizację i wydanie jednego pakietu [pomiarów kuchni M06](docs/plans/FURNITURE.md). Bez zdjęć i technologii obróbki.
- Właściciel zatwierdził 25.12 jeden pakiet oszczędniejszej pracy z dokumentacją i wynikami. Zgoda obejmuje dokumentację. Decyzja o wydaniu pozostaje osobna.
- 26.12.2026 zgoda na mniejsze logo, postęp startu i aktualizacji, pomiar etapów i odroczenie funkcji niepotrzebnych na Start wraz z wydaniem. Dostęp, potwierdzanie zapisu i ochrona przed aktualizacją w trakcie pracy pozostają obowiązkowe. W poprzednim pakiecie szafek właściciel wyłączył próby na Windowsie.

## 2. WDROŻONE
- [Próbnik z Dysku](tools/reports/projektant-20261229.md#próbnik-z-dysku-google) [#266](https://github.com/mebleszek/meble-app/pull/266), co 24 h [#267](https://github.com/mebleszek/meble-app/pull/267).
- [Projektant](tools/reports/projektant-20261229.md#budżet-kuchni) chroni szuflady i ciągi, odrzuca powtórki i udostępnia wyniki w RAM Rysunku. [AGD, LED i wykończenia](tools/reports/projektant-20261229.md#agd-i-wykończenia) opublikowane w [#272](https://github.com/mebleszek/meble-app/pull/272). Po pierwszym błędzie odczytu Pages 503 kontrola wydania obejmuje odstępy między żądaniami. Zmiany w liczniku propozycji i opisie trasy, status według Actions. [Start i wykończenia](tools/reports/projektant-20261229.md#start-i-wykończenia) od 301b1d2a.
- [Próbnik materiałów](tools/reports/materialy-prywatne-20261228.md#próbnik-materiałów) wydany w [#261](https://github.com/mebleszek/meble-app/pull/261). 29.12.2026 właściciel zlecił dodanie i wydanie Terrazzo Fresco i białego HDF bez zmian cen i danych projektów. [Preflight i publikacja](https://github.com/mebleszek/meble-app/actions/runs/52468584634), main `13aebaaf`.
- [Import #257](https://github.com/mebleszek/meble-app/pull/257) i [kontrola rejestru #258](https://github.com/mebleszek/meble-app/actions/runs/52355977385) wydane. [Odbiór Windows i korekta statusu po zakończeniu w tle](tools/reports/materialy-prywatne-20261228.md#korekta-i-synchronizacja). Potwierdzone projekty i zgodność importu. Odbiór drugiego urządzenia osobno.
- [Poprawka zapisu #256](https://github.com/mebleszek/meble-app/pull/256) opublikowana. Naprawiono zapis szkicu parametrów, rozpoznawanie braku pleców i powrót z anulowania. [Próba 250 → 249 cm, wycena i restart](tools/reports/pomiary-20261228.md#poprawka-zapisu-28122026). Wynik wydania dotyczy dokładnej rewizji w GitHub Actions.
- [Pomiary #255](https://github.com/mebleszek/meble-app/pull/255), [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/52247791344) dla f1ef0461708ec74430d3d9991fbccf73a4e89c9a. Pakiet obejmuje oba końce obrysu, kąty i skosy, wymiary, odczyty, otwory, instalacje, wariant wstępny i korektę, wydruk oraz powiązanie z zabudową i formatkami. [Zakres i próby](tools/reports/pomiary-20261228.md). Wynik publikacji ustala GitHub dla właściwego SHA.
- [Dokumentacja #247](https://github.com/mebleszek/meble-app/pull/247) po zgodzie na wydanie. [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/51861446140) potwierdziły publiczne pliki dla 921b84dc3704c8fad4bddcf381c153591350ebf1. Zasady oszczędności w AGENTS §7 i §18 oraz wskazanych procedurach. Audyt 12–25.12 w COLLABORATION.
- W bazie jest [logistyka i podział wydruków](https://github.com/mebleszek/meble-app/commit/f7dc5850eecf2bf2a11ff781b42645b463a145a8). Wydruk klienta i kosztorys roboczy korzystają z zapisanych kalkulacji. Stan oferty jest zamrożony. Wcześniejsze pakiety obejmują ceny i realizacje ([#244](https://github.com/mebleszek/meble-app/pull/244)), cztery standardy kuchni ([#243](https://github.com/mebleszek/meble-app/pull/243)), zapis wariantów pomieszczenia oraz obsługę montażu, magazynu i kosztów firmy.
- [Szafki i szuflady #248](https://github.com/mebleszek/meble-app/pull/248) po zmianach dokumentacji #247. [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/51960868600) potwierdziły pliki dla 071bc1d3705fd2729d008ff1d0508a6087d706c7. Zakres w [planie szafek](CABINET_CREATOR_PLAN.md). Wcześniejsze wydanie obsługi katalogów i komunikatu aktualizacji przy błędzie startu w [#245](https://github.com/mebleszek/meble-app/pull/245), po #246 obowiązują nowe zasady dokumentacji.

## 3. SPRAWDZONE I OTWARTE
<a id="local-first"></a>

- **Synchronizacja.** [PR #154](https://github.com/mebleszek/meble-app/pull/154), [Preflight #1366](https://github.com/mebleszek/meble-app/actions/runs/44836384881), merge e3a2f985461a8feb205cf90a0860ee6c8e1c3be4. 21.11.2026 LIVE_CONFIG_ENABLED, CI i publiczne pliki PASS. Właściciel potwierdził zwykłą wymianę telefon → komputer → telefon. Zgoda obejmowała dokładny pakiet Rules i jedną próbę po zakończeniu edycji na urządzeniach. Nowy zapis produkcyjny, zmiana Rules/IAM, reset lub migracja wymagają właściwych odrębnych zgód. Historyczne SYNC_BLOCKED i LIVE_BLOCKED sprzed aktywacji opisują tamte próby.
- **Odbiór urządzeń.** Traktuj restart, wyłączność edycji tego samego pomieszczenia i offline → reconnect bez duplikatów jako odrębne scenariusze. Przed zaliczeniem wymagaj dowodu dla właściwego profilu i wersji. Status „Zwolnione” nie dowodzi przejęcia kopii. Fizyczny telefon i emulator mają oddzielne wyniki. Chronić także lokalne szkice, niepotwierdzone offline i dane w RAM.
- **Ochrona.** Nadal potrzebny niezależny dowód kopii, natywnego wyboru pliku, odszyfrowania i weryfikacji przed operacją wymagającą BACKUP_PASS. Zgoda na wskazane dane testowe z 03.11 jest historyczna. Bez domniemanej zgody na naprawę globali, czyszczenie starych magazynów, zmianę autorytetu lub rozszerzenie pilota. Szczegóły w [bezpieczeństwie](docs/agents/DATA.md), [odzyskiwaniu](BACKUP.md) i [kontrakcie danych](CLOUD_MIGRATION.md).
- **Odbiór wyceny.** Punkt odniesienia przed zmianą z 24.12 wynosił 33 296,83 zł na zapisanej wersji kuchni. Porównać tę samą wersję po publikacji dopiero w zatwierdzonej próbie. W notatce o starcie katalogu pozostało potwierdzenie na koncie właściciela. Nie przypisuj późniejszemu SHA starego odbioru. Ceny orientacyjne, okucia i dopasowanie potwierdzić przed zamówieniem.
- **Rozruch.** [#251](https://github.com/mebleszek/meble-app/pull/251) 28,078 s na telefonie → [#252](https://github.com/mebleszek/meble-app/pull/252) 14,957 s. [CI i pliki publiczne](https://github.com/mebleszek/meble-app/actions/runs/52122806840) potwierdzone dla 6e9a602578168074018974e32236b1b7b9e80879. Pięć projektów, bez powtórek, 22 odczyty i 45 pobranych wpisów. [Konflikt odczytu](https://github.com/mebleszek/meble-app/actions/runs/52121701813) rozwiązany ponownym odczytem bez powtarzania zapisu.
- **Start lokalny.** [#253](https://github.com/mebleszek/meble-app/pull/253) i [publikacja](https://github.com/mebleszek/meble-app/actions/runs/52126248911) dla a5162e651cd48be32bcfe4d89fa624da52917229. Telefon właściciela pokazał Start po 977 ms i pełną gotowość po 15 599 ms.
- **27.12, zgoda na poprawkę i wydanie.** [Start i pasek synchronizacji](https://github.com/mebleszek/meble-app/actions/runs/52139654136) bez dodatkowej listy. Po potwierdzeniu czystej kopii P0-B, katalogu i rejestru można korzystać z widoków podczas kontroli w tle. Pierwszeństwo wyboru użytkownika przed kolejnością modyfikacji. Wymagane potwierdzenie aktualności i prawa edycji. Pełne kontrole dla zaległych zapisów, odzyskiwania i świeżych instalacji. Zaufany profil zachowuje start offline z ponownym połączeniem. Osobno mierzyć Start, gotowość widoków i koniec synchronizacji.

## 4. NASTĘPNY RUCH
Na telefonie zmierzyć czas 4 wariantów, ocenić rzut, ściany i 3D po ponownym otwarciu. Sprawdzić zapis parametrów i szafki bez pleców po wycenie. Pomiar od okna w obie strony, zapis, ponowne otwarcie i wydruk obu wersji. Porównać pierwszy i kolejny start. Dalej [ROADMAP](ROADMAP.md).

## 5. WZNOWIENIE I DOWODY

Aktualizuj [dziennik](docs/agents/COLLABORATION.md) z datą, podstawą, dowodem i zakresem. SHA z Git.

- [Pełny dziennik do 24.12.2026](docs/archive/CURRENT_STATE_20261225.md). Indeks według dat i tytułów w samym pliku. Zawiera decyzje, zgody, oferty, liczby, źródła PR/CI, porównania urządzeń i wcześniejsze archiwa. Wyszukuj po numerze PR, dacie lub unikalnym komunikacie.
- Historia [do 09.11](docs/archive/CURRENT_STATE_history_to_20261109.md) i [do 30.10](docs/archive/CURRENT_STATE_history_to_20261030.md). Dawne zgody i polecenia obowiązują tylko w swoich granicach. Przed czynnością wysokiego ryzyka stosuj aktywne bramki.

## Przeniesione odnośniki

Poniższe odnośniki służą wyłącznie do odtworzenia konkretnych dowodów historycznych.

<a id="czynności--zatrzymanie-po-wejściu-23112026"></a>
<a id="pr-161--współbieżne-otwieranie-i-optymalizacja-wydania-22112026"></a>
<a id="niezaufana-przeglądarka--ponowne-potwierdzenie-dostępu-22112026"></a>
<a id="p0-a--trwałe-szkice-szafek"></a>
<a id="android-quota--incydent-z-24102026"></a>
<a id="08122026--uchwyty-hexa-i-uz-819-na-fizycznych-frontach"></a>
<a id="p0-b--diagnostyka-normalnego-startu-demo-17112026"></a>
<a id="p0-b--konfiguracja-live-opublikowana-21112026"></a>
<a id="p0-b--kandydat-podpisanej-aktywacji-21112026"></a>
<a id="p0-b--naprawa-windows-checkout-po-preflight-1364-21112026"></a>
<a id="p0-b--podpis-chroniony-kontem-windows-20112026"></a>
<a id="p0-b--wyłączność-projektu-i-usuwanie-inwestorów-16112026"></a>

[czynności — zatrzymanie po wejściu 23112026](docs/archive/CURRENT_STATE_20261225.md#czynności--zatrzymanie-po-wejściu-23112026) · [pr 161 — współbieżne otwieranie i optymalizacja wydania 22112026](docs/archive/CURRENT_STATE_20261225.md#pr-161--współbieżne-otwieranie-i-optymalizacja-wydania-22112026) · [niezaufana przeglądarka — ponowne potwierdzenie dostępu 22112026](docs/archive/CURRENT_STATE_20261225.md#niezaufana-przeglądarka--ponowne-potwierdzenie-dostępu-22112026) · [p0 a — trwałe szkice szafek](docs/archive/CURRENT_STATE_20261225.md#p0-a--trwałe-szkice-szafek) · [android quota — incydent z 24102026](docs/archive/CURRENT_STATE_20261225.md#android-quota--incydent-z-24102026) · [08122026 — uchwyty hexa i uz 819 na fizycznych frontach](docs/archive/CURRENT_STATE_20261225.md#08122026--uchwyty-hexa-i-uz-819-na-fizycznych-frontach) · [p0 b — diagnostyka normalnego startu demo 17112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--diagnostyka-normalnego-startu-demo-17112026) · [p0 b — konfiguracja live opublikowana 21112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--konfiguracja-live-opublikowana-21112026) · [p0 b — kandydat podpisanej aktywacji 21112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--kandydat-podpisanej-aktywacji-21112026) · [p0 b — naprawa windows checkout po preflight 1364 21112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--naprawa-windows-checkout-po-preflight-1364-21112026) · [p0 b — podpis chroniony kontem windows 20112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--podpis-chroniony-kontem-windows-20112026) · [p0 b — wyłączność projektu i usuwanie inwestorów 16112026](docs/archive/CURRENT_STATE_20261225.md#p0-b--wyłączność-projektu-i-usuwanie-inwestorów-16112026)
