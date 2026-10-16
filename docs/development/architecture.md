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
- `apps/licensing` - the driving licence categories (`LicenseCategory`) and
  the rules read from them, such as the minimum age and whether a course may
  start before a licence the category builds on.

### Layering and dependency direction

Endpoint code stays thin. `apps/schools` groups every layer into packages
split by domain (`api/`, `selectors/`, `services/`, `serializers/`,
`presenters/`, `models/`), and `apps/driver_zone` and `apps/users` do the
same without `presenters/`. The smaller apps keep a layer in one module
(`theory/selectors.py`, `licensing/services.py`), and `apps/payments` keeps
its service logic in top-level modules (`orders.py`, `fees.py`,
`refunds.py`) and feature packages (`checkouts/`, `entitlements/`,
`promotions/`) beside its `api/`, `selectors/` and `serializers/` packages.
New code goes into the app's layer package where one exists and into its
existing module otherwise; a module becomes a package once it holds more
than one domain. Read the stack top to bottom as the dependency direction -
a layer may depend on the layers below it, never above:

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

- Import models, choices and model helpers from the package root
  (`apps.schools.models`, `apps.users.models` and so on). Concrete files
  under `models/` are internal, so future moves do not cascade through
  serializers, selectors, services and tests; only the package's own files
  import each other. `tests/test_model_imports.py` enforces it for `apps/`
  and `tests/`, so a symbol a caller needs is exported from the root first.
- A model with a public `uuid` extends `apps.common.models.UuidModel`, and
  one carrying `created_at`/`updated_at` extends `TimeStampedModel`; both
  are abstract, so inheriting them changes no migration state.
- Import serializers from concrete modules (e.g. `serializers/lessons.py`
  or `serializers/documents/read.py`). The `serializers` package
  `__init__` deliberately does *not* re-export, so each API module's
  dependencies stay visible and there is no barrel to form import cycles.
- URL modules import view classes directly from concrete
  `api/<domain>.py` modules.
- A view reads the query string through one query serializer
  (`serializers/queries.py` in each app, on the fields in
  `apps/common/query_serializers.py`) and hands the validated mapping down;
  selectors never see the request. `tests/test_views_read_query_through_serializers.py`
  rejects a `query_params.get` in any `api/` package.

Whatever the layout of the other layers, the view layer has one name
everywhere: `<app>/api/`, which `tests/test_views_no_orm.py` audits as a
single rule rather than a list of roots.

### Conventions

- API payloads use explicit camelCase fields mapped to snake_case model
  fields via `source=` or explicit `save()` logic. Never pass a camelCase
  field straight into a model: `licenseCategory` must be converted to
  `license_category` before saving a `SchoolVehicle`.
- Migrations stay deterministic and limited to schema/data changes. They carry
  no generator or provenance comment: a migration that needs explaining gets a
  short docstring saying what it changes and why, and anything longer belongs in
  a feature doc. Rewording or removing such a comment on an applied migration is
  allowed, because a comment carries no state; the rule that protects an applied
  migration protects its operations.
- School work-panel permissions are centralized in
  `apps/schools/permissions.py`; see `docs/development/permissions.md` for
  the helper pattern and the enforcement layer in `apps/schools/capabilities.py`.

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
on the access card: the copy lives in `szkoly/[slug]/shared/lib/area-denial.ts` and names
the permission through `describePermissionGrant`, so it cannot drift from the rule
that produced it.
A page must not write that wording itself.

`getSchoolAccessOrNotFound()` remains for the two cases where "there is nothing
at this address" is the truth: a school this account has no membership in, and
the uuid spelling of a panel address. Answering a missing permission with
`notFound()` is the mistake the review of 2026-08-07 measured 42 times, and a
denial deep inside a page (a check over the resolved policy rather than a
capability) renders the same component with a named key, `denied="tab:..."`.
A refusal inside a card or a section renders `AreaDenialState` from the same map.

Typical page flow:

1. Resolve access with `getSchoolAccessOrForbidden()`.
2. Load module data through the route's `lib/api.ts`, which calls `src/server/api.ts`.
3. Render module components.
4. Mutate through server actions in `lib/actions.ts`.
5. Revalidate or redirect after the mutation.

### Shared code

- `src/lib/work-permissions` - permission presets and access helpers.
- `src/lib/status/*` - status labels and badge variants. Helpers read a map
  through `safeGet` (`@/utils/safe-get`), which checks the key is the map's own
  before indexing, so the one `security/detect-object-injection` exception
  lives in that function rather than in every helper.
- `src/components/entity` - reusable list/table/filter/empty-state
  components; reuse these before building new abstractions.

### School work panel

The panel is the operational area for school staff, addressed by the school
slug (`DrivingSchool.slug`, L26-STD-03) and gated on an active
`SchoolStaffMembership` with work permissions. The backend kwarg is still
named `school_uuid`, but its converter is `<slug:...>` and
`build_school_lookup()` resolves by shape, because mobile still sends a UUID. Main sections
are the ten `SchoolAreaKey` values (`shared/lib/school-area-navigation-types.ts`),
each owning its route-local UI and data module: Szkoła (`school`, the school
profile with its announcements and the reader's schedule and availability as
tabs), Operacje (`operations`), Lekcje (`lessons`), Kursanci (`students`, with
theory, documents, exams and export as tabs), Wiadomości (`messages`),
Pracownicy (`staff`), Pojazdy (`vehicles`, with their availability and
service), Finanse (`finances`, with the course price list, services and orders),
Opinie i zdawalność (`quality`, reviews plus practical WORD pass rate) and
Analityka (`analytics`). The tab lists are `shared/lib/school-area-tabs-*.ts`.

State rules:

- No membership in a school that exists -> a refusal state
  (`school:no-membership` from `getSchoolAccessOrForbidden`), because the same
  school is public under its own address; a slug that is no school at all ->
  `notFound()`.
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
backed, default-off) so a whole module can be switched off without new
infrastructure. Three module IDs are registered: `marketplace` and
`driverZone`, both off for the pilot (SCOPE-01, `docs/backlog/pilot-2026.md`
par.1, back in 2027), and `premium`, deferred per `PRODUCT.md` par.9
(QA-DOCS-003). A module is on only when its `NEXT_PUBLIC_FEATURE_*` variable
holds an explicit enabling value, so a deployment that forgets one cannot put a
surface live by accident. The variables are listed in
`docs/development/environment.md`.

`marketplace` and `driverZone` own route trees, mapped in
`src/lib/feature-flags/module-routes.ts`: the public catalogue, the in-app
search with the offer pages and the course checkout, and the funnel beacon for
the first; both halves of Strefa kierowcy and the editorial queue for the
second. One predicate, `isRouteDisabled`, serves three enforcement points:

- direct URL, the `proxy` in `src/proxy.ts` (Next.js middleware) rewrites a
  disabled route to a path no page owns, so it answers the site's own
  not-found page with status 404, for a typed link and for a route handler
  alike;
- navigation, the public header and footer (`components/public-site`) and the
  panel sidebar and bottom bar (`(dashboard)/lib/constants.ts`) filter their
  full item lists through the same predicate, so a menu cannot advertise a
  route the proxy refuses;
- the sitemap (`app/sitemap.ts`) is the one place that does not use the
  predicate: it asks `isModuleEnabled` per module and adds that module's tree
  only while its flag is on, which gives the same answer for the routes it
  lists.

Calls to action inside the surfaces that stay (find a course, buy hours, back
to the driver zone) check `isModuleEnabled` directly. `e2e/pilot-scope.spec.ts`
asserts all of this against the running product: 404 on every disabled route,
200 on control routes, an empty intersection between the sitemap and the
disabled prefixes, and not one anchor into a disabled tree on the surfaces
that remain.

This is product scope, not tenant isolation; models and migrations are
untouched. `premium` is web-only as well: the backend catalog and checkout
stay unchanged either way.
