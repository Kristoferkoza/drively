# Analysis traps already paid for

Read the section for this turn's analysis before running it.

## Every turn

- The worktree isolation check also refuses a Bash call in which `git` or
  `pnpm` sits beside a computed value (`$TEMP`, `$(...)`).
- A finding can be fixed by the delivery loop between proposal and triage:
  P-20260927-19 was fixed by #1656 three hours after it was proposed. That is
  why §4 re-checks against the `origin/main` fetched in the same turn.
- `C:\tmp` is not writable from this session. Keep the jscpd report, commit
  text and PR body under the worktree's `.claude/runtime/` (ignored by git).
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
- Shrink the baseline after removing a clone with
  `node scripts/claude/validate-code-duplication.mjs --shrink-baseline`, never
  `pnpm exec jscpd --update-baseline`, which records new and cross-app clones.
- One jscpd run over `.jscpd.json` scans all apps together, and its largest
  clones are web and mobile pairs (`lib/...` beside `lib/...`): the contract
  both clients mirror, never a proposal. Scanning per group avoids them.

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
  dispatch one `Explore` agent (`model: sonnet`) per pattern, and re-count any number
  before it enters a proposal.
- A class of problem becomes two proposals: one that fixes the cases found, and
  one that searches the rest of the code for the same class.
