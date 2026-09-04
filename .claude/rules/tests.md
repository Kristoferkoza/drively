---
paths:
  - "apps/web/tests/**"
  - "apps/backend/tests/**"
  - "apps/mobile/**/*.test.*"
  - "scripts/claude/**/*.test.mjs"
  - ".claude/hooks/**/*.test.mjs"
---
# Tests

- Never weaken an assertion or delete a test to make it pass. A regression
  encoded in a test does not overrule documented product intent; explain the
  conflict first.
- Smallest test aimed at the change first, then the app's whole gate. Do not
  report a test as passing without having watched it run.
- Web: `node:test`, one directory per domain under `apps/web/tests/**`, no
  rendered-component tests, pure logic only (URL builders, formatting, parsing,
  state transitions).
- Backend: pytest per area in `apps/backend/tests/<area>/`, helpers in
  `tests/helpers/`. The fast SQLite lane is `test-fast`; the full PostgreSQL
  lane is `test` and runs before merging a change that touches queries or
  migrations.
- Agent automation tests (`scripts/claude/*.test.mjs`, `.claude/hooks/*.test.mjs`)
  are plain Node scripts with no framework: deterministic PASS/FAIL cases and a
  non-zero exit code on failure.
- Diagnose a flaky test through `drively-test-triage`. Do not add a retry or a
  sleep, find the non-determinism.
