# Upstream provenance

- **Skill name (Claude Code):** `impeccable`
- **Upstream repository:** https://github.com/pbakaus/impeccable
- **Commit SHA:** `630fc2682a5bd39b25a8e61f74b6b3f14f2b1e21` (branch `main`)
- **Upstream skill version:** 3.9.1 (from `SKILL.md` frontmatter)
- **Upstream skill path:** `.claude/skills/impeccable/`
- **Date added:** 2026-07-12
- **License:** Apache 2.0 — preserved verbatim as `LICENSE.upstream`; the upstream
  `NOTICE.md` (Apache attribution) is preserved as `NOTICE.upstream.md`.

## Scope restriction

This skill is intentionally installed **only** under `apps/web/.claude/skills/`.
It is not registered in the repository-root `.claude/skills` and is not present in
`apps/mobile`. It is therefore available exclusively when working inside `apps/web`.

## What was copied

The single packaged `impeccable` skill directory only:

- `SKILL.md`
- `reference/` (all command reference files)
- `scripts/` (Node `.mjs`/`.js` helpers, including `scripts/detector/`, `scripts/lib/`,
  `scripts/live/`, and the bundled `modern-screenshot.umd.js`)

Not copied: everything outside the skill directory — the upstream `skill/` source
(`SKILL.src.md`), `.github`, CI, `cli/`, `site/`, `demos/`, `docs/`, `extension/`,
`functions/`, harness-specific folders (`.codex`, `.cursor`, `.gemini`, ...), and
`package.json`/lockfiles. No npm dependencies were installed and no upstream install
script (`npx skills add`, `npx impeccable`) was run.

## Local changes

Whitespace and line-ending normalization only; no semantic changes.

Notes for maintainers (be aware):

- The skill's scripts run via `node` (declared `allowed-tools:
  Bash(node .claude/skills/impeccable/scripts/*)`), matching this install path when the
  working directory is `apps/web`. `SKILL.md` also supports running from
  `<skill-base-dir>/scripts/context.mjs`, so no path edits were required.
- The optional **live browser copy-edit** sub-feature references an upstream Claude Code
  subagent (`impeccable-manual-edit-applier`) that lives outside the skill directory in
  the upstream `.claude/agents/`. That agent file was **not** copied, to keep the
  install confined to the skill directory and to avoid registering extra agents. Core
  commands (craft, shape, audit, critique, polish, etc.) do not require it.
- No hooks were registered. The `scripts/hook*.mjs` files were copied because they live
  inside the skill directory, but they are **not** wired into any `settings.json`.
