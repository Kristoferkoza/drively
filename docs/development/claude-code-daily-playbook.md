# Drively Claude Code daily playbook

## Small feature
1. Read nearest CLAUDE file.
2. Use `drively-repo-orientation` only if the area is unfamiliar.
3. Implement with Sonnet.
4. Run `drively-test-and-verify`.
5. Use `drively-reviewer`; run official code-review only if risk/scope warrants it.
6. Use `drively-stacked-pr` to publish.

## Large feature requiring a plan
1. `drively-planner` on Opus/Fable.
2. Review scope, API/permission impacts, stacked PR sequence and verification.
3. Implement each layer with Sonnet.
4. Run contract/permission skills as relevant, then tests and PR review.

## Port web behavior to mobile
1. `drively-mobile-parity`.
2. `drively-api-contract` if the existing API is insufficient or changes.
3. Relevant Expo skill for SDK 54/Router/native APIs.
4. Implement native navigation and interaction.
5. `drively-mobile-animation` for motion/gestures.
6. Mobile checks, Jest and device verification; then PR review.

## Animated web screen
1. `frontend-design` for substantial authoring, or the selected Impeccable command after pilot.
2. Pinned `design-motion-principles` create workflow.
3. Implement.
4. Motion audit plus Playwright reduced-motion/interaction checks.
5. `drively-web-design-review`, tests and PR review.

## Animation review
- Web: `design-motion-principles` audit -> Playwright -> web design review.
- Mobile: `drively-mobile-animation` review -> device/emulator with reduced motion on/off -> tests.

## UX improvement
1. Identify user/job and current evidence.
2. Web: design review/Impeccable audit; mobile: parity review.
3. Validate accessibility, states and responsive/native behavior.
4. Playwright or device verification.

## Bug fix
1. `drively-debug-investigate` before editing.
2. Reproduce and add a failing regression test.
3. Fix the earliest root cause.
4. `drively-test-and-verify` and focused review.

## Regression analysis
1. Scout current behavior and Git history read-only.
2. Compare expected contract and earliest failing state.
3. Add regression test, fix, and verify every affected consumer.

## API test/change
1. `drively-api-contract`.
2. `drively-school-permissions` for school-scoped data.
3. Backend targeted/full tests plus web/mobile schema and behavior checks.

## PR code review
1. `drively-pr-review`.
2. Project reviewer.
3. Conditional security/design/motion/API lanes.
4. One cleanup lane (Ponytail or code-simplifier), rerun checks.

## Security review
1. Load `.claude/claude-security-guidance.md`.
2. `drively-security-reviewer`.
3. Add abuse/cross-school/role/token tests.
4. Resolve findings and rerun affected checks.

## Stacked PR
1. Plan independent layers and bases.
2. Verify each layer.
3. `drively-stacked-pr` for branch/commit/push/PR metadata.
4. Human reviews and merges in dependency order.

## Night session
1. Human runs `node scripts/claude/night-loop.mjs` from a clean synchronized main.
2. The runner performs preflight and launches one fresh coordinator per full task.
3. Each coordinator delegates fresh isolated workers for all slices of that task,
   then exits; the runner verifies GitHub state before starting another task.
4. Human reviews the linear PR train the next day.

## Safe merge of an approved stack
Claude provides a checklist only. The human:
1. confirms all checks and approvals;
2. confirms base branches and order;
3. temporarily enables only the required merge path;
4. merges one PR at a time;
5. verifies the next PR's base/diff;
6. restores protection immediately;
7. runs post-merge checks as appropriate.

## Skill/plugin update
1. Read `claude-code-third-party.md`.
2. Resolve the exact new tag/SHA and compare upstream diff.
3. Review license, manifest, skills, commands, hooks, MCPs, dependencies, install scripts and Windows behavior.
4. Test in a separate clone/worktree without credentials.
5. Update the pin/manifest and changelog; run `/plugin list`, `/skills`, hook tests and a representative workflow.
6. Roll back to the previous ref if behavior changes unexpectedly.
