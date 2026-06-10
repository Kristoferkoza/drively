# Backlog systemu płatności - frontend

Ten dokument jest frontendową listą rzeczy do zrobienia dla centralnego systemu płatności. Backendowy backlog opisuje modele, prowizje, uprawnienia i subskrypcje. Ten dokument skupia się na UX, integracji API i miejscach, w których użytkownik zobaczy darmowe limity, paywall albo zakup.

## Legenda

- `✅ Zrobione` - funkcja ma pierwszy działający wariant zgodny z obecnym etapem projektu.
- `🟡 Częściowo` - istnieje już fragment UI, API helper albo dokumentacji, ale nie spełnia jeszcze docelowego wymagania.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia.

---

## Stan po pierwszej implementacji technicznej

Pierwszy etap wdrożył provider-neutral route handler checkoutu, typy i helpery API płatności, stronę statusu płatności, kartę planów teorii, blokady płatnych trybów teorii oraz zakup materiałów w szczegółach i porównywarce Strefy kierowcy. Drugi etap dodał zakładkę `/profil/platnosci`, listę historii płatności, listę aktywnych dostępów, listę subskrypcji i mockowe anulowanie odnowienia. Kolejny etap rozszerzył panel finansów szkoły o agregat konta sprzedającego, kwotę dostępną do wypłaty i ostatnią wypłatę demo. Następny etap dodał stronę `/szkoly/[uuid]/rozliczenia`, listę providerowych rozliczeń i listę transakcji. Kolejny etap dodał pełniejszą stronę `/teoria/plany`, stronę `/premium` i wspólny przycisk checkoutu. Poprzedni etap dodał automatyczne odświeżanie strony `/platnosci/[sessionUuid]` dla statusów oczekujących, żeby UI mógł pokazać wynik asynchronicznego demo-webhooka bez ręcznego reloadu. Aktualny etap pokazuje opłatę operatora i kwotę po koszcie operatora na stronie statusu płatności, w historii profilu oraz w panelu finansów i rozliczeń szkoły. Wcześniejsze etapy dodały status ostatniej transakcji operatora, status zamówienia, pozycje zamówienia, politykę prowizji, zwroty i klucze idempotencji. Do kolejnych etapów zostają faktury, samoobsługowe reklamacje, panel autora oraz synchronizacja realnych settlementów operatora.

## 1. Założenia UX

### ✅ 1. Provider-neutral checkout

Aktualny checkout kursu jest provider-neutral i nie pokazuje wyboru operatora. Do domknięcia zostaje wydzielenie wspólnego checkoutu używanego przez kursy, subskrypcje teorii, premium i płatne materiały.

### 🟡 2. Jeden wzorzec płatnego dostępu

Wprowadzić wspólny sposób prezentacji płatnych funkcji:

- informacja, co jest darmowe,
- informacja, co wymaga subskrypcji,
- jasna cena i okres,
- CTA do wyboru planu,
- status aktywnej subskrypcji,
- link do historii płatności.

### ✅ 3. Backend jako źródło decyzji o dostępie

Frontend może ukrywać lub wygaszać elementy UI, ale decyzja o tym, czy użytkownik ma dostęp, musi pochodzić z backendu. Komponenty powinny czytać pola typu `hasAccess`, `requiresPayment`, `requiredEntitlement`, `remainingFreeAttempts`, `nextFreeAttemptAt`.

---

## 2. Wspólne komponenty i routing

### 🟡 4. Trasy płatności

Dodać spójne route builders dla:

- wyboru planu teorii,
- wyboru premium,
- checkoutu produktu,
- sukcesu płatności,
- błędu/anulowania płatności,
- historii płatności użytkownika,
- zarządzania subskrypcją.

### 🟡 5. Wspólny checkout

`PaymentCheckoutButton` obsługuje już plany i materiały, przekazuje `idempotencyKey` dla pojedynczej próby kliknięcia oraz wysyła zaakceptowane zgody wymagane przez backend dla subskrypcji i materiałów cyfrowych. Nadal trzeba wydzielić pełny checkout podobny do obecnego `CourseCheckout`, ale niezależny od kursów. Powinien obsłużyć:

- produkt jednorazowy,
- subskrypcję,
- koszyk z pozycjami,
- cenę promocyjną,
- dane sprzedającego,
- regulaminy,
- przekierowanie do operatora albo mockowy sukces.

### ✅ 6. Komponenty planów

Dodano pierwszy wariant porównania planów na `/teoria/plany`, karty planów i stronę `/premium` z materiałami premium. Do dopracowania zostają jeszcze drobniejsze komponenty typu `BillingPeriodBadge` oraz szersze wykorzystanie ich poza tymi stronami. Stosować tylko `font-normal` i `font-bold`.

### 🟡 7. Komponenty paywalla

Dodać:

- `PaywallCard`,
- `FeatureLockBadge`,
- `EntitlementGate`,
- `UpgradeCTA`,
- `FreeLimitNotice`.

Komponenty powinny przyjmować dane z API, a nie same wyliczać uprawnienia.

---

## 3. Nauka teorii - darmowe i płatne funkcje

### ✅ 8. Darmowy limit egzaminu próbnego

Darmowy użytkownik może wykonać jedno podejście do egzaminu próbnego dziennie. Na stronie `/teoria` i `/teoria/egzamin-probny` pokazać:

- ile podejść zostało dzisiaj,
- kiedy limit się odnowi,
- że aktywna sesja nie zużywa kolejnego podejścia,
- CTA do subskrypcji, gdy limit jest wyczerpany.

### ✅ 9. Strona wyboru planu teorii

Dodać stronę z planami:

- 14 dni,
- 1 miesiąc,
- 3 miesiące,
- 1 rok,
- premium.

Tabela powinna porównywać dostęp do egzaminów, błędów, kategorii, historii, statystyk, planu nauki i materiałów premium.

### 🟡 10. Płatne funkcje teorii

Za subskrypcją ukryć albo ograniczyć:

- nielimitowane egzaminy próbne,
- `Twoje błędy`,
- pełną historię egzaminów,
- szczegółowe statystyki kategorii,
- plan nauki,
- rekomendacje po błędach,
- raport postępów.

### ⬜ 11. Darmowe funkcje teorii

Darmowe powinny pozostać:

- dashboard teorii,
- jedno podejście do egzaminu próbnego dziennie,
- ograniczona szybka powtórka,
- podgląd kategorii,
- przykładowe pytania,
- podstawowy wynik ostatnich podejść.

### 🟡 12. Status subskrypcji w teorii

Na dashboardzie teorii pokazać małą kartę statusu:

- plan aktywny,
- dostęp do kiedy,
- anulowanie odnowienia,
- brak aktywnego planu,
- wygasający dostęp.

---

## 4. Premium Drively

### ✅ 13. Strona premium

Dodano dedykowaną stronę `/premium`, która pokazuje różnicę między teorią, Premium i pojedynczym zakupem materiału. Widok korzysta z centralnych produktów płatniczych oraz przykładowych materiałów premium ze Strefy kierowcy.

### ✅ 14. Materiały dostępne w premium

Na kartach materiałów pokazywać oznaczenia:

- `Kup pojedynczo`,
- `Dostępne w premium`,
- `Masz dostęp`,
- `Dostęp wygasł`.

### ⬜ 15. Biblioteka premium

Dodać widok listujący materiały dostępne w premium, z filtrami po typie materiału, temacie, poziomie i czasie przerobienia.

---

## 5. Płatne materiały w Strefie kierowcy

### ✅ 16. Porównywarka materiałów

Porównywarka pokazuje płatne i freemium materiały, ceny i linki CTA. Do domknięcia zostaje podpięcie platformowego checkoutu i statusu dostępu użytkownika.

### ✅ 17. Szczegóły płatnego materiału

Na szczegółach materiału pokazywać preview, cenę, autora, status weryfikacji, warunki dostępu i CTA:

- kup materiał,
- wykup premium,
- otwórz materiał, jeśli użytkownik ma dostęp.

### ⬜ 18. Paywall treści materiału

Pełna treść, pliki, wideo i zadania praktyczne powinny być ukryte za uprawnieniem. Podgląd powinien pozostać indeksowalny/użyteczny dla użytkownika.

### ⬜ 19. Subskrypcje autorów albo szkół

Przygotować UI pod miesięczny dostęp do biblioteki konkretnego autora lub szkoły. Nie mieszać tego z premium Drively, bo premium jest pakietem platformowym.

---

## 6. Zapis na kurs

### 🟡 20. Obecny checkout kursu

Checkout kursu działa jako mock płatności i zapisuje kursanta po sukcesie. Do domknięcia zostaje przejście na wspólny checkout i obsługa statusów `pending`, `cancelled`, `expired`, `failed`, `paid`.

### 🟡 21. Checkout pending/redirect

Realny operator może wymagać przekierowania albo potwierdzenia. UI obsługuje już statusy `PENDING`, `REQUIRES_ACTION`, `CANCELLED` i `EXPIRED` na centralnej stronie płatności oraz automatycznie odświeża widok dla statusów oczekujących. Do dopięcia zostaje realny redirect operatora, obsługa client secret/operator action i flow rezerwacji miejsca dla zapisów na kurs.

### ✅ 22. Prowizja i wypłaty w panelu szkoły

Panel finansów szkoły pokazuje kwotę brutto od kursanta, prowizję Drively, opłatę operatora, kwotę należną szkole, providerowe rozliczenia, kwotę oczekującą po stronie operatora i ostatni payout operatora. Osobna strona rozliczeń pokazuje historię providerowych payoutów, transakcje oraz kwotę po koszcie operatora. Do wdrożenia zostają synchronizacja realnych settlementów i korekty po zwrotach.

### ⬜ 23. Komunikaty po zapisie

Ekran sukcesu powinien rozróżniać płatność opłaconą, oczekującą i wymagającą działania. Nie zakładać, że każdy powrót z checkoutu oznacza sukces.

---

## 7. Konto użytkownika

### ✅ 24. Historia płatności

Dodać widok historii płatności z filtrem statusów i typów produktów:

- kurs,
- teoria,
- premium,
- materiał,
- promocja.

### ✅ 25. Aktywne dostępy

Dodać listę aktywnych dostępów użytkownika: materiały, teoria, premium, pakiety autorów. Pokazać datę końca albo informację o dostępie bezterminowym.

### ✅ 26. Zarządzanie subskrypcją

Użytkownik widzi plan, bieżący okres i może anulować automatyczne odnowienie. UI pokazuje, że dostęp pozostaje aktywny do końca opłaconego okresu i że zwykłe anulowanie nie tworzy automatycznego zwrotu. Automatyczne odnowienia i komunikaty po nieudanym odnowieniu zostają do realnego operatora.

### 🟡 27. Zwroty i reklamacje

Strona statusu płatności pokazuje już zwróconą kwotę, listę zwrotów oraz zaakceptowane zgody checkoutu zwrócone przez backend. Do wdrożenia zostaje samoobsługowy formularz reklamacji oraz docelowe komunikaty polityki zwrotów, nadal bez kodowania logiki prawnej po stronie komponentu.

---

## 8. Panel szkoły, autorzy i partnerzy

### 🟡 28. Widok prowizji i wypłat

Szkoły widzą prowizje, opłaty operatora, kwoty netto, providerowe payouty, saldo oczekujące po stronie operatora, historię rozliczeń i transakcje dla zapisów na kurs. Autorzy i izolowany widok wszystkich sprzedaży sprzedającego poza szkołą pozostają kolejnymi etapami.

### ⬜ 29. Produkty autora

Autor/szkoła powinni móc zobaczyć materiały powiązane z produktami płatniczymi: cena, status aktywności, liczba zakupów, przychód, prowizja.

### ⬜ 30. Płatne wyróżnienia

Przygotować UI pod zakup wyróżnienia szkoły, kursu, materiału albo oferty pracy. Na początku może korzystać z mockowego checkoutu.

---

## 9. Obsługa błędów i stany graniczne

### 🟡 31. Błędy płatności

Dodać spójne komunikaty dla:

- odrzuconej płatności,
- przerwanego checkoutu,
- wygasłej sesji,
- nieznanego zamówienia,
- braku dostępu mimo opłacenia,
- nieudanego odnowienia subskrypcji.

Centralna strona `/platnosci/[sessionUuid]` pokazuje już komunikaty dla odrzucenia, anulowania, wygaśnięcia i statusu wymagającego działania oraz politykę prowizji i opłaty operatora zwróconą przez backend. Tworzenie checkoutu przekazuje idempotency key, więc przypadkowe ponowienie tej samej próby nie powinno zdublować sesji. Odnowienia subskrypcji i brak dostępu mimo opłacenia pozostają kolejnymi etapami.

### ✅ 32. Odświeżanie statusu

Po powrocie z checkoutu frontend pobiera aktualny status checkoutu i zamówienia z backendu, zamiast ufać samym parametrom URL. Strona statusu płatności pokazuje też pierwsze pozycje zamówienia i automatycznie odświeża widok dla statusów `PENDING` oraz `REQUIRES_ACTION`.

### ⬜ 33. Dostęp po opłaceniu

Po sukcesie płatności od razu odświeżyć dane użytkownika albo rewalidować trasy, żeby przycisk `Kup` zmienił się w `Otwórz` bez ręcznego przeładowania.

---

## 10. Testy i dokumentacja

### ✅ 34. Testy route builderów

Dodać testy nowych tras płatności i planów.

### ⬜ 35. Testy akcji checkoutu

Dodać testy server actions i route handlera dla sukcesu, porażki, statusu oczekującego, idempotency key, wymaganych zgód checkoutu i błędów walidacji.

### ⬜ 36. Testy paywalla teorii

Dodać testy komponentów i helperów dla darmowego limitu, aktywnej subskrypcji, wygasłego dostępu i premium.

### ⬜ 37. Story/demo states

W seedzie i UI przygotować stany demonstracyjne:

- użytkownik bez planu,
- użytkownik z planem 14-dniowym,
- użytkownik premium,
- użytkownik z wygasłą subskrypcją,
- autor z płatnymi materiałami,
- szkoła z prowizjami i wypłatami.

Panel finansów szkoły ma już stan demonstracyjny providerowych rozliczeń z backendowego seeda.

### 🟡 38. Aktualizowanie dokumentacji

Przy każdej zmianie płatności aktualizować `docs/payments.md`, ten backlog i dokumentację modułu, który został podpięty pod płatności, np. `docs/theory-learning.md` albo `docs/driver-zone.md`.
