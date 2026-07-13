# Claude Code architecture for Drively

## Layers

1. `~/.claude`: personal UI/model preferences, authenticated plugin state and credentials. It is not the source of project safety rules.
2. `.claude/settings.json`: shared plugin selection, permissions, hook, worktree isolation and safe defaults.
3. `.claude/settings.local.json`: ignored machine-specific settings such as `node_modules` worktree symlinking or temporary plugin opt-outs.
4. `.claude/settings.night.json`: additional restricted overlay loaded only by the night launcher.
5. `.claude/agents`: read-only scout/planner/reviewers and the bounded N3 night agent.
6. `.claude/skills`: cross-cutting Drively workflows. App-specific skills live under the app's own `.claude/skills` directory.
7. `CLAUDE.md`: short always-loaded routing and constraints; detailed procedures remain in skills/docs.

## Context policy

- Load the nearest CLAUDE file, then only task-relevant docs.
- Use skills for conditional workflows and references for deeper checklists.
- Keep expensive plugin reviews manual or conditional.
- Disable browser, documentation MCPs, LSPs and broad review plugins in the night overlay.
- Compact with a factual handoff rather than a huge reusable prompt.

## Model policy

- Opus/Fable: architecture, difficult tradeoffs, security/product ambiguity, cross-app planning.
- Sonnet: repository scouting, implementation, tests, ordinary review and night execution.
- Do not route night work to a weaker model to save tokens; isolate and discard
  context instead.
- The main agent owns integration and Git. Subagents remain read-only and do not edit the same area concurrently.

## External tooling policy

- Complete plugins remain namespaced plugins and are pinned/updated deliberately.
- Drively-specific policy and adaptations are committed to the repository.
- Vendor a simple external skill only when it is modified, narrowed, or lacks safe distribution.
- Record repository, ref/SHA, license, hooks, MCPs, processes and update procedure in `claude-code-third-party.md`.
