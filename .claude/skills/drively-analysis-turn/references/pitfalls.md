# Analysis traps already paid for

Read the section for this turn's analysis before running it.

## Every turn

- The worktree isolation check refuses a Bash call in which `git` or `pnpm`
  sits beside a computed value (`$TEMP`, `$(...)`) or inside a compound
  construct: run each git command as its own plain call.
- `C:\tmp` is not writable from this session. Keep the jscpd report, commit
  text and PR body under the worktree's `.claude/runtime/` (ignored by git).
- `validate-doc-paths.mjs` is red in a worktree while `.claude/rules/web-next.md`
  cites `apps/web/.next`, which exists only in the main checkout. That one
  failure does not gate the proposals merge; `validate-proposals-append.mjs` does.
- A skill that appears on disk mid-turn (after the worktree moves to a newer
  `origin/main`) is not in the Skill tool until the next session: read its
  `SKILL.md` directly.
- Several cron fires that queued during one long turn arrive as one message
  with the prompt repeated: that is one turn, not three.
- `drively-security-reviewer` can spend its turn budget before reporting; a
  partial result comes back, and `SendMessage` to the same agent asking for
  the report of what it checked finishes it without repeating the work.

## duplicates

- A clone's fingerprint is a hash of its text, comments included, so editing a
  line inside a baselined clone, or inserting code right before it, turns it
  into a `[NEW]` clone although nothing was copied. The baseline only shrinks:
  the fix is one shared helper, never a new baseline entry.
- `pnpm exec jscpd --update-baseline` also writes the fingerprints of clones
  that are new now. To shrink the baseline after removing a clone: copy the old
  file, run the update, keep only fingerprints present in the old file with
  `min(new, old)` counts, sort the keys.
- Paths in the jscpd JSON report are relative to the scan roots in `.jscpd.json`
  (`src` for web and mobile, `apps` for backend): `features/...` is mobile.

## hygiene

- "Nothing calls it" describes `main`, not the work in flight. Before
  proposing a file, symbol or script as dead, check the open PRs:
  `gh pr list --state open --json number,headRefName,files`. "The only file
  without a test" and "not wired into a gate" can be fixed by an open PR too.
- `git diff origin/main <branch>` measured after something else merged shows
  that change as reverted. Measure before the merge, or read the PR history.

## Counting a pattern

- `drively-scout` answers one narrow question; given a list of patterns to
  count it guesses (35 files reported, 1 real). Count with greps yourself, or
  dispatch one general-purpose Sonnet agent per pattern, and re-count any number
  before it enters a proposal.
- A class of problem becomes two proposals: one that fixes the cases found, and
  one that searches the rest of the code for the same class.
