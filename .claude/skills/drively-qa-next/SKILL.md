---
name: drively-qa-next
description: One turn of an unattended Drively audit session, pick the most stale obszar across every domain, run drively-qa-session against it, and stop so the loop can turn again. Use when running the multi-domain audit without a human present, typically under /loop. Not for picking a domain or obszar interactively (invoke drively-qa-session directly for that).
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Edit, Write, Skill
---
# Drively QA next

**One invocation delivers one obszar and ends.** It does not loop by itself.
The loop is `/loop`, and it turns again only because this skill returned.

A turn's own written record lives in one file, `docs/qa/sesje/<data>-<domena>-
<obszar>.md` (`drively-qa-session`'s only write target since 2026-08-19).
This skill folds it into `docs/qa/pokrycie.md` and `docs/qa/znaleziska.md`
itself, via `drively-qa-consolidate`, before ending the turn (§4a): without
that step `pokrycie.md`'s row for this obszar never updates, and the next
turn's `--next` would pick the exact same obszar again, forever. Assume the
next turn remembers nothing beyond what these files hold.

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

Full mechanics, exact commands and why each check runs in this order:
[`references/merge-jesli-bezpieczny.md`](references/merge-jesli-bezpieczny.md).
Short version: find the PR `drively-qa-session` just opened, run
`check-audit-pr-scope.mjs` plus the queue-diff check against local `HEAD`,
confirm local `HEAD` matches the PR's remote `headRefOid`, then
`gh pr merge <N> --squash`. **Merge is authorized for this mode and only this
mode**, mirroring the narrow exception `CLAUDE.md` grants `drively-next-slice`
for code PRs. Anything any check rejects stops at an open, unmerged PR for
the human.

## 4a. Consolidate

Only after a merge in §4: `pokrycie.md` still shows this obszar exactly as
it did before the turn, because `drively-qa-session` never touches it
directly. Invoke `drively-qa-consolidate` now, for this one just-merged
session file. Skip this step entirely if §4 left the PR open for the human;
consolidating an unmerged session's findings would fold in something not
actually on `main`.

**The merge exception in §4 does not extend to the consolidation PR.**
`drively-qa-consolidate` opens its PR and stops there by its own rule (its
SKILL.md, „Merge tego PR-a nie jest objęty wyjątkiem bez nadzoru"); this skill
does not override that. §4's own turn still counts as landed and reported
normally. The **next** turn's §1 will find that open `claude/qa-*`
consolidation PR and stop the loop for a human, exactly as it would for any
other unmerged audit PR: this is the correct, safe behaviour, not a bug to
work around, until the owner decides to extend the standing exception to
cover consolidation too.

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
