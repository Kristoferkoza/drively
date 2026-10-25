---
paths:
  - "apps/web/tests/**"
  - "apps/backend/tests/**"
  - "apps/mobile/**/*.test.*"
  - "scripts/claude/**/*.test.mjs"
  - ".claude/hooks/**/*.test.mjs"
---
# Tests

- Never weaken an assertion or delete a test to make it pass. A regression
  encoded in a test does not overrule documented product intent; explain the
  conflict first.
- Smallest test aimed at the change first, then the app's whole gate. Do not
  report a test as passing without having watched it run.
- When a test turns out to lean on setup the code no longer performs, give that
  setup to the test that needs it, not to the shared factory its file uses.
  Siblings that build their own rows collide with a factory that starts
  building them too, which turns one honest failure into five.
- Build with one small helper per row (`create_user`, `create_school`,
  `create_enrollment`, `create_driving_lesson`), composed in the test. A
  scenario fixture that fixes the names and the shape does not get reused:
  `create_lesson_fixture` serves 7 files while 80 build the same school,
  membership and enrollment by hand, because each needs its own school name,
  its own permissions or a second learner. A helper earns its place by filling
  the fields nobody cares about, not by choosing the cast.
- Web: `node:test`, one directory per domain under `apps/web/tests/**`, no
  rendered-component tests, pure logic only (URL builders, formatting, parsing,
  state transitions).
- A refactor that keeps behaviour still breaks tests that pin shape, so grep the
  tests for the file before restructuring it. Several dozen web tests read
  source text with a regex (one matching `if (status === 'NO_DATA')` failed once
  the branch became a `switch`), and a count literal such as
  `len(METRIC_CODES) == 7` goes stale when a member leaves. Rewrite the regex
  for the new shape without proving less, and recount from the list itself,
  not from the diff.
- A web fixture fed to a schema built by `createRawSchema` is the wire payload:
  datetimes are ISO strings, which `dateTimeSchema` turns into `Date`. Passing a
  `Date` there fails parsing; only a fixture typed as the parsed type holds one.
- Data migrations leave rows in the test database: the Driver Zone moderation
  queue already holds the legal update drafts of `driver_zone/0042`, so a test
  finds its own entry by `uuid`, never as `items[0]`.
- `get_next_available_lesson_start` skips weekends, so on a Friday
  `days_ahead=1` and `days_ahead=3` give the same Monday 10:00. A test that
  needs a different term derives it from the lesson
  (`lesson.starts_at + timedelta(hours=2)`); a reschedule test moved a lesson
  onto its own slot every Friday.
- A date a write must accept as future comes from today, never a literal:
  `get_next_october_fold` for the repeated autumn hour. Three tests pinned one
  fold night and turned `main` red the morning after it passed.
- Backend: pytest per area in `apps/backend/tests/<area>/`, helpers in
  `tests/helpers/`. The fast SQLite lane is `test-fast`, the full PostgreSQL
  lane is `test`; when the full lane is required is `drively-test-and-verify`.
- A seed assertion filters on the school and the persona directly, never through
  `lesson__in=<queryset with .exclude()>` joined to another filter: PostgreSQL
  planned that `COUNT` so badly the full lane hung at 99% for over 12 minutes,
  while SQLite and a targeted PostgreSQL run passed it in seconds.
- Agent automation tests (`scripts/claude/*.test.mjs`, `.claude/hooks/*.test.mjs`)
  run with plain Node, either as a script printing PASS/FAIL or through
  `node:test`; both exit non-zero on failure and need no dependency.
- `eslint --fix` (`no-unnecessary-type-assertion`) deletes the `as {...}` after
  `jest.requireMock(...)`, although that assertion drives the generic's
  inference, and `tsc` then fails: give the type as a parameter,
  `jest.requireMock<T>(...)`.
- Diagnose a flaky test through `drively-test-triage`. Do not add a retry or a
  sleep, find the non-determinism.
