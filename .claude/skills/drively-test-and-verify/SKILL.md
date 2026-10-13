---
name: drively-test-and-verify
description: Use before saying any Drively change works, before the commit that ends a slice, and before opening or merging a PR. Runs every gate required-checks.mjs maps the diff to, smallest test first, exit codes read from log files, including the backend worktree lanes.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively test and verify

1. Inspect only the changed files and identify affected projects.
2. Run the smallest relevant test immediately after the first behavior is implemented.
3. Add/update direct tests; never weaken a test to fit a regression.
4. Run every gate the diff needs, in one command, after merging `origin/main`:
   `node scripts/claude/required-checks.mjs --base origin/main --run`. It exits
   non-zero on any failure and prints `MANUAL` for the steps it cannot run
   itself (the backend lanes below, browser QA), which are still yours to run.
   It maps `git diff origin/main...HEAD`, commits only, so a change made through
   Bash (`sed`, a formatter) and not yet committed gets no gate: commit first.
5. Report exact commands and observed outcomes. Never claim an unobserved pass.
   A gate that was already red on `main` is reported as such, with the evidence
   (the same command on `origin/main`), not silently skipped.

## Read the exit code, and read it from the command itself

`pnpm nx run web:check 2>&1 | tail -25` **always exits 0**, because the exit
code of a pipeline is `tail`'s. So does the completion notification of a
background task running that pipeline, which reports the shell's status and
inherits the same lie. A gate read that way once put a red `main` in place for
two slices before anybody noticed.

Redirect, then read the status, then look at the file:

```bash
pnpm nx run web:check > "$TEMP/web-check.log" 2>&1; echo "EXIT=$?"
tail -5 "$TEMP/web-check.log"
```

`tail` on a pipe costs twice over: it hides the status and keeps only the last
failure of however many there were.

## Command matrix

Web:
- `pnpm nx check web`
- `pnpm nx test web`
- `pnpm nx build web` for routing, rendering, configuration, dependency, or production-sensitive changes

Mobile:
- `pnpm nx check mobile`
- `pnpm --dir apps/mobile test` when Jest coverage is relevant

Backend in the main checkout:
- The whole suite runs once per slice. When the full PostgreSQL lane runs
  (below), precede it with the static half only,
  `pnpm nx run-many -p backend -t lint,format:check,typecheck,migrations:check`
  (in the running container: `ruff check . && black --check . && mypy apps config
  && python manage.py makemigrations --check --dry-run --settings=config.test_settings`).
  `pnpm nx check backend` adds the whole suite on SQLite, which the full lane
  repeats, at 8 to 10 minutes a turn; take it only when the full lane is skipped.
  A cache hit prints `Successfully ran target` with no pytest summary, so a
  missing `NNN passed` line means the tests did not run: repeat with `--skip-nx-cache`
- a PostgreSQL run killed midway leaves connections on the `test_*` databases,
  and the next run fails in bulk in unrelated areas. Clear them first:
  `podman exec drively-backend-db-1 psql -U drively -d drively -tc "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname LIKE 'test%' AND pid <> pg_backend_pid();"`
- targeted pytest while iterating
- While iterating, run the touched area directly as a single container:
  `podman compose run --rm backend pytest tests/<area> -n 0 [-p no:cacheprovider]`
  (no `--no-deps` = PostgreSQL; `--ds=config.test_settings` = fast SQLite).
- The full PostgreSQL lane takes about 10 to 11 minutes and **does finish**, in
  the background with its output redirected to a file:
  `podman compose run --rm backend pytest -q -p no:cacheprovider > "$TEMP/pytest.log" 2>&1; echo "EXIT=$?" >> "$TEMP/pytest.log"`.
  The foreground cap is 10 minutes, which is why it goes to the background, not
  because the suite cannot complete. Two PostgreSQL runs at once collide on the
  per-worker database names, so start the second only after the first ends.
- Wait for that run inside the turn, never by ending the response:
  `until grep -q "EXIT=" "$TEMP/pytest.log"; do sleep 10; done` in the
  foreground, repeated if it hits the cap. Under `/loop` an idle session takes
  the next loop prompt, and it lands on your branch in the middle of the slice.
- `compose run` leaves the `backend` service stopped, and a web build after it
  fails prerendering with `ECONNREFUSED 127.0.0.1:8000`: run
  `node scripts/claude/dev-env.mjs start --backend-only` before a build or e2e.
  `dev-env stop` stops backend containers it did not start, too.
- Skipping the full lane is a judgement, not a default: confirm the blast radius
  with a `git grep` for importers of the changed code, and say in the pull
  request which suite stood in for it. Authorization, queries and migrations
  always take the full lane. See the `backend-django` rule.

Backend in an isolated worktree:
- Windows fast lane: `& scripts/claude/backend-worktree-check.ps1 test-fast [pytest paths/args]`
- Unix fast lane: `bash scripts/claude/backend-worktree-check.sh test-fast [pytest paths/args]`
- final fast check: use lane `check`
- use lane `test` only when PostgreSQL behavior is relevant

The wrapper reads Compose configuration and the ignored `.env` from the main checkout but bind-mounts backend code from the current worktree. The agent must never read the `.env` file itself.
Tests may invoke `seed_demo_data` internally against pytest's isolated test
database through the wrapper. Running the command itself is allowed against the
local development database only (`.claude/rules/security.md`); its flags are in
`.claude/rules/demo-data.md`.

Cross-app:
- run every affected app lane;
- API changes require contract and permission tests plus consumer validation.

If verification is blocked only by unavailable container infrastructure, preserve
the work in a commit and open a draft PR with `Backlog-status: blocked`,
`Verification: blocked` and its row set `🟡`, which lets the loop go on past
it (`open-slice-prs.mjs`). Never combine `Backlog-status: complete` with blocked or
failed verification. A failing assertion, lint error, or type error is not
infrastructure failure and must be fixed.
