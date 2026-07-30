# Drively monorepo

Nx + pnpm workspace for the Drively driving-school platform.

## Layout

- `apps/web` — Next.js 16 / React 19 / TypeScript frontend ([README](apps/web/README.md))
- `apps/backend` — Django 5.2 + DRF API, run with Podman Compose ([README](apps/backend/README.md))
- `apps/mobile` — Expo SDK 54 / React Native client, Expo Router + NativeWind

## Documentation

All project documentation lives in [`docs/`](docs/README.md); the app directories hold code only. Start points: [product direction](PRODUCT.md), [cross-platform design](DESIGN.md), [development docs](docs/development/), [feature behavior](docs/features/), [the launch queue](docs/backlog/launch-2026.md), [architecture decisions](docs/decisions/), [dependency major-upgrade plan](docs/major-upgrades.md), [Nx module boundaries](docs/nx-module-boundaries.md).

## Requirements

- Node.js >= 20.9 and pnpm 10 (`packageManager` is pinned in `package.json`)
- Podman with `podman compose` for the backend containers

## Common commands

```powershell
pnpm install

pnpm nx serve web        # frontend dev server (port 3001, fixed)
pnpm nx check web        # typecheck + lint + prettier
pnpm nx test web
pnpm nx build web
pnpm nx knip web         # unused files, exports, types and dependencies

pnpm nx serve backend    # podman compose up (API on port 8000)
pnpm nx check backend    # ruff + black + fast tests (SQLite, no db service)
pnpm nx test backend     # full pytest suite (PostgreSQL); see backend-django rule for the targeted lane

pnpm nx serve mobile     # expo start
pnpm nx check mobile     # typecheck + prettier
pnpm nx test mobile      # Jest
pnpm nx lint mobile      # ESLint; not part of check yet, see apps/mobile/eslint.config.js
pnpm nx knip mobile      # same as web; see apps/mobile/CLAUDE.md for the two silenced entries

pnpm nx affected -t check   # only projects affected by your changes
```

## Local environment

`node scripts/claude/dev-env.mjs diagnose` before blaming the config. It reports
port conflicts, tells you whether the thing answering on a port is actually this
project, and never touches a process it did not start. Full guide:
[browser QA](docs/development/browser-qa.md).

**Ports 3001 (web) and 8000 (backend) are fixed, not negotiable per run.** If
`serve web` dies with `EADDRINUSE: :::3001`, something else already holds the
port; another project's `next dev` is the usual answer, and `diagnose` will say
so rather than reporting the port as healthy. Find the owner with:

```powershell
Get-CimInstance Win32_Process -Filter "ProcessId = (Get-NetTCPConnection -LocalPort 3001 -State Listen).OwningProcess" | Select-Object ProcessId,CommandLine
```

Stop that server in its own terminal. Do not free the port by killing the PID
blind: on this machine the two ports are also used by container port forwards,
and `docs/development/browser-qa.md` documents a Windows quirk on 8000 that a
kill does not fix.

There is no GitHub CI. Local gates are authoritative: run `pnpm nx check` /
`pnpm nx test` for the affected apps and the `scripts/claude/*` validators before
opening a PR, and merge once those pass. (GitHub Actions were removed — they only
produced billing-blocked red runs that never gated anything.)

Backend containers reuse the pre-monorepo compose project name `drively-backend`, so existing local database volumes keep working.
