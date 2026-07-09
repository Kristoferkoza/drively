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
- Opinie i zdawalność — review list, rating counters and practical WORD pass-rate statistics.

## School overview data

The membership detail endpoint backs the main school overview header/card:

```text
GET /api/v1/schools/memberships/{school_uuid}/
```

It returns membership permissions plus public-profile school data used by the staff-facing overview: description, contact fields, website, image URL, opening-hours label, rating, review count, computed practical WORD pass rate, active public course categories, precise Google Maps location and registry verification metadata. Keep this endpoint aligned with school settings and public discovery fields so staff members can verify how their school profile is presented without opening separate modules.

The dashboard endpoint aggregates small summaries from focused backend selectors under `apps/schools/selectors/dashboard/`. `payload.py` composes the final DTO, while section modules own lessons, announcements, students, staff, vehicles, finances, pricing and reviews. Shared month labels and other formatting helpers should come from `apps/schools/presenters/` instead of being duplicated inside dashboard and finance modules.

The dashboard endpoint also includes lightweight `pricing` and `reviews` summaries for overview cards:

```text
GET /api/v1/schools/memberships/{school_uuid}/dashboard/
```

The pricing summary is permission-gated by pricing view permissions and contains only counters used by the overview: total offers, active offers, active categories, offers accepting enrollments and the lowest active base price. The full `/course-offers/` endpoint remains the source of truth for detailed course-offer rows, extras and management actions.

The reviews summary is permission-gated by review view permissions and uses real `SchoolReview` rows, not cached school-level review counters. It returns the public-review average rating, computed practical WORD pass rate, all/public/pending/hidden counters and the latest review previews serialized with the same shape as the full reviews list. The full `/reviews/` endpoint remains the source of truth for filtering, sorting and paginating staff-facing review rows. The `/practical-exam-attempts/` endpoint remains the read-only source for the staff-facing list of practical WORD attempts and pass-rate counters.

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
- backend API behavior in `apps/schools/api`, `selectors`, and `services`,
- backend route declarations in `apps/schools/urls/panel.py` for administration routes and `apps/schools/urls/work.py` for operational staff routes.

## Empty and forbidden states

- Missing school or inaccessible membership should result in `notFound()`.
- Missing session should redirect to login.
- Missing optional data should render an empty state, not throw a runtime error.
- Module access should be denied consistently through permission helpers.

## Demo school panel data

`seed_demo_data` attaches `student@drively.com` to one real Warsaw school, `AUTOWERA`, with manager permissions. The school panel seed reuses real course offers and fleet, then adds local workflow data for manual checks: course enrollments on multiple lifecycle stages, central course payments, documents, internal/WORD exams, announcements, school/instructor availability, vehicle states, driving lessons, one pending lesson proposal and one guaranteed materialized self-service booking slot. Additional `drively.com` personas cover a new account, first enrollment with failed payment and pending retry, paperwork-blocked learner with a 3-D Secure adjustment, exam-ready learner with a scheduled practical WORD date and refund review, failed-exam refresher learner with a partial refund, completed-course learner with an invoice request, owner, manager, instructor, instructor-in-two-schools, school-office and payments-staff accounts. `instructor-two-schools@drively.com` has active memberships in AUTOWERA and OSK Bulwar. Reviews and WORD pass-rate history stay empty for real schools until the application has a real source for them.

## Katalog usług szkoły

Panel szkoły ma backendowy katalog usług dodatkowych pod endpointami `/services/` w ramach `memberships/<school_uuid>/`. Odczyt korzysta z uprawnienia `canViewPricing`, a tworzenie, edycja i dezaktywacja z `canManagePricing`. Usługi są niezależne od kursów i mogą być dostępne jako dodatek do kursu, jako osobny zakup albo w obu kontekstach z osobnymi cenami `courseAddonPrice` i `standalonePrice`. Szczegółowe reguły są opisane w [School services](school-services.md).
