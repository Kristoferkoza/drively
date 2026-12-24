# Browser QA

How Drively verifies user-visible web changes in a real browser. The toolchain
decision (Playwright Test vs CLI vs MCP) is documented in
`docs/decisions/2026-07-15-playwright-toolchain.md`.

## One-time setup (human)

1. `pnpm install`, restores the pinned `@playwright/test`, `@playwright/mcp`,
   and `@axe-core/playwright` from the lockfile.
2. `pnpm exec playwright install chromium`, installs the stable Chromium
   revision. The MCP server uses an alpha Playwright build with its own
   revision; install it once with:
   `node node_modules/.pnpm/playwright@<alpha-version>/node_modules/playwright/cli.js install chromium`
   (the diagnostic below tells you when it is missing).
3. **MCP approval:** run `claude` interactively in the repository root and
   approve the project-scoped `playwright` server from `.mcp.json` in the trust
   dialog. Headless `claude -p` sessions cannot approve it and will not see the
   tools until this is done. `claude mcp list` shows the current status;
   `claude mcp reset-project-choices` clears a wrong decision.

## Local environment

`node scripts/claude/dev-env.mjs <command>`:

| Command             | Effect                                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diagnose`          | port conflicts, foreign processes on 8000, missing prerequisites                                                                                            |
| `start`             | starts only missing services (backend via podman compose, web dev on 3001), waits for readiness, records owned PIDs in `.claude/runtime/dev-env/state.json` |
| `status` / `health` | current port/HTTP state; `health` exits non-zero when not ready                                                                                             |
| `stop`              | stops only processes dev-env itself started (never foreign ones)                                                                                            |
| `cleanup`           | removes logs older than 7 days from `.claude/runtime/dev-env/logs`                                                                                          |

The script never resets data, never reads `.env` contents (it only checks that
`apps/backend/.env` exists), and never kills processes it did not start.

The suite expects the demo data the seed produces with both opt-in flags, and
`dev-env` does not seed, so before a session run:

```
podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml \
  run --rm backend python manage.py seed_demo_data --with-synthetic-school-data --with-synthetic-reviews
```

Without the second flag the review-form sweep in `touch-targets-fit-a-thumb`
has nothing to measure and says so; without the first the school panel is a
scaffold.

`playwright.config.ts` pins three workers, the measured ceiling of this stack
(QA-14): above it the dev backend answers in seconds and the specs that walk
several panel pages die on the 30 s test timeout rather than on an assertion,
so a higher count buys failures, not minutes. Below it the result is the same
as with one worker. Measure again before changing the number; the comment in
the config says what was measured.

The backend it starts runs its rate limits at a hundred times production
(`DJANGO_THROTTLE_RATE_MULTIPLIER` in `docker-compose.yml`, see
`docs/development/rate-limiting.md`), so repeated suite runs never spend a daily
budget such as the guest mock exam's, and no browser spec may assert a 429.

### Which server to point Playwright at

`dev-env start` brings up `next dev` on 3001. On the reference Windows machine
that server renders but **does not hydrate**, so anything driven by client state
(a form submit, a dialog, a filter) looks dead while the code is fine. Do not
read that as a product bug.

| Path                                                    | When                                                                                                                                                                                                |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node scripts/claude/web-e2e.mjs [spec] [--skip-build]` | Default for any real browser check. Builds the app, serves the production bundle on a free port and runs Playwright with `DRIVELY_WEB_URL` pointed at it. `--skip-build` reuses the previous build. |
| `dev-env start` + `pnpm exec playwright test`           | Only when the check does not depend on hydration, or on a machine where `next dev` hydrates.                                                                                                        |

`next start` is not a third option: it refuses the `output: standalone` bundle
this project produces, which is exactly why `web-e2e.mjs` exists.

### The sequence for an exploratory session

`web-e2e.mjs [spec]` is self-contained and needs nothing set up around it.
Driving the browser by hand through MCP does, because the server has to outlive
the command that started it and has to sit on the port `.mcp.json` and
Playwright's default `baseURL` already name:

1. `node scripts/claude/dev-env.mjs diagnose`, port conflicts and missing
   prerequisites.
2. `node scripts/claude/dev-env.mjs start --backend-only`, the backend through
   compose, leaving 3001 free for the production build.
3. `node scripts/claude/web-e2e.mjs --serve-only --port 3001`, the build served
   on that port. The server stays in the background and its PID is recorded in
   the `dev-env` state.
4. `node scripts/claude/dev-env.mjs health`, expect `HEALTH: OK`.
5. `node scripts/claude/dev-env.mjs stop` when the session ends, which also
   stops the server from step 3.

`dev-env start` without `--backend-only` brings up `next dev` instead, which on
the reference machine renders without hydrating (see above).

### Windows: a leftover QA server blocks every later build

`--serve-only` detaches its server on purpose, and that server runs from inside
the build output (`.next/standalone/apps/web`). On Windows it holds a handle on
the directory `next build` starts by removing, so once one is left behind, every
`pnpm nx build web` dies with `EBUSY: resource busy or locked, rmdir`. The
failure looks like a broken build and is a stale process; it cost four PRs in a
row their browser QA before anyone read the PID.

`web-e2e.mjs` now stops the server it owns before building, so the QA path heals
itself. A bare `pnpm nx build web` does not, if it reports `EBUSY`, run
`node scripts/claude/dev-env.mjs stop` and build again.

A port held by anything outside this repo's compose project is reported by
`dev-env start` as a conflict and never touched.

### Windows: port 8000 accepts and drops

Symptom: TCP to 8000 connects and the connection ends at once (or HTTP hangs),
while the container is healthy and `ss` inside the podman machine shows the
listener, so `dev-env start` times out on readiness.

Cause: after the podman machine restarts, `nftables` keeps the DNAT rules of
earlier containers, and the new container's rule is appended behind them, so
traffic goes to an address nothing listens on. To confirm:

1. a port of another project answers from the same shell in the machine, and
   8000 does not, which rules out the relay and port publishing;
2. `podman exec drively-backend-backend-1 python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/api/schema/').status)"`
   prints 200, so the app is alive;
3. `wsl -d podman-machine-default -e sh -c 'sudo -n nft -a list table ip nat'`
   shows a `dnat to` address on 8000 that differs from
   `podman inspect --format '{{.NetworkSettings.Networks}}' drively-backend-backend-1`.

Fix, inside the machine: `sudo nft delete rule ip nat <CHAIN> handle <N>` for
each rule that points at an address with no container behind it; rules of other
projects live in their own chains. `podman network reload --all` does not help,
because it touches only containers that still exist.

## Clean-setup startup (baseline times)

Real, machine-specific cold-start numbers measured 2026-07-17 on the reference
Windows dev machine (Windows 11, podman machine, warm images) from a
`pnpm install`ed tree, order-of-magnitude, not a guarantee (`L26-FND-03`).

| App     | Command                                                      | Cold time to ready                         | Notes                                                                                                                                                                                                                                    |
| ------- | ------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend | `podman compose … up -d` + `GET /api/schema/`                | ~28 s (3 s compose-up + ~25 s Django boot) | Measured on a side port while the stale DNAT rules above held 8000.                                                                                                                                                                      |
| Web     | `pnpm nx serve web` + `GET :3001/`                           | ~24 s                                      | Next.js dev "Ready" in <1 s; the number is Nx spin-up + first-request compile (first `GET /` ~5 s, then ~0.4 s).                                                                                                                         |
| Mobile  | `pnpm --dir apps/mobile exec expo export --platform android` | ~61 s                                      | Headless Metro bundle, not one of the mobile gates (those are in `apps/mobile/CLAUDE.md`), exit 0, 7.24 MB Hermes bundle. Native device/emulator UI is **not** available in-session and was not run; interactive `expo start` not timed. |

Backend + web are the `dev-env.mjs start` path; mobile is a separate Expo/Metro
toolchain that `dev-env.mjs` does not manage.

## Accessibility gate

```bash
pnpm nx a11y web
```

The one browser check with its own Nx target. It runs
`e2e/a11y-critical-routes.spec.ts` through `scripts/claude/web-e2e.mjs`, so it
builds and serves the production bundle itself rather than expecting a server to
be up. Use it as the gate; the suites below are what you reach for when
diagnosing a specific area.

Each of its routes is also asserted for a sound heading outline, exactly one h1
and no skipped level, before axe runs (QA-39). Axe files `heading-order` under
best-practice rather than WCAG, so the tag filter drops it, and an h1 that
regresses to an h3 would otherwise stop nothing. The collector lives in
`e2e/heading-outline.ts` and is shared with the spec below.

## Smoke suites

- `pnpm exec playwright test e2e/public-smoke.spec.ts`, the landing: console
  errors, failed requests, horizontal overflow at 390/768/1024/1440, critical
  axe violations. School search is switched off in the pilot and asserted gone
  by `e2e/pilot-scope.spec.ts`.
- `pnpm exec playwright test e2e/logged-in-smoke.spec.ts`, demo student login
  (`student@drively.com`, committed seed credentials) through `/logowanie` to
  `/strona-glowna`. Requires a seeded backend.
- `pnpm exec playwright test e2e/a11y-keyboard-semantics.spec.ts`, a11y
  regressions: skip link, `aria-invalid` on switches, scrollable-table
  focusability, the sidebar's close button, focus ring and unread counter, the
  landing's `aria-labelledby` targets, and the message log on the demo
  student's running course, which the seed gives a two-message thread so the
  log actually renders (QA-34). Calendar semantics belong to the accessibility
  gate above. Requires a seeded backend (student, instructor and owner demo
  accounts).
- `pnpm exec playwright test e2e/empty-states-name-the-real-cause.spec.ts`,
  an empty list blames the cause it has (QA-02): with no filter set, every
  panel list the office opens on the seed's fresh school (`owner-new@drively.com`, slug
  `warszawa-czysta-karta`, an owner and nothing else) show a "nothing here
  yet" state, and a search that matches nothing on the AUTOWERA owner's lists
  blames the filter. Requires a seeded backend.
- `pnpm exec playwright test e2e/document-export-leads-with-the-download.spec.ts`,
  the document export's download is the filled action and the full list is
  outlined; over the download limit the button stays, disabled, with its
  reason. The over-limit state is the seed's eleven courses closed two years
  ago (`demo_seed/background/archive.py`, one more than a download takes,
  pinned by a seed test), so `e2e/document-export-download.spec.ts` narrows
  its range to the last 120 days. Requires a seeded backend.
- `pnpm exec playwright test e2e/school-inbox-quick-assign.spec.ts`, the
  operations inbox offers a one-click assignment for a waiting student and a
  planning link for a course without a first lesson (L26-OPS-03). The second
  row is the seed's paperwork persona (instructor assigned, one cancelled
  lesson, nothing scheduled), pinned by a seed test so the spec does not go
  quiet when the seed changes (QA-34). Requires a seeded backend.
- `pnpm exec playwright test e2e/theme-contrast.spec.ts`, axe
  `color-contrast` regressions in the dark theme on the school owner dashboard
  and the public mock exam start page. `/logowanie` in both themes belongs to
  the accessibility gate above. Requires a seeded backend.
- `pnpm nx perf web` (or `pnpm exec playwright test
e2e/public-pages-performance-budget.spec.ts` against a served build), the
  public pages against the audit budget (QA-03): Largest Contentful Paint
  within 2.5 s and no task blocking the main thread longer than 200 ms, read
  from `PerformanceObserver` on the production bundle. Lab numbers on the
  reference machine, so they are optimistic; the spec exists to catch the
  pathological cases (a third-party map tile as the largest element, a
  full-size logo), not to model a slow phone. Run it alone: its tests run one
  at a time, but other files in a full-suite run still compete for the CPU and
  inflate the long tasks. Routes the pilot switched off answer 404 and are
  skipped, and get measured again when their flag returns.
- `pnpm exec playwright test e2e/list-scroll-returns-to-top.spec.ts`, the
  scroll reset after paging and after narrowing the search (QA-31), measured on
  the school's student list at 1440x600 as the demo owner. The panel scrolls
  the parent of `main`, the public shell `main` itself, and the spec finds the
  scroller with the same predicate the app uses (the app additionally falls
  back to the document). The public shell is not measured: both of its long
  lists sit behind flags switched off for the pilot. Requires a seeded backend.
- `pnpm exec playwright test e2e/heading-outline.spec.ts`, the three screens
  from the QA-09 audit that the accessibility gate does not reach: the students
  table at phone and desktop width (the outlines must match), the relations tab
  of the profile and the consent gate. The gate signs in as the seed's
  `reconsent@drively.com`, the one account that still owes an acceptance.
  Accepting the gate once makes that account current, so a QA click on
  "Akceptuję" consumes the fixture: reseed before rerunning. Requires a seeded
  backend.

Artifacts (traces, screenshots, HTML report) land in the gitignored
`.claude/runtime/playwright/`.

Three things a spec gets wrong once and then fails on every run:

- A request as a signed-in user goes through `fetchAsSignedIn` (`e2e/helpers.ts`),
  never `page.request`: the production build marks the session cookie Secure, and
  Playwright's own client does not send it over plain http, so the request
  arrives anonymous and lands on the login form.
- A dialog closed by a write waits with `PANEL_MUTATION_TIMEOUT`: three workers
  share one local backend, and a save takes longer than the default five seconds.
- A spec that changes demo data leaves it as it found it, or checks the state
  first: `seed_demo_data` does not undo everything (a school's theory grant, a
  WORD term), and the next run starts from the last one.

## MCP diagnostics

`node scripts/claude/diagnose-playwright-mcp.mjs` performs a real stdio
handshake and classifies failures: `no-config`, `no-dependency`, `no-browser`,
`stdio-error`, `start-error`, `no-tools`, `ok`, each with a remediation hint.

## Agent usage

Agents follow the `drively-browser-qa` skill; exploratory review is delegated to
the read-only `drively-browser-reviewer` subagent (Playwright MCP tools only,
local origins, demo accounts, artifacts in `.claude/runtime/playwright/`).
Playwright never verifies the native Expo mobile UI.
