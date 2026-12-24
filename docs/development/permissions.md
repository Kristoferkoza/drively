# School work permissions

School panel access is controlled by the `permissions` JSON field on `SchoolStaffMembership`. Permissions are centralized on the backend and mirrored on the frontend.

## Backend source of truth

Backend definitions live in:

```text
apps/schools/permissions.py
apps/schools/permission_key_sets.py
```

`permissions.py` owns:

- all known permission keys,
- default permission presets,
- instructor and manager presets,
- permission groups,
- helper functions for access checks.

`permission_key_sets.py` owns the key tuples each gate reads
(`LESSON_VIEW_PERMISSION_KEYS` and the rest), `SCHOOL_REACH_KEYS` and
`OFFICE_DOCUMENTATION_KEYS`.

Use helpers instead of reading `membership.permissions` directly.

```py
has_school_permission(membership, "canViewVehicles")
has_any_school_permission(membership, ["canViewVehicles", "canManageVehicles"])
```

These two answer a question; they do not enforce. Enforcement is a separate
layer that raises `PermissionDenied` and speaks capabilities, not raw keys
(`apps/schools/capabilities.py`):

```py
require_any_capability(membership, ["vehicles:manage"], "Brak uprawnień")
```

## Frontend helpers

Frontend permission helpers live in:

```text
src/lib/work-permissions/
```

Important concepts:

- `WorkPermissions` - the full frontend permission shape.
- `EMPTY_WORK_PERMISSIONS` - safe default with all permissions disabled.
- `INSTRUCTOR_WORK_PERMISSIONS` - instructor preset.
- `OFFICE_WORK_PERMISSIONS` - office/secretariat preset.
- `OWNER_WORK_PERMISSIONS` - owner preset. `MANAGER_WORK_PERMISSIONS` is an
  alias of it, kept for callers that still use the older name.
- `WORK_PERMISSION_PRESETS` - the registry the backend resolves a named preset
  against. Used by onboarding and the roster import, not by the panel: the
  access card has no preset buttons, because a button labelled "Instruktor" is a
  role wearing a different hat.
- `DataScope` / `DATA_SCOPE_LABELS` - the stored reach and its Polish labels.
- `hasPermission()` - a direct check on a single key.
- `hasCapability()` - module and action checks against the capability set the
  backend resolved.
- `SchoolPolicy` / `toSchoolPolicy()` - the `{ permissions, capabilities }` pair
  every gating helper takes.

## Two dimensions, both explicit

Access is two independent answers, and neither is derived from the other:

| Dimension     | Question                        | Where                              |
| ------------- | ------------------------------- | ---------------------------------- |
| `permissions` | what may this person do         | JSON map of `canX` keys            |
| `data_scope`  | whose records may they do it to | `SchoolStaffMembership.data_scope` |

`data_scope` is `OWN`, `BRANCHES` or `SCHOOL`, and it is a **cascade, not three
buckets**: `BRANCHES` reaches its branches' rows _or_ the member's own, so an
instructor assigned to one branch keeps the lesson they teach in another. The
object-scope engine ORs the terms together for exactly this reason.

### A contradictory pair is refused on write (QA-26)

`OWN` next to a key whose gate reaches the whole school is not a configuration,
it is a contradiction: the lists show one person's rows while the gate behind
the key hands over everyone's. `SCHOOL_REACH_KEYS` in
`permission_key_sets.py` names those keys and, for each, the route that makes it so;
`OFFICE_DOCUMENTATION_KEYS` join them for a member who holds no
`canTeachLessons`, because that key is what narrows them to own lessons.
`services/membership.py::reject_scope_contradiction` refuses the pair on the
access card, whichever half the request carries, and the join-request approval
writes a reach that fits the preset (`resolve_approval_reach`: own rows for an
instructor, the approver's reach for a front-desk or owner preset). The
selectors deliberately do not narrow `OWN` for these keys, since that would
silence notifications a school-wide member rightly receives. Memberships
written before the rule are listed, never rewritten, by
`manage.py find_scope_contradictions`, which exits with 1 when any exist.

`BRANCHES` with no branch assigned is the second such pair, and it is refused
in the same place: `services/branches.py::resolve_creation_branch` no longer
falls back to the school's default branch for that member. An empty branch set
is "none", never "all" (`selectors/branch_scope.py`), so filing there handed a
member a branch their own scope excludes, and with the class they created in
it, that branch's attendance candidates. A school-wide member still files in
the default branch, which is inside its reach by definition.

### The attendance sheet is a named exception to `OWN` (QA-27)

`selectors/theory.py::get_attendance_candidates` lists every active
enrolment of the school, narrowed by the class's branch and by nothing else:
never by the `data_scope` of the member filling the sheet. So an `OWN`
instructor who cannot see a colleague's students on the student list does see
their names as candidates on the class they hold. This is deliberate (owner's
ruling of 2026-09-05), not a hole the scope engine missed: a theory class is
not assigned per student, so an `OWN` lecturer has no own students on it,
and candidates narrowed by the filler's scope would be an empty sheet and no
way to mark the class they held. The 2026-07-16 decision that "everyone
active is a candidate" predates the data scope and is what the selector still
implements.

The exception is exactly that wide and no wider. Who reaches the class at all
is still `apply_theory_session_scope`: an `OWN` lecturer reaches the classes
they hold, a `SCHOOL` member every class, and a `BRANCHES` member the classes
of their branches **or the ones they are named on**, which is the ladder above
read literally. That second half is not a courtesy: a class takes its branch
from the office that plans it, and a school-wide planner may name any
instructor of the school, so a lecturer is routinely named on a class filed in
a branch they do not reach, and used to meet a 404 on its attendance sheet
(QA-42). A branch-scoped planner names only their own branches' staff (QA-28),
so this arises from the school-wide side. Reaching a class one is not named on
still needs the branch, and reading the ladder as branches only put `BRANCHES`
below `OWN`, which no cascade should do. The write side matches: the sheet
resolves the submitted enrolment uuids through the candidate list itself, so it
saves exactly what it offered, and an id outside that list is refused rather
than dropped (QA-43).
`tests/schools/test_theory_sessions.py::
test_the_attendance_sheet_lists_every_active_student_to_an_own_scoped_lecturer`
pins both halves of the exception, the narrowed student list and the full
sheet, and goes red for whoever narrows the candidates by the filler's scope.

### Lists and direct lookups narrow with the same engine

A route that takes a uuid resolves its row through the engine of the list the
uuid came from: `apply_staff_scope` for a staff card action, the hourly rate and
an instructor's hours, `instructor_within_branch_scope` for a calendar or a
free-slot query, `within_branch_scope` for a lesson's documentation. A row
outside the reach is not found, never merely refused, because a uuid must not
confirm that a colleague's record exists. The audit of 2026-09-05 found four
staff-card routes, the instructor availability routes, the hourly rate and the
documentation gates behind `lessons:manage` resolving by school alone, which
made a uuid sufficient to reach across branches.

The instructor picker on a learner's card follows the calendar, not the roster:
`get_assignable_instructors` offers, and `get_assignable_instructor_or_error`
accepts for the assignment and for a proposal alike, only the instructors
`instructor_within_branch_scope` reaches. A branch office gets its branches'
instructors and the ones filed in no branch, which it can already book in the
calendar; assigning across branches stays with the whole school's reach, and
resending the instructor already on the course, as a note-only edit does, is not
a new assignment and passes. An
instructor outside the reach is refused as `instructor_out_of_reach`, the same
answer a uuid from another school gets, and
`tests/schools/test_instructor_assignment_scope.py` pins both sides.

The staff card's nested lists are the reader's own lists narrowed to the member
on the card: its active students go through `apply_student_scope` and need
`students:view`, its upcoming lessons and history go through
`apply_instructor_lesson_scope` and need `lessons:view` (`get_staff_card_students`
and `get_staff_detail_queryset`). `staff:view` opens the card, never the
learners on it, so a branch office reading an instructor who also teaches in a
second branch sees only its own branch's learners and lessons there, and the
counts follow the lists. `tests/schools/test_staff_card_scope.py` pins both keys
and the branch reach.

### Three views require the reach of the whole school (QA-29)

The training register and the two reports for the authority resolve their
membership through `get_school_wide_student_management_membership`:
`students:manage` plus `data_scope == SCHOOL`, and a narrower member gets
403 with the reason in `detail` rather than a narrowed document. The owner's
ruling of 2026-09-05, recorded with its reason in
`docs/features/school-students.md`: the register is one per centre by art. 27
and kept by its head, so a per-branch version is a wrong document with gaps in
its numbering, and an extract was refused as a second document somebody would
file as the register. `tests/schools/test_training_register.py` and
`tests/schools/test_authority_reports.py` pin the refusal for `BRANCHES` and
`OWN`.

The predicate is `can_open_school_wide_documents` in `capabilities.py`. The
membership detail payload sends its answer as `canOpenSchoolWideDocuments`, and
the web tabs read that flag instead of combining `dataScope` with a permission
key; `test_the_panel_flag_and_the_report_gate_give_the_same_answer` pins that
the flag and the endpoint agree for every scope.

### Rows that may have no branch (QA-28)

Office tasks, learner inquiries and service orders carry a `branch` since
the owner's ruling of 2026-09-05; before it they had no branch column, so a
`BRANCHES` member read the whole school's. A task is filed where its creator
works (`resolve_membership_home_branch`, the rule every created record
follows). An inquiry from the public form and an order a learner placed stay
unfiled, because nothing there knows a branch and nothing guesses one. An
empty branch on these three models means "visible to the whole school", so
their lists and uuid lookups narrow through
`apply_branch_scope_or_unfiled`: the member's branches or no branch at all.
That is the opposite reading from `apply_branch_scope` and
`within_branch_scope`, which guard vehicles and classes that always have a
branch and treat an empty one as misfiled. The fourth gap the audit named,
the theory instructor picker, was a query and not a column: staff already sit
in branches, so `get_theory_instructor_options` narrows through
`apply_staff_scope` and the POST that pins the instructor resolves through
the same queryset. `tests/schools/test_branch_on_unfiled_records.py` pins
all four with a member of the other branch and an unfiled row.

Where a member creates, `resolve_membership_home_branch` files the record in
their one branch, or in the default branch for a member with none or several.
The latter put an office of several branches out of reach of its own record,
so enrolling a learner from the panel and planning a theory class go through
`resolve_creation_branch` (QA-30): the form asks for the branch exactly when
the member is assigned to more than one active branch (`branchChoices` on
the membership payload lists them; a deactivated branch keeps its assignment
and does not count), a named branch has to be within the member's reach, and
with one branch nothing changes. `tests/schools/test_branch_choice_on_create.py`
pins the four cases.

An address that already has an account is attached only when
`apply_student_scope` reaches one of its enrollments or the account is school
staff, because the new course lands in the writer's branch and would otherwise
show a learner from a branch the writer cannot see;
`tests/schools/test_student_enrollment_from_panel.py` pins it.

### Another instructor's calendar and slots

Two named keys in `apps/backend/apps/schools/services/teaching_instructors.py`
decide what a member may do with a colleague's calendar:

- **Viewing** it needs `canManageLessons` or `canManageStaff`
  (`CALENDAR_VIEW_OTHERS_PERMISSION_KEYS`). `canManageAvailability` alone does
  not open it, because the calendar carries student names and pickup addresses.
  Within a reachable instructor, each lesson outside the reader's
  `apply_instructor_lesson_scope` is sent as a busy block (`lessons_named_to`):
  no learner, pickup location, course or `canComplete`.
- **Changing its bookable slots** (generator preview and commit, adding,
  hiding, moving) needs `canManageAvailability`
  (`SLOT_MANAGE_OTHERS_PERMISSION_KEYS`), within the caller's branch reach.
  Own slots need only `canTeachLessons`. `can_manage_instructor_slots` is the
  one predicate; the preview and the commit resolve the instructor through the
  same `resolve_bookable_slot_instructor`, so a preview never shows slots its
  commit would refuse (403 `not_own_slots`). The preview's blocked ranges name
  a lesson's learner, topic and vehicle only when the reader may view the
  calendar (own, or the viewing keys) and `lessons_named_to` reaches the
  lesson; the slot key alone gets the hours under a neutral label.

The calendar range sends `canManageSlots` per instructor, and the web reads
it for the selected instructor instead of combining keys itself.

### Why the inferred roles are gone

`resolve_role_attributes` used to compute `is_owner`/`is_manager`/`is_office`/
`is_instructor` from the permission map, and a dozen call sites asked those
attributes who could see what. Two consequences made it untenable:

- `is_manager` was **any** of `canManageStaff`, `canManageFinances`,
  `canEditSchoolSettings`, so granting somebody "manage finances" silently
  handed them every student's contact details.
- a membership no tier described fell through to the **full school queryset** in
  four selectors, while three others answered `queryset.none()` for the same
  person. The system disagreed with itself about who that person was.

The session endpoints emit `dataScope` where they used to emit `roleLabel` and
`roleAttributes`. The panel renders it; nothing re-derives a role, because there
is no longer a role to derive.

### Pairs, groups and the catalog

Twelve permissions come in view/manage pairs, and in every one the manage key is
a member of its own view gate group, so "manage without view" is a mistake
rather than a configuration. `normalize_work_permissions` closes the pair on
write: the invariant lives at the write path because the form is not the only
way in, and a state the system already treats as full access is normalised
rather than rejected.

`WORK_PERMISSION_GROUPS`, `WORK_PERMISSION_PAIRS` and
`WORK_PERMISSION_IMPLICATIONS` are the panel's vocabulary, emitted by
`GET .../staff/permission-catalog/`. Both clients draw from it instead of each
keeping a copy, because a drifted copy renders a control that no longer matches
the gate behind it.

`WORK_PERMISSION_IMPLICATIONS` names access a key grants **inside another
group**, so the screen can show it instead of leaving a control looking like the
whole truth. An instructor edits and signs the documentation of their own
lessons through `canTeachLessons`; the card says so under "Dokumentacja jazd".
The instructor's signature belongs to the lesson's own instructor alone
(`can_sign_lesson_official_entry`): `canManageLessons` records the learner's
paper signature and locks the card (`can_confirm_lesson_student_signature`,
`canConfirmStudentSignature` in the payload), but never signs for someone else.
Whether the card is at the learner's turn is a separate flag of the same name on
the official entry (`can_record_student_signature`), and both learner signature
paths refuse a signature before the instructor's with `instructor_signature_required`.

## Shared policy engine (ABAC-04)

Which permission keys a module or action requires is decided in exactly one
place: `apps/backend/apps/schools/capabilities.py`. The backend resolves it per
membership and emits the answer as `capabilities`; web and mobile only name the
capability they need:

```ts
hasCapability(capabilities, "students:view");
hasCapability(capabilities, "action:export_lesson_documentation");
```

The naming is the backend's: `"<module>:view"`, `"<module>:manage"` and
`"action:<name>"`, matching `capabilities.py::_capability_keys`. An unknown or
no-longer-emitted capability reads as **denied**, never granted.

Clients keep reading single `canX` keys directly, those are layer-1 primitives
the backend emits verbatim, and they carry no hidden grouping.

## Module registry (SHELL-01)

`apps/backend/apps/schools/modules.py` is the panel's module list. It decides
which modules exist, in what order, what each is called, who reaches it, and
which platforms it belongs on. The session endpoints emit only the modules the
membership reaches:

```json
{
  "key": "lessons",
  "label": "Lekcje",
  "description": "…",
  "icon": "CalendarDays",
  "platforms": ["web", "mobile"]
}
```

Each client adds presentation only: the icon component for the shared lucide
identifier (`lucide-react` / `lucide-react-native`) and the route (web tab
hrefs, mobile route slugs). A module the payload carries but a client has no
presentation for is skipped, never drawn broken.

Adding a module to the panel is one entry in `modules.py` plus one route entry
per platform. Deliberate platform differences belong in the registry's
`platforms` field, today the operations hub and analytics are web-only, both
because they are desk work rather than phone work.

## Parity gate (SHELL-02)

```bash
node scripts/claude/validate-policy-parity.mjs
```

Nothing in a type-check, a pytest run or a Jest run sees both sides of the
contract, so the drift that survives all three is exactly the dangerous kind: a
renamed capability reads as denied (a feature quietly disappears) and a module
without a presentation entry is quietly skipped. This validator reads all three
trees and fails on:

- a capability name a client references that the backend does not emit, or the
  other way round;
- a module the registry places on a platform that has no presentation there, or
  a presentation for a module the registry dropped;
- two platforms drawing one module with different icons.

It runs in `preflight.mjs` and in the `automation` gate of
`required-checks.mjs`.

## Access helper pattern

School panel pages should use:

```tsx
const access = await getSchoolAccessOrForbidden(slug, {
  requireCapabilitiesAny: ["students:view"],
});
if (isSchoolAreaDenied(access)) {
  return <SchoolAreaForbidden schoolSlug={slug} denied={access.requirement} />;
}
```

`requireAny` remains for gates that genuinely hang on one raw permission key.
`denyAs` names the section when several unrelated capabilities open it, so
`/analityka` does not report whichever one is listed first, and names the tab
when one capability opens a whole area: a finance tab (`tab:finances:*`) or the
school calendar says what the reader opened, not „Finanse".

The requirement travels to the screen; the page never writes the wording. One
map, `szkoly/[slug]/shared/lib/area-denial.ts`, holds every denial and names each
permission through `describePermissionGrant` (`@/lib/work-permissions`), as the
owner's access card draws it: a view or manage key under its pair's label and
level („Kadra” na poziomie „Zarządzanie”), a flag under its `PERMISSION_META`
label. `PERMISSION_PAIRS` copies the backend's `WORK_PERMISSION_PAIRS` and
`WORK_PERMISSION_PAIR_LABELS`, and the same test compares the two.
`apps/web/tests/schools/area-denial.test.ts` scans
the panel for gates and fails when a requirement has no copy, or when copy has no
gate. `SchoolAreaForbidden` reads the reader's policy and leads its button to the
area tab `area-denial-back.ts` names for the requirement, when the reader opens
one, and to the school centre otherwise. Before that map, the three hand-written denials all asked for a permission
called „Kursanci: zarządzanie", which the staff screen does not have.

A refusal inside a page or a card (a fetch that answered 403, a data scope too
narrow for a school-wide figure, one section of a detail page) renders
`AreaDenialState denied="..."` from the same map; `ForbiddenState` has no copy of
its own. A denial with no permission to name (a module the backend registry
decides, a data scope) says whom to turn to instead. No reason names the office
as the one running a section, because the reader may be the office. A refused
tab keeps its area's tabs around the refusal, as `szkola/godziny-pracy` does.

Reserve `getSchoolAccessOrNotFound()` for a school without a membership and for
the uuid spelling of a panel address. A permission answered with `notFound()`
tells the user the address is wrong about a page the owner can see.

## Permission naming

Use `canViewX` for read access and `canManageX` for write access.

Examples:

- `canViewStudents`, `canManageStudents`
- `canViewVehicles`, `canManageVehicles`
- `canViewDocuments`, `canManageDocuments`
- `canViewExams`, `canManageExams`
- `canViewFinances`

Finance management is intentionally narrower at this stage because the module starts as a payments overview and CSV export.

## Platform staff surfaces ask for a named permission

`is_staff` alone opens the Django console and the platform-wide reports (the
cross-school leakage report, the legal consent report). Every other operator
surface narrows it through `HasStaffPermission` (`apps/common/permissions.py`)
to one Django permission, so an account given staff status for one duty does
not inherit the others:

| Surface                | Class                   | Permission                                  | Granted through     |
| ---------------------- | ----------------------- | ------------------------------------------- | ------------------- |
| Payment administration | `IsPaymentAdmin`        | `payments.manage_payment_admin`             | the "Finanse" group |
| Content-report queue   | `IsContentModerator`    | `schools.manage_content_moderation`         | a direct grant      |
| Driver Zone moderation | `IsDriverZoneModerator` | `driver_zone.manage_driver_zone_moderation` | a direct grant      |

A superuser holds every permission. In the demo data `payments-staff@drively.com`
is in the "Finanse" group only, so it reaches payments and is refused by both
moderation queues; `admin@drively.com` is the superuser. `isEditor` on
`/auth/me/` answers `IsDriverZoneModerator.granted_to(user)`, so the web shows
the editorial queue to exactly the accounts the API lets in.

## Tenant isolation floor (SEC-07)

Permissions decide what a member may do inside a school. A second, lower layer
decides which school's rows exist at all, and it is enforced by PostgreSQL
rather than by the ORM.

Filtering by school in a queryset is opt-in once per query, so one forgotten
`.filter(school=...)` returns every school. Row level security inverts that: an
API request runs as `drively_app`, a role the policies bind, and rows outside
the scope the request already proved simply are not there.

### What the floor covers, and what it does not

Measured by the audit of 2026-09-05 and pinned by
`tests/schools/test_row_level_security_floor.py` together with
`tests/schools/test_tenant_floor_coverage.py`: when a set below changes, the
test and this section change in the same commit. This is the input to the
description of security measures in the data processing agreement (LEGAL-02),
so it is written to be accurate rather than reassuring.

The `schools` app has 47 tables (106 across all apps).

- **14 tables are under row level security.** Seven are keyed on the school or
  the user directly: `schools_courseenrollment`,
  `schools_schoolstaffmembership`, `schools_officetask`,
  `schools_studentlead`, `schools_candidateprofile`,
  `schools_trainingcompletioncertificate` and
  `schools_trainingcompletioncertificaterefusal`. Six reach the scope through
  the enrollment they hang off: `schools_coursedocument`,
  `schools_coursechatmessage`, `schools_courseinstallment`,
  `schools_coursepracticehoursaddition`,
  `schools_generateddocumentsnapshot` and `schools_theoryattendance`. For these a request outside the proved scope
  reads nothing, whatever the view forgets. `schools_candidateprofile` has no
  school column: its floor is the owner, plus a school running a course of that
  person in that category, active or suspended (`0107`, widened in `0140`), and
  a closed course reads the copy it froze at closing.
- **22 tables carry a direct key to a school and no floor.** They are named in
  `TABLES_WITHOUT_A_TENANT_FLOOR` and include the driving lessons, the official
  lesson entries and teaching notes, the exams, the driving-hour balances, the
  staff join requests, the theory classes and the vehicles. For each of them the
  only isolation is the ORM filter in the selector or view that reads it,
  resolved through `resolve_active_membership` and the object-scope engine. The
  audit walked every DRF view against that filter; no test enforces it
  generically, so a view that forgets the filter is caught only by its own
  cross-school test.
- **9 tables reach a school only through another row and have no floor:**
  `schools_courserequirementstatus`, `schools_coursechatreadstate`,
  `schools_coursepayment`, `schools_schoolcourseofferscope`,
  `schools_schoolcoursetheoryoption`, `schools_schoolcoursevariant`,
  `schools_lessondocumentationreminder`, `schools_schoolstaffmembershipaudit`
  and `schools_contentreport`. Same protection as the group above, usually
  through a parent row that is itself scoped.
- **14 models carry `TenantScopedManager`**: the 13 above and
  `schools_schoollead`, which holds a school's own application to the platform
  and no tenant's rows. The manager guards code that runs outside a request
  (commands, the scheduler, the seed). Inside a request it decides nothing: the
  middleware declares `global_scope()` for every request, so only the policy
  narrows. A table with the manager and no policy is therefore readable in full
  by any request, which is why the floor test makes the manager imply the
  policy.
- **Other apps hold no school rows.** Payments, theory practice, notifications
  and the driver zone are keyed on the user and read through
  `filter(user=request.user)`; platform-wide reports are `is_staff` only.

Three limits of the floor itself:

- `SET ROLE` is undone by `RESET ROLE`, so the floor stops a forgotten filter,
  not code that runs SQL by hand. The backend contains no `raw()`, `cursor()`
  or `.extra()` outside `db_scope.py` and the migrations, and the three named
  ways past the policies (`scope_bootstrap`, `public_scope`, `operator_scope`)
  are pinned by `tests/schools/test_scope_escape_call_sites.py`, which finds a
  caller through an alias or the module too, and fails on any use outside
  `db_scope.py` of `_outside_policies`, `leave_restricted_role` or a role
  switch written as SQL.
- The fast test lane is SQLite, which has no roles and no policies. Every
  statement about the floor is proved on the PostgreSQL lane only. The API
  tests authenticate with `force_authenticate`, which skips the authentication
  class, so the scope declarations live in the selectors and views the tests do
  reach, never in authentication.
- A query issued before the request declares its scope returns no rows, not an
  error. Account deletion did exactly that to the identity snapshot on the
  enrollments (QA-06) until `anonymize_user` declared the user first; the
  register would have lost the name it is required to keep, and only a test on
  the PostgreSQL lane, through the API, sees it.

Two session settings carry the scope:

| Setting              | Written in                                                                                   | Means                                               |
| -------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `app.current_school` | `api/memberships.py::resolve_active_membership`                                              | a staff membership in this school was just verified |
| `app.current_user`   | `selectors/students.py::get_user_course_enrollments` and the other learner-side entry points | the request is acting on its own account            |

Both are written where the request proves what it may reach, with one
deliberate exception: the public inquiry form
(`services/student_leads.py::create_student_lead`) declares the school named in
the URL so that the insert passes the policy's `WITH CHECK`. That endpoint is
write-only and returns no row, so the declaration opens nothing to read. A
student belongs to whole schools at a time and the course list counts unread
messages per enrollment, so one school setting could never describe the
student side, hence the second one. **Neither set means no rows.** Unscoped is
empty, not everything.

### Outside a request the models raise instead

Only HTTP requests under `/api/` enter the restricted role, so migrations,
management commands, the demo seed and the Django admin have no floor beneath
them. Rather than let them read every school by accident, the fourteen models use
`TenantScopedManager`, which refuses to build a queryset unless something has
declared a scope:

```py
from apps.common.db_scope import global_scope

with global_scope():
    ...  # reads every school, on purpose
```

Requests declare it automatically (the middleware wraps the whole request, admin
included, there, the question is not _which_ school but whether anything is
accountable for the query at all). Everything else says it in the open. Retention
and the demo seed do, because sweeping the whole database is exactly their job:
scoping `destroy_expired_lesson_cards` to a tenant would quietly stop it
deleting anything.

Forgetting still fails, it just fails at the first query with a message naming
the way out, instead of silently returning other schools' rows.

The test suite declares a scope globally (`tests/conftest.py`), because a test
_is_ the scope it builds, usually two schools at once. The guard is exercised by
`tests/schools/test_tenant_scope_guard.py`, which takes that back.

`SET ROLE` is undone by `RESET ROLE`, so this stops a forgotten filter, not an
attacker who can already run arbitrary SQL. The backend contains no `raw()`,
`cursor()` or `.extra()` at all, so that vector does not currently exist; if one
is ever added, connect as a dedicated login role instead of entering it.

### A new table cannot skip the floor (SEC-09)

Migration `0074` grants the application role every _future_ table through
`ALTER DEFAULT PRIVILEGES`. That is deliberate, a table nobody granted would
fail loudly with a permission error instead of quietly returning nothing, but
it also means a table created later is readable by default and leaves the
protection by simply existing. `schools_studentlead` (name, phone, e-mail,
message) and `schools_funnelevent` were born that way, and nothing said a word.

`tests/schools/test_tenant_floor_coverage.py` is that word. A model with a
direct foreign key to `DrivingSchool` must either use `TenantScopedManager` or
carry a row level security policy; anything else has to be on the list of tables
that predate the gate, and that list is only allowed to get shorter. A table
that gains a floor and stays on the list fails the same file, so the number of
entries keeps meaning what it says.

The rule follows a _direct_ foreign key. A table that reaches a school through
an enrollment (the shape the three covered tables have) is outside it, on
purpose: a graph walk would trade a rule anyone can check for one people argue
about.

### Working with it

- Route every school-scoped view through `resolve_active_membership` (directly
  or through one of the `get_school_*_membership` gates). A view that resolves a
  membership its own way gets no scope, and on those three tables that means no
  rows.
- The fast test lane is SQLite, which has no policies. Anything touching these
  tables must be verified on the PostgreSQL lane (`pnpm nx test backend`).
- `tests/schools/test_row_level_security.py` pairs every "the floor holds" test
  with a "this path still works" one. Keep that pairing: a policy that is too
  tight fails silently, so proving the deny is only half the evidence.
- A new policy is proved, not listed: `tests/schools/test_row_level_security_floor.py`
  builds a row in two schools for every policied table and reads them under the
  restricted role. Add the table to its world when you add a policy; a policy
  written as `USING (true)` passes `pg_policies` and fails only there.
- **Every `/api/` request returns 500 until migration `0074` has run**, because
  the middleware enters a role the database does not have yet. On a development
  database that has been sitting unmigrated, `pnpm nx run backend:migrate` is the
  fix. The hard failure is deliberate, the alternative, skipping the role when
  it is missing, would turn a missing floor into something nobody notices.
- A command, task or script that reads these tables outside a request must wrap
  the work in `global_scope()`. `run_scheduled_tasks` reaches retention that way
  every 24 hours, and `test_tenant_scope_guard.py` runs that exact path, the
  scheduler's own tests patch `call_command` out, so they would not catch it.

## Adding a new permission

When adding a new permission:

1. Add it to backend `apps/schools/permissions.py` (label, presets, and the
   gate group that reads it).
2. Place it in `WORK_PERMISSION_GROUPS`, as a flag or as half of a pair. Every
   key belongs to exactly one group; a test fails otherwise, because a group
   header that misses a key counts wrong.
3. Add it to `workPermissionsSchema` in web **and** mobile. Both clients rebuild
   the map from their own list, so a key only the backend knows is silently
   dropped and can never be granted. `validate-policy-parity.mjs` fails on this.
4. Update test fixtures.
5. Use the helpers in new code; never read `membership.permissions` directly.
6. Update this document.
