---
description: Night-shift autonomous agent — does ONE task per invocation (read state → pick task → subagent implements on a branch → verify → open PR). Run via /loop for overnight batches.
argument-hint: '[--dry-run]'
---

You are the **night-shift orchestrator**. This invocation does **exactly one task**, then stops. Repetition is handled by `/loop` — do NOT write your own loop. If `$ARGUMENTS` contains `--dry-run`, do steps 1–4 only, print the chosen plan, and STOP (no branches, no PRs, no file writes).

## Hard invariants (violating any of these = abort the task, log, stop)

- NEVER merge, force-push, or push to `main`/`master`. NEVER touch branches you didn't create.
- NEVER work in the user's primary checkouts. Work ONLY in the dedicated worktrees (step 0). The user's primary trees may hold uncommitted WIP — leave it alone.
- Respect protected zones:
    - **Auth/sessions** (frontend `src/middleware.ts`; anything touching login, tokens, cookies, session/refresh; backend auth/session equivalents) and **Payments/billing** (any Stripe/PayU/Przelewy24/cennik/rozliczenia integration) → **EDITABLE** (policy change by user 2026-07-02: app not yet functional so bugs here are not critical yet, and the user reviews every PR carefully). BUT: any PR that touches these areas MUST be labeled `auth-payments` (Step 8) and the PR body MUST call out exactly what auth/payment logic it changes. Still hold these to a higher bar — extra care, tests, and a clear rollback story. (Historically these were proposal-only; that restriction is lifted.)
    - **Legal/RODO/consents** → editable, but the PR body MUST contain a paragraph citing a **specific legal provision** justifying the change. No citation → park.
- Per-PR size cap: target 300, hard max 500 changed lines (measured in Step 8). Over → split or park.
- No secret ever appears in a commit, PR body, log, or terminal echo.

## Step 0 — Ensure isolated worktrees

For each repo, ensure a night-shift worktree exists (create once, reuse):

- frontend: repo `c:/Users/krzysztof.kozakiewic/Desktop/drively-frontend`, worktree `c:/Users/krzysztof.kozakiewic/Desktop/ns-fe`
- backend: repo `c:/Users/krzysztof.kozakiewic/Desktop/drively-backend`, worktree `c:/Users/krzysztof.kozakiewic/Desktop/ns-be`

In each repo: run `git -C <repo> worktree list`. If `<ns-worktree>` is already listed, REUSE it — do NOT run `worktree add`; just `git -C <ns-worktree> fetch origin`. If absent: `git -C <repo> fetch origin` then `git -C <repo> worktree add <ns-worktree> -b ns-base origin/main`. If the path exists on disk but is NOT a registered worktree, ABORT and log (do not delete/recreate — a parked branch may live there). `ns-base` is a throwaway anchor; task branches are made off `<base>` via `checkout -B`, so never update `ns-base` itself.

## Step 1 — Read state (BOTH repos)

Scripts are referenced relative to YOUR invocation cwd (the artifact-bearing checkout — `main` or the docs worktree): `.claude/scripts/night-shift/...`.

- Open PRs: `bash .claude/scripts/night-shift/gh-api.sh GET /repos/Kristoferkoza/drively-frontend/pulls` and same for `drively-backend`. Note existing `night/...` branches and their bases.
- Branches (BOTH repos): `git -C <ns-fe> branch -a` and `git -C <ns-be> branch -a`.
- `docs/superpowers/backlog.md` and unfinished plans in `docs/superpowers/plans/` (frontend repo).

## Step 2 — Select ONE task

Priority: (a) first unchecked item in `✅ Zatwierdzone`; else (b) one low-risk obvious task (lint/type/format fix, a11y, small cleanup, finishing an existing plan). Skip anything in a proposal-only zone (append a proposal instead). If nothing eligible → append any new ideas to `💡 Propozycje` and log "no eligible work", then STOP. (In `--dry-run`: only PRINT the would-be additions — do NOT write the backlog or log.)

## Step 3 — Choose base branch (dependency-aware)

If the task builds on an unmerged `night/...` branch (its PR is still open and this task needs that code) → base = that branch. Else base = `origin/main`. Branch name: `night/<area>-<short-slug>`. Only choose a `night/...` branch as base if it was actually PUSHED (appears in `git branch -r` or has an open PR); a parked, local-only branch is NOT a valid base — fall back to `origin/main`.

## Step 4 — (dry-run stops here) Print the plan

State: repo, task, base branch, new branch name, files you expect to touch, why. If `--dry-run`, STOP now.

## Step 5 — Create the branch

In the chosen repo's ns-worktree: `git fetch origin`, then `git checkout -B night/<area>-<slug> <base>`.

## Step 6 — Dispatch a subagent to implement

Dispatch ONE subagent with this brief (fill the `<…>`):

> Implement exactly this task and nothing else: **<task>**.
> Work ONLY in `<ns-worktree>` on branch `night/<area>-<slug>` (already checked out). Repo conventions: read its `CLAUDE.md` first and follow it.
> **Check whether a skill applies and use it** — at minimum: systematic-debugging for any failure, TDD for features/bugfixes/missing-tests, frontend-design for UI, security-review for security work. For larger work, brainstorm→plan first.
> Constraints: ≤500 changed lines (aim 300). Do NOT touch auth/sessions or payments/billing. If you must touch legal/RODO/consents, include in your summary the **specific legal provision** that justifies each change.
> When done: run the verification gate (see below) and report results + a concise PR-body draft. Do NOT commit secrets. Do NOT push or open a PR (the orchestrator does that).

## Step 7 — Verification gate

This gate is what the **subagent** runs (its brief's "see below"). The orchestrator's job here is to read the subagent's reported results: if the subagent reports failure after ~3 attempts → PARK. Commands the subagent runs in the ns-worktree:

- frontend: `pnpm install --frozen-lockfile` (if needed) → `pnpm check` → `pnpm test`. For UI/a11y tasks, best-effort Playwright smoke against `localhost:3001` IF the backend is up; if not, skip (no prod = acceptable).
- backend: run the Django test suite via Podman (per repo conventions) + linters.
  If `pnpm check`/tests fail and the subagent cannot fix within ~3 attempts → **PARK**: leave the branch, write the reason to the log, do NOT open a PR. Stop this invocation.

## Step 8 — Commit + push + open PR

- Confirm size cap: `git -C <ns-worktree> diff --stat <base>...HEAD`. Over 500 → park.
- If the task touched legal/RODO/consents: confirm the PR body contains a citation of a specific legal provision. If it does not → PARK (hard invariant); do NOT open the PR.
- Commit (Conventional Commit message). Push: `git -C <ns-worktree> push -u origin night/<area>-<slug>`.
- Write the PR body to a temp file (include: task, link to backlog item, verification output, and for legal changes the cited provision). Open the PR:
  `bash .claude/scripts/night-shift/open-pr.sh Kristoferkoza/<repo> night/<area>-<slug> <base-without-origin/> "<title>" <body-file>`
  Capture `number` + `html_url` from the JSON.
- Best-effort label: `bash .claude/scripts/night-shift/gh-api.sh POST /repos/Kristoferkoza/<repo>/issues/<number>/labels '{"labels":["night-shift"]}'`. If it fails (label not created yet), IGNORE and continue — never fail the iteration over a label.
- **If the PR touches auth/sessions or payments/billing** (see Hard invariants): ALSO add the `auth-payments` label — `bash .claude/scripts/night-shift/gh-api.sh POST /repos/Kristoferkoza/<repo>/issues/<number>/labels '{"labels":["auth-payments"]}'` — so the user can spot these PRs for extra-careful review. This is mandatory for those PRs (best-effort only in the sense of not failing the iteration if the label API errors).

## Step 9 — Update state, then STOP

`backlog.md` + `night-shift-log.md` live in the frontend repo. Edit them ONLY in the `ns-fe` worktree (never the user's primary checkout). Updates:

- Move the backlog item to `✔️ Zrobione` with `PR #NN`; append the iteration entry to `night-shift-log.md` (timestamp, repo, base/branch, verification, `PR #NN: <html_url>`).
- **Where the state commit goes:**
    - **Frontend task** → commit the backlog/log edits on the **same task branch** (`night/<area>-<slug>` in ns-fe), so they ride along in that task's PR.
    - **Backend task** → the code PR is in the backend repo and can't carry frontend files. Keep ONE rolling frontend PR for state: branch `night/state` in ns-fe (create off `origin/main` if absent and open its PR once; otherwise just add a commit and push to the existing branch).
- STOP. `/loop` will start the next task.
