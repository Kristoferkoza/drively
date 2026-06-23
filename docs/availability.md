# Dostępność szkoły i instruktorów

Ten moduł przechowuje realną dostępność szkoły oraz instruktorów w modelu `InstructorAvailabilitySlot`.

## Model danych

Pojedynczy slot może opisywać:

- cykliczną dostępność tygodniową, gdy ustawione jest `weekday`,
- wyjątek dla konkretnej daty, gdy ustawione jest `date`,
- dostępność szkoły, gdy `instructor` jest puste,
- dostępność instruktora, gdy `instructor` wskazuje `SchoolStaffMembership`.

`is_available=true` oznacza dostępny zakres godzin. `is_available=false` służy do wyjątków niedostępności, na przykład urlopu instruktora albo zamknięcia szkoły w danym dniu.

## Endpointy

### Dostępność szkoły i instruktorów

`GET /api/v1/schools/memberships/{schoolUuid}/availability/`

Zwraca tygodniową dostępność szkoły, wyjątki szkoły oraz listę instruktorów z ich dostępnością.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/`

Aktualizuje dostępność szkoły. Wymaga uprawnień `canManageAvailability` albo `canEditSchoolSettings`. Endpoint przyjmuje częściowe aktualizacje: można wysłać samo `weeklyAvailability` albo samo `dateExceptions`.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/preview/`

Symuluje zmianę dostępności szkoły bez zapisu. Przyjmuje ten sam payload co `PATCH` i zwraca listę przyszłych lekcji, które po zmianie wypadłyby poza dostępność.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/date-exceptions/`

Dodaje pojedynczy wyjątek daty szkoły bez wysyłania pełnej listy `dateExceptions`. Endpoint zwraca aktualny payload dostępności szkoły.

`DELETE /api/v1/schools/memberships/{schoolUuid}/availability/date-exceptions/{exceptionUuid}/`

Usuwa pojedynczy wyjątek daty szkoły i zwraca aktualny payload dostępności szkoły. Usunięcie zostanie odrzucone, jeśli zaplanowana lekcja zależy od usuwanego dodatkowego zakresu dostępności.

### Moja dostępność instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Zwraca dostępność aktualnie zalogowanego instruktora.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Aktualizuje dostępność aktualnie zalogowanego instruktora. Instruktor może zarządzać własnym grafikiem, a osoba z `canManageAvailability` może korzystać z tego samego kontraktu dla własnego profilu. Endpoint przyjmuje częściowe aktualizacje: można wysłać samo `weeklyAvailability` albo samo `dateExceptions`.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/me/preview/`

Symuluje zmianę dostępności aktualnie zalogowanego instruktora bez zapisu. Frontend używa go przed potwierdzeniem urlopu albo dodatkowej dostępności, żeby pokazać kolidujące lekcje i ostrzec przed zakresem pokrywającym się ze standardowym grafikiem.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/me/date-exceptions/`

Dodaje pojedynczy urlop, niedostępność godzinową albo dodatkowy termin aktualnie zalogowanego instruktora. Endpoint przyjmuje jeden obiekt wyjątku daty i zwraca aktualną dostępność instruktora, dzięki czemu frontend nie musi wykonywać pełnego replacementu `dateExceptions` przy każdej pojedynczej akcji.

`DELETE /api/v1/schools/memberships/{schoolUuid}/availability/me/date-exceptions/{exceptionUuid}/`

Usuwa pojedynczy wyjątek daty aktualnie zalogowanego instruktora i zwraca aktualną dostępność. Usunięcie dodatkowej dostępności zostanie odrzucone, jeśli jakaś przyszła lekcja zależy od tego wyjątku.

### Dostępność wskazanego instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Zwraca dostępność konkretnego instruktora. Wymaga uprawnień do podglądu dostępności.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Aktualizuje dostępność konkretnego instruktora. Wymaga uprawnień `canManageAvailability` albo `canEditSchoolSettings`.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/preview/`

Symuluje zmianę dostępności wskazanego instruktora bez zapisu. Endpoint jest przeznaczony dla widoków administracyjnych zarządzających grafikiem kadry.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/date-exceptions/`

Dodaje pojedynczy wyjątek daty wskazanego instruktora i zwraca aktualną dostępność tego instruktora.

`DELETE /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/date-exceptions/{exceptionUuid}/`

Usuwa pojedynczy wyjątek daty wskazanego instruktora i zwraca aktualną dostępność tego instruktora.

## Format zapisu tygodniowego

```json
{
  "weeklyAvailability": {
    "MONDAY": { "enabled": true, "ranges": [{ "from": "08:00", "to": "16:00" }] },
    "TUESDAY": { "enabled": false, "ranges": [] },
    "WEDNESDAY": { "enabled": false, "ranges": [] },
    "THURSDAY": { "enabled": false, "ranges": [] },
    "FRIDAY": { "enabled": false, "ranges": [] },
    "SATURDAY": { "enabled": false, "ranges": [] },
    "SUNDAY": { "enabled": false, "ranges": [] }
  }
}
```

## Format wyjątków dat

```json
{
  "dateExceptions": [
    {
      "date": "2026-06-01",
      "from": "00:00",
      "to": "23:59",
      "isAvailable": false,
      "note": "Urlop"
    }
  ]
}
```

`isAvailable=false` oznacza niedostępność. `isAvailable=true` oznacza dodatkową dostępność w konkretnej dacie, na przykład jednorazowy dyżur poza standardowym tygodniowym grafikiem. Zakres `00:00-23:59` jest używany jako całodniowy urlop albo całodzienne zamknięcie szkoły.

Ten sam obiekt jest ciałem żądania w endpointach `date-exceptions/`, ale bez zewnętrznej tablicy `dateExceptions`.

## Format odpowiedzi preview

Endpointy `preview` zwracają między innymi:

```json
{
  "hasLessonConflicts": true,
  "conflictingLessonsCount": 1,
  "conflictingLessons": [
    {
      "uuid": "...",
      "date": "2026-06-01",
      "from": "10:00",
      "to": "11:30",
      "studentName": "Jan Kursant",
      "summary": "01.06.2026 10:00-11:30 (Jan Kursant)"
    }
  ],
  "extraAvailabilityOverlaps": [
    {
      "date": "2026-06-01",
      "requestedRange": { "from": "10:00", "to": "14:00" },
      "overlappingWeeklyRanges": [{ "from": "09:00", "to": "12:00" }],
      "suggestedRanges": [{ "from": "12:00", "to": "14:00" }],
      "isFullyCovered": false
    }
  ]
}
```

`conflictingLessons` pozwala pokazać instruktorowi, które zajęcia trzeba przełożyć albo odwołać przed urlopem lub przed usunięciem dodatkowej dostępności. Aktywne propozycje lekcji są traktowane jak konflikty, bo rezerwują instruktora, kursanta, pojazd i saldo praktyki do czasu akceptacji, odrzucenia albo wygaśnięcia. Frontend może symulować usunięcie wpisu przez wysłanie do preview listy `dateExceptions` bez usuwanych UUID-ów, a właściwy `DELETE` wykonać dopiero po bezkonfliktowym potwierdzeniu. `extraAvailabilityOverlaps` pozwala frontendowi zapytać, czy użytkownik miał na myśli tylko część dodatkowego terminu poza standardowym grafikiem.

## Walidacja zapisu dostępności

Przed zapisem backend symuluje nową dostępność i sprawdza przyszłe zaplanowane lekcje oraz aktywne propozycje lekcji, na które dana zmiana realnie może wpłynąć. Zapis zostanie odrzucony z polem `conflicts`, jeżeli nowy grafik, urlop instruktora albo zamknięcie szkoły spowodowałyby, że istniejąca lekcja wypadnie poza dostępność szkoły lub instruktora. Najpierw trzeba przełożyć albo odwołać kolidujące lekcje.

Zmiana tygodniowego grafiku jest traktowana jako szeroka zmiana dostępności, więc walidacja obejmuje wszystkie przyszłe lekcje danej szkoły albo instruktora. Zmiana wyjątków dat jest węższa: dodanie niedostępności sprawdza tylko lekcje nachodzące na dodawany zakres, a usunięcie dodatkowej dostępności sprawdza tylko lekcje nachodzące na usuwany zakres. Dodanie dodatkowej dostępności i usunięcie niedostępności nie mogą unieważnić zaplanowanych lekcji, więc nie blokują zapisu przez niepowiązane konflikty z innych dni.

Tygodniowe zakresy dostępności nie mogą nachodzić na siebie w obrębie tego samego dnia tygodnia, a wyjątki dat nie mogą nachodzić na siebie w obrębie tej samej daty. Ta walidacja działa w serializerach API oraz w serwisie `apps/schools/services/availability.py`, żeby przyszły generator slotów i operacje batchowe nie mogły zapisać nakładającego się grafiku z pominięciem warstwy HTTP. Endpointy pojedynczych wyjątków wykonują tę samą walidację overlapów oraz zakresową walidację konfliktów lekcji, ale zapisują albo usuwają tylko wskazany wpis zamiast zastępować całą listę wyjątków. UI powinno jednak używać preview również przed usunięciem, żeby użytkownik dostał listę lekcji zależnych od dodatkowej dostępności zanim wyśle destrukcyjną operację.

Obliczenia zakresów godzinowych używają wspólnego modułu `apps/schools/services/time_ranges.py`. Ten sam zestaw helperów obsługuje odejmowanie urlopów, sugerowanie zakresów dodatkowej dostępności i wyliczanie slotów lekcji, dlatego nowa logika kalendarzowa nie powinna dodawać lokalnych kopii `time_to_minutes`, merge/intersection/subtract zakresów ani ręcznych testów overlapów.



## Read model kalendarza

`GET /api/v1/schools/memberships/{schoolUuid}/calendar/range/`

Endpoint jest backendowym fundamentem pod rozbudowany kalendarz szkoły i instruktora.
Zwraca jeden spójny read model dla zakresu dat zamiast zmuszać frontend do
składania osobno lekcji, stałego grafiku, urlopów, dodatkowej dostępności i
slotów rezerwacyjnych. Zakres może mieć maksymalnie 31 dni, więc widok mobilny
może pobierać pojedynczy dzień, a tablet/laptop/monitor tydzień albo kilka
tyodni do szybszej nawigacji.

Parametry query:

- `dateFrom` - pierwszy dzień zakresu, wymagany,
- `dateTo` - ostatni dzień zakresu, wymagany,
- `instructorUuid` - opcjonalny UUID użytkownika instruktora.

Pracownik z uprawnieniami do zarządzania dostępnością, lekcjami albo kadrą może
pobrać kalendarz wybranego instruktora lub wszystkich instruktorów prowadzących
jazdy. Instruktor bez takich uprawnień domyślnie dostaje własny kalendarz i nie
może podejrzeć kalendarza innego instruktora.

Odpowiedź zawiera:

- `instructors` - instruktorów objętych zakresem,
- `events` - posortowane zdarzenia kalendarza,
- `legend` - typy warstw, które frontend może pokazać jako legendę kolorów.

`events` ma warstwy:

- `lesson` - jazdy i propozycje terminów, w tym statusy `scheduled`,
  `proposed`, `completed`, `cancelled`, `expired` i `no_show`,
- `bookable_slot` - konkretne sloty wystawione kursantom do rezerwacji,
- `school_availability` i `instructor_availability` - stały grafik albo
  dodatkowe okna dostępności,
- `school_unavailable` i `instructor_unavailable` - zamknięcie szkoły, urlop
  albo niedostępność instruktora.

Każde zdarzenie ma `startsAt`, `endsAt`, `startTime`, `endTime`, `title`,
`subtitle`, `statusLabel`, `tone`, `isBlocking` oraz dane instruktora. Dzięki
temu frontend może od razu wyrenderować prostokąty kalendarza i panel
szczegółów bez używania technicznych nazw modeli.

## Sloty rezerwacyjne instruktora

`InstructorAvailabilitySlot` nadal opisuje szeroką dostępność szkoły i
instruktora: stały grafik, urlopy, niedostępności i dodatkowe okna pracy.
Samodzielna rezerwacja kursanta nie dzieli już jednak takiego okna na dowolne
godziny startu. Kursant widzi tylko aktywne `InstructorBookableLessonSlot` -
konkretne fragmenty dnia wystawione przez instruktora lub szkołę.

Taki slot ma jedną datę, godzinę rozpoczęcia i zakończenia. Przed pokazaniem go
kursantowi backend nadal sprawdza, czy slot mieści się w bieżącej dostępności
szkoły i instruktora, czy nie koliduje z lekcjami lub aktywnymi propozycjami
oraz czy istnieje wolny pojazd dla kategorii kursu. Dzięki temu instruktor może
pracować np. `08:00-16:00`, ale wystawić tylko równe bloki `08:00-09:30`,
`09:30-11:00`, `11:15-12:45` itd. i nie tracić półgodzinnych fragmentów dnia
przez przypadkowe rezerwacje o `08:30` albo `14:30`.


## Zarządzanie slotami rezerwacyjnymi

`POST /api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/`

Endpoint dzieli wskazany zakres czasu na konkretne sloty rezerwacyjne instruktora.
Przyjmuje `instructorUuid`, `date`, `startTime`, `endTime`, `durationMinutes`
(`60`, `90` albo `120`) i opcjonalną `note`. Zakres musi dzielić się równo
na wybraną długość slotu. Jeśli `08:00-16:00` zostanie podzielone na sloty
60-minutowe, powstanie osiem bloków. Jeśli zakres zostawiałby pustą końcówkę,
np. `08:00-15:30` przy slotach 60-minutowych, backend odrzuca zapis
przyjaznym komunikatem zamiast tworzyć grafik z ukrytą stratą czasu.

Przed zapisem backend sprawdza, czy cały zakres mieści się w aktualnej
dostępności instruktora, nie nachodzi na zaplanowane lekcje lub aktywne
propozycje i nie koliduje z już wystawionymi slotami. Godziny pracy szkoły nie
ograniczają slotów rezerwacyjnych, bo liczy się grafik prowadzącego. Instruktor może
zarządzać własnymi slotami, a osoba z `canManageAvailability` może zarządzać
slotami dowolnego instruktora w szkole.

`DELETE /api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/{slotUuid}/`

Ukrywa slot przed kursantami przez ustawienie `is_active=false`. Nieaktywny slot
nie jest zwracany w read modelu kalendarza instruktora, dzięki czemu kalendarz
nie miesza realnie wolnych terminów z usuniętymi lub zużytymi slotami.

## Wolne sloty lekcji

`GET /api/v1/schools/memberships/{schoolUuid}/lessons/available-slots/`

Endpoint zwraca dni i wolne sloty lekcji dla wskazanego instruktora. Korzysta jednocześnie z dostępności szkoły, dostępności instruktora, urlopów/niedostępności, dodatkowych terminów oraz zaplanowanych lekcji i aktywnych propozycji instruktora. Jeśli frontend przekaże `vehicleUuid`, endpoint odfiltruje też terminy, w których wybrany pojazd ma zaplanowaną lekcję albo aktywną propozycję. Jeśli przekaże `enrollmentUuid` albo `drivingHourBalanceUuid`, endpoint odfiltruje również terminy, w których ten sam kursant ma inną zaplanowaną jazdę albo propozycję oczekującą na decyzję. Jest to fundament pod wybieranie terminu w formularzu planowania i przekładania lekcji.

Parametry query:

- `instructorUuid` - wymagany UUID użytkownika instruktora,
- `vehicleUuid` - opcjonalny UUID pojazdu, który ma zostać uwzględniony przy odfiltrowywaniu zajętych terminów,
- `enrollmentUuid` - opcjonalny UUID kursu, którego kursant ma zostać uwzględniony przy odfiltrowywaniu zajętych terminów,
- `drivingHourBalanceUuid` - opcjonalny UUID salda godzin, którego kursant ma zostać uwzględniony przy odfiltrowywaniu zajętych terminów; nie można wysłać go razem z `enrollmentUuid`,
- `dateFrom` - pierwszy dzień zakresu, domyślnie dzisiaj,
- `dateTo` - ostatni dzień zakresu, domyślnie 13 dni po `dateFrom`, maksymalnie 31 dni zakresu,
- `durationMinutes` - długość lekcji w minutach, domyślnie `90`,
- `stepMinutes` - odstęp między proponowanymi godzinami startu, domyślnie `30`.

Przykładowa odpowiedź:

```json
{
  "instructorUuid": "...",
  "vehicleUuid": "...",
  "enrollmentUuid": "...",
  "drivingHourBalanceUuid": null,
  "dateFrom": "2026-06-22",
  "dateTo": "2026-06-28",
  "durationMinutes": 90,
  "stepMinutes": 30,
  "days": [
    {
      "date": "2026-06-22",
      "weekday": 0,
      "slots": [
        {
          "startsAt": "2026-06-22T09:00:00+02:00",
          "endsAt": "2026-06-22T10:30:00+02:00",
          "startTime": "09:00",
          "endTime": "10:30"
        }
      ]
    }
  ]
}
```

Instruktor bez `canManageLessons` może pobrać tylko własne sloty. Osoba z `canManageLessons` może pobierać sloty dowolnego aktywnego instruktora w szkole. `vehicleUuid` jest opcjonalne: bez niego endpoint pokazuje wolne terminy instruktora, a z nim dodatkowo usuwa sloty zajęte przez wybrany aktywny pojazd. `enrollmentUuid` i `drivingHourBalanceUuid` również są opcjonalne. Gdy jedno z tych pól jest przekazane, endpoint ustala kursanta z wybranego źródła lekcji i usuwa sloty zajęte przez jego inne zaplanowane jazdy albo aktywne propozycje. Finalna walidacja zapisu lekcji nadal pozostaje obowiązkowa, bo formularz może zmienić dane między pobraniem slotów a zapisem.

## Walidacja planowania lekcji

Podczas tworzenia i przekładania lekcji backend sprawdza kolejno:

1. czy termin mieści się w dostępności szkoły,
2. czy termin mieści się w dostępności instruktora,
3. czy kursant, instruktor lub pojazd nie mają konfliktu w tym czasie.

Aktywna propozycja lekcji (`PROPOSED`) jest traktowana tak samo jak
zaplanowana lekcja przy walidacji konfliktów, preview urlopów, wolnych slotach i
rezerwowaniu godzin praktyki. Dzięki temu termin nie pojawia się innym
użytkownikom do czasu decyzji kursanta albo automatycznego wygaśnięcia.

Wyjątek daty z `is_available=false` blokuje termin nawet wtedy, gdy tygodniowa dostępność normalnie pozwalałaby zaplanować lekcję.

## Seed demo

Demo seed tworzy zarówno urlopy/niedostępności, jak i dodatkowe terminy pracy instruktorów. Dodatkowe terminy obejmują też przykład dwóch rozłącznych fragmentów jednego dnia, który odpowiada frontendowemu zapisowi skorygowanych sugestii z preview. AUTOWERA ma dodatkowo gwarantowane okno dostępności instruktora `08:00-10:00` oraz materializowany slot rezerwacyjny `08:00-09:30` osiem dni po uruchomieniu seeda, żeby `student@drively.com` mógł od razu sprawdzić samodzielną rezerwację jazdy bez ręcznego przygotowania danych.
