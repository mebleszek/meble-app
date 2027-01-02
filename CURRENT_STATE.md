# CURRENT_STATE — Meble-App
02.01.2027. [Reguły](AGENTS.md).

## 1. USTALONE
- 02.01.2027 właściciel zatwierdził prywatny import usług na komputerze, następnie poprawę porównania stawek i zaokrąglania cen jednostkowych. Wydanie poprawek wymaga osobnej decyzji.
- 02.01.2027 zgoda na wybór kierunku uchwytów w szafce i preferencjach, ostrzeganie przed zapisem, usprawnienie wyceny i wydanie.
- 02.01.2027 zgoda na własną paletę lakierów i automatyczny dobór po numerze RAL bez czekania na odpowiedź. Następnie zgoda na pozostałe ustalenia o usługach, cenach i frezach. Druga strona według wykończenia także przy frontach angielskich i ryflowanych. Właściciel zlecił wydanie z uwzględnieniem równoległej publikacji. Prywatny import osobno.
- 02.01.2027 zgoda na naprawę zapisu, domyślne projektowanie od podstaw i wydanie. Osobno wdrożenie [ociekarek REJS](docs/plans/KITCHEN.md#okucia-na-rysunku-i-w-cenniku) i następnie wydanie.
- 01.01.2027 zgoda na [wycenę projektu, AGD, cokołów i LED](docs/agents/PRICING.md#zakres-projektu-i-rzeczywiste-korpusy), próby na kopii pomieszczenia w Windows i wydanie.
- 01.01.2027 [REJS bez szuflad, wszystkie rozmiary PRO ze sklepu REJS, bez zamienników](tools/reports/hardware-catalog-seed-v1.md#akcesoria-rejs-01012027).
- 31.12.2026 zgoda na [okucia 3D](tools/reports/projektant-20261229.md#okucia-3d), zrzuty, korekty Projektanta, AGD, LED, test kopii na Windows i wydania. [76 ofert i wycofanie REJS](tools/reports/hardware-catalog-seed-v1.md#dostawcy-31122026) z wydaniem.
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
- [Porównanie stawek i zaokrąglanie](tools/reports/materialy-prywatne-20261228.md#porównanie-stawek-i-zaokrąglanie) na `fix/front-service-prices-20270102`, baza 39ac0b5a. Lokalnie potwierdzone na kopii i w Chrome. CI_PENDING. Bez ponownego zapisu danych stolarni.
- [Fronty i usługi podwykonawców](tools/reports/materialy-prywatne-20261228.md#fronty-i-usługi-podwykonawców) od d405fa9e na gałęzi palety. [#279](https://github.com/mebleszek/meble-app/pull/279) po korekcie 53232449179 i integracji z #278 i #280. [Wydanie 39ac0b5a](https://github.com/mebleszek/meble-app/actions/runs/53235252488). Po aktualizacji na Windows zaimportowano i sprawdzono 290 pozycji. Plik prywatny poza repozytorium.
- [Paleta lakierów](tools/reports/materialy-prywatne-20261228.md#paleta-lakierów) na [feat/lacquer-palette-20270102](https://github.com/mebleszek/meble-app/tree/feat/lacquer-palette-20270102) od [73769486](https://github.com/mebleszek/meble-app/actions/runs/53218929527). Po bb26583a automatyczny dobór 216/216 numerów Classic, pierwszeństwo korekt w pomieszczeniu. Chromium na danych syntetycznych. Wydana z usługami w #279.
- Uchwyty, feat/handles-fit-quote-20270102 na a70109da po [#277](https://github.com/mebleszek/meble-app/pull/277) i #278. Dwa skrzydła poniżej 290 mm każde, wybór jednego lub dwóch, sprawdzenie dopasowania, obrót lub TIP-ON. Najkrótszy poza proporcjami tylko po wyborze i w granicach frontu. Sprawdzenie przed rozkrojem. [#280](https://github.com/mebleszek/meble-app/pull/280) wstrzymany przed scaleniem, aby udostępnić „Dopasuj uchwyty” w starszej szafce bez edytowania wymiarów. Chrome Windows na kopii, próg 578–580 mm, zapis zestawu C i zgodne 11 pól wyceny. Po kontroli 5bbadb6e wspólny obiekt materiałów zestawu obejmuje decyzję o otwieraniu. Próby zapisu w DEMO potwierdzają ostrzeżenie i pozostawienie obu skrzydeł. Wynik wydania w Actions dla danej rewizji.
- [Ociekarki REJS i podział panelu](tools/reports/hardware-catalog-seed-v1.md#ociekarki-rejs-02012027) · feat/ociekarki-rejs-20270102, baza 73769486. Chrome DEMO, restart offline. [PR #278](https://github.com/mebleszek/meble-app/pull/278) po zgodzie na wydanie i korekcie trzech testów liczebności. Wynik w Actions.
- [Wycena #276](https://github.com/mebleszek/meble-app/pull/276) z 84 porównaniami na kopiach. Na bazie 5d8bf7c2 w fix/room-project-design-save-20270102 poprawiono [domyślny zakres](docs/agents/PRICING.md#zakres-projektu-i-rzeczywiste-korpusy) i zapis po wycofaniu pozycji. Tylko przy niezmienionych zależnościach można zachować poprzednią sprawdzoną wersję cennika. Windows, 3 zapisy z ponownym otwarciem i 207 kopii. Wynik wydania w Actions dla danej rewizji.
- [Próbnik z Dysku](tools/reports/projektant-20261229.md#próbnik-z-dysku-google) [#266](https://github.com/mebleszek/meble-app/pull/266), co 24 h [#267](https://github.com/mebleszek/meble-app/pull/267).
- [Projektant](tools/reports/projektant-20261229.md#budżet-kuchni) chroni szuflady i ciągi, usuwa powtórki. Wyniki w RAM. [AGD, LED i wykończenia](tools/reports/projektant-20261229.md#agd-i-wykończenia) [#272](https://github.com/mebleszek/meble-app/pull/272). Po 503 żądania Pages mają odstępy. Licznik i trasa wg Actions. [Start i wykończenia](tools/reports/projektant-20261229.md#start-i-wykończenia) od 301b1d2a.
- [Próbnik materiałów](tools/reports/materialy-prywatne-20261228.md#próbnik-materiałów) [#261](https://github.com/mebleszek/meble-app/pull/261). 29.12 zgoda na wydanie Terrazzo Fresco i białego HDF bez zmian cen i projektów. [Preflight i publikacja](https://github.com/mebleszek/meble-app/actions/runs/52468584634), main `13aebaaf`.
- [Import #257](https://github.com/mebleszek/meble-app/pull/257) i [kontrola rejestru #258](https://github.com/mebleszek/meble-app/actions/runs/52355977385) wydane. [Odbiór Windows i korekta statusu po zakończeniu w tle](tools/reports/materialy-prywatne-20261228.md#korekta-i-synchronizacja). Potwierdzone projekty i zgodność importu. Odbiór drugiego urządzenia osobno.
- [Poprawka zapisu #256](https://github.com/mebleszek/meble-app/pull/256) opublikowana. Naprawiono zapis szkicu parametrów, rozpoznawanie braku pleców i powrót z anulowania. [Próba 250 → 249 cm, wycena i restart](tools/reports/pomiary-20261228.md#poprawka-zapisu-28122026). Wynik wydania dotyczy dokładnej rewizji w GitHub Actions.
- [Pomiary #255](https://github.com/mebleszek/meble-app/pull/255), [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/52247791344) dla f1ef0461708ec74430d3d9991fbccf73a4e89c9a. Pakiet obejmuje oba końce obrysu, kąty i skosy, wymiary, odczyty, otwory, instalacje, wariant wstępny i korektę, wydruk oraz powiązanie z zabudową i formatkami. [Zakres i próby](tools/reports/pomiary-20261228.md). Wynik publikacji ustala GitHub dla właściwego SHA.
- [Dokumentacja #247](https://github.com/mebleszek/meble-app/pull/247) po zgodzie na wydanie. [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/51861446140) potwierdziły publiczne pliki dla 921b84dc3704c8fad4bddcf381c153591350ebf1. Zasady oszczędności w AGENTS §7 i §18 oraz wskazanych procedurach. Audyt 12–25.12 w COLLABORATION.
- W bazie jest [logistyka i podział wydruków](https://github.com/mebleszek/meble-app/commit/f7dc5850eecf2bf2a11ff781b42645b463a145a8). Wydruk klienta i kosztorys roboczy korzystają z zapisanych kalkulacji. Stan oferty jest zamrożony. Wcześniejsze pakiety obejmują ceny i realizacje ([#244](https://github.com/mebleszek/meble-app/pull/244)), cztery standardy kuchni ([#243](https://github.com/mebleszek/meble-app/pull/243)), zapis wariantów pomieszczenia oraz obsługę montażu, magazynu i kosztów firmy.
- [Szafki i szuflady #248](https://github.com/mebleszek/meble-app/pull/248) po #247. [Preflight i Pages](https://github.com/mebleszek/meble-app/actions/runs/51960868600) potwierdziły 071bc1d3705fd2729d008ff1d0508a6087d706c7. Zakres w [planie szafek](CABINET_CREATOR_PLAN.md). Katalogi i aktualizacja przy błędzie startu w [#245](https://github.com/mebleszek/meble-app/pull/245), zasady dokumentacji #246.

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
Osobna decyzja o wydaniu poprawki cennika usług. Ponowny import jest zbędny. Przed komercyjnym udostępnieniem sprawdzić warunki używania oznaczeń RAL.

Na telefonie sprawdzić wybór uchwytów przy zapisie i ociekarkę w ciągu i na końcu. Na telefonie zmierzyć czas 4 wariantów, ocenić rzut, ściany i 3D po ponownym otwarciu. Sprawdzić ponowne otwarcie parametrów po zapisie zakresu i szafki bez pleców po wycenie. Pomiar od okna w obie strony, zapis, ponowne otwarcie i wydruk obu wersji. Porównać pierwszy i kolejny start. Dalej [ROADMAP](ROADMAP.md).

## 5. WZNOWIENIE I DOWODY

[Dziennik](docs/agents/COLLABORATION.md). SHA z Git.

- [Dziennik do 24.12.2026](docs/archive/CURRENT_STATE_20261225.md) zawiera zgody, ceny, źródła, PR i CI. Szukaj po dacie lub PR.
- [Do 09.11](docs/archive/CURRENT_STATE_history_to_20261109.md) i [do 30.10](docs/archive/CURRENT_STATE_history_to_20261030.md). Dawne zgody nie rozszerzają aktywnych uprawnień.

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
