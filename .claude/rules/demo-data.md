---
paths:
  - "apps/backend/apps/common/demo_seed/**"
  - "apps/backend/apps/common/management/commands/seed_demo_data.py"
  - "apps/backend/tests/**/*seed*"
---
# Demo data and seeds

Learned from real regressions in this repository:

- Anchor slots and schedules on the local date (`Europe/Warsaw`), not on UTC;
  the shift across midnight created bookings on the wrong day.
- Take instructor holidays into account when generating lessons; the seed must
  not schedule work on a day somebody is away.
- Allow students with no assigned instructor. Code consuming demo data must not
  assume the relation is always there.
- Identify records by a stable business signature (e-mail, slug, school plus
  date), never by a hard-coded primary key; primary keys differ between
  environments.
- Record the seed's side effects (notifications, schedules, events) so a second
  run does not duplicate them.
- The seed must be deterministic and idempotent: running it again neither piles
  up duplicates nor changes existing data without a reset flag.
- **`seed_demo_data` without `--with-synthetic-school-data` leaves the browser
  suite with nothing to test.** The bare command resets the demo users and the
  staff memberships of the demo school and reports success, but does not
  recreate the synthetic school workflow: the learner has no course, `/szkoly`
  is empty for the owner, and about half the browser suite fails. Reseeding
  before a browser session means passing that flag, then signing in again,
  since the seed also resets demo sessions; then open one representative
  account per role before driving the browser.
- Where and when the command may run is `.claude/rules/security.md`. Pytest
  tests that call it against an isolated test database are the preferred way
  to verify it.
- Every pytest runs inside `global_scope()` (the autouse `_tenant_scope_declared`
  in `apps/backend/tests/conftest.py`), so seed code reading a tenant-scoped
  model outside the seed's own `@global_scope()`, such as the
  `--reset-demo-school-data` branch of the command, passes its test and raises
  `TenantScopeMissing` on the development database. Finish a seed change with a
  real run, with and without `--reset-demo-school-data`.
- `--reset-demo-school-data` resets the school of `--presentation`, the default
  one when the flag is absent: a presentation reseed passes both, or it only
  upserts over the last run and keeps that run's closures.
- A shell query under `global_scope()` also sees rows a school's row-level
  policy hides: a PKK profile behind a paused or suspended course counted as
  printed and the register showed a dash. Confirm what a screen shows in the
  browser.
- Changing what the seed generates is a code change: say which users, schools,
  courses and offers it creates, updates or resets, and cover the new shape
  with a deterministic test before it lands.
- Demo accounts: the `drively.com` domain and a shared password defined in
  `apps/backend/apps/common/demo_seed/constants.py`. Do not hard-code either
  value anywhere else, import the constants.
