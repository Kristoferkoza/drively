---
name: drively-ship-slice
description: Use to publish any finished, standalone Drively slice as one self-merged PR - branch, verified gates, English title and Polish body, the queue row deleted, squash-merge with an explicit subject when authorized, cleanup. Always invoked from drively-next-slice §4; a dependent PR stack is drively-stacked-pr.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively ship slice

The default lifecycle for **one independent, self-contained slice**: a single PR
that closes its own queue row and self-merges. Task selection comes from
`drively-task-intake` with the owner and from `drively-next-slice` §2 without;
verification comes from `drively-test-and-verify`.
There is **no GitHub CI**: local gates are authoritative. Follow these steps by
invoking this skill, not from memory: the steps skipped from memory (the branch,
the subject) are the ones that have broken `main`.

## Procedure

1. **Branch first.** The tool call right after `git pull --ff-only` on `main`
   is `git switch -c claude/<slug>`, before the first edit; reading on `main` is
   fine (`claude/<task-id>/<slug>` is fine too). The branch guard refuses
   an edit to a tracked file on `main`, and that refusal means this step was
   skipped.
2. **Implement + verify** one coherent slice via `drively-test-and-verify`. The
   checkpoint hook commits each edited file as `wip:`; files changed through
   Bash (`sed`, a formatter) are not checkpointed, so `git add` them by path.
3. **Merge `origin/main` into the branch, then run the gates and the
   formatters again**: `git fetch -q origin && git merge -q --no-edit origin/main`,
   then `node scripts/claude/required-checks.mjs --base origin/main --run`.
   Formatting checked before that merge does not prove the tree you push.
   Do not squash locally: the `wip` commits stay, the squash merge folds them.
   **A risky PR is reviewed before it is pushed.** It is risky when a file it
   touches is under `apps/backend/apps/` outside `tests/` and `demo_seed/`, is a
   migration, or is under `apps/web/src/server/` or a web `actions` directory.
   Once the code is committed, start one `drively-reviewer` (`model: sonnet`) on
   `git diff origin/main...HEAD`, while the full backend lane runs. Fix a
   blocking finding in this PR and re-run the gates it touches; name the rest in
   `## Ryzyka i ograniczenia` and the agent in `Subagents-used`. A finding only
   the owner can settle is a question to them, unattended a park
   (`drively-next-slice` §5).
4. **Push**: `git push -u origin claude/<slug>` (a fast-forward; the pre-push
   hook refuses anything else).
5. **Create the PR**: `gh pr create --base main --head claude/<slug> --title
   "<English subject>" --body-file <path>`. The title becomes the commit subject
   on `main`, so it is English; the body is Polish. A task PR body carries the
   narrative headings (`## Cel`, `## Zakres zmian`, `## Testy`,
   `## Dowody weryfikacji`, `## Ryzyka i ograniczenia`) and the metadata block
   (`Stack-ID`, `Base-branch`, `Depends-on`, `Backlog-status`, `Next-slice`,
   `Verification`, `Subagents-used`). An infra/config PR needs neither;
   `check-pr-content.mjs` accepts it on the no-attribution rule alone.
6. **Close the row in this PR** (`docs/backlog/zadania.md`): **delete the row**,
   and delete its ID from every other row's `Zależy od`. The proof is the PR
   number in the history; leaving the ID behind in someone else's `Zależy od`
   fails `validate-backlog`. Set `Backlog-status: complete`,
   `Verification: passed`, `Next-slice: none`, and push this commit to the same
   branch.
   When the row's criterion still waits on a gate the session cannot run yet
   (an emulator pass pending approval), the PR still has to touch the file or
   `check-pr-content` rejects it: set the row to `🟡` with `Backlog-status:
   in-progress` and the pending step as `Next-slice`. Until the gate passes
   the PR stays open, unmerged, and the loop goes on past its row
   (`open-slice-prs.mjs`). Then `git merge origin/main` into it, delete the row
   in a new commit and flip the metadata to `complete`.
7. **Validate**: `node scripts/claude/validate-backlog.mjs` (0 errors) and
   `node scripts/claude/check-pr-content.mjs --base main --body-file <path>`.
8. **Merge only when authorized**: a human instruction in the current
   conversation, or the unattended exception inside `drively-next-slice`
   (root `CLAUDE.md`). Then, in its own call once `gh pr create` printed `<N>`:
   `gh pr merge <N> --squash --subject "<English subject> (#<N>)" --body-file <English body>`.
   Never `--delete-branch`: it closes a PR stacked on this branch. The guard
   refuses a merge without `--squash` and `--subject`, since gh's default
   subject is a `wip:` checkpoint. Report the local gate results; there is no
   CI to wait on. Not authorized: stop at the open PR and hand it over.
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
