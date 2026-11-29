# Laboratorium 3 — sprawozdanie teoretyczne

**Imię i nazwisko:** Kacper Szczyrba  
**Grupa:** PR_INF_NW_7  
**Data:** 2026-11-29

## T1. Ewolucja technologii frontendowych

| Zmiana / okres                                                                                               | Problem wcześniejszego podejścia                                                    | Co się poprawiło?                                                       | Jaki nowy problem powstał?                                                    |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Strony renderowane na serwerze → AJAX i SPA (ok. 2005 - 2015)                                                | Każda akcja przeładowywała całą stronę, stan formularza ginął                       | Aktualizacja tylko zmienionej części strony, płynny interfejs           | Dużo JS po stronie klienta, ręczne synchronizowanie DOM z danymi              |
| Imperatywny DOM (jQuery) → deklaratywne komponenty (React 2013+, SwiftUI, Compose, Flutter)                  | Programista sam pamiętał, co zmienić po każdej zmianie danych - częste niespójności | UI jako funkcja stanu, komponenty wielokrotnego użytku, przewidywalność | Trzeba projektować przepływ stanu, rozumieć ponowne renderowanie i jego koszt |
| Osobne aplikacje natywne / WebView → frameworki wieloplatformowe z natywnym UI (React Native 2015+, Flutter) | Dwie bazy kodu albo „nienatywny”, wolniejszy UI w WebView                           | Jedna baza kodu, natywne kontrolki, szybki cykl pracy                   | Zależność od frameworka i jego aktualizacji, różnice między platformami       |

**Uzasadnienie:** Największy wpływ na aplikacje CRUD miało przejście na **deklaratywne komponenty**. W FuelTracker jedno tankowanie pojawia się na liście, w szczegółach i w spalaniu pojazdu. Zamiast ręcznie aktualizować każde z tych miejsc, zmieniam stan, a ekrany odświeżają się same. Wysiłek przesunął się z „jak zmienić widok” na „gdzie trzymać dane”.

## T2. Imperatywne i deklaratywne budowanie UI

**Odpowiedź i przykład:**

W podejściu **imperatywnym** programista wydaje widokowi polecenia krok po kroku i odpowiada za każde przejście między stanami. W **deklaratywnym** opisuje, jak UI wygląda dla danego stanu, a framework sam wylicza zmiany. Liczba przypadków do obsłużenia rośnie wtedy z liczbą stanów, a nie z liczbą przejść między nimi.

**Przykład - dodanie tankowania do listy:**

```text
imperatywnie:
  jeśli lista była pusta: ukryj(komunikatPustejListy)
  wiersz = utwórzWiersz(nowe)
  kontenerListy.wstaw(wiersz, miejsceWgDaty(nowe.data))
  licznikWyników.tekst = liczbaWierszy + 1
  podsumowaniePojazdu.spalanie = przelicz(...)
```

```tsx
// deklaratywnie (src/app/index.tsx)
const visible = useMemo(() => queryRefuels(refuels, vehicles, query), [refuels, vehicles, query]);
<FlatList data={visible} ListEmptyComponent={<EmptyState ... />} renderItem={...} />
```

Po zapisie zmienia się tylko stan `refuels`. Lista, licznik, pusty stan i podsumowanie wynikają z niego automatycznie.

**Trudności podejścia deklaratywnego:**

1. **Wydajność** - zmiana stanu może przerenderować wiele komponentów. W FuelTracker obliczenia są opakowane w `useMemo`.
2. **Stan zamiast poleceń** - akcje typu „pokaż komunikat na 3 s” trzeba wyrazić przez stan i efekty. Niewyczyszczony stan dalej się wyświetla: tak powstał błąd z komunikatem blokady, który zostawał po edycji pojazdu.

## T3. Stan, komponenty i przepływ danych

| Funkcjonalność       | Rodzaj stanu                                                                                      | Kto nim zarządza?                                                | Ryzyko niespójności                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Formularz tankowania | Tymczasowy: tekst pól, błędy, `saving`. Współdzielony: pojazdy. Trwały: rekord w SQLite           | `useState` w `RefuelForm`, `FuelDataContext`, `refuelRepository` | Lista z własną kopią danych nie pokazałaby nowego rekordu              |
| Lista ze spalaniem   | Tymczasowy: kryteria filtrów. Współdzielony: tankowania. Pochodny: spalanie, przefiltrowana lista | `useState` w `index.tsx`, kontekst, czyste funkcje w `useMemo`   | Spalanie zapisane osobno nie zaktualizowałoby się po edycji tankowania |

**Uzasadnienie:** ekrany trzymają tylko stan tymczasowy, `FuelDataContext` jest jedynym źródłem danych, serwisy łączą walidację z zapisem, a domena zawiera czyste funkcje (walidacja, spalanie, filtry). **Reguły biznesowe powinny być w domenie i serwisach**, bo korzystają z nich dwa ekrany (dodawanie i edycja), potrzebują danych z bazy i da się je testować bez UI.

**Przykład niespójności:** gdyby szczegóły dostawały kopię rekordu przez nawigację, po edycji nadal pokazywałyby stare litry i stare spalanie. W FuelTracker przez nawigację przekazywane jest tylko `id`, a rekord jest czytany z kontekstu.

## T4. CRUD, walidacja i reguły biznesowe

| Operacja | Scenariusz i warunki                                        | Możliwy błąd                                                             | Jak powinien zareagować system?                                                  |
| -------- | ----------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Create   | Dopisanie zapomnianego tankowania między dwoma istniejącymi | Przebieg poza zakresem sąsiednich tankowań, podwójne dotknięcie „Zapisz” | Zablokować z konkretną przyczyną, zablokować przycisk na czas zapisu             |
| Read     | Podsumowanie pojazdu z jednym tankowaniem do pełna          | Błędne spalanie albo dzielenie przez 0 km                                | Pokazać „Brak danych” z wyjaśnieniem                                             |
| Update   | Edycja tankowania ze środka historii                        | Porównanie przebiegu z samym sobą, duplikat zamiast aktualizacji         | `UPDATE` po `id`, pominięcie edytowanego rekordu w regule, przeliczenie spalania |
| Delete   | Usunięcie pojazdu z historią tankowań                       | Utrata historii albo osierocone rekordy                                  | Zablokować z komunikatem o liczbie tankowań                                      |

**Walidacje i reguła biznesowa:** walidacje techniczne to _format liczby_ (litry > 0, maks. 3 miejsca po przecinku) i _poprawna data_ (istniejący dzień, nie z przyszłości). Reguła biznesowa to _przebieg nie może maleć_ (BR-01). Walidacja techniczna ocenia pojedyncze pole. Reguła biznesowa wynika z dziedziny i porównuje rekordy: „120 900” to poprawna liczba, ale błędny przebieg, jeśli wcześniej było 121 100 km.

**Polityka usuwania:** usunięcie pojazdu z tankowaniami zostawiłoby osierocone rekordy albo (przy kaskadzie) skasowało całą historię. Przyjąłem **RESTRICT** zgodnie z BR-04: serwis blokuje usunięcie z komunikatem, a `ON DELETE RESTRICT` w SQLite to druga linia obrony. Tankowania usuwa się swobodnie po potwierdzeniu.

## T5. Trwałość, błędy i jakość rozwiązania

| Kryterium                   | Rozwiązanie A: AsyncStorage (klucz-wartość)                  | Rozwiązanie B: SQLite (`expo-sqlite`)                     |
| --------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| Obsługa relacji             | Brak, spójność tylko w kodzie                                | Klucz obcy, `ON DELETE RESTRICT`, `CHECK`                 |
| Złożoność implementacji     | Bardzo prosta (`setItem` z JSON)                             | Większa: schemat, migracje, SQL                           |
| Aktualizacja i wyszukiwanie | Zapis całej listy przy każdej zmianie, filtrowanie w pamięci | `UPDATE` / `DELETE` po `id`, `WHERE`, `ORDER BY`, indeksy |
| Ograniczenia                | Słabo skaluje się, brak relacji i walidacji                  | Trzeba znać SQL i pilnować migracji                       |

AsyncStorage wystarczy do prostych ustawień. Do danych z relacją 1:N wybrałem SQLite.

**Test trwałości:**

1. Dodaj pojazd i dwa tankowania, edytuj jedno (25 → 27,50 l), dodaj i usuń trzecie, zmień nazwę pojazdu.
2. Zabij proces aplikacji (`adb shell am force-stop host.exp.exponent`) i uruchom ją ponownie.
3. **Oczekiwane:** 2 tankowania z wartościami po edycji, nowa nazwa pojazdu, usunięty rekord nie wraca.

Test sprawdza też trwałość edycji i usunięcia, nie tylko dodania. Wykonałem go w Lab 3 (M5).

**Obsługa błędów i testowalność:** przy nieudanym zapisie użytkownik widzi „Nie udało się zapisać danych. Spróbuj ponownie.”, a formularz zostaje z danymi. Niepoprawne dane nie trafiają do bazy, a komunikaty pojawiają się pod polami. Gdyby logika była w widokach, spalanie i regułę przebiegu dałoby się sprawdzić tylko przez klikanie w aplikacji z przygotowaną bazą, wolno i niestabilnie. Jako czyste funkcje w `src/domain/` przetestuję je w Lab 4 jednym wywołaniem.

## Źródła i samodzielność opracowania

1. React, _Thinking in React_, https://react.dev/learn/thinking-in-react, dostęp 2026-11-29 - T2, T3.
2. React, _You Might Not Need an Effect_, https://react.dev/learn/you-might-not-need-an-effect, dostęp 2026-11-29 - T2, T3 (wartości pochodne).
3. Expo, _SQLite_, https://docs.expo.dev/versions/latest/sdk/sqlite/, dostęp 2026-11-29 - T5.
4. MDN, _Introduction to the DOM_, https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction, dostęp 2026-11-29 - T1.

**Które stwierdzenie z materiałów źródłowych zweryfikowano w innym źródle i dlaczego?** Że `ON DELETE RESTRICT` sam zablokuje usunięcie pojazdu. Dokumentacja SQLite podaje, że klucze obce są domyślnie wyłączone i trzeba je włączyć `PRAGMA foreign_keys = ON` dla każdego połączenia. W dokumentacji `expo-sqlite` sprawdziłem, że `onInit` działa na połączeniu używanym przez aplikację. Bez tej weryfikacji ochrona w bazie mogłaby nie działać.
