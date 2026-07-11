# Upstream provenance

- **Skill name (Claude Code):** `design-motion-principles`
- **Upstream repository:** https://github.com/kylezantos/design-motion-principles
- **Commit SHA:** `4a9ca879f24a361f4dca4174fe2da0f67b5ddee3` (branch `main`)
- **Upstream skill path:** `skills/design-motion-principles/`
- **Date added:** 2026-07-12
- **License:** MIT — preserved verbatim as `LICENSE.upstream`.

## Scope restriction

This skill is intentionally installed **only** under `apps/web/.claude/skills/`.
It is not registered in the repository-root `.claude/skills` and is not present in
`apps/mobile`. It is therefore available exclusively when working inside `apps/web`.

## What was copied

The self-contained skill directory only:

- `SKILL.md`
- `references/` (all files)
- `workflows/` (`create.md`, `audit.md`)

Not copied: `.git`, `README.md`, `CHANGELOG.md`, repository CI, and any other files
outside the skill directory (none are required by `SKILL.md`).

## Local changes

Whitespace and line-ending normalization only; no semantic changes. No install script
was run; the skill was copied from a shallow clone of the upstream repository.
