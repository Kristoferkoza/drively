# Payments

Drively ma teraz centralny moduł płatności w `apps/payments`. Pierwsza implementacja jest nadal mockiem developerskim, ale kontrakt jest wspólny dla zapisu na kurs, subskrypcji teorii, Drively Premium i płatnych materiałów w Strefie kierowcy.

Szerszy plan dalszego rozwoju jest w `docs/payments-backlog.md`.

## Aktualny zakres

Centralny system obejmuje:

1. katalog produktów i cen (`PaymentProduct`, `PaymentPrice`),
2. sesje checkoutu (`PaymentCheckoutSession`),
3. uprawnienia użytkownika (`PaymentEntitlement`),
4. mockowe subskrypcje (`PaymentSubscription`) z anulowaniem odnowienia,
5. mock provider z kontrolowanym scenariuszem sukcesu albo odrzucenia,
6. snapshot prowizji platformy na checkout session,
7. API produktów, checkoutów, uprawnień, subskrypcji i podsumowania dostępu,
8. integrację z zapisem na kurs, modułem teorii i płatnymi materiałami Strefy kierowcy,
9. prezentację prowizji i kwot netto w panelu finansów szkoły oraz eksporcie CSV,
10. konta sprzedających (`PaymentSellerAccount`) i pierwsze demo wypłat (`PaymentPayout`) dla rozliczeń szkół oraz autorów materiałów,
11. szczegółowy widok rozliczeń szkoły z historią wypłat, transakcjami i mockowym wnioskiem o wypłatę dostępnych środków.

Nie ma jeszcze realnego operatora, webhooków, automatycznych odnowień subskrypcji, zwrotów ani automatycznego zlecania wypłat do operatora. Wniosek o wypłatę tworzy rekord `PaymentPayout` w statusie `PENDING`, ale nie wysyła pieniędzy poza platformę. Te elementy zostają kolejnymi etapami z backlogu.

## Produkty MVP

Katalog jest seedowany migracją `apps/payments/migrations/0001_initial.py` i synchronizowany w seedzie demo przez `sync_payment_catalog()`.

Aktualne produkty:

- `course-enrollment` - jednorazowy zapis na kurs prawa jazdy,
- `theory-access` - subskrypcja modułu teorii,
- `drively-premium` - subskrypcja premium obejmująca teorię i materiały premium,
- `driver-zone-material-lifetime` - jednorazowy zakup materiału edukacyjnego przez Drively.

Aktualne ceny teorii:

- `theory-14-days` - 2 tygodnie,
- `theory-monthly` - miesiąc,
- `theory-quarterly` - 3 miesiące,
- `theory-yearly` - rok.

Aktualne ceny premium:

- `premium-monthly` - miesiąc,
- `premium-yearly` - rok.

## API

Endpointy centralnego systemu:

```text
GET  /api/v1/payments/products/
GET  /api/v1/payments/checkout-sessions/
POST /api/v1/payments/checkout-sessions/
GET  /api/v1/payments/checkout-sessions/<uuid>/
GET  /api/v1/payments/entitlements/
GET  /api/v1/payments/subscriptions/
POST /api/v1/payments/subscriptions/<uuid>/cancel/
GET  /api/v1/payments/access/
```

Checkout planu subskrypcyjnego:

```json
{
  "priceCode": "theory-monthly"
}
```

Checkout płatnego materiału w Strefie kierowcy:

```json
{
  "sourceType": "driver_zone_material",
  "sourceUuid": "..."
}
```

W testach i seedach można wymusić scenariusz odrzucenia płatności:

```json
{
  "priceCode": "theory-monthly",
  "paymentScenario": "failure"
}
```

## Uprawnienia

Płatność nie powinna bezpośrednio sterować UI. Udany checkout tworzy uprawnienia:

- `theory.full_access` - pełny dostęp do modułu teorii,
- `premium.full_access` - Drively Premium,
- `driver_zone.material.<uuid>` - dożywotni dostęp do konkretnego materiału,
- `course.enrollment.<uuid>` - audytowe uprawnienie powiązane z zapisem na kurs.

Backend sprawdza uprawnienia niezależnie od frontendu. To jest ważne szczególnie dla modułu teorii i płatnych materiałów.

## Subskrypcje

Udany checkout produktu z `access_mode = SUBSCRIPTION` tworzy rekord `PaymentSubscription`. Subskrypcja zapisuje:

- użytkownika, produkt i cenę,
- źródłową sesję checkoutu,
- bieżący okres rozliczeniowy,
- status,
- flagę `cancel_at_period_end`,
- datę i powód anulowania odnowienia.

Anulowanie w mocku nie odbiera dostępu natychmiast. Użytkownik zachowuje aktywne uprawnienie do końca opłaconego okresu, a rekord subskrypcji jest oznaczany jako anulowany przy końcu okresu. Docelowe automatyczne odnowienia i komunikacja z operatorem zostają w adapterze providerowym.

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

Domyślna prowizja platformy od zapisu na kurs wynosi `2%`. Dla każdej sesji utrwalany jest snapshot:

- `platform_commission_rate`,
- `platform_fee_amount`,
- `seller_amount`.

Dzięki temu późniejsza zmiana polityki prowizji nie zmieni historycznych rozliczeń. Panel finansów szkoły czyta powiązaną sesję checkoutu po `provider_reference` i pokazuje osobno kwotę brutto, prowizję Drively oraz kwotę netto do wypłaty. Dla starszych płatności bez centralnej sesji checkoutu kwota netto jest równa kwocie płatności, a prowizja wynosi `0`.

Każdy nowy checkout zapisu na kurs jest przypisany do konta sprzedającego szkoły (`PaymentSellerAccount` z `source_type = school`). Dzięki temu panel finansów może pokazać sumę należną szkole, kwotę już wypłaconą, kwotę zarezerwowaną w oczekujących wnioskach i kwotę dostępną do nowej wypłaty bez mieszania tej logiki z `CoursePayment`. Seed demo tworzy również przykładowe wypłaty, żeby panel finansowy miał dane prezentacyjne.

## Strefa kierowcy

Materiały edukacyjne oznaczone jako płatne albo freemium i pośredniczone przez Drively (`isDrivelyIntermediated`) mogą być kupowane przez centralny checkout. Po zakupie użytkownik dostaje uprawnienie `driver_zone.material.<uuid>`. Aktywne `premium.full_access` odblokowuje również płatne materiały premium obsługiwane przez platformę.

Serializer postów zwraca pola:

- `requiresPayment`,
- `hasAccess`,
- `paymentSourceType`.

## Prowizje

## Konta sprzedających i wypłaty

`PaymentSellerAccount` jest centralnym kontem rozliczeniowym sprzedawcy. Aktualnie obsługuje typy:

- `PLATFORM` - Drively jako właściciel produktu,
- `SCHOOL` - szkoła jazdy otrzymująca wypłatę za zapis na kurs,
- `AUTHOR` - autor materiałów w Strefie kierowcy.

`PaymentPayout` zapisuje demo wypłatę za okres rozliczeniowy: kwotę brutto, prowizję platformy, przyszłą opłatę operatora, kwotę należną sprzedawcy i faktyczną kwotę wypłaty. Na tym etapie nie zlecamy wypłat do operatora; rekord służy do prezentacji i przygotowuje model pod realne rozliczenia.

Panel szkoły ma osobny widok rozliczeń korzystający z endpointu `GET /api/v1/schools/memberships/<school_uuid>/finances/settlement/`. Widok pokazuje historię wypłat, transakcje składające się na saldo oraz rozbicie: wypłacono, wnioski w toku i dostępne do wypłaty. `POST /api/v1/schools/memberships/<school_uuid>/finances/payout-request/` tworzy mockowy wniosek o wypłatę w statusie `PENDING` na całą aktualnie dostępną kwotę.

## Prowizje

Pierwszy etap utrwala prowizję jako snapshot na sesji checkoutu:

- zapisy na kurs: `2%`,
- materiały Strefy kierowcy: `10%`,
- subskrypcje teorii i premium: `0%`, bo są produktami platformy.

Aktualny panel finansów szkoły pokazuje snapshot prowizji, kwotę netto do wypłaty oraz agregat konta sprzedającego. Osobna strona rozliczeń pozwala w mockowym wariancie złożyć wniosek o wypłatę dostępnego salda. Docelowe modele `CommissionPolicy`, automatyczne wypłaty operatora i `Refund` pozostają do wdrożenia w kolejnych etapach.
