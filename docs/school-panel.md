# School panel

The school work panel is the operational area for school staff. It is scoped by school UUID and staff membership.

Base path:

```text
/szkoly/[uuid]
```

## Main sections

- Dashboard — school overview, statistics, and navigation cards.
- Kursanci — student enrollments and course progress.
- Pracownicy — staff list and staff member details.
- Lekcje — driving lesson planning and history.
- Pojazdy — fleet management.
- Dostepnosc — school and instructor availability.
- Finanse — course payment overview.
- Dokumenty — course candidate document checklist.
- Egzaminy — internal and WORD exam status tracking.
- Cennik — school course offers.
- Ogloszenia — school announcements.
- Ustawienia — school settings.
- Opinie — review list, rating counters and visibility moderation.

## Access model

Access depends on an active `SchoolStaffMembership` and work permissions. Pages should resolve access once using frontend helpers and pass the resulting `school`, `membership`, and `permissions` data down to components.

Typical page flow:

1. Resolve access with `getSchoolAccessOrNotFound()`.
2. Load module data using `lib/api.ts`.
3. Render module components.
4. Mutate via server actions in `lib/actions.ts`.
5. Revalidate or redirect after mutation.

## Domain ownership

Each section should own its route-local UI and data module, while shared concepts should live in shared libraries:

- permissions in `src/lib/work-permissions`,
- statuses in `src/lib/status`,
- generic list UI in `src/components/entity`,
- backend API behavior in `apps/schools/api`, `selectors`, and `services`.

## Empty and forbidden states

- Missing school or inaccessible membership should result in `notFound()`.
- Missing session should redirect to login.
- Missing optional data should render an empty state, not throw a runtime error.
- Module access should be denied consistently through permission helpers.
