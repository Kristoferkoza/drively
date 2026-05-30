# Frontend architecture

The frontend is a Next.js App Router application. It uses server-rendered pages for dashboard routes and smaller client components for forms, interactive filters, navigation, and optimistic UI updates.

## Route groups

```text
src/app/(landing)/       Public landing page.
src/app/(auth)/          Login, registration, email verification, logout and password reset.
src/app/(dashboard)/     Authenticated user dashboard.
src/app/api/             Next.js route handlers used by the frontend when needed.
```

The authenticated dashboard layout checks the current user on the server. Users without a valid session are redirected to `/logowanie`; users with an unverified email are redirected to `/sprawdz-email`.

## Dashboard areas

```text
src/app/(dashboard)/strona-glowna/       User home dashboard.
src/app/(dashboard)/moje-kursy/          Student course list and details.
src/app/(dashboard)/teoria/              Theory learning, quick review, mistakes and trial exam.
src/app/(dashboard)/wyszukiwarka/        Public course and school discovery.
src/app/(dashboard)/szkoly/              School work panel for staff memberships.
src/app/(dashboard)/profil/              Profile data, account, preferences and security.
src/app/(dashboard)/powiadomienia/       Notifications list.
src/app/(dashboard)/spolecznosc/         Placeholder route.
```

## Module convention

Feature modules usually keep route-specific logic close to the page:

```text
feature/
  components/
  lib/
    api.ts
    actions.ts
    schemas.ts
    types.ts
    constants.ts
    searchParams.ts
```

Use files only when they are needed:

- `api.ts` talks to backend endpoints from server code. Keep all route-level fetchers and mutation helpers that call the backend here, even when the exported function name ends with `Service` for compatibility with existing server actions.
- `actions.ts` contains server actions and form mutation orchestration. Prefer `createMutationAction()` from `src/lib/actions.ts` for repeated validate -> mutate -> revalidate -> success/error response flows.
- `schemas.ts` keeps Zod schemas for API DTOs, query params, and form values. Use Zod v4 conventions: top-level string format validators (`z.email()`, `z.url()`, `z.uuid()`), `{ error: '...' }` for custom validation messages, and `z.string().trim().pipe(z.email({ error: '...' }))` when form input must be normalized before email validation.
- `types.ts` keeps local TypeScript types that are not directly inferred from schemas.
- `constants.ts` keeps stable UI options and labels.
- `searchParams.ts` parses URL state for server-rendered routes.

Avoid creating a parallel `service.ts` next to `api.ts` in school modules. Those files previously duplicated API calls for announcements, course offers, documents, exams, finances, and vehicles; the canonical location is now `lib/api.ts`.

## Shared code

```text
src/components/          Shared UI and feature-agnostic components.
src/components/ui/       shadcn/Radix-style primitives.
src/hooks/               Shared client hooks.
src/lib/                 Domain helpers shared across routes.
src/server/              Server-only API, auth, env and path helpers.
src/types/               Cross-cutting TypeScript utility types.
src/utils/               Generic formatting and safety helpers.
```

Prefer shared helpers for stable, repeated concepts such as pagination, time formatting, status labels, work permissions, server-action mutation orchestration, and typed API paths. Avoid moving one-off route logic to shared directories too early.

Forms should use shadcn form primitives from `src/components/ui/form` when they are managed by `react-hook-form`; repeated controlled fields should compose adapters from `src/components/form-fields` so labels, descriptions, errors and ARIA attributes are wired consistently. The `form-fields` index file is a barrel only; add or change adapter implementations in separate component files. Authentication forms keep client and server validation in shared `lib/schemas.ts` files so password reset and registration rules stay aligned across UI validation and server actions. Server-action forms that still submit plain `FormData` may keep `FormControlGroup`, `FieldError` and `FormSection` temporarily, but select controls should use the shared `SingleSelect`, `MultiSelect` or `BoolSelect` components instead of native `<select>` elements or duplicated class strings.

Theory learning routes under `src/app/(dashboard)/teoria/` should share question and answer presentation through `components/AnswerOptionKey.tsx`, `components/TheoryAnswerOptions.tsx`, `components/TheoryQuestionCard.tsx` and labels from `lib/question-format.ts`. Route clients for quick review, mistakes and categories should only keep mode-specific copy, links and server-action wiring locally; answer-card styling should not be duplicated per route.

Date inputs should use the shared `DatePicker` from `src/components/date-picker/`. It wraps the shadcn/Radix popover and `@daypicker/react`, supports both `single` and `range` modes, and keeps the trigger visually aligned with regular input fields. Do not introduce native `input type="date"` controls in forms or filters. Import the component only through `@/components/date-picker`; keep route code away from DatePicker internals such as `SingleDatePicker`, `RangeDatePicker`, `DatePickerTrigger`, formatting helpers, and shared styles. The underlying `Calendar` must stay aligned with the installed DayPicker v10 API from `@daypicker/react`, expose real ARIA state on the trigger, and keep the popover constrained to the viewport so it remains usable on mobile and desktop screens. Keep the fallback `rdp-*` class names local to `Calendar` instead of importing optional helper utilities, so minor package export changes do not break type-checking.

## Local development port

The frontend development and production preview scripts bind Next.js to port `3001` by default. Keep `NEXT_PUBLIC_APP_ORIGIN=http://localhost:3001` aligned with this port in `.env.local`, and keep backend `DJANGO_CORS_ALLOWED_ORIGINS` and `FRONTEND_APP_URL` aligned with the same origin.

## Rendering and state

- Server pages fetch initial data and parse URL search params.
- Client components own transient UI state, form state, optimistic updates, and interactive controls.
- URL-backed filters and pagination use `nuqs` and route-level loaders. School-panel list filters should compose `EntitySearchFilters`, `FilterSheetField` and `useUrlStringFilter` from `src/components/entity/filters` instead of duplicating search input, filter-sheet, active-count and `shallow: false` wiring in every route.
- Dashboard navigation state is fetched by the server layout and then shared through `DashboardNavStateProvider` so the sidebar and mobile bottom navigation stay synchronized.

## Styling

The application uses Tailwind CSS utilities with shared UI primitives under `src/components/ui/`. Feature components should prefer composition of small cards, rows, and form controls over large monolithic components.

Icons rendered in flex rows should include `shrink-0` either directly on the icon or through a shared wrapper such as `IconText`, `BgIcon`, `Badge` or `Spinner`. This keeps icons from collapsing when adjacent labels wrap or truncate. Do not pass `variant="default"` to shared UI primitives when the component already defines that value as its default variant; omit the prop to keep JSX focused on non-default behavior.
