# Kontrakt archiwum — interfejs i retencja

[Warunki bezpiecznego odzyskania](../../BACKUP.md). Sprawdź rodzaj i generację archiwum przed użyciem limitów.

## API backupów, retencja i sesja

Metody archiwum `createBackup`, `ensureCurrentStateBackup`, listy/grupy/find/update/delete, restore/import, export pojedynczej kopii, stats i prune są asynchroniczne. Ich użytkownicy w Ustawieniach i ochronie przed testami czekają na Promise; sukces/odświeżenie nie poprzedza potwierdzenia transakcji. Stare `dataBackupStorage.writeStore()` odmawia. Synchroniczny kompaktor quota historii nie może pisać archiwum zarządzanego tym modułem; inne reguły historii/cache nie zmieniają się w tym pakiecie.

Retencja: aplikacja 7 dni / minimum10, testowe10, ochrona najnowszych3 w grupie oraz kopii przypiętych/safe-state. Pinned/safe-state chronione także w grupie testowej. Żadnej retencji podczas migracji; zwykłe przyszłe operacje zachowują zatwierdzoną politykę. Stare snapshoty i ich nieznane pola/techniczne RAW pozostają zachowane; nie uruchamia się dotychczasowego sanitizera na historycznych kopiach. Standardowy format eksportu/importu nie zmienia się. Plik ratunkowy ma osobny jawny format i **nie jest automatycznym importerem ani uprawnieniem rollbacku**.

Po osobno zatwierdzonym E przycisk kontroli sesji mierzy pamięć, wymaga ACTIVE i wywołuje wyłącznie istniejący `retryInitialBegin`. Nie ma commit/cancel ani adopcji RAM. Brak pierwotnego dowodu po pełnym restarcie/nowsza rewizja/niepewny zapis pozostawia blokadę. W bieżącym COPIED przycisk odmawia przed wywołaniem metod sesji.

Limity robocze eksportu (16 Mi jednostek/magazyn i konserwatywny budżet RAM, 64 MiB plaintext/90 MiB plik) chronią przed nieograniczoną alokacją, ale nie gwarantują wolnej sterty/quota; przekroczenie daje BLOCKED. Pomiar `estimate()` nie jest dowodem wolnego localStorage. Nie włączamy chmury, persist(), migracji historii/projektów ani czyszczenia danych telefonu.

Wymagane testy i ich rzeczywiste wyniki: [raport pakietu](../../tools/reports/android-storage-recovery-indexeddb-v1.md). Dwa nowe `*-smoke.js` są obowiązkowo wykrywane przez bieżący Preflight, w tym rzeczywisty Chromium/IndexedDB; brak przeglądarki nie daje SKIP/PASS. Fizyczny Pixel pozostaje osobnym PHONE_PENDING po zatwierdzonym wydaniu i decyzji o RAM.

---
