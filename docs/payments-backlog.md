# Backlog systemu płatności - frontend

Ten dokument pokazuje już tylko rzeczy, które nadal wymagają dopracowania po aktualnych etapach centralnego systemu płatności. Zrealizowany zakres jest opisany w `docs/payments.md`, żeby backlog pozostał czytelną listą kolejnych prac.

## Legenda

- `🟡 Częściowo` - istnieje już fragment UI, API helper albo dokumentacji, ale nie spełnia jeszcze docelowego wymagania.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia.

---

## Stan aktualny

Frontend ma już centralny mock checkout, stronę statusu płatności, historię profilu, aktywne dostępy, źródło nadania uprawnień, subskrypcje, zgody checkoutu, idempotency key, status ostatniej transakcji operatora, status zamówienia, pozycje zamówienia, demo-dokumenty sprzedaży, politykę prowizji, opłatę operatora, zwroty, zgłoszenia płatnicze oraz automatyczne odświeżanie statusu dla checkoutów `PENDING` i `REQUIRES_ACTION`. Aktualny etap pokazuje też subskrypcje wygasłe przez backend po końcu opłaconego okresu, ręczne granty/promocje zwrócone przez API, kody promocyjne wpisywane przy checkoutcie, podgląd rabatu i warunków kampanii przed checkoutem, samodzielne kody bonusowe w profilu, historię wykorzystanych kodów, rabaty/bonusy widoczne na stronie statusu płatności, formularz samoobsługowego zgłoszenia przy checkoutcie, anulowanie otwartych zgłoszeń, rozbitą na mniejsze komponenty staffową kolejkę reklamacji z decyzją zespołu obsługi i opcjonalnym zwrotem, płatnicze typy powiadomień `payment_status`, `payment_refund`, `payment_subscription` i `payment_complaint` w skrzynce powiadomień oraz staffowy monitoring operacyjny `/platnosci/operacje`. Widok statusu, profil płatności, formularz zgłoszenia, kolejka reklamacji, akcja decyzji staffu oraz podglądy kodów promocyjnych są już rozbite na mniejsze komponenty, etykiety statusów są podzielone według domen w `src/lib/payments/labels/*` z jawnym barrelem `src/lib/payments/labels.ts`, a schematy płatności są podzielone według domen w `src/lib/payments/schemas/*` z jawnym barrelem `src/lib/payments/schemas.ts`. UI nadal nie wylicza wygaśnięcia, rabatu ani decyzji reklamacyjnej samodzielnie, tylko prezentuje status, flagi i kwoty zwrócone przez API. Publiczne copy podglądu promocji nie pokazuje technicznych pól źródła kampanii.

Do kolejnych etapów zostają głównie: pełny wspólny checkout, realny operator i redirect, rezerwacja miejsca przy kursach, realne PDF-y faktur, panel autora, automatyczne odnowienia i scenariusze `PAST_DUE`, synchronizacja realnych settlementów operatora, powiadomienia zależne od realnych odnowień i payoutów, automatyczne alerty monitoringu oraz testy frontendowych akcji checkoutu.

---

## 1. Wspólny UX płatności

### 🟡 1. Jeden wzorzec płatnego dostępu

Ujednolicić prezentację płatnych funkcji w teorii, Premium, Strefie kierowcy i kursach:

- informacja, co jest darmowe,
- informacja, co wymaga subskrypcji albo jednorazowego zakupu,
- jasna cena i okres,
- CTA do wyboru planu,
- status aktywnej subskrypcji,
- link do historii płatności.

### 🟡 2. Trasy płatności

Dopiąć spójne route builders dla całego flow:

- checkoutu produktu,
- sukcesu płatności,
- błędu/anulowania płatności,
- zarządzania subskrypcją.

Część tras istnieje już dla planów teorii, Premium, historii płatności i strony statusu.

### 🟡 3. Pełny wspólny checkout

`PaymentCheckoutButton` obsługuje już plany i materiały, przekazuje `idempotencyKey` dla pojedynczej próby kliknięcia oraz wysyła zaakceptowane zgody wymagane przez backend dla subskrypcji i materiałów cyfrowych. Jego UI jest rozbity na sekcję zgody, pole kodu promocyjnego i helpery w `src/components/payments/checkout-button/*`, więc pełny checkout powinien korzystać z tych samych zasad copy i payloadu zamiast ponownie implementować zgodę oraz podgląd kodu. Nadal trzeba wydzielić pełny checkout podobny do obecnego `CourseCheckout`, ale niezależny od kursów. Powinien obsłużyć:

- produkt jednorazowy,
- subskrypcję,
- koszyk z pozycjami,
- cenę promocyjną i zachowanie podglądu użytego kodu w całym flow,
- dane sprzedającego,
- regulaminy,
- przekierowanie do operatora albo mockowy sukces.

### 🟡 4. Kody promocyjne w pełnym checkoutcie

Pierwszy wariant pozwala wpisać kod w `PaymentCheckoutButton`, checkoutcie kursu, sprawdzić rabat i warunki kampanii przed utworzeniem checkoutu, samodzielnie zrealizować bonus w profilu oraz zobaczyć historię wykorzystanych kodów. Do dopięcia zostaje docelowy UX pełnego checkoutu:

- zachowanie podglądu kodu jako część pełnej strony checkoutu zamiast małego pola przy przycisku,
- mocniejsze wizualne rozróżnienie rabatu od bonusowego dostępu,
- zachowanie kodu przy powrocie do formularza po błędzie.

### 🟡 5. Drobne komponenty planów i billing period

Rozszerzyć wspólne komponenty używane przez `/teoria/plany`, `/premium` i przyszły checkout:

- `BillingPeriodBadge`,
- wspólna karta planu,
- wspólna tabela porównania funkcji,
- mniejsze elementy statusu bieżącego planu.

Stosować tylko `font-normal` i `font-bold`.

### 🟡 6. Komponenty paywalla

Dodać albo ujednolicić:

- `PaywallCard`,
- `FeatureLockBadge`,
- `EntitlementGate`,
- `UpgradeCTA`,
- `FreeLimitNotice`.

Komponenty powinny przyjmować dane z API, a nie same wyliczać uprawnienia.

---

## 2. Nauka teorii i Premium

### 🟡 7. Płatne funkcje teorii

Za subskrypcją ukryć albo ograniczyć w docelowy, spójny sposób:

- nielimitowane egzaminy próbne,
- `Twoje błędy`,
- pełną historię egzaminów,
- szczegółowe statystyki kategorii,
- plan nauki,
- rekomendacje po błędach,
- raport postępów.

### ⬜ 8. Darmowe funkcje teorii

Doprecyzować i utrzymać darmowy zakres:

- dashboard teorii,
- jedno podejście do egzaminu próbnego dziennie,
- ograniczona szybka powtórka,
- podgląd kategorii,
- przykładowe pytania,
- podstawowy wynik ostatnich podejść.

### 🟡 9. Status subskrypcji w teorii

Na dashboardzie teorii pokazać małą kartę statusu:

- plan aktywny,
- dostęp do kiedy,
- anulowanie odnowienia,
- brak aktywnego planu,
- wygasający dostęp.

### ⬜ 10. Biblioteka Premium

Dodać widok listujący materiały dostępne w Premium, z filtrami po typie materiału, temacie, poziomie i czasie przerobienia.

---

## 3. Płatne materiały w Strefie kierowcy

### 🟡 11. Podpięcie statusu dostępu w porównywarce materiałów

Porównywarka pokazuje płatne i freemium materiały, ceny i linki CTA. Do domknięcia zostaje pełne podpięcie platformowego checkoutu oraz statusu dostępu użytkownika w każdym stanie listy.

### ⬜ 12. Paywall treści materiału

Pełna treść, pliki, wideo i zadania praktyczne powinny być ukryte za uprawnieniem. Podgląd powinien pozostać indeksowalny i użyteczny dla użytkownika.

### ⬜ 13. Subskrypcje autorów albo szkół

Przygotować UI pod miesięczny dostęp do biblioteki konkretnego autora lub szkoły. Nie mieszać tego z Premium Drively, bo Premium jest pakietem platformowym.

---

## 4. Zapis na kurs

### 🟡 14. Wspólny checkout kursu

Checkout kursu działa jako mock płatności i zapisuje kursanta po sukcesie. Do domknięcia zostaje przejście na wspólny checkout oraz obsługa rezerwacji miejsca przy statusach `pending`, `requires_action`, `cancelled`, `expired`, `failed` i `paid`.

### 🟡 15. Checkout pending/redirect

Realny operator może wymagać przekierowania albo potwierdzenia. UI obsługuje już statusy `PENDING`, `REQUIRES_ACTION`, `CANCELLED` i `EXPIRED` na centralnej stronie płatności, automatycznie odświeża widok dla statusów oczekujących oraz komunikuje, że backend może wygasić sesję po `expiresAt`. Do dopięcia zostaje realny redirect operatora, obsługa client secret/operator action i flow rezerwacji miejsca dla zapisów na kurs.

### ⬜ 16. Komunikaty po zapisie na kurs

Ekran sukcesu zapisu powinien rozróżniać płatność opłaconą, oczekującą i wymagającą działania. Nie zakładać, że każdy powrót z checkoutu oznacza sukces.

---

## 5. Profil, reklamacje i dostęp po płatności

### 🟡 17. Zwroty, reklamacje i monitoring staffu

Strona statusu płatności pokazuje już zwróconą kwotę, listę zwrotów, zaakceptowane zgody checkoutu, demo-dokumenty sprzedaży oraz zgłoszenia płatnicze zwrócone przez backend. Użytkownik może utworzyć samoobsługowe zgłoszenie albo prośbę o zwrot przez route handler frontendu, zobaczyć status decyzji zespołu obsługi, powiązany zwrot i anulować otwarte zgłoszenie, gdy backend zwróci `canBeCancelledByUser=true`. Formularz zgłoszenia jest podzielony na małe sekcje pól i helpery walidacji kwoty. Staff ma stronę `/platnosci/reklamacje`, która jest bramkowana przez backendowy endpoint administracyjny, zapisuje decyzję zespołu obsługi i może uruchomić backendowe utworzenie zwrotu dla zaakceptowanej prośby o zwrot. Sama akcja decyzji staffu jest podzielona na pola decyzji, kwotę zwrotu, przełącznik zwrotu i helpery walidacji. Staff ma też `/platnosci/operacje` z agregatem problemów płatniczych zwróconym przez backend. Skrzynka powiadomień obsługuje już typy `payment_status`, `payment_refund`, `payment_subscription` i `payment_complaint`, więc backendowe statusy płatności, zwroty, przypomnienia subskrypcji, potwierdzenia reklamacyjne i decyzje zespołu obsługi prowadzą użytkownika do właściwej płatności, profilu płatności albo staff do kolejki. Do wdrożenia zostają docelowe komunikaty polityki zwrotów, powiadomienia zależne od realnych odnowień i payoutów oraz automatyczne alerty monitoringu, nadal bez kodowania logiki prawnej po stronie komponentu.

### ⬜ 18. Dostęp po opłaceniu

Po sukcesie płatności od razu odświeżyć dane użytkownika albo rewalidować trasy, żeby przycisk `Kup` zmienił się w `Otwórz` bez ręcznego przeładowania.

### ⬜ 19. Nieudane odnowienia subskrypcji

Dodać UI dla automatycznych odnowień i nieudanych prób pobrania płatności po podpięciu realnego operatora.

---

## 6. Panel szkoły, autorzy i partnerzy

### 🟡 20. Synchronizacja realnych settlementów operatora

Szkoły widzą prowizje, opłaty operatora, kwoty netto, providerowe payouty, saldo oczekujące po stronie operatora, historię rozliczeń i transakcje dla zapisów na kurs. Do wdrożenia zostaje synchronizacja realnych settlementów i korekt operatora.

### ⬜ 21. Produkty autora

Autor/szkoła powinni móc zobaczyć materiały powiązane z produktami płatniczymi: cena, status aktywności, liczba zakupów, przychód, prowizja.

### ⬜ 22. Płatne wyróżnienia

Przygotować UI pod zakup wyróżnienia szkoły, kursu, materiału albo oferty pracy. Na początku może korzystać z mockowego checkoutu.

---

## 7. Obsługa błędów i stany graniczne

### 🟡 23. Błędy płatności i monitoring operacyjny

Dodać albo doprecyzować spójne komunikaty dla:

- nieznanego zamówienia,
- braku dostępu mimo opłacenia,
- nieudanego odnowienia subskrypcji.

Centralna strona `/platnosci/[sessionUuid]` pokazuje już komunikaty dla odrzucenia, anulowania, wygaśnięcia i statusu wymagającego działania oraz politykę prowizji i opłaty operatora zwróconą przez backend. Tworzenie checkoutu przekazuje idempotency key, więc przypadkowe ponowienie tej samej próby nie powinno zdublować sesji. Staffowa strona `/platnosci/operacje` pokazuje pierwszy agregat problemów operacyjnych, ale nie ma jeszcze automatycznych alertów ani drill-down list poza linkami do reklamacji i Django Admin.

---

## 8. Testy i dokumentacja

### ⬜ 24. Testy akcji checkoutu

Dodać testy server actions i route handlera dla sukcesu, porażki, statusu oczekującego, idempotency key, wymaganych zgód checkoutu i błędów walidacji.

### ⬜ 25. Testy paywalla teorii

Dodać testy komponentów i helperów dla darmowego limitu, aktywnej subskrypcji, wygasłego dostępu i Premium.

### ⬜ 26. Story/demo states

W seedzie i UI przygotować stany demonstracyjne:

- użytkownik bez planu,
- użytkownik z planem 14-dniowym,
- użytkownik Premium,
- użytkownik z wygasłą subskrypcją,
- użytkownik z ręcznym grantem promocyjnym,
- użytkownik realizujący samodzielny kod `PREMIUM3`,
- checkout z kodem rabatowym `THEORY20`,
- zakup kursu z kodem bonusowym `KURS-TEORIA7`,
- autor z płatnymi materiałami,
- szkoła z prowizjami, opłatami operatora i payoutami,
- checkout z przykładowym zgłoszeniem płatniczym,
- reklamacja zwrotowa z powiązanym zwrotem widoczna dla zespołu obsługi.

Panel finansów szkoły ma już stan demonstracyjny providerowych rozliczeń z backendowego seeda, a profil potrafi pokazać źródło ręcznie nadanego dostępu oraz samodzielnie zrealizowany kod bonusowy.

### 🟡 27. Aktualizowanie dokumentacji

Przy każdej zmianie płatności aktualizować `docs/payments.md`, ten backlog i dokumentację modułu, który został podpięty pod płatności, np. `docs/theory-learning.md` albo `docs/driver-zone.md`.

- [x] Rozbić checkout kursu na cienki shell formularza oraz hooki dla wyboru instruktora/dodatków, podglądu kodu promocyjnego i submitu zapisu na kurs.
