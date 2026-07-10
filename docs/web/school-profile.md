# School profile area

The school profile area is opened from the main school dashboard card `Szkoła`:

```text
/szkoly/[uuid]/szkola
```

The area uses one route-backed `TabNav`. It does not render a separate overview tab or nested settings tabs. The `/szkola` root redirects to the first tab available for the current membership, usually `Dane szkoły`.

## Tabs

- `Dane szkoły` (`/szkoly/[uuid]/szkola/dane`) contains the public profile data form: name, description, address, phone, coordinates, contact data, links and multiline opening-hours/contact-hours copy. Public school profiles render this copy as separate contact-hour rows, splitting new lines and legacy semicolon-separated entries.
- `Godziny pracy` (`/szkoly/[uuid]/szkola/godziny-pracy`) configures school-wide recurring working hours with multiple slots per day and school-wide date exceptions. The weekly preview is shown under the editor to avoid a wide side layout.
- `Organizacja` (`/szkoly/[uuid]/szkola/organizacja`) contains registry and organization metadata.
- `Preferencje` (`/szkoly/[uuid]/szkola/preferencje`) contains school-level preferences.
- `Ogłoszenia` (`/szkoly/[uuid]/szkola/ogloszenia`) contains the full announcement management list. Cards use a full-width list on smaller screens and two columns on wide screens.
- `Mój grafik` (`/szkoly/[uuid]/szkola/moj-grafik`) lets the instructor choose their preferred lesson duration for the reservation-slot generator and edits the instructor recurring weekly schedule with multiple availability slots per day. The weekly preview is shown under the editor.
- `Urlopy` (`/szkoly/[uuid]/szkola/urlopy`) adds full-day instructor leave from a date range and lists already planned unavailable periods as grouped, full-width rows below the form.
- `Dodatkowe terminy` (`/szkoly/[uuid]/szkola/dodatkowa-dostepnosc`) adds a one-off extra work slot for a single day and lists already planned extra availability as operational rows below the form.

## Access rules

`Ogłoszenia` are visible to every school member who can open the school panel.

`Dane szkoły`, `Organizacja` and `Preferencje` require the school settings permission group. Forms become read-only when the user can view settings but does not have `canEditSchoolSettings`.

`Godziny pracy` requires the school availability management group.

`Mój grafik`, `Urlopy` and `Dodatkowe terminy` are visible when the membership can edit instructor availability through `canTeachLessons` or `canManageAvailability`.

## Routing notes

The old `/szkoly/[uuid]/szkola/ustawienia/*` nested settings routes and `/szkoly/[uuid]/szkola/dostepnosc` route were removed. Use top-level `/szkola/*` tabs so the user does not move through two independent tab navigations inside the same area.

## Important files

```text
src/app/(dashboard)/szkoly/[uuid]/szkola/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/dane/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/godziny-pracy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/organizacja/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/preferencje/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/PreferredLessonDurationCard.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/components/SchoolProfileAreaShell.tsx
src/app/(dashboard)/szkoly/[uuid]/_shared/components/SchoolAreaTabs.tsx
src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts
src/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/components/SchoolContactHours.tsx
src/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/lib/contact-hours.ts
```
