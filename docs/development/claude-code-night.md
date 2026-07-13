# Claude Code night mode (N3)

## Purpose

N3 is an unattended backlog loop. A read-only `drively-coordinator` selects work and delegates one bounded slice at a time to an isolated `drively-night` worker. The worker may create dependent stacked PRs; it never waits for a parent PR to merge.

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
claude --settings .claude/settings.night.json
```

The coordinator's `initialPrompt` starts the loop. New stacks use `origin/HEAD`; `worktree.baseRef` is `fresh`, so unpushed local main commits are not inherited.

Manual single-slice worktrees can still be created with `scripts/claude/new-night-worktree.ps1` or `.sh`. The scripts accept an optional base ref and do not copy the machine-wide `.claude/settings.local.json` into the worktree.

## Stack contract

- Branches: `claude/<task-id>/01-...`, `02-...`, and so on.
- The first PR starts from `origin/HEAD` only when the autonomous train is empty.
- Every later PR starts from `origin/<immediate previous train branch>`, even when it is slice 1 of a different backlog item.
- Every later PR targets the immediately previous train branch; the agent never creates sibling autonomous branches from the same parent.
- Each PR is one code-review unit targeting 250-350 changed lines;
  `scripts/claude/check-pr-budget.mjs` enforces the hard limit of 400
  non-generated changed lines including tests/docs.
- One coordinator session targets about 20 new PRs. Before starting a backlog item,
  it reserves enough session and queue capacity for every planned slice. A normal
  stop happens only at a completed backlog-item boundary, never after an
  intermediate slice such as `1/3`; user stops, safety failures and genuine blockers
  remain unavoidable exceptions.
- Only the final slice marks the backlog item complete.
- PR descriptions and narrative headings are written in Polish. Required
  machine-readable metadata keys and enum values remain unchanged.
- The PR body carries `Stack-ID`, `Slice`, `Depends-on`, `Backlog-status`, `Next-slice`, `Verification`, `Changed-lines`, `Recovery-attempt`, and `Subagents-used`, plus exact verification commands and observed results.
- Commits and PRs never contain a `Co-Authored-By` trailer or another AI authorship
  attribution.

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
- A blocked slice is not a global stop. The coordinator moves to independent work.
- A parent PR awaiting review is not a stop condition.

## Smoke test N3

Before an overnight run, confirm `/status` shows subscription authentication, then execute `scripts/claude/night-preflight.ps1`. It confirms:

- `ANTHROPIC_API_KEY` is absent from process, user, and machine scopes;
- main checkout is clean;
- `node scripts/claude/validate-settings.mjs` passes;
- `node .claude/hooks/guard-command.test.mjs` passes, including the `input.cwd` worktree test;
- `node scripts/claude/check-pr-content.test.mjs` confirms Polish PR headings,
  exact slice totals, and rejection of `Co-Authored-By`;
- the backend worktree wrapper can execute a targeted test;
- merge/rebase/force-push/main push/deploy remain denied.

## Human merge

Review and merge the linear train from oldest to newest. Claude never merges or rewrites published history. The autonomous queue is capped at 20 open PRs to bound review debt while allowing a complete session train.

## Interrupted worker recovery and metrics

When a worker stops without a complete durable result, the coordinator checks for a pushed commit or PR and makes at most one continuation attempt on the same branch. The continuation receives only unmet criteria and existing verification state. It does not repeat broad exploration. A second failure blocks only that slice.

At session end the coordinator prints `RUN_METRICS`. For the first 2-3 runs, compare PR count and average size, budget violations, verification outcomes, recovery attempts, product-decision blocks, workers without durable output, and the subagents recorded in PR metadata.
