---
name: drively-test-triage
description: Use when a Drively test run is already red or flaky and the failures need triage - grouping common root causes, distinguishing implementation bugs from stale tests, and re-running the full gate after a fix. For product misbehavior with green tests, use drively-debug-investigate instead.
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---
# Drively test triage

1. Reproduce the failure with the smallest command that shows it (one file, one
   test), keeping the whole traceback. Do not trim it before reading it.
2. Group the failures by common cause (the same exception, the same helper, the
   same fixture) before fixing whichever one is nearest.
3. Decide for each group: an implementation bug, a stale test, or
   non-determinism (time, ordering, shared data). Update a stale test only when
   the product documentation confirms the new behaviour; otherwise it is an
   implementation regression.
4. Flaky: find the source of the non-determinism (frozen time, sort order, data
   isolation). Do not add a retry or a sleep.
5. Write a focused test that reproduces the bug, then fix the cause.
6. After the fix, re-run the whole gate for the area, not just the test you
   repaired: web `pnpm nx check web` plus `pnpm nx test web`; backend the
   wrapper `check` lane; mobile `pnpm nx check mobile` plus
   `pnpm --dir apps/mobile test`.
7. Give numbers in the verification evidence: how many tests failed before, how
   many pass after.

For product bugs with no red tests use `drively-debug-investigate`; this skill
is for tests that are red or unstable.
