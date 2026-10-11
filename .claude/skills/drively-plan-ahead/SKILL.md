---
name: drively-plan-ahead
description: One turn of the plan-ahead session, plan the next few rows the delivery loop will take from docs/backlog/zadania.md with drively-planner and leave each plan where drively-next-slice reads it, so the loop starts a row from a verified plan instead of scouting. Use under /loop in a session that works in its own git worktree beside drively-next-slice. Writes no tracked file, opens no PR.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Write, Agent(drively-planner), Skill
disallowed-tools: AskUserQuestion, Workflow, Edit
---
# Drively plan ahead

**One invocation refreshes the plans and ends.** A session repeats it under
`/loop`, beside the delivery loop (`drively-next-slice`). The delivery loop owns
the main checkout, its ports, its database and every tracked file; this session
owns a worktree at `.claude/worktrees/plan-ahead` and the ignored directory
`.claude/runtime/plans/` inside it. It never commits, pushes or opens a PR.

A plan saves the loop its scouting; it never decides for it. The loop verifies
a plan against the code it is about to change, and a wrong plan costs one
re-read, so plan what the code says, not what the row hopes.

## 0. Ending a turn is not ending the loop

End the loop only on a condition in §1. A turn that found every plan fresh is a
good turn; on a self-paced `/loop`, schedule the next one with `ScheduleWakeup`
before returning.

## 1. Stop before starting

Stop, **end the loop** and report if any of these holds:

- The session is not in a worktree: `git rev-parse --git-dir` equals
  `git rev-parse --git-common-dir`.
- `<main>/.claude/runtime/stop-plan-ahead` exists, where `<main>` is the parent
  of the path `git rev-parse --path-format=absolute --git-common-dir` prints;
  test that file in a second, plain call.
- `git status --porcelain` in the worktree is not empty.

## 2. Sync and choose the rows

Two plain calls, never chained: the worktree isolation check refuses git
inside a compound command.

```bash
git fetch -q origin
git switch -q --detach origin/main
```

`node scripts/claude/open-slice-prs.mjs --json` prints `pomin`, the rows waiting
in an open PR. Then ask the selector exactly as the loop does, five times,
adding each answer to `--pomin`:

```bash
node scripts/claude/validate-backlog.mjs --next --autonomiczne --bramki podman,playwright --json --pomin <IDs so far>
```

Exit 3 ends the list early; exit 1 ends the loop with the errors printed. The
JSON is the whole row; do not re-read `zadania.md` for it.

## 3. Decide what to plan

Plans live in `.claude/runtime/plans/<ID>.md`. First delete every plan whose ID
is no longer a row of `docs/backlog/zadania.md` (the row closed). Then, for each
chosen row, a plan is fresh when both hold, and is left alone:

- its `Row:` line equals the row's `outcome` as the selector printed it;
- `git diff --name-only <Base> HEAD -- <every path under Files>` is empty.

Every other chosen row gets a new plan, the stale file overwritten.

## 4. Plan

One `drively-planner` per row, `model: opus`, all in one message so they run
in parallel. Each prompt carries the row JSON, says the work is read-only (no
edits, no git state changes, no `npx`, no installs, no podman, no dev server),
that the code at `HEAD` is `origin/main`, and asks for exactly the format in §5.
Tell the planner to confirm the row's state in the code first: a row the code
already satisfies, wholly or partly, is the most valuable thing a plan can say.

Read each answer before writing it: a path in `Files` must exist (`Glob`), and a
plan that names no file and no question is not written.

## 5. The plan file

Write in English, with no long dash:

```text
# <ID>
Base: <full SHA of HEAD>
Planned: <YYYY-MM-DD HH:MM>
Status: ready | needs-owner | already-done
Row: <the row's outcome, verbatim, on one line>

## State in the code
<what already holds and what does not, each with path:line>

## Files
- <path>: <the change, with the line it starts at>

## Tests
- <test file>: <test name in English>: <what it proves>

## Docs
- <docs/features or docs/development file>: <the sentence that changes>

## Routing and gates
<the drively-* skills Mandatory routing names for this change, and
`node scripts/claude/required-checks.mjs --files <planned files>` output>

## Questions for the owner
<only for needs-owner: what was found, two or three ways forward and their cost,
in the shape drively-next-slice §5 parks with>
```

## 6. End the turn

Report in at most four lines: the rows chosen, which plans were written and
which were fresh, and any `needs-owner` or `already-done` verdict, because the
owner may want to act on those before the loop reaches them.

## Guardrails

- Never write outside `.claude/runtime/plans/` of this worktree, never commit,
  push, open a PR or change a branch other than the detached sync of §2.
- Never edit `docs/backlog/zadania.md`, not even for a `needs-owner` verdict:
  parking is the delivery loop's operation, done when it reaches the row.
- Never start podman, a test lane, a dev server or a browser.
