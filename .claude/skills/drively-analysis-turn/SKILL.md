---
name: drively-analysis-turn
description: One turn of the parallel analysis session, run one static analysis (a risk-ranked review of what the delivery loop merged when one is due, otherwise school isolation, web and backend contract drift or feature-doc drift in rotation, with duplicates weekly and dependency advisories daily), append confirmed findings to docs/backlog/propozycje.md and self-merge that append. Use under /loop in a second session that works in its own git worktree beside drively-next-slice. Never touches the task queue.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, ScheduleWakeup, Agent(drively-reviewer), Agent(drively-security-reviewer), Agent(drively-scout), Agent(Explore), Skill
disallowed-tools: AskUserQuestion, Workflow
---
# Drively analysis turn

**One invocation runs one analysis and ends.** A second session repeats it
under `/loop`, in parallel with the delivery loop (`drively-next-slice`). The
delivery loop owns the main checkout, its ports, its database and
`docs/backlog/zadania.md`; this session owns a git worktree and appends to
`docs/backlog/propozycje.md`, which the owner also edits when triaging.

Findings are proposals, not tasks: the owner moves an accepted one into the
queue. The delivery loop has no reviewer of its own, so the review of what it
merged is this session's first duty. A turn that finds nothing is a good turn.

## 0. Ending a turn is not ending the loop

End the loop only on a condition in §1. A turn with no findings, or a finished
one, hands control back; on a self-paced `/loop`, schedule the next turn with
`ScheduleWakeup` before returning.

## 1. Stop before starting

Stop, **end the loop**, report, and do nothing else if any of these holds.
Every git or gh command in this skill is its own plain call in Bash: the
worktree isolation check refuses git inside a compound command, and PowerShell
strips the quotes inside a `--jq` filter.

- The session is not in a worktree: `git rev-parse --git-dir` equals
  `git rev-parse --git-common-dir`.
- `<main>/.claude/runtime/stop-analysis` exists, where `<main>` is the parent of
  the path `git rev-parse --path-format=absolute --git-common-dir` prints; test
  it with `test -e <path> && echo STOP || echo GO`.
- `git status --porcelain` in the worktree is not empty.
- `gh pr list --state open --search "head:claude/analysis-" --json number --jq length`
  is not `0`: the previous turn did not land.
- `git branch --list "claude/analysis-*"` prints a branch: a turn that committed
  and never published. Name it in the report; the owner decides.
- The state's `failures` is 3 or more.

## 2. Sync, read the state, pick the analysis

```bash
git fetch -q origin
git switch -q --detach origin/main
```

State lives in `.claude/runtime/analysis-state.json` inside the worktree
(ignored by git). Missing file: rebuild it from the newest `Analysis-state:`
line on `main` (`git log origin/main --grep "Analysis-state:" -1 --format=%b`);
no such line: every cursor empty and `failures: 0`.

```json
{"last": "contract", "reviewedMergedAt": "2026-10-11T18:49:12Z", "isolationCursor": "schools/api/lessons.py", "contractCursor": "apps/web/src/lib/api/lessons.ts", "docsCursor": "docs/features/school-lessons.md", "duplicatesAt": "2026-10-08", "dependenciesAt": "2026-10-11", "failures": 0}
```

Take the first that applies; it is this turn's only analysis:

1. **loop-review** when a risky merged PR is unreviewed (the listing rule in
   the reference);
2. **dependencies** when `dependenciesAt` is not today;
3. **duplicates** when `duplicatesAt` is 7 or more days back;
4. otherwise the rotation after `last`: `isolation` → `contract` → `hygiene` →
   `isolation`.

How each one runs, its cursor and what counts as a finding is in
[references/analyses.md](references/analyses.md); the traps already paid for
are in [references/pitfalls.md](references/pitfalls.md). Read the section for
this turn's analysis in both before running it.

## 3. Run it, statically

Allowed: reading files, `git`, `gh`, grep, `pnpm exec jscpd` and
`node scripts/claude/validate-*.mjs`. Not allowed: podman or any test lane, dev
servers, browsers, installing anything, `npx`. If `node_modules` is missing in
the worktree, link the main checkout's once, from PowerShell:
`New-Item -ItemType Junction -Path <worktree>\node_modules -Target <main>\node_modules`.

Subagents are read-only. Pass `model` explicitly, forbid edits, git state
changes, `npx` and installs in the prompt, and verify every finding they return
yourself before it becomes a proposal.

As soon as the analysis has run, before anything is published, write the state:
the cursor advanced past what was analysed, `last` set for a rotation step, the
timer date set for a timed one, and `failures` raised by one. §6 resets it. A
refused call around the merge must not strand the cursor.

## 4. Keep only what earns a row

Count the rows in "Do decyzji" first. At 15 or more, keep only findings that
break a surface live in the pilot (a wrong number, a refused or lost write, a
read across schools, a server error); the rest waits for the owner's triage.

At most five proposals per turn. Each one:

- rests on evidence you opened this turn (`path:line`), not on a subagent's word;
- still holds on the `origin/main` fetched this turn and is not addressed by an
  open PR (`gh pr list --state open --json number,files`);
- is not already covered: grep `zadania.md` and both sections of
  `propozycje.md` by symptom and by file path, treat a line in "Odrzucone" as a
  standing no, and for a class of problem check with `git log origin/main -S`
  that no merged PR already removed it elsewhere;
- is one coherent change with a criterion someone can check, in Polish like the
  rest of `docs/backlog`, with no `|` inside a cell and no long dash;
- starts its cell with `[pilot]` or `[wyłączone]` (marketplace and Strefa
  Kierowcy are off: `FEATURE_MARKETPLACE`, `FEATURE_DRIVER_ZONE`), and one that
  needs a decision continues with `PYTANIE: <one question>` and the options.

Nothing left: skip §5 and §6, set `failures` to 0, report, end the turn.

## 5. Append

```bash
git fetch -q origin
git switch -c claude/analysis-<YYYYMMDD-HHMM>-<analysis> origin/main
```

Branch from the `origin/main` fetched now, not at the start of the turn, so the
owner's triage during a long analysis does not conflict. `<analysis>` is the
English name from §2: the guard refuses a non-ASCII branch name.

Row format, one line each, appended right after the last row of the
"Do decyzji" table:

```text
| P-<YYYYMMDD>-<HHMM><n> | <duplikat|usterka|izolacja|higiena|zależność> | **<Objaw.>** <co zrobić, kryterium> | `<path:line>`, `<path:line>` | <PREFIKS> | <YYYY-MM-DD> |
```

`<HHMM>` is the time in the branch name and `<n>` counts from 1 within the turn,
so a number is never reissued after the owner empties the table. Edit the file;
the checkpoint hook commits it as `wip`. Do not fold history locally: the squash
merge gives `main` one commit.

## 6. Verify, publish, merge

```bash
node scripts/claude/validate-proposals-append.mjs --base origin/main
```

Green, then write two files under `.claude/runtime/`, named after the branch so
no earlier turn's file is overwritten: a Polish PR body (`## Cel`,
`## Zakres zmian`, `## Dowody weryfikacji`, `## Ryzyka i ograniczenia`; no
`Backlog-status`, this is not a slice) and an English merge body naming what
was analysed, with a last line `Analysis-state: <the state JSON>`. A Polish
label in the merge body goes in backticks, or the guard refuses it.

```bash
git push -q -u origin claude/analysis-<YYYYMMDD-HHMM>-<analysis>
gh pr create --base main --title "docs(backlog): propose <n> <analysis> findings" --body-file <PR body>
git rev-parse HEAD
gh pr merge <N> --squash --subject "docs(backlog): propose <n> <analysis> findings (#<N>)" --body-file <merge body> --match-head-commit <sha>
```

One call each. `<N>` is the number `gh pr create` printed and `<sha>` the one
`git rev-parse` printed: read them, then merge. A guessed number merges the
wrong PR, and the permission classifier then refuses the rest of the turn.

Which validators gate this merge is written in the analysis exception of the
root `CLAUDE.md` and nowhere else. A PR that fails it, or does not merge
cleanly, stays open for the owner, and the next turn stops on it in §1.

Merged: set `failures` to 0 in the state file, then clean up with
`git fetch -q origin`, `git switch -q --detach origin/main`,
`git branch -D <branch>` and `git push -q origin --delete <branch>`.

## 7. End the turn

Report in at most four lines: the analysis and its target (PR range, module,
schema or document), the proposals added by number or "none", the PR number,
and for loop-review how many risky PRs remain unreviewed.

## Guardrails

- Never edit `docs/backlog/zadania.md`, and never change an existing line of
  `propozycje.md`: moving, accepting and rejecting are the owner's.
- Never push a branch outside `claude/analysis-*`, and never merge any other PR.
- Never start podman, a test lane, a dev server or a browser.
- Never remove this worktree: the state file lives in it. Leave it with
  `ExitWorktree` and `action: "keep"`.
- A finding that needs a decision is still a proposal; the owner decides.
