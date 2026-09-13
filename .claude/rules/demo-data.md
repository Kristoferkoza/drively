---
paths:
  - "apps/backend/apps/common/demo_seed/**"
  - "apps/backend/apps/common/management/commands/seed_demo_data.py"
  - "apps/backend/tests/**/seed*"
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
  suite with nothing to test.** The bare command resets the demo users and their
  progress and reports success, but it does not recreate the synthetic school
  workflow, so the learner has no course and roughly half the suite fails on the
  assertion that the demo learner has one. Measured 2026-09-13: two full runs
  lost to it. Reseeding before a browser session means passing that flag.
- `seed_demo_data` may be run against the local development database, typically
  to prepare data before a Playwright session. Never against a production or an
  unidentified one: the command resets demo records and has no dry run, so
  confirm which database you are pointed at first. Pytest tests that call the
  command against an isolated test database are allowed, and are the preferred
  way to verify it.
- Demo accounts: the `drively.com` domain and a shared password defined in
  `apps/backend/apps/common/demo_seed/constants.py`. Do not hard-code either
  value anywhere else, import the constants.
