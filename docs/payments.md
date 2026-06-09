# Payments

Frontend korzysta teraz z centralnego mock checkoutu backendowego. Płatności są provider-neutral: UI nie zna szczegółów operatora, tylko tworzy checkout i przechodzi na zwrócony `checkoutUrl`.

Szerszy frontendowy backlog jest w `docs/payments-backlog.md`.

## Aktualny zakres

Wdrożony frontend obejmuje:

1. route builder `paymentRoutes.checkoutResult`,
2. backend API path builders dla `payments`,
3. serwerowe helpery dla produktów, podsumowania dostępu, historii checkoutów, uprawnień, subskrypcji i pojedynczej sesji,
4. frontendowy route handler `POST /api/payments/checkout-sessions`,
5. stronę statusu płatności `/platnosci/[sessionUuid]`,
6. kartę planów w module teorii,
7. paywall kategorii, szybkiej powtórki i błędów w teorii,
8. przyciski zakupu materiałów w szczegółach i porównywarce Strefy kierowcy,
9. zakładkę `/profil/platnosci` z historią płatności, aktywnymi dostępami i subskrypcjami,
10. mockowe anulowanie odnowienia subskrypcji z panelu profilu,
11. panel finansów szkoły z agregatem konta sprzedającego: dostępne wypłaty, wnioski w toku, wypłacona kwota, ostatnia wypłata i prowizja Drively,
12. stronę `/szkoly/[uuid]/rozliczenia` z historią wypłat, transakcjami rozliczeniowymi i mockowym wnioskiem o wypłatę.

Realny operator, faktury, zwroty, automatyczne odnowienia, panel autora i automatyczne zlecanie wypłat poza aplikacją pozostają do wdrożenia.

## Checkout z frontendu

Browser components nie wołają bezpośrednio backendu Django. Tworzenie checkoutu przechodzi przez route handler:

```text
POST /api/payments/checkout-sessions
```

Przykład wyboru planu:

```json
{
  "priceCode": "theory-monthly"
}
```

Przykład zakupu materiału:

```json
{
  "sourceType": "driver_zone_material",
  "sourceUuid": "..."
}
```

Odpowiedź jest walidowana przez `paymentCheckoutSessionSchema` i zawiera `checkoutUrl`, który w mocku prowadzi do `/platnosci/[sessionUuid]`.

## Moduł teorii

Dashboard `/teoria` pobiera produkty i podsumowanie dostępu z centralnego API płatności. Karta `TheoryAccessCard` pokazuje:

- dzienny darmowy limit egzaminu próbnego,
- plany teorii: 2 tygodnie, miesiąc, 3 miesiące i rok,
- plany Drively Premium,
- status aktywnej subskrypcji.

`TheoryQuickModesSection` korzysta z backendowego `access` i blokuje szybkie tryby, gdy użytkownik nie ma subskrypcji. Egzamin próbny zostaje dostępny tylko wtedy, gdy backend zwróci `canCreateExamSession=true`. `TheoryCategoriesSection` pokazuje paywall zamiast linków do kategorii, gdy użytkownik nie ma dostępu do teorii.

## Strefa kierowcy

Schematy postów w Strefie kierowcy obsługują pola:

- `requiresPayment`,
- `hasAccess`,
- `paymentSourceType`.

`DriverZoneMaterialCheckoutButton` tworzy centralny checkout dla materiałów, które są płatne przez Drively. Szczegóły materiału i porównywarka pokazują ten przycisk dla materiałów wymagających płatności, a zewnętrzny link zakupu zostaje tylko dla materiałów bez platformowego checkoutu.

## Profil użytkownika

Zakładka `/profil/platnosci` korzysta z centralnego API płatności i pokazuje:

- historię checkoutów,
- aktywne i historyczne uprawnienia,
- subskrypcje teorii oraz premium,
- datę końca bieżącego okresu,
- stan anulowania odnowienia.

Przycisk anulowania odnowienia wywołuje backendowy mock endpoint subskrypcji. Dostęp pozostaje aktywny do końca opłaconego okresu, dzięki czemu UI pasuje później do realnych subskrypcji z operatorem płatności.

## Strona statusu płatności

`/platnosci/[sessionUuid]` pobiera status checkoutu z backendu i pokazuje:

- produkt,
- źródło albo nazwę planu,
- status,
- kwotę,
- prowizję platformy,
- kwotę dla sprzedawcy,
- komunikat błędu dla płatności odrzuconej.

Na razie strona działa jako mock confirmation page; po podłączeniu realnego operatora powinna obsłużyć też powrót z redirectu, odświeżanie statusu i stany oczekiwania.

## Course checkout flow

Zapis na kurs dalej korzysta z istniejącego flow:

```text
src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/
```

Serwerowa akcja `createCourseEnrollmentAction` wysyła dane do:

```text
POST /api/v1/schools/course-offers/{course_uuid}/enroll/
```

Backend przepina ten zapis na centralny checkout i utrzymuje dotychczasowy kształt odpowiedzi, więc frontend kursu nie potrzebuje dodatkowego kodu kompatybilności.


## Panel finansów szkoły

Panel `/szkoly/[uuid]/finanse` pokazuje teraz dane rozliczeniowe wynikające z centralnego checkoutu kursów i konta sprzedającego szkoły:

- kwotę brutto płatności,
- prowizję Drively,
- kwotę netto do wypłaty szkole,
- te same wartości w podsumowaniu i eksporcie CSV,
- kwotę oczekującą na wypłatę,
- kwotę już wypłaconą,
- status i datę ostatniej wypłaty demo.

Dla starszych płatności bez centralnej sesji checkoutu frontend dostaje prowizję `0`, a kwota netto jest równa kwocie płatności. Automatyczne zlecanie wypłaty do realnego operatora pozostaje kolejnym etapem.
