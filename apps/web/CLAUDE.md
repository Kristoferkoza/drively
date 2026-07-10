# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev            # Dev server on port 3001 (Turbopack)
pnpm build          # Production build
pnpm lint           # ESLint (zero warnings policy)
pnpm lint:fix       # ESLint with auto-fix
pnpm typecheck      # TypeScript type check
pnpm format         # Prettier format
pnpm format:check   # Prettier validation
pnpm test           # Unit tests
pnpm check          # Full quality check: typecheck + lint + format:check
```

**Package manager**: pnpm 10.11.1

## Environment

`.env.local` required variables:

```
INTERNAL_API_URL=http://localhost:8000        # Backend API (server-side)
PUBLIC_API_URL=http://localhost:8000          # Backend API (browser)
NEXT_PUBLIC_APP_ORIGIN=http://localhost:3001  # Frontend origin
```

The Django backend must be running on port 8000 with CORS allowing `localhost:3001`.

## Architecture

Next.js 16 App Router frontend for a Polish driving school management platform. Key libraries: React 19, TypeScript 5, Tailwind CSS 4, React Hook Form, Zod, nuqs (URL state), Recharts, Lucide icons.

### Route structure

```
src/app/
  (landing)/           # Public landing page
  (auth)/              # Login, register, password reset, email verification
  (dashboard)/         # Authenticated routes
    strona-glowna/     # Home dashboard
    moje-kursy/        # Student: course list and details
    teoria/            # Theory learning and exams
    wyszukiwarka/      # Course and school discovery
    szkoly/[uuid]/     # School staff work panel
    profil/            # Profile, preferences, security
    powiadomienia/     # Notifications
    strefa-kierowcy/   # Driver zone hub
```

### Feature module convention

Each feature route follows this layout:

```
feature/
  components/          # Route-specific UI components
  lib/
    api.ts             # Server-side data fetchers
    actions.ts         # Server actions
    schemas.ts         # Zod validators
    types.ts           # Local TypeScript types
    constants.ts       # UI option arrays
    searchParams.ts    # nuqs URL state definitions
```

### Server-side data fetching

`src/server/api.ts` holds the authenticated HTTP client. Two helpers wrap it:

- `queryRequired(fetcher)` — throws on error (use for required page data)
- `query(fetcher, { nullableStatuses })` — returns `null` on specified status codes

Domain path builders live in `src/server/api-paths/`. All backend responses are validated with Zod at the feature level.

Error handling utilities: `parseApiErrorMessage()`, `parseApiFieldErrors()` in `src/lib/api-errors.ts`.

### Authentication

HTTP-only cookies: `drively_access` and `drively_refresh`. `src/proxy.ts` (the Next.js 16 replacement for `middleware.ts`) refreshes tokens when the access cookie is missing but a refresh cookie is present, so pages don't redirect on expiry. Protected routes are checked at both proxy and layout level.

### Server actions and forms

`createMutationAction()` in `src/lib/actions.ts` is the standard mutation orchestration:
validate (Zod) → mutate (API) → revalidate (Next.js cache) → toast notification.

On the client, `useHookFormActionState()` bridges React Hook Form with server actions. Field-level backend errors are applied with `applyFieldErrors(form, state.fieldErrors, mapping)`.

Dialog forms compose `useDialogFormReset()` and `useCloseDialogOnSuccess()` hooks.

### URL-backed state

Filters and pagination use `nuqs` for shareable, reload-safe URL state. Definitions go in feature `lib/searchParams.ts`. A shared pagination helper validates `pageSize` against `PAGE_SIZE_OPTIONS`.

### Shared components

`src/components/ui/` — shadcn/Radix primitives (Button, Dialog, etc.)
`src/components/form-fields/` — React Hook Form adapters (InputFormField, CheckboxFormField, SingleSelect, MultiSelect, DatePicker, TimeInput)
`src/components/metrics/` — MetricTile, MetricTileGrid
`src/components/entity/` — Entity-specific display components

Use `StaticTable` with a colocated `components/columns.tsx` for tables. Use the shared `EmptyState` component for empty list states.

## Coding conventions

**Styling**: Only `font-normal` and `font-bold` font weights. Never use native `<select>`, `<input type="date">`, `<input type="time">`, or `<input type="datetime-local">` — use the shared form-field adapters instead.

**Exports**: Barrel files use explicit named exports (`export { Name }`), never `export *`.

**Icons**: Wrap icons with `IconText`, `BgIcon`, `Badge`, or `Spinner` to apply `shrink-0` consistently.

**Comments**: Polish comments and UI strings are normal throughout (this is a Polish market product).

**UX & a11y**: Design dense school-panel views mobile-first; complex filter sheets and dialogs must be keyboard- and screen-reader-accessible.
