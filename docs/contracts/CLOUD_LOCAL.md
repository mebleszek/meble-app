# Projekt, urządzenia, autorytet i offline

[Indeks tematu](../../CLOUD_MIGRATION.md) · [Stan i dowody](../../CURRENT_STATE.md). Kontrakt dziedzinowy. Zapis z datą wyznacza granice danej decyzji. Dawne etykiety wykonania nie rozstrzygają aktualnego statusu.

## LOCAL-FIRST

**Decyzja właściciela z 21.10.2026 — wymagania przyszłej implementacji, JESZCZE NIEWDROŻONE:** LOCAL-FIRST + AUTOMATYCZNA SYNCHRONIZACJA + JEDEN AKTYWNY EDYTOR NA PROJEKT + BEZPIECZNA PRACA OFFLINE. Baza tego pakietu dokumentacyjnego: main `94145f57ff59a19d54c4f8511e527e75b3b04c08`.

To kanoniczny kontrakt docelowego modelu. [ROADMAP](../../ROADMAP.md#local-first) określa zależności i bramki, a [CURRENT_STATE](../../CURRENT_STATE.md#local-first) oddziela decyzję od obecnego działania. Starsze sformułowania o chmurze jako jedynym trwałym autorytecie i bezwarunkowej aktualności każdego urządzenia są historią wcześniejszego planu; pierwszeństwo ma ten kontrakt. Rejestr własności danych pozostaje w [CLOUD_DATA_REGISTER.md](../../CLOUD_DATA_REGISTER.md), a istniejące ograniczenia kopii ratunkowych w [BACKUP.md](../../BACKUP.md). Nie tworzymy drugiego rejestru decyzji ani nie zmieniamy historycznego Draft PR #41.

### Jeden model projektu i potwierdzenia zapisu

- Jeden projekt ma jeden kanoniczny model, stabilnego właściciela i tożsamość inwestor → projekt → pomieszczenia. RAM, projekcje inwestora, legacy sloty i cache nie są niezależnymi autorytetami. Dziś kanoniczny zapis nadal stanowi `fc_projects_v1`; ten dokument niczego nie przełącza.
- Docelowo każda zatwierdzona zmiana jest najpierw bezpiecznie utrwalana na urządzeniu w **IndexedDB**, wraz z trwałym obowiązkiem synchronizacji. Kontrakt transakcji musi wykluczać stan „potwierdzony projekt bez odzyskiwalnej kolejki” oraz uznanie samej kolejki za dowód zapisu projektu. Fizyczny schemat magazynów i protokół migracji wymagają osobnego projektu, testów i zgody.
- Internet nie może być warunkiem zapisania zatwierdzonej szafki, blendy, szuflady ani innych danych projektu w uprzednio dopuszczonym do pracy środowisku. `Zapisz/Anuluj` i izolacja sesji pozostają: draft nie jest samoczynnie zatwierdzany, anulowany ani wysyłany jako zakończona edycja. Zabezpieczenie lokalnej pracy nie może zależeć od powodzenia publikacji sieciowej.
- Po potwierdzeniu lokalnym publikacja do Firebase następuje automatycznie przy dostępnym połączeniu i ważnych uprawnieniach. Nie wymagamy ręcznego „Synchronizuj”, eksportu ani importu podczas normalnej pracy. Oczekująca zmiana pozostaje chroniona aż do wiarygodnego potwierdzenia właściwej wersji.
- Potwierdzenie lokalne dotyczy konkretnej zatwierdzonej wersji na konkretnym urządzeniu. Potwierdzenie chmury dotyczy konkretnej wspólnej rewizji. Lokalna praca jeszcze niewysłana nie może zostać zastąpiona pobraną wersją tylko dlatego, że serwer jest dostępny. Chmura służy uzgadnianiu i udostępnianiu potwierdzonych rewizji między urządzeniami; nie jest warunkiem lokalnego zapisu ani dowodem aktualności każdej lokalnej kopii. To różne stany tego samego modelu, nie dwa konkurencyjne źródła wybierane heurystycznie.
- Nie sygnalizować sukcesu przed rzeczywistym potwierdzeniem odpowiedniego zapisu. Niepewna publikacja wymaga ustalenia wyniku przez kontrolowany odczyt rewizji/identyfikatora operacji, nie ślepego retry, nowego ID, importu lub nadpisania. Przyszła kolejka musi rozróżniać bezpieczne wznowienie po odzyskaniu sieci od ponownego wykonania operacji o nieznanym wyniku; protokół identyfikacji i deduplikacji pozostaje do zaprojektowania.

### Urządzenia i jeden aktywny edytor

- Obsługujemy telefon, tablet i komputer. Projekt zapisany i potwierdzony w chmurze może być automatycznie pobrany na inne uprawnione urządzenie. Wyłączone urządzenie nie musi działać w tle; po uruchomieniu online ma uzgodnić lokalne oczekujące zmiany i pobrać aktualny stan bez ich cichego zastąpienia.
- Ten sam projekt może być dostępny na wielu urządzeniach, ale tylko jedno jednocześnie ma prawo edycji. Pozostałe mają podgląd tylko do odczytu, jeśli posiadają wymagane dane i uprawnienia. Nie wdrażamy jednoczesnej edycji przez wielu projektantów.
- Przekazanie prawa edycji wymaga ochrony draftów, niepotwierdzonych zapisów i lokalnie zatwierdzonych zmian oczekujących na synchronizację. Sama dostępność kopii na innym urządzeniu nie daje prawa edycji. Zakres wyłączności dotyczy całego projektu; nie znosi istniejącej pokojowej izolacji lokalnej sesji `Zapisz/Anuluj`.
- Utrata internetu nie może pozwolić innemu urządzeniu po cichu nadpisać pracy offline. Wygaśnięcie znacznika czasu lub lease nie dowodzi zakończenia pracy poprzednika, braku lokalnych zmian ani zwolnienia edytora. Nie wolno traktować obecnego Auth lease lub operatorskiej blokady rehearsal CLOUD-4.4 jako gotowego międzyurządzeniowego protokołu edycji.
- Awaryjne przejęcie po utracie urządzenia wymaga bezstratnego zachowania znanych konkurujących wersji i kontrolowanego rozstrzygnięcia konfliktu. Nie można obiecywać natychmiastowego odzyskania niezsynchronizowanych bajtów z niedostępnego urządzenia ani dowieść jego zatrzymania samym timeoutem. Protokół musi chronić jego wersję po powrocie i odmówić publikacji ze starym prawem edycji zamiast nadpisać nową linię zmian. Jeżeli zachowania jedynej kopii lub bezpiecznej wyłączności nie da się dowieść, przejęcie pozostaje zablokowane; szczegóły są bramką przyszłej implementacji.

### Praca offline i bezpieczeństwo dostępu

- Aplikacja ma uruchamiać się offline w uprzednio przygotowanym środowisku, a także pozwalać kontynuować pracę po nagłej utracie sieci, jeśli dostępne są kompletne dane i spełnione warunki dostępu oraz prawa edycji. Potrzebna jest dostępność właściwej wersji samej aplikacji, nie tylko JSON projektu; mechanizmu przygotowania runtime nie wybieramy w tym zadaniu.
- Zatwierdzone zmiany offline trafiają do trwałego lokalnego magazynu i kolejki. Zamknięcie aplikacji lub restart nie może kasować potwierdzonych lokalnie zmian. Po odzyskaniu internetu synchronizacja rusza automatycznie, z weryfikacją wersji, uprawnień, wyłączności i wyniku wcześniejszych operacji. Konflikt lub niepewność wstrzymuje publikację, nie usuwa pracy.
- Obecne logowanie wymaga świeżego potwierdzenia serwerowego; zapis w IndexedDB technicznego profilu dostępu nie udziela samodzielnie prawa pracy offline. Potrzebny jest osobno zatwierdzony kontrakt dopuszczenia offline, czasu i zakresu uprawnień, wznowienia oraz cofnięcia dostępu. Brak sieci uniemożliwia bieżące sprawdzenie odwołania uprawnień na serwerze — granic tej gwarancji nie wolno ukrywać. Nie wydłużamy obecnego Auth TTL, nie używamy wygasłego dowodu i nie obchodzimy Google Auth ani Rules.

### Dostępność offline na konkretnym urządzeniu

Docelowo przewidujemy pomocniczą opcję **„Dostępny offline”** przy projekcie. Pozwala przygotować projekt i komplet wymaganych zależności na wskazanym telefonie, tablecie lub komputerze. To przyszły zakres UX, nie obecna zmiana UI i nie obowiązkowy przycisk synchronizacji.

- Gotowość offline musi wskazywać konkretne urządzenie, wersję projektu, zgodne wersje zależności oraz przygotowany runtime. Nie oznacza przekazania prawa edycji.
- Potwierdzenie chmury **nie dowodzi**, że zamknięty lub odłączony telefon ma tę wersję offline. Brak pobrania nowej wersji nie może być przedstawiany jako aktualność. Starsza dostępna kopia i najnowsza potwierdzona rewizja muszą być rozróżniane.
- Gdy offline brakuje projektu lub wymaganych danych, należy odmówić operacji wymagającej tych danych. Nie tworzyć pozornej „najnowszej” wersji ze starego RAM, seedów, pustych katalogów ani legacy slotu. Przygotowanie offline nie zastępuje automatycznej synchronizacji online.

### IndexedDB, quota i ochrona jedynej kopii

- Docelowo projektowe localStorage zastępuje IndexedDB projektów i kolejki po **bezstratnej, osobno zatwierdzonej migracji**. Nie wybieramy teraz schematu bazy, nie kopiujemy danych i nie czyścimy starych magazynów. Istniejąca baza `meble-access-profile-v1` to techniczny dowód profilu, nie biznesowy magazyn projektów, kolejka ani ich backup.
- IndexedDB ma limity; transakcja może się nie udać, dostęp może być odmówiony, a przeglądarka może usunąć dane. Wymagane są potwierdzenia zakończenia transakcji i zgodności zapisu, obsługa quota, błędów odczytu/zapisu, utraty lokalnej bazy i procedura ratowania dostępnych danych. Restart nie jest dowodem trwałego backupu poza urządzeniem.
- Nieudany zapis ma być jednoznacznie komunikowany. RAM z nowszą zmianą i starszy trwały rekord nie mogą dać WYCENIE pozoru aktualnego, potwierdzonego projektu. Odtworzenie z chmury wymaga sprawdzenia zakresu i nie może zastąpić jedynej lokalnej niesynchronizowanej wersji.
- W przyszłym projekcie uwzględnić `navigator.storage.persist()` oraz oszacowanie pojemności, bez traktowania odmowy/zgody lub szacunku jako gwarancji nieutracalności i dostępnego miejsca. Bezpieczeństwo wymaga też uzgodnionej kopii ratunkowej/eksportu, z uwzględnieniem luk i prywatności opisanych w BACKUP.md.
- Nigdy nie usuwać jedynej kopii niesynchronizowanych zmian. Nie wprowadzamy arbitralnego kasowania projektów po 7 ani 30 dniach. Przyszła polityka zwalniania miejsca musi odróżnić odtwarzalne, potwierdzone kopie od niezastępowalnych danych, draftów i operacji niepewnych. Istniejąca retencja backupów to odrębny mechanizm opisany w BACKUP.md; ten kontrakt jej nie zmienia i nie przenosi jej terminów na projekty lub kolejkę.
