---
name: drively-stacked-pr
description: Manually use after implementation to split or publish Drively work as small dependent PRs. Enforces claude/* branches, explicit bases, reviewable commits, N3 Git boundaries, and no merge/rebase/force-push/main operations.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively stacked PR

Preconditions:
- working tree and branch are understood;
- all changes belong to one task;
- required checks for the current layer passed;
- branch names are under `claude/*` for autonomous work.

Procedure:
1. Propose the stack before mutating Git: PR purpose, files, base, tests, and dependency.
2. Prefer one independently understandable concern per PR.
3. Create the first branch from the human-approved base; create each later branch from its parent branch.
4. Use Conventional Commits without model-version attribution.
5. Push only the current `claude/*` branch.
6. Create or update a PR with:
   - summary and user impact;
   - exact base/head relationship;
   - tests run and skipped;
   - contract, permission, UX and migration notes;
   - `Depends on #...` when stacked.
7. Stop after PR creation/update. Never merge, mark ready, rebase, force-push, or push to main.

If an existing stack needs history rewriting, stop and ask the human to choose the repair strategy.
