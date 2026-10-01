# Claude Code architecture for Drively

## Layers

1. `~/.claude`: personal UI/model preferences, authenticated plugin state and credentials. It is not the source of project safety rules.
2. `.claude/settings.json`: shared plugin selection, permissions, hook, worktree isolation and safe defaults.
3. `.claude/settings.local.json`: ignored machine-specific settings such as `node_modules` worktree symlinking or temporary plugin opt-outs.
4. `.claude/agents`: scout, planner, reviewer and audit subagents (`drively-scout`, `drively-planner`, `drively-reviewer`, `drively-security-reviewer`, `drively-browser-reviewer`, `drively-ux-auditor`, `drively-ux-skeptic`). None of them edits files or Git; the two browser agents still change the local app's state through the browser (`drively-ux-auditor` reports the mutations it made).
5. `.claude/skills`: cross-cutting Drively workflows. App-specific skills live under the app's own `.claude/skills` directory.
6. `CLAUDE.md`: short always-loaded routing and constraints; detailed procedures remain in skills/docs.

## Hooks

Hooks carry the rules that a prompt has already failed to enforce. Each one lives in `.claude/hooks`, ships with a test the automation gate runs, and is wired in `.claude/settings.json`.

| Hook | Event | Effect |
|---|---|---|
| `checkpoint-work.mjs` | `PostToolUse` on edits | Commits work in progress on a `claude/*` branch so an interrupted session keeps its diff. |
| `language-guard.mjs` | `PostToolUse` on edits | Reports Polish comments and Polish test names in code the session just wrote. Advisory: it never blocks an edit, and it reads only the new text, because the language convention is forward-only. |
| `pr-policy-guard.mjs` | `PreToolUse` on shells | Blocks `git commit`, `gh pr create` and `gh pr edit` carrying AI attribution, an em dash, or a Polish commit message, and runs `check-pr-content.mjs` against the PR body so its exit code cannot be swallowed. |

A guard that blocks is reserved for published state: an edit can be corrected, a merged commit needs a history rewrite the repository forbids. Everything else reports and lets the session continue.

## Context policy

- Load the nearest CLAUDE file, then only task-relevant docs.
- Use skills for conditional workflows and references for deeper checklists.
- Keep expensive plugin reviews manual or conditional.
- Compact with a factual handoff rather than a huge reusable prompt.

## Model policy

In the "Agent discipline" section of the root `CLAUDE.md`, which is in context
for every session. A rule about which model to reach for is no use to an agent
that has to open a document to find it.

## External tooling policy

- Complete plugins remain namespaced plugins and are pinned/updated deliberately.
- Drively-specific policy and adaptations are committed to the repository.
- Vendor a simple external skill only when it is modified, narrowed, or lacks safe distribution.
- Record repository, ref/SHA, license, hooks, MCPs, processes and update procedure in `claude-code-third-party.md`.
