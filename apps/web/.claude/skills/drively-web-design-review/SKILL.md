---
name: drively-web-design-review
description: Use for user-facing Drively web design review, accessibility, responsive behavior, visual hierarchy and polish. Routes authoring and audit tools deliberately so frontend-design, Impeccable, motion review, Ponytail and code-simplifier do not all run automatically.
allowed-tools: Read, Grep, Glob
---
# Drively web design review

Choose lanes by task:
- New visual direction or substantial screen: `frontend-design` for authoring; pilot Impeccable when explicitly selected.
- Existing UI audit/polish/hardening: Impeccable is preferred after its controlled installation.
- Substantial animation or transition: use the pinned `design-motion-principles` web skill in create or audit mode. It is the only motion authority; `ui-ux-pro-max` no longer carries an animation section precisely because it prescribed fixed durations that contradict it.
- Concrete palette, font pairing or chart-type lookup: `ui-ux-pro-max`, as a reference only. It never leads a design or an audit.
- Scope/YAGNI review: Ponytail.
- Local readability cleanup after tests: `code-simplifier`.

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
