---
name: drively-seed-demo-data
description: Manually use to inspect or plan Drively demo/seed data changes. The existing seed_demo_data command resets demo records and has no dry-run, so execution always requires explicit human approval and is forbidden in night sessions.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively seed and demo data

Default behavior is analysis only.

1. Inspect the management command and relevant builders before proposing changes.
2. Describe exactly which users, schools, courses, offers and related records are created, updated or reset.
3. Verify environment and database target without reading secret files.
4. Prefer adding deterministic tests around builders before changing data generation.
5. Present an execution plan and expected destructive effects.
6. Run `seed_demo_data` only after explicit human approval in an interactive session.
7. Never run it in night mode, CI, production, or against an unidentified database.
8. After an approved local run, verify representative accounts and relationships and report the result.

This restriction covers direct management-command execution against application
data. It does not prohibit pytest tests that invoke the command internally against
an isolated test database. Night workers run those tests through the repository's
backend worktree wrapper and never call `seed_demo_data` themselves.

## Regression knowledge

Apply the seed-data regression rules from `.claude/rules/demo-data.md` when
designing or reviewing seed changes: local-date (Europe/Warsaw) anchoring instead
of UTC, instructor vacations respected by generated lessons, students without an
assigned instructor as a supported case, stable business signatures instead of
primary keys, registered side effects, and idempotent re-runs that never accrete
duplicates. A seed change without a deterministic pytest covering these cases is
incomplete.
