# Payments

Drively ma teraz centralny moduł płatności w `apps/payments`. Pierwsza implementacja jest nadal mockiem developerskim, ale kontrakt jest wspólny dla zapisu na kurs, usług dodatkowych szkoły, subskrypcji teorii, Drively Premium i płatnych materiałów w Strefie kierowcy.

Szerszy plan dalszego rozwoju jest w `docs/payments-backlog.md`.

## Aktualny zakres

Centralny system obejmuje:

1. katalog produktów i cen (`PaymentProduct`, `PaymentPrice`),
2. polityki prowizji (`PaymentCommissionPolicy`) oraz snapshot polityki na checkoutcie,
3. polityki opłat operatora (`PaymentProviderFeePolicy`) oraz snapshot kosztu PSP na checkoutcie,
4. sesje checkoutu (`PaymentCheckoutSession`) z opcjonalnym kluczem idempotencji,
5. zamówienia i pozycje zamówień (`PaymentOrder`, `PaymentOrderLine`) tworzone dla każdego checkoutu,
6. transakcje operatora (`PaymentTransaction`) jako pierwsze rozdzielenie statusu checkoutu od próby płatności,
7. dziennik zdarzeń operatora (`PaymentProviderEvent`) dla checkoutów, zamówień, transakcji, nadań dostępu, subskrypcji, anulowań odnowienia, zwrotów, dokumentów sprzedaży oraz demo-webhooków,
8. audyt zgód checkoutu (`PaymentCheckoutConsent`) dla subskrypcji i treści cyfrowych,
9. zwroty (`PaymentRefund`) z korektą statusu zamówienia oraz cofnięciem dostępu przy pełnym zwrocie,
10. dokumenty sprzedaży (`PaymentBillingDocument`) wystawiane automatycznie jako demo-rachunek po udanym checkoutcie,
11. samoobsługowe zgłoszenia płatnicze i reklamacyjne (`PaymentComplaint`) powiązane z checkoutem, anulowaniem przez użytkownika, decyzją supportu oraz opcjonalnym demo-zwrotem,
12. powiadomienia platformowe o statusach checkoutu, zwrotach, kończącym się okresie subskrypcji, wygaśnięciu subskrypcji oraz workflow reklamacji płatności,
13. staffowy monitoring operacyjny płatności z agregatem przeterminowanych checkoutów, błędnych zdarzeń operatora, otwartych reklamacji, zwrotów wymagających uwagi i subskrypcji `PAST_DUE`,
14. uprawnienia użytkownika (`PaymentEntitlement`) z rozróżnieniem źródła nadania,
15. ręczne granty dostępu dla promocji, wsparcia i danych demo,
16. kody promocyjne (`PaymentPromotionCode`) oraz realizacje (`PaymentPromotionRedemption`) dla rabatów, darmowych checkoutów, bonusowych dostępów i samodzielnych grantów,
17. mockowe subskrypcje (`PaymentSubscription`) z anulowaniem odnowienia bez automatycznego zwrotu oraz cyklicznym wygaszaniem po końcu okresu,
18. mock provider z kontrolowanymi scenariuszami sukcesu, odrzucenia, oczekiwania, dodatkowego potwierdzenia, anulowania i wygaśnięcia,
19. API produktów, checkoutów, podglądu, samodzielnej realizacji i historii użycia kodów promocyjnych, demo-webhooków, uprawnień, subskrypcji i podsumowania dostępu,
20. integrację z zapisem na kurs, usługami dodatkowymi szkoły, modułem teorii i płatnymi materiałami Strefy kierowcy,
21. prezentację prowizji i kwot netto w panelu finansów szkoły oraz eksporcie CSV,
22. konta sprzedających (`PaymentSellerAccount`) powiązane z kontem operatora płatności,
23. providerowe rozliczenia (`PaymentPayout`) widoczne w panelu szkoły.

Docelowy model dla kursów i materiałów marketplace zakłada split payment u operatora: środki szkoły albo autora trafiają na konto sprzedawcy obsługiwane przez operatora, a Drively otrzymuje wyłącznie prowizję platformową. Opłata operatora jest zapisywana osobno jako koszt PSP, żeby nie mieszać jej z prowizją Drively ani kwotą brutto płaconą przez użytkownika. Drively nie powinno przechowywać pieniędzy szkół jazdy na własnym rachunku. Nie ma jeszcze realnego operatora, webhooków z podpisem realnego PSP, automatycznych odnowień subskrypcji, pełnych plików PDF faktur, pełnej polityki reklamacyjnej ani synchronizacji realnych payoutów. Istnieje natomiast kontrolowany endpoint demo-webhooka przygotowujący model pod asynchroniczne potwierdzanie checkoutów, komenda wygaszająca przeterminowane checkouty oczekujące na płatność, komenda zamykająca subskrypcje po końcu opłaconego okresu oraz komenda tworząca przypomnienia o subskrypcjach kończących się w najbliższych dniach.

## Struktura kodu modułu płatności

Moduł płatności nie ma już monolitycznego `services.py`. Checkouty, lifecycle sesji, demo-provider i pozostałe obszary domenowe są wydzielone do osobnych modułów, a API, komendy, seed i testy importują je bezpośrednio z tych modułów. Aktualny podział workflow obejmuje:

- `apps/payments/catalog_sync.py` - synchronizację katalogu produktów, cen oraz polityk prowizji i opłat operatora,
- `apps/payments/checkouts/` - pakiet tworzenia checkoutów dla cen katalogowych, dynamicznych zakupów, kursów, usług szkoły i materiałów Strefy kierowcy; podzielony na typy wyniku, referencje operatora, walidację idempotencji, tworzenie sesji i specjalizowane checkouty,
- `apps/payments/checkout_lifecycle/` - pakiet lifecycle checkoutów; osobno obsługuje wygasanie sesji, demo-webhooki, ręczne rozstrzygnięcia administracyjne i aktualizację transakcji manualnych,
- `apps/payments/demo_provider.py` - statusy scenariuszy demo, podpis demo-webhooka i transakcje operatora,
- `apps/payments/statuses.py` - małe predykaty statusów checkoutu współdzielone między workflow,
- `apps/payments/events.py` - wspólne budowanie identyfikatorów i idempotentne zapisywanie zdarzeń operatora,
- `apps/payments/fees.py` - wybór polityk prowizji i opłat operatora oraz obliczanie snapshotów finansowych checkoutu,
- `apps/payments/consents.py` - definicje, walidację i audyt zgód wymaganych przy checkoutcie,
- `apps/payments/orders.py` - mapowanie statusów checkoutu na zamówienia oraz utrzymywanie pozycji zamówienia, w tym osobnych linii dla dodatków katalogowych kupowanych razem z kursem,
- `apps/payments/refunds.py` - tworzenie demo-zwrotów, aktualizację statusu zamówienia po zwrocie i cofanie dostępu po pełnym zwrocie,
- `apps/payments/complaints.py` - workflow zgłoszeń płatniczych, reklamacji, decyzji supportu i opcjonalnych zwrotów reklamacyjnych,
- `apps/payments/settlements.py` - podsumowania rozliczeń sprzedawców, payoutów i transakcji używane w panelu szkoły,
- `apps/payments/billing_documents.py` - numerację, dane nabywcy i wystawienie demo-rachunku po udanym checkoutcie,
- `apps/payments/notifications/` - pakiet powiadomień płatności podzielony na statusy checkoutu, zwroty, subskrypcje oraz reklamacje,
- `apps/payments/subscriptions.py` - tworzenie, anulowanie odnowienia i cykliczne wygaszanie subskrypcji,
- `apps/payments/promotions/` - pakiet walidacji, podglądu, rabatów, redempcji i samodzielnych grantów kodów promocyjnych,
- `apps/payments/entitlements/` - nadawanie dostępów po checkoutcie, ręczne granty, statusy teorii oraz zapytania aktywnych uprawnień,
- `apps/payments/operations.py` - podsumowanie operacyjne płatności dla panelu administracyjnego,
- `apps/payments/seller_accounts.py` - utrzymywanie kont sprzedających dla Drively, szkół i autorów materiałów,
- `apps/payments/money.py` - proste obliczenia kwot, prowizji i proporcji używane przez różne workflow,
- `apps/payments/exceptions.py` - wspólny wyjątek domenowy płatności.

Powiadomienia płatności są pakietem `apps/payments/notifications/`, żeby idempotencja metadanych, komunikaty statusów checkoutu, zwroty, przypomnienia subskrypcyjne i reklamacje nie rosły w jednym pliku. Publiczny import `from apps.payments.notifications import ...` pozostaje punktem wejścia dla workflow płatności i komend.

Modele Django są pakietem `apps/payments/models/`, żeby katalog, checkouty, zamówienia i rozliczenia nie rosły w jednym pliku. Publiczny import `from apps.payments.models import ...` pozostaje punktem wejścia dla reszty aplikacji. Podział obejmuje:

- `apps/payments/models/catalog.py` - produkty, ceny oraz polityki prowizji i opłat operatora,
- `apps/payments/models/checkouts.py` - sesje checkoutu, transakcje, zgody checkoutu i zdarzenia operatora,
- `apps/payments/models/orders.py` - zamówienia oraz pozycje zamówień,
- `apps/payments/models/refunds.py` - zwroty,
- `apps/payments/models/billing.py` - dokumenty sprzedaży,
- `apps/payments/models/promotions.py` - kody promocyjne i redempcje,
- `apps/payments/models/complaints.py` - zgłoszenia płatnicze i reklamacje,
- `apps/payments/models/access.py` - uprawnienia i subskrypcje,
- `apps/payments/models/sellers.py` - konta sprzedawców i payouty.

Serializery API są osobnym pakietem `apps/payments/serializers/`, żeby definicje requestów i odpowiedzi nie rosły w jednym pliku. Podział obejmuje:

- `apps/payments/serializers/base.py` - podstawowe serializery modeli płatności używane w wielu odpowiedziach,
- `apps/payments/serializers/checkout.py` - tworzenie checkoutów i pełna reprezentacja sesji checkoutu,
- `apps/payments/serializers/complaints.py` - zgłoszenia płatnicze i decyzje supportu,
- `apps/payments/serializers/admin.py` - administracyjne akcje ręcznego rozstrzygania i zwrotów,
- `apps/payments/serializers/promotions.py` - podgląd i realizacja kodów promocyjnych,
- `apps/payments/serializers/provider_events.py` - demo-webhook oraz zdarzenia operatora,
- `apps/payments/serializers/subscriptions.py` - subskrypcje i anulowanie odnowienia,
- `apps/payments/serializers/operations.py` - podsumowanie operacyjne płatności,
- `apps/payments/serializers/access.py` - podsumowanie dostępu użytkownika.

Widoki API są pakietem `apps/payments/views/`, żeby publiczne endpointy użytkownika, operacje admina i webhook demo nie rosły w jednym pliku. Import `from apps.payments.views import ...` pozostaje publicznym punktem wejścia dla `urls.py`, ale klasy są pogrupowane domenowo:

- `apps/payments/views/checkouts.py` - lista, tworzenie i szczegóły checkoutów użytkownika,
- `apps/payments/views/admin.py` - listy operacyjne admina, ręczne rozstrzygnięcia checkoutów i zwroty,
- `apps/payments/views/complaints.py` - użytkownikowe oraz administracyjne widoki reklamacji,
- `apps/payments/views/promotions.py` - podgląd, realizacja i historia kodów promocyjnych,
- `apps/payments/views/subscriptions.py` - subskrypcje i anulowanie odnowienia,
- `apps/payments/views/access.py` - uprawnienia i podsumowanie dostępu,
- `apps/payments/views/catalog.py` - lista produktów,
- `apps/payments/views/billing.py` - dokumenty sprzedaży użytkownika,
- `apps/payments/views/webhooks.py` - demo-webhook operatora.

Administracyjne endpointy katalogu i promocji również są rozbite na pakiety, bo rosną niezależnie od publicznych widoków checkoutu:

- `apps/payments/admin_catalog_views/` - administracja produktami, cenami, politykami prowizji, politykami opłat operatora, kontami sprzedawców i payoutami,
- `apps/payments/admin_promotion_views/` - administracja kodami promocyjnymi i historią ich użycia,
- `apps/payments/admin_api.py` - wspólne helpery limitowania list i filtrowania query params używane przez administracyjne widoki płatności.

Routing płatności zostaje w `apps/payments/urls.py`, ale jest podzielony na jawne grupy URL-i: webhook demo, publiczny katalog, checkouty użytkownika, dostęp i subskrypcje, promocje użytkownika, administrację katalogiem, administrację checkoutami, operacje admina, administrację promocjami oraz reklamacje admina. Ścieżki API pozostają bez zmian, a podział ma tylko ograniczać rozrost jednej listy `urlpatterns`.

Panel Django admin płatności jest pakietem `apps/payments/admin/`, żeby konfiguracja modeli nie rosła w jednym pliku. Podział obejmuje katalog i polityki finansowe, checkouty i zdarzenia operatora, zamówienia, dokumenty sprzedaży, reklamacje, uprawnienia/subskrypcje oraz konta sprzedawców i payouty.

Testy powinny podążać za tym podziałem. Wspólne helpery checkoutowe są w `tests/payments/helpers.py`, a materiały Strefy kierowcy używane w testach checkoutu są w `tests/payments/checkout_materials.py`. Scenariusze checkoutu są rozdzielone na podstawowy przepływ w `tests/payments/test_checkout.py`, rabaty checkoutu w `tests/payments/test_checkout_promotion_discounts.py`, preview kodów w `tests/payments/test_promotion_previews.py`, limity użyć w `tests/payments/test_promotion_limits.py`, samodzielne kody w `tests/payments/test_standalone_promotions.py`, bonusy kursowe w `tests/payments/test_course_promotion_bonus.py`, zwroty i wygasanie w `tests/payments/test_checkout_refunds_expiration.py`, dostęp po zakupie w `tests/payments/test_checkout_access.py`, webhook demo w `tests/payments/test_checkout_webhooks.py` oraz dokumenty sprzedaży w `tests/payments/test_billing_documents.py`. Reklamacje płatności są testowane w osobnych plikach dla tworzenia, anulowania, decyzji admina i refundów, a współdzielone setupy zostają w `tests/payments/complaint_helpers.py`. Dzięki temu pojedynczy plik testów nie przejmuje kolejnych niezależnych obszarów.

## Produkty MVP

Katalog produktów jest seedowany migracją `apps/payments/migrations/0001_initial.py`, domyślne polityki prowizji migracją `0007_commission_policies.py`, a domyślna polityka opłaty operatora migracją `0013_provider_fee_policies.py`. Seed demo synchronizuje te zestawy danych przez `sync_payment_catalog()` i rozdziela dane prezentacyjne na `apps/common/demo_seed/payment_promotions.py`, `apps/common/demo_seed/payment_showcase.py` oraz `apps/common/demo_seed/school_service_showcase.py`, żeby `runner.py` pozostał orkiestratorem. Dane demo obejmują checkouty w statusach `SUCCEEDED`, `FAILED`, `PENDING`, `REQUIRES_ACTION`, `CANCELLED` i `EXPIRED`, aktywne, wygasłe, anulowane i wymagające płatności subskrypcje, demo-rachunki oraz fakturę anulowaną, otwarte, odrzucone, anulowane i zaakceptowane reklamacje, pełny zwrot po reklamacji, częściowy zwrot materiału oraz zwroty `PENDING`/`FAILED`, wypłaty szkoły w statusach `PAID`, `DRAFT`, `PENDING`, `FAILED` i `CANCELLED`, ręczny grant teorii, koszyk standalone usług szkoły dla `new@drively.com` oraz kody `THEORY20`, `MATERIAL100`, `PREMIUM3`, `KURS-TEORIA7`, `TEORIA5`, `PREMIUM30`, `ARCHIWUM10` i `LIMIT1`. Dzięki temu można pokazać historię zakończonego dostępu, ręcznie nadany dostęp, rabat procentowy i kwotowy, pełną zniżkę, samodzielny trial Premium, bonus teorii po zakupie kursu oraz komunikaty dla wygasłych albo wyczerpanych kampanii.

Aktualne produkty:

- `course-enrollment` - jednorazowy zapis na kurs prawa jazdy,
- `school-service` - jednorazowy zakup usług dodatkowych szkoły,
- `theory-access` - subskrypcja modułu teorii,
- `drively-premium` - subskrypcja premium obejmująca teorię i materiały premium,
- `driver-zone-material-lifetime` - jednorazowy zakup materiału edukacyjnego przez Drively.

Aktualne ceny teorii:

- `theory-14-days` - 2 tygodnie, 10 PLN,
- `theory-monthly` - miesiąc, 15 PLN,
- `theory-quarterly` - 3 miesiące, 30 PLN,
- `theory-yearly` - rok, 75 PLN.

Aktualne ceny premium:

- `premium-monthly` - miesiąc,
- `premium-yearly` - rok.

## Status checkoutu, zamówienia i transakcje

`PaymentCheckoutSession` opisuje intencję checkoutu i wynik potrzebny produktom Drively. `PaymentOrder` jest jawny snapshotem zamówienia, kwot i źródła, a `PaymentOrderLine` zapisuje pozycje koszyka. Dla prostych checkoutów powstaje jedna linia, a dla kursu z dodatkami i koszyka usług szkoły powstają osobne linie dla każdej pozycji. `PaymentTransaction` opisuje pojedynczą próbę płatności u operatora. W mocku tworzymy jedną transakcję dla każdej sesji, ale model jest przygotowany pod późniejsze ponowienia płatności i webhooki. Checkout, zamówienie, transakcja i zwrot zapisują też `provider_fee_amount`, czyli techniczny koszt operatora, osobny od prowizji platformy.

Obsługiwane statusy checkoutu:

- `PENDING` - checkout czeka na potwierdzenie operatora,
- `REQUIRES_ACTION` - operator wymaga dodatkowego działania użytkownika,
- `SUCCEEDED` - płatność zakończona sukcesem i można nadać uprawnienia,
- `FAILED` - płatność odrzucona,
- `CANCELLED` - użytkownik przerwał checkout,
- `EXPIRED` - sesja wygasła bez płatności.

Uprawnienia i subskrypcje powstają tylko dla statusu `SUCCEEDED`. Statusy oczekujące, anulowane, wygasłe i odrzucone zostawiają dostęp zablokowany. Status zamówienia jest mapowany z checkoutu: `SUCCEEDED` daje `PAID`, statusy końcowe negatywne dają odpowiednio `FAILED`, `CANCELLED` albo `EXPIRED`, a `PENDING` i `REQUIRES_ACTION` pozostawiają zamówienie w `PENDING_PAYMENT`.

Checkouty `PENDING` i `REQUIRES_ACTION` mają `expires_at`. Komenda `expire_payment_checkouts` zamyka przeterminowane sesje jako `EXPIRED`, aktualizuje ostatnią transakcję na `EXPIRED`, zamyka zamówienie jako `EXPIRED` i zapisuje zdarzenie `CHECKOUT_EXPIRED`. Wygaszenie nie nadaje dostępu i nie tworzy subskrypcji.

## API

Endpointy centralnego systemu:

```text
POST /api/v1/payments/provider-events/demo/
GET  /api/v1/payments/products/
GET  /api/v1/payments/billing-documents/
GET  /api/v1/payments/checkout-sessions/
POST /api/v1/payments/checkout-sessions/
GET  /api/v1/payments/checkout-sessions/<uuid>/
GET  /api/v1/payments/checkout-sessions/<uuid>/complaints/
POST /api/v1/payments/checkout-sessions/<uuid>/complaints/
POST /api/v1/payments/checkout-sessions/<uuid>/complaints/<uuid>/cancel/
GET  /api/v1/payments/admin/complaints/
POST /api/v1/payments/admin/complaints/<uuid>/resolve/
GET  /api/v1/payments/entitlements/
POST /api/v1/payments/promotion-codes/preview/
POST /api/v1/payments/promotion-codes/redeem/
GET  /api/v1/payments/promotion-redemptions/
GET  /api/v1/payments/subscriptions/
POST /api/v1/payments/subscriptions/<uuid>/cancel/
GET  /api/v1/payments/access/
```

Operacyjnie dostępne są też komendy Django:

```bash
python manage.py expire_payment_checkouts --batch-size 100
python manage.py expire_payment_subscriptions --batch-size 100
python manage.py notify_payment_subscriptions --ending-soon-days 3 --batch-size 100
```

Komendy są przeznaczone do uruchamiania cyklicznego w środowisku developerskim lub docelowo przez scheduler. Pierwsza zamyka przeterminowane checkouty oczekujące na płatność, druga wygasza aktywne subskrypcje, których opłacony okres już się zakończył, a trzecia tworzy idempotentne powiadomienia o subskrypcjach kończących się w najbliższych dniach.

Checkout planu subskrypcyjnego z opcjonalnym kodem promocyjnym:

```json
{
  "priceCode": "theory-monthly",
  "idempotencyKey": "checkout-unique-click-id",
  "promotionCode": "THEORY20",
  "acceptedConsents": [
    "TERMS_AND_CONDITIONS",
    "REFUND_POLICY",
    "DIGITAL_CONTENT_ACCESS",
    "SUBSCRIPTION_RENEWAL"
  ]
}
```

Podgląd kodu promocyjnego przed utworzeniem checkoutu:

```json
{
  "code": "THEORY20",
  "priceCode": "theory-monthly"
}
```

Endpoint `POST /api/v1/payments/promotion-codes/preview/` zwraca kwotę przed rabatem, wyliczony rabat, kwotę końcową, dane produktu oraz ewentualny bonusowy dostęp. Nie tworzy `PaymentCheckoutSession` ani `PaymentPromotionRedemption`, więc sprawdzanie kodu nie rezerwuje jego użycia. Ten sam endpoint obsługuje też podgląd kodu dla materiału (`sourceType=driver_zone_material`), kursu (`sourceType=course_enrollment`, `sourceUuid`, `amount`) oraz usługi szkoły (`sourceType=school_service`, `sourceUuid`, `quantity`).

Checkout płatnego materiału w Strefie kierowcy:

```json
{
  "sourceType": "driver_zone_material",
  "sourceUuid": "...",
  "idempotencyKey": "checkout-unique-click-id",
  "acceptedConsents": [
    "TERMS_AND_CONDITIONS",
    "REFUND_POLICY",
    "DIGITAL_CONTENT_ACCESS"
  ]
}
```

Checkout usługi dodatkowej szkoły:

```json
{
  "sourceType": "school_service",
  "sourceUuid": "...",
  "quantity": 10,
  "idempotencyKey": "checkout-unique-click-id",
  "acceptedConsents": [
    "TERMS_AND_CONDITIONS",
    "REFUND_POLICY"
  ]
}
```


Samodzielna realizacja kodu bonusowego, który nie tworzy checkoutu, tylko nadaje dostęp promocyjny:

```json
{
  "code": "PREMIUM3"
}
```

Kody promocyjne obsługują kilka wariantów: rabat procentowy, rabat kwotowy, `100%` zniżki, samodzielny grant dostępu oraz bonusowy dostęp po zakupie. Przykład: kod przy zakupie kursu może nie obniżać ceny, ale po statusie `SUCCEEDED` nadać użytkownikowi `7` dni teorii. Checkout zapisuje `promotion_code`, `promotion_discount_amount`, snapshot kodu, warunki kampanii oraz `PaymentPromotionRedemption`, więc późniejsza zmiana zasad kampanii nie zmienia historii zamówienia. Endpoint podglądu zwraca też ograniczenia kodu, m.in. minimalną kwotę, ważność, produkt, cenę, źródło oraz limity użyć. Limity globalne są liczone także po realizacjach w statusie `APPLIED`, więc oczekujący checkout rezerwuje kod do czasu sukcesu, anulowania albo wygaśnięcia. Endpoint `GET /api/v1/payments/promotion-redemptions/` zwraca wyłącznie realizacje zalogowanego użytkownika, w tym samodzielne bonusy i kody użyte przy checkoutach.

Zgłoszenie płatnicze albo reklamacyjne powiązane z checkoutem:

```json
{
  "complaintType": "REFUND_REQUEST",
  "subject": "Prośba o zwrot płatności",
  "message": "Opis sprawy widoczny dla supportu i audytowany przy checkoutcie.",
  "requestedAmount": 1500
}
```

`PaymentComplaint` jest audytowalnym kanałem zgłoszenia użytkownika do supportu. Kwota jest zapisywana w najmniejszej jednostce waluty checkoutu, a dostęp do endpointów użytkownika jest ograniczony do właściciela sesji. Użytkownik może anulować zgłoszenie w statusie `NEW` albo `IN_REVIEW`, a staff może przeglądać kolejkę administracyjną i oznaczać sprawy jako `IN_REVIEW`, `RESOLVED`, `REJECTED` albo `CANCELLED` z notatką decyzji. Przy zaakceptowanej prośbie o zwrot staff może od razu utworzyć demo-zwrot w dostępnym limicie płatności; rekord `PaymentComplaint.refund` wiąże decyzję reklamacyjną z `PaymentRefund`. Zmiany statusu zapisują `handled_by`, `handled_at`, `resolved_at` dla statusów końcowych oraz zdarzenie audytowe `COMPLAINT_UPDATED`. Utworzenie zgłoszenia tworzy też powiadomienie platformowe dla użytkownika i staffu, a decyzja supportu powiadamia właściciela płatności linkiem do szczegółów checkoutu.

Endpoint `GET /api/v1/payments/admin/operations/` jest staffowym agregatem monitoringu operacyjnego. Zwraca sekcje z licznikami przeterminowanych checkoutów oczekujących, checkoutów oczekujących zbyt długo, błędnych i nieprzetworzonych zdarzeń operatora, otwartych reklamacji, zwrotów w statusie `PENDING`/`FAILED`, subskrypcji `PAST_DUE` oraz ostatnich odrzuconych płatności. Ten widok nie zmienia stanu płatności; wskazuje, które procesy wymagają uruchomienia komendy, sprawdzenia operatora albo obsługi supportu.

Backend wymaga zgód dla subskrypcji i materiałów cyfrowych tworzonych przez publiczny endpoint checkoutu. Definicje wymaganych zgód są zwracane także przy produktach jako `requiredConsents`, a zaakceptowane zgody są utrwalane jako `PaymentCheckoutConsent` z wersją, treścią komunikatu, datą, user agentem i adresem IP.

W testach i seedach można wymusić scenariusz mockowej płatności:

```json
{
  "priceCode": "theory-monthly",
  "paymentScenario": "failure"
}
```

Obsługiwane wartości `paymentScenario` dla centralnego checkoutu: `success`, `failure`, `pending`, `requires_action`, `cancelled`, `expired`. Scenariusze `pending` i `requires_action` można domknąć demo-webhookiem, np. zdarzeniem `CHECKOUT_SUCCEEDED`. Zapis na kurs nadal przyjmuje tylko `success` i `failure`, dopóki nie powstanie osobny flow rezerwacji miejsca przed potwierdzeniem płatności.


## Idempotencja i zdarzenia operatora

`POST /api/v1/payments/checkout-sessions/` przyjmuje opcjonalne pole `idempotencyKey`. Jeśli ten sam użytkownik ponowi żądanie z tym samym kluczem, backend zwróci istniejącą sesję checkoutu zamiast tworzyć drugi checkout, drugą transakcję, drugą subskrypcję albo zdublowane uprawnienie. Klucz jest unikalny w obrębie użytkownika i nie jest wymagany dla starszych albo ręcznych wywołań.

Każdy nowy checkout zapisuje zdarzenia `PaymentProviderEvent` dla:

- utworzenia checkoutu,
- utworzenia zamówienia,
- utworzenia transakcji,
- nadania uprawnienia,
- utworzenia subskrypcji.

Anulowanie odnowienia subskrypcji zapisuje `SUBSCRIPTION_CANCELLED` z informacją, że użytkownik zachowuje dostęp do końca opłaconego okresu i że nie utworzono automatycznego zwrotu. Cykliczne wygaśnięcie po końcu okresu zapisuje `SUBSCRIPTION_EXPIRED`, zamyka subskrypcję oraz wygasza powiązane uprawnienia czasowe. Mockowy zwrot zapisuje zdarzenia `REFUND_CREATED` i `REFUND_SUCCEEDED`, a zgłoszenia płatnicze zapisują `COMPLAINT_CREATED` oraz `COMPLAINT_UPDATED`, dzięki czemu przepływ korekty płatności i decyzji supportu ma ten sam audit trail co checkout.

Dziennik zdarzeń jest pierwszym, lokalnym audit trail pod realne webhooki. Demo endpoint `POST /api/v1/payments/provider-events/demo/` przyjmuje podpis `X-Drively-Demo-Signature`, zapisuje idempotentne zdarzenie operatora i potrafi przeprowadzić checkout `PENDING` albo `REQUIRES_ACTION` do statusu `SUCCEEDED`, `FAILED`, `CANCELLED` albo `EXPIRED`. Dla sukcesu aktualizuje transakcję, zamówienie oraz nadaje uprawnienia i subskrypcję. Cykliczna komenda `expire_payment_checkouts` zapisuje `CHECKOUT_EXPIRED` dla sesji, które przekroczyły `expires_at` bez potwierdzenia operatora. Ten endpoint i komenda są kontrolowanym mockiem developerskim; docelowo adapter realnego PSP musi mieć własną weryfikację podpisu, mapowanie payloadów, kolejkę ponownego przetwarzania i scheduler wygaszania.

## Uprawnienia

Płatność nie powinna bezpośrednio sterować UI. Udany checkout tworzy uprawnienia:

- `theory.full_access` - pełny dostęp do modułu teorii,
- `premium.full_access` - Drively Premium,
- `driver_zone.material.<uuid>` - dożywotni dostęp do konkretnego materiału,
- `course.enrollment.<uuid>` - audytowe uprawnienie powiązane z zapisem na kurs.

`PaymentEntitlement` rozróżnia teraz źródło nadania w `grant_source`: `CHECKOUT`, `MANUAL`, `PROMOTION` albo `SUPPORT`. Checkouty zapisują `CHECKOUT` i provider reference, a serwis `grant_manual_entitlement()` pozwala nadać dostęp bez płatności z powodem, referencją, opcjonalnym administratorem oraz zdarzeniem audytowym `PaymentProviderEvent` z providerem `MANUAL`. `PaymentPromotionCode` korzysta z tego samego mechanizmu dla samodzielnych kodów i bonusów po zakupie, ale dodatkowo zapisuje realizację kodu w `PaymentPromotionRedemption`. Dzięki temu promocje, granty supportu i korekty obsługi są widoczne inaczej niż zakupione dostępy.

Backend sprawdza uprawnienia niezależnie od frontendu. To jest ważne szczególnie dla modułu teorii i płatnych materiałów.

## Zwroty

`PaymentRefund` zapisuje korektę płatności bez usuwania historycznego checkoutu, zamówienia ani transakcji. Pierwszy wariant zwrotu jest mockiem developerskim tworzonym po stronie serwisu. Może zostać uruchomiony przez decyzję supportu na `PaymentComplaint`, dzięki czemu reklamacja, audyt i korekta płatności są powiązane jednym checkoutem. Zwrot zapisuje:

- źródłową sesję checkoutu, zamówienie i transakcję,
- konto sprzedającego, jeśli płatność była marketplace,
- kwotę brutto zwrotu, zwracaną prowizję platformy, zwracaną opłatę operatora i korektę części sprzedawcy,
- status, powód, provider reference i datę przetworzenia.

Pełny zwrot oznacza zamówienie jako `REFUNDED`, cofa aktywne uprawnienia z tego checkoutu, anuluje powiązaną subskrypcję i ustawia `access_granted=false`. Częściowy zwrot oznacza zamówienie jako `PARTIALLY_REFUNDED`, ale nie odbiera dostępu, bo decyzja produktowo-prawna wymaga osobnej polityki. Utworzenie demo-zwrotu tworzy powiadomienie `payment_refund`, które prowadzi użytkownika do szczegółów płatności.

## Dokumenty sprzedaży

Udany checkout wystawia teraz demo-rachunek w `PaymentBillingDocument`. Dokument zapisuje numer, typ, status, dane nabywcy, datę wystawienia, datę sprzedaży, kwotę, walutę, provider reference oraz powiązane zamówienie. Numer ma format `DRV/R/RRRR/MM/<checkout>`, a wystawienie zapisuje zdarzenie `BILLING_DOCUMENT_ISSUED` w `PaymentProviderEvent`. Ten etap nie generuje jeszcze PDF ani nie integruje się z realnym systemem fakturowania; jest to audytowy snapshot sprzedaży, który frontend może pokazać w historii płatności i na stronie statusu checkoutu.

Endpoint `GET /api/v1/payments/billing-documents/` zwraca dokumenty tylko dla zalogowanego użytkownika. Te same dane są również osadzone w serializerze `PaymentCheckoutSession` jako `billingDocuments`, żeby widoki checkoutu nie musiały wykonywać osobnego żądania. Prośba o fakturę nadal może przejść przez `PaymentComplaint` typu `INVOICE_REQUEST`, bo docelowe wystawienie faktury z danymi firmowymi i plikiem PDF będzie osobnym workflow.

## Powiadomienia płatnicze

Backend tworzy platformowe powiadomienia dla użytkownika przy terminalnych statusach checkoutu: `SUCCEEDED`, `FAILED`, `CANCELLED` i `EXPIRED`. Dla checkoutów domykanych przez demo-webhook powiadomienie powstaje dopiero po przejściu ze statusu oczekującego do terminalnego. Znacznik w `PaymentCheckoutSession.metadata.notifications` zapobiega duplikatom przy ponowionym przetwarzaniu zdarzenia.

Osobne typy powiadomień obejmują:

- `payment_status` - status checkoutu i link do `/platnosci/<uuid>/`,
- `payment_refund` - wykonany demo-zwrot i link do płatności,
- `payment_subscription` - kończący się lub wygasły okres subskrypcji,
- `payment_complaint` - reklamacje płatności i decyzje supportu.

## Subskrypcje

Udany checkout produktu z `access_mode = SUBSCRIPTION` tworzy rekord `PaymentSubscription`. Subskrypcja zapisuje:

- użytkownika, produkt i cenę,
- źródłową sesję checkoutu,
- bieżący okres rozliczeniowy,
- status,
- flagę `cancel_at_period_end`,
- datę i powód anulowania odnowienia.

Anulowanie w mocku nie odbiera dostępu natychmiast i nie tworzy automatycznego zwrotu. Użytkownik zachowuje aktywne uprawnienie do końca opłaconego okresu, a rekord subskrypcji zapisuje `cancel_at_period_end=true`, `cancellationPolicy=access_until_period_end_no_refund`, `accessRetainedUntil` i `refundCreated=false`.

Komenda `notify_payment_subscriptions` wyszukuje aktywne subskrypcje kończące się w wybranym oknie, domyślnie w ciągu 3 dni, tworzy platformowe powiadomienie dla użytkownika i zapisuje audyt `SUBSCRIPTION_ENDING_SOON`. Powiadomienie jest idempotentne dzięki znacznikowi w `PaymentSubscription.metadata`, więc cykliczny scheduler nie powiela wpisów w skrzynce.

Komenda `expire_payment_subscriptions` wygasza subskrypcje w statusie `ACTIVE`, których `current_period_end` minął. Operacja ustawia status subskrypcji na `EXPIRED`, oznacza powiązane uprawnienia czasowe jako `EXPIRED`, wyłącza `access_granted` na źródłowym checkoutcie, jeśli nie ma już aktywnych uprawnień z tej sesji, zapisuje zdarzenie `SUBSCRIPTION_EXPIRED` oraz tworzy powiadomienie o wygaśnięciu dostępu. To domyka obecny mock bez automatycznych odnowień; docelowe odnowienia i komunikacja z operatorem zostają w adapterze providerowym.

## Moduł teorii

Darmowy użytkownik może wykonać jedno podejście do egzaminu próbnego dziennie. Po wykorzystaniu limitu `POST /api/v1/theory/exam-sessions/` zwraca `403` z kodem `theory-daily-free-exam-limit`.

Funkcje płatne wymagające `theory.full_access` albo `premium.full_access`:

- pytania w kategoriach,
- odpowiedzi w quizach kategorii,
- szybka powtórka,
- odpowiedzi w szybkiej powtórce,
- lista błędów,
- poprawianie błędów.

`GET /api/v1/payments/access/` zwraca aktualny stan dostępu i dzienny limit darmowego egzaminu próbnego.

## Zapis na kurs

Publiczny zapis na kurs używa teraz centralnego checkoutu przez `create_course_enrollment_checkout()`. `CoursePayment` pozostaje projekcją finansową dla istniejącego panelu szkoły i historii zapisów.

Domyślna prowizja platformy od zapisu na kurs wynosi `1,5%`, a domyślna opłata operatora demo wynosi `1,2%`. Dla każdej sesji i powiązanego zamówienia utrwalany jest snapshot:

- `platform_commission_rate`,
- `platform_fee_amount`,
- `provider_fee_policy`,
- `provider_fee_policy_snapshot`,
- `provider_fee_amount`,
- `seller_amount`.

Dzięki temu późniejsza zmiana polityki prowizji albo opłaty operatora nie zmieni historycznych rozliczeń. Panel finansów szkoły czyta powiązaną sesję checkoutu po `provider_reference` i pokazuje osobno kwotę brutto, prowizję Drively, opłatę operatora oraz kwotę należną sprzedawcy. Dla starszych płatności bez centralnej sesji checkoutu kwota należna szkole jest równa kwocie płatności, a prowizja i opłata operatora wynoszą `0`.

`seed_demo_data` tworzy dla AUTOWERA pełniejszy przekrój płatności kursowych: udane checkouty dla opłaconych kursów, odrzuconą płatność pierwszego kursu, oczekujące ponowienie, dopłatę wymagającą działania 3-D Secure, częściowy zwrot za niewykorzystane jazdy doszkalające, oczekujący zwrot do ręcznej weryfikacji oraz reklamacje typu `REFUND_REQUEST` i `INVOICE_REQUEST`. `CoursePayment` nadal pozostaje prostą projekcją ze statusami `SUCCEEDED` / `FAILED`; oczekiwanie, ponowienia i korekty mieszkają w centralnym module płatności.

Każdy nowy checkout zapisu na kurs jest przypisany do konta sprzedającego szkoły (`PaymentSellerAccount` z `source_type = school`). Konto przechowuje demo identyfikator konta operatora, status onboardingu i model `PROVIDER_SPLIT`, żeby od początku komunikować, że środki szkoły rozdziela operator płatności, a nie Drively. Panel finansów pokazuje sprzedaż brutto, prowizję Drively, opłatę operatora, kwotę należną szkole i providerowe statusy rozliczeń bez wniosku o wypłatę z Drively.

## Strefa kierowcy

Materiały edukacyjne oznaczone jako płatne albo freemium i pośredniczone przez Drively (`isDrivelyIntermediated`) mogą być kupowane przez centralny checkout. Po zakupie użytkownik dostaje uprawnienie `driver_zone.material.<uuid>`. Aktywne `premium.full_access` odblokowuje również płatne materiały premium obsługiwane przez platformę.

Serializer postów zwraca pola:

- `requiresPayment`,
- `hasAccess`,
- `paymentSourceType`.

## Konta sprzedających i rozliczenia operatora

`PaymentSellerAccount` jest centralnym kontem rozliczeniowym sprzedawcy u operatora płatności. Aktualnie obsługuje typy:

- `PLATFORM` - Drively jako właściciel produktu,
- `SCHOOL` - szkoła jazdy otrzymująca swoją część płatności za kurs,
- `AUTHOR` - autor materiałów w Strefie kierowcy.

Konto sprzedawcy przechowuje też `provider`, `provider_account_id`, `onboarding_status`, `settlement_model` i flagę `payouts_managed_by_provider`. Dla szkół i autorów ustawiamy model `PROVIDER_SPLIT`: operator płatności rozdziela środki między sprzedawcę i Drively, więc Drively nie przyjmuje pieniędzy sprzedawcy na własny rachunek.

`PaymentPayout` zapisuje providerowe rozliczenie za okres: kwotę brutto, prowizję platformy, opłatę operatora, kwotę należną sprzedawcy i kwotę rozliczoną przez operatora. Rekord jest lokalną kopią/statusowym snapshotem z operatora, a nie wnioskiem szkoły o wypłatę z Drively. Demo seed AUTOWERA tworzy jedną zamkniętą paczkę `PAID` oraz jedną nadchodzącą paczkę `PENDING`, żeby panel finansów miał zarówno rozliczoną historię, jak i kwoty oczekujące po stronie operatora.

Panel szkoły ma osobny widok rozliczeń korzystający z endpointu `GET /api/v1/schools/memberships/<school_uuid>/finances/settlement/`. Widok pokazuje providerowe rozliczenia, transakcje składające się na saldo, status onboardingu konta operatora i rozbicie: rozliczone przez operatora, zaplanowane przez operatora oraz oczekujące po stronie operatora po odjęciu opłaty operatora. Nie ma endpointu wniosku o wypłatę z Drively.

## Prowizje

`PaymentCommissionPolicy` przechowuje aktywne reguły prowizji. Reguła może dotyczyć typu produktu oraz opcjonalnie konkretnego źródła, np. jednego materiału autora albo jednej szkoły. Resolver wybiera najbardziej szczegółową aktywną politykę, a checkout utrwala snapshot:

- `commission_policy`,
- `commission_policy_snapshot`,
- `platform_commission_rate`,
- `platform_fee_amount`,
- `seller_amount`.

Domyślne polityki seedowane w migracji i seedzie demo:

- zapisy na kurs: `1,5%`,
- usługi dodatkowe szkoły: `1,5%`,
- materiały Strefy kierowcy: `10%`,
- subskrypcje teorii i premium: `0%`, bo są produktami platformy.

## Opłaty operatora

`PaymentProviderFeePolicy` przechowuje techniczne reguły kosztu operatora płatności. Reguła może dotyczyć providera, typu produktu oraz opcjonalnie konkretnego źródła, podobnie jak polityka prowizji platformy. Checkout utrwala snapshot:

- `provider_fee_policy`,
- `provider_fee_policy_snapshot`,
- `provider_fee_amount`.

Domyślna polityka demo ma kod `demo-provider-fee-default` i stawkę `1,2%`. Opłata operatora nie jest prowizją Drively i nie zwiększa kwoty brutto płaconej przez użytkownika. `seller_amount` nadal oznacza część należną sprzedawcy po prowizji Drively, a `providerNetAmount` w widokach rozliczeń pokazuje kwotę po dodatkowym koszcie operatora. Dzięki temu możemy osobno raportować przychód Drively, część sprzedawcy i techniczny koszt PSP.

Premium obejmuje wyłącznie pakiety i materiały należące do Drively, więc nie tworzy dodatkowego podziału przychodu z zewnętrznymi autorami. Aktualny panel finansów szkoły pokazuje snapshot prowizji, opłatę operatora, kwotę należną sprzedawcy i providerowy agregat konta sprzedającego. Zwroty odejmują korekty od agregatu sprzedawcy, a zaakceptowana reklamacja zwrotowa może utworzyć taki demo-zwrot i wysłać powiadomienie platformowe do użytkownika. Do kolejnych etapów zostają panel autora, powiadomienia o innych zdarzeniach płatniczych i pełna synchronizacja settlementów operatora.

## Katalog usług szkoły a płatności

`SchoolService` jest podłączony do centralnego checkoutu jako produkt `school-service` i `sourceType=school_service`. Backendowa logika przygotowania koszyka usług szkoły znajduje się w `apps/payments/checkouts/school_services.py`, a wspólny eksport pozostaje w `apps/payments/checkouts/__init__.py`. Dzięki temu `apps/payments/checkouts/specialized.py` obsługuje już tylko kursy i materiały Strefy kierowcy.

Checkout jest dostępny tylko dla aktywnych usług z `available_standalone=true`, sprawdza `min_quantity` / `max_quantity`, przelicza cenę jednostkową z rabatami ilościowymi i zapisuje w metadanych snapshot `serviceItems`. Każda pozycja koszyka zawiera:

- `uuid`,
- `name`,
- `serviceType`,
- `fulfillmentType`,
- `purchaseContext=STANDALONE`,
- `quantity`,
- `unitLabel`,
- `unitPrice`,
- `totalPrice`,
- `hasSchoolCourse`.

Dla pojedynczej usługi backend utrzymuje także skrócony snapshot `serviceUuid`, `quantity`, `unitPrice` i `serviceAmount`, żeby istniejące widoki płatności nadal miały prosty dostęp do najważniejszych danych. Jeżeli użytkownik ma aktywny albo zakończony kurs w tej szkole, checkout używa ceny i progów z kontekstu kursanta (`course_addon_price` oraz `course_addon_discount_rules`). Pozostałe osoby dostają cenę publiczną (`standalone_price` oraz `standalone_discount_rules`).

Po udanym checkoutcie standalone powstaje standardowe `PaymentOrder`, osobna linia zamówienia dla każdej pozycji koszyka, a użytkownik otrzymuje techniczne uprawnienie `school.service.<service_uuid>` dla każdej kupionej usługi. `seed_demo_data` tworzy gotowy udany checkout tego typu dla `new@drively.com`, żeby można było prezentować koszyk usług szkoły, zamówienia usług i saldo jazd bez ręcznego przechodzenia płatności. Równolegle backend tworzy domenowy `SchoolServiceOrder`, a dla usług z `fulfillment_type=DRIVING_HOUR_BALANCE` także `DrivingHourBalance`, które może zostać użyte do zaplanowania jazdy bez pełnego kursu. `SchoolServiceOrder.total_amount` korzysta z kwoty opłaconej po proporcjonalnym rozdzieleniu rabatu promocyjnego, a w metadanych zachowuje `grossTotalAmount`, `paidTotalAmount` i `promotionDiscountAmount`, żeby panel szkoły widział zarówno cennikową wartość usługi, jak i realnie opłaconą kwotę. `SchoolServiceOrder` przechowuje również niezależny status realizacji (`fulfillment_status`) i notatkę szkoły. Usługi automatyczne, takie jak saldo godzin, są oznaczane jako `COMPLETED`, a usługi ręczne startują jako `PENDING` i mogą być później aktualizowane przez panel szkoły. Zalogowany użytkownik pobiera własne zamówienia przez `GET /api/v1/schools/my-service-orders/`, natomiast szkoła korzysta z finansowego API panelowego.

Checkout kursu obsługuje osobny wybór sposobu realizacji teorii przez `selectedTheoryMode` oraz katalogowe dodatki przez `selectedServiceAddons`. Kwota kursu jest sumą ceny wariantu albo oferty, `price_delta` wybranej opcji teorii oraz katalogowych usług z `course_addon_price` i `course_addon_discount_rules`. Snapshot checkoutu zapisuje `courseBaseAmount`, `theoryOption`, `serviceAddons` i `serviceAddonsAmount`, a `PaymentOrder` ma osobne linie dla kursu oraz każdego dodatku. Linie katalogowych dodatków mają `source_type=school_service` i `purchaseContext=COURSE_ADDON`; przy kodzie promocyjnym metadane linii zapisują też `grossAmount`, `paidAmount` i `promotionDiscountAmount`. Po udanym checkoutcie dodatki katalogowe tworzą `SchoolServiceOrder`, a dodatki z `fulfillment_type=DRIVING_HOUR_BALANCE` tworzą `DrivingHourBalance`, tak samo jak zakup standalone, ale z metadanymi `purchaseContext=COURSE_ADDON`.
