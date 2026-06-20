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

### Moja dostępność instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Zwraca dostępność aktualnie zalogowanego instruktora.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Aktualizuje dostępność aktualnie zalogowanego instruktora. Instruktor może zarządzać własnym grafikiem, a osoba z `canManageAvailability` może korzystać z tego samego kontraktu dla własnego profilu. Endpoint przyjmuje częściowe aktualizacje: można wysłać samo `weeklyAvailability` albo samo `dateExceptions`.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/me/preview/`

Symuluje zmianę dostępności aktualnie zalogowanego instruktora bez zapisu. Frontend używa go przed potwierdzeniem urlopu albo dodatkowej dostępności, żeby pokazać kolidujące lekcje i ostrzec przed zakresem pokrywającym się ze standardowym grafikiem.

### Dostępność wskazanego instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Zwraca dostępność konkretnego instruktora. Wymaga uprawnień do podglądu dostępności.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Aktualizuje dostępność konkretnego instruktora. Wymaga uprawnień `canManageAvailability` albo `canEditSchoolSettings`.

`POST /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/preview/`

Symuluje zmianę dostępności wskazanego instruktora bez zapisu. Endpoint jest przeznaczony dla widoków administracyjnych zarządzających grafikiem kadry.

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

`conflictingLessons` pozwala pokazać instruktorowi, które zajęcia trzeba przełożyć albo odwołać przed urlopem. `extraAvailabilityOverlaps` pozwala frontendowi zapytać, czy użytkownik miał na myśli tylko część dodatkowego terminu poza standardowym grafikiem.

## Walidacja zapisu dostępności

Przed zapisem backend symuluje nową dostępność i sprawdza wszystkie przyszłe zaplanowane lekcje. Zapis zostanie odrzucony z polem `conflicts`, jeżeli nowy grafik, urlop instruktora albo zamknięcie szkoły spowodowałyby, że istniejąca lekcja wypadnie poza dostępność szkoły lub instruktora. Najpierw trzeba przełożyć albo odwołać kolidujące lekcje.

Wyjątki dat nie mogą nachodzić na siebie w obrębie tej samej daty.

## Walidacja planowania lekcji

Podczas tworzenia i przekładania lekcji backend sprawdza kolejno:

1. czy termin mieści się w dostępności szkoły,
2. czy termin mieści się w dostępności instruktora,
3. czy kursant, instruktor lub pojazd nie mają konfliktu w tym czasie.

Wyjątek daty z `is_available=false` blokuje termin nawet wtedy, gdy tygodniowa dostępność normalnie pozwalałaby zaplanować lekcję.
