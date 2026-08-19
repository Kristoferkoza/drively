# §4, mechanika: Merge, if safe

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

If the scope check fails, the session touched something outside its own
`docs/qa/sesje/<data>-<domena>-<obszar>.md` and `docs/backlog/launch-2026.md`:
stop, do not merge, report the offending paths, and end the loop; this
should never happen given the method is read-only by design, so treat it as
a bug in the turn, not a normal outcome. If the queue-file diff shows more
than one changed row, stop and leave the PR open for the human: a discovery
turn graduates at most one finding to `launch-2026.md`, more rows are out of
this mode's authorized scope even though the path itself is in scope.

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
proved the diff never leaves the session's own `docs/qa/sesje/` file plus
at most one row of the shared queue file, and that the remote tip is that
same diff:

```bash
gh pr merge <N> --squash
```

Anything any of the three checks rejects stops at an open, unmerged PR for
the human.
