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

pnpm nx serve web        # frontend dev server (port 3001)
pnpm nx check web        # typecheck + lint + prettier
pnpm nx test web
pnpm nx build web

pnpm nx serve backend    # podman compose up (API on port 8000)
pnpm nx check backend    # ruff + black + fast tests (SQLite, no db service)
pnpm nx test backend     # full pytest suite (PostgreSQL); see backend-django rule for the targeted lane

pnpm nx serve mobile     # expo start
pnpm nx check mobile     # typecheck + prettier
pnpm nx test mobile      # Jest
pnpm nx lint mobile      # ESLint; not part of check yet, see apps/mobile/eslint.config.js

pnpm nx affected -t check   # only projects affected by your changes
```

There is no GitHub CI. Local gates are authoritative: run `pnpm nx check` /
`pnpm nx test` for the affected apps and the `scripts/claude/*` validators before
opening a PR, and merge once those pass. (GitHub Actions were removed — they only
produced billing-blocked red runs that never gated anything.)

Backend containers reuse the pre-monorepo compose project name `drively-backend`, so existing local database volumes keep working.
