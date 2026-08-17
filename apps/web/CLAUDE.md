# Drively web guidance

Next.js 16 App Router / React 19 / TypeScript / Tailwind CSS 4 application. The school panel and web product are the established behavioral reference for mobile parity.

## Commands

From the repository root:

```bash
pnpm nx serve web
pnpm nx check web
pnpm nx test web
pnpm nx build web
pnpm nx knip web
```

Use Playwright for meaningful user journeys, interaction regressions and accessibility checks. Never read `.env.local`; use `.env.example` and `docs/development/environment.md`.

`pnpm nx knip web` is this app's unused-code gate: it lists unused files, exports, types and dependencies. Read the report rather than trusting it blindly. A symbol reached only from a config file outside the project graph (for example a pre-commit hook) is a false positive and belongs in `apps/web/knip.json` under `ignoreDependencies`, not in the bin.

## Architecture

- Route features live under `src/app` with colocated `components/` and `lib/`.
- Authenticated server HTTP goes through `src/server/api.ts` and paths in `src/server/api-paths/`.
- Validate backend responses with feature-level Zod schemas.
- Use `createMutationAction()` for standard mutation orchestration and cache revalidation.
- Use `useHookFormActionState()` and shared form-field adapters for forms.
- Use `nuqs` for shareable URL-backed filter and pagination state.
- Use existing shared shadcn/Radix primitives, form fields, tables, empty states, metrics and entity components before creating new abstractions.

## UI conventions

- Only `font-normal` and `font-bold`.
- Do not use native select/date/time/datetime-local inputs; use shared adapters.
- Barrel files use explicit named exports, never `export *`.
- Preserve keyboard, screen-reader and focus behavior for dialogs, sheets, menus, forms and dense school-panel views.
- Every data surface needs loading, empty, error, forbidden and relevant destructive-confirmation states.
- Design responsive behavior intentionally; do not hide core actions at narrow widths.

## Design and motion routing

- New substantial UI: use `frontend-design`.
- Existing UI audit/polish: use `drively-web-design-review` and the chosen audit tool.
- Substantial motion: use the pinned web-only `design-motion-principles` skill. It is the sole motion authority.
- Palette, font pairing or chart-type lookup: `ui-ux-pro-max`, reference only, never leading a design.
- Respect reduced motion and test interaction with Playwright.
- Never apply web animation implementations to `apps/mobile`.

## Completion

Run `drively-test-and-verify`. For API changes also run `drively-api-contract`; for school-scoped behavior run `drively-school-permissions`.
