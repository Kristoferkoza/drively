# Architecture

Developer reference for how the Drively codebase is layered and the
conventions to follow. Drively is a Django backend and a Next.js frontend
for driving-school workflows: enrollment, the staff work panel, lessons,
documents, payments, availability, vehicles and exams.

## Backend

Django + Django REST Framework, with REST endpoints under `/api/v1/`. The
school domain lives in `apps/schools` and is split by domain into
per-layer packages after it grew past single files.

### Apps

- `apps/schools` - the school domain: offers, enrollments, staff,
  lessons, documents, exams, payments, availability, vehicles, reviews
  and announcements.
- `apps/payments` - the central payment MVP: catalog, checkout sessions,
  entitlement grants, seller accounts and platform-fee/payout snapshots,
  used by course enrollment, theory and paid Driver Zone materials. Put
  new payment-provider work here, not in feature serializers. An operator
  is an adapter in `payments/providers`, selected by `PAYMENTS_PROVIDER`;
  the checkout asks the registry rather than importing one by name, and
  fees stay ours to compute rather than the operator's to dictate.
- `apps/theory` - the theory question bank plus practice/exam sessions,
  the official XLSX question import and theory media conversion.
- `apps/driver_zone` - the moderated driver-zone content model and API.
- `apps/users` - authentication, profile, social auth and notifications.

### Layering and dependency direction

Endpoint code stays thin. Each app groups its layers into packages split
by domain (`api/`, `selectors/`, `services/`, `serializers/`,
`presenters/`, `models/`). Read the stack top to bottom as the dependency
direction - a layer may depend on the layers below it, never above:

```text
api          HTTP, auth, status codes; calls selectors/services (thin)
selectors    build querysets, apply filters; read-only, no side effects
services     state changes, cross-model sync, notifications, files
serializers  validate external input, expose stable API DTOs
presenters   payload-formatting helpers shared by the three layers above
models       persistence and low-level domain constraints
```

Presenters sit *below* serializers on purpose: selectors and services
often need the same formatting but must not import DTO classes from
`serializers/` (that inverts the direction and risks import cycles), so
shared formatting lives in `presenters/`. Nothing below the API layer
imports from `serializers/`.

### Import rules

- Import models from the package root `apps.schools.models`. Concrete
  files under `models/` are internal, so future moves do not cascade
  through serializers, selectors, services and tests.
- Import serializers from concrete modules (e.g. `serializers/lessons.py`
  or `serializers/documents/read.py`). The `serializers` package
  `__init__` deliberately does *not* re-export, so each API module's
  dependencies stay visible and there is no barrel to form import cycles.
- URL modules import view classes directly from concrete
  `api/<domain>.py` modules.

`apps/users` and `apps/theory` follow the same per-domain layer split.

### Conventions

- API payloads use explicit camelCase fields mapped to snake_case model
  fields via `source=` or explicit `save()` logic. Never pass a camelCase
  field straight into a model: `licenseCategory` must be converted to
  `license_category` before saving a `SchoolVehicle`.
- Migrations stay deterministic and limited to schema/data changes. Do
  not add generator or provenance comments to migration files; record any
  needed context in feature docs instead.
- School work-panel permissions are centralized in
  `apps/schools/permissions.py`. Use the helpers rather than reading
  `membership.permissions` directly, and import presets from the same
  module (not a separate constants file):

```py
has_school_permission(membership, "canManageExams")
has_any_school_permission(membership, ["canViewStudents", "canManageStudents"])
# presets: MANAGER_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS
```

Enforcement (raising `PermissionDenied`) lives one layer up, in
`apps/schools/capabilities.py`, and works on capabilities rather than raw
permission keys:

```py
require_any_capability(membership, ["students:view"], "Brak uprawnień")
```

### Scheduled work

Recurring expiry and retention work runs in the `scheduler` compose service,
which is one long-lived process running
`manage.py run_scheduled_tasks`. It is a ticker, not a task queue: the commands
listed in `SCHEDULED_TASKS` are dispatched in order on a fixed interval, with no
broker, no result backend and no extra dependency.

Adding recurring work is an entry in that tuple plus its interval. A failing
task is logged and skipped, so it cannot stop the clock for the others.

**Every command belongs to exactly one of two lists** (`L26-RUN-03`):
`SCHEDULED_TASKS`, or `MANUAL_COMMANDS` for the ones deliberately driven by a
human, the ticker itself, the demo seeds, and the theory catalog import and its
media. `tests/test_scheduled_commands.py` compares both lists against the
commands that actually exist and fails on anything in neither.

That test exists because seven `notify_*` commands once sat outside both:
deadline reminders, job alerts, legal updates, a weekly digest, expiring
offers, lesson documentation and subscriptions ending. Each was a promise the
interface makes to a user, and none of them ever ran. They are day-granular by
their own vocabulary, "za 7 dni", a seven-day expiry warning, a days-left
counter, so they are on a daily pass, and each is idempotent through a
`last_notified_at` watermark, a uniqueness constraint or a period guard.

The scheduler also leaves a heartbeat after each completed pass; see
`environment.md` for the healthcheck that reads it.

The ceiling is deliberate and worth knowing before leaning on it: one process,
no per-task retry, no distributed lock, and a slow task delays the ones behind
it. Work that needs any of those, a delivery worker with retries and backoff is
the obvious case, is the point at which to introduce a real queue.

## Frontend

Next.js App Router. Dashboard routes are server-rendered pages; forms,
filters, navigation and optimistic updates are smaller client components.
Route groups are `(landing)`, `(auth)`, `(dashboard)` and `api/`; the
authenticated layout checks the session server-side and redirects
unauthenticated or unverified users. The school work panel lives under:

```text
src/app/(dashboard)/szkoly/[slug]/
```

### Module file convention

Feature and school-panel modules keep route-local logic next to the page,
adding files only when needed:

```text
module/
  components/         UI; delegates mutations to actions.
  lib/
    api.ts            backend requests and response parsing.
    actions.ts        server actions, redirects, cache invalidation.
    schemas.ts        Zod schemas for API DTOs and form input.
    types.ts          local types not inferred from schemas.
    constants.ts      stable UI options and labels.
    searchParams.ts   parse/normalize URL query params (exact filename).
```

### Access and page flow

Pages resolve access once with the shared helper instead of repeating
permission logic, then pass `school`, `membership` and `permissions` down:

```tsx
const access = await getSchoolAccessOrForbidden(slug, {
    requireCapabilitiesAny: ['students:view'],
});
if (isSchoolAreaDenied(access)) {
    return <SchoolAreaForbidden schoolSlug={slug} denied={access.requirement} />;
}
```

`getSchoolAccessOrForbidden()` is the helper to reach for whenever a permission
is required. It reports the unmet requirement instead of throwing, and
`SchoolAreaForbidden` turns that into a sentence naming the switch the owner sees
on the staff screen: the copy lives in `shared/lib/areaDenial.ts` and reads its
labels from `PERMISSION_META`, so it cannot drift from the rule that produced it.
A page must not write that wording itself.

`getSchoolAccessOrNotFound()` remains for the two cases where "there is nothing
at this address" is the truth: a school this account has no membership in, and
the uuid spelling of a panel address. Answering a missing permission with
`notFound()` is the mistake the review of 2026-08-07 measured 42 times, and a
denial deep inside a page (a check over the resolved policy rather than a
capability) renders the same component with a named key, `denied="tab:..."`.

Typical page flow:

1. Resolve access with `getSchoolAccessOrForbidden()`.
2. Load module data through `lib/api.ts`.
3. Render module components.
4. Mutate through server actions in `lib/actions.ts`.
5. Revalidate or redirect after the mutation.

### Shared code

- `src/lib/work-permissions` - permission presets and access helpers.
- `src/lib/status/*` - status labels and badge variants. Helpers use
  explicit `switch` statements, not dynamic object indexing, to avoid
  `security/detect-object-injection` warnings.
- `src/components/entity` - reusable list/table/filter/empty-state
  components; reuse these before building new abstractions.

### School work panel

The panel is the operational area for school staff, addressed by the school
slug (`DrivingSchool.slug`, L26-STD-03) and gated on an active
`SchoolStaffMembership` with work permissions. The backend kwarg is still
named `school_uuid`, but its converter is `<slug:...>` and
`build_school_lookup()` resolves by shape, because mobile still sends a UUID. Main sections
(each owns its route-local UI and data module): Dashboard, Kursanci
(students), Pracownicy (staff), Lekcje (lessons), Pojazdy (vehicles),
Dostepnosc (availability), Finanse, Dokumenty, Egzaminy, Cennik (offers),
Ogloszenia (announcements), Ustawienia (settings) and Opinie i zdawalnosc
(reviews plus practical WORD pass rate).

State rules:

- Missing school or inaccessible membership -> `notFound()`.
- Missing session -> redirect to login.
- Missing optional data -> render an empty state, never throw.

Related flows are grouped under top-level tabs rather than nested settings
tabs or standalone root routes: for example school profile, hours and
organization all live under `/szkoly/[slug]/szkola/*`, and student
documents and exams are tabs under `/kursanci`.

### Dashboard navigation

The server layout fetches `DashboardNavState` and passes it to
`DashboardNavStateProvider`, the single client-side source of truth; the
sidebar and mobile navigation read from the provider, not from props. The
mobile bottom bar has five slots: four highest-priority direct
destinations (Strona glowna; Praca for school staff or Moje kursy for
learners; Moj kalendarz; Powiadomienia) plus a `Wiecej` action that opens
an overflow drawer with every remaining mobile destination.

The reusable schedule calendar lives in `src/components/schedule-calendar`,
a generic day/week renderer with timeline math, event styling and typed
extension points. School and lesson pages pass normalized events into it
instead of keeping timeline rendering in the feature folder.

### Module feature flags

`src/lib/feature-flags` is a generic module-visibility mechanism (env-var
backed, default-on) so a whole module can be hidden in demo/pilot without
new infrastructure. `driverZone` is the first registered module ID and
defaults to enabled (visible).

Per the owner decision (2026-07-17, `L26-DZ-01`), turning the `driverZone`
flag off scopes the module down to the learner journey ("Droga do prawa
jazdy") and approved contextual materials; the rest of `/strefa-kierowcy`
(hub, aktualności, kolejka redakcyjna)
is hidden. Both enforcement points read `isModuleEnabled('driverZone')`:

- navigation, the `driverZone` entry in
  `src/app/(dashboard)/lib/constants.ts` stays visible but points at the
  learner journey while the flag is off;
- direct URL, the `proxy` in `src/proxy.ts` (Next.js middleware) redirects
  hidden Driver Zone routes to the learner journey, so a typed or shared link
  cannot reach a hidden route. The
  visible/hidden split is the pure `isDriverZoneRouteHidden` allowlist in
  `src/lib/feature-flags/driver-zone.ts`.

This is demo/pilot visibility, not tenant isolation; models and migrations are
untouched (`PRODUCT.md:157-158`).

`premium` is the second registered module, and the one exception to "every
flag defaults to enabled": Premium stays deferred (`PRODUCT.md` par.9,
QA-DOCS-003), so `NEXT_PUBLIC_FEATURE_PREMIUM` defaults to disabled and needs
an explicit `true`/`1`/`on` to show the Drively Premium purchase surfaces (the
cennik section and the theory-access CTA), web-only, the backend catalog and
checkout stay unchanged.

The registry in `src/lib/feature-flags/constants.ts` (`MODULE_FLAGS`), together
with the env-var table in `docs/development/environment.md`, is the source of
truth for which unfinished modules are hidden in demo/pilot (`L26-FND-05`): the
demo/pilot environment disables a module by setting its `NEXT_PUBLIC_*` var to a
falsey value. Register a module here only once an explicit hiding decision has
been made for it.
