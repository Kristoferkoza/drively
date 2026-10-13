---
name: drively-next-slice
description: One turn of an unattended Drively session, resolve the queue's own answer to what comes next, deliver exactly that one row, then stop so the loop can turn again. Use when running without a human present, typically under /loop, or when asked to keep working through the queue until it runs dry. Not for picking a task interactively (that is drively-task-intake).
argument-hint: "[--bramki <lista> | --bez-bramek]"
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill
disallowed-tools: AskUserQuestion, Workflow
---
# Drively next slice

**One invocation delivers one slice and ends.** It does not loop by itself. The
loop is `/loop`, and it turns again only because this skill returned.

Everything that survives a turn lives in `docs/backlog/zadania.md`, never in
the conversation. Assume the next turn remembers nothing.

## 0. Ending a turn is not ending the loop

Read this before anything else, because getting it backwards costs a whole
session. A finished slice ends **the turn**. The loop keeps turning, and it is
supposed to: an unattended session is many turns, not one.

**End the loop only on a condition in §1, on exit code 1 or 3 in §2, or on the
third parked row in §5.** That is the complete list: not a successful turn, not
a single parked row (parking hands the turn back as finishing does), not "the
slice is done" or "a natural stopping point". A successful turn reports and
hands control back, never calling the loop's stop control.

**Handing control back is an action, not the absence of one, in one of the two
modes.** `/loop <interval> …` re-fires on a timer and needs nothing from you.
`/loop …` with no interval is self-paced: the next turn happens **only** if this
one schedules it with `ScheduleWakeup`, passing the same `/loop` prompt back
verbatim. Returning quietly there does not keep the loop alive, it ends it by
omission, which is how two sessions have already died after a single slice. If
you cannot tell which mode you are in, schedule the wakeup anyway: a redundant
one is harmless, a missing one costs the rest of the day.

## 1. Stop before starting

Stop, **end the loop**, report, and select nothing if any of these holds:

- `.claude/runtime/stop-loop` exists, the human asked for a clean end. Say which
  row was finished last and that the queue was left untouched.
- `git status --porcelain` on `main` is dirty, or the current branch is not
  `main`. A leftover working tree means the previous turn did not land; hand it
  to the human instead of building on it.
- `node scripts/claude/open-slice-prs.mjs` exits 2: an open `claude/*` PR that
  did not land, or more than three waiting for a gate. Report the numbers and
  stop. Exit 0 may list `WAITING` PRs, each holding a row marked `🟡` until a
  gate this loop lacked is passed (§4); the loop goes on past them, passes the
  printed `--pomin <IDs>` to §2, and names them in the report. The parallel
  analysis session's `claude/analysis-*` PRs are no base for a slice and do not count.

These describe a turn that ended without landing. A loop prompt that arrives
while this conversation is still inside its own turn (its own branch, its own
open PR, a gate still running) is not one: finish that turn, and let §1 judge
the prompt after it.

## 2. Select

```bash
node scripts/claude/validate-backlog.mjs --next --autonomiczne --json [--pomin <IDs from §1>]
```

**Say what this session can run.** Add `--bramki <lista>` naming the environment
you actually have (`--bramki podman,playwright`), or `--bez-bramek` when you
have none. Without one of them the selector offers rows needing an environment
this session cannot start, and the turn ends on a blockage instead of on work.
A session in a worktree has no environment: ports and the database belong to
the session on the main checkout.

Read the exit code, not the prose:

| Code | Meaning | Action |
|---|---|---|
| 0 | one row, printed as JSON | proceed |
| 3 | nothing selectable | **end the loop** and report that the queue is dry |
| 1 | the queue is broken, or a gate name is misspelled | **end the loop**, print the errors |

When the environment was declared, a `skipped N rows` warning says how many
rows this session cannot start. Code 3 with that warning present means the
queue holds work but none of it is this session's; say which, the number is the
difference between a dry queue and a session pointed at the wrong task.

Never override the answer. Order in the file is the priority, so if the pick
looks wrong, the fix is moving the row or correcting its columns, in its own PR,
not a different pick this turn. Stderr warnings go into the report verbatim.

The JSON already carries `id`, `status`, `outcome`, `dependsOn`, `spec`,
`autonomy`, `gates` and `plan` (§3). That is the whole row. **Do not read the
list file to re-read it**: that is context spent on data you already have.

## 3. Bound the work

Open only:

- the file named in `spec` (relative to `docs/backlog/`), or nothing if it is `—`;
- the nearest `CLAUDE.md` for the app you are about to change;
- `PRODUCT.md` or `DESIGN.md` only when the `outcome` turns on product or visual intent;
- the plan-ahead file in `plan` unless it is `null`, before any scout or planner.
  Fresh by `drively-plan-ahead` §3, `ready` replaces both (claims confirmed where
  you edit), `needs-owner` is a §5 park unless the code settles it.

Delegate anything wider to `drively-scout`, which returns a conclusion instead of
file contents. Then follow **Mandatory routing** in the root `CLAUDE.md` for the
kind of change the row implies. No superpowers skill runs in this mode, since
they wait for a human partner who is not there; the `drively-*` skill for the
step is the one, and a choice that needs the owner is a park under §5.

`gates` names what the row needs: `podman` a running backend, `playwright` a
browser, `mobile-toolchain` an Expo lane. A gate you cannot start is a blocker:
leave the row untouched, report it, and end the loop.

## 4. Deliver

Deliver the row through `drively-ship-slice`, verified by
`drively-test-and-verify`. **A row is delivered whole**; work that splits into
separate concerns becomes two rows, the first shipped. A row whose last step
needs what this session cannot provide (an emulator it lacks, a stack that broke
mid-turn; an empty database is seeded, `drively-browser-qa`) ends as a waiting PR: ship-slice step 6, row `🟡`,
`Backlog-status: in-progress`, the step in `Next-slice`, left open; never merged.

Closing a row means **deleting it** from `docs/backlog/zadania.md`, together with
its ID wherever another row names it in `Zależy od`. The proof is the pull
request number in the history, not a state column, and a dependency is satisfied
exactly when its ID is gone. Forgetting the second half fails the validator.

Merging is authorized for this mode and only this mode, on the five conditions
of **Git and release safety** in the root `CLAUDE.md`: the selector's pick, green
gates with zero `validate-backlog.mjs` errors, a PR that closes exactly its row,
a reviewed risky PR, and `gh pr merge <N> --squash --subject …`. Anything else
stops at an open PR.

## 5. Park a row that turns out to need the owner

A row marked `tak` sometimes turns out, once the code is open, to rest on a
decision only the owner can make. Ending the loop there lets an overnight run
die on its first turn over a question worth one sentence, so **park the row and
take the next one.**

Parking is a named operation with exactly these steps, and nothing beyond them:

1. Abandon the branch cleanly. Nothing half-finished is pushed, no PR is opened,
   `main` is checked out and clean before you go on. A parked row leaves no code.
2. Branch off `main` (the branch guard refuses an edit on `main`), then write
   the question into the row's outcome column, in the form the owner can answer
   without opening the file you were in: what you found, which two or three ways
   forward exist, and what each costs. A PR of its own would close no row and
   could not self-merge, so this edit ships in the PR of the next row you
   deliver: select after the edit, then `git branch -m` to that row's ID.
3. Set that row's `Bez człowieka` to `nie`. **This is the only edit to that
   column any turn may make**, and only here, and only downward.
4. Leave the row where it is. Parking is not reordering.
5. Select again from step 2 and keep going.

**Three parked rows end the session.** Past that the queue is telling you the
list is out of date, not that the rows are hard. Report the three questions
together. When the loop ends with a park edit no delivered row has carried yet
(the third park, or exit 3 after a park), push that branch and open its PR
without merging, for the owner, then check out `main`.

Park only what genuinely needs the owner: personal data, the law, money, or a
product choice with no defensible default. A choice between two shades of the
same behaviour is yours to make and to write down in the pull request, not a
reason to park.

## 6. End the turn

Finish the slice you started. A turn is never abandoned midway to save time; the
loop is stopped between turns, never inside one. Parking under §5 is not an
abandoned slice, it is a turn that ends with a question instead of a pull
request, and it leaves the tree just as clean.

Leave nothing behind: `main` checked out and clean, the working branch deleted,
and no open PR of your own but a waiting PR (§4) or the parking PR of §5.

Report, in at most five lines: the ID, what shipped, the PR number, whether the
row was deleted or left open, and any warning from step 2; a parked row reports
the question and how many parks the session has used. Do not select the next
row or summarize the session; write findings into the list or a PR, or let them go.

Last, keep the loop alive per §0: on a self-paced `/loop`, schedule the next turn
before you return. That call is part of finishing the turn, not an extra.

## Guardrails

- Never edit a row other than the one selected, with one exception: deleting a
  finished row means striking its ID from every `Zależy od` that named it. A
  discovered defect elsewhere is a new row appended with `⬜`, not a repair done
  in passing.
- Never clear a `⛔`, move a row up the file, or edit `Zależy od` to make a row
  selectable. `Bez człowieka` may be changed in one case only, parking under §5,
  and only from `tak` towards `nie`. Widening it is how a turn hands itself work
  the owner withheld.
- A formatter, `git add` or `git commit` goes in a call of its own: chained, it
  can wait on a permission prompt nobody answers, once for eight hours.
- Never install a dependency. Seed and migrate only the local development
  database (`.claude/rules/security.md`); any other database is a stop.
- A row that cannot be finished without a decision is never a guess. Park it
  under §5 and move on; the third park ends the session.
