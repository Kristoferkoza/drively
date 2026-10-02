---
name: drively-analysis-turn
description: One turn of the parallel analysis session, run one static analysis from a fixed rotation (duplicates, review of what the delivery loop merged, school isolation, docs and dead code, dependency vulnerabilities), append confirmed findings to docs/backlog/propozycje.md and self-merge that append. Use under /loop in a second session that works in its own git worktree beside drively-next-slice. Never touches the task queue.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Agent(drively-reviewer), Agent(drively-security-reviewer), Agent(drively-scout), Skill
disallowed-tools: AskUserQuestion, Workflow
---
# Drively analysis turn

**One invocation runs one analysis and ends.** A second session repeats it
under `/loop`, in parallel with the delivery loop (`drively-next-slice`). The
delivery loop owns the main checkout, its ports, its database and
`docs/backlog/zadania.md`; this session owns a git worktree and
`docs/backlog/propozycje.md`, and the two never write the same file.

Findings are proposals, not tasks: the owner moves an accepted one into the
queue. A turn that finds nothing worth proposing is a good turn.

## 0. Ending a turn is not ending the loop

End the loop only on a condition in §1 or on the third failed turn in a row
(§7). A turn with no findings, or a finished one, hands control back; on a
self-paced `/loop`, schedule the next turn with `ScheduleWakeup` before returning.

## 1. Stop before starting

Stop, **end the loop**, report, and do nothing else if any of these holds:

- The session is not in a worktree: `git rev-parse --git-dir` equals
  `git rev-parse --git-common-dir`. Running in the main checkout would collide
  with the delivery loop.
- `<main>/.claude/runtime/stop-analysis` exists, where `<main>` is the parent of
  the path `git rev-parse --path-format=absolute --git-common-dir` prints; test
  that file in a second, plain call.
- `git status --porcelain` in the worktree is not empty.
- A PR with a `claude/analysis-` head is open
  (`gh pr list --state open --json headRefName --jq '[.[] | select(.headRefName | startswith("claude/analysis-"))] | length'`):
  the previous turn did not land.

## 2. Sync and pick the analysis

```bash
git fetch -q origin && git switch -q --detach origin/main
```

State lives in `.claude/runtime/analysis-state.json` inside the worktree
(ignored by git). Missing file: start with `duplicates`, no cursors, `failures: 0`.

```json
{"last": "isolation", "reviewedThrough": 1549, "isolationCursor": "apps/backend/apps/schools/api/leads.py", "docsCursor": "docs/development/architecture.md", "failures": 0}
```

Rotation, one step per turn: `duplicates` → `loop-review` → `isolation` →
`hygiene` → `dependencies` → `duplicates`. Write the state back as soon as the analysis has
run, before anything is published, whether or not anything was proposed: a
refused call around the merge must not strand the cursor, and an unmerged PR
already stops the next turn in §1.

## 3. Run it, statically

Allowed: reading files, `git`, `gh`, grep, `pnpm exec jscpd` and
`node scripts/claude/validate-dependency-audit.mjs`. Not allowed:
podman or any test lane, dev servers, browsers, installing anything, `npx`.
Those belong to the delivery loop or need the owner. If `node_modules` is
missing in the worktree, link the main checkout's once, from PowerShell
(`mklink` from Git Bash gets its switch mangled):
`New-Item -ItemType Junction -Path <worktree>\node_modules -Target <main>\node_modules`.
Before a worktree is ever removed, drop the link alone with
`cmd /c rmdir <worktree>\node_modules`, so no recursive delete follows it into
the main checkout.

Subagents are read-only, and the publication guard holds the drively ones to
reads. Pass `model` explicitly, forbid edits, git state changes, `npx` and
installs in the prompt, and verify every finding they return yourself before it
becomes a proposal. The traps each analysis has already hit are in
[references/pitfalls.md](references/pitfalls.md); read the section for this
turn's analysis before running it.

- **duplicates**: `pnpm exec jscpd --reporters json --output .claude/runtime/jscpd-analysis`,
  then read `jscpd-report.json` (`duplicates[]`, file names relative to the
  roots in `.jscpd.json`, resolve them with Glob). Take the largest clones
  whose files no row in `zadania.md` or `propozycje.md` already names. Read both
  sides: propose only the same behaviour written twice (one helper, component
  or base would serve both), never incidental likeness such as field lists,
  choices or configuration, and never a web and mobile pair (see pitfalls).
  Prefix `WZOR`.
- **loop-review**: merged PRs after `reviewedThrough` whose head starts with
  `claude/` but not `claude/analysis-`
  (`gh pr list --state merged --base main --limit 30 --json number,headRefName,title`),
  at most five per turn, oldest first. For each, one `drively-reviewer`
  (`model: sonnet`) on `gh pr diff <N>`: correctness, a changed contract, a
  missing test for new logic. Prefix `QA`. Set `reviewedThrough` to the highest
  PR reviewed. With no state yet, start five PRs back.
- **isolation**: the next file after `isolationCursor` among
  `apps/backend/apps/*/api/**/*.py` (sorted, `__init__.py` skipped, wrapping).
  One `drively-security-reviewer` (`model: opus`) on that module and the
  services and selectors it calls: a read filtered by school and nothing
  narrower, an object looked up by a client-supplied id, a permission read
  other than through `has_school_permission`, a write the interface guards
  but the service does not. Prefix `QA`.
- **hygiene**: the next file after `docsCursor` among `docs/development/*.md`.
  Check every concrete claim it makes (a path, a name, a rule, a count)
  against the code, and in the code it names look for symbols nothing
  references and modules no test imports. Prefix `DOC` for a false sentence,
  `DEBT` for dead code or a missing test.
- **dependencies**: `node scripts/claude/validate-dependency-audit.mjs --json`,
  which runs `pnpm audit` and asks OSV.dev about `requirements.lock`; a network
  failure is a turn that could not finish (§7). The delivery loop runs it only
  when a PR touches dependencies, so an advisory published for a package
  nobody changed surfaces here or nowhere. Take `blocking` (high and critical,
  not in `ACCEPTED_ADVISORIES`), drop every advisory whose ID or CVE already
  appears in `zadania.md` or either section of `propozycje.md`, and write one
  row per package: the advisory IDs as evidence, the pinned or installed
  version, and a criterion of either the fixed version or an accepted exception
  with a reason. The fix is an install, so it waits for the owner. Kind
  `zależność`, prefix `NARZ`.

## 4. Keep only what earns a row

At most five proposals per turn. Each one:

- rests on evidence you opened this turn (`path:line`), not on a subagent's word;
- is not already covered: grep `zadania.md` and both sections of
  `propozycje.md` by symptom and by file path, and treat a line in
  "Odrzucone" as a standing no;
- is one coherent change with a criterion someone can check, written in Polish
  like the rest of `docs/backlog`, with no `|` inside a cell and no long dash.

Nothing left: skip §5 and §6, write the state, report, end the turn.

## 5. Append

Row format (one line each, appended after the last row of "Do decyzji"):

```text
| P-<YYYYMMDD>-<n> | <duplikat|usterka|izolacja|higiena|zależność> | **<Objaw.>** <co zrobić, kryterium> | `<path:line>`, `<path:line>` | <PREFIKS> | <YYYY-MM-DD> |
```

`<n>` continues from the highest number already used for that date.

```bash
git switch -q -c claude/analysis-<YYYYMMDD-HHMM>-<analysis>
```

`<analysis>` is the English rotation name from §3 (`dependencies`, not the
row's Polish kind `zależność`): the guard refuses a non-ASCII branch name and a
Polish commit subject. Edit `docs/backlog/propozycje.md`; the checkpoint hook
commits it as `wip`. Do not fold history locally: the squash merge in §6 gives
`main` one commit, and its `--subject` and body carry the English message
(`docs(backlog): propose <n> <analysis> findings`, a body naming what was analysed).

## 6. Verify, publish, merge

```bash
node scripts/claude/validate-proposals-append.mjs --base origin/main
```

Green, then push and open the PR with a Polish body (`## Cel`,
`## Zakres zmian`, `## Dowody weryfikacji`, `## Ryzyka i ograniczenia`; no
`Backlog-status` metadata, this is not a slice) and merge it:

```bash
git push -q -u origin HEAD
gh pr create --base main --title "<commit subject>" --body-file <path>
gh pr merge <N> --squash --subject "<commit subject> (#<N>)" --body-file <English body>
```

`<N>` is the number `gh pr create` printed: read it, then merge in a separate
call. Creating and merging in one batch merges a guessed number, and the
permission classifier then refuses the rest of the turn as a merge without
review.

Which validators gate this merge is written in the analysis exception of the
root `CLAUDE.md` and nowhere else. A PR that fails it, or does not merge
cleanly, stays open for the owner, and the next turn stops on it in §1.

Clean up: `git fetch -q origin`, `git switch -q --detach origin/main`,
`git branch -D <branch>`, `git push -q origin --delete <branch>`.

## 7. End the turn

Report in at most four lines: the analysis and its target (PR range, module
or document), the proposals added by number or "none", the PR number.

A turn that could not finish (a validator it could not satisfy, a merge that
failed, a tool that errored) increments `failures`; a finished turn resets it
to 0. The third failure in a row ends the loop, because the rotation is then
failing on something only the owner can see.

## Guardrails

- Never edit `docs/backlog/zadania.md`, and never change an existing line of
  `propozycje.md`: moving, accepting and rejecting are the owner's.
- Never push a branch outside `claude/analysis-*`, and never merge any other PR.
- Never start podman, a test lane, a dev server or a browser.
- A finding that needs a decision is still a proposal; the owner decides.
