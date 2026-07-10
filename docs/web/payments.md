# Payments

Frontend korzysta teraz z centralnego mock checkoutu backendowego. Płatności są provider-neutral: UI nie zna szczegółów operatora, tylko tworzy checkout i przechodzi na zwrócony `checkoutUrl`.

Szerszy frontendowy backlog jest w `docs/backlog/payments.md`.

## Aktualny zakres

Checkout samodzielnych usług szkoły używa `sourceType=school_service`, `sourceUuid` i `quantity`. Frontendowy route handler przepuszcza ilość do backendu zarówno przy tworzeniu checkoutu, jak i przy podglądzie kodu promocyjnego, żeby rabaty ilościowe i promocje były liczone od tej samej kwoty.

Wdrożony frontend obejmuje:

1. route builder `paymentRoutes.checkoutResult`,
2. backend API path builders dla `payments`,
3. serwerowe helpery dla produktów, podsumowania dostępu, historii checkoutów, uprawnień, subskrypcji i pojedynczej sesji,
4. frontendowe route handlery dla checkoutu, podglądu kodu promocyjnego i samodzielnej realizacji kodów bonusowych,
5. stronę statusu płatności `/platnosci/[sessionUuid]` obsługującą sukces, oczekiwanie, wymagane działanie, odrzucenie, anulowanie i wygaśnięcie,
6. kartę dostępu w module teorii z CTA do cennika zamiast osadzonego checkoutu,
7. paywall kategorii, szybkiej powtórki i błędów w teorii,
8. przyciski zakupu materiałów w szczegółach i porównywarce Strefy kierowcy,
9. zakładkę `/profil/platnosci` z historią płatności, aktywnymi dostępami, źródłem nadania uprawnień i subskrypcjami,
10. mockowe anulowanie odnowienia subskrypcji z panelu profilu i prezentację subskrypcji wygasłych po końcu opłaconego okresu,
11. panel finansów szkoły z agregatem konta rozliczeniowego szkoły: kwota oczekująca, zaplanowane wypłaty, ostatnia wypłata, prowizja Drively i koszt obsługi płatności,
12. stronę `/szkoly/[uuid]/finanse/rozliczenia` z historią wypłat i transakcjami rozliczeniowymi,
13. dedykowaną stronę `/platnosci/cennik` z przyjaznym cennikiem dla planów teorii i Drively Premium,
14. wspólny komponent `PaymentCheckoutButton` używany przez pojedyncze płatne materiały, samodzielne usługi szkoły oraz wspólne helpery checkoutu używane przez selektor planów teorii/Premium,
15. pojedynczy checkbox zgód checkoutu dla zaznaczonego planu subskrypcji, materiału cyfrowego albo usługi szkoły,
16. klucze idempotencji generowane po stronie przycisku checkoutu i przekazywane przez route handler do backendu,
17. opcjonalne kody promocyjne w `PaymentCheckoutButton`, selektorze planów i checkoutcie kursu z podglądem rabatu przed utworzeniem checkoutu,
18. samodzielne kody bonusowe w profilu płatności, np. krótki dostęp Premium bez checkoutu,
19. prezentację użytkowego podsumowania kwoty, rabatu, zwrotu, statusu płatności i dostępu na stronie statusu płatności,
20. prezentację statusu zamówienia i pozycji `PaymentOrderLine` na stronie statusu płatności oraz w historii profilu,
21. prezentację demo-dokumentów sprzedaży na stronie statusu płatności oraz numerów dokumentów w historii profilu,
22. prezentację zwrotów, zwróconej kwoty i zaakceptowanych zgód na stronie `/platnosci/[sessionUuid]`,
23. prezentację kodu promocyjnego, rabatu, realizacji bonusów i historii wykorzystanych kodów w profilu,
24. prezentację kosztów rozliczeniowych w panelu finansów szkoły i rozliczeniach, bez eksponowania ich w zwykłej historii płatności użytkownika,
25. automatyczne odświeżanie strony statusu płatności dla checkoutów `PENDING` i `REQUIRES_ACTION`, również po backendowym wygaśnięciu sesji,
26. listę zgłoszeń płatniczych przy checkoutcie, formularz samoobsługowego zgłoszenia albo prośby o zwrot oraz anulowanie otwartych zgłoszeń przez użytkownika,
27. stronę `/platnosci/reklamacje` dla staffu z kolejką zgłoszeń, decyzją zespołu obsługi i opcjonalnym utworzeniem zwrotu po zaakceptowanej prośbie o zwrot,
28. obsługę płatniczych typów powiadomień `payment_status`, `payment_refund`, `payment_subscription` i `payment_complaint` w skrzynce `/powiadomienia`, dzięki czemu użytkownik i staff dostają linki do płatności, profilu płatności albo kolejki reklamacji,
29. stronę staffową `/platnosci/operacje` z agregatem monitoringu checkoutów, zdarzeń płatności, otwartych reklamacji, zwrotów wymagających uwagi i subskrypcji `PAST_DUE`,
30. podział strony statusu płatności i zakładki profilu płatności na mniejsze komponenty oraz wspólne słowniki etykiet statusów w `src/lib/payments/labels.ts`,
31. wspólną prezentację podglądu kodu promocyjnego w `PaymentPromotionCodePreviewCard`, używaną przez selektor planów, checkout materiałów i checkout kursów,
32. podział płatniczych schematów Zod na mniejsze moduły w `src/lib/payments/schemas/*` z jawnymi eksportami przez `src/lib/payments/schemas.ts`,
33. podział płatniczych etykiet statusów na mniejsze moduły w `src/lib/payments/labels/*` z jawnymi eksportami przez `src/lib/payments/labels.ts`,
34. podział staffowego widoku `/platnosci/operacje` na metryki, kartę progów i karty sekcji w `src/app/(dashboard)/platnosci/operacje/components/payment-operations/*`,
35. biznesowe etykiety rozliczeń szkoły współdzielone przez panel finansów i stronę rozliczeń w `src/app/(dashboard)/szkoly/[uuid]/finanse/lib/settlement-labels.ts`.

Realny operator, realne PDF-y faktur, powiadomienia zależne od realnych odnowień i settlementów, panel autora, automatyczne alerty monitoringu i synchronizacja realnych settlementów operatora pozostają do wdrożenia. Obecne odświeżanie statusu korzysta z ponownego pobrania sesji z backendu, dzięki czemu może pokazać wynik demo-webhooka albo backendowe wygaśnięcie checkoutu bez ręcznego reloadu. Backend potrafi też wygasić subskrypcję po końcu opłaconego okresu, a profil pokazuje taki okres jako zakończony zamiast sugerować automatyczny zwrot. Profil rozróżnia również dostępy kupione od ręcznych grantów, promocji i grantów obsługi klienta zwróconych przez API. Wybór planów teorii i Premium jest dostępny na dedykowanej stronie `/platnosci/cennik`. Sekcje `#teoria` i `#premium` mają własne identyfikatory, więc przyciski z blokad dostępu mogą od razu przewinąć użytkownika do właściwej oferty. Strona `/teoria` pokazuje już tylko stan dostępu, darmowy limit i CTA do cennika, a nie pełny checkout. Cennik nie pokazuje dodatkowej karty nawigacyjnej nad planami - użytkownik od razu widzi dostępne oferty i wybiera kartę planu. Selektor planów nadal używa jednej zgody checkoutu i jednego pola kodu promocyjnego dla aktualnie zaznaczonej ceny. Siatka planów dopasowuje szerokość do liczby cen, więc 2 plany Premium nie rozciągają się sztucznie do układu czterokolumnowego używanego przez pełny zestaw planów teorii. Użytkownik może też wpisać samodzielny kod bonusowy w profilu płatności, gdy kampania nie wymaga tworzenia checkoutu.

## Schematy płatności

Centralny barrel `src/lib/payments/schemas.ts` zachowuje dotychczasowy kontrakt importów, ale eksportuje już wyłącznie jawne nazwy z mniejszych modułów domenowych:

- `schemas/products.ts` - produkty, ceny i zgody checkoutu,
- `schemas/policies.ts` - snapshoty polityk prowizji i opłat operatora,
- `schemas/promotionCodes.ts` - kody promocyjne, ograniczenia, podgląd i realizacje,
- `schemas/checkoutSessions.ts` - sesje checkoutu, statusy zamówienia i linie zamówienia,
- `schemas/refunds.ts` - zwroty,
- `schemas/billingDocuments.ts` - dokumenty sprzedaży,
- `schemas/complaints.ts` - zgłoszenia i reklamacje płatnicze,
- `schemas/access.ts` - uprawnienia, subskrypcje i podsumowanie dostępu,
- `schemas/operations.ts` - staffowy monitoring operacyjny płatności.

Nie używamy `export *` w barrelach. Nowe schematy powinny trafiać do pliku domenowego i zostać jawnie dopisane do `src/lib/payments/schemas.ts` oraz, jeśli są częścią publicznego kontraktu modułu, do `src/lib/payments/index.ts`.

## Etykiety płatności

Centralny barrel `src/lib/payments/labels.ts` zachowuje dotychczasowy kontrakt importów, ale eksportuje jawnie nazwy z mniejszych modułów domenowych:

- `labels/checkoutSessions.ts` - statusy checkoutu, zamówienia i ostatniej transakcji,
- `labels/billingDocuments.ts` - typy i statusy dokumentów sprzedaży,
- `labels/refunds.ts` - statusy zwrotów i helper prezentacyjny,
- `labels/complaints.ts` - typy, statusy i warianty reklamacji,
- `labels/access.ts` - statusy uprawnień i źródła nadania dostępu,
- `labels/promotionRedemptions.ts` - statusy realizacji kodów promocyjnych,
- `labels/subscriptions.ts` - statusy subskrypcji,
- `labels/types.ts` - współdzielone typy prezentacyjne badge'y.

Nowe etykiety statusów powinny trafiać do modułu odpowiadającego domenie i zostać jawnie dopisane do `src/lib/payments/labels.ts`. Jeżeli UI potrzebuje etykiety dla wartości opcjonalnej lub wymaga fallbacku, dodaj helper z `switch` zamiast indeksowania mapy niepewną wartością.

## Checkout z frontendu

Browser components nie wołają bezpośrednio backendu Django. Tworzenie checkoutu przechodzi przez route handler:

```text
POST /api/payments/checkout-sessions
```

Przykład wyboru planu:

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

Przykład zakupu materiału:

```json
{
    "sourceType": "driver_zone_material",
    "sourceUuid": "...",
    "idempotencyKey": "checkout-unique-click-id",
    "promotionCode": "THEORY20",
    "acceptedConsents": [
        "TERMS_AND_CONDITIONS",
        "REFUND_POLICY",
        "DIGITAL_CONTENT_ACCESS"
    ]
}
```

Odpowiedź jest walidowana przez `paymentCheckoutSessionSchema` i zawiera `checkoutUrl`, który w mocku prowadzi do `/platnosci/[sessionUuid]`. Schema obejmuje też pozycje zamówienia, status zamówienia, politykę opłaty operatora, kod promocyjny, kwotę rabatu, realizacje bonusów, zwróconą kwotę, listę zwrotów, zgłoszenia płatnicze i zaakceptowane zgody. Route handler przepuszcza scenariusze developerskie `success`, `failure`, `pending`, `requires_action`, `cancelled` i `expired`, żeby można było testować pełniejszy stan powrotu z checkoutu bez realnego operatora.

`PaymentCheckoutButton` generuje `idempotencyKey` dla próby kliknięcia, wymaga zaznaczenia zgód, pozwala wpisać opcjonalny kod promocyjny i zachowuje klucz do czasu przekierowania albo błędu. Sam przycisk pozostaje cienkim komponentem orkiestrującym, a zgoda, pole kodu promocyjnego oraz helpery payloadu i zgód są wydzielone do `src/components/payments/checkout-button/*`. Użytkownik może sprawdzić kod przed przejściem dalej; frontend wywołuje wtedy `/api/payments/promotion-codes/preview`, a backend zwraca kwotę przed rabatem, rabat, kwotę końcową, warunki kampanii i ewentualny bonus bez tworzenia checkoutu. Wspólna karta `PaymentPromotionCodePreviewCard` odpowiada za prezentację wyniku podglądu w checkoutach planów, materiałów i kursów, więc rabat, bonus oraz warunki kampanii mają spójne copy i responsywny układ. Dzięki temu ponowione żądanie tej samej próby checkoutu nie powinno utworzyć zdublowanej sesji po stronie backendu. Checkout kursu ma osobne pole kodu promocyjnego i ten sam podgląd kodu, żeby obsłużyć promocje typu rabat na kurs albo bonusowy tydzień teorii po zakupie. Wybór instruktora, wariantu, sposobu realizacji teorii i dodatków katalogowych `SchoolService` jest trzymany w jednym drafcie `sessionStorage`, a submit wysyła do backendu `selectedTheoryMode` oraz `selectedServiceAddons` z ilością każdej usługi. Darmowe dodatki kursowe są domyślnie zaznaczane przy pierwszym wejściu, ale ręczne odznaczenie jest zachowywane w drafcie. Komponent `CourseCheckout` pozostaje cienkim shellem formularza, a wybór instruktora/dodatków, podgląd kodu promocyjnego oraz submit zapisu na kurs są wydzielone do hooków w `components/course-checkout/*`.

## Kody promocyjne

Frontend obsługuje dwa warianty promocji zwracane przez backend:

- kod wpisany przy checkoutcie, który może obniżyć cenę procentowo, kwotowo albo do `0 PLN`,
- samodzielny kod bonusowy wpisany w `/profil/platnosci`, który nie tworzy checkoutu, tylko nadaje dostęp promocyjny, np. `3` dni Premium.

Kod promocyjny jest zawsze walidowany przez backend. Frontend nie wylicza rabatu samodzielnie: przed checkoutem może wysłać `code` do route handlera `/api/payments/promotion-codes/preview`, a podczas checkoutu wysyła `promotionCode` i prezentuje `promotionDiscountAmount`, `originalAmount`, `promotionCodeSnapshot` oraz `promotionRedemptions` zwrócone przez API. Podgląd kodu nie rezerwuje realizacji i nie tworzy sesji płatności, ale pokazuje warunki kampanii, takie jak minimalna kwota, produkt, plan, ważność oraz limity użyć. Publiczne podglądy nie pokazują technicznych ograniczeń źródła kampanii, takich jak `sourceType` albo `sourceId`; te dane zostają po stronie backendu i dokumentacji. Strona statusu płatności pokazuje nazwę kampanii, kwotę przed rabatem, kwotę rabatu, warunki snapshotu i ewentualny bonus dostępu po zakupie. Historia profilu pokazuje kod i rabat przy checkoutach, osobną listę wykorzystanych kodów promocyjnych oraz aktywne uprawnienia ze źródłem `PROMOTION`, jeśli kod nadał dodatkowy dostęp.

Przykładowe kody seeda backendowego do prezentacji:

- `THEORY20` - 20% rabatu na plany teorii,
- `MATERIAL100` - pełna zniżka na materiał edukacyjny,
- `PREMIUM3` - samodzielny 3-dniowy trial Premium,
- `KURS-TEORIA7` - bonusowy tydzień teorii po zakupie kursu.

## Moduł teorii

Dashboard `/teoria` pobiera tylko podsumowanie dostępu z centralnego API płatności. Karta `TheoryAccessCard` pokazuje stan subskrypcji, darmowy limit i CTA prowadzące do odpowiedniej sekcji `/platnosci/cennik`.

Sekcja teorii na `/platnosci/cennik#teoria` pokazuje:

- informację, jeśli użytkownik ma już aktywny dostęp do teorii,
- plany teorii: 2 tygodnie za 10 PLN, miesiąc za 15 PLN, 3 miesiące za 30 PLN i rok za 75 PLN,
- wybór planu kliknięciem w kartę,
- jeden prosty panel zgód, kodu promocyjnego i płatności dla zaznaczonego planu.

`TheoryQuickModesSection` korzysta z backendowego `access` i blokuje szybkie tryby, gdy użytkownik nie ma subskrypcji. Egzamin próbny zostaje dostępny tylko wtedy, gdy backend zwróci `canCreateExamSession=true`. `TheoryCategoriesSection` pokazuje paywall zamiast linków do kategorii, gdy użytkownik nie ma dostępu do teorii.

## Drively Premium

Sekcja Premium na `/platnosci/cennik#premium` pokazuje:

- informację, jeśli użytkownik ma już aktywny dostęp Premium,
- plan miesięczny i roczny,
- wybór planu kliknięciem w kartę,
- jeden prosty panel zgód, kodu promocyjnego i płatności dla zaznaczonego planu.

Pakiet Premium obejmuje teorię oraz materiały edukacyjne należące do Drively. Frontend prezentuje dostęp zwrócony przez API płatności i nie pokazuje użytkownikowi szczegółów rozliczeniowych przeznaczonych dla widoków staffowych.

## Strefa kierowcy

Schematy postów w Strefie kierowcy obsługują pola:

- `requiresPayment`,
- `hasAccess`,
- `paymentSourceType`.

`DriverZoneMaterialCheckoutButton` tworzy centralny checkout dla materiałów, które są płatne przez Drively. Szczegóły materiału i porównywarka pokazują ten przycisk dla materiałów wymagających płatności, a zewnętrzny link zakupu zostaje tylko dla materiałów bez platformowego checkoutu.

## Profil użytkownika

Zakładka `/profil/platnosci` korzysta z centralnego API płatności i pokazuje:

- historię płatności wraz ze statusem powiązanego zamówienia, kodem promocyjnym, rabatem i numerami dokumentów sprzedaży,
- aktywne i historyczne uprawnienia wraz z przyjazną etykietą źródła nadania i powodem,
- subskrypcje teorii oraz premium,
- datę końca bieżącego okresu,
- stan anulowania odnowienia,
- formularz samodzielnej realizacji kodu bonusowego.

Lista uprawnień korzysta ze wspólnych etykiet źródeł nadania, dzięki czemu dostęp z płatności, promocji, obsługi klienta albo ręcznego nadania nie wygląda tak samo i nie pokazuje użytkownikowi technicznych referencji. Przycisk anulowania odnowienia przechodzi przez akcję profilu płatności. Dostęp pozostaje aktywny do końca opłaconego okresu, a UI wyraźnie komunikuje brak automatycznego zwrotu przy zwykłym anulowaniu. Po backendowym wygaszeniu subskrypcji profil pokazuje status `EXPIRED`, datę końca okresu i informację, że ponowne wykupienie planu utworzy nowy okres rozliczeniowy. Dzięki temu przepływ pasuje później do realnych subskrypcji z operatorem płatności.

## Strona statusu płatności

`/platnosci/[sessionUuid]` pobiera pojedynczą sesję płatności z backendu i pokazuje:

- produkt,
- źródło albo nazwę planu,
- status,
- kwotę,
- kod promocyjny, kwotę rabatu i warunki kampanii, jeśli zostały użyte,
- zwróconą kwotę,
- ostatni status płatności,
- ważność płatności,
- informację, czy dostęp jest aktywny,
- status zamówienia oraz pozycje zamówienia zwrócone przez backend,
- rachunki i faktury z numerem, datą wystawienia, statusem, kwotą i nabywcą,
- realizacje kodu promocyjnego i bonusowe uprawnienia, jeśli istnieją,
- listę zwrotów wraz z kwotą i statusem, jeśli istnieją,
- listę reklamacji i zgłoszeń płatniczych powiązanych z checkoutem,
- datę ostatniej aktualizacji obsługi, jeśli backend zwrócił decyzję,
- powiązany zwrot przy zgłoszeniu, jeśli zespół obsługi zaakceptował prośbę o zwrot,
- anulowanie zgłoszeń, które backend oznaczy jako możliwe do anulowania przez użytkownika,
- formularz samoobsługowego zgłoszenia sprawy płatniczej albo prośby o zwrot,
- listę zgód zaakceptowanych przy checkoutcie,
- komunikat błędu dla płatności odrzuconej, anulowanej, wygasłej albo wymagającej działania.

Widok jest podzielony na komponenty sekcji w katalogu `src/app/(dashboard)/platnosci/[sessionUuid]/components`, a główny status płatności ma dodatkowe podsekcje w `components/payment-status-overview/*`: hero statusu, podsumowanie kwot i podsumowanie płatności. Statusy i etykiety współdzieli z profilem przez jawny barrel `src/lib/payments/labels.ts` oraz moduły domenowe w `src/lib/payments/labels/*`. Warunki kodów promocyjnych korzystają ze wspólnego helpera `buildPromotionRestrictionLabels`, żeby status płatności i podglądy checkoutu nie dublowały formatowania minimalnej kwoty, planu, produktu, ważności oraz limitów użyć. Komunikaty w UI są pisane językiem użytkownika; techniczne szczegóły integracji zostają w dokumentacji i kodzie serwerowym. Zwykłe widoki użytkownika nie pokazują prowizji Drively, opłaty operatora ani kwoty dla sprzedawcy; te dane zostają w widokach rozliczeniowych szkoły i staffu.

Backend zwraca dokumenty sprzedaży bezpośrednio w `PaymentCheckoutSession.billingDocuments`. Frontend traktuje je jako dane tylko do prezentacji: nie generuje numerów, nie wylicza dat sprzedaży i nie zakłada istnienia pliku PDF, dopóki backend nie zwróci `downloadUrl`.

Formularz zgłoszenia płatniczego wysyła dane przez route handler:

```text
POST /api/payments/checkout-sessions/[sessionUuid]/complaints
POST /api/payments/checkout-sessions/[sessionUuid]/complaints/[complaintUuid]/cancel
```

Frontend waliduje tylko minimalną kompletność formularza, a backend zapisuje zgłoszenie jako `PaymentComplaint` z walutą, statusem, `canBeCancelledByUser`, `refundableAmount`, danymi ostatniej obsługi, notatką decyzji oraz opcjonalnym `refund` zwróconym przez API. Samo wysłanie zgłoszenia nie wykonuje zwrotu ani nie zmienia statusu płatności; dopiero akcja staffu na `/platnosci/reklamacje` może zaakceptować prośbę o zwrot i zlecić utworzenie zwrotu. Anulowanie jest dostępne wyłącznie wtedy, gdy backend zwróci flagę `canBeCancelledByUser`, więc UI nie koduje własnych reguł statusów reklamacji. Formularz zgłoszenia jest podzielony na sekcje w `src/app/(dashboard)/platnosci/[sessionUuid]/complaint-form/*`: typ i kwota, treść zgłoszenia, kontakt oraz helpery walidacji kwoty. Formularz zgłoszenia i widok statusu korzystają ze wspólnych helperów etykiet z `src/lib/payments/labels/*`, eksportowanych jawnie przez `src/lib/payments/labels.ts`, żeby nie prezentować technicznych statusów zwrotów ani reklamacji użytkownikowi.

## Kolejka reklamacji dla staffu

Strona `/platnosci/reklamacje` pobiera `GET /api/v1/payments/admin/complaints/` przez serwerowy helper i pozwala filtrować zgłoszenia po statusie. Jeżeli backend zwróci brak uprawnień dla zwykłego użytkownika, strona od razu przekierowuje do historii własnych płatności, więc kolejka reklamacji pozostaje widokiem staffowym. Widok jest podzielony na komponenty w `src/app/(dashboard)/platnosci/reklamacje/components`: podsumowanie, filtry statusów, lista, karta zgłoszenia, siatka danych, sekcja powiązanego zwrotu i sekcja decyzji obsługi. Sama akcja decyzji staffu ma mniejsze komponenty w `components/admin-actions/*`: wybór decyzji, notatkę, kwotę zwrotu, przełącznik utworzenia zwrotu i helpery walidacji. Akcja decyzji zespołu obsługi przechodzi przez route handler:

```text
POST /api/payments/admin/complaints/[complaintUuid]/resolve
```

Dla zwykłej decyzji frontend wysyła docelowy status i notatkę. Dla prośby o zwrot może dodatkowo wysłać `createRefund=true` i kwotę w groszach, ale nie wylicza samodzielnie dostępnego limitu poza podstawową walidacją formularza. Źródłem prawdy pozostaje backendowe `refundableAmount`; po sukcesie strona odświeża dane i pokazuje powiązany `PaymentRefund` z użytkową etykietą statusu. Backend tworzy też powiadomienia platformowe, a frontend obsługuje płatnicze typy `payment_status`, `payment_refund`, `payment_subscription` i `payment_complaint` tak samo jak inne wpisy w skrzynce powiadomień.

## Monitoring operacyjny dla staffu

Strona `/platnosci/operacje` pobiera `GET /api/v1/payments/admin/operations/` przez serwerowy helper. Zwykły użytkownik jest przekierowywany do historii własnych płatności, gdy backend zwróci brak uprawnień. Widok jest podzielony na metryki, kartę progów monitoringu i karty sekcji w `components/payment-operations/*`. Pokazuje liczniki przeterminowanych checkoutów, checkoutów oczekujących zbyt długo, zaległych albo błędnych zdarzeń płatności, otwartych reklamacji, zwrotów w statusie wymagającym uwagi, subskrypcji `PAST_DUE` i ostatnich odrzuconych płatności. Frontend nie wykonuje automatycznych napraw; linkuje do kolejki reklamacji, Django Admin albo pokazuje neutralny komunikat o braku osobnego widoku obsługi dla danej sekcji.

Strona nie ufa parametrom URL po powrocie z checkoutu; zawsze pobiera pojedynczą sesję z backendu. Dla statusów `PENDING` i `REQUIRES_ACTION` uruchamia lekkie automatyczne odświeżanie przez `router.refresh()`, żeby pokazać zmianę statusu po demo-webhooku, przyszłym powrocie z operatora albo backendowym wygaszeniu przeterminowanej sesji. Frontend nie wylicza wygaśnięcia samodzielnie; pokazuje `expiresAt` i czeka na status zwrócony przez backend. Dzięki temu jest gotowa na realny redirect operatora i statusy `PENDING`, `REQUIRES_ACTION`, `CANCELLED` oraz `EXPIRED`.

## Course checkout flow

Zapis na kurs dalej korzysta z istniejącego flow:

```text
src/app/(dashboard)/wyszukiwarka/kursy/[uuid]/platnosc/
```

Serwerowa akcja `createCourseEnrollmentAction` wysyła dane do:

```text
POST /api/v1/schools/course-offers/{course_uuid}/enroll/
```

Backend przepina ten zapis na centralny checkout i utrzymuje dotychczasowy kształt odpowiedzi, a formularz kursu może wysłać `promotionCode`. Wybór instruktora, wariantu, sposobu realizacji teorii oraz katalogowych dodatków `SchoolService` jest przechowywany po stronie przeglądarki w `sessionStorage`, a nie w query params checkoutu. Darmowe dodatki kursowe są uwzględniane w tym samym drafcie, więc można je odznaczyć przed płatnością bez ponownego automatycznego zaznaczenia. Dzięki temu promocja przy zakupie kursu może obniżyć cenę albo po sukcesie nadać bonusowy dostęp, np. tydzień teorii.

## Panel finansów szkoły

Panel `/szkoly/[uuid]/finanse` pokazuje teraz dane rozliczeniowe wynikające z centralnego checkoutu kursów i konta rozliczeniowego szkoły:

- kwotę brutto płatności,
- prowizję Drively,
- koszt obsługi płatności,
- kwotę należną szkole,
- kwotę po kosztach płatności w widoku rozliczeń,
- te same wartości w podsumowaniu i eksporcie CSV,
- kwotę oczekującą na wypłatę,
- kwotę wypłaconą,
- status onboardingu konta rozliczeniowego szkoły,
- status i datę ostatniej wypłaty.

Dla starszych płatności bez centralnej sesji checkoutu frontend dostaje prowizję i koszt obsługi płatności `0`, a kwota należna szkole jest równa kwocie płatności. Widoki finansów i rozliczeń używają języka biznesowego szkoły: „wypłaty”, „koszt obsługi płatności”, „konto rozliczeniowe” i „środki szkoły”. Drively nie przyjmuje wniosków o wypłatę i nie przechowuje środków szkoły na własnym rachunku.

Backendowa komenda `expire_payment_checkouts` wygasza przeterminowane checkouty oczekujące. Frontend nie wylicza tego samodzielnie, tylko pokazuje `expiresAt` i odświeża status z backendu.

## Learner service orders and standalone driving-hour balances

After a successful standalone checkout for one or more school services, the frontend can read the learner's purchased services from:

```text
GET /api/v1/schools/my-service-orders/
GET /api/v1/schools/my-service-orders/<order_uuid>/
```

The learner-facing page `/moje-kursy/uslugi` shows payment status, operational fulfillment status, school, service type, quantity, amount and optional fulfillment notes. A single checkout can create multiple service orders, so this page lists each purchased service separately even when they were paid together. This page is the general history for standalone services such as medical exams, exam-car rental, materials and services that create driving-hour balances.

For school services fulfilled as `DRIVING_HOUR_BALANCE`, the frontend can also read the resulting balances from:

```text
GET /api/v1/schools/my-driving-hour-balances/
```

The learner-facing page `/moje-kursy/jazdy-doszkalajace` shows purchased, scheduled, used and currently available units. Scheduling and completing lessons from a balance refresh this page together with the school lesson lists and the main learner course list.

## Panel zamówień usług szkoły

Panel `/szkoly/[uuid]/finanse/oferta/zamowienia` pokazuje zamówienia usług powstałe po checkoutcie standalone. Jedna sesja płatności może wygenerować kilka zamówień usług, po jednym dla każdej pozycji koszyka, żeby szkoła mogła osobno obsłużyć np. jazdy doszkalające i podstawienie auta na egzamin. Status płatności (`PAID`, `CANCELLED`, `REFUNDED`) jest tylko informacją finansową, a szkoła zarządza osobnym statusem realizacji (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`). Frontend nie tworzy ani nie modyfikuje zamówień usług bezpośrednio; może tylko aktualizować realizację przez membership API finansów szkoły.
