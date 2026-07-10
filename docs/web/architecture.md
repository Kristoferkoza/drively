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
src/app/(dashboard)/strefa-kierowcy/     Driver-zone hub and filtered subpages for materials, legal updates and job offers.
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
- `searchParams.ts` parses URL state for server-rendered routes; keep this exact camelCase filename instead of adding route-local variants such as `search-params.ts`.

Avoid creating a parallel `service.ts` next to `api.ts` in school modules. Those files previously duplicated API calls for announcements, course offers, documents, exams, finances, and vehicles; the canonical location is now `lib/api.ts`.

Barrel files are allowed when they make imports shorter, but they must list exported names explicitly.
Do not use `export * from ...`; explicit `export { name, type TypeName } from ...` keeps public module contracts visible, makes refactors safer, and prevents accidentally leaking new internals from nested files.

## Shared code

```text
src/components/          Shared UI and feature-agnostic components.
src/components/ui/       shadcn/Radix-style primitives.
src/hooks/               Shared client hooks.
src/lib/                 Domain helpers shared across routes.
src/lib/formatters/      Shared locale-aware date, money and number formatters.
src/lib/routes/          Domain route builders for frontend application URLs.
src/server/              Server-only API, auth, env and path helpers.
src/server/api-paths/    Domain API path builders for backend endpoints.
src/types/               Cross-cutting TypeScript utility types.
src/utils/               Generic safety and low-level utility helpers.
```

Prefer shared helpers for stable, repeated concepts such as pagination, date/time formatting, PLN amounts, compact chart money ticks, ratings, percentages, durations, status labels, status badge variants, work permissions, server-action mutation orchestration, frontend application route builders, domain API path builders, and `FormState` toast handling. Keep backend endpoint templates in `src/server/api-paths/`, frontend application URLs in `src/lib/routes/` and UI-facing date, money, rating and number formatting in `src/lib/formatters/`; avoid adding local `Intl.*Format`, `toLocaleString('pl-PL')`, `toFixed(...)` ratings or ad-hoc `%`/`zł` concatenation when an existing formatter covers the case. Domain status labels and badge variants belong in `src/lib/status/*`; reusable status badge adapters belong in `src/components/status`, so list, table and details components should not define route-local status maps. One-off route-specific labels can stay colocated when they combine formatted values with domain copy.

Forms that submit with `useHookFormActionState` should use `useFormStateToast` for standard success/error toasts and post-submit side effects. Dialog forms should compose `useDialogFormReset` and `useCloseDialogOnSuccess` for the common open -> reset defaults -> submit -> toast -> refresh -> close flow instead of repeating local effects in each create/edit dialog. Keep local `useEffect` handlers only for intentionally unusual flows that derive dependent fields, apply backend field errors, manage focus, or need custom notification copy.

When server actions expose field-level backend errors, client forms should call `applyFieldErrors(form, state.fieldErrors, mapping)` from `src/lib/forms/applyFieldErrors.ts`. Keep the backend-to-form field mapping colocated with the form, but keep the repetitive `setError` loop in the shared helper.

Forms should use shadcn form primitives from `src/components/ui/form` when they are managed by `react-hook-form`; repeated controlled fields should compose adapters from `src/components/form-fields` so labels, descriptions, errors and ARIA attributes are wired consistently. Use adapter extension points such as `InputFormField.formatValue` for small input-normalization needs before adding local `FormField` render blocks. File uploads should use `FileFormField` so file inputs remain uncontrolled in the DOM while still participating in React Hook Form validation and native `FormData` submission. Checkbox-driven checklists should use `CheckboxFormField` so React Hook Form state and native `FormData` submissions both receive explicit boolean values. Toggle-style booleans that do not need native `FormData` serialization should use `SwitchFormField`. Single time-of-day fields should use `TimeInput` through `InputFormField`, and repeated start/end time inputs should use `TimeRangeFormFields` rather than duplicating two local `InputFormField` blocks. Numeric form fields should normalize through Zod coercion/preprocessing when the same schema is used by React Hook Form and server actions. Dialog forms that need route identifiers should register hidden fields with React Hook Form and validate them in the shared action schema instead of parsing untyped hidden values separately. School settings sections that share one backend endpoint should still define section-specific React Hook Form schemas and build partial PATCH payloads in the action layer; the data, organization and preferences tabs all follow this pattern. The `form-fields` index file is a barrel only; add or change adapter implementations in separate component files. Authentication and profile-security password forms keep client and server validation in shared `lib/schemas.ts` files so password reset, registration and password-change rules stay aligned across UI validation and server actions. Forms that save through imperative callbacks, such as profile personal data, announcement editing, email-verification resend, account deactivation and payment checkout, should still use React Hook Form and shared field adapters for edit mode instead of maintaining a separate local draft object. Server-action forms that still submit plain `FormData` may keep `FormSection` for route-local section layout, but field labels and validation messages should use the current React Hook Form adapters instead of the removed legacy `FormControlGroup` and `FieldError` wrappers. Select controls should use the shared `SingleSelect`, `MultiSelect` or `BoolSelect` components instead of native `<select>` elements or duplicated class strings. Input adornments should use `InputGroupAddon` only for passive text or icons that forward pointer focus to the field; real actions inside an input group should be rendered with `InputGroupButton` rather than making the addon itself a fake interactive element. Profile account and personal tabs should keep the top-level tab components as orchestration only; status/security/verification tiles and read-only/editable personal field groups live in focused child components.

Feature tables should use `StaticTable` from `src/components/static-table` and keep their column skeleton in a colocated `components/columns.tsx` file. Feature components should handle empty states, pagination, mobile card fallbacks and permission flags, while `columns.tsx` owns column headers, cell renderers and one-off formatting helpers for that table. Import `@/components/ui/table` only inside the shared table abstraction or in a documented one-off exception. Repeated empty states should use `EmptyState` from `src/components/EmptyState.tsx`; actions belong in the `action` slot and should usually be rendered with `EmptyStateAction`. Entity/table empty states can keep using `EntityListEmptyState`, which is a thin domain wrapper over the same base component.

Metric and statistic tiles should use `MetricTile` and `MetricTileGrid` from `src/components/metrics`. Domain wrappers such as `EntitySummaryCards`, pricing/profile metric tiles, student-course overview tiles and staff summary tiles may stay colocated when they own domain copy, but their visual layout should delegate to the shared metric components instead of duplicating rounded-card, icon, label and value markup. Keep metric tile variant classes and subparts inside the shared metrics module instead of adding class maps or nested presentation helpers to route components.

Theory learning routes under `src/app/(dashboard)/teoria/` should share question and answer presentation through `components/AnswerOptionKey.tsx`, `components/TheoryAnswerOptions.tsx`, `components/TheoryQuestionCard.tsx`, `components/TheoryPracticeSessionView.tsx`, `components/TheoryPracticeEmptyState.tsx`, `components/TheoryPracticeResultSummary.tsx` and labels from `lib/question-format.ts`. Non-timed practice state belongs in `hooks/useTheoryPracticeFlow.ts`. Route clients for quick review, mistakes and categories should only keep mode-specific copy, links, metadata badges, routing and server-action wiring locally; answer-card styling, empty states and result summaries should not be duplicated per route.

Date inputs should use the shared `DatePicker` from `src/components/date-picker/`. It wraps the shadcn/Radix popover and `@daypicker/react`, supports both `single` and `range` modes, and keeps the trigger visually aligned with regular input fields. Do not introduce native `input type="date"` controls in forms or filters. Import the component only through `@/components/date-picker`; keep route code away from DatePicker internals such as `SingleDatePicker`, `RangeDatePicker`, `DatePickerTrigger`, formatting helpers, and shared styles. The underlying `Calendar` must stay aligned with the installed DayPicker v10 API from `@daypicker/react`, expose real ARIA state on the trigger, and keep the popover constrained to the viewport so it remains usable on mobile and desktop screens. Keep the fallback `rdp-*` class names local to `Calendar` instead of importing optional helper utilities, so minor package export changes do not break type-checking.

## Code quality checks

Use `pnpm lint` for static code-quality checks. The command runs ESLint directly instead of `next lint`, because the Next.js CLI wrapper is deprecated and will be removed in Next.js 16. It targets `src`, `eslint.config.mjs` and `next.config.ts` instead of the whole repository, so generated Next.js output such as `.next` and `next-env.d.ts` is never linted. Warnings are treated as failures through `--max-warnings=0`, so new rules should be introduced together with code cleanup when they would otherwise report existing issues.

Use `pnpm check` before opening a larger pull request. It runs `pnpm typecheck`, `pnpm lint` and `pnpm format:check` in sequence, so type errors, lint violations and formatting drift are caught by one command.

The lint configuration intentionally enforces a few project-specific conventions:

- Tailwind font weights are limited to `font-normal` and `font-bold`; only the Google and Facebook auth buttons may keep their required brand-specific weight.
- New form UI should not introduce native `<select>`, `input type="date"`, `input type="time"` or `input type="datetime-local"`; use `SingleSelect`, `MultiSelect`, `BoolSelect`, `DatePicker` and `TimeInput` instead. Date-time values should be modeled as separate date/time form fields and merged in schema or action code. Time-of-day fields should use the shared `TimeInput` wrapper instead of duplicating native time inputs in feature components.
- Boolean fields managed by React Hook Form should use `CheckboxFormField` when they must submit through `FormData`, because it serializes explicit `true`/`false` values for server actions.
- Dynamic form rows should use React Hook Form field arrays and dotted `FormData` names, not separate local collections serialized into JSON hidden inputs. Server actions should rebuild the array shape and validate it with the same Zod schema.
- Zod schemas should not use deprecated chained string formats such as `z.string().email()`, `z.string().url()` or `z.string().uuid()`.
- Barrel files must not use `export *`; list all exported names explicitly, including type-only exports with inline `type` specifiers.
- Do not add compatibility-only route aliases, service wrappers or fallback code paths when one current implementation is enough; remove stale compatibility shims instead of documenting them as supported behavior.
- Review shared components above roughly 180 lines before adding new behavior. Generic primitives should stay generic, while domain copy and domain decisions belong in route-level or domain-level components.
- `eslint-disable` comments are treated as code debt and must stay useful; unused disable directives fail lint.

## Local development port

The frontend development and production preview scripts bind Next.js to port `3001` by default. Keep `NEXT_PUBLIC_APP_ORIGIN=http://localhost:3001` aligned with this port in `.env.local`, and keep backend `DJANGO_CORS_ALLOWED_ORIGINS` and `FRONTEND_APP_URL` aligned with the same origin.

## Rendering and state

- Server pages fetch initial data and parse URL search params.
- Client components own transient UI state, form state, optimistic updates, and interactive controls.
- URL-backed filters and pagination use `nuqs` and route-level loaders. School-panel list filters should compose `EntitySearchFilters`, `FilterSheetField` and URL filter helpers from `src/components/entity/filters` instead of duplicating search input, filter-sheet, active-count, `shallow: false` wiring and `page: 0` resets in every route. Paginated filters should update URL state through `createFilterValueSetter`, `createNullableFilterSetter`, `setDateRangeFilter` or `setFiltersWithPageReset`; keep `useUrlStringFilter` for simple non-paginated string filters. Full list routes that can grow should expose `page`/`pageSize` through `createPaginationLoader()` and pass derived `limit`/`offset` to API fetchers; fixed local limits belong only to documented dashboard preview cards.
- Dashboard navigation state is fetched by the server layout and then shared through `DashboardNavStateProvider` so the sidebar and mobile bottom navigation stay synchronized.

## Styling

The application uses Tailwind CSS utilities with shared UI primitives under `src/components/ui/`. Feature components should prefer composition of small cards, rows, and form controls over large monolithic components. Avoid stacking heavy bordered boxes inside other cards; for nested information blocks prefer shared local surface/row helpers that use existing semantic backgrounds, spacing and shadows before adding another `border` utility. Large detail screens should keep the top-level component focused on layout and delegate sections to colocated cards; `StudentCourseDetails`, `StaffMemberDetails` and `CourseDetails` follow this pattern.

Icons rendered in flex rows should include `shrink-0` either directly on the icon or through a shared wrapper such as `IconText`, `BgIcon`, `Badge` or `Spinner`. This keeps icons from collapsing when adjacent labels wrap or truncate. Prefer `IconText` for simple icon + label rows, card-title icon labels, detail metadata rows and notice headers. Use `size` for shared icon/text scale, `iconTone` for common colors, `iconPosition="end"` for inline CTA labels where the arrow belongs after the text, `childrenAsText` when the child is plain text that should be wrapped in the component's internal `span`, and custom children when the content contains richer markup. Do not add `mt-*` classes to `IconText` icons; keep vertical alignment controlled by the wrapper alignment and content layout. Do not pass `variant="default"` to shared UI primitives when the component already defines that value as its default variant; omit the prop to keep JSX focused on non-default behavior. For simple optional JSX, prefer `condition && (...)` over `condition ? (...) : null`; keep ternaries for real two-branch UI choices and use explicit boolean comparisons for numeric values. See [Conditional rendering](conditional-rendering.md).
