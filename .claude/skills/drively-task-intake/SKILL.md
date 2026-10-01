---
name: drively-task-intake
description: Use when selecting or starting a Drively task - checking dependencies and required gates, bounding scope, choosing verification, and recording why this task and not others.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively task intake

Do this before the first commit of a new task. The column names below are
quoted from `docs/backlog/zadania.md`, which is Polish, so they stay in Polish.
Inside `drively-next-slice`, selection and gates are its §2 and §3: skip steps
1 to 4 here, and never skip a row there.

1. Read the task row in `docs/backlog/zadania.md` and only the document its
   `Spec` column names. Order in the file is the priority, so do not go looking
   for a row that seems more important than the first unblocked one.
2. **The autonomy gate, the `Bez człowieka` column.** `nie` means the task needs
   a human decision before it starts (choosing a vendor, a legal ruling, a
   purchase): **do not start without one**, write down why and take the next
   row. `częściowo` means start only the part that is not waiting on a decision,
   and name the boundary. `tak` means you may start on your own.
3. **Dependencies are read by absence.** The `Zależy od` column lists IDs that
   **still have a row**, which is to say are still unfinished. A task with a
   non-empty column is blocked. `—` means no dependency, not "unknown". A
   finished task disappears from the file together with its ID in everybody
   else's `Zależy od`, and that disappearance is the only signal that a
   dependency is closed.
4. Gates: `node scripts/claude/required-checks.mjs --task <ID>`. It reads the
   gates from the row's last column and does not guess them from the ID prefix.
   Take a task that needs browser QA only when Playwright works
   (`node scripts/claude/diagnose-playwright-mcp.mjs` reports `status: ok`); no
   gate means skip the task, write down why, take the next one. The command
   exits `exit 1` when the ID has no row: that is a typo, not a green light.
5. Scope: write down what is in, and what is explicitly out (opportunistic
   fixes, refactors, neighbouring screens). What is out of scope stays out of
   the PR.
6. **A task is delivered whole.** There is no slice counter. If the scope really
   does contain separate concerns (a data contract before the mutation, a shared
   refactor before its consumers), **split the row into two rows in the file, in
   the first PR**, and deliver the first one, rather than delivering half of
   one.
7. Risk: school data and permissions go to `drively-school-permissions`; the API
   contract to `drively-api-contract`; migrations to `drively-migrations`; auth
   and personal data mean planning for `drively-security-reviewer`.
8. Tests and browser QA:
   `node scripts/claude/required-checks.mjs --files <the files you plan to touch>`
   shows the minimum gates. You may add tests; you may not skip a gate.
9. **A finished task is deleted from `docs/backlog/zadania.md`**, together with
   its ID in every other row's `Zależy od`. The proof is the pull request number
   in the history, not a status column. Forgetting the second half fails the
   validator. `check-pr-content.mjs` rejects a PR whose slice does not touch
   that file.
10. Avoid colliding on files with open PRs:
    `gh pr list --state open --json number,headRefName` then
    `gh pr view <n> --json files`.

Result: one task with a closed scope, its verification gates, and a written
reason for choosing it over the others.
