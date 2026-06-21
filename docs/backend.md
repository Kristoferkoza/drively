# Backend

The backend is a Django application using Django REST Framework. School-related APIs are grouped in `apps/schools`.

`apps/payments` owns the central payment MVP: product and price catalog, demo checkout sessions, entitlement grants, mock subscriptions, access summaries, platform-fee snapshots, seller accounts, provider-managed settlement snapshots and the integrations used by course enrollment, theory learning and paid Driver Zone materials. Keep new payment provider work in this app instead of growing course-enrollment serializers or Driver Zone serializers.

## School API structure

```text
apps/schools/api/
apps/schools/models/
apps/schools/serializers/
apps/schools/presenters/
apps/schools/selectors/
apps/schools/services/
apps/schools/permissions.py
```

### Models

School domain models live in `apps/schools/models/` and are grouped by domain:

- `schools.py` keeps the root driving school model and join-code generation,
- `offers.py`, `enrollments.py`, `lessons.py`, `documents.py`, `exams.py`, and `payments.py` keep course lifecycle models,
- `services.py` keeps standalone and course-add-on school services, service orders and driving-hour balances such as refresher driving hours, medical exams, exam vehicle rental and equipment rental,
- `staff.py`, `availability.py`, and `vehicles.py` keep operational panel resources,
- `reviews.py` and `announcements.py` keep public/community-facing records; reviews can be tied to student course enrollments and use `PUBLIC`, `PENDING` and `HIDDEN` statuses, with school APIs kept read-only for visibility,
- `choices.py` and `utils.py` keep shared enums and migration-safe helper callables.

Import models from `apps.schools.models` in serializers, selectors, services and tests. Treat concrete files inside `apps/schools/models/` as package internals to keep future reorganizations localized.

### Migration hygiene

Keep migrations deterministic and focused on schema or data changes. Do not add generator or provenance comments to migration files; if a migration needs context, document the product or technical reason in the surrounding feature documentation instead.

### Django admin

School admin registrations are split by domain under `apps/schools/admin/`:

- `schools.py` keeps driving school and announcement admin configuration,
- `courses.py` keeps course offers, enrollments, readiness status and payments,
- `services.py` keeps the school service catalog admin,
- `lessons.py` keeps driving lessons, instructor availability slots and bookable lesson slots,
- `documents.py`, `exams.py`, `staff.py`, `vehicles.py` and `reviews.py` keep their matching operational resources.

`apps/schools/admin/__init__.py` imports those modules for Django autodiscovery. Add new admin configuration to a focused domain module instead of growing a single app-level admin file.

### API modules

API modules should contain view classes and request/response orchestration only. They can call selectors and services, but they should not contain long business operations.

Examples:

- `api/students.py`
- `api/vehicles.py`
- `api/availability.py`
- `api/finances.py`
- `api/services.py`
- `api/documents.py`
- `api/exams.py`

### Presenters

Presenters contain small payload-formatting helpers that are shared across serializers, selectors and services. They are intentionally below serializers in the dependency direction, so lower layers do not import DTO classes or helper functions from `apps/schools/serializers`.

Current presenter modules:

- `presenters/users.py` keeps user display-name formatting,
- `presenters/dates.py` keeps small date/time formatting helpers,
- `presenters/availability.py` keeps weekly availability and date-exception payload builders,
- `presenters/announcements.py` and `presenters/reviews.py` keep dashboard aggregate item builders.

Selectors and services may import presenters, but they should not import serializer modules. If a selector needs a nested dashboard/search fragment, prefer a presenter builder or move final serialization back to the API layer.

### Selectors

Selectors are responsible for retrieving data and applying filters. They should avoid side effects.

Good selector responsibilities:

- list school students with query filters,
- list course exams by category/status/date,
- lock mutable exam rows with `select_for_update(of=("self",))` when reusing querysets that also `select_related()` nullable audit fields,
- list vehicle fleet rows,
- list finance enrollment rows,
- fetch availability slots for a school or instructor.

The school dashboard selector is split into `apps/schools/selectors/dashboard/`:

- `lessons.py` keeps upcoming lesson lookup and instructor-limited lesson visibility,
- `announcements.py`, `students.py`, `staff.py`, `vehicles.py`, `finances.py`, `pricing.py` and `reviews.py` keep section-specific summary queries,
- `payload.py` composes the final dashboard DTO returned by `apps/schools/api/dashboard.py`.

Keep new dashboard data sources in a focused dashboard selector module instead of growing `payload.py` or the API view.

### Services

Services are responsible for state changes and cross-model synchronization.

Good service responsibilities:

- schedule or update a lesson,
- update vehicle status,
- replace availability slots,
- build calendar read models that combine lessons, availability and booking slots,
- synchronize readiness after document or exam changes,
- build finance CSV output,
- create in-app notifications.

Panel finansów szkoły prezentuje również dane rozliczeniowe z centralnego systemu płatności: prowizję platformy i kwotę netto do wypłaty. Dane są wyciągane z `PaymentCheckoutSession` po `provider_reference`, a starsze płatności bez centralnego checkoutu są traktowane jako bezprowizyjne. Osobny endpoint rozliczeń szkoły pokazuje wypłaty, transakcje sprzedawcy i tworzy mockowe wnioski o wypłatę przez `PaymentPayout` w statusie `PENDING`.

Course readiness lives in `apps/schools/services/readiness/`:

- `requirements.py` calculates minor/category-dependent requirements and required document types,
- `documents.py` owns required document rows and document-to-readiness synchronization,
- `exams.py` owns exam-to-readiness synchronization and exam display labels,
- `manual.py` owns manual school-staff readiness updates,
- `payload.py` builds readiness DTO payloads for student and school-panel APIs.

Import readiness behavior from `apps.schools.services.readiness` or a concrete
readiness module. Keep call sites on the current function names instead of adding aliases for removed service APIs.

### Serializers

Serializers should validate external input and expose stable API DTOs. Shared formatting used outside serializers belongs in `apps/schools/presenters/`, not in serializer modules. Use explicit camelCase fields in API payloads and map them to snake_case model fields using `source` or explicit `save()` logic.

Import school serializers from concrete domain modules instead of the top-level `apps.schools.serializers` package. The package `__init__.py` intentionally does not re-export all serializers, so dependencies stay visible in API modules.

Avoid passing camelCase fields directly into Django models. A previous example was `licenseCategory`, which must be converted to `license_category` before saving a `SchoolVehicle`.

Public search serializers are split into `apps/schools/serializers/public_search/`:

- `list.py` keeps search result rows and paginated search response serializers,
- `detail.py` keeps school detail, instructor and vehicle serializers,
- `reviews.py` keeps public review item, summary and list response serializers,
- `course_offers.py` keeps public course detail serializers,
- `common.py` keeps shared public search representation helpers.

Public search filtering, location distance calculation, sorting and public review summary queries live in `apps/schools/selectors/public_search/`; `apps/schools/api/public_search.py` should stay limited to request pagination, selector calls and response serialization. Serializer modules should only shape payloads.

Enrollment serializers are split into `apps/schools/serializers/enrollments/`:

- `read.py` keeps course enrollment response DTOs, including nested lesson, payment, exam and review data,
- `create.py` keeps the public course enrollment write payload, eligibility checks and payment bootstrap representation,
- `connections.py` keeps student course and instructor affiliation connection DTOs,
- `common.py` keeps small shared enrollment serializer helpers.

Keep enrollment read DTOs, write payloads and user connection DTOs separate so future course lifecycle changes do not grow a single serializer module again.

Staff serializers are split into `apps/schools/serializers/staff/`:

- `members.py` keeps staff list/detail DTOs, availability snippets and related lesson/student previews,
- `join_requests.py` keeps staff join request read DTOs and the join-code write payload.

Course document serializers are split into `apps/schools/serializers/documents/`:

- `read.py` keeps document and attachment response DTOs for student and school-panel screens,
- `write.py` keeps status update and upload payload validation, including upload size/type limits.

Keep staff membership DTOs separate from join request payloads, and keep document read DTOs separate from upload/update validation so workflow changes do not grow mixed serializer files again.

User serializers are split into `apps/users/serializers/`:

- `auth.py` keeps registration, JWT, logout, password reset and e-mail verification serializers,
- `social_auth.py` keeps OAuth exchange, one-time token and social onboarding serializers,
- `profile.py` keeps the user profile, account overview, deactivation and login history serializers,
- `notifications.py` keeps notification inbox and notification preference serializers,
- `common.py` keeps login audit helpers shared by authentication serializers.

Keep authentication write payloads, profile DTOs and notification DTOs separate so account features do not grow a single serializer module again.

User API views are split into `apps/users/api/` with the same responsibility boundaries as serializers:

- `auth.py` keeps registration, JWT token and logout views,
- `social_auth.py` keeps Google/Facebook OAuth start, callback, session exchange and onboarding views,
- `email_verification.py` keeps email verification request and confirmation views,
- `password.py` keeps password change and reset views,
- `profile.py` keeps current-user, account overview/deactivation and login history views,
- `notifications.py` keeps notification inbox, read-state and preference views.

`apps/users/urls.py` imports views from concrete API modules. Do not reintroduce a broad
`apps/users/views.py` module for new account endpoints.

User models are split into `apps/users/models/`:

- `users.py` keeps `User`, `UserManager` and profile/preference data,
- `social_auth.py` keeps linked provider identities and short-lived one-time OAuth exchange tokens,
- `audit.py` keeps login audit events,
- `notifications.py` keeps notification inbox enums, logical notifications and delivery rows.

Import user models from `apps.users.models` in app code, tests and migrations. Concrete files inside
`apps/users/models/` are domain modules, while the package root remains the stable Django model module.

User admin registrations follow the same split under `apps/users/admin/`:

- `users.py` keeps user and notification preference admin configuration,
- `social_auth.py` keeps social account and social auth token admin configuration,
- `audit.py` keeps login event admin configuration,
- `notifications.py` keeps notification inbox and delivery admin configuration.

`apps/users/admin/__init__.py` imports those modules for Django autodiscovery.

## Permissions

School work panel permissions are centralized in `apps/schools/permissions.py`. Use helper functions instead of reading `membership.permissions` directly in new code.
Permission presets such as `MANAGER_WORK_PERMISSIONS` and `INSTRUCTOR_WORK_PERMISSIONS` also live in `apps/schools/permissions.py`; do not import them through separate constants modules.


Preferred helpers:

```py
has_school_permission(membership, "canManageExams")
require_school_permission(membership, "canViewStudents")
require_any_school_permission(membership, ["canViewStudents", "canManageStudents"])
```

## Demo seed

The `seed_demo_data` command is owned by `apps.common` and implemented with domain builders in `apps/common/demo_seed/`. The `runner.py` module stays limited to command orchestration: offer seeding, catalog sync, user creation and calls to domain seed builders. Payment promo campaigns live in `payment_promotions.py`, richer payment/demo operational states live in `payment_showcase.py`, school data remains in school-focused builders, theory learning histories live in `theory.py`, and Driver Zone user-state fixtures stay with the Driver Zone seed module. The command should remain idempotent. It does not create fake theory questions; import the official XLSX catalog first so demo exam progress and practice history are based on real questions.

The public search seed command `seed_school_course_offers` also reuses `apps/common/demo_seed/` for static school data. The default school dataset is real-only, includes researched Warsaw schools such as AUTOWERA, TARVO and OSK Bulwar, and lives in `school_profiles/real_warsaw.py`; reusable database writes for the command live in `apps/schools/services/seed_course_offers.py`, while the management command should stay focused on argument handling and orchestration.

`seed_demo_data` now attaches `student@drively.com` to one real Warsaw school, `AUTOWERA`, as a manager. It reuses real course offers and fleet from `seed_school_course_offers`, adds local workflow data such as enrollments, payments, documents, course exams, announcements, availability, vehicles and lessons, and removes deprecated fictional schools (`OSK AutoStart Warszawa` and `Ośrodek Szkolenia Kierowców V-Max`) when the demo seed runs. Demo accounts use the `drively.com` domain and include named personas for a new user, an enrolled learner, a theory-heavy learner, paperwork and exam states, school roles and payment staff. AUTOWERA receives a broader course lifecycle: a new paid/failed-payment enrollment, formalities blocked on PKK and medical-certificate corrections, an automatic-transmission course, a ready-for-WORD learner, a failed-practical-WORD/refresher-hours learner and a completed course. The school also receives a fuller operational week: owner, manager, instructor, instructor-in-two-schools and office memberships, active/service/retired vehicle states, multi-day availability and 27 lessons across proposed, scheduled, completed, no-show and cancelled states, plus a guaranteed student self-booking slot. Course payments now seed central checkout sessions for success, failure, pending retry and 3-D Secure action states, plus course refunds, complaints and provider-managed payouts for the AUTOWERA seller account. `student@drively.com` has a demo Google social account link and `candidate@drively.com` has a demo Facebook social account link, so local data can demonstrate linked-provider state without real OAuth credentials. `instructor-two-schools@drively.com` is attached to both AUTOWERA and OSK Bulwar to validate the multi-school staff switcher. Demo course exams and document rows are tied only to local demo enrollments; synthetic reviews and public WORD pass-rate history are not generated for real schools.

The demo theory seed creates differentiated learning states for the `drively.com` personas: `new@drively.com` remains empty, `enrolled@drively.com` has early practice progress, `theory-heavy@drively.com` has 1400 correct and 50 wrong practice answers, `exam-ready@drively.com` has passing exam attempts, `failed-exam@drively.com` has failed attempts and active mistakes, and `passed@drively.com` has a latest perfect exam attempt that resolves earlier mistakes.

## Theory question import

The real theory question catalog is imported through `python manage.py import_theory_questions <xlsx_path>`. The command reads the official XLSX catalog, updates `apps.theory` questions and options, and can optionally attach a public media base URL. See [Theory question import](theory-question-import.md) for mapping rules and operational notes.

The import flow is split under `apps/theory/importers/`: XLSX row extraction (`spreadsheet.py`), row parsing and validation (`parsing.py`), learning-category heuristics (`categorization.py`), persistence (`persistence.py`) and importer DTOs (`dtos.py`) have separate modules. Keep management commands and tests importing public helpers from `apps.theory.importers`, and reach into concrete modules only for focused unit tests of one importer responsibility.

Theory media conversion is split into `apps/theory/media_conversion/`:

- `files.py` keeps media directory resolution, extension normalization, target filename and media URL helpers,
- `ffmpeg.py` checks the configured ffmpeg binary and performs one video conversion,
- `service.py` builds conversion plans from `Question.media_title`, updates question media fields and coordinates dry-run, force and delete-source behavior,
- `reporting.py` builds command output for missing files and conversion summaries.

`convert_theory_question_videos` should remain a thin management command that parses CLI options, delegates work to the media conversion service and writes user-facing output.

## Theory question license categories

The theory question bank stores driving license categories separately from learning module categories. `LicenseCategory` contains stable codes from the official XLSX catalog, while `QuestionLicenseCategory` links each question to every code from the spreadsheet `Kategorie` column. API consumers should pass `license_category` when reading summaries, practice queues, mistakes, category questions, exam attempts and when creating a mock exam session.

## Theory service structure

Theory domain logic is split into focused modules under `apps/theory/services/`:

- `question_selection.py` keeps license-category normalization, active-question queries, exam blueprint selection and question snapshot helpers,
- `answer_evaluation.py` validates practice answers and builds answer or mistake event history,
- `exam_sessions.py` owns mock exam session lifecycle, timing, scoring and session payload serialization,
- `progress.py` owns dashboard summary, category progress and quick-review question selection,
- `common.py` keeps shared service exceptions and DTO dataclasses used across the theory service modules.

Import service functions from `apps.theory.services` in views, tests and demo seed code. Treat concrete modules inside `apps/theory/services/` as implementation details unless a new theory service needs to collaborate with a specific responsibility.

## Strefa kierowcy

The `apps.driver_zone` app owns the moderated driver-zone content model and API. Keep read models in selectors, HTTP orchestration in views and submission/rate-limit checks in services. Keep demo seed orchestration in `apps/common/demo_seed/driver_zone.py`, static post fixtures in `apps/common/demo_seed/driver_zone_post_data/` and tag labels in `apps/common/demo_seed/driver_zone_tags.py`. Job-offer-specific fields stay on `DriverZonePost` as optional structured columns because the module still exposes one shared post model across content kinds. User-specific state belongs in dedicated models such as `DriverZoneSavedEducationalMaterial`, `DriverZoneCompletedEducationalMaterial`, `DriverZoneEducationalMaterialRating` and `DriverZoneSavedJobOffer` instead of adding per-user state to `DriverZonePost`. Keep rating aggregates on `DriverZonePost` only as denormalized read fields updated by the rating service.

### School service catalog

School services are documented in [School services](school-services.md). Keep service catalog models in `apps/schools/models/services.py`, panel API orchestration in `apps/schools/api/services.py`, panel DTOs in `apps/schools/serializers/services.py` and public DTOs in `apps/schools/serializers/public_search/services.py`. Public profile responses expose standalone services as `standaloneServices`, while public course-offer details expose catalog add-ons as `serviceAddons`. Standalone service purchases use the payments checkout `sourceType=school_service`; keep price calculation in the service catalog and payment snapshot. Successful service checkouts create `SchoolServiceOrder`, and services with `fulfillment_type=DRIVING_HOUR_BALANCE` create `DrivingHourBalance` so lessons can later point at a balance instead of a course enrollment. Course checkout accepts catalog add-ons through `selectedServiceAddons`; it stores domain/accounting snapshots on `CourseEnrollment.selected_service_addons` without presentation-only labels, creates separate payment order lines with `source_type=school_service` and `purchaseContext=COURSE_ADDON`, and then creates service orders/balances for those add-ons after payment success. `SchoolServiceOrder` records expose a finance-permission panel API and authenticated student `my-service-orders` API in `apps/schools/api/service_orders.py`; keep payment status separate from `fulfillment_status`, because manual services can be paid but still pending operational work. The student serializer must not expose customer e-mail/name fields because the order already belongs to the authenticated user. The old course-extra model and `selectedExtras` contract were removed; use `SchoolService` for every add-on use case.
