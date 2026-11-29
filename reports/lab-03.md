# Laboratorium 3 — sprawozdanie projektowe

**Przedmiot:** Budowa aplikacji mobilnych z użyciem technologii frontendowych  
**Student / identyfikator:** Kacper Szczyrba, 147740  
**Projekt biznesowy:** MOB-025 - FuelTracker  
**Framework:** React Native (Expo SDK 58, TypeScript)  
**Data zajęć:** 2026-11-29  
**Repozytorium:** https://github.com/Kapek2534/Budowa-aplikacji-mobilnych-z-u-yciem-technologii-frontendowych-Kacper-Sz  
**Commit / tag odpowiadający oddaniu:** tag `lab-03`

> Wypełnij na podstawie własnych działań. Odpowiedzi powinny zawierać dowody (pliki, commity, PR, wyniki uruchomienia), nie same deklaracje.

## Zasady opracowania

1. Odpowiedz samodzielnie, korzystając z materiałów udostępnionych na Moodle oraz dodatkowych źródeł technicznych (np. oficjalnej dokumentacji).
2. Nie ograniczaj odpowiedzi do definicji. Wyjaśniaj własnymi słowami, uzasadniaj wnioski i podawaj przykłady.
3. W zadaniach odnoszących się do projektu użyj **własnego, przydzielonego tematu aplikacji**.
4. Podaj źródła wykorzystane do opracowania odpowiedzi. Sam link bez wskazania, do czego został wykorzystany, nie wystarcza.

## T1. Analiza zmian w architekturze interfejsu

**Odpowiedź:**

**Problem:** po edycji tankowania trzeba odświeżyć kilka miejsc naraz: wiersz na liście, szczegóły, spalanie odcinka i podsumowanie pojazdu.

**Ręcznie (imperatywnie)** kod musiałby po zapisie odnaleźć każdy z tych elementów i zmienić jego treść, a przy zmianie daty jeszcze przenieść wiersz na liście. Pominięcie jednego miejsca oznacza nieaktualne dane na ekranie.

**W React Native (deklaratywnie)** zmienia się tylko stan. Funkcja `runSave` w [`FuelDataContext.tsx`](../FuelTracker/src/state/FuelDataContext.tsx) po udanym zapisie wywołuje `reload()`, która wczytuje dane z SQLite. Wszystkie ekrany korzystające z `useFuelData()` renderują się ponownie, a wartości pochodne liczą się w `useMemo`: `queryRefuels` (lista), `calculateConsumptionSegments` (szczegóły), `summarizeVehicle` (podsumowanie).

**Korzyści:** jedno źródło prawdy, spójne ekrany, brak kodu typu „po edycji zaktualizuj X”. **Koszty:** po każdej zmianie wczytywana jest cała baza i spalanie liczone od nowa - pomijalne przy setkach rekordów, przy tysiącach trzeba by stronicować.

**Dowód w repozytorium:** [`FuelDataContext.tsx`](../FuelTracker/src/state/FuelDataContext.tsx), commit `819f216`, zrzuty [03](screenshots/lab-03/03-m3-edit-form.png) i [04](screenshots/lab-03/04-m3-details-after-edit.png).

## T2. Implementacja Create i Read oraz przepływ danych

- Encja główna: **Tankowanie (`Refuel`), powiązane z Pojazdem (`Vehicle`) relacją N:1.**
- Model danych i identyfikator rekordu: **`id` (UUID v4 z `expo-crypto`), `vehicleId`, `date`, `odometerKm`, `volumeMl`, `costCents`, `isFullTank`, `createdAt` - [types.ts](../FuelTracker/src/domain/types.ts), tabela `refuels` w [database.ts](../FuelTracker/src/data/database.ts).**
- Ścieżka operacji Create: **`refuels/new.tsx` → [`RefuelForm`](../FuelTracker/src/components/RefuelForm.tsx) → `addRefuel` (kontekst) → `createRefuel` ([refuelService.ts](../FuelTracker/src/services/refuelService.ts)) → `validateRefuel` + `checkOdometerOrder` → `refuelRepository.insert` → `reload()`. Formularz wydzielono do `RefuelForm`, wspólnego dla dodawania i edycji.**
- Ścieżka operacji Read: **SQLite → `refuelRepository.findAll()` → stan kontekstu → lista z `queryRefuels` → `/refuels/[id]` (rekord wyszukany po `id`).**
- Jak odróżniasz pustą listę od błędu odczytu? **Kontekst ma `status: loading | ready | error`. Błąd odczytu daje ekran „Nie udało się wczytać danych” z „Spróbuj ponownie”. Pusta lista pojawia się tylko przy `ready`, w trzech wariantach: brak pojazdów, brak tankowań, brak wyników filtrów.**

**Dowody:** commity `e03ccba`, `819f216`; zrzuty [01](screenshots/lab-03/01-m1-list-after-add.png), [11](screenshots/lab-03/11-no-results.png).

## T3. Implementacja Update i Delete

**Odpowiedź:**

1. **Identyfikacja i brak duplikatów:** edycja działa pod adresem `/refuels/edit/[id]`. Serwis `updateRefuel` sprawdza, czy rekord istnieje, i wykonuje `UPDATE ... WHERE id = ?` - nigdy `INSERT`. Przycisk „Zapisz” jest blokowany w trakcie zapisu. Reguła przebiegu pomija edytowany rekord, żeby nie porównywał się sam ze sobą.
2. **Po edycji:** kontekst wczytuje dane ponownie, więc lista, szczegóły i spalanie pokazują nowe wartości (M3: 6,00 → 6,50 l/100 km).
3. **Usuwanie:** tankowanie usuwa się po potwierdzeniu w oknie dialogowym („Anuluj” / „Usuń”). Pojazd zostaje, jego spalanie przelicza się bez usuniętego rekordu. Pojazdu z tankowaniami nie da się usunąć - serwis `deleteVehicle` zwraca komunikat, a `ON DELETE RESTRICT` w SQLite tego broni.
4. **Dlaczego blokada:** historia tankowań to jedyne źródło danych o spalaniu, a aplikacja nie ma kopii zapasowej. Kaskada skasowałaby ją jednym kliknięciem, a SET NULL zostawiłby osierocone rekordy.

**Dowody:** [`refuelService.ts`](../FuelTracker/src/services/refuelService.ts), [`vehicleService.ts`](../FuelTracker/src/services/vehicleService.ts), [`refuels/edit/[id].tsx`](../FuelTracker/src/app/refuels/edit/[id].tsx); commity `8b743a9`, `819f216`; zrzuty [05](screenshots/lab-03/05-m4-delete-confirm.png), [06](screenshots/lab-03/06-m4-after-delete.png), [13](screenshots/lab-03/13-vehicle-delete-blocked.png).

## T4. Walidacja i reguła biznesowa

| Pole / operacja      | Warunek poprawności                                                              | Zachowanie przy błędzie                                            | Lokalizacja implementacji                                                                                          |
| -------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Litry i koszt        | > 0, maks. 3 / 2 miejsca po przecinku                                            | Zapis zablokowany, komunikat pod polem                             | `validateRefuel` ([validation.ts](../FuelTracker/src/domain/validation.ts)), `CHECK` w SQLite                      |
| Przebieg nie maleje  | Między przebiegami wcześniejszych i późniejszych tankowań pojazdu                | „Przebieg nie może maleć - tankowanie z 10.11.2026 ma 121 100 km.” | `checkOdometerOrder`, `validateRefuelWithRules` ([refuelService.ts](../FuelTracker/src/services/refuelService.ts)) |
| Data, licznik, nazwa | Poprawna data nie z przyszłości; licznik całkowity 0 - 2 000 000; niepusta nazwa | Komunikat pod polem                                                | `validateRefuel`, `validateVehicle`                                                                                |
| Usunięcie pojazdu    | Brak tankowań                                                                    | Blokada z liczbą tankowań                                          | `deleteVehicle` ([vehicleService.ts](../FuelTracker/src/services/vehicleService.ts)), `ON DELETE RESTRICT`         |

**Dlaczego sama blokada przycisku w UI nie wystarcza?** Ten sam zapis może przyjść z innego ekranu albo z dwukrotnego dotknięcia. Reguły przebiegu nie da się sprawdzić w samym UI, bo wymaga odczytu innych tankowań z bazy. Dlatego walidacja jest w domenie i serwisach, a ograniczenia SQLite chronią dane nawet przy błędzie w kodzie.

## T5. Stan aplikacji, trwałość i obsługa błędów

- Wskaż przykład stanu tymczasowego i stanu trwałego: **Tymczasowy: tekst w polach `RefuelForm`, błędy walidacji, kryteria filtrów na liście. Trwały: pojazdy i tankowania w SQLite (`fueltracker.db`).**
- Jak dane są odczytywane po ponownym uruchomieniu aplikacji? **`SQLiteProvider` otwiera bazę i uruchamia `migrateDb`, która nie narusza istniejących danych. Potem `FuelDataProvider` wywołuje `reload()`. Spalanie nie jest zapisywane, tylko liczone z wczytanych danych.**
- Jak obsługujesz stany: pusto, ładowanie, błąd, sukces? **Ładowanie: wskaźnik i zablokowane przyciski. Pusto: komunikat z następnym krokiem. Błąd: komunikaty pod polami, baner albo ekran z „Spróbuj ponownie”. Sukces: zielony baner, który znika po 3 s.**
- Co stanie się, gdy zapis do magazynu danych się nie powiedzie? **`runSave` przechwytuje wyjątek i pokazuje „Nie udało się zapisać danych. Spróbuj ponownie.”. Formularz zostaje z danymi, a stan w pamięci się nie zmienia.**

**Dowody:** [`FuelDataContext.tsx`](../FuelTracker/src/state/FuelDataContext.tsx), [`database.ts`](../FuelTracker/src/data/database.ts); zrzut [07](screenshots/lab-03/07-m5-after-restart.png).

## T6. Weryfikacja manualna i refleksja

Emulator Androida Pixel_8, Expo Go, czysta baza z fikcyjnymi danymi: Skoda Octavia (4 tankowania, w tym 1 częściowe) i Toyota Yaris (1 tankowanie).

| ID  | Scenariusz i dane testowe                     | Oczekiwany rezultat                  | Faktyczny rezultat                                 | PASS/FAIL | Dowód                                                                                                                       |
| --- | --------------------------------------------- | ------------------------------------ | -------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| M1  | Toyota, 2026-11-15, 45000 km, 35,50 l, 230 zł | Rekord na liście, komunikat          | Rekord na górze listy, „Zapisano tankowanie.”      | PASS      | [01](screenshots/lab-03/01-m1-list-after-add.png)                                                                           |
| M2  | Bez pojazdu i licznika, litry 0, koszt 12,345 | Zapis zablokowany                    | 4 komunikaty pod polami                            | PASS      | [02](screenshots/lab-03/02-m2-validation.png)                                                                               |
| M3  | Edycja: litry 30 → 32,50, koszt 186 → 201,50  | Nowe wartości, brak duplikatu        | Zaktualizowane, spalanie 6,00 → 6,50               | PASS      | [03](screenshots/lab-03/03-m3-edit-form.png), [04](screenshots/lab-03/04-m3-details-after-edit.png)                         |
| M4  | Usunięcie tankowania: „Anuluj”, potem „Usuń”  | Rekord zostaje, potem znika          | Zgodnie z oczekiwaniem, „Wyniki: 4”                | PASS      | [05](screenshots/lab-03/05-m4-delete-confirm.png), [06](screenshots/lab-03/06-m4-after-delete.png)                          |
| M5  | Wymuszone zamknięcie i ponowne uruchomienie   | Zmiany zachowane                     | Edycje, usunięcie i nowa nazwa pojazdu zachowane   | PASS      | [07](screenshots/lab-03/07-m5-after-restart.png)                                                                            |
| M6  | Przebieg 120 900 km po 121 100 km             | Zapis zablokowany                    | „Przebieg nie może maleć…”                         | PASS      | [08](screenshots/lab-03/08-m6-odometer-rule.png)                                                                            |
| M7  | Podsumowanie Skody                            | 7,50 i 6,00, średnio 6,82 l/100 km   | Zgodne                                             | PASS      | [12](screenshots/lab-03/12-vehicle-summary.png)                                                                             |
| M8  | Usunięcie pojazdu z tankowaniami              | Blokada z komunikatem                | „…ma 4 tankowania. Najpierw usuń jego tankowania.” | PASS      | [13](screenshots/lab-03/13-vehicle-delete-blocked.png)                                                                      |
| M9  | Wyszukiwanie „toyota”, filtry, fraza „audi”   | 1 wynik, filtrowanie, „Brak wyników” | Zgodne                                             | PASS      | [09](screenshots/lab-03/09-search.png), [10](screenshots/lab-03/10-filters.png), [11](screenshots/lab-03/11-no-results.png) |

**Błędy wykryte w testach:** po zmianie nazwy pojazdu pozostawał stary komunikat blokady usunięcia ([16](screenshots/lab-03/16-bug-stale-delete-message.png)), a w szczegółach długie etykiety łamały się błędnie ([17](screenshots/lab-03/17-bug-detail-layout.png)). Pierwszy błąd naprawia czyszczenie komunikatu przy przejściu do edycji, drugi wariant `stacked` w `DetailRow`. Po poprawce oba scenariusze przechodzą.

**Najtrudniejszy problem i sposób jego rozwiązania:** Najtrudniejsze było poprawne liczenie spalania przy tankowaniach częściowych i edycji rekordów ze środka historii. Liczenie dla każdej pary tankowań daje błędne wyniki, bo po tankowaniu częściowym bak nie jest pełny. Funkcja `calculateConsumptionSegments` dzieli więc historię na odcinki tylko między tankowaniami do pełna i dolicza litry z tankowań częściowych pomiędzy nimi. Wynik nie jest zapisywany, tylko liczony z aktualnych danych, więc każda edycja lub usunięcie automatycznie daje poprawne spalanie.

## Podsumowanie i samoocena

- Zaimplementowane funkcjonalności: **pełny CRUD tankowań, CRU i usuwanie pojazdów z blokadą, walidacja i reguła przebiegu, obliczanie spalania z podsumowaniem pojazdu, wyszukiwanie, filtry i sortowanie, trwały zapis w SQLite.**
- Znane ograniczenia / błędy: **data wpisywana tekstem; filtry nie są zapamiętywane; brak testów automatycznych.**
- Co pozostaje do laboratorium 4: **testy automatyczne, `docs/testing.md` i `docs/security.md`.**

### Kryteria zaliczenia

- Pełny CRUD głównej encji i zapis trwały; aplikacja uruchamia się i działa.
- Co najmniej jedna reguła biznesowa zgodna z przydzieloną specyfikacją.
- Obsługa błędów i czytelne stany interfejsu.
- Uzupełnione odpowiedzi oraz dowody możliwe do zweryfikowania w repozytorium.
- Wyniki testów odzwierciedlają rzeczywiste działanie; wykryte błędy nie są ukrywane.

## Użycie narzędzi AI (jeżeli dotyczy)

**Narzędzie i zakres wsparcia:** Claude Code - poprawki oraz poprawa błędów CRUD, obliczanie spalania, testy na emulatorze. Szczegóły: [docs/ai-usage.md](../docs/ai-usage.md).
**Jak zweryfikowano wynik:** `tsc --noEmit`, `expo-doctor` 20/20, ręczne przeliczenie spalania, testy M1 - M9 ze zrzutami.  
**Elementy wykonane samodzielnie:** Zaplanowanie zakresu prac na podstawie karty MOB-025. Implementacja komponentów, funkcji. Wymyślenie i stworzenie wszystkich załozeń i weryfikacja zmian na każdym etapie, praca z Gitem (gałąź, commity, Pull Request, tag lab-03), samodzielne uruchomienie aplikacji i weryfikacja scenariuszy CRUD, ręczne sprawdzenie obliczeń spalania, napisanie sprawozdań oraz weryfikacja źródeł.

**Warunki formalne:** sprawozdanie w Markdown, czytelne odnośniki do działającego kodu i diagramów, zrzuty ekranu renderujące się w repozytorium, identyfikacja autora i projektu. Oceniana jest zarówno implementacja, jak i zdolność wyjaśnienia własnych decyzji. Brak dowodów wykonania może ograniczyć liczbę punktów.
