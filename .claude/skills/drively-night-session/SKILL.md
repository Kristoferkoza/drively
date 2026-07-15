---
name: drively-night-session
description: Govern one autonomous Drively N3 slice, including stacked branches, bounded PRs, verification, and unattended failure handling.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Edit, Write, Bash, PowerShell, Agent(drively-scout), Agent(drively-planner), Agent(drively-reviewer), Agent(drively-security-reviewer), Agent(drively-browser-reviewer)
---
# Drively night session (N3)

## Entry checklist

- isolated worktree and clean working tree;
- packet-defined `claude/*` branch, base, PR base, and slice;
- one bounded acceptance set;
- known source-of-truth paths;
- no dependency installation, secret reading, migration, seed, deploy, or destructive action;
- a local verification route or an explicit draft-PR fallback for infrastructure failure.

## Operating rules

- The packet base is authoritative. Only the first PR of an empty train starts from `origin/HEAD`; every later PR starts from the immediately previous autonomous `claude/*` branch without waiting for merge, including slice `01` of a new task.
- Keep the PR and its code-review scope at 250-350 changed lines and enforce the
  400-line ceiling with `node scripts/claude/check-pr-budget.mjs --base <pr_base>`.
- Keep direct tests in the same slice.
- Require an exact task slice total. The worker completes the assigned slice and
  returns an exact remaining-slice count so the coordinator can finish the task
  before a normal session stop.
- Use at most one exploratory subagent before the first coherent commit.
- Commit/push only the packet branch. PR create/edit/comment is allowed. Never delete the current worktree or branch; the coordinator cleans it after the worker returns.
- Write PR descriptions and narrative headings in Polish. Never add
  `Co-Authored-By` or another AI authorship attribution to a commit or PR.
- No merge, rebase, pull, cherry-pick, amend, force-push, protected-branch push, deployment, publishing, dependency installation, migration, seed, or secret access.
- For backend verification in a worktree, use the repository wrapper rather than starting a separate environment manually.
- Tests that call `seed_demo_data` internally against pytest's isolated database are
  permitted through the backend worktree wrapper; direct seed execution remains
  forbidden.
- Code failures are fixed. Infrastructure-only failures produce a draft PR with
  `Backlog-status: blocked`; they are never marked complete.
- Product, authorization, payment, destructive migration, and external-service ambiguity must not be guessed. Return `STATUS: blocked` without asking the absent user, then stop the current one-task run.

## Durable handoff

The PR body and final worker result are the source of truth. Include task, exact
slice total, remaining slice count, branch, commit, PR, changed-line count, recovery
attempt, subagents used, exact verification commands/results, remaining risk,
backlog status, and exact next slice. A local `.claude/handoffs/` file is optional
and may be deleted with the worktree.
