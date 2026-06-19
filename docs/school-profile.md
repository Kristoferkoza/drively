# School profile area

The school profile area is opened from the main school dashboard card `Szkoła`:

```text
/szkoly/[uuid]/szkola
```

It uses the shared school area pattern: `DashboardHeader`, route-backed `TabNav`, tab visibility derived from `src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts`, and focused tab pages instead of a long standalone dashboard view.

## Tabs

- `Przegląd` (`/szkoly/[uuid]/szkola`) shows the school profile card, announcement preview and instructor self-availability preview. These overview cards live in `szkola/components`, while announcement preview schemas live next to the announcement area in `szkola/ogloszenia/lib/preview-schemas.ts`.
- `Ogłoszenia` (`/szkoly/[uuid]/szkola/ogloszenia`) contains the full announcement management list. All school members can read announcements, while create/edit/delete actions still require `canManageAnnouncements`.
- `Mój grafik` (`/szkoly/[uuid]/szkola/dostepnosc`) lets instructors or staff with availability management access edit their own working hours and date exceptions.
- `Ustawienia` (`/szkoly/[uuid]/szkola/ustawienia`) contains the nested school settings tabs for profile data, school working hours, organization and preferences.

## Access rules

The `Szkoła` overview and `Ogłoszenia` tabs are visible to every school member who can open the school panel.

`Mój grafik` is visible only when the membership can edit instructor availability through `canTeachLessons` or `canManageAvailability`.

`Ustawienia` is visible when the membership can view school settings or manage school-wide availability. The nested settings tabs still enforce their own permission checks:

- `Dane`, `Organizacja` and `Preferencje` require the school settings permission group,
- `Godziny pracy` requires the school availability management group.

## Routing notes

The old standalone announcement, instructor availability and settings routes were removed from the school root. Use the routes under `/szkoly/[uuid]/szkola/*` so the user keeps the same school-profile tab context while moving between profile, communication, availability and configuration work.

## Important files

```text
src/app/(dashboard)/szkoly/[uuid]/szkola/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/dostepnosc/page.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/layout.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/components/SchoolProfileAreaShell.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/components/SchoolInfoCard.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/components/AnnouncementsCard.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/components/MyAvailabilityCard.tsx
src/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/lib/preview-schemas.ts
src/app/(dashboard)/szkoly/[uuid]/_shared/components/SchoolAreaTabs.tsx
src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts
```
