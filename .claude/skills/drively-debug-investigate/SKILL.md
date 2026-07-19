---
name: drively-debug-investigate
description: Use for product misbehavior reported outside the test suite - bugs, regressions, unexpected API responses, mobile crashes, or performance issues - where the tests are green or were never written. Requires evidence and reproduction before code changes. For a test run that is already red or flaky, use drively-test-triage instead.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-scout)
---
# Drively debug and investigate

Do not edit on the first pass.

1. State the observed symptom and expected behavior.
2. Establish a minimal reproduction and affected environment.
3. Gather evidence from code, tests, logs that do not contain secrets, Git history, and API/network behavior.
4. List competing hypotheses and the evidence that would distinguish them.
5. Identify the earliest incorrect state, not only the final visible symptom.
6. Add a failing regression test where practical.
7. Implement the smallest root-cause fix.
8. Run targeted and final verification through `drively-test-and-verify`.
9. Document remaining uncertainty and monitoring needs.

Never read `.env`, browser cookies, production data or private credentials while investigating.
