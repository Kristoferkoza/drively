---
name: drively-pr-review
description: Manually run a comprehensive final review of a Drively PR or stack. Coordinates project review, tests, security, UX, motion and simplification without running every expensive plugin on every edit.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-reviewer), Agent(drively-security-reviewer)
---
# Drively PR review

1. Read the PR diff, base, dependency chain and checks.
2. Run `drively-test-and-verify` for affected projects.
3. Run `drively-reviewer` for correctness and architecture.
4. Add conditional review lanes:
   - security reviewer for auth, permissions, payments, PII, uploads, commands or dependencies;
   - Playwright and design review for user-facing web changes;
   - web motion audit for substantial web animation;
   - `drively-mobile-animation` review for mobile motion/gestures;
   - API contract review for endpoint/schema changes.
5. Use one cleanup lane by default:
   - Ponytail review for scope/YAGNI and unnecessary architecture; or
   - `code-simplifier` for localized readability after tests pass.
   Do not run both mechanically unless the diff genuinely needs both.
6. Optionally invoke the official `code-review` plugin for high-risk or broad PRs; it is expensive and should not run after every tiny change.
7. Resolve blocking findings, rerun affected checks, and publish a concise review report.

The review never merges or changes branch protection.
