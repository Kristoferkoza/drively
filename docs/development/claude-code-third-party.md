# Third-party Claude Code components

Do not use moving `@latest` references in the final configuration. Before installation, record an exact release tag or commit SHA.

| Component | Upstream | License | Delivery | Default | Notes |
|---|---|---|---|---|---|
| Ponytail | `DietrichGebert/ponytail` | MIT | plugin marketplace | enabled lite | audited release `v4.8.4`; review hooks and subagent matcher on every update |
| Expo skills | `expo/skills` / official marketplace | upstream license | official plugin | enabled interactive | use SDK 54-compatible skills; no NativeWind 5 setup |
| code-review | Anthropic official | official repo license | official plugin | manual | expensive parallel review |
| code-simplifier | Anthropic official | official repo license | official plugin | manual | after tests; do not pair mechanically with Ponytail |
| security-guidance | Anthropic official | official repo license | official plugin | patterns + commit review | Stop review disabled for context/cost |
| Context7 | `upstash/context7` | MIT | plugin/MCP | on demand | pin package/server version; disable when not in use |
| Playwright MCP | `microsoft/playwright-mcp` | Apache-2.0 | plugin/MCP | on demand | pin version; avoid persistent personal profiles |
| design-motion-principles | `kylezantos/design-motion-principles` | MIT | pinned simple skill | web only | latest GitHub release observed `v2.1.0`; upstream changelog also documents unreleased/untagged `2.1.1`; audit install files; no direct RN implementation |
| Impeccable | `pbakaus/impeccable` | Apache-2.0 | plugin/CLI | pilot only | audited release `3.9.1`; install with no hooks/live browser initially |
| UI UX Pro Max | `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | plugin/skill | disabled initially | audited release `v2.10.2`; optional reference, Python 3 helper |
| taste-skill | `Leonxlnx/taste-skill` | MIT | skill | disabled | v2 experimental and GSAP-heavy |
| claude-mem | `thedotmack/claude-mem` | Apache-2.0 | plugin/service | not installed | Bun worker, hooks, SQLite/Chroma; reassess only from measured need |
| gstack | `garrytan/gstack` | MIT | toolkit | not installed | no ship/land/deploy/team/auto-update; methods adapted locally |

## Update record template

```text
Component:
Previous ref:
New ref:
Upstream URL:
License changed: yes/no
Manifest/commands changed:
Hooks changed:
MCP/process/dependency changed:
Windows behavior checked:
Diff reviewed by:
Representative tests:
Rollback ref:
Date:
```
