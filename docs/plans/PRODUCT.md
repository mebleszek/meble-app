# Produkt — kryteria etapów 6–11

[Plan główny](../../ROADMAP.md) · [Stan i granice zgody](../../CURRENT_STATE.md). Czytaj właściwe kryteria i zależności. Datowane statusy dotyczą dnia ustalenia. Kolejność bieżąca z planu głównego, reguły pracy z AGENTS.

# ETAP 5 — model chmury i pilotaż Firebase

Ten starszy cel jest teraz realizowany kolejnością **CLOUD-1A → CLOUD-1B → CLOUD-2A → CLOUD-2B → CLOUD-2C** z tabeli priorytetów. Historyczny tytuł Firebase nie rozstrzyga wyboru dostawcy. Nie wybierać samodzielnie logowania/modelu przechowywania ani wdrażać synchronizacji bez osobnego polecenia. Przyciski Wyślij/Pobierz nie są dozwolonym docelowym UI; automatyczna synchronizacja bez zmiany interfejsu jest obowiązkowym celem po pilotażu. Nie wymagać pełnego transferu komputer → telefon w pierwszym pilotażu; testuje on wyłącznie ustalony I/P. Przyszła synchronizacja ma obejmować Android, tablet i komputer.

---

# ETAP 6 — zakupy i rentowność

Fundament wielu cen dostawców już istnieje. Dalsza kolejność:

1. reguła ceny użytej do WYCENY,
2. snapshot ceny/kosztu użytego w zaakceptowanej ofercie,
3. lista zakupów po akceptacji,
4. sugestia dostawcy / najtańszego albo logistycznie rozsądnego zakupu,
5. użytkownik zatwierdza realny zakup i realną cenę,
6. raport:
   - koszt planowany,
   - koszt sugerowany,
   - koszt rzeczywisty,
   - różnica zakupowa,
   - przychód,
   - realna robocizna,
   - koszty dodatkowe,
   - zysk i zysk na godzinę.

Historia oferty nigdy nie może zmieniać się po zmianie bieżącego katalogu.

**Tryb:** model biznesowy — Chat High; implementacja — Codex.

---

# ETAP 7 — właściwy harmonogram

Boundary statusów jest już przygotowane (`FC.projectScheduleStatus`).

Najpierw model zadań, potem UI.

Harmonogram ma obsługiwać co najmniej:

- trzeba umówić pomiar,
- trzeba przygotować wycenę końcową,
- później produkcja / montaż / inne kamienie milowe.

Nie interpretować historii ofert drugi raz w UI — używać istniejącego boundary statusów.

**Tryb:** Chat High do modelu; Codex do wdrożenia. Work może pomóc dopiero, jeśli harmonogram ma integrować wiele zewnętrznych źródeł/aplikacji.

---

# ETAP 8 — rozszerzenie modelu mebli

## 8A. Mieszane fronty

Wariant `Szuflady + drzwiczki`.

Każdy front ma jawną rolę `drawer` / `door`. Najpierw gotowe presety, pełny edytor siatki później.

Warunek: MATERIAŁ, WYCENA i wymagania okuć korzystają z tego samego generatora frontów.

## 8B. Kreator nietypowego korpusu

Kolejność z `CABINET_CREATOR_PLAN.md`:

1. ustabilizowane źródła faktów obecnych szafek,
2. te same fakty podpięte do WYCENY,
3. podgląd `Dane szafki`,
4. kreator nietypowego korpusu w WYWIADZIE,
5. możliwość zapisania jako szablon.

Kreator nie dostaje osobnej WYCENY.

**Tryb:** projekt UX/logiki — Chat High; większa implementacja wieloplikowa — Codex. Work zwykle niepotrzebny.

---

# ETAP 9 — pełniejsza synchronizacja chmurowa

Dopiero po sprawdzonym pilotażu i stabilnym modelu danych:

- auto-save,
- offline cache,
- synchronizacja komputer/telefon/tablet,
- konflikty zmian,
- historia zmian,
- ewentualne backupy chmurowe.

Osobno zabezpieczyć klucze usług zewnętrznych (np. ORS) — nie trzymać sekretów w publicznym froncie.

**Tryb:** architektura Chat High + ewentualnie Work/Astra; implementacja Codex.

---

# ETAP 10 — większe porządki architektury i RYSUNEK

**Decyzja właściciela 26.11.2026.** Zbudować RYSUNEK 2D od podstaw w miejscu dotychczasowej zakładki. Kierunek wyznaczają zaakceptowane grafiki: kanciaste techniczne obrysy i czytelne wymiary, rozwijane narzędzia u góry, przełączany panel po prawej na komputerze i u dołu na telefonie.

1. Zatwierdzony pierwszy pakiet obejmuje wspólny rzut i widoki ścian, łączenie ścian, układanie istniejących szafek, obrót, przyciąganie i zapis układu w pomieszczeniu. Scenariusz odbioru to kuchnia w L.
2. Dalszy zakres obejmuje przeszkody, w tym okna, futryny i kaloryfery, oraz wykończenia i wyposażenie blatu. W etapie zatwierdzonym 28.11.2026 wspólne narzędzie obsługuje blaty, panele LED i panele ścienne. Element może mieć mocowanie do jednej lub kilku szafek albo do ściany. Zmiana szafki, która wpływa na powiązany element, wyświetla propozycję dopasowania z wyborem „Tak, dostosuj” albo „Nie, zachowaj”. Sposób powiązania zlewu i płyty z wycięciem pozostaje do uzgodnienia.
3. Przekazywanie wymiarów i ilości do WYCENY, w tym dla LED i GOLA, wymaga potwierdzonych reguł geometrii i rozliczenia.

**Blat dostarczony przez klienta — etap przyszły, decyzja właściciela 02.12.2026.** Przed wdrożeniem ustalić warunki przyjęcia i kontroli materiału, odpowiedzialność za braki lub uszkodzenia oraz dopłatę za obsługę materiału powierzonego. Osobno określić wycenę zamówionych prac, w tym wycięć i montażu. Do tego czasu obowiązuje wybór blatu z cennika.

**Naddatek do docinki — decyzja właściciela 02.12.2026.** Wprowadzać w pełnych milimetrach przy konkretnej krawędzi formatki. RYSUNEK pokazuje wymiar po montażu z oznaczeniem krawędzi, a ROZRYS i WYCENA biorą wymiar powiększony przed docinką. Dotyczy blatów, paneli LED i naściennych, blend, boków obcych oraz innych formatek dobieranych na montażu.

**Uchwyty GTV HEXA i UZ-819 — decyzja właściciela 08.12.2026.** Jeden dobór po fizycznym froncie obsługuje podglądy, korektę po jednej osi w elewacji oraz SKU w WYCENIE. Zapisany projekt przechowuje orientację i ręczne położenie niezależnie dla każdego fizycznego skrzydła. Stan prób i decyzji wydaniowych opisuje [CURRENT_STATE](../../CURRENT_STATE.md#08122026--uchwyty-hexa-i-uz-819-na-fizycznych-frontach).

**Obróbka blatów — decyzja właściciela 07.12.2026.** Rysunek pokazuje wymiar montażowy, a Rozrys wykorzystuje formatki przed obróbką. Styk równych poziomów obsługuje wcinkę z szablonu 30 mm z kolejnymi 30 mm na frezowanie i 20 mm domyślnej korekty, połączenie 45° po 20 mm na każdym odcinku, prosty styk i listwę z korektą 20 mm po stronie dopasowywanej. Gniazda liczą się od gotowej linii, po jednym na każde rozpoczęte 250 mm. Listwa pomija gniazda. PCV blat liczy zaznaczoną krawędź po montażu, zakup 5 zł i sprzedaż 30 zł brutto/mb. Ręczna liczba wycięć i potwierdzony sprzęt nie dodają tej samej sztuki dwa razy.

**Podgląd 3D — decyzja właściciela 08.12.2026.** Osobna zakładka obok rzutu i elewacji korzysta z geometrii tego samego pomieszczenia. Kamera pozwala obracać, przesuwać, przybliżać oraz wracać do dopasowanego ujęcia. Edycja odbywa się w dotychczasowych widokach.

**Ostry i rozwarty kąt między ścianami — odległy etap, niski priorytet.** Najpierw dopracować rysunek i rozliczanie połączeń blatów przy narożnikach ścian 90°. W późniejszym, osobno zatwierdzonym etapie rozszerzyć geometrię ścian o kąty ostre i rozwarte i sprawdzić, jak wpływają na linię łączenia, wymiary prostokątnych odcinków do ROZRYSU oraz liczbę gniazd w WYCENIE. Termin otwarty.

**Odzyskiwanie RYSUNKU 2D.** Każdy wdrożony element rysunku należy do konkretnego projektu i pomieszczenia. „Pobierz najnowszą wersję” ma odtworzyć rysunek z potwierdzonej rewizji. „Zachowaj kopię pomieszczenia” ma zachować jego rysunek i przepiąć odwołania do skopiowanych szafek. WYCENĘ można przeliczyć po odzyskaniu pomieszczenia. ROZRYS formatek pozostaje osobnym modułem.

**Tryb:** analiza Chat High / szeroki audyt Work, implementacja Codex.

---

# ETAP 11 — finalny PDF / dokument klienta

Świadomie na końcu.

PDF ma:

- korzystać z zamrożonego `clientOffer`,
- pokazywać zakres, materiały, kolory, akcesoria i jedną cenę końcową,
- nie ujawniać klientowi wewnętrznych stawek, kilometrów, kosztów zakupu i roboczogodzin,
- nie przeliczać oferty ponownie z bieżącego projektu.

Najpierw stabilna treść i dane, potem wygląd.

**Tryb:** Chat do treści/zakresu; Codex do implementacji; Work tylko jeśli powstaje większy zestaw dokumentów/assetów.
