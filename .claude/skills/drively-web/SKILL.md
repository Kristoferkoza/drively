---
name: drively-web
description: Use when building or changing user-facing Drively web features in apps/web - Next.js routes, components, forms, data fetching, or panel views. Enforces the four UI states, responsive behavior, and real in-browser verification.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-scout)
---
# Drively web

1. Establish the source of truth: the API contract
   (`docs/development/api.md`, the Zod schemas in `apps/web/src`), the patterns
   in `docs/development/frontend-patterns.md`, and the existing similar routes
   under `apps/web/src/app`.
2. Data: server code goes through `INTERNAL_API_URL`; responses are validated
   with Zod at the feature boundary; mutations go through server actions.
3. Every new view or section implements four states: loading, empty, error,
   data. A missing permission gets its own message, not an empty screen.
4. UI text is Polish with full diacritics, using the terminology from
   `PRODUCT.md`.
5. Pure-logic tests live in `apps/web/tests/<domain>/` (`node:test`).
6. Gate: `pnpm nx check web` and `pnpm nx test web`, plus `pnpm nx build web`
   when routing, rendering or configuration changed.
7. A user-visible change needs verifying in a real browser through the
   `drively-browser-qa` skill (environment through
   `node scripts/claude/dev-env.mjs start`, smoke test with
   `pnpm exec playwright test`, exploration through Playwright MCP). A
   typecheck or a build is not evidence that the UI works.

Example input: "add a status filter to the school panel's student list".
Result: the filter component, the server action, the states, a test for
parsing the parameters, and a browser screenshot in the PR's verification
evidence.
