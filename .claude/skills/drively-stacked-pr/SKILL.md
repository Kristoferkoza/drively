---
name: drively-stacked-pr
description: Publish one bounded Drively slice as part of a dependent PR stack, without waiting for the parent to merge. Use when a slice genuinely builds on an unmerged one; a standalone slice uses drively-ship-slice.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively stacked PR

The default is `drively-ship-slice`: one independent slice, one PR off `main`.
Reach for a stack only when a slice cannot stand on its own base, which usually
means a schema or shared refactor has to land under the change that uses it.

## Branching rules

- The first PR of a stack branches from `origin/HEAD` and targets `main`.
- Every later PR branches from the **immediate previous stack branch** and
  targets that branch, even when it is slice `01` of a different backlog item.
- Never create two sibling branches from the same parent.
- Never wait for a parent PR to merge before implementing the next one.
- Branch convention: `claude/<task-id>/<NN>-<slug>`, `NN` counting from `01`.

Everything else about the slice itself, verification, the Polish PR body, the
metadata block, closing the queue row and the merge policy, is identical to
`drively-ship-slice`; read it there rather than keeping a second copy here.
Only the owner starts a stack (this skill runs on `/drively-stacked-pr`, never
on its own): an unattended loop cannot self-merge a PR whose base is not `main`.

## Merging a stack

- Before merging a parent, retarget its child to `main`
  (`gh pr edit <child> --base main`). Merging the parent with
  `--delete-branch`, or any squash of the base, can **close** the child, and a
  closed PR whose base is gone can be neither retargeted nor reopened.
- After the parent lands, `git fetch` before `git merge origin/main` into the
  child: a stale `origin/main` answers "Already up to date" and hides the
  conflict.
- A child closed anyway: `git diff <old-base>..<child-branch> > child.patch`,
  `git apply` it on a fresh branch from `origin/main`, and open a new PR that
  names the closed one.

## Blocked slices

A stack stalls differently from a single PR, so this path has to be written
down: it is the shape `check-pr-content.mjs` validates.

When verification cannot pass, do **not** silently keep the PR open as if it
were in progress. Create a **draft** PR carrying:

- `Backlog-status: blocked`
- `Verification: blocked` or `failed` (never `passed`)
- `Next-slice:` one concrete sentence, never `none`

Then say what blocks it and stop. A product, security or migration decision is
a stop for the human, not a judgement call for the session. Surface it so the
next session can pick independent work instead of retrying the same wall.
