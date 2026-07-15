# Claude Code night mode (N3)

## Purpose

N3 is an unattended outer loop with fresh task-level contexts. The Node runner
starts one read-only `drively-coordinator` process per complete backlog item. That
coordinator delegates bounded slices to fresh isolated `drively-night` workers,
then exits before the next item starts. Workers create dependent stacked PRs
without waiting for parent merges.

## Allowed

- inspect backlog, open PRs, and repository state;
- edit/test one bounded slice in an isolated worktree;
- create conventional commits on the packet-defined `claude/*` branch;
- push only that branch;
- create/update/comment on a PR;
- create a child branch from an unmerged parent `claude/*` branch;
- use focused read-only subagents when risk or missing repository facts justify them.

## Forbidden

- push to main/master, merge, ready/close/reopen, rebase, pull, cherry-pick, amend, or force-push;
- dependency installation or unpinned code execution;
- migrations, seed execution, destructive data/container commands, deploys, releases, or publishing;
- reading real environment files, credentials, cookies, browser profiles, or production data;
- guessing product, authorization, payment, or destructive migration policy.

## Launch

For the continuous loop, run from the clean main checkout:

```powershell
node scripts/claude/night-loop.mjs
```

The runner performs preflight, enforces the run/queue budgets, and invokes
`claude -p --no-session-persistence` with structured output. Each invocation
completes at most one backlog item. New stacks use `origin/HEAD` only when the
autonomous train is empty; `worktree.baseRef` remains `fresh`.

Manual single-slice worktrees can still be created with `scripts/claude/new-night-worktree.ps1` or `.sh`. The scripts accept an optional base ref and do not copy the machine-wide `.claude/settings.local.json` into the worktree. They always use a `claude/*` branch and place the worktree beside the repository, never inside `.claude/worktrees`.

`.claude/worktrees` belongs to automation. Worktree ownership follows the branch namespace, not the directory: only `claude/*` and `worktree-agent-*` worktrees are cleanup candidates. A worktree on any other branch is foreign — the cleanup script reports it, never deletes it or its branch, and it does not fail `--strict`. Park manual work outside `.claude/worktrees`.

`night-loop.mjs` runs `node scripts/claude/cleanup-agent-worktrees.mjs --all` before starting work, after every fresh task session, and before exiting. An abrupt Ctrl-C or SIGTERM skips the final cleanup on purpose (the child Claude Code process may still hold the worktree); the next run cleans it up safely.

## Stack contract

- Branches: `claude/<task-id>/01-...`, `02-...`, and so on.
- The first PR starts from `origin/HEAD` only when the autonomous train is empty.
- Every later PR starts from `origin/<immediate previous train branch>`, even when it is slice 1 of a different backlog item.
- Every later PR targets the immediately previous train branch; the agent never creates sibling autonomous branches from the same parent.
- Each PR is one code-review unit targeting 250-350 changed lines;
  `scripts/claude/check-pr-budget.mjs` enforces the hard limit of 400
  non-generated changed lines including tests/docs.
- One outer night run targets about 20 new PRs, while each coordinator invocation
  handles one complete item in a fresh context. Before starting it, the coordinator
  reserves run and queue capacity for every planned slice. A normal transition to
  another context happens only after the final slice, never after `1/3`.
- Only the final slice marks the backlog item complete.
- PR descriptions and narrative headings are written in Polish. Required
  machine-readable metadata keys and enum values remain unchanged.
- The PR body carries `Stack-ID`, `Slice`, `Depends-on`, `Backlog-status`, `Next-slice`, `Verification`, `Changed-lines`, `Recovery-attempt`, and `Subagents-used`, plus exact verification commands and observed results.
- Commits and PRs never contain a `Co-Authored-By` trailer or another AI authorship
  attribution.
- `get-agent-train-state.mjs` parses all open PR bodies outside model context and
  returns only compact lineage and train-tip metadata. Broad body reads are
  forbidden in the coordinator.

## Backend tests in worktrees

Use:

```powershell
scripts/claude/backend-worktree-check.ps1 test-fast <optional pytest args>
scripts/claude/backend-worktree-check.ps1 check
```

or the `.sh` equivalent. The wrapper runs Compose from the main checkout so its ignored `.env` is available, but mounts backend code from the current worktree through `BACKEND_HOST_PATH`. The agent never reads the secret file.

A failing test is fixed. If only container infrastructure is unavailable, the worker commits/pushes coherent work and opens a draft PR with `Verification: blocked`.

## Unattended decision policy

- Reversible engineering choice: follow the nearest established pattern and document it.
- Product/security/payment/destructive migration ambiguity: do not ask and do not guess; return `STATUS: blocked` with the smallest decision required.
- A blocked slice stops the one-task invocation and the outer run. It does not move
  to independent work while leaving the selected item incomplete.
- A parent PR awaiting review is not a stop condition.

## Smoke test N3

Before an overnight run, confirm `/status` shows subscription authentication, then execute `scripts/claude/night-preflight.ps1`. It confirms:

- `ANTHROPIC_API_KEY` is absent from process, user, and machine scopes;
- main checkout is clean;
- `node scripts/claude/validate-settings.mjs` passes;
- `node .claude/hooks/guard-command.test.mjs` passes, including the `input.cwd` worktree test;
- `node scripts/claude/check-pr-content.test.mjs` confirms Polish PR headings,
  exact slice totals, and rejection of `Co-Authored-By`;
- `node scripts/claude/get-agent-train-state.test.mjs` validates compact linear-tip
  discovery and rejects sibling trains;
- `node scripts/claude/night-loop.test.mjs` validates fresh-task prompts, structured
  output parsing, and PR delta accounting;
- the backend worktree wrapper can execute a targeted test;
- skill and subagent definitions pass `validate-skills.mjs` / `validate-subagents.mjs`;
- lock, run-journal, secret-sanitization, dev-env, required-checks and
  Playwright-MCP diagnostics test suites pass;
- `node scripts/claude/preflight.mjs` reports no **global blocker**
  (Node/pnpm/Claude versions, GitHub auth, settings policy, writable runtime)
  and classifies **capability blockers** (`playwright`, `podman`) that only
  exclude tasks requiring them — a missing browser never silently passes and
  never blocks a backend-only night;
- merge/rebase/force-push/main push/deploy remain denied.

## Single-instance lock and run journal

`night-loop.mjs` acquires `.claude/runtime/night-loop.lock.json` (atomic `wx`
create; PID, run ID, heartbeat every minute) before preflight and releases it in
`finally`. A second live runner is refused; a lock with a dead PID and an old
heartbeat is taken over with the stale file preserved; a lock with a live PID is
never stolen. Every run writes `.claude/runtime/runs/<run-id>/` with
`manifest.json` and `events.jsonl` (session start/result/failure, run summary) —
all content passes `sanitize-secrets.mjs` before hitting disk. Inspect with
`node scripts/claude/night-runs.mjs list|show|prune`. Raw failed-session output
still lands in `.claude/reports/night-loop/` (also sanitized).

## Capability-aware task selection and verification gates

The coordinator runs `node scripts/claude/required-checks.mjs --task <ID>` for
every candidate and skips tasks whose capability is unavailable (web tasks
require a working Playwright MCP). Workers run
`node scripts/claude/required-checks.mjs --base <pr_base>` after committing and
treat the reported gates as the mandatory minimum. User-visible web changes are
verified in a real browser per `docs/development/browser-qa.md`; Playwright never
verifies the native Expo UI. The full threat analysis lives in
`docs/development/agent-threat-model.md`.

## Human merge

Review and merge the linear train from oldest to newest. Claude never merges or rewrites published history. The autonomous queue is capped at 20 open PRs to bound review debt while allowing a complete session train.

## Interrupted worker recovery and metrics

When a worker stops without a complete durable result, the coordinator checks only
its branch/PR and makes at most one continuation attempt. A second failure returns
`blocked` and stops the outer run so no new task is stacked behind partial work.

After every fresh task process, the runner compares the structured result with
GitHub. At run end it prints `NIGHT_LOOP_RESULT`. Claude Code context is not
persisted between task processes; output truncation and early auto-compaction are
configured in `.claude/settings.night.json` as secondary safeguards.

`structured_output` is preferred but not the sole completion signal. If Claude
Code omits it, the runner may recover only when every newly created PR belongs to
one exact slice sequence, the train remains linear, verification is `passed`, and
the new tip is the final slice with `Backlog-status: complete` and
`Next-slice: none`. Prose from the model is never sufficient on its own.
