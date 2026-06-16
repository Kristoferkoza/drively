# Dokumenty kursanta

Moduł dokumentów kursanta opiera się na modelach `CourseDocument` oraz
`CourseDocumentAttachment`. `CourseDocument` przechowuje checklistę, status i notatki,
a `CourseDocumentAttachment` przechowuje historię przesłanych plików.

## Zakres dokumentów

Dla każdego aktywnego zapisu na kurs system utrzymuje checklistę dokumentów:

- `PKK` — Profil Kandydata na Kierowcę,
- `MEDICAL_CERTIFICATE` — orzeczenie lekarskie,
- `GUARDIAN_CONSENT` — zgoda rodzica lub opiekuna, wymagana dla osób poniżej 18 lat,
- `PSYCHOLOGICAL_CERTIFICATE` — orzeczenie psychologiczne dla kategorii, które mają `requires_psychological_certificate=true`.

Dokumenty wymagane są wyliczane z kategorii prawa jazdy oraz daty urodzenia kursanta.
Dzięki temu kategorie zawodowe automatycznie dostają dodatkowy dokument psychologiczny.

## Statusy

Główne statusy używane w UI:

- `MISSING` — dokument nie został jeszcze dostarczony,
- `RECEIVED` — szkoła otrzymała dokument poza systemem, ale nie zaakceptowała go jeszcze końcowo,
- `PENDING` — plik został przesłany i czeka na weryfikację,
- `NEEDS_CORRECTION` — dokument wymaga poprawy,
- `ACCEPTED` — dokument został zaakceptowany,
- `REJECTED` — dokument został odrzucony.

Upload pliku zawsze ustawia status `PENDING` i czyści wcześniejsze dane weryfikacji.
Dopiero ręczna akceptacja przez pracownika szkoły synchronizuje gotowość kursanta przez `apps/schools/services/readiness/documents.py`.

## Załączniki

Załączniki są przechowywane jako osobne rekordy `CourseDocumentAttachment`, dzięki czemu
możemy zachować historię przesłań. Najnowszy załącznik jest prezentowany w UI jako
aktualny plik dokumentu.

Obsługiwane formaty:

- PDF,
- JPG/JPEG,
- PNG,
- WEBP.

Maksymalny rozmiar pliku: 10 MB.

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

Aktualizuje status dokumentu, numer dokumentu i notatkę. Aktualizacja synchronizuje
checklistę gotowości kursanta przez service dokumentów readiness.

`POST /api/v1/schools/memberships/{schoolUuid}/documents/{documentUuid}/upload/`

Przesyła plik dokumentu przez pracownika szkoły.

`POST /api/v1/schools/my-courses/{courseUuid}/documents/{documentUuid}/upload/`

Przesyła plik dokumentu przez kursanta z poziomu szczegółów jego kursu.

## Uprawnienia

Podgląd dokumentów wymaga jednego z uprawnień:

- `canViewDocuments`,
- `canManageDocuments`,
- `canViewStudents`,
- `canManageStudents`.

Upload i edycja dokumentów przez szkołę wymagają `canManageDocuments` albo
`canManageStudents`. Kursant może przesyłać wyłącznie dokumenty należące do jego własnego
zapisu na kurs.

## Pokrycie w seedzie demo

`seed_demo_data` tworzy scenariusze dokumentów AUTOWERA dla lokalnych person `drively.com`.
Rekordy demo pokrywają wszystkie statusy dokumentów: brak dokumentu przy nowym kursie,
otrzymane PKK czekające na weryfikację, dodatkowy dokument weryfikowany przez biuro,
PKK wymagające poprawy, odrzucone orzeczenie lekarskie oraz zaakceptowane dokumenty
dla kursantów gotowych do egzaminu i po zakończonym kursie. Są to lokalne dane workflow
do testowania panelu, nie publiczne dokumenty realnej szkoły.
