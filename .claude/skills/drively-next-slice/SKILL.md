---
name: drively-next-slice
description: One turn of an unattended Drively session — resolve the queue's own answer to what comes next, deliver exactly that one row, then stop so the loop can turn again. Use when running without a human present, typically under /loop, or when asked to keep working through the queue until it runs dry. Not for picking a task interactively (that is drively-task-intake).
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill
---
# Drively next slice

**One invocation delivers one slice and ends.** It does not loop by itself. The
loop is `/loop`, and it turns again only because this skill returned.

Everything that survives a turn lives in `docs/backlog/launch-2026.md`, never in
the conversation. Assume the next turn remembers nothing.

## 1. Stop before starting

Stop, report, and do not select anything if any of these holds:

- `.claude/runtime/stop-loop` exists — the human asked for a clean end. Say which
  row was finished last and that the queue was left untouched.
- `git status --porcelain` on `main` is dirty, or the current branch is not
  `main`. A leftover working tree means the previous turn did not land; hand it
  to the human instead of building on it.
- `gh pr list --state open --head 'claude/*'` is not empty. An open PR is a turn
  that did not land; a second turn on top of it stacks on a base that never
  merged. Report the number and end the session.

## 2. Select

```bash
node scripts/claude/validate-backlog.mjs --next --n3 --json
```

Read the exit code, not the prose:

| Code | Meaning | Action |
|---|---|---|
| 0 | one row, printed as JSON | proceed |
| 3 | nothing selectable | **end the session** and report that the queue is dry |
| 1 | the queue is structurally broken | **end the session**, print the errors |

Never override the answer. If it looks wrong, the fix is the ordering data in
`EXECUTION_ORDER` or the row's columns, in its own PR, not a different pick this
turn. Warnings on stderr go into the final report verbatim.

The JSON already carries `id`, `priority`, `slice`, `outcome`, `dependsOn`,
`spec`, `cap` and `section`. That is the whole row. **Do not read the queue file
to re-read it** — that is 900 lines of context for data you already have.

## 3. Bound the work

Open only:

- the file named in `spec` (relative to `docs/backlog/`), or nothing if it is `—`;
- the nearest `CLAUDE.md` for the app you are about to change;
- `PRODUCT.md` or `DESIGN.md` only when the row's `outcome` turns on product
  intent or visual language.

Delegate anything wider to `drively-scout`, which returns a conclusion instead of
file contents. Then follow **Mandatory routing** in the root `CLAUDE.md` for the
kind of change the row implies.

`cap:` names what the row needs: `podman` a running backend, `playwright` a
browser, `mobile-toolchain` an Expo lane. A capability you cannot start is a
blocker: leave the row untouched, report it, and end the session.

## 4. Deliver

Deliver **one slice** through `drively-ship-slice`, verified by
`drively-test-and-verify`. The row's `slice` field says how many slices the task
was cut into; a `0/2` row means this turn ships slice 1 and the row stays `🟡`
with `Slice: 1/2` and the PR number in its evidence.

Merging is authorized for this mode and only this mode: the row came from
`--next --n3`, the local gates are green, and `validate-backlog.mjs` reports zero
errors. Anything else stops at an open PR. See **Git and release safety** in the
root `CLAUDE.md`.

## 5. End the turn

Finish the slice you started. A turn is never abandoned midway to save time; the
loop is stopped between turns, never inside one.

Report, in at most five lines: the ID, what shipped, the PR number, the row's new
state, and any warning from step 2. Then return. Do not select the next row, do
not summarize the session so far, and do not carry findings forward — write them
into the queue or into a PR, or let them go.

## Guardrails

- Never edit a row other than the one selected. A discovered defect elsewhere is
  a new row appended with `⬜`, not a repair done in passing.
- Never lower `N3`, clear a `⛔`, or edit `Depends-on` to make a row selectable.
- Never install a dependency, seed, or migrate a database that was not already
  running. Those need a human and this mode has none.
- A row that cannot be finished without a decision is a stop, not a guess: leave
  it `⬜`, write the question into its evidence column, and end the session.
