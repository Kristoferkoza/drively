# Upstream provenance

- **Skill name (Claude Code):** `ui-ux-pro-max`
- **Upstream repository:** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- **Commit SHA:** `3da52ff1cab1be91848072ec1be5f493d730fd5f` (branch `main`)
- **Upstream skill path:** `.claude/skills/ui-ux-pro-max/`
- **Date added:** 2026-07-12
- **License:** MIT, preserved verbatim as `LICENSE.upstream`.

## Scope restriction

This skill is intentionally installed **only** under `apps/web/.claude/skills/`.
It is not registered in the repository-root `.claude/skills` and is not present in
`apps/mobile`. It is therefore available exclusively when working inside `apps/web`.

## What was copied

The single `ui-ux-pro-max` skill directory only:

- `SKILL.md`
- `data/` (CSV databases, including `data/stacks/`)
- `scripts/` (`core.py`, `search.py`, `design_system.py`: Python 3 standard library only)

Not copied: the sibling skills in the upstream `.claude/skills/` folder
(`design`, `design-system`, `brand`, `banner-design`, `slides`, `ui-styling`),
the `cli/`, `src/`, `docs/`, `preview/`, `screenshots/`, `.git`, and CI, none are
required by this skill's `SKILL.md`.

## Local changes

Whitespace and line-ending normalization, plus two removals under `L26-HYG-48`:

1. The `--persist` layer (`design_system.py`, `search.py`, the `SKILL.md`
   section) wrote a `MASTER.md` that later sessions were told to read as the
   source of truth, i.e. this skill led the design. Both `SKILL.md` and
   `apps/web/CLAUDE.md` restrict it to reference lookup, and `DESIGN.md` is this
   repository's design authority.
2. Six stacks in `core.py` had no `data/stacks/*.csv` file and always errored:
   `javafx`, `wpf`, `winui`, `avalonia`, `uno`, `uwp`.

The next upstream sync of these three scripts is therefore a manual merge, not
a copy.

Notes for maintainers:

- The scripts require **Python 3** (standard library only, no npm/pip dependencies).
  `SKILL.md` explicitly instructs the agent never to install Python itself.
- `SKILL.md` invokes scripts with the upstream-relative form
  `python3 skills/ui-ux-pro-max/scripts/search.py ...`. These invocation strings were
  left unchanged. The scripts locate their own data via `Path(__file__).parent.parent
  / "data"`, so they resolve correctly regardless of the working directory; run them
  from the skill's actual base directory when following `SKILL.md`.
