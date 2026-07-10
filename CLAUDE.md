# CLAUDE.md

Guidance for Claude Code when working in the Drively monorepo. This root file
covers cross-cutting structure and commands; each app has its own `CLAUDE.md`
with app-specific detail, loaded automatically when you work inside that app.

## What this is

Nx + pnpm monorepo for Drively, a Polish driving-school management platform.

| Path | What |
|------|------|
| `apps/web` | Next.js 16 / React 19 / TypeScript frontend (see `apps/web/CLAUDE.md`) |
| `apps/backend` | Django 5.2 + DRF API, run via Podman Compose (see `apps/backend/CLAUDE.md`) |
| `apps/mobile` | Expo (SDK 54) + Expo Router React Native app (see `apps/mobile/CLAUDE.md`) |
| `libs/` | Reserved for future shared libraries |
| `docs/` | All project documentation (`docs/features`, `docs/development`, `docs/decisions`) |

## Commands (Nx wrappers, from the repo root)

```bash
pnpm install

pnpm nx serve web        # frontend dev server (port 3001)
pnpm nx check web        # typecheck + lint (eslint 10) + prettier
pnpm nx test web
pnpm nx build web

pnpm nx serve backend    # podman compose up (API on port 8000)
pnpm nx check backend    # ruff + black + fast tests (SQLite, no db service)
pnpm nx test backend     # full pytest suite (PostgreSQL) - run before merge

pnpm nx serve mobile     # Expo dev server (scan the QR with Expo Go)
pnpm nx check mobile     # typecheck + prettier

pnpm nx affected -t check   # only projects affected by your changes
```

App-local scripts (`pnpm dev`, `pnpm build`, `pnpm lint`, ...) also work from
inside each app; the Nx targets wrap them.

## Toolchain

- pnpm 10.11.1 (pinned via `packageManager`), Nx 23, Node >= 20.9.
- `apps/backend` is NOT a JS package (excluded from the pnpm workspace); all its
  commands run inside Podman Compose.

## Conventions

- **Documentation lives in `docs/`**, not in the app directories - `docs/features`
  (user-facing feature docs, one file per feature, Polish), `docs/development`
  (developer guides: architecture, api, testing, patterns), `docs/decisions`
  (ADRs). The product backlog lives in `docs/backlog` (real-school seed data in
  `docs/backlog/seed-data`). Update docs in the same change as the behavior they
  describe.
- Polish comments and UI strings are normal throughout (Polish-market product).
- Conventional Commits.
- App-specific architecture, conventions, and commands live in
  `apps/web/CLAUDE.md`, `apps/backend/CLAUDE.md`, and `apps/mobile/CLAUDE.md`.
```
