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
- Forms and mutations go through server actions, following
  `docs/development/frontend-patterns.md`.
- A branch over a closed union (a Zod enum, a status or action literal) names
  every member: a `Record<Union, T>` read through `safeGet` (`@/utils/safe-get`),
  or a `switch` whose `default` assigns the value to `never`. An if-chain or
  ternary ending in a catch-all still compiles when the backend adds a member,
  and the new status silently takes the fallback's badge, icon or copy.
- Unit tests: `node:test` under `apps/web/tests/**`, run by `pnpm nx test web`.
  Lint runs with `--max-warnings=0` inside `pnpm nx check web`.
- Deleting a route leaves `.next/dev/types/validator.ts` (written by `next dev`
  under `apps/web`) importing it, and `check` fails on `TS2307: Cannot find
  module '../../../src/app/.../route.js'`, which `next typegen` does not clear.
  Delete that `.next/dev/types` folder; it is a stale artifact, not a code error.
  The same folder gives false `TS1005` errors when `check` runs while
  `serve web` is up: stop the dev server first, then rerun with `--skip-nx-cache`.
- A `'use server'` module exports only actions it **defines**: a re-export does
  not survive compilation, and importers fail with `The module has no exports
  at all` while check, test and lint stay green, so a change near `'use server'`
  runs `pnpm nx build web`. Any other export reaches a client component as a
  proxy, so a form's Zod schema lives in its own module beside the action
  (`lib/branches/schemas.ts` next to `lib/branches/actions.ts`), never in the
  action file. `useHookFormActionState` does not map `state.fieldErrors` onto the
  fields: call `applyFieldErrors` in an effect.
- `{count && <X />}` renders a visible `0` when `count` is a number and nothing
  lints it: write `count > 0 && …` or keep `? : null`.
- A button that turns from `type="button"` into `type="submit"` between renders
  submits the form it just became, because the browser reads the type after the
  click propagates. Give the two variants different `key`s.
- Moving or removing a section of a page: grep the page's path in
  `apps/backend/apps/common/panel_urls.py` (notification links) and
  `apps/mobile/src/features/notifications/actionRoute.ts`; no web test sees a
  link whose target lost its content.
- Changing a link's address (a new query parameter included) or what a list
  page shows first, backend ordering included: grep `e2e/` for the route's last
  segment and run what matches. `waitForURL("**/dokumentacja")` stopped matching
  once the link gained `?powrot=`, and a spec looking for a completed lesson in
  the first rows of `przeszle` broke when history began with today's lessons.
- Rewording visible text: grep `e2e/` for the new wording as well as the old,
  and run what matches. `getByText` matches a substring, so a description that
  now opens with a section's title doubles the match and fails strict mode, as
  `getByText("Historia zmian")` did; locate it by `getByRole("heading", { name })`.
- Switching a route off in `src/lib/feature-flags/module-routes.ts` also adds it
  to `DISABLED_PREFIXES` in `e2e/route-audit/plan.ts`; otherwise the route audit
  reports its 404 as a failure, and it ran red for a day unnoticed.
- A new `@utility` in `globals.css` can be missing from an incremental
  `next build`: Turbopack reused its cached Tailwind output, the class never
  reached the CSS and the element rendered with no radius at all. Delete
  `apps/web/.next` before building to verify one; the image builds clean.
- A new font size in `globals.css` (`--text-*` under a name Tailwind does not
  ship) goes into `extendTailwindMerge` in `src/lib/cn.ts` too. tailwind-merge
  reads an unknown `text-*` as a colour, so `cn()` silently dropped `text-label`
  beside `text-muted-foreground` and every tile label rendered at 16px.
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
- A dialog Radix did not open from its own `Trigger` has nowhere to return
  focus on close, and focus lands on the page root. `ConfirmDialog` handles
  it; any other dialog opened from state calls `restoreFocus`
  (`src/components/restore-focus.ts`) in `onCloseAutoFocus`, as
  `ImageCropDialog` does.
- `StaticTable` renders every row twice (a table from `md`, cards below it,
  one hidden by CSS), so a dialog in a cell exists twice and portals out of the
  hidden copy. Opening it from code (a URL parameter) opens two modals: open
  only the copy whose trigger has an `offsetParent`, as `VehicleDialog` does.
- A `Popover` whose content scrolls is `modal`. Its content is portalled out
  of any dialog it opens in, and the dialog's scroll lock swallows every wheel
  and touchpad scroll outside the dialog. Radix `Select` and `DropdownMenu`
  lock on their own; an input that keeps focus while its popover is open
  (`TimeInput`) cannot be modal, so its popover must not scroll.
