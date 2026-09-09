---
paths:
  - "apps/web/**"
---
# Web (Next.js 16 / React 19)

- Dev server: `pnpm nx serve web` runs `next dev --turbopack -p 3001`. Server
  code reaches the backend through `INTERNAL_API_URL`
  (`apps/web/src/server/env.ts`); never hard-code a backend address.
- Every screen and every section handles four states: loading, empty, error,
  data (`DESIGN.md`). A missing permission is not an empty state, and a network
  error is not an empty result.
- Validate backend responses with Zod at the feature boundary
  (`docs/development/api.md`). Forms and mutations go through server actions,
  following `docs/development/frontend-patterns.md`.
- UI text is Polish, with its diacritics. Code identifiers are English.
- Unit tests: `node:test` under `apps/web/tests/**`, run by `pnpm nx test web`.
  Lint runs with `--max-warnings=0` inside `pnpm nx check web`.
- A user-visible change is not verified by check, test and build alone. It needs
  the working page looked at in a browser: the states, the responsive
  behaviour, and a console with no errors.
- Destructive and financial actions: the call to action names the consequence, a
  confirmation is required, and there is no optimistic update for an
  irreversible status.
- Confirming a **server action** inside `AlertDialog` has two traps, both silent
  until the browser. `AlertDialogAction` already renders a `Button` with
  `asChild`, so wrapping it in another `Button` throws `Primitive.button failed
  to slot onto its children`; pass `variant`/`size` to it instead. And its
  content is portalled outside the DOM form, so the submit reaches the form only
  through `form={id}`, with the `<form>` kept outside the dialog so
  `useActionState` survives the close.
