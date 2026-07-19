---
name: drively-stacked-pr
description: Publish one bounded Drively slice as part of a real dependent PR stack without waiting for parent merge.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively stacked PR

Use the packet's explicit `branch_name`, `base_ref`, `pr_base`, and `parent_pr`.

## Rules

- Only the first PR of an empty autonomous train branches from `origin/HEAD`.
- Every later PR branches from `origin/<immediate previous train branch>` and targets that branch, even when it is slice `01` of a different backlog item.
- Never create sibling autonomous branches from the same parent.
- Never wait for a parent PR to merge before implementing the next train PR.
- Branch convention: `claude/<task-id>/<NN>-<slug>`.
- Every PR is one code-review unit delivering real working behavior: the change,
  its tests and its documentation, complete enough that merging it leaves the
  product working. Size is not a gate — split on separate concerns, never to hit
  a line count.
- Keep direct tests with the implementation.
- Only a final slice with required verification passed marks the backlog item
  complete. Blocked or failed verification keeps the backlog status blocked.
- Use an exact total in `Slice: n/total`; do not publish `n/?` for newly started
  work.
- Write the PR description and narrative headings in Polish. Never add a
  `Co-Authored-By` trailer or another AI authorship attribution to a commit or PR.
- Never rebase, force-push, merge, or push to a protected branch.

## Procedure

1. Fetch remote metadata.
2. Confirm the worktree is clean.
3. Create the packet branch from the packet base.
4. Implement and verify one coherent slice.
5. Commit before optional review/polish once code and direct tests form a coherent checkpoint.
6. After committing all intended changes, confirm the slice is self-contained: it works, its tests pass, and nothing in it waits on a follow-up PR to make sense.
7. Save the Polish PR description under the ignored `.claude/handoffs/`
   directory, never as an untracked file in the worktree root, and run
   `node scripts/claude/check-pr-content.mjs --base <pr_base> --body-file <path>`.
8. Push only the current `claude/*` branch.
9. Create a ready PR with `--body-file <path>` when required checks passed;
   otherwise create a draft PR with `Backlog-status: blocked`, a concrete
   `Next-slice`, and the reason verification is blocked.
10. Include summary, exact base/head, tests, risks, and this metadata:

```text
Stack-ID: <task-id>
Slice: <n>/<exact-total>
Base-branch: <pr_base>
Depends-on: <PR number or none>
Backlog-status: in-progress|complete|blocked
Next-slice: <one concrete sentence or none>
Verification: passed|blocked|failed
Subagents-used: <names or none>
```

Add a Polish `## Dowody weryfikacji` section with exact commands and concise
observed results. Do not ask the human to approve routine stack continuation. If a
product/security/migration decision blocks the slice, return a durable blocked
result and surface it so the next session can pick independent work.

## Final delivery checklist

Immediately before `gh pr create`, confirm:

1. `git status --short` shows no accidental or generated files staged; the diff
   contains only this slice's scope.
2. `git diff <pr_base>...HEAD --stat` matches the declared scope; no opportunistic
   refactors or unrelated config edits.
3. A model change ships with its migration; a behavior change ships with its
   direct tests; a user-facing web change ships with browser verification
   evidence.
4. The PR base is exactly the packet `pr_base`; the branch tracks `origin`.
5. `## Ryzyka i ograniczenia` names the rollback path (usually: revert the PR;
   for migrations name the reverse migration).
6. Documentation affected by the behavior is updated in the same slice.
