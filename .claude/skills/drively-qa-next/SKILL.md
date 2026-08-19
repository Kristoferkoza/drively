---
name: drively-qa-next
description: One turn of an unattended Drively audit session, pick the most stale obszar across every domain, run drively-qa-session against it, and stop so the loop can turn again. Use when running the multi-domain audit without a human present, typically under /loop. Not for picking a domain or obszar interactively (invoke drively-qa-session directly for that).
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill
---
# Drively QA next

**One invocation delivers one obszar and ends.** It does not loop by itself.
The loop is `/loop`, and it turns again only because this skill returned.

Everything that survives a turn lives in `docs/qa/pokrycie.md` and
`docs/qa/znaleziska.md`, never in the conversation. Assume the next turn
remembers nothing.

## 0. Ending a turn is not ending the loop

A finished obszar ends **the turn**. The loop keeps turning. End the loop
only on a condition in §1 or on exit code 1 or 3 in §2. A successful turn is
not on that list.

`/loop <interval> …` re-fires on a timer and needs nothing from you. `/loop
…` with no interval is self-paced: schedule the next turn with
`ScheduleWakeup`, passing the same `/loop` prompt back verbatim, before you
return.

## 1. Stop before starting

Stop, end the loop, report, and select nothing if any of these holds:

- `.claude/runtime/stop-loop` exists.
- `git status --porcelain` on `main` is dirty, or the current branch is not
  `main`.
- `gh pr list --state open --json headRefName --jq '[.[] | select(.headRefName | startswith("claude/qa-"))] | length'`
  is not `0`. `gh pr list --head` filters on an exact ref and would never
  match this pattern; the `--json`/`--jq` form above actually works. An
  open audit PR is a turn that did not land.

## 2. Select

```bash
node scripts/claude/audit-coverage.mjs --refresh --json
node scripts/claude/audit-coverage.mjs --next --json
```

The `--refresh` call is a report only: `--next` already recomputes drift
internally before picking (see `audit-coverage.mjs`'s `runNext`), so
`--refresh`'s output here is for this turn's own transcript, not a
precondition for `--next`.

Read the exit code, not the prose:

| Code | Meaning | Action |
|---|---|---|
| 0 | one obszar, printed as JSON | proceed |
| 3 | nothing selectable, including a table with no parseable rows | end the loop, report the registry is exhausted |
| 1 | `docs/qa/pokrycie.md` could not be read, or its table is structurally broken (a data row without exactly 7 cells, which the script refuses to answer around) | end the loop, print the error |

Never override the answer. If it looks wrong, the fix is a row in
`docs/qa/pokrycie.md`, in its own PR, not a different pick this turn.

## 3. Run the audit

`drively-qa-session`'s own "## 1. Warunki wstępne" requires being on branch
`claude/qa-<data>-<obszar>` before it starts: that is a precondition it
checks, not a step it performs. Create and check out that branch now, this
skill owns that one step and only that one. `<obszar>` is the selected row's
`Obszar` label slugified by the rule stated in that same section: lowercase,
diacritics folded to bare Latin letters, every run of remaining non-`a-z0-9`
characters collapsed to one hyphen, leading and trailing hyphens trimmed
("Cały zakres domeny (prawo)" becomes `caly-zakres-domeny-prawo`). Then
invoke `drively-qa-session` for the selected `domena` and `obszar`, exactly
as a human-supervised session would: this skill does not reimplement the
method, it only orchestrates the turn around it. `drively-qa-session`'s own
"## 6. Koniec" section commits, pushes, and opens the PR: let it do all of
that. Do not commit, push, or create a PR here yourself, and do not
duplicate that section's steps; this skill's next step (§4) picks up only
after that PR already exists.

If the domain needs a running environment (`funkcjonalne-web`,
`funkcjonalne-mobile`, `design`) and it cannot be started, that is a
blocker: leave the obszar untouched, report it, and end the loop. Domains
whose oracle is research- or threshold-driven (the non-`kod` rows in
`docs/qa/README.md`'s "Domeny" table, e.g. `prawo`, `higiena-zaleznosci`,
`wiarygodnosc-testow`) have no such dependency.

## 4. Merge, if safe

`drively-qa-session` finishes with an open PR already created. Find it,
there is exactly one, since §1 already confirmed none was open before this
turn started:

```bash
gh pr list --state open --json number,headRefName --jq '[.[] | select(.headRefName | startswith("claude/qa-"))][0].number'
```

An empty/`null` result here means §3 did not actually produce a PR: stop,
report BLOCKED, and do not proceed to the checks below on a PR that does
not exist.

Only now, against local `HEAD` (which by construction already contains
everything `drively-qa-session` pushed, since nothing pushes a second
time), never before that push exists:

```bash
node scripts/claude/check-audit-pr-scope.mjs --base main
git diff --numstat origin/main...HEAD -- docs/backlog/launch-2026.md
```

The second command matches `check-audit-pr-scope.mjs`'s own resolved-base
convention (`origin/main`, not a possibly-stale local `main`) rather than
inventing a second, weaker one. Read its added/removed line counts: a
newly appended row shows as one added line, a modified row shows as one
removed and one added line; a total higher than two means more than one
row changed.

Both checks must run after `drively-qa-session`'s own commit and push, not
before: a scope check run earlier inspects an empty or stale diff, and
anything committed after an early check would reach `main` unvalidated.
This is why §3 keeps commit/push/PR-creation inside `drively-qa-session`,
running this turn's own scope check against `drively-qa-session`'s
finished, pushed state is the only order that actually validates what gets
merged.

If the scope check fails, the session touched something outside
`docs/qa/**`/`docs/backlog/launch-2026.md`: stop, do not merge, report the
offending paths, and end the loop; this should never happen given the
method is read-only by design, so treat it as a bug in the turn, not a
normal outcome. If the queue-file diff shows more than one changed row,
stop and leave the PR open for the human: a discovery turn graduates at
most one finding to `launch-2026.md`, more rows are out of this mode's
authorized scope even though the path itself is in scope.

Both checks above read local `HEAD`, but `gh pr merge` merges the branch's
remote tip. Those are the same ref only as long as nothing rewrote history
after the push, and this repository's auto-checkpoint hook does exactly that
kind of rewrite (`commit --amend` followed by `git reset` has already made an
already-reviewed commit unreachable once). So confirm the two agree before
merging anything:

```bash
git rev-parse HEAD
gh pr view <N> --json headRefOid -q .headRefOid
```

Different values mean the PR carries something other than what was just
scope-checked: stop, do not merge, report both SHAs, and end the loop. A
human decides what to do with the divergence.

**Merge is authorized for this mode and only this mode**, mirroring the
narrow exception `CLAUDE.md` already grants `drively-next-slice` for code
PRs, this one is strictly smaller in scope, since the checks above just
proved the diff never leaves `docs/qa/**` plus at most one row of the
shared queue file, and that the remote tip is that same diff:

```bash
gh pr merge <N> --squash
```

Anything any of the three checks rejects stops at an open, unmerged PR for
the human.

## 5. End the turn

Leave nothing behind: switch back to `main` (pulling the merge you just
made, if any) so the next turn's §1 check finds a clean `main` on the
correct branch and no PR of this turn's still open. A PR left open for the
human is the one exception: switch back to `main` without it, and leave it
for a person to merge later.

Report, in at most five lines: domain, obszar, PR number (or "not merged"
plus reason), new `Stan` in `pokrycie.md`, count of `PYTANIE`-class findings
added this turn (these accumulate for the human's return; do not summarize
their content here, `znaleziska.md` already holds it).

Keep the loop alive per §0.

## Guardrails

- Never edit an obszar other than the one selected.
- Never lower a `Stan` from `[#]`/`[~]` to `[ ]` to make an obszar look
  unstarted; every row starts `[ ]` once, when its coverage-registry row is
  first created, not on every turn.
- Never install a dependency, seed, or migrate a database that was not
  already running.
- An obszar that cannot be finished without a human decision is not a stop:
  log the undecidable part as `PYTANIE` in `znaleziska.md` and finish the
  turn normally. Discovery rows, unlike implementation rows, are never
  blocked by a missing decision: that is the whole point of this domain
  being autonomy-friendly.
