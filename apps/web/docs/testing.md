# Testing

The frontend has a lightweight unit-test layer for stable, low-risk logic that does not need a browser runtime. Test files live in one top-level `tests/` directory and are grouped by domain, similarly to the backend test layout.

Run the suite with:

```bash
pnpm test
```

The `test` script uses Node's built-in `node:test` runner. Because the application source is written in TypeScript and uses the `@/` import alias, the script first runs the local TypeScript compiler through the active Node process, compiles `tests/**/*.test.ts` and the imported source subset with `tsconfig.test.json` into `.tmp/unit-tests`, rewrites compiled `@/` imports to relative paths inside that temporary directory, and then executes the compiled `*.test.js` files with `node --test`. The alias rewrite supports both direct files such as `@/lib/api-errors` and directory index modules such as `@/lib/time`. Running TypeScript through Node keeps the script portable on Windows, macOS and Linux without spawning platform-specific `tsc.cmd` wrappers.

The temporary `.tmp/` directory is ignored by Git and can be removed safely.

## Linting guardrails

`pnpm lint` is part of the required frontend check path and runs with `--max-warnings=0`. The current ESLint configuration intentionally blocks several patterns that previously caused inconsistent UI or hidden runtime behavior:

- asynchronous URL-state updates from `nuqs` must be awaited or explicitly ignored with `void`,
- template literals may only interpolate values with safe primitive types; use explicit `String(...)` conversion or narrowed error messages for unknown objects,
- discriminated status mappings should handle every union member explicitly, including nullable backend fields,
- native choice/date/time controls should not be reintroduced in feature code; use shared UI primitives such as `Checkbox`, `Radio`, `DatePicker` and `TimeInput`.

## Manual responsive checks

Run the automated checks first, then manually review visible UI changes on mobile and tablet widths before merging larger refactors. Keep the check focused on the changed domain, but use these baseline areas when a refactor touches shared layout, filters or cards:

- Driver Zone hub, list pages, post cards, post details, comparison table and submission forms.
- Payment status page, profile payment tab, course checkout and promotion-code flows.
- Home dashboard summary for fresh accounts, active-course accounts and heavy theory-progress accounts, including long progress labels, upcoming lesson badges and quick-action cards around the `sm`/`md` breakpoints.
- School-panel tables, dense cards and dialog forms, especially lesson scheduling, announcements, finances, exams, students, staff and vehicles.
- Theory practice and trial-exam flows, including long question text and answer explanations.

When a change introduces or materially changes user-visible states that are hard to verify manually, expand backend seed/demo data in the same patch so local testing and project demos stay representative.

## Demo seed manual checks

Use [Demo scenarios](demo-scenarios.md) after backend seed changes and before public demos. The guide lists stable `@drively.com` accounts, the shared demo password, expected frontend routes and the known home-dashboard caveat.

When a frontend change depends on seeded backend data, update the relevant scenario in `docs/demo-scenarios.md` in the same patch. Do not add one-off account descriptions to PR notes only; they should remain discoverable for the next manual regression pass.

## Current test scope

The current unit tests are grouped under:

```text
tests/auth/
tests/components/
tests/lib/
tests/schools/
tests/search/
tests/server/
tests/theory/
tests/utils/
```

They cover deterministic code that is independent from React rendering, including:

- type-safe path formatting, URL encoding and missing runtime parameters,
- domain API path builders for auth, schools, student courses and theory,
- frontend application route builders for schools, my courses, search and theory,
- date, time, money, percent and duration formatting,
- API snake_case to camelCase schema preprocessing,
- API error-message and field-error parsing, including top-level action field arrays,
- pure theory-practice queue behavior shared by quick review, mistakes and category practice.

## Adding tests

Add unit tests under `tests/` and keep the folder structure domain-oriented rather than colocating tests next to source files. Use the `*.test.ts` suffix. Prefer tests for pure helpers and domain state transitions before adding component-level tests. Import application code through the `@/` alias so files can move inside `tests/` without fragile relative paths.

Good candidates for the next batches:

- pagination and search-param helpers,
- server-action payload builders,
- status label/badge mapping,
- pure form default-value mappers.

React component tests should be introduced separately with an explicit browser-like test environment and React Testing Library, rather than mixing that setup into the current Node-only unit-test layer.
