---
name: drively-migrations
description: Use when a Django model change requires generating, merging, or reviewing database migrations, or when makemigrations reports conflicts or model-state drift in apps/backend.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively migrations

1. After a model change, generate the migration in the container:
   `pnpm nx makemigrations backend`. If it cannot be generated (no container, no
   approval for the operation), stop the slice at `Verification: blocked` and
   open the PR as a draft. A model change without its migration is not a
   complete change.
2. Always check that the state still agrees, through the wrapper's fast lane.
   Pytest migrates an isolated database and will catch the drift:
   `scripts/claude/backend-worktree-check.ps1 test-fast <test for the area you touched>`.
3. A numbering conflict between branches: do not renumber by hand, use
   `makemigrations --merge` and read the plan it generates.
4. Data migration: `RunPython` with a reverse function, models reached only
   through `apps.get_model`, and a test on data that mirrors the production edge
   cases (incomplete records, historical statuses).
5. Before the PR, read the generated SQL for locking operations (a full table
   rewrite, NOT NULL without a default) and describe them under
   `## Ryzyka i ograniczenia`.
6. Never edit a migration that is already on `origin/main`; write a follow-up.

Example input: two branches added `0042_*` in parallel.
Result: a `0043_merge_*` migration, a green `test-fast`, and the risk described
in the PR.
