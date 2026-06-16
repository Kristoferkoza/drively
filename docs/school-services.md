# Usługi dodatkowe szkoły

Katalog usług szkoły opisuje produkty, które nie są pełnym kursem prawa jazdy. Kurs nadal jest obsługiwany przez `SchoolCourseOffer`, a usługi dodatkowe są osobnym modelem `SchoolService`, żeby szkoła mogła sprzedawać lub prezentować rzeczy takie jak jazdy doszkalające, badania lekarskie, podstawienie auta na egzamin czy wypożyczenie wyposażenia.

## Dlaczego to osobny katalog

Dotychczasowy `SchoolCourseExtra` jest dodatkiem do konkretnej oferty kursu. To jest dobre dla checkboxów w checkoutcie kursu, ale za wąskie dla realnych ofert szkół. Ta sama pozycja może być:

- dodatkiem do kursu,
- osobną usługą dla osoby, która nie jest zapisana do szkoły,
- dostępna w obu miejscach z inną ceną,
- usługą organizacyjną, która nie tworzy kursu ani godzin praktyki.

`SchoolService` opisuje taki produkt niezależnie od kursu. Publiczny profil szkoły i publiczne szczegóły oferty kursu korzystają już z tego katalogu do prezentowania usług. Checkout kursu nadal używa historycznego `SchoolCourseExtra`, dopóki nie zostanie przeniesiony na nowy katalog w osobnym patchu.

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

Nie ma osobnego pola `standalone_student_price`. Kursant szkoły korzysta z ceny `course_addon_price`, a osoba spoza szkoły z `standalone_price`. Dzięki temu unikamy trzeciej ceny, która dublowałaby logikę dodatku do kursu.

Reguły rabatowe też są rozdzielone:

```text
course_addon_discount_rules
standalone_discount_rules
```

To pozwala ustawić np. 10 godzin jazd doszkalających taniej dla kursanta niż dla osoby z zewnątrz.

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

`fulfillment_type` opisuje, co powinno stać się po zakupie. W pierwszym patchu jest to tylko informacja katalogowa, ale kolejne patche będą wykorzystywać te wartości przy checkoutach i harmonogramie:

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

Pole `standaloneServices` zawiera usługi z `available_standalone=true`, ceną `standalone_price` i regułami `standalone_discount_rules`. Usługi nieaktywne oraz dostępne wyłącznie jako dodatek do kursu nie są zwracane w tej liście.

Publiczne szczegóły oferty kursu zwracają aktywne usługi katalogowe dostępne jako dodatki do tej konkretnej kategorii prawa jazdy:

```text
GET /api/v1/schools/course-offers/<course_uuid>/
```

Pole `serviceAddons` zawiera usługi z `available_as_course_addon=true`, ceną `course_addon_price` i regułami `course_addon_discount_rules`. Jeżeli usługa ma przypisane kategorie, pojawia się tylko przy ofertach zgodnych z tymi kategoriami. Usługa bez przypisanych kategorii jest traktowana jako pasująca do każdej aktywnej oferty szkoły. Stare pole `courseExtras` nadal jest zwracane osobno i pozostaje źródłem danych dla obecnego checkoutu kursu.

Publiczny serializer usług zwraca:

```text
uuid, name, description, serviceType, fulfillmentType, categories, price, unitLabel, minQuantity, maxQuantity, discountRules, availableAsCourseAddon, availableStandalone
```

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

- jazdy doszkalające B dostępne jako dodatek i osobny zakup,
- różne ceny dla kursanta i osoby spoza szkoły,
- pakiety godzin z rabatami ilościowymi,
- podstawienie auta na egzamin,
- badania lekarskie i psychologiczne,
- dodatkową pierwszą pomoc,
- materiały drukowane,
- wypożyczenie wyposażenia motocyklowego,
- zimowanie motocykla,
- nieaktywną usługę testową.

Katalog jest już podłączony do publicznego profilu szkoły i szczegółów oferty kursu. W kolejnych patchach zostaną dodane frontendowe widoki zarządzania usługami, checkout standalone oraz saldo godzin jazdy.
