# Bezpieczeństwo danych i dostęp

## 5. Obszary podwyższonego ryzyka

**Stała decyzja właściciela — 24.10.2026:** diagnostyka dla właściciela ma działać bezpośrednio w Meble-App na telefonie: „Diagnostyka sesji → Kopiuj raport → wklejenie do ChatGPT”. Nie wymagać USB, Chrome DevTools, komputera do debugowania, konsoli, bookmarkletów, dodatkowych aplikacji ani ręcznego wykonywania kodu. Wyjątkowa czynność techniczna wymaga wyraźnej, osobnej zgody właściciela. Diagnostyka musi być anonimowa i tylko do odczytu; dostarczenie nowej wersji nie uzasadnia odświeżenia karty z niezabezpieczonym RAM. Ta zasada nie zmienia procedury wydania ani bramek dostępu.

**Logowanie do Meble-App na Windows — ustalenie właściciela 08.12.2026.** Właściciel udzielił stałej zgody na zwykłe logowanie do Meble-App zapisanym kontem Google w jego dotychczasowym profilu przeglądarki. Użyj zwykłego Chrome lub Edge zgodnie z zadaniem. Najpierw sprawdź otwarte okna, aktywną sesję i możliwości sterowania przeglądarką. Jeśli sesja działa, użyj jej. Gdy aplikacja pokazuje „Zaloguj przez Google”, uruchom logowanie i użyj zapamiętanego konta, jeśli sterowanie pozwala obsłużyć okno Google. Jeśli ten krok wymaga działania właściciela, zostaw otwarte okno Google i poproś tylko o wybór konta lub wykonanie kroku wskazanego przez Google. Po powrocie sprawdź, czy Meble-App się uruchomiła, i kontynuuj zadanie. Zgoda dotyczy istniejącego konta i zwykłego logowania. Zmiana zabezpieczeń, dopuszczanie innego profilu, reset pamięci i włączanie „Zaufany” wymagają osobnej decyzji.

**Potwierdzony przebieg w Chrome przez Computer Use.** Po „Zaloguj przez Google” znajdź osobne okno „Logowanie – Konta Google”. Przenieś je na wierzch akcją `Raise`, pobierz świeży zrzut i wybierz zapisane konto z widocznego wiersza, jeśli okno wskazuje Meble-App. Kliknięcie według współrzędnych ze zrzutu zadziałało, gdy indeks dostępności zgłaszał brak geometrii. Po zamknięciu okna Google poczekaj na listę inwestorów lub Start w karcie aplikacji. Nie proś ponownie o zgodę na ten wybór. Wymaganą przez Google dodatkową weryfikację wykonuje właściciel. W diagnostyce pomijaj pełne adresy przekierowania i parametry logowania.

Szczególnej ostrożności wymagają:

- WYCENA i wszystkie jej źródła danych,
- snapshoty i historia ofert,
- persistence / storage,
- migracje danych,
- zgodność ze starymi projektami,
- RYSUNEK,
- MATERIAŁ ↔ ROZRYS,
- kolejność ładowania skryptów.

Przed zmianą w tych obszarach sprawdź zależności i możliwy wpływ na pozostałe moduły. Nie wykonuj masowych zmian w tych obszarach bez osobnego planu i zgody.

## 6. Przygotowanie do chmury

Każdą zmianę dotyczącą zapisu, odczytu lub modelu danych oceniaj także pod kątem docelowej migracji opisanej w `CLOUD_MIGRATION.md`.

Zasady:

- UI i logika domenowa nie powinny znać szczegółów miejsca przechowywania danych.
- Korzystaj z istniejących warstw `repository` / `store`, gdy są dostępne.
- Nie dodawaj nowych bezpośrednich zapisów do `localStorage`, jeśli ten sam cel można osiągnąć przez istniejącą warstwę danych.
- Nie przenoś do chmury danych odtwarzalnych lub czysto interfejsowych bez wyraźnej potrzeby.
- Zachowuj stabilne identyfikatory danych tam, gdzie później będą potrzebne do synchronizacji.
- Nie wdrażaj Firebase/Firestore ani synchronizacji „przy okazji” innego zadania.

## 8. Zmiany danych i kompatybilność

Przy zmianie schematu danych lub sposobu zapisu:

- ustal, jak zachowają się istniejące projekty użytkownika,
- zachowaj bezpieczne wartości domyślne,
- nie usuwaj nieznanych pól bez potrzeby,
- unikaj migracji destrukcyjnych,
- jeżeli potrzebna jest migracja, przygotuj ją jako osobne zadanie z planem cofnięcia.

**Rozróżnienie danych (decyzja właściciela 31.10.2026):** obecni inwestorzy i projekty są testowe; nie buduj rozległej kompatybilności historycznych schematów wyłącznie dla nich, ale nigdy nie kasuj ich, ofert, draftów ani powiązanych magazynów automatycznie bez zgody na dokładny zakres. Cenniki, stawki, katalogi materiałów/okuć/dostawców, zamienniki, słowniki, ustawienia, konfiguracje i magazyn to dane globalne chronione bezwzględnie — ich kompatybilność i nienaruszalność są obowiązkowe.

**Przed destrukcyjną migracją** wymagaj domyślnie niezależnie zweryfikowanej kopii i planu cofnięcia. Właściciel może osobno, świadomie dopuścić utratę dokładnie wskazanych danych testowych bez tworzenia kopii. Wyjątek nie dotyczy danych globalnych, cudzych rekordów ani innych nieobjętych zgodą danych. Sama etykieta „testowe” nie jest zgodą na reset. Przejście na prawdziwe dane klientów wymaga pełniejszej ochrony przed kolejnymi zmianami.

**Decyzja 02.11.2026:** oryginalne cenniki są niezmodyfikowane i mają pozostać nietknięte; chroń także RAW/IndexedDB, kolejkę offline i źródła przed utratą/nadpisaniem.

## Źródła dla chmury

Dla chmury: [zatwierdzona architektura](../../tools/reports/cloud-2a-firebase-google-architecture.md) (Spark/Google Sign-In, historyczny projekt reguł z etapu 2A, rewizje/CLOUD-2B) razem z CLOUD_DATA_REGISTER.

## 17. FREE-FIRST / PRODUCT-FIRST — 01.11.2026

Twardy cel: **0 zł obowiązkowych opłat**. Bez domyślnego płatnego VPS/hostingu/abonamentu/monitoringu/Blaze. Preferuj Pages, IndexedDB, Google Sign-In i bezpłatne limity Firebase; gdy limit/funkcja wymusza koszt, pokaż darmowy wariant i uzyskaj osobną wyraźną zgodę. Nie obiecuj nieograniczonych darmowych zasobów.

Cel: potwierdzona zmiana telefonu dostępna na komputerze i powrót bez ręcznego eksportu. Używaj wydanych LOCAL-FIRST/IDB/Auth/Firestore/testów bez nieuzasadnionej przebudowy. CLOUD-4.6G, płatny VPS, rozproszony STOP i rozbudowy syntetycznego pilota są wstrzymane/do ponownej oceny. STOP dotyczył eksperymentu, nie zwykłej pracy. Rozważ minimalny darmowy, mniej uprzywilejowany pilot i konieczne bramki; nie usuwaj zabezpieczeń w ciemno ani nie uznawaj modelu admina za bezpieczny bez dowodu.

Minima: wyłącznie właściciel, zachowane cenniki/zamienniki, bez nadpisywania offline, bezstratna zmiana autorytetu, brak ujawnienia. Priorytet nie zezwala na produkcyjne READ/WRITE, Rules/IAM/billing/migrację/PR/CI/wydanie. Jeden spójny testowalny pakiet, krótki raport; bez wymagania wiedzy admina/ręcznych komend właściciela.

Najpierw sprawdź istniejące metody; Firebase Codexa nie jest automatycznie narzędziem ChatGPT ani wymogiem produktu. Bez próśb o sekrety/tokeny/klucze. Dalej: [COLLABORATION.md](../../docs/agents/COLLABORATION.md).

Warunkowa zgoda z 20.11.2026 na aktywację po potwierdzeniu gotowości wymagała pełnych dowodów, zgodnych Rules i konfiguracji oraz odrębnej procedury wydania. Nie obejmowała resetu, destrukcyjnej migracji ani UI. Odbiór i granice pierwszej aktywacji są w [stanie projektu](../../CURRENT_STATE.md#local-first). Każda nowa operacja produkcyjna ma własne bramki.
