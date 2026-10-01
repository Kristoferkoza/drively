---
name: drively-ship-slice
description: Ship one independent Drively slice as a single self-merged PR, branch, verify, close the queue row with the PR number, merge when authorized, and clean up. Use for a standalone slice, not a dependent PR stack (that is drively-stacked-pr).
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively ship slice

The default lifecycle for **one independent, self-contained slice**: a single PR
that closes its own queue row and self-merges. A dependent PR train uses
`drively-stacked-pr` instead; task selection and scope come from
`drively-task-intake`; verification comes from `drively-test-and-verify`.

## The single-PR model

`Dowód` records the **PR number** (e.g. `#238`), which is known the moment
`gh pr create` returns, so a slice closes its own row in the same PR. There is
**no** separate SHA-carrying follow-up PR, and there is **no GitHub CI**: local
gates are authoritative.

## Procedure

1. **Branch** off current `main`: `git checkout -b claude/<slug>` (short kebab
   slug; for a backlog slice `claude/<task-id>/<slug>` is fine too).
2. **Implement + verify** one coherent slice via `drively-test-and-verify`. The
   `PostToolUse` checkpoint hook auto-commits `wip:` snapshots as you edit, do
   not commit by hand mid-work, and never rely on those `wip` commits as the
   final history.
3. **Squash to one clean commit**: `git reset --soft main` then a single
   descriptive commit. Commit message in **English**; never add `Co-Authored-By`
   or any AI-authorship trailer.
4. **Push**: `git push -u origin claude/<slug>`.
5. **Create the PR** with a **Polish** body (`gh pr create --base main --head
   claude/<slug> --title ... --body-file <path>`). Capture the returned PR
   number `#N`. A task PR body carries the narrative headings (`## Cel`,
   `## Zakres zmian`, `## Testy`, `## Dowody weryfikacji`, `## Ryzyka i
   ograniczenia`) and the metadata block (`Stack-ID`, `Base-branch`,
   `Depends-on`, `Backlog-status`, `Next-slice`, `Verification`,
   `Subagents-used`). An infra/config PR needs neither, `check-pr-content.mjs`
   accepts it on the no-attribution rule alone.
6. **Close the row in this PR** (`docs/backlog/zadania.md`): **delete the row**,
   and delete its ID from every other row's `Zależy od`. There is no done state
   and no evidence column: the proof is `#N` in the history, and a dependency
   counts as satisfied exactly when its ID is gone from the file. Leaving the ID
   behind in someone else's `Zależy od` fails `validate-backlog`. Set
   `Backlog-status: complete`, `Verification: passed`, `Next-slice: none`.
   Commit and push this update to the same branch (a second commit is fine, the
   squash-merge collapses it).
   When the row's criterion still waits on a gate the session cannot run yet
   (an emulator pass pending approval), the PR still has to touch the file or
   `check-pr-content` rejects it: set the row to `🟡` with `Backlog-status:
   in-progress` and the pending step as `Next-slice`. Once the gate passes,
   delete the row in a new commit and flip the metadata to `complete`.
7. **Validate**: `node scripts/claude/validate-backlog.mjs` (0 errors) and
   `node scripts/claude/check-pr-content.mjs --base main --body-file <path>`.
8. **Merge only when authorized.** Merging needs a human instruction in the
   current conversation (or a standing session mandate). When authorized:
   `gh pr merge <N> --squash --subject "<English subject> (#<N>)"` (never
   `--delete-branch`; the guard refuses a merge without `--squash` and
   `--subject`, since gh's default subject is a `wip:` checkpoint). There is no CI to wait
   on, report the local gate results instead. If not authorized, stop at the
   open PR and hand it to the human.
   Several open slice PRs from the same `main` collide in `zadania.md` when
   their rows sit next to each other. Merge them one at a time and, before the
   next, `git merge origin/main` into its branch (never rebase), keep both
   deletions, re-run that branch's gates, then push.
9. **Clean up** after the merge: `git checkout main`, `git pull --ff-only origin
   main`, `git branch -D claude/<slug>`, `git push origin --delete claude/<slug>`.

## Guardrails

- Never rebase, cherry-pick, amend, force-push, or push to `main`.
- One PR is one coherent, reviewable change that leaves the product working, its
  behavior plus tests plus docs. Size is not a gate; split only on separate
  concerns.
- A model change ships with its migration; a user-facing web change ships with
  browser-QA evidence; documentation affected by the behavior changes in the
  same slice.
- `## Ryzyka i ograniczenia` names the rollback path (usually: revert the PR; for
  a migration, name the reverse migration).
