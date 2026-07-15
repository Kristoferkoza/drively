# Browser QA

How Drively verifies user-visible web changes in a real browser. The toolchain
decision (Playwright Test vs CLI vs MCP) is documented in
`docs/decisions/2026-07-15-playwright-toolchain.md`.

## One-time setup (human)

1. `pnpm install` — restores the pinned `@playwright/test`, `@playwright/mcp`,
   and `@axe-core/playwright` from the lockfile.
2. `pnpm exec playwright install chromium` — installs the stable Chromium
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

| Command | Effect |
|---|---|
| `diagnose` | port conflicts, foreign processes on 8000, missing prerequisites |
| `start` | starts only missing services (backend via podman compose, web dev on 3001), waits for readiness, records owned PIDs in `.claude/runtime/dev-env/state.json` |
| `status` / `health` | current port/HTTP state; `health` exits non-zero when not ready |
| `stop` | stops only processes dev-env itself started (never foreign ones) |
| `cleanup` | removes logs older than 7 days from `.claude/runtime/dev-env/logs` |

The script never resets data, never reads `.env` contents (it only checks that
`apps/backend/.env` exists), and never kills processes it did not start.

Known Windows quirk: an exited `drively-backend-backend-1` container can leave a
stale podman-machine port forward on 8000 (TCP connects, HTTP hangs).
`dev-env start` reclaims it via `compose up`; a port held by anything outside
this repo's compose project is reported as a conflict and never touched.

## Smoke suites

- `pnpm exec playwright test e2e/public-smoke.spec.ts` — landing and school
  search: console errors, failed requests, horizontal overflow at 390/768/1440,
  critical axe violations.
- `pnpm exec playwright test e2e/logged-in-smoke.spec.ts` — demo student login
  (`student@drively.com`, committed seed credentials) through `/logowanie` to
  `/strona-glowna`. Requires a seeded backend.

Artifacts (traces, screenshots, HTML report) land in the gitignored
`.claude/runtime/playwright/`.

## MCP diagnostics

`node scripts/claude/diagnose-playwright-mcp.mjs` performs a real stdio
handshake and classifies failures: `no-config`, `no-dependency`, `no-browser`,
`stdio-error`, `start-error`, `no-tools`, `ok` — each with a remediation hint.

## Agent usage

Agents follow the `drively-browser-qa` skill; exploratory review is delegated to
the read-only `drively-browser-reviewer` subagent (Playwright MCP tools only,
local origins, demo accounts, artifacts in `.claude/runtime/playwright/`).
Playwright never verifies the native Expo mobile UI.
