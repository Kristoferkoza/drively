# Testing

One testing reference for the three apps. The web frontend has a Node-based
unit-test layer for logic that does not need a browser, mobile uses Jest with
`@testing-library/react-native`, and the backend uses pytest. Run the automated
checks before opening a PR.

## Frontend

Unit tests only, on Node's built-in `node:test` runner. They cover stable,
low-risk, deterministic logic (path/URL builders, date/time/money formatting,
schema and error parsing, pure state transitions) that does not need a browser
runtime.

### Running

The Nx targets are in `README.md`. The one this document adds is `pnpm test`,
run from `apps/web`, which is the same suite without going through Nx.

`pnpm test` compiles `tests/**/*.test.ts` plus the imported source subset with
`tsconfig.test.json` into `.tmp/unit-tests`, rewrites compiled `@/` imports to
relative paths (both direct files and directory index modules), then runs the
compiled `*.test.js` with `node --test`. Running `tsc` through Node keeps it
portable across Windows, macOS and Linux. `.tmp/` is gitignored and safe to
delete.

`pnpm nx build web` needs the backend answering on `http://127.0.0.1:8000`:
`/strefa-kierowcy/egzamin` fetches its posts while the page is prerendered, and
without the API the build stops on that page and leaves the rest unchecked.
Start the stack first (`node scripts/claude/dev-env.mjs start --backend-only`
or `pnpm nx serve backend`).

### Layout and conventions

- Tests live in one top-level `tests/` directory, grouped by domain
  (`tests/auth/`, `tests/lib/`, ...), not colocated next to source files.
- Use the `*.test.ts` suffix.
- Import application code through the `@/` alias so files can move inside
  `tests/` without fragile relative paths.
- Prefer tests for pure helpers and domain state transitions before adding
  component-level tests.
- React component tests need a separate browser-like environment plus React
  Testing Library; do not mix that setup into the Node-only unit layer.

### Lint guardrails

`pnpm lint` runs with `--max-warnings=0` and is part of the required check. It
intentionally blocks:

- unawaited `nuqs` URL-state updates (await, or ignore with `void`),
- template literals interpolating non-primitive values (convert with
  `String(...)` or a narrowed error message),
- discriminated status mappings that miss a union member, including nullable
  backend fields,
- native choice/date/time controls in feature code; use the shared `Checkbox`,
  `Radio`, `DatePicker` and `TimeInput` primitives.

### Manual checks

Not automated, but expected before merging larger refactors: review changed UI
at mobile and tablet widths. Browser QA of a change is `drively-browser-qa` and
`docs/development/browser-qa.md`.

Exploratory QA is a separate activity: it looks for behaviour that is wrong
rather than broken, so it runs against a product nobody is changing at the time,
and it never edits code. It has no register of its own any more: what it finds
becomes a row in `docs/backlog/zadania.md`, like every other piece of work.

## Mobile

Jest with `@testing-library/react-native`. The same rule as on web applies for
what is worth testing: pure logic and state transitions rather than rendered
screens, plus the places where a native runtime differs from a browser.

The Nx targets are in `README.md`. The one this document adds is
`pnpm --dir apps/mobile test`, the same Jest runner but reachable with Jest's
own flags.

Two boundaries worth knowing before writing a test here:

- **Playwright does not test the native UI.** Verification of a mobile screen is
  Jest plus a real run in Expo, never browser QA. Do not report a browser check
  as evidence for a native screen.
- **`testing-library` does not see accessibility-hidden elements.** A decorative
  tile needs `{ includeHiddenElements: true }` in the query, and that flag is
  itself an assertion that the element is hidden from a screen reader.

## Backend

pytest, run inside the Podman Compose `backend` container. Tests are grouped by
application area and, for large domains, by workflow.

### Running

The Nx targets are in `README.md`. Which of the two lanes a change needs is the
part that belongs here.

`check backend` is the quick local gate on SQLite with no database service;
the full suite runs against PostgreSQL. Authorization, queries and migrations
always take the full suite; skipping it for anything else is a judgement the PR
states (`drively-test-and-verify`).

`pnpm nx typecheck backend` runs mypy (`mypy apps config` in the container) with
the Django and DRF plugins, in the default mode that checks annotated functions
only, and `check` depends on it. An error is fixed by narrowing, not silenced by
turning its code off; the few `# type: ignore[code]` lines each name the code and
stand where the stubs cannot express what Django does at runtime.

Both lanes run on six pytest-xdist workers with work stealing: `pytest.ini`
carries `-n 6 --dist worksteal`, so every entry point gets it, and `-n 0`
turns it off for a single file. Measured on the reference machine on
2026-09-06, 2788 tests, PostgreSQL lane: one process 31 min 38 s (the dev
stack was serving a browser session alongside); six workers with the default
load scheduling 16 min 57 s, of which the last six minutes were one worker
finishing its seed tests while the others sat idle; six workers with work
stealing 9 min 18 s; eight workers with work stealing 8 min 47 s. The SQLite
lane behind `check backend` takes 5 min 47 s on six workers. Eight buys
31 s for two more migrated databases and two more processes, and the
bottleneck is the one PostgreSQL container rather than CPU (the test
container used 2.3 of its 6 cores), so six is the number. Where the time
goes inside a run: each worker migrates its own database first (254
migrations, 78 s in one process), an ordinary API test costs about 0.08 s,
and the largest share is the demo seed tests, which rebuild the whole demo
world 61 times at 18 to 64 s each. One process is still longer than the
10-minute foreground cap of an agent session, and six workers are under it
with little to spare, so run a full lane in the background with the output
redirected to a file and never through `tail`, which keeps the last lines and
loses every failure summary but one. `tests/conftest.py` hashes passwords with
MD5 in both lanes: a PBKDF2 hash costs 0.26 s in the container, and that alone
took a 258-test sample from 220 s to 130 s.

Parallel workers share nothing but the PostgreSQL server, and three things
in `tests/conftest.py` make that true. Caches are in memory per process in
both lanes, because the base settings name a file cache shared across
processes and, inside the compose container, the dev stack's Redis for the
throttle counters; the fixture that clears every cache between tests used to
reach the running dev stack and, under xdist, the sibling workers. Media roots
are a fresh temporary directory per process, because the demo seed used to
write its images into the repository's media directory, and two workers
resetting the same school cover at once hit `FileNotFoundError` in the
middle of a save. And a `transaction=True` test, which ends with a flush of
every table, gets the rows the data migrations wrote loaded back right after
it, because pytest-django's guarantee that such tests run last holds in one
process and not under work stealing: the first parallel run found no licence
categories and no payment catalog on the one worker that had stolen the
transactional tests early. Never after a process's last test, though: by then
pytest-django has dropped the test database and pointed the connection back at
the development one, and the flush emptied the dev stack's accounts, schools and
question catalog.

Run pytest directly in the container to scope a subset:

```powershell
podman compose exec backend pytest
podman compose exec backend pytest tests/schools
podman compose exec backend pytest tests/schools/test_exams.py
```

Lint and format share their configuration (line length included) from
`pyproject.toml`:

```powershell
podman compose exec backend ruff check .
podman compose exec backend ruff check . --fix
podman compose exec backend black --check .
```

### Layout and conventions

- Group tests by domain under `tests/<area>/`; split large workflows into
  nested packages (for example `tests/schools/lessons/` and
  `tests/schools/search/`).
- Shared setup lives in `tests/helpers/*.py` (user creation and authenticated
  clients, school and license-category builders, availability and lesson
  fixtures, search pass-rate fixtures, theory answer helpers). Keep helpers
  small and dependency-light; prefer plain Django ORM builders over adding a
  factory library until the suite grows enough to justify one.

### Rules

- Keep tests focused on user-visible behavior and API contracts.
- Prefer helpers over repeating setup code.
- Do not edit tests to match a regression; fix the application code when a test
  reveals broken imports, permissions or contracts.
- Add tests for new permissions and new cross-model synchronization rules.
- When adding a new school module, create or extend a focused domain test file
  or nested workflow package.
- Tests that write files (profile avatar, school media) get a fresh
  `MEDIA_ROOT` per pytest process from `tests/conftest.py`, so generated WebP
  files neither leak into the real media directory nor collide between parallel
  workers.
- The Django admin does not edit a field a service changes with its trail (a
  status, an amount, a bought or used unit balance, a payment, refund, lock or
  expiry date):
  `tests/test_admin_service_fields.py` builds every registered admin form and
  fails on such a field unless `ADMIN_EDITABLE` names it with the reason. Close
  a new one with `readonly_fields`, or with `OperatorApiOnlyAdmin`
  (`apps/payments/admin/read_only.py`) for a payment model the operator API writes.
- A rate-limit test lowers its scope through
  `tests.helpers.throttling.throttle_rate`, which also stops the throttle
  clock for the test. Patching `THROTTLE_RATES` by hand reintroduces the race
  where two requests fall either side of a window boundary.
- Every action link the backend builds (notification `action_url`, operations
  `actionUrl`) must open a web page: `tests/test_action_url_routes.py` walks
  every such site and every builder against `tests/web_routes.json`, and the
  web test `tests/app/action-url-routes.test.ts` checks each entry of that list
  against the pages `apps/web/src/app` serves. A new builder or constant is
  registered in the backend test; a new destination is added to the list.
  An entry names the query parameters its page reads after a `?`
  (`/platnosci/reklamacje?status`): the backend test rejects a link carrying any
  other, and the web test compares the names with the keys the page's own code
  reads. The mobile `src/features/notifications/actionRoute.test.ts` reads the
  same list and fails on a destination that `resolveNotificationRoute` neither
  maps to a native screen nor lists as web-only.

## Copy-paste gate

`node scripts/claude/validate-code-duplication.mjs` runs `jscpd` over the paths
in `.jscpd.json` (web `src`, mobile `app` and `src`, backend `apps`, `scripts`;
tests, migrations, the generated `components/ui` primitives and the demo seed
are excluded), one app at a time (`SCAN_GROUPS`): web and mobile cannot share a
module, so a contract both mirror is held by the `validate-*-parity` scripts
rather than reported as a clone. Every clone that existed when the gate landed
is recorded in `.jscpd-baseline.json`. The gate fails on a clone missing from
that file that the base ref (`origin/main`, or `--base <ref>`) does not already
hold, naming where it sits: it scans the base ref's tree against that ref's own
baseline too, so a red `main` is printed as `ALREADY ON` warnings instead of
failing every branch and hiding the clone a branch adds. Clones are matched by
format and copied text, not position, and a second copy of a known clone counts
as new. It also fails on a baseline that holds more than it does on the base
ref, so the file can only shrink.

A new clone is fixed by extracting the shared code, never by recording it.
After removing a recorded clone, shrink the baseline and commit it with the
change; `jscpd --update-baseline` alone scans the apps together and would
record their cross-app pairs:

```bash
node scripts/claude/validate-code-duplication.mjs --shrink-baseline
```

## Coverage

`pnpm nx coverage web` and `pnpm nx coverage mobile` run the same suites as
`test` and print how much of the code they execute. Nothing fails on a low
number: there is no threshold until the owner sets one, and the target sits
outside `check`.

- **What is counted.** Only modules some test imports. A file no test reaches is
  missing from the report rather than listed at 0 %, so the totals describe the
  tested part of the code, not all of it.
- **Web** (`node --test --experimental-test-coverage`) prints one row per file
  with line, branch and function percentages and the uncovered line ranges,
  then an `all files` row. `tsconfig.test.json` emits source maps, so most
  rows name `src/**/*.ts` and their own line numbers. Modules under a
  `[param]` route folder are the exception: Node does not load a source map for
  a path containing `[`, and they appear under `.tmp/unit-tests/src/**` as the
  compiled `.js`, with the compiled line numbers. `tests/helpers` shows up too,
  test files themselves do not.
- **Mobile** (`jest --coverage`) prints only the summary: statements, branches,
  functions and lines, and writes no `coverage/` folder. For the per-file
  table run `pnpm --dir apps/mobile exec jest --coverage` directly.

## File-length gate

`node scripts/claude/validate-file-length.mjs` measures every TS, TSX, MJS and
PY file under `apps/` and `scripts/`, tracked or new, with the same exclusions
as the copy-paste gate: tests, migrations, the generated `components/ui`
primitives and the demo seed. A file has at most 400 lines. The files that were
already longer are listed with their length in
`scripts/claude/file-length-baseline.json`, which can only shrink: a listed file
may not grow past its entry, an entry may not be added or raised against
`origin/main` (`--base <ref>` compares against another ref), and a listed file
that got shorter must have its entry lowered, or removed once it is within the
limit, in the same change. The error names the file and its line count.

A long file is fixed by splitting it along its responsibilities, never by
recording it. After shortening a listed file, rewrite the baseline and commit it
with the change:

```bash
node scripts/claude/validate-file-length.mjs --write-baseline
```

## Comment gate

`node scripts/claude/validate-comment-length.mjs` holds the rule "a comment says
why, in one line" (`CLAUDE.md`) to at most three lines of text per block. A
block is a run of full-line `//` or `#` comments, a `/* */` or JSX comment, or a
Python docstring; delimiter-only and empty comment lines do not count. It reads
every TS, TSX, MJS and PY file under `apps/`, `scripts/` and `.claude/hooks/`,
tests included, except migrations and the generated `components/ui` primitives.
Three things stay whole: a block holding or directly above an `eslint-disable`,
a block holding `@knipignore`, and any file a `scripts/claude/validate-*.mjs`
names by path, since that validator may be reading its comments.

The blocks already longer are recorded by fingerprint of their text, per file,
in `scripts/claude/comment-length-baseline.json`. A block missing from it fails
with its file and line, so does a baseline that gained an entry against
`origin/main`, and a recorded block that is gone must leave the baseline in the
same change. Rewording a recorded block changes its fingerprint, which makes it
new: shorten it rather than recording it again.

```bash
node scripts/claude/validate-comment-length.mjs --write-baseline
```

The three shrink-only gates (copy-paste, file length, comments) read their
baseline on the base ref through `scripts/claude/shrink-only-baseline.mjs`.

## Running every gate a diff needs

```bash
node scripts/claude/required-checks.mjs --base origin/main --run
```

It maps the diff to its gates (the same list the command prints without
`--run`), runs each literal command once, one at a time, and exits non-zero if
any failed. Every output goes to `.claude/runtime/gates/<command>.log`, and a
failure prints its last lines and the log path. A step written with a
placeholder or a note, such as `backend-worktree-check.ps1 test-fast <touched tests>`
or the full PostgreSQL lane, is printed as `MANUAL`: the agent runs it with the
right arguments. `--files a b` instead of `--base` checks a planned change.

The toolchain's own tests (the `automation` gate's `*.test.mjs` lines) can also
run as one Node invocation: `node --test "scripts/claude/*.test.mjs" ".claude/hooks/*.test.mjs"`.
A bare directory argument (`node --test scripts/claude/`) does not work on Node 24.

## Optional local hooks

`apps/web/.pre-commit-config.yaml` carries checks the Nx gates do not run,
notably `gitleaks` and `detect-private-key`. Nothing installs it for you, so it
protects nobody until somebody turns it on:

```bash
pre-commit run --config apps/web/.pre-commit-config.yaml --all-files
```

`pre-commit install` refuses to run while `core.hooksPath` is set, and this
repository sets it to `.githooks` for the pre-push guard, so the checks run on
demand rather than as a git hook.

It stays opt-in on purpose. The gates that decide whether a change may merge are
`pnpm nx check`, `pnpm nx test` and the validators in `scripts/claude/`; this one
only shortens the loop between writing a secret and being told about it.
