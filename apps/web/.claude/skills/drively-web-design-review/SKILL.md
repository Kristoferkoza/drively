---
name: drively-web-design-review
description: Use for user-facing Drively web design review, accessibility, responsive behavior, visual hierarchy and polish. Routes authoring and audit tools deliberately so frontend-design, motion review, Ponytail and /simplify do not all run automatically.
allowed-tools: Read, Grep, Glob
---
# Drively web design review

Choose lanes by task:
- New visual direction or substantial screen: `frontend-design` for authoring.
- Existing UI audit/polish/hardening: work from `DESIGN.md` par. 5 and the Always verify list below.
- Substantial animation or transition: use the pinned `design-motion-principles` web skill in create or audit mode. It is the only motion authority.
- Palette and type: `DESIGN.md` and the tokens (`apps/web/src/app/globals.css`, mirrored by `apps/mobile/src/theme/tokens.json`), never an outside catalogue.
- Scope/YAGNI review: Ponytail.
- Local readability cleanup after tests: the built-in `/simplify`.

Do not run every lane by default.

Always verify:
- keyboard and screen-reader behavior;
- focus visibility and dialog/sheet focus management;
- mobile-width school-panel layouts;
- loading, empty, error, forbidden and destructive-action states;
- shared form controls instead of native date/time/select inputs;
- contrast, touch target and reduced-motion behavior;
- Playwright flow for meaningful user-facing changes.

Web motion tools must never generate React Native implementation.
