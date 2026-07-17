# Drively Claude Code guidance

## Repository map

Drively is an Nx 23 + pnpm 10 monorepo for a Polish driving-school platform.

| Path | Responsibility |
|---|---|
| `apps/web` | Next.js 16 / React 19 web product and school panel |
| `apps/mobile` | Expo SDK 54 / React Native mobile client |
| `apps/backend` | Django 5.2 / DRF REST API through Podman Compose |
| `PRODUCT.md` | product direction, users, scope and launch gates |
| `DESIGN.md` | cross-platform UX/UI principles and audit process |
| `docs/features` | user-visible feature behavior |
| `docs/development` | architecture, API, permissions, testing and workflows |
| `docs/backlog/launch-2026.md` | the only active implementation queue, and the only status legend |
| `docs/backlog` | supporting specifications: one folder per module, one flat file per refactor |

Before selecting or planning product work, read `PRODUCT.md`, `DESIGN.md`, and
the target item in `docs/backlog/launch-2026.md`. Then read the nearest nested
`CLAUDE.md` before changing an app. Do not load all documentation; open only the
file named in the item's `Spec` column.

A queue row carries its own gates: `N3` says whether an agent may start without a
human, `Depends-on` lists full IDs, `Slice` gives the exact slice count, and
`Dowód` holds merged SHAs — never a branch name. `Dowód` never carries a
dependency: a cell naming a precondition is not evidence of progress.

## Sources of truth

1. `PRODUCT.md` defines product outcomes, scope and explicit non-goals.
2. `DESIGN.md` defines the intended experience and cross-platform UI quality.
3. `docs/backlog/launch-2026.md` is the only source for implementation order.
4. Backend domain rules, permission enforcement and feature documentation define business behavior.
5. The existing web panel is a reference for established behavior, not a
   requirement to copy every route to mobile.
6. The REST API and validated schemas define the transport contract.
7. Mobile adapts the capability to native navigation and interaction; launch
   parity means the same user outcome for high-frequency work, not identical UI.
8. Tests confirm behavior but do not override documented product intent when a regression has been encoded.

Detailed files in `docs/backlog` may expand acceptance criteria. They never
override the priority or sequence in `launch-2026.md`. If sources conflict, stop,
surface the conflict, and update the approved source of truth before coding.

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
- Work only on the first unblocked canonical backlog ID assigned for the session;
  do not pick the next task from a detailed or historical roadmap.
- Use a planner for cross-app, permission-sensitive, migration, payment, or multi-PR tasks.
- Keep changes coherent and reviewable; do not mix opportunistic refactors into a feature PR.
- Update relevant feature/development docs in the same change as behavior.
- Use Polish UI strings and product terminology; code identifiers remain conventional English.
  See `docs/development/language-convention.md` for the full PL/EN rule set.
- Never assume an external library API is current: use pinned project versions and official documentation.

Path-scoped constraints live in `.claude/rules/*.md` and load automatically when
matching files are touched; do not restate them here or in skills.

## Mandatory routing

- API/serializer/schema/status/permission change: `drively-api-contract`.
- Backend implementation change in `apps/backend`: `drively-backend`.
- Django model or migration change: `drively-migrations`.
- User-facing web change in `apps/web`: `drively-web`.
- Failing or flaky test batch during verification: `drively-test-triage`.
- School-scoped data or role behavior: `drively-school-permissions`.
- Web-to-mobile feature work: `drively-mobile-parity`.
- Mobile animation or gesture: `drively-mobile-animation`.
- Bug/regression/flaky behavior: `drively-debug-investigate` before editing.
- Selecting or starting a backlog task: `drively-task-intake`.
- User-visible web change before completion: `drively-browser-qa`.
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
- Use Sonnet for scouting, implementation, and ordinary review; use Fable/Opus for
  architecture, security, and difficult decisions. Do not reduce model quality to
  save context.
- One autonomous night run targets at most 20 sequential stacked PRs. The outer
  runner starts a fresh coordinator context for each complete backlog item. Before
  starting an item, reserve enough run and review-queue capacity for every slice;
  never voluntarily stop after an intermediate slice such as `1/3`. A user stop,
  safety failure, or genuine blocker may still interrupt it.
- Every PR and its code-review scope must stay within 400 changed non-generated
  lines, including direct tests and documentation. Split before review when the
  mechanical budget check exceeds the ceiling. A pure rename gets 800 via
  `node scripts/claude/check-pr-budget.mjs --rename-only`, because the gate
  counts added + deleted and a substitution pays twice for every line it touches.
  The flag is not a label: it is refused unless the diff is net-zero, so it
  cannot cover a PR that adds or removes code.
- Do not add a `Co-Authored-By` trailer or other AI authorship attribution to
  commits or PRs. Write commit messages in English and PR descriptions with
  their narrative headings in Polish — `git log` is English, GitHub is Polish
  (`docs/development/language-convention.md`). Keep only required
  machine-readable metadata keys and values unchanged.
