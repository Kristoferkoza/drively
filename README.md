# Drively monorepo

Nx + pnpm workspace for the Drively driving-school platform.

## Layout

- `apps/web`: Next.js 16 / React 19 / TypeScript frontend ([CLAUDE.md](apps/web/CLAUDE.md))
- `apps/backend`: Django 5.2 + DRF API, run with Podman Compose ([README](apps/backend/README.md))
- `apps/mobile`: Expo SDK 54 / React Native client, Expo Router + NativeWind

## Documentation

All project documentation lives in [`docs/`](docs/README.md); the app directories hold code only. Start points: [product direction](PRODUCT.md), [cross-platform design](DESIGN.md), [development docs](docs/development/), [feature behavior](docs/features/), [the task list](docs/backlog/zadania.md), [architecture decisions](docs/decisions/), [dependency major-upgrade plan](docs/major-upgrades.md), [Nx module boundaries](docs/nx-module-boundaries.md).

## Requirements

- Node.js 24 (`.node-version`) and pnpm 10 (`packageManager` is pinned in `package.json`)
- Podman with `podman compose` for the backend containers

## Common commands

```powershell
pnpm install

pnpm nx serve web        # frontend dev server (port 3001, fixed)
pnpm nx check web        # typecheck + lint + prettier
pnpm nx test web
pnpm nx coverage web     # the same suite with a coverage report, no threshold
pnpm nx build web
pnpm nx knip web         # unused files, exports, types and dependencies

pnpm nx serve backend    # podman compose up (API on port 8000) + the LAN bridge
pnpm nx check backend    # ruff + black + mypy + migration drift + fast tests (SQLite, no db service); this is the backend gate
pnpm nx test:fast backend  # the SQLite lane on its own
pnpm nx test backend     # full pytest suite (PostgreSQL); drively-test-and-verify has the targeted lane
pnpm nx run backend:migrations:check  # migration drift on its own; `check` already runs it
pnpm nx typecheck backend  # mypy with the Django and DRF plugins on its own; `check` already runs it

pnpm --dir apps/mobile start   # expo start; use this one to get the QR code
pnpm nx serve mobile     # same server, but no QR code (see Local environment)
pnpm nx check mobile     # typecheck + ESLint + prettier
pnpm nx test mobile      # Jest
pnpm nx coverage mobile  # Jest with a coverage summary, no threshold
pnpm nx lint mobile      # ESLint on its own; `check` already runs it
pnpm nx knip mobile      # same as web; see apps/mobile/CLAUDE.md for the three silenced entries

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
and `docs/development/browser-qa.md` documents the stale podman DNAT rules on
8000 that a kill does not fix.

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

### Reaching the backend from a phone

Nothing to configure, and nothing to redo when you change network. The app takes
the API host from the address it downloaded its bundle from, so a new Wi-Fi means
a new Metro host and the API follows it. `DJANGO_ALLOWED_HOSTS` is `*` while
`DEBUG` is on, so a new address needs no entry either.

Two things make that work, and both start on their own:

- `pnpm nx serve backend` also runs `scripts/claude/lan-proxy.mjs`. Docker
  Desktop's `wslrelay` publishes port 8000 on `127.0.0.1` only, and neither
  `0.0.0.0:8000:8000` in compose nor `daemon.json` changes it, so the bridge
  takes the same port on every interface. Windows serves loopback from the more
  specific socket, so nothing that already worked changes. Where the runtime
  publishes correctly the bind fails with `EADDRINUSE` and the bridge exits 0.
- `pnpm --dir apps/mobile start` gives the phone a QR code (see above).

Pin an address by hand only for a case the derivation cannot see: a tunnel, a
staging host, or the Android emulator, which reaches this machine through
`10.0.2.2` rather than a LAN address. `EXPO_PUBLIC_API_URL` and
`EXPO_PUBLIC_WEB_URL` still win when set.

There is no GitHub CI. Local gates are authoritative: run `pnpm nx check` /
`pnpm nx test` for the affected apps and the `scripts/claude/*` validators before
opening a PR, and merge once those pass. (GitHub Actions were removed, they only
produced billing-blocked red runs that never gated anything.)

Backend containers reuse the pre-monorepo compose project name `drively-backend`, so existing local database volumes keep working.
