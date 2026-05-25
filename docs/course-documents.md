# Dokumenty kursanta

Moduł dokumentów kursanta opiera się na modelu `CourseDocument`. Na start przechowujemy wyłącznie metadane i statusy dokumentów, bez uploadu plików.

## Zakres dokumentów

Dla każdego aktywnego zapisu na kurs system utrzymuje checklistę dokumentów:

- `PKK` — Profil Kandydata na Kierowcę,
- `MEDICAL_CERTIFICATE` — orzeczenie lekarskie,
- `GUARDIAN_CONSENT` — zgoda rodzica lub opiekuna, wymagana dla osób poniżej 18 lat,
- `PSYCHOLOGICAL_CERTIFICATE` — orzeczenie psychologiczne dla kategorii, które mają `requires_psychological_certificate=true`.

Dokumenty wymagane są wyliczane z kategorii prawa jazdy oraz daty urodzenia kursanta. Dzięki temu kategorie zawodowe automatycznie dostają dodatkowy dokument psychologiczny.

## Statusy

Główne statusy używane w UI:

- `MISSING` — dokument nie został jeszcze dostarczony,
- `RECEIVED` — szkoła otrzymała dokument, ale nie zaakceptowała go jeszcze końcowo,
- `NEEDS_CORRECTION` — dokument wymaga poprawy,
- `ACCEPTED` — dokument został zaakceptowany.

Statusy `PENDING` i `REJECTED` pozostają w modelu jako wartości kompatybilnościowe dla wcześniejszej checklisty gotowości.

## Weryfikacja

Pole `verified_by` i `verified_at` jest ustawiane wtedy, gdy pracownik szkoły oznacza dokument jako zaakceptowany albo wymagający poprawy. Status `RECEIVED` nie oznacza jeszcze końcowej weryfikacji.

## Endpointy

`GET /api/v1/schools/memberships/{schoolUuid}/documents/`

Zwraca listę dokumentów kursantów szkoły wraz z licznikami statusów. Obsługiwane filtry:

- `search` / `szukaj`,
- `category` / `kategoria`,
- `type` / `typ`,
- `status`,
- `limit`,
- `offset`.

`PATCH /api/v1/schools/memberships/{schoolUuid}/documents/{documentUuid}/`

Aktualizuje status dokumentu, numer dokumentu i notatkę. Aktualizacja synchronizuje również checklistę gotowości kursanta.

## Uprawnienia

Podgląd dokumentów wymaga jednego z uprawnień:

- `canViewDocuments`,
- `canManageDocuments`,
- `canViewStudents`,
- `canManageStudents`.

Edycja dokumentów wymaga `canManageDocuments` albo `canManageStudents`.
