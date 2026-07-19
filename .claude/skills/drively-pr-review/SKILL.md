---
name: drively-pr-review
description: Manually run a comprehensive final review of a Drively PR or stack. Coordinates project review, tests, security, UX, motion and simplification without running every expensive plugin on every edit.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-reviewer), Agent(drively-security-reviewer)
---
# Drively PR review

1. Read the PR diff, base, dependency chain and checks. Treat one PR as one review
   unit; do not review a whole multi-PR stack as one combined diff.
2. Judge scope by coherence, not size: a PR mixing unrelated concerns should be
   split before the substantive review, while a large but single-purpose change
   is reviewed as it stands.
3. Run `drively-test-and-verify` for affected projects.
4. Run `drively-reviewer` for correctness and architecture.
5. Add conditional review lanes:
   - security reviewer for auth, permissions, payments, PII, uploads, commands or dependencies;
   - Playwright and design review for user-facing web changes;
   - web motion audit for substantial web animation;
   - `drively-mobile-animation` review for mobile motion/gestures;
   - API contract review for endpoint/schema changes.
6. Use one cleanup lane by default:
   - Ponytail review for scope/YAGNI and unnecessary architecture; or
   - `code-simplifier` for localized readability after tests pass.
   Do not run both mechanically unless the diff genuinely needs both.
7. Optionally invoke the official `code-review` plugin for high-risk PRs; it is expensive and should not run after every tiny change.
8. Resolve blocking findings, rerun affected checks, and publish a concise review report.

The review never merges or changes branch protection.
