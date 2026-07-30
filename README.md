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

pnpm --dir apps/mobile start   # expo start; use this one to get the QR code
pnpm nx serve mobile     # same server, but no QR code (see Local environment)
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

**Start the mobile dev server with `pnpm --dir apps/mobile start`, not through
Nx, whenever you want to open the app on a phone.** Expo only renders the QR code
and the key menu when `process.stdout.isTTY` is true. Nx runs a target through a
pseudo-terminal when the platform supports one, and `PseudoTerminal.isSupported()`
is falsy here, so the target's output is piped and Expo drops to its headless
branch: it prints `Waiting on http://localhost:8081` and nothing to scan. The Nx
target is still the right one for CI-shaped, non-interactive use.

The project has no `expo-dev-client`, so that QR code targets Expo Go directly;
there is no launch target to switch. If the phone cannot reach the server after
scanning, the next thing to check is the Windows firewall on port 8081, not the
Expo config.

### Reaching the backend from a physical phone

Metro is reachable from a phone because Node binds `::`. The backend often is
not: Docker Desktop's `wslrelay` publishes port 8000 on `127.0.0.1` only, and
neither `0.0.0.0:8000:8000` in compose nor a `daemon.json` setting changes that,
so every LAN address answers nothing. Verified on the reference machine with
`Get-NetTCPConnection -LocalPort 8000`, which reports `LocalAddress 127.0.0.1`.

Bridge it with the same kind of listener Metro uses:

```powershell
node scripts/claude/lan-proxy.mjs        # binds *:8010, forwards to 127.0.0.1:8000
```

Then point the device at `http://<LAN-IP>:8010` (`EXPO_PUBLIC_API_URL` in
`apps/mobile/.env.local`) and add that same address to `DJANGO_ALLOWED_HOSTS` in
`apps/backend/.env`. Without the second step Django answers `400 DisallowedHost`
and the app reports that it could not connect, which is true but points at the
wrong layer.

An Android emulator needs none of this: it reaches the host through the
`10.0.2.2` alias, so `http://10.0.2.2:8000` works with only the
`DJANGO_ALLOWED_HOSTS` entry.

There is no GitHub CI. Local gates are authoritative: run `pnpm nx check` /
`pnpm nx test` for the affected apps and the `scripts/claude/*` validators before
opening a PR, and merge once those pass. (GitHub Actions were removed — they only
produced billing-blocked red runs that never gated anything.)

Backend containers reuse the pre-monorepo compose project name `drively-backend`, so existing local database volumes keep working.
