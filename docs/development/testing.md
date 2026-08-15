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

```bash
pnpm test          # app-local, from apps/web
pnpm nx test web   # same, from the repo root
pnpm nx check web  # typecheck + lint + prettier (required before merge)
```

`pnpm test` compiles `tests/**/*.test.ts` plus the imported source subset with
`tsconfig.test.json` into `.tmp/unit-tests`, rewrites compiled `@/` imports to
relative paths (both direct files and directory index modules), then runs the
compiled `*.test.js` with `node --test`. Running `tsc` through Node keeps it
portable across Windows, macOS and Linux. `.tmp/` is gitignored and safe to
delete.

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

Exploratory QA is a separate activity with its own home: `docs/qa/` holds the
method, the coverage register per product area and the findings ledger. It looks
for behaviour that is wrong rather than broken, so it runs against a product
nobody is changing at the time, and it never edits code.

(This paragraph used to point at `docs/demo-scenarios.md`, which never existed.)

## Mobile

Jest with `@testing-library/react-native`. The same rule as on web applies for
what is worth testing: pure logic and state transitions rather than rendered
screens, plus the places where a native runtime differs from a browser.

```bash
pnpm nx check mobile          # typecheck + prettier, the fast gate
pnpm nx test mobile           # Jest
pnpm --dir apps/mobile test   # same runner, with Jest flags
pnpm nx lint mobile           # not part of check yet, see apps/mobile/CLAUDE.md
```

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

```bash
pnpm nx check backend   # ruff + black + fast tests (SQLite, no db service)
pnpm nx test backend    # full pytest suite (PostgreSQL) - run before merge
```

`check backend` is the quick local gate on SQLite with no database service;
the full suite runs against PostgreSQL and must pass before merge. Run pytest
directly in the container to scope a subset:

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
- Tests that write files (profile avatar, school media) must override
  `MEDIA_ROOT` to a temporary directory so generated WebP files do not leak
  into the real media directory.

## Optional local hooks

`apps/web/.pre-commit-config.yaml` carries checks the Nx gates do not run,
notably `gitleaks` and `detect-private-key`. Nothing installs it for you, so it
protects nobody until somebody turns it on:

```bash
pre-commit install --config apps/web/.pre-commit-config.yaml
```

It stays opt-in on purpose. The gates that decide whether a change may merge are
`pnpm nx check`, `pnpm nx test` and the validators in `scripts/claude/`; this one
only shortens the loop between writing a secret and being told about it.
