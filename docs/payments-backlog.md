# Backlog systemu płatności

Ten dokument opisuje plan wdrożenia centralnego systemu płatności w Drively. Backlog jest celowo szerszy niż pierwszy mock, żeby od początku rozdzielić płatności za kursy, dostęp do teorii, płatne materiały, subskrypcje, prowizje platformy i przyszłe wypłaty do sprzedających.

## Legenda

- `✅ Zrobione` - funkcja ma pierwszy działający wariant zgodny z obecnym etapem projektu.
- `🟡 Częściowo` - istnieje już fragment modelu, API albo UI, ale nie spełnia docelowego założenia centralnego systemu płatności.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia.

---

## Stan po pierwszej implementacji technicznej

Pierwszy etap wdrożył centralną aplikację `apps/payments`, katalog produktów i cen, mock checkout, uprawnienia, snapshot prowizji, API produktów/checkoutów/uprawnień oraz integracje z zapisem na kurs, teorią i płatnymi materiałami Strefy kierowcy. Drugi etap dodał `PaymentSubscription`, listę historii płatności, listę subskrypcji i mockowe anulowanie odnowienia przy końcu okresu. Trzeci etap pokazuje w panelu finansów szkoły kwotę brutto, prowizję Drively i kwotę netto do wypłaty z centralnych sesji checkoutu. Czwarty etap dodaje `PaymentSellerAccount`, `PaymentPayout`, przypisywanie checkoutów kursów i materiałów do kont sprzedających oraz agregat rozliczeń szkoły. Piąty etap dodaje osobny widok rozliczeń szkoły, listę providerowych rozliczeń i listę transakcji. Model został skorygowany tak, aby Drively nie przechowywało pieniędzy szkół jazdy i nie przyjmowało wniosków o wypłatę z Drively. Kolejny etap dodał idempotencję tworzenia checkoutu oraz pierwszy `PaymentProviderEvent` jako lokalny audit trail pod przyszłe webhooki. Następny etap wprowadził `PaymentCommissionPolicy`, domyślne polityki prowizji dla kursów, materiałów, teorii i premium oraz snapshot wybranej polityki na checkoutcie. Kolejny etap dodał `PaymentOrder` i `PaymentOrderLine` jako pierwszą warstwę zamówienia pod checkoutem. Następny etap dodał `PaymentRefund`, providerowe zdarzenia zwrotów, korektę statusu zamówienia i cofnięcie dostępu po pełnym zwrocie. Kolejny etap dodał kontrolowany, podpisywany demo-webhook operatora, który idempotentnie domyka checkouty oczekujące i aktualizuje transakcję, zamówienie oraz uprawnienia. Następny etap wprowadził `PaymentProviderFeePolicy`, snapshot opłaty operatora na checkoutcie, transakcji, zamówieniu i zwrocie oraz rozróżnienie `sellerAmount` od `providerNetAmount` w rozliczeniach. Kolejne etapy dodały ręczne granty dostępu oraz elastyczne kody promocyjne: rabaty procentowe, rabaty kwotowe, pełne zniżki, samodzielne bonusowe dostępy oraz bonusy po zakupie, np. tydzień teorii po zakupie kursu. Następny etap doprecyzował limity kodów promocyjnych: oczekujące realizacje rezerwują globalny limit użyć, idempotentne ponowienie tego samego checkoutu nie blokuje własnej rezerwacji, a podgląd kodu zwraca warunki kampanii. Aktualny etap domyka pierwszy workflow `PaymentComplaint`: użytkownik może utworzyć i anulować otwarte zgłoszenie, staff ma kolejkę administracyjną, akcję zmiany statusu z notatką decyzji oraz opcjonalne utworzenie demo-zwrotu po zaakceptowanej prośbie o zwrot. Reklamacja zapisuje powiązany `PaymentRefund`, zmiany są audytowane zdarzeniami płatniczymi, a utworzenie zgłoszenia i decyzja supportu tworzą powiadomienia platformowe. Aktualny monitoring operacyjny pokazuje staffowi przeterminowane checkouty, zaległe zdarzenia operatora, otwarte reklamacje, zwroty wymagające uwagi i subskrypcje `PAST_DUE`. Nadal do dopracowania zostają koszyki wielopozycyjne, realny operator, automatyczne odnowienia, automatyczne wypłaty, faktury oraz panel administracyjny rozliczeń.

## 1. Założenia produktowe

### ✅ 1. Centralizacja płatności

Aktualnie płatność jest powiązana z zapisem na kurs przez `CoursePayment` w module `schools`. Docelowo potrzebny jest osobny moduł `payments`, który obsłuży każdy płatny przypadek: zapis na kurs, zakup materiału, subskrypcję teorii, subskrypcję premium, wyróżnienia ofert i przyszłe płatne funkcje dla szkół.

### 🟡 2. Jeden katalog produktów i cen

Wprowadzić wspólny katalog produktów, np. `PaymentProduct` i `PaymentPrice`, z typami:

- `COURSE_ENROLLMENT` - zapis na kurs,
- `THEORY_ACCESS` - dostęp do modułu teorii,
- `PREMIUM_ACCESS` - pakiet premium,
- `DRIVER_ZONE_MATERIAL` - pojedynczy materiał edukacyjny,
- `SCHOOL_PROMOTION` - wyróżnienia dla szkół,
- `JOB_OFFER_PROMOTION` - płatne wyróżnienie ofert pracy,
- `AUTHOR_TOOLING` - przyszłe narzędzia dla autorów.

Cena powinna mieć kwotę w groszach, walutę, okres rozliczeniowy albo oznaczenie jednorazowości, status aktywności i opcjonalne daty obowiązywania.

### ✅ 3. Rozdzielenie produktu od uprawnienia

Zakup nie powinien bezpośrednio odblokowywać UI. Płatność powinna tworzyć uprawnienie, np. `Entitlement`, które opisuje, do czego użytkownik ma dostęp i do kiedy. Dzięki temu frontend i backend mogą sprawdzać dostęp tak samo dla płatności jednorazowych, subskrypcji, kodów promocyjnych, ręcznych grantów i darmowych limitów.

### ⬜ 4. Kwoty i waluty

Wszystkie kwoty w modelach płatności przechowywać jako integer w najmniejszej jednostce waluty, np. grosze dla PLN. Nie dodawać lokalnych formatowań kwot w logice domenowej; formatowanie zostaje po stronie presenterów/serializerów albo frontendu.

### ⬜ 5. Jawna semantyka dostępu dożywotniego

Dla płatności jednorazowych rozróżniać:

- zakup pojedynczego materiału,
- zakup pakietu materiałów,
- dożywotni dostęp do konkretnego produktu,
- jednorazową usługę, np. zapis na kurs, która nie tworzy stałego dostępu do treści.

---

## 2. Obecny stan aplikacji do uwzględnienia

### ✅ 6. Istniejący mock płatności za kurs

`CoursePayment` i `DemoPaymentProvider` obsługują sukces/porażkę przy zapisie na kurs. Do domknięcia zostaje przeniesienie tej logiki do centralnego modułu bez utraty obecnego przepływu zapisu.

### 🟡 7. Finanse szkoły

Panel szkoły pokazuje podsumowanie płatności z kursów. Po centralizacji panel finansów powinien czytać dane z ogólnego systemu płatności, ale nadal prezentować szkołom tylko ich przychody, prowizje i wypłaty.

### ✅ 8. Płatne materiały w Strefie kierowcy

Materiały edukacyjne mają już metadane ceny, `priceType`, `priceAmount`, `purchaseUrl` i flagę pośrednictwa Drively. Do domknięcia zostaje powiązanie materiału z produktem płatniczym oraz obsługa zakupu przez platformę zamiast wyłącznie zewnętrznego linku.

### ✅ 9. Brak limitów w module teorii

Moduł teorii nie sprawdza aktualnie planu użytkownika ani dziennych limitów. Docelowo backend teorii musi blokować płatne akcje niezależnie od UI.

---

## 3. Architektura backendu

### ✅ 10. Nowa aplikacja `payments`

Dodać osobną aplikację Django `payments`, która będzie odpowiedzialna za:

- produkty i ceny,
- zamówienia i sesje checkout,
- płatności i zdarzenia operatora,
- subskrypcje,
- uprawnienia,
- prowizje,
- rozliczenia sprzedających,
- zwroty i korekty.

Nie rozwijać ogólnego systemu płatności w `apps.schools`, żeby zapis na kurs był tylko jednym z użyć systemu.

### 🟡 11. Modele bazowe płatności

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

### 🟡 12. Statusy zamówienia i transakcji

Rozdzielić status zamówienia od statusu transakcji:

- zamówienie: `DRAFT`, `PENDING_PAYMENT`, `PAID`, `CANCELLED`, `EXPIRED`, `REFUNDED`, `PARTIALLY_REFUNDED`,
- transakcja: `CREATED`, `REQUIRES_ACTION`, `SUCCEEDED`, `FAILED`, `CANCELLED`, `REFUNDED`.

Dzięki temu jedno zamówienie może mieć kilka prób płatności. Pierwszy krok dodał `PaymentTransaction` i statusy checkoutu `PENDING`, `REQUIRES_ACTION`, `SUCCEEDED`, `FAILED`, `CANCELLED`, `EXPIRED`. Następny krok dodał `PaymentProviderEvent` dla lokalnego śladu zdarzeń. Każda sesja checkoutu tworzy już `PaymentOrder` oraz pierwszą pozycję `PaymentOrderLine`, a przeterminowane checkouty oczekujące mogą zostać domknięte jako `EXPIRED` przez `expire_payment_checkouts`. Wiele prób płatności na jednym zamówieniu i koszyki wielopozycyjne pozostają do wdrożenia.

### 🟡 13. Idempotencja

`POST /payments/checkout-sessions/` obsługuje `idempotencyKey` unikalny w obrębie użytkownika. Ponowne wywołanie tworzenia checkoutu z tym samym kluczem zwraca istniejącą sesję i nie tworzy kolejnej transakcji, subskrypcji ani uprawnienia. Do dopięcia zostaje idempotencja webhooków, odnowień, zwrotów i ręcznej finalizacji uprawnień.

### 🟡 14. Audit trail

Dodano pierwszy `PaymentProviderEvent` dla utworzenia checkoutu, zamówienia, transakcji, uprawnienia, subskrypcji, anulowania odnowienia subskrypcji, wygaśnięcia subskrypcji, zwrotu i asynchronicznego potwierdzenia demo-webhookiem. `PaymentCheckoutConsent` zapisuje osobny audyt zgód zaakceptowanych przy checkoutach subskrypcji i materiałów cyfrowych. To lokalny dziennik zdarzeń demo providera i seeda, przygotowany pod realne webhooki. Docelowo każda zmiana statusu płatności, subskrypcji, zwrotu, prowizji i uprawnienia powinna mieć audytowalne zdarzenie z datą, aktorem, źródłem i znormalizowanym payloadem.

### ⬜ 15. Bezpieczne przechowywanie danych operatora

Nie przechowywać danych karty ani wrażliwych danych płatniczych. W aplikacji trzymać tylko identyfikatory klienta, sesji, subskrypcji, transakcji i bezpieczne tokeny/operator references.

---

## 4. Provider płatności i mock

### 🟡 16. Provider-neutral API

Istnieje provider dla kursów. Docelowo wspólny `PaymentProvider` powinien obsługiwać:

- utworzenie sesji płatności,
- płatność jednorazową,
- start subskrypcji,
- anulowanie subskrypcji,
- odnowienie subskrypcji,
- zwrot,
- obsługę webhooka,
- przekazanie metadanych prowizji i sprzedającego.

### 🟡 17. Demo provider dla całego systemu

Pierwszy etap powinien używać mocka podobnego do obecnego zapisu na kurs, ale na poziomie `payments`, z kontrolowanymi scenariuszami:

- sukces,
- odrzucenie,
- oczekiwanie na potwierdzenie,
- webhook po czasie,
- nieudane odnowienie subskrypcji,
- zwrot.

Mock checkout obsługuje już sukces, odrzucenie, oczekiwanie, dodatkowe potwierdzenie, anulowanie, wygaśnięcie, idempotencję tworzenia sesji, podstawowe zdarzenia providera, pierwszy zwrot demo, podpisany demo-webhook domykający checkout oczekujący, cykliczne wygaszanie checkoutów po `expires_at` oraz cykliczne wygaszanie subskrypcji po końcu opłaconego okresu. Scenariusze odnowień zostają na etap automatycznych subskrypcji.

### ⬜ 18. Bramka realna jako adapter

Docelowy operator nie powinien przeciekać do serializerów kursów, teorii ani Strefy kierowcy. Integracja z realnym PSP powinna być adapterem za providerem, a frontend powinien dostawać tylko znormalizowane pola typu `checkoutUrl`, `clientSecret`, `status`, `returnUrl`.

### 🟡 19. Webhooki operatora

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

### ✅ 20. Polityki prowizji

Dodano `PaymentCommissionPolicy`, którą można przypisać do typu produktu oraz opcjonalnie do konkretnego `source_type` i `source_id`, np. szkoły, autora, materiału albo kampanii. Polityka obsługuje:

- procent od kwoty brutto,
- stałą opłatę,
- minimalną i maksymalną prowizję,
- datę obowiązywania,
- priorytet reguł,
- wyłączenie prowizji dla wybranych partnerów przez politykę ze stawką `0%`.

Checkout zapisuje wybraną politykę i snapshot wyliczenia, więc zmiana polityki nie zmienia historycznych rozliczeń.

### ✅ 21. Domyślna prowizja od kursów

Przyjąć jako pierwszy scenariusz produktowy: `1,5%` wartości zapisu na kurs trafia do Drively, a reszta do szkoły przez operatora płatności. W modelu nie zapisywać samego procentu jako jedynego źródła prawdy; dla każdej płatności utrwalać snapshot: kwota brutto, prowizja platformy, opłata operatora, kwota netto dla sprzedającego.

### 🟡 22. Różne prowizje dla typów produktów

Dodano domyślne polityki dla:

- kursów: `1,5%`,
- płatnych materiałów autorów: `10%`,
- subskrypcji teorii: `0%`,
- premium: `0%`.

Subskrypcje Drively i premium są sprzedażą własną platformy, więc nie tworzą wypłaty do zewnętrznego sprzedającego. Do dodania zostają osobne polityki materiałów szkół, promocji, wyróżnień i ewentualne reguły kampanijne.

### 🟡 23. Konto sprzedającego

Dodać `SellerAccount` dla szkół, autorów i firm. Konto powinno przechowywać status rozliczeniowy, dane wymagane do wypłat, status weryfikacji, walutę rozliczeń i powiązanie z kontem operatora. Pierwszy wariant `PaymentSellerAccount` przechowuje typ konta, źródło, nazwę, status, walutę, identyfikator konta operatora, status onboardingu i model rozliczenia.

### 🟡 24. Wypłaty

Wprowadzić model wypłat do sprzedających. Pierwszy wariant `PaymentPayout` jest providerowym snapshotem rozliczenia używanym w panelu finansów szkoły. Docelowo system powinien rozróżniać:

- środki oczekujące,
- środki dostępne,
- wypłatę zleconą,
- wypłatę zrealizowaną,
- wypłatę odrzuconą,
- korektę po zwrocie.

### 🟡 25. Rozliczenia po zwrotach

Dodano `PaymentRefund`, który zapisuje kwotę brutto zwrotu, zwracaną prowizję platformy, zwracaną opłatę operatora i korektę części sprzedawcy. Agregat sprzedawcy odejmuje zrealizowane zwroty od sprzedaży oraz od technicznego kosztu operatora. Dodano też `PaymentComplaint`, endpoint `checkout-sessions/<uuid>/complaints/`, anulowanie otwartego zgłoszenia przez użytkownika, kolejkę staff, audytowalną zmianę statusu zgłoszenia oraz utworzenie demo-zwrotu po zaakceptowanej reklamacji zwrotowej. Do dopięcia zostają korekty już wypłaconych settlementów i docelowa polityka reklamacyjna realnego operatora.

---

## 6. Subskrypcje i dostęp czasowy

### ✅ 26. Plany subskrypcji teorii

Wprowadzić cztery podstawowe plany:

- `THEORY_14_DAYS` - dostęp dwutygodniowy,
- `THEORY_MONTHLY` - dostęp miesięczny,
- `THEORY_QUARTERLY` - dostęp trzymiesięczny,
- `THEORY_YEARLY` - dostęp roczny.

Każdy plan powinien tworzyć uprawnienie `theory.full_access` z datą końca dostępu.

### ⬜ 27. Premium Drively

Wprowadzić plan premium, który obejmuje:

- pełny dostęp do modułu teorii,
- dostęp do wybranej biblioteki płatnych materiałów,
- ewentualne zniżki albo kredyty na pojedyncze materiały,
- priorytetowe rekomendacje i raporty postępów.

Nie mieszać premium z pojedynczym zakupem materiału; oba scenariusze powinny tworzyć różne uprawnienia.

### 🟡 28. Odnowienia i wygasanie

Subskrypcja ma okres rozliczeniowy, a komenda `expire_payment_subscriptions` zamyka aktywne subskrypcje po `current_period_end`, wygasza powiązane uprawnienia czasowe i zapisuje zdarzenie `SUBSCRIPTION_EXPIRED`. Dostęp kończy się więc zgodnie z opłaconym okresem. Do wdrożenia zostają automatyczne odnowienia, nieudane odnowienie z okresem karencji oraz status `PAST_DUE` po realnym operatorze.

### ✅ 29. Anulowanie subskrypcji

Użytkownik może anulować odnowienie, zachowując dostęp do końca opłaconego okresu. Backend zapisuje `cancel_at_period_end`, `cancelled_at`, powód anulowania, politykę `access_until_period_end_no_refund`, `refundCreated=false` oraz provider event `SUBSCRIPTION_CANCELLED`. Automatyczne odnowienia i wygaszanie po końcu okresu zostają na etap realnego operatora.

### 🟡 30. Ręczne granty i promocje

Dodano serwis `grant_manual_entitlement()`, pola źródła na `PaymentEntitlement`, widoczność w API uprawnień oraz audyt `PaymentProviderEvent` z providerem `MANUAL`. Dodano też `PaymentPromotionCode` i `PaymentPromotionRedemption`, dzięki czemu kod może obniżyć checkout procentowo albo kwotowo, zejść do `0 PLN`, nadać samodzielny dostęp albo dodać bonus po zakupie. Endpoint podglądu kodu sprawdza zastosowanie promocji przed checkoutem i zwraca kwotę po rabacie oraz warunki kampanii bez tworzenia sesji ani realizacji kodu. Oczekujące realizacje w statusie `APPLIED` rezerwują limit globalny i limit użytkownika, a idempotentne ponowienie tej samej sesji ignoruje własną rezerwację. Do dopięcia zostaje bezpieczny panel administracyjny, uprawnienia operatorów supportu, masowe kampanie, importy kodów i raporty efektywności promocji.

---

## 7. Paywall modułu teorii

### ⬜ 31. Darmowy limit egzaminu próbnego

Darmowy użytkownik może wykonać jedno podejście do egzaminu próbnego dziennie. Limit powinien być sprawdzany w backendzie przy tworzeniu `ExamSession`, najlepiej przez centralną usługę limitów/uprawnień, nie przez frontend.

### ⬜ 32. Reset limitu dziennego

Ustalić, czy limit resetuje się według lokalnej daty użytkownika, daty serwera czy strefy `Europe/Warsaw`. Dla prostoty projektu przyjąć `Europe/Warsaw` i zapisać to w testach.

### ⬜ 33. Płatne funkcje teorii

Za subskrypcją teorii ukryć:

- nielimitowane egzaminy próbne,
- tryb `Twoje błędy`,
- szczegółową historię egzaminów,
- statystyki kategorii i trendów,
- spersonalizowany plan nauki,
- rekomendacje materiałów po błędach,
- eksport albo raport PDF,
- trudniejsze zestawy powtórkowe.

### ⬜ 34. Darmowe funkcje teorii

Darmowe powinny pozostać:

- dashboard teorii z ogólnym postępem,
- jedno podejście do egzaminu próbnego dziennie,
- ograniczona szybka powtórka,
- podgląd kategorii,
- kilka przykładowych pytań w każdej kategorii,
- zachęta do subskrypcji z jasnym opisem różnic.

### ⬜ 35. Uprawnienia na poziomie API

Endpointy teorii muszą zwracać jednoznaczne informacje o ograniczeniach, np. `requiresPayment`, `requiredEntitlement`, `remainingFreeAttempts`, `nextFreeAttemptAt`. Nie opierać bezpieczeństwa na ukrywaniu linków w UI.

### ⬜ 36. Zachowanie aktywnej sesji egzaminu

Jeśli darmowy użytkownik rozpoczął jedyne dzienne podejście, odświeżenie strony albo powrót do aktywnej sesji nie powinny zużywać drugiego podejścia. Limit powinien liczyć utworzone podejścia, nie każde pobranie sesji.

---

## 8. Płatne materiały i pakiety

### 🟡 37. Pojedynczy zakup materiału

Materiał edukacyjny z `priceType = PAID` ma możliwość zakupu przez Drively. Po zakupie użytkownik dostaje uprawnienie do tego konkretnego materiału bez daty końca. Publiczny checkout wymaga już zgód `TERMS_AND_CONDITIONS`, `REFUND_POLICY` i `DIGITAL_CONTENT_ACCESS`; do dopięcia zostaje pełny paywall treści i docelowe komunikaty prawno-produktowe.

### ⬜ 38. Dostęp miesięczny do materiałów autora

Autor albo szkoła może sprzedawać bibliotekę materiałów jako subskrypcję miesięczną. Wymaga to produktu typu biblioteka/autorski pakiet oraz uprawnienia do listy materiałów, a nie tylko do pojedynczego wpisu.

### ⬜ 39. Materiały w premium

Wybrane materiały mogą być dostępne w ramach premium. Model powinien wspierać regułę: `kupione bezpośrednio`, `dostępne z premium`, `dostępne z subskrypcji autora`.

### ⬜ 40. Preview materiału

Darmowy użytkownik powinien widzieć kartę, opis, autora, spis treści i ograniczony fragment. Pełna treść, pliki, wideo albo zadania praktyczne są dostępne po zakupie lub subskrypcji.

### 🟡 41. Rozliczenie autora materiału

Zakup materiału zewnętrznego autora tworzy checkout przypisany do konta autora w statusie wymagającym weryfikacji. Przyszła wypłata do autora albo szkoły nadal wymaga panelu autora i automatycznych rozliczeń. Materiały własne Drively nie tworzą wypłaty do zewnętrznego sprzedającego.

---

## 9. Zapis na kurs jako użycie centralnych płatności

### 🟡 42. Migracja `CoursePayment`

Obecny `CoursePayment` powinien zostać zastąpiony albo spięty z centralnym `PaymentOrder`. W pierwszym etapie można zostawić pole kompatybilne tylko jako odczytowy most dla panelu finansów, ale nowe płatności powinny powstawać w module `payments`.

### 🟡 43. Zamówienie kursu z pozycjami

Zapis na kurs tworzy już centralne zamówienie z pierwszą pozycją odpowiadającą opłacie za kurs. Docelowo zamówienie powinno obsłużyć więcej pozycji:

- cena bazowa kursu,
- wybrane dodatki,
- ewentualny rabat albo bonus promocyjny,
- prowizja platformy jako rozliczenie wewnętrzne, nie pozycja płacona przez użytkownika.

### ⬜ 44. Rezerwacja miejsca przed płatnością

Przemyśleć, czy zapis tworzy enrollment dopiero po sukcesie płatności, czy rezerwację z czasem wygaśnięcia. Obecny flow tworzy enrollment po sukcesie; przy realnym operatorze przyda się `CheckoutSession` z TTL.

### 🟡 45. Zwroty za kurs

Dodano model zwrotów i pierwsze zasady techniczne: pełny zwrot oznacza zamówienie jako `REFUNDED` oraz cofa dostęp, a częściowy zwrot oznacza `PARTIALLY_REFUNDED` bez automatycznego cofnięcia dostępu. Użytkownik może też utworzyć zgłoszenie płatnicze przy checkoutcie, w tym prośbę o zwrot, a staff może zaakceptować reklamację zwrotową i utworzyć powiązany demo-zwrot. Do wdrożenia zostają reguły prawno-produktowe, np. brak zwrotu po rozpoczęciu kursu i integracja tych decyzji z realnym operatorem.

---

## 10. Frontend i UX

### ⬜ 46. Wspólny checkout UI

Frontend powinien mieć jeden wzorzec checkoutu dla kursów, subskrypcji i materiałów. Różnić powinien się opis produktu, pozycje koszyka i return URL, a nie mechanizm płatności.

### ⬜ 47. Ekran wyboru planu teorii

Dodać stronę wyboru planu z wariantami: 14 dni, miesiąc, 3 miesiące, rok oraz premium. Strona powinna jasno pokazywać, co zostaje darmowe, a co jest płatne.

### ⬜ 48. Paywall komponenty

Dodać wspólne komponenty:

- `PaywallCard`,
- `PlanComparison`,
- `SubscriptionStatusCard`,
- `EntitlementGate`,
- `UpgradeCTA`.

Komponenty powinny być prezentacyjne; decyzja o dostępie pochodzi z backendu.

### 🟡 49. Konto użytkownika: płatności i subskrypcje

Dodać widok użytkownika z historią płatności, aktywnymi dostępami, statusem subskrypcji, anulowaniem odnowienia i linkami do faktur/rachunków, gdy będą dostępne.

### ✅ 50. Panel szkoły: prowizje i wypłaty

Panel finansów szkoły rozróżnia kwotę zapłaconą przez kursanta, prowizję platformy, opłatę operatora, kwotę należną szkole, providerowe rozliczenia i kwotę oczekującą po stronie operatora. Osobny widok rozliczeń pokazuje historię providerowych payoutów, transakcje składające się na saldo oraz kwotę po koszcie operatora. Do wdrożenia zostają automatyczne zlecanie wypłat i korekty po zwrotach.

---

## 11. Administracja i operacje

### 🟡 51. Panel administracyjny płatności

Django Admin ma listy modeli płatności, API ma pierwszą administracyjną kolejkę reklamacji z decyzją supportu i opcjonalnym demo-zwrotem, a endpoint `admin/operations/` zwraca pierwszy agregat monitoringu operacyjnego. Do domknięcia zostają dedykowane listy operacyjne dla zamówień, transakcji, subskrypcji, uprawnień, prowizji, wypłat, zdarzeń operatora i zwrotów.

### 🟡 52. Ręczne oznaczanie płatności

Dla trybu manualnego/adminowego umożliwić ręczne oznaczenie płatności jako opłaconej, odrzuconej albo zwróconej z obowiązkowym powodem. Obecny etap dodaje obsługę decyzji supportu na `PaymentComplaint` i potrafi utworzyć demo-zwrot po zaakceptowanej reklamacji zwrotowej, ale nie zmienia jeszcze ręcznie statusów checkoutu ani transakcji.

### 🟡 53. Monitoring błędów płatności

Dodano staffowy agregat `GET /api/v1/payments/admin/operations/`, który wykrywa przeterminowane i zbyt długo oczekujące checkouty, błędne albo zaległe zdarzenia operatora, otwarte reklamacje, zwroty wymagające uwagi, subskrypcje `PAST_DUE` oraz odrzucone płatności z ostatnich dni. Do dopięcia zostają automatyczne alerty, retry webhooków, szczegółowe listy drill-down i integracja z realnym operatorem.

### 🟡 54. Powiadomienia

System płatności jest już spięty z powiadomieniami platformowymi dla reklamacji: użytkownik dostaje potwierdzenie utworzenia zgłoszenia i decyzję supportu, a staff dostaje powiadomienie o nowej sprawie w kolejce. Do dopięcia zostają pozostałe zdarzenia płatnicze:

- płatność udana,
- płatność odrzucona,
- subskrypcja kończy się niedługo,
- odnowienie nieudane,
- dostęp wygasł,
- zwrot wykonany poza reklamacją,
- wypłata do szkoły/autora zrealizowana.

---

## 12. Seed, testy i dane demo

### 🟡 55. Seed planów, produktów, subskrypcji i wypłat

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

### 🟡 56. Testy modeli płatności

Dodano pierwsze testy zamówienia tworzonego przez checkout, statusu zamówienia oczekującego, idempotencji bez duplikowania zamówień, wymaganych zgód checkoutu, ręcznych grantów dostępu, anulowania odnowienia bez zwrotu, wygaszania subskrypcji po końcu okresu, pełnego i częściowego zwrotu oraz snapshotów opłaty operatora. Nadal do dodania zostają osobne testy produktów, cen, wielopozycyjnych zamówień i faktur.

### ⬜ 57. Testy paywalla teorii

Dodać testy:

- darmowy użytkownik może rozpocząć jedno podejście dziennie,
- drugie podejście tego samego dnia wymaga płatności,
- subskrybent ma nielimitowane podejścia,
- powrót do aktywnej sesji nie zużywa limitu,
- dostęp wygasa po końcu okresu,
- premium odblokowuje teorię i materiały premium.

### 🟡 58. Testy prowizji

Dodano testy wyboru domyślnej polityki, snapshotu prowizji, zaokrąglenia prowizji materiału, nadpisania domyślnej polityki bardziej szczegółową regułą źródłową oraz wyboru szczegółowej polityki opłaty operatora. Dodano testy procentowego rabatu, pełnego rabatu, samodzielnego kodu bonusowego, bonusu teorii po zakupie kursu, listy realizacji kodów użytkownika, warunków kodu w podglądzie, rezerwacji globalnego limitu przez oczekujący checkout oraz idempotentnego ponowienia checkoutu z kodem. Do dodania zostają testy minimalnej i maksymalnej prowizji oraz raportów kampanii promocyjnych.

### 🟡 59. Testy webhooków i idempotencji

Dodano testy idempotentnego tworzenia checkoutu, zapisu zdarzeń providera, podpisu demo-webhooka, przejścia pending do paid oraz powtórzonego dostarczenia tego samego eventu. Dodano też test wygaszania przeterminowanych checkoutów oczekujących bez nadawania dostępu. Do dodania zostają testy webhooka w złej kolejności, nieznanego provider reference, realnego podpisu PSP i ponownego przetworzenia po naprawieniu błędu.

---

## 13. Kolejność wdrażania

### ✅ 60. Etap 1 - fundament mock

Najpierw zbudować centralne modele produktów, cen, checkoutu, zamówień, transakcji, zdarzeń providera i uprawnień z demo providerem. Nie przepinać jeszcze wszystkich modułów naraz.

### ✅ 61. Etap 2 - teoria i limity

Podłączyć plany teorii, darmowy limit jednego egzaminu próbnego dziennie i paywall dla płatnych funkcji teorii.

### ✅ 62. Etap 3 - płatne materiały

Podłączyć zakup pojedynczego materiału i dostęp premium do wybranych materiałów.

### ✅ 63. Etap 4 - zapis na kurs

Przepiąć zapis na kurs z `CoursePayment` na centralny system, zachowując obecny UX i panel finansów.

### 🟡 64. Etap 5 - prowizje i wypłaty

Dodano polityki prowizji, snapshoty opłat operatora na checkoutach, rozliczenia sprzedających i widoki finansowe dla szkół. Wariant szkolny ma już szczegółowy widok rozliczeń operatora; panel autora, korekty i realna synchronizacja settlementów pozostają do wdrożenia.

### ⬜ 65. Etap 6 - realny operator

Dopiero po stabilnym mocku podłączyć realnego operatora płatności przez adapter. Realny operator nie powinien wymuszać zmian w teorii, kursach ani Strefie kierowcy.
