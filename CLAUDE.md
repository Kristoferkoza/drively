# Drively Claude Code guidance

## Repository map

Drively is an Nx 23 + pnpm 10 monorepo for a Polish driving-school platform.

| Path | Responsibility |
|---|---|
| `apps/web` | Next.js 16 / React 19 web product and school panel |
| `apps/mobile` | Expo SDK 54 / React Native mobile client |
| `apps/backend` | Django 5.2 / DRF REST API through Podman Compose |
| `docs/features` | user-visible feature behavior |
| `docs/development` | architecture, API, permissions, testing and workflows |
| `docs/backlog` | unimplemented or planned product work |

Read the nearest nested `CLAUDE.md` before changing an app. Do not load all documentation; use `docs/README.md` and open only relevant files.

## Sources of truth

1. Backend domain rules, permission enforcement and feature documentation define business behavior.
2. The existing web panel is the established product behavior and primary reference for mobile parity.
3. The REST API and validated schemas define the transport contract.
4. Mobile adapts the capability to native navigation and interaction; it does not copy desktop UI one-to-one.
5. Tests confirm behavior but do not override documented product intent when a regression has been encoded.

## Commands from repository root

```bash
pnpm nx serve web
pnpm nx check web
pnpm nx test web
pnpm nx build web

pnpm nx serve backend
pnpm nx check backend
pnpm nx test backend

pnpm nx serve mobile
pnpm nx check mobile
pnpm --dir apps/mobile test

pnpm nx affected -t check
pnpm nx affected -t test
```

Use Nx wrappers from the root unless a documented app-local command is required. `apps/backend` is not a pnpm package; its Nx targets execute Podman Compose.

## Working method

- Start with `drively-repo-orientation` for unfamiliar or cross-app work.
- Use a planner for cross-app, permission-sensitive, migration, payment, or multi-PR tasks.
- Keep changes coherent and reviewable; do not mix opportunistic refactors into a feature PR.
- Update relevant feature/development docs in the same change as behavior.
- Use Polish UI strings and product terminology; code identifiers remain conventional English.
- Never assume an external library API is current: use pinned project versions and official documentation.

## Mandatory routing

- API/serializer/schema/status/permission change: `drively-api-contract`.
- School-scoped data or role behavior: `drively-school-permissions`.
- Web-to-mobile feature work: `drively-mobile-parity`.
- Mobile animation or gesture: `drively-mobile-animation`.
- Bug/regression/flaky behavior: `drively-debug-investigate` before editing.
- Before completion: `drively-test-and-verify`.
- Before publishing a stack: `drively-stacked-pr`.
- High-risk or broad PR: `drively-pr-review`.
- Autonomous work: launch the `drively-night` agent and invoke `drively-night-session`.

## Git and release safety

Claude may never:
- merge or land a PR;
- push to `main` or `master`;
- force-push, rebase, pull, cherry-pick, amend, or rewrite history;
- bypass branch protection;
- deploy, submit/update Expo/EAS, publish packages/images, or create releases;
- destroy databases, volumes, seed data, or uncommitted work.

Under N3, autonomous sessions may create commits, push only `claude/*`, and create/update PR metadata. A human performs every merge.

## Secrets and data

- Never read or write real `.env*`, private keys, credential files, cookies, browser profiles or production data.
- Read `.env.example`/`.env.template` and documentation instead.
- Do not place secrets in prompts, logs, PRs, tests, fixtures or generated reports.
- Dependency installation, migrations and seed execution require explicit interactive approval and are unavailable in night mode.

## Agent discipline

- Subagents are read-only unless an isolated, explicitly approved editing task is defined.
- Do not let multiple agents edit the same area concurrently.
- The main agent integrates findings and owns all Git operations.
- Use Haiku for scouting, Fable/Opus for architecture and difficult decisions, Sonnet for implementation and review.
