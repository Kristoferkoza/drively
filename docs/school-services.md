# Usługi dodatkowe szkoły

Katalog usług szkoły opisuje produkty, które nie są pełnym kursem prawa jazdy. Kurs nadal jest obsługiwany przez `SchoolCourseOffer`, a usługi dodatkowe są osobnym modelem `SchoolService`, żeby szkoła mogła sprzedawać lub prezentować rzeczy takie jak jazdy doszkalające, badania lekarskie, podstawienie auta na egzamin czy wypożyczenie wyposażenia.

## Dlaczego to osobny katalog

Dodatki do kursu są modelowane jako katalogowe `SchoolService`, a nie jako osobne wiersze przypięte do konkretnej oferty kursu. Ten model pasuje do realnych ofert szkół, bo ta sama pozycja może być:

- dodatkiem do kursu,
- osobną usługą dla osoby, która nie jest zapisana do szkoły,
- dostępna w obu miejscach z inną ceną,
- usługą organizacyjną, która nie tworzy kursu ani godzin praktyki.

`SchoolService` opisuje taki produkt niezależnie od kursu. Publiczny profil szkoły i publiczne szczegóły oferty kursu korzystają z tego katalogu do prezentowania usług, a checkout kursu przyjmuje katalogowe dodatki przez `selectedServiceAddons`. Stary model dodatków oferty kursu został usunięty, więc nowych przypadków nie należy implementować poza katalogiem usług.

## Widoczność i ceny

Każda usługa ma dwa niezależne przełączniki:

```text
available_as_course_addon
available_standalone
```

Dzięki temu obsługujemy cztery przypadki:

| Przypadek | Dodatek do kursu | Osobny zakup | Przykład |
|---|---:|---:|---|
| tylko z kursem | tak | nie | automat zamiast manuala, pakiet materiałów w checkoutcie kursu |
| tylko osobno | nie | tak | badania lekarskie, zimowanie motocykla, wypożyczenie wyposażenia |
| z kursem i osobno | tak | tak | jazdy doszkalające, podstawienie auta na egzamin |
| archiwalne | nieaktywne | nieaktywne | stara usługa zachowana w historii panelu |

Ceny są rozdzielone na:

```text
course_addon_price
standalone_price
```

Nie ma osobnego pola `standalone_student_price`. Kursant szkoły może korzystać z ceny `course_addon_price`, a osoba spoza szkoły z `standalone_price`, dzięki czemu unikamy trzeciej ceny dublującej logikę dodatku do kursu. Preferencyjna cena kursanta dla zakupu standalone działa tylko wtedy, gdy `course_addon_price > 0`. Dodatki do kursu mogą być darmowe, np. gdy szkoła finansuje badania lekarskie przy zakupie kursu (`course_addon_price = 0`), ale taka darmowa cena nie zamienia osobnego zakupu w darmową płatność. Płatny osobny zakup nadal wymaga dodatniej ceny: `available_standalone=true` wymaga `standalone_price > 0`.

Reguły rabatowe też są rozdzielone:

```text
course_addon_discount_rules
standalone_discount_rules
```

To pozwala ustawić np. 10 godzin jazd doszkalających taniej dla kursanta niż dla osoby z zewnątrz. Każda reguła musi mieć dodatnie `minQuantity` i `unitPrice`, nie może przekraczać `max_quantity`, a progi `minQuantity` muszą być unikalne. Backend zapisuje reguły w rosnącej kolejności progów, żeby API i panel szkoły miały deterministyczny kontrakt.

## Typy usług

Techniczny enum `SchoolServiceType` obejmuje więcej przypadków niż obecny UI, żeby nie trzeba było zmieniać modelu przy kolejnych realnych ofertach:

- `DRIVING_HOURS` - jazdy doszkalające i pakiety godzin,
- `EXAM_CAR_RENTAL` - podstawienie auta albo motocykla na egzamin,
- `MEDICAL_EXAM` - badania lekarskie,
- `PSYCHOLOGICAL_EXAM` - badania psychologiczne,
- `FIRST_AID` - dodatkowe zajęcia pierwszej pomocy,
- `E_LEARNING` - dostęp do nauki online,
- `MATERIALS` - materiały drukowane lub cyfrowe,
- `VEHICLE_RENTAL` - wypożyczenie pojazdu,
- `GEAR_RENTAL` - wypożyczenie wyposażenia,
- `STORAGE` - przechowywanie pojazdu,
- `ADMIN_FEE` - opłata organizacyjna,
- `OTHER` - inna usługa.

## Realizacja usługi

`fulfillment_type` opisuje, co powinno stać się po zakupie. Checkout standalone zapisuje tę wartość w metadanych sesji płatności, ale realizacja operacyjna nadal jest rozdzielona na kolejne etapy:

- `DRIVING_HOUR_BALANCE` - zakup tworzy saldo godzin jazdy,
- `SCHEDULED_APPOINTMENT` - szkoła umawia konkretny termin,
- `RENTAL_RESERVATION` - zakup wymaga rezerwacji wypożyczenia,
- `DOCUMENT_SERVICE` - zakup dotyczy obsługi dokumentu,
- `MANUAL_FULFILLMENT` - szkoła realizuje usługę ręcznie,
- `NONE` - pozycja informacyjna lub archiwalna.

## API publiczne

Publiczny profil szkoły zwraca aktywne usługi dostępne jako osobny zakup:

```text
GET /api/v1/schools/public/<school_uuid>/
```

Pole `standaloneServices` zawiera usługi z `available_standalone=true`, dodatnią ceną `standalone_price` i regułami `standalone_discount_rules`. Usługi nieaktywne, dostępne wyłącznie jako dodatek do kursu albo oznaczone jako standalone bez ceny płatności nie są zwracane w tej liście. Dla zalogowanego kursanta danej szkoły API może dodatkowo zwrócić `usesStudentPricing=true`, `studentPrice` oraz `studentDiscountRules`, jeżeli usługa ma dodatnią cenę kursanta w kontekście dodatku do kursu. Darmowe dodatki kursowe (`course_addon_price=0`) pozostają widoczne jako darmowe tylko w `serviceAddons` oferty kursu, a osobny zakup nadal pokazuje i rozlicza `standalone_price`.

Publiczne szczegóły oferty kursu zwracają aktywne usługi katalogowe dostępne jako dodatki do tej konkretnej kategorii prawa jazdy:

```text
GET /api/v1/schools/course-offers/<course_uuid>/
```

Pole `serviceAddons` zawiera usługi z `available_as_course_addon=true`, ceną `course_addon_price` oraz regułami `course_addon_discount_rules`. Cena dodatku kursowego może wynosić `0`, żeby obsłużyć świadczenia dodawane bez dopłaty przy zakupie kursu, np. badania lekarskie. Jeżeli usługa ma przypisane kategorie, pojawia się tylko przy ofertach zgodnych z tymi kategoriami. Usługa bez przypisanych kategorii jest traktowana jako pasująca do każdej aktywnej oferty szkoły. Stare pole `courseExtras` zostało usunięte z publicznego kontraktu.

Publiczny serializer usług zwraca:

```text
uuid, name, description, serviceType, fulfillmentType, categories, price, unitLabel, minQuantity, maxQuantity, discountRules, availableAsCourseAddon, availableStandalone
```

## Dodatki katalogowe w checkoutcie kursu

Zapis na kurs obsługuje dwa typy dodatków:

- `selectedServiceAddons` - nowe katalogowe usługi `SchoolService` dostępne jako dodatek do kursu.

Payload zapisu na kurs może zawierać:

```json
{
  "selectedServiceAddons": [
    {"uuid": "...", "quantity": 10}
  ],
  "acceptedTerms": true,
  "acceptedPolicy": true
}
```

Backend przyjmuje tylko aktywne usługi z `available_as_course_addon=true`, należące do tej samej szkoły i pasujące do kategorii oferty kursu. Ilość musi mieścić się między `min_quantity` i `max_quantity`. Cena jednostkowa jest liczona z `course_addon_price` oraz `course_addon_discount_rules`, więc pakiety typu 5 lub 10 godzin mogą mieć cenę promocyjną, a świadczenia typu badania lekarskie mogą mieć cenę `0` w kontekście zakupu kursu.

Checkout kursu zapisuje snapshot dodatków w metadanych `PaymentCheckoutSession` jako `serviceAddons`, `serviceAddonsAmount` i `courseBaseAmount`. Snapshot dodatku kursowego zawiera pola domenowe oraz rozliczeniowe (`uuid`, `sourceType`, `name`, `serviceType`, `fulfillmentType`, `quantity`, `unitLabel`, `unitPrice`, `totalPrice`, `purchaseContext`), bez pola prezentacyjnego `sourceLabel`; etykieta zamówienia usługi jest wyliczana dopiero przy tworzeniu `SchoolServiceOrder`. `PaymentOrder` dostaje osobne linie zamówienia dla kursu oraz katalogowych usług. Linie usług mają `source_type=school_service`, `source_id=<service_uuid>` i `purchaseContext=COURSE_ADDON`. Po udanym checkoutcie katalogowe dodatki kupione z kursem tworzą też `SchoolServiceOrder`; dla usług z `fulfillment_type=DRIVING_HOUR_BALANCE` powstaje `DrivingHourBalance`, dzięki czemu np. pakiet 10 jazd kupiony razem z kursem można później wykorzystać w terminarzu.

## Checkout standalone

Osobny zakup usługi szkoły używa centralnego endpointu płatności:

```text
POST /api/v1/payments/checkout-sessions/
```

Minimalny payload dla jednej usługi:

```json
{
  "sourceType": "school_service",
  "sourceUuid": "...",
  "quantity": 10,
  "acceptedConsents": ["TERMS_AND_CONDITIONS", "REFUND_POLICY"]
}
```

Payload koszyka usług tej samej szkoły:

```json
{
  "sourceType": "school_service",
  "schoolServiceItems": [
    {"serviceUuid": "...", "quantity": 2},
    {"serviceUuid": "...", "quantity": 1}
  ],
  "acceptedConsents": ["TERMS_AND_CONDITIONS", "REFUND_POLICY"]
}
```

Backend przyjmuje tylko aktywne usługi dostępne jako `available_standalone=true` z dodatnią ceną standalone, sprawdza zakres ilości i liczy kwotę na podstawie `standalone_price` / `standalone_discount_rules`. Jeżeli kupujący ma aktywny albo zakończony kurs w tej szkole i usługa ma dodatnią cenę dodatku kursowego, używana jest preferencyjna cena kursanta z `course_addon_price` / `course_addon_discount_rules`. Jeżeli dodatek kursowy jest darmowy (`course_addon_price=0`), zakup standalone pozostaje płatny według `standalone_price`, żeby np. badania lekarskie w cenie kursu nie tworzyły zerowej płatności standalone.

Koszyk może zawierać wiele różnych usług, ale wszystkie muszą należeć do jednej szkoły, ponieważ checkout ma jedno konto sprzedawcy. Checkout zapisuje `source_type=school_service`, konto sprzedawcy szkoły i metadane `serviceItems` ze snapshotem każdej pozycji: szkołę, usługę, typ usługi, typ realizacji, ilość, etykietę jednostki, cenę jednostkową i informację, czy klient jest kursantem szkoły. Dla pojedynczej usługi backend zachowuje także pola legacy snapshotu (`serviceUuid`, `quantity`, `unitPrice`, `serviceAmount`) używane przez istniejące widoki i testy. Po statusie `SUCCEEDED` użytkownik otrzymuje techniczne uprawnienie `school.service.<service_uuid>` dla każdej pozycji, powstają osobne `PaymentOrderLine` i `SchoolServiceOrder`, a dla usług z `fulfillment_type=DRIVING_HOUR_BALANCE` także `DrivingHourBalance`.

Podgląd kodu promocyjnego obsługuje ten sam typ źródła i może działać dla jednej pozycji albo całego koszyka:

```json
{
  "code": "JAZDY10",
  "sourceType": "school_service",
  "schoolServiceItems": [
    {"serviceUuid": "...", "quantity": 10},
    {"serviceUuid": "...", "quantity": 1}
  ]
}
```

## Zamówienia usług i saldo godzin

Udany checkout standalone tworzy domenowe zamówienie usługi w modelu `SchoolServiceOrder`. Koszyk wielopozycyjny tworzy osobny rekord dla każdej kupionej usługi, ale wszystkie rekordy wskazują tę samą `PaymentCheckoutSession`. Rekord przechowuje snapshot usługi z checkoutu: użytkownika, szkołę, usługę, typ usługi, typ realizacji, ilość, etykietę jednostki, cenę jednostkową, kwotę i referencję do sesji płatności. Jest idempotentny, więc ponowne przetworzenie tego samego webhooka nie dubluje zamówień.

Jeżeli usługa ma `fulfillment_type=DRIVING_HOUR_BALANCE`, backend tworzy `DrivingHourBalance`. Saldo ma liczbę kupionych jednostek, liczbę wykorzystanych jednostek, opcjonalną kategorię prawa jazdy oraz status `ACTIVE`, `USED_UP` albo `CANCELLED`. Dla usługi z dokładnie jedną kategorią saldo jest od razu przypięte do tej kategorii. Dla usług wielokategoryjnych kategoria pozostaje pusta i jest walidowana względem kategorii usługi podczas planowania lekcji.

Student może pobrać swoje zamówione usługi i salda przez:

```text
GET /api/v1/schools/my-service-orders/
GET /api/v1/schools/my-service-orders/<order_uuid>/
GET /api/v1/schools/my-driving-hour-balances/
```

`my-service-orders` zwraca tylko zamówienia zalogowanego użytkownika, bez danych klienta, za to z nazwą szkoły, usługą, statusem płatności, statusem realizacji, notatką realizacji i opcjonalnym `drivingHourBalanceUuid`. Lista obsługuje filtry `status`, `fulfillmentStatus`, `serviceType`, `fulfillmentType`, `q`, `limit` i `offset`, dzięki czemu frontend profilu może zbudować widok „Moje usługi” bez używania panelowego API szkoły.

Panel szkoły widzi zamówienia standalone przez API finansowe szkoły:

```text
GET   /api/v1/schools/memberships/<school_uuid>/service-orders/
GET   /api/v1/schools/memberships/<school_uuid>/service-orders/<order_uuid>/
PATCH /api/v1/schools/memberships/<school_uuid>/service-orders/<order_uuid>/
```

Lista wymaga `canViewFinances` i zwraca `orders` oraz `ordersTotalCount`. Obsługuje filtry `status`, `fulfillmentStatus`, `serviceType`, `fulfillmentType`, `q`, `limit` i `offset`. Aktualizacja wymaga `canManageFinances` i przyjmuje `fulfillmentStatus` oraz opcjonalne `fulfillmentNote`. Status realizacji jest niezależny od statusu płatności: płatność może być `PAID`, a realizacja `PENDING`, `IN_PROGRESS`, `COMPLETED` albo `CANCELLED`. Usługi automatyczne, takie jak saldo godzin, po utworzeniu salda dostają realizację `COMPLETED`; usługi ręczne zostają `PENDING`, żeby szkoła mogła je obsłużyć w panelu.

## API panelu szkoły

Katalog usług korzysta z uprawnień cennika szkoły.

```text
GET    /api/v1/schools/memberships/<school_uuid>/services/
POST   /api/v1/schools/memberships/<school_uuid>/services/
GET    /api/v1/schools/memberships/<school_uuid>/services/<service_uuid>/
PATCH  /api/v1/schools/memberships/<school_uuid>/services/<service_uuid>/
DELETE /api/v1/schools/memberships/<school_uuid>/services/<service_uuid>/
POST   /api/v1/schools/memberships/<school_uuid>/services/<service_uuid>/deactivate/
```

Odczyt wymaga `canViewPricing`, a zapis `canManagePricing`. Usunięcie i dezaktywacja nie kasują rekordu fizycznie, tylko ustawiają `is_active=false`, żeby historia przyszłych zamówień mogła dalej wskazywać na usługę.

## Seed

`seed_school_course_offers` potrafi tworzyć usługi przez opcjonalne pole `services` w profilu szkoły. Seed zawiera różne kombinacje do ręcznego testowania:

- jazdy doszkalające dostępne jako dodatek i osobny zakup, także dla kategorii A1, A2, A, B, B+E, C, C+E i D,
- różne ceny dla kursanta i osoby spoza szkoły, np. OSK ALEJA ma niższą cenę jazdy B w kontekście kursu niż standalone,
- pakiety godzin z rabatami ilościowymi, np. Auto Kurs, Bulwar i Vistula Driving School mają progi 10 godzin,
- standalone pakiet `Powrót za kółko B` w OSK Dobry Bieg zapisany jako 10 godzin salda jazd,
- podstawienie auta na egzamin,
- płatne i darmowe badania lekarskie, w tym darmowe badania TARVO jako dodatek do kursu,
- dodatkową pierwszą pomoc,
- materiały drukowane oraz darmowe materiały kursowe OSK ALEJA,
- wypożyczenie wyposażenia motocyklowego,
- zimowanie motocykla,
- nieaktywną usługę testową.

Katalog jest podłączony do publicznego profilu szkoły, szczegółów oferty kursu, panelu zarządzania szkoły, backendowego checkoutu standalone, domenowych zamówień usług oraz salda godzin jazdy. Osobny zakup usługi korzysta z `POST /api/v1/payments/checkout-sessions/` z `sourceType=school_service`; może wysłać pojedyncze `sourceUuid`/`quantity` albo koszyk `schoolServiceItems`. Po udanym checkoutcie powstaje `PaymentOrder`, linie zamówienia dla każdej pozycji, `SchoolServiceOrder`, techniczne uprawnienie `school.service.<service_uuid>`, a dla jazd doszkalających także `DrivingHourBalance`. `SchoolServiceOrder.source_label` przechowuje etykietę pozycji z ilością, np. `Badania lekarskie x 2 szt.`, a `service.name` pozostaje bazową nazwą katalogową usługi.

`seed_demo_data` tworzy również gotowy scenariusz prezentacyjny dla `new@drively.com`: użytkownik nie ma zapisu na kurs, ale ma opłacony koszyk usług AUTOWERA obejmujący 10 godzin jazd doszkalających B oraz podstawienie auta na egzamin. Dzięki temu widoki `my-service-orders` i salda jazd można testować od razu po seedzie, bez ręcznego przechodzenia checkoutu.
