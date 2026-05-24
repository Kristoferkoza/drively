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

Aktualizuje dostępność szkoły. Wymaga uprawnień `canManageAvailability` albo `canEditSchoolSettings`.

### Moja dostępność instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Zwraca dostępność aktualnie zalogowanego instruktora.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/me/`

Aktualizuje dostępność aktualnie zalogowanego instruktora. Instruktor może zarządzać własnym grafikiem, a osoba z `canManageAvailability` może korzystać z tego samego kontraktu dla własnego profilu.

### Dostępność wskazanego instruktora

`GET /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Zwraca dostępność konkretnego instruktora. Wymaga uprawnień do podglądu dostępności.

`PATCH /api/v1/schools/memberships/{schoolUuid}/availability/instructors/{instructorUuid}/`

Aktualizuje dostępność konkretnego instruktora. Wymaga uprawnień `canManageAvailability` albo `canEditSchoolSettings`.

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

## Walidacja planowania lekcji

Podczas tworzenia i przekładania lekcji backend sprawdza kolejno:

1. czy termin mieści się w dostępności szkoły,
2. czy termin mieści się w dostępności instruktora,
3. czy kursant, instruktor lub pojazd nie mają konfliktu w tym czasie.

Wyjątek daty z `is_available=false` blokuje termin nawet wtedy, gdy tygodniowa dostępność normalnie pozwalałaby zaplanować lekcję.
