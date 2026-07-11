---
name: drively-test-and-verify
description: Use before declaring any Drively change complete. Selects targeted and final Nx, Jest, Playwright, Expo, Django, type, lint, format, build, and contract checks based on the actual changed scope.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively test and verify

1. Inspect the changed files and identify affected projects.
2. Run the smallest relevant test/check early.
3. Add or update tests for changed behavior; never weaken a test to fit a regression.
4. Run the final required lane for every affected app.
5. Report commands, outcomes, skipped checks, and why they were skipped.

## Command matrix

Web:
- `pnpm nx check web`
- `pnpm nx test web`
- `pnpm nx build web` for routing, rendering, config, dependency or production-sensitive changes
- Playwright for user flows, visual/interaction regressions and accessibility

Mobile:
- `pnpm nx check mobile`
- `pnpm --dir apps/mobile test` when Jest coverage is relevant (the Nx project currently has no `test` target)
- verify on the relevant Expo Go/device/emulator for navigation, gestures, keyboard, safe areas and animations

Backend:
- `pnpm nx check backend` for the fast lane
- targeted pytest while iterating
- `pnpm nx test backend` before merge for backend changes requiring the PostgreSQL lane

Cross-app:
- run each affected app's lane; `nx affected` is a supplement, not a substitute when the base is uncertain.
- API changes require contract and permission tests plus consumer validation.

Never claim a check passed unless its output was observed in the current checkout.
