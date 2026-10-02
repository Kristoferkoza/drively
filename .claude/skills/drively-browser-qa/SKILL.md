---
name: drively-browser-qa
description: Use after any user-visible web change to verify it in a real browser - starting the local environment, choosing between Playwright Test, CLI, and MCP, checking viewports, console, network, states, and accessibility, and reporting evidence to the PR.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-browser-reviewer)
---
# Drively browser QA

## Environment

The startup sequence lives in one place: `docs/development/browser-qa.md`,
section "The sequence for an exploratory session". Follow it from there rather
than from memory: the two copies had already drifted apart once.

One thing worth repeating here, because without it the diagnosis goes wrong:
**the dev server on the reference machine renders but does not hydrate.** The
page appears and a click does nothing. That is not a product bug.

**An empty database is prepared, not a stop.** The sign-in fails with a 401 on
`auth/token/` and the database holds no users. In the running container
(`podman exec drively-backend-backend-1 python manage.py …`; `compose run`
would stop the backend service): `migrate` first, since a database behind the
code fails the seed on a missing column, then `import_theory_questions
.local-import/katalog.xlsx --release-version <YYYY-MM>` (the catalog's release),
then `seed_demo_data --with-synthetic-school-data --with-synthetic-reviews`. All
three are allowed on the local database (`.claude/rules/security.md`).

## Choosing the tool

- **Playwright Test** (`node scripts/claude/web-e2e.mjs [spec…]`): deterministic
  regression, specs in `e2e/` (the public smoke test, the signed-in demo student
  flow). Always run it for a web change. Without `--serve-only` the script
  builds, serves on a free port, runs Playwright and cleans up after itself;
  `pnpm exec playwright test` on its own makes sense only when a server is
  already up on 3001.
- **Playwright MCP** (the `playwright` server from `.mcp.json`): exploring the
  changed routes with state kept between steps, accessibility snapshots, the
  console, requests, viewport changes, diagnosing an interaction. Delegate to
  `drively-browser-reviewer`.
- The reasoning behind the choice:
  `docs/decisions/2026-07-15-playwright-toolchain.md`.

## A surface behind a feature flag needs its own build

Next bakes `NEXT_PUBLIC_*` into the bundle, so a route the pilot switched off
answers 404 no matter what the environment says at run time: setting the
variable on a finished build changes nothing, and neither does setting it on the
server process. `node scripts/claude/web-e2e.mjs --marketplace [spec…]`
rebuilds with the sales surface on, which is the only way to look at the
checkout, the school search or a public school profile; `--driver-zone` does
the same for the driver zone, and `--serve-only` with either flag keeps that
build up for Playwright MCP. Which prefixes the pilot switches off is
`DISABLED_PREFIXES` in `e2e/pilot-scope.spec.ts`: a 404 on one of them in the
default build is the pilot, not the change.

That lane is deliberately not the default one, because `e2e/pilot-scope.spec.ts`
asserts those routes answer 404. A spec written for it therefore skips itself
when it sees the 404 rather than failing, the same way the public performance
budget skips a switched-off route.

## What to check on a changed route

Pick the viewports from the change (at minimum around 390 px and around
1440 px; the full representative list is 360/390/768/1280/1440/1920). Look for:
a white screen, hydration and console errors, 4xx/5xx requests, a loading state
that never ends, a missing empty or error state, horizontal overflow, truncated
text, controls outside the viewport, focus and keyboard handling, and accessible
names on controls.

The canonical flows (`PRODUCT.md`, `DESIGN.md`) are: public (city, results,
school profile, offer), student („Co teraz?" after signing in), instructor (the
day and one lesson), office and owner (the case inbox, the student card, the
dashboard). The Polish label above is quoted from the product and stays as it
is. Use only the demo accounts from the seed (`.claude/rules/demo-data.md`).

## Artefacts and reporting

- Artefacts (screenshots, traces, snapshots, logs) go to the gitignored
  `.claude/runtime/playwright/` and nowhere else. Never commit them.
- On a failure, record: the screenshot, the accessibility snapshot, the console
  and request logs, the viewport, the user role, the route, and the steps to
  reproduce.
- The PR's `## Dowody weryfikacji` section (that heading is Polish because
  `check-pr-content.mjs` requires it) carries: the commands you ran, the routes
  and viewports, the result with test counts, and the artefact path.
- Tell an existing baseline (a known lower-impact axe violation, say) apart from
  a regression this PR introduced. Only regressions and critical violations
  block.
- Playwright does not verify the native mobile UI (Expo). Jest and a manual pass
  do that. Never report browser QA as mobile evidence.
