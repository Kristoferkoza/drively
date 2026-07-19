---
name: drively-seed-demo-data
description: Use to inspect, plan or run Drively demo/seed data changes. Running seed_demo_data against the local development database is allowed - typically to prepare data before a Playwright session. It resets demo records and has no dry-run, so confirm the database target first and never point it at production or an unidentified database.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively seed and demo data

Running the seed locally is allowed; changing what it generates is the part that
needs care.

1. Inspect the management command and relevant builders before proposing changes.
2. Describe exactly which users, schools, courses, offers and related records are created, updated or reset.
3. Verify the database target before running — without reading secret files. The
   local compose database is fair game; anything else is not.
4. Prefer adding deterministic tests around builders before changing data generation.
5. When preparing data for a Playwright session, run the seed and then verify
   representative accounts and relationships before driving the browser.
6. Never run it in CI, against production, or against a database you have not identified.
7. Changing the generated data is a code change: describe the destructive effects
   and cover the new shape with a deterministic test.

Direct execution against application data is separate from pytest tests that
invoke the command internally against an isolated test database. Automated test
runs go through the repository's backend worktree wrapper and never call
`seed_demo_data` themselves.

## Regression knowledge

Apply the seed-data regression rules from `.claude/rules/demo-data.md` when
designing or reviewing seed changes: local-date (Europe/Warsaw) anchoring instead
of UTC, instructor vacations respected by generated lessons, students without an
assigned instructor as a supported case, stable business signatures instead of
primary keys, registered side effects, and idempotent re-runs that never accrete
duplicates. A seed change without a deterministic pytest covering these cases is
incomplete.
