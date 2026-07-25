---
name: drively-test-and-verify
description: Verify the changed Drively slice with the smallest targeted check and the required app lane, including backend worktrees.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively test and verify

1. Inspect only the changed files and identify affected projects.
2. Run the smallest relevant test immediately after the first behavior is implemented.
3. Add/update direct tests; never weaken a test to fit a regression.
4. Run the required final lane for each affected app.
5. Report exact commands and observed outcomes. Never claim an unobserved pass.

## Command matrix

Web:
- `pnpm nx check web`
- `pnpm nx test web`
- `pnpm nx build web` for routing, rendering, configuration, dependency, or production-sensitive changes

Mobile:
- `pnpm nx check mobile`
- `pnpm --dir apps/mobile test` when Jest coverage is relevant

Backend in the main checkout:
- `pnpm nx check backend`
- targeted pytest while iterating
- When the PostgreSQL lane is required: the full `pnpm nx test backend` suite
  cannot finish in this environment — long processes are killed at ~10 min and
  the foreground caps there too. Run the touched area directly as a single
  container: `podman compose run --rm backend pytest tests/<area> [-p no:cacheprovider]`
  (no `--no-deps` = PostgreSQL; `--ds=config.test_settings` = fast SQLite), and
  confirm the change's blast radius with a `git grep` for importers of the
  changed code. If the only consumer is an endpoint covered by a passing test
  file, the full suite adds nothing. See the `backend-django` rule.

Backend in an isolated worktree:
- Windows fast lane: `& scripts/claude/backend-worktree-check.ps1 test-fast [pytest paths/args]`
- Unix fast lane: `bash scripts/claude/backend-worktree-check.sh test-fast [pytest paths/args]`
- final fast check: use lane `check`
- use lane `test` only when PostgreSQL behavior is relevant

The wrapper reads Compose configuration and the ignored `.env` from the main checkout but bind-mounts backend code from the current worktree. The agent must never read the `.env` file itself.
Tests may invoke `seed_demo_data` internally against pytest's isolated test
database. That remains a test and is permitted through the wrapper; never invoke
the management command itself outside an approved interactive session.

Cross-app:
- run every affected app lane;
- API changes require contract and permission tests plus consumer validation.

If verification is blocked only by unavailable container infrastructure, preserve
the work in a commit and open a draft PR with `Backlog-status: blocked` and
`Verification: blocked`. Never combine `Backlog-status: complete` with blocked or
failed verification. A failing assertion, lint error, or type error is not
infrastructure failure and must be fixed.
