# Backlog systemu płatności

Ten dokument pokazuje już tylko rzeczy, które nadal wymagają dopracowania po aktualnych etapach centralnego systemu płatności. Zrealizowany zakres jest opisany w `docs/payments.md`, żeby backlog pozostał czytelną listą kolejnych prac.

## Legenda

- `🟡 Częściowo` - istnieje już fragment modelu, API albo dokumentacji, ale nie spełnia jeszcze docelowego wymagania.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia.

---

## Stan aktualny

Pierwszy etap wdrożył centralną aplikację `apps/payments`, katalog produktów i cen, mock checkout, uprawnienia, snapshot prowizji, API produktów/checkoutów/uprawnień oraz integracje z zapisem na kurs, teorią i płatnymi materiałami Strefy kierowcy. Drugi etap dodał `PaymentSubscription`, listę historii płatności, listę subskrypcji i mockowe anulowanie odnowienia przy końcu okresu. Trzeci etap pokazuje w panelu finansów szkoły kwotę brutto, prowizję Drively i kwotę netto do wypłaty z centralnych sesji checkoutu. Czwarty etap dodaje `PaymentSellerAccount`, `PaymentPayout`, przypisywanie checkoutów kursów i materiałów do kont sprzedających oraz agregat rozliczeń szkoły. Piąty etap dodaje osobny widok rozliczeń szkoły, listę providerowych rozliczeń i listę transakcji. Model został skorygowany tak, aby Drively nie przechowywało pieniędzy szkół jazdy i nie przyjmowało wniosków o wypłatę z Drively. Kolejny etap dodał idempotencję tworzenia checkoutu oraz pierwszy `PaymentProviderEvent` jako lokalny audit trail pod przyszłe webhooki. Następny etap wprowadził `PaymentCommissionPolicy`, domyślne polityki prowizji dla kursów, materiałów, teorii i premium oraz snapshot wybranej polityki na checkoutcie. Kolejny etap dodał `PaymentOrder` i `PaymentOrderLine` jako pierwszą warstwę zamówienia pod checkoutem. Następny etap dodał `PaymentRefund`, providerowe zdarzenia zwrotów, korektę statusu zamówienia i cofnięcie dostępu po pełnym zwrocie. Kolejny etap dodał kontrolowany, podpisywany demo-webhook operatora, który idempotentnie domyka checkouty oczekujące i aktualizuje transakcję, zamówienie oraz uprawnienia. Następny etap wprowadził `PaymentProviderFeePolicy`, snapshot opłaty operatora na checkoutcie, transakcji, zamówieniu i zwrocie oraz rozróżnienie `sellerAmount` od `providerNetAmount` w rozliczeniach. Kolejne etapy dodały ręczne granty dostępu oraz elastyczne kody promocyjne: rabaty procentowe, rabaty kwotowe, pełne zniżki, samodzielne bonusowe dostępy oraz bonusy po zakupie, np. tydzień teorii po zakupie kursu. Następny etap doprecyzował limity kodów promocyjnych: oczekujące realizacje rezerwują globalny limit użyć, idempotentne ponowienie tego samego checkoutu nie blokuje własnej rezerwacji, a podgląd kodu zwraca warunki kampanii. Kolejny etap dodał `PaymentBillingDocument`, automatyczny demo-rachunek po udanym checkoutcie, endpoint listy dokumentów użytkownika oraz audyt `BILLING_DOCUMENT_ISSUED`. Aktualny etap podłącza `SchoolService` do centralnego checkoutu standalone jako `sourceType=school_service`, z pojedynczą usługą albo koszykiem `schoolServiceItems`, ilością, kontekstową ceną kursanta, prowizją szkoły 1,5%, rozdzieleniem rabatu promocyjnego między pozycje, zamówieniem, technicznym uprawnieniem po zakupie oraz domenowym `SchoolServiceOrder` / `DrivingHourBalance` dla jazd doszkalających. Wcześniejszy workflow `PaymentComplaint` pozwala użytkownikowi utworzyć i anulować otwarte zgłoszenie, staff ma kolejkę administracyjną, akcję zmiany statusu z notatką decyzji oraz opcjonalne utworzenie demo-zwrotu po zaakceptowanej prośbie o zwrot. Reklamacja zapisuje powiązany `PaymentRefund`, zmiany są audytowane zdarzeniami płatniczymi, a utworzenie zgłoszenia i decyzja supportu tworzą powiadomienia platformowe. Monitoring operacyjny pokazuje staffowi przeterminowane checkouty, zaległe zdarzenia operatora, otwarte reklamacje, zwroty wymagające uwagi i subskrypcje `PAST_DUE`. Powiadomienia płatnicze obejmują też terminalne statusy checkoutu, wykonane demo-zwroty, subskrypcje kończące się wkrótce oraz wygaśnięcie opłaconego okresu. Nadal do dopracowania zostają frontendowe zarządzanie wykorzystaniem sald godzin, realny operator, automatyczne odnowienia, automatyczne wypłaty, faktury PDF oraz panel administracyjny rozliczeń.

## 1. Założenia produktowe

### 🟡 1. Jeden katalog produktów i cen

Wprowadzić wspólny katalog produktów, np. `PaymentProduct` i `PaymentPrice`, z typami:

- `COURSE_ENROLLMENT` - zapis na kurs,
- `THEORY_ACCESS` - dostęp do modułu teorii,
- `PREMIUM_ACCESS` - pakiet premium,
- `DRIVER_ZONE_MATERIAL` - pojedynczy materiał edukacyjny,
- `SCHOOL_PROMOTION` - wyróżnienia dla szkół,
- `JOB_OFFER_PROMOTION` - płatne wyróżnienie ofert pracy,
- `AUTHOR_TOOLING` - przyszłe narzędzia dla autorów.

Cena powinna mieć kwotę w groszach, walutę, okres rozliczeniowy albo oznaczenie jednorazowości, status aktywności i opcjonalne daty obowiązywania.

### ⬜ 2. Kwoty i waluty

Wszystkie kwoty w modelach płatności przechowywać jako integer w najmniejszej jednostce waluty, np. grosze dla PLN. Nie dodawać lokalnych formatowań kwot w logice domenowej; formatowanie zostaje po stronie presenterów/serializerów albo frontendu.

### ⬜ 3. Jawna semantyka dostępu dożywotniego

Dla płatności jednorazowych rozróżniać:

- zakup pojedynczego materiału,
- zakup pakietu materiałów,
- dożywotni dostęp do konkretnego produktu,
- jednorazową usługę, np. zapis na kurs, która nie tworzy stałego dostępu do treści.

---

## 2. Obecny stan aplikacji do uwzględnienia

### 🟡 4. Finanse szkoły

Panel szkoły pokazuje podsumowanie płatności z kursów. Po centralizacji panel finansów powinien czytać dane z ogólnego systemu płatności, ale nadal prezentować szkołom tylko ich przychody, prowizje i wypłaty.

## 3. Architektura backendu

### 🟡 5. Modele bazowe płatności

Zaplanować modele:

- `PaymentProduct`,
- `PaymentPrice`,
- `CheckoutSession`,
- `PaymentOrder`,
- `PaymentOrderLine`,
- `PaymentTransaction`,
- `PaymentProviderEvent`,
- `PaymentEntitlement`,
- `Subscription`,
- `SubscriptionPeriod`,
- `CommissionPolicy`,
- `SellerAccount`,
- `Payout`,
- `Refund`.

Pierwszy etap może wdrożyć tylko część modeli, ale nazewnictwo powinno od początku pasować do całego przepływu.

### 🟡 6. Statusy zamówienia i transakcji

Rozdzielić status zamówienia od statusu transakcji:

- zamówienie: `DRAFT`, `PENDING_PAYMENT`, `PAID`, `CANCELLED`, `EXPIRED`, `REFUNDED`, `PARTIALLY_REFUNDED`,
- transakcja: `CREATED`, `REQUIRES_ACTION`, `SUCCEEDED`, `FAILED`, `CANCELLED`, `REFUNDED`.

Dzięki temu jedno zamówienie może mieć kilka prób płatności. Pierwszy krok dodał `PaymentTransaction` i statusy checkoutu `PENDING`, `REQUIRES_ACTION`, `SUCCEEDED`, `FAILED`, `CANCELLED`, `EXPIRED`. Następny krok dodał `PaymentProviderEvent` dla lokalnego śladu zdarzeń. Każda sesja checkoutu tworzy już `PaymentOrder` oraz pierwszą pozycję `PaymentOrderLine`, a przeterminowane checkouty oczekujące mogą zostać domknięte jako `EXPIRED` przez `expire_payment_checkouts`. Wiele prób płatności na jednym zamówieniu pozostaje do wdrożenia. Koszyk `sourceType=school_service` tworzy już wiele `PaymentOrderLine`, a każda linia zapisuje faktyczną ilość, cenę jednostkową, kwotę brutto, kwotę po rabacie oraz rabat przypisany do pozycji, żeby pakiety godzin i koszyki usług były raportowane zgodnie z checkoutem.

### 🟡 7. Idempotencja

`POST /payments/checkout-sessions/` obsługuje `idempotencyKey` unikalny w obrębie użytkownika. Ponowne wywołanie tworzenia checkoutu z tym samym kluczem zwraca istniejącą sesję i nie tworzy kolejnej transakcji, subskrypcji ani uprawnienia. Do dopięcia zostaje idempotencja webhooków, odnowień, zwrotów i ręcznej finalizacji uprawnień.

### 🟡 8. Audit trail

Dodano pierwszy `PaymentProviderEvent` dla utworzenia checkoutu, zamówienia, transakcji, uprawnienia, subskrypcji, anulowania odnowienia subskrypcji, wygaśnięcia subskrypcji, zwrotu i asynchronicznego potwierdzenia demo-webhookiem. `PaymentCheckoutConsent` zapisuje osobny audyt zgód zaakceptowanych przy checkoutach subskrypcji i materiałów cyfrowych. To lokalny dziennik zdarzeń demo providera i seeda, przygotowany pod realne webhooki. Docelowo każda zmiana statusu płatności, subskrypcji, zwrotu, prowizji i uprawnienia powinna mieć audytowalne zdarzenie z datą, aktorem, źródłem i znormalizowanym payloadem.

### ⬜ 9. Bezpieczne przechowywanie danych operatora

Nie przechowywać danych karty ani wrażliwych danych płatniczych. W aplikacji trzymać tylko identyfikatory klienta, sesji, subskrypcji, transakcji i bezpieczne tokeny/operator references.

---

## 4. Provider płatności i mock

### 🟡 10. Provider-neutral API

Istnieje provider dla kursów. Docelowo wspólny `PaymentProvider` powinien obsługiwać:

- utworzenie sesji płatności,
- płatność jednorazową,
- start subskrypcji,
- anulowanie subskrypcji,
- odnowienie subskrypcji,
- zwrot,
- obsługę webhooka,
- przekazanie metadanych prowizji i sprzedającego.

### 🟡 11. Demo provider dla całego systemu

Pierwszy etap powinien używać mocka podobnego do obecnego zapisu na kurs, ale na poziomie `payments`, z kontrolowanymi scenariuszami:

- sukces,
- odrzucenie,
- oczekiwanie na potwierdzenie,
- webhook po czasie,
- nieudane odnowienie subskrypcji,
- zwrot.

Mock checkout obsługuje już sukces, odrzucenie, oczekiwanie, dodatkowe potwierdzenie, anulowanie, wygaśnięcie, idempotencję tworzenia sesji, podstawowe zdarzenia providera, pierwszy zwrot demo, podpisany demo-webhook domykający checkout oczekujący, cykliczne wygaszanie checkoutów po `expires_at` oraz cykliczne wygaszanie subskrypcji po końcu opłaconego okresu. Scenariusze odnowień zostają na etap automatycznych subskrypcji.

### ⬜ 12. Bramka realna jako adapter

Docelowy operator nie powinien przeciekać do serializerów kursów, teorii ani Strefy kierowcy. Integracja z realnym PSP powinna być adapterem za providerem, a frontend powinien dostawać tylko znormalizowane pola typu `checkoutUrl`, `clientSecret`, `status`, `returnUrl`.

### 🟡 13. Webhooki operatora

Wprowadzić endpoint webhooków z:

- weryfikacją podpisu,
- idempotencją,
- kolejką zdarzeń do przetworzenia,
- statusem przetworzenia,
- logiem błędów,
- testami wielokrotnego dostarczenia tego samego eventu.

Pierwszy model `PaymentProviderEvent` już istnieje, a demo endpoint `POST /api/v1/payments/provider-events/demo/` obsługuje podpis `X-Drively-Demo-Signature`, idempotencję `eventId` oraz przejście checkoutu oczekującego do statusów końcowych. Komenda `expire_payment_checkouts` tworzy kontrolowane zdarzenie `CHECKOUT_EXPIRED` dla sesji, które przekroczyły `expires_at` bez potwierdzenia operatora. Do wdrożenia zostają webhooki realnego operatora, ich produkcyjne podpisy, kolejka przetwarzania, retry i mapowanie settlementów.

---

## 5. Prowizje platformy i rozliczenia sprzedających

### 🟡 14. Różne prowizje dla typów produktów

Dodano domyślne polityki dla:

- kursów: `1,5%`,
- płatnych materiałów autorów: `10%`,
- subskrypcji teorii: `0%`,
- premium: `0%`.

Subskrypcje Drively i premium są sprzedażą własną platformy, więc nie tworzą wypłaty do zewnętrznego sprzedającego. Do dodania zostają osobne polityki materiałów szkół, promocji, wyróżnień i ewentualne reguły kampanijne.

### 🟡 15. Konto sprzedającego

Dodać `SellerAccount` dla szkół, autorów i firm. Konto powinno przechowywać status rozliczeniowy, dane wymagane do wypłat, status weryfikacji, walutę rozliczeń i powiązanie z kontem operatora. Pierwszy wariant `PaymentSellerAccount` przechowuje typ konta, źródło, nazwę, status, walutę, identyfikator konta operatora, status onboardingu i model rozliczenia.

### 🟡 16. Wypłaty

Wprowadzić model wypłat do sprzedających. Pierwszy wariant `PaymentPayout` jest providerowym snapshotem rozliczenia używanym w panelu finansów szkoły. Docelowo system powinien rozróżniać:

- środki oczekujące,
- środki dostępne,
- wypłatę zleconą,
- wypłatę zrealizowaną,
- wypłatę odrzuconą,
- korektę po zwrocie.

### 🟡 17. Rozliczenia po zwrotach

Dodano `PaymentRefund`, który zapisuje kwotę brutto zwrotu, zwracaną prowizję platformy, zwracaną opłatę operatora i korektę części sprzedawcy. Agregat sprzedawcy odejmuje zrealizowane zwroty od sprzedaży oraz od technicznego kosztu operatora. Dodano też `PaymentComplaint`, endpoint `checkout-sessions/<uuid>/complaints/`, anulowanie otwartego zgłoszenia przez użytkownika, kolejkę staff, audytowalną zmianę statusu zgłoszenia oraz utworzenie demo-zwrotu po zaakceptowanej reklamacji zwrotowej. Do dopięcia zostają korekty już wypłaconych settlementów i docelowa polityka reklamacyjna realnego operatora.

---

## 6. Subskrypcje i dostęp czasowy

### ⬜ 18. Premium Drively

Wprowadzić plan premium, który obejmuje:

- pełny dostęp do modułu teorii,
- dostęp do wybranej biblioteki płatnych materiałów,
- ewentualne zniżki albo kredyty na pojedyncze materiały,
- priorytetowe rekomendacje i raporty postępów.

Nie mieszać premium z pojedynczym zakupem materiału; oba scenariusze powinny tworzyć różne uprawnienia.

### 🟡 19. Odnowienia i wygasanie

Subskrypcja ma okres rozliczeniowy, a komenda `expire_payment_subscriptions` zamyka aktywne subskrypcje po `current_period_end`, wygasza powiązane uprawnienia czasowe, zapisuje zdarzenie `SUBSCRIPTION_EXPIRED` i powiadamia użytkownika o końcu dostępu. Komenda `notify_payment_subscriptions` tworzy idempotentne przypomnienia o subskrypcjach kończących się w najbliższych dniach. Dostęp kończy się więc zgodnie z opłaconym okresem. Do wdrożenia zostają automatyczne odnowienia, nieudane odnowienie z okresem karencji oraz status `PAST_DUE` po realnym operatorze.

### 🟡 20. Ręczne granty i promocje

Dodano serwis `grant_manual_entitlement()`, pola źródła na `PaymentEntitlement`, widoczność w API uprawnień oraz audyt `PaymentProviderEvent` z providerem `MANUAL`. Dodano też `PaymentPromotionCode` i `PaymentPromotionRedemption`, dzięki czemu kod może obniżyć checkout procentowo albo kwotowo, zejść do `0 PLN`, nadać samodzielny dostęp albo dodać bonus po zakupie. Endpoint podglądu kodu sprawdza zastosowanie promocji przed checkoutem i zwraca kwotę po rabacie oraz warunki kampanii bez tworzenia sesji ani realizacji kodu. Oczekujące realizacje w statusie `APPLIED` rezerwują limit globalny i limit użytkownika, a idempotentne ponowienie tej samej sesji ignoruje własną rezerwację. Do dopięcia zostaje bezpieczny panel administracyjny, uprawnienia operatorów supportu, masowe kampanie, importy kodów i raporty efektywności promocji.

---

## 7. Paywall modułu teorii

### ⬜ 21. Darmowy limit egzaminu próbnego

Darmowy użytkownik może wykonać jedno podejście do egzaminu próbnego dziennie. Limit powinien być sprawdzany w backendzie przy tworzeniu `ExamSession`, najlepiej przez centralną usługę limitów/uprawnień, nie przez frontend.

### ⬜ 22. Reset limitu dziennego

Ustalić, czy limit resetuje się według lokalnej daty użytkownika, daty serwera czy strefy `Europe/Warsaw`. Dla prostoty projektu przyjąć `Europe/Warsaw` i zapisać to w testach.

### ⬜ 23. Płatne funkcje teorii

Za subskrypcją teorii ukryć:

- nielimitowane egzaminy próbne,
- tryb `Twoje błędy`,
- szczegółową historię egzaminów,
- statystyki kategorii i trendów,
- spersonalizowany plan nauki,
- rekomendacje materiałów po błędach,
- eksport albo raport PDF,
- trudniejsze zestawy powtórkowe.

### ⬜ 24. Darmowe funkcje teorii

Darmowe powinny pozostać:

- dashboard teorii z ogólnym postępem,
- jedno podejście do egzaminu próbnego dziennie,
- ograniczona szybka powtórka,
- podgląd kategorii,
- kilka przykładowych pytań w każdej kategorii,
- zachęta do subskrypcji z jasnym opisem różnic.

### ⬜ 25. Uprawnienia na poziomie API

Endpointy teorii muszą zwracać jednoznaczne informacje o ograniczeniach, np. `requiresPayment`, `requiredEntitlement`, `remainingFreeAttempts`, `nextFreeAttemptAt`. Nie opierać bezpieczeństwa na ukrywaniu linków w UI.

### ⬜ 26. Zachowanie aktywnej sesji egzaminu

Jeśli darmowy użytkownik rozpoczął jedyne dzienne podejście, odświeżenie strony albo powrót do aktywnej sesji nie powinny zużywać drugiego podejścia. Limit powinien liczyć utworzone podejścia, nie każde pobranie sesji.

---

## 8. Płatne materiały i pakiety

### 🟡 27. Pojedynczy zakup materiału

Materiał edukacyjny z `priceType = PAID` ma możliwość zakupu przez Drively. Po zakupie użytkownik dostaje uprawnienie do tego konkretnego materiału bez daty końca. Publiczny checkout wymaga już zgód `TERMS_AND_CONDITIONS`, `REFUND_POLICY` i `DIGITAL_CONTENT_ACCESS`; do dopięcia zostaje pełny paywall treści i docelowe komunikaty prawno-produktowe.

### ⬜ 28. Dostęp miesięczny do materiałów autora

Autor albo szkoła może sprzedawać bibliotekę materiałów jako subskrypcję miesięczną. Wymaga to produktu typu biblioteka/autorski pakiet oraz uprawnienia do listy materiałów, a nie tylko do pojedynczego wpisu.

### ⬜ 29. Materiały w premium

Wybrane materiały mogą być dostępne w ramach premium. Model powinien wspierać regułę: `kupione bezpośrednio`, `dostępne z premium`, `dostępne z subskrypcji autora`.

### ⬜ 30. Preview materiału

Darmowy użytkownik powinien widzieć kartę, opis, autora, spis treści i ograniczony fragment. Pełna treść, pliki, wideo albo zadania praktyczne są dostępne po zakupie lub subskrypcji.

### 🟡 31. Rozliczenie autora materiału

Zakup materiału zewnętrznego autora tworzy checkout przypisany do konta autora w statusie wymagającym weryfikacji. Przyszła wypłata do autora albo szkoły nadal wymaga panelu autora i automatycznych rozliczeń. Materiały własne Drively nie tworzą wypłaty do zewnętrznego sprzedającego.

---

## 9. Zapis na kurs jako użycie centralnych płatności

### 🟡 32. Migracja `CoursePayment`

Obecny `CoursePayment` powinien zostać zastąpiony albo spięty z centralnym `PaymentOrder`. W pierwszym etapie można zostawić pole kompatybilne tylko jako odczytowy most dla panelu finansów, ale nowe płatności powinny powstawać w module `payments`.

### 🟡 33. Zamówienie kursu z pozycjami

Zapis na kurs tworzy już centralne zamówienie z pierwszą pozycją odpowiadającą opłacie za kurs. Docelowo zamówienie powinno obsłużyć więcej pozycji:

- cena bazowa kursu,
- wybrane dodatki wraz z ilością i snapshotem ceny jednostkowej,
- ewentualny rabat albo bonus promocyjny,
- prowizja platformy jako rozliczenie wewnętrzne, nie pozycja płacona przez użytkownika.

### ⬜ 34. Rezerwacja miejsca przed płatnością

Przemyśleć, czy zapis tworzy enrollment dopiero po sukcesie płatności, czy rezerwację z czasem wygaśnięcia. Obecny flow tworzy enrollment po sukcesie; przy realnym operatorze przyda się `CheckoutSession` z TTL.

### 🟡 35. Zwroty za kurs

Dodano model zwrotów i pierwsze zasady techniczne: pełny zwrot oznacza zamówienie jako `REFUNDED` oraz cofa dostęp, a częściowy zwrot oznacza `PARTIALLY_REFUNDED` bez automatycznego cofnięcia dostępu. Użytkownik może też utworzyć zgłoszenie płatnicze przy checkoutcie, w tym prośbę o zwrot, a staff może zaakceptować reklamację zwrotową i utworzyć powiązany demo-zwrot. Do wdrożenia zostają reguły prawno-produktowe, np. brak zwrotu po rozpoczęciu kursu i integracja tych decyzji z realnym operatorem.

---

## 10. Frontend i UX

### ⬜ 36. Wspólny checkout UI

Frontend powinien mieć jeden wzorzec checkoutu dla kursów, subskrypcji i materiałów. Różnić powinien się opis produktu, pozycje koszyka i return URL, a nie mechanizm płatności.

### ⬜ 37. Ekran wyboru planu teorii

Dodać stronę wyboru planu z wariantami: 14 dni, miesiąc, 3 miesiące, rok oraz premium. Strona powinna jasno pokazywać, co zostaje darmowe, a co jest płatne.

### ⬜ 38. Paywall komponenty

Dodać wspólne komponenty:

- `PaywallCard`,
- `PlanComparison`,
- `SubscriptionStatusCard`,
- `EntitlementGate`,
- `UpgradeCTA`.

Komponenty powinny być prezentacyjne; decyzja o dostępie pochodzi z backendu.

### 🟡 39. Konto użytkownika: płatności i subskrypcje

Widok użytkownika pokazuje historię płatności, aktywne dostępy, status subskrypcji, anulowanie odnowienia oraz numery demo-rachunków wystawionych przez backend. Do dopięcia zostają linki do realnych plików PDF i pełny workflow faktury z danymi firmowymi.

## 11. Administracja i operacje

### 🟡 40. Panel administracyjny płatności

Django Admin ma listy modeli płatności, API ma pierwszą administracyjną kolejkę reklamacji z decyzją supportu i opcjonalnym demo-zwrotem, a endpoint `admin/operations/` zwraca pierwszy agregat monitoringu operacyjnego. Do domknięcia zostają dedykowane listy operacyjne dla zamówień, transakcji, subskrypcji, uprawnień, prowizji, wypłat, zdarzeń operatora i zwrotów.

### 🟡 41. Ręczne oznaczanie płatności

Dla trybu manualnego/adminowego umożliwić ręczne oznaczenie płatności jako opłaconej, odrzuconej albo zwróconej z obowiązkowym powodem. Obecny etap dodaje obsługę decyzji supportu na `PaymentComplaint` i potrafi utworzyć demo-zwrot po zaakceptowanej reklamacji zwrotowej, ale nie zmienia jeszcze ręcznie statusów checkoutu ani transakcji.

### 🟡 42. Monitoring błędów płatności

Dodano staffowy agregat `GET /api/v1/payments/admin/operations/`, który wykrywa przeterminowane i zbyt długo oczekujące checkouty, błędne albo zaległe zdarzenia operatora, otwarte reklamacje, zwroty wymagające uwagi, subskrypcje `PAST_DUE` oraz odrzucone płatności z ostatnich dni. Do dopięcia zostają automatyczne alerty, retry webhooków, szczegółowe listy drill-down i integracja z realnym operatorem.

### 🟡 43. Powiadomienia

System płatności jest spięty z powiadomieniami platformowymi dla reklamacji, terminalnych statusów checkoutu, wykonanych demo-zwrotów, subskrypcji kończących się wkrótce oraz wygaśnięcia opłaconego okresu. Do dopięcia zostają zdarzenia zależne od realnego operatora i automatycznych settlementów:

- odnowienie nieudane,
- wypłata do szkoły/autora zrealizowana,
- automatyczne alerty monitoringu dla staffu.

---

## 12. Seed, testy i dane demo

### 🟡 44. Seed planów, produktów, subskrypcji i wypłat

Rozbudować seed o:

- plany teorii,
- premium,
- płatne materiały,
- kursy z prowizją,
- szkoły z różnymi politykami prowizji,
- polityki opłat operatora i snapshoty kosztu PSP,
- demo sprzedających,
- przykładowe subskrypcje aktywne/wygasłe,
- ręczne granty promocyjne i supportowe,
- kody promocyjne rabatowe i bonusowe,
- płatności udane/odrzucone/oczekujące,
- przykładowe wypłaty.

Seed demo tworzy już centralne checkouty dla udanych płatności kursowych, snapshoty prowizji i opłat operatora, transakcje operatora, zdarzenia providerowe, przykładowy aktywny plan premium, przykładową wygasłą subskrypcję teorii, ręczny promocyjny grant teorii, przykładowe kody promocyjne, otwarte zgłoszenie płatnicze, zaakceptowaną reklamację zwrotową z powiązanym demo-zwrotem oraz wypłaty szkół, o ile katalog produktów został zsynchronizowany przed seedowaniem szkół.

### 🟡 45. Testy modeli płatności

Dodano pierwsze testy zamówienia tworzonego przez checkout, statusu zamówienia oczekującego, idempotencji bez duplikowania zamówień, wymaganych zgód checkoutu, ręcznych grantów dostępu, anulowania odnowienia bez zwrotu, wygaszania subskrypcji po końcu okresu, pełnego i częściowego zwrotu, snapshotów opłaty operatora oraz demo-rachunków wystawianych po udanym checkoutcie. Nadal do dodania zostają osobne testy produktów, cen, wielopozycyjnych zamówień i realnych faktur PDF.

### ⬜ 46. Testy paywalla teorii

Dodać testy:

- darmowy użytkownik może rozpocząć jedno podejście dziennie,
- drugie podejście tego samego dnia wymaga płatności,
- subskrybent ma nielimitowane podejścia,
- powrót do aktywnej sesji nie zużywa limitu,
- dostęp wygasa po końcu okresu,
- premium odblokowuje teorię i materiały premium.

### 🟡 47. Testy prowizji

Dodano testy wyboru domyślnej polityki, snapshotu prowizji, zaokrąglenia prowizji materiału, nadpisania domyślnej polityki bardziej szczegółową regułą źródłową oraz wyboru szczegółowej polityki opłaty operatora. Dodano testy procentowego rabatu, pełnego rabatu, samodzielnego kodu bonusowego, bonusu teorii po zakupie kursu, listy realizacji kodów użytkownika, warunków kodu w podglądzie, rezerwacji globalnego limitu przez oczekujący checkout oraz idempotentnego ponowienia checkoutu z kodem. Do dodania zostają testy minimalnej i maksymalnej prowizji oraz raportów kampanii promocyjnych.

### 🟡 48. Testy webhooków i idempotencji

Dodano testy idempotentnego tworzenia checkoutu, zapisu zdarzeń providera, podpisu demo-webhooka, przejścia pending do paid oraz powtórzonego dostarczenia tego samego eventu. Dodano też test wygaszania przeterminowanych checkoutów oczekujących bez nadawania dostępu. Do dodania zostają testy webhooka w złej kolejności, nieznanego provider reference, realnego podpisu PSP i ponownego przetworzenia po naprawieniu błędu.

---

## 13. Kolejność wdrażania

### 🟡 49. Etap 5 - prowizje i wypłaty

Dodano polityki prowizji, snapshoty opłat operatora na checkoutach, rozliczenia sprzedających i widoki finansowe dla szkół. Wariant szkolny ma już szczegółowy widok rozliczeń operatora; panel autora, korekty i realna synchronizacja settlementów pozostają do wdrożenia.

### ⬜ 50. Etap 6 - realny operator

Dopiero po stabilnym mocku podłączyć realnego operatora płatności przez adapter. Realny operator nie powinien wymuszać zmian w teorii, kursach ani Strefie kierowcy.
