# Drively web guidance

Next.js 16 App Router / React 19 / TypeScript / Tailwind CSS 4 application. The school panel and web product are the established behavioral reference for mobile parity.

## Commands

Nx targets for every app are listed once in `README.md`; this file adds only
what is specific to `apps/web`.

Use Playwright for meaningful user journeys, interaction regressions and accessibility checks. Environment variables: `.env.example` and `docs/development/environment.md`.

`pnpm nx knip web` is this app's unused-code gate: it lists unused files, exports, types and dependencies. Read the report rather than trusting it blindly. A symbol reached only from a config file outside the project graph (for example a pre-commit hook) is a false positive and belongs in `apps/web/knip.json` under `ignoreDependencies`, not in the bin.

## Architecture

- Route features live under `src/app` with colocated `components/` and `lib/`.
- Authenticated server HTTP goes through `src/server/api.ts` and paths in `src/server/api-paths/`.
- Validate backend responses with feature-level Zod schemas. A field group two
  schemas both read is one named base in `src/lib/` that each `.extend()`s
  (`courseVariantIdentitySchema`, `serviceOrderBaseSchema`,
  `createCourseInstallmentSummarySchema`); never a second copy under a new name.
- A count of minutes becomes text („1 godz. 30 min") only through
  `formatMinutesDuration` in `src/lib/formatters/number.ts`; never a
  `Math.floor(minutes / 60)` at the call site.
- A share of a total (a bar's width or height, a percentage) comes from
  `calculatePercent` in `src/lib/formatters/number.ts`, which clamps to 0-100
  and answers 0 for an empty total; never `(value / max) * 100` inline.
- A person's display name comes from `formatFullName` in
  `src/lib/formatters/name.ts`, with the e-mail as the fallback where one exists;
  never `firstName` and `lastName` glued at the call site.
- A field rule the backend decides (a phone number's pattern and length) has
  one validator in `src/lib/` that every form imports, such as
  `phoneNumberSchema` in `src/lib/phone.ts`; never a second regex per form.
  A typed amount of money is read by `parseAmountInput` and refused with
  `WHOLE_ZLOTY_MESSAGE` from `src/lib/whole-zloty.ts`, in a text field with
  `inputMode="decimal"`, because `type="number"` refuses "1 200".
- Use `createMutationAction()` for standard mutation orchestration and cache revalidation.
  Its `parse` returns `toValidationResult(schema.safeParse(...))` from
  `src/lib/forms/to-validation-result.ts`, with a fallback message when the
  first issue's wording should reach the user; never a hand-written success
  and failure branch.
- A text field comes out of `FormData` through `getStringValue` in
  `src/lib/forms/form-data.ts`, which trims and answers `''` for a file; never
  `String(formData.get(...))`, which turns a file into `[object File]`.
- A feature's `lib/api.ts` reads a write's response only through `readMutation`
  (`src/server/read-mutation.ts`), never a local `toXMutationResult` or a
  `response.ok` branch. Driver Zone's `ensureDriverZoneMutationResponse` and the
  social onboarding completion, which ends in a redirect, are the two exceptions.
- An action that ends in a `redirect()` (sign-in, sign-up, social onboarding)
  runs its call through `runRedirectingAction` in `src/app/(auth)/lib/actions.ts`,
  which lets the redirect through before mapping any other error; never a local
  `isRedirectError` from `next/dist`.
- A server action answers with a `FormState`, or a subtype carrying the saved
  record (`profile`, `preferences`); it does not throw to keep a dialog open,
  because `useHookFormActionState` already keeps it open on a refusal and a
  production build hides a thrown message. The media upload actions (avatar,
  school media) are the remaining exception.
- Use `useHookFormActionState()` and shared form-field adapters for forms.
  The hook writes every validated top-level field into the `FormData`, so an
  identifier in the schema and in `defaultFormValues` needs no hidden input;
  a registered hidden input carries only what the hook does not (a field
  outside the schema, an item of a nested array). The one exception is an action with no field of its own (a button that
  invites, hides, reserves, signs or assigns): `<form action>` with hidden
  inputs, `useActionState` and `useFormStateToast` for the failure, nothing
  more. A button that also renders inside another form (`StudentInvitationButton`,
  in the lesson dialog) dispatches from `onConfirm` in a transition instead,
  because forms do not nest. `ChatComposer` is the one named exception with a field: a single
  controlled textarea that has to survive a failed send, its refusal under the
  field instead of a toast, and no validation beyond the non-empty check the
  action answers, so the form helper would add a schema and a resolver for
  nothing. The second allowed shape is an editor that previews before it
  commits: `VacationLeaveEditor` and `ExtraAvailabilityEditor` run
  `useDateExceptionPreview`, which calls a preview action and gates the submit
  behind a confirmation dialog,
  `BookableSlotGenerationDialog` runs a second `useActionState` over a draft
  the user edits first, and `TheoryAttendanceSheet` names its fields
  `status:<uuid>` and `note:<uuid>` per row; the helper carries exactly one
  action and one static schema, so none of the four fits it.
- A form in a dialog renders through `EntityFormDialog`
  (`src/components/entity`), passing `trigger` when it opens from its own
  control, and gets its reset on open, its toast and its close after success
  from `useDialogForm` (`src/hooks/use-dialog-form.ts`), whose result it takes
  whole as `formState`; never a hand-built Dialog, Form and footer, nor the
  three dialog hooks wired by hand.
- A server-paginated table with URL filters renders through `FilteredList`
  (`src/components/FilteredList.tsx`): the filters get its `startTransition`
  and the empty state is the caller's content, worded for the reader; never a
  list that owns its own transition, table and pagination.
- A yes/no confirmation renders through `ConfirmDialog`
  (`src/components/ConfirmDialog.tsx`), opened from its `trigger` or from
  state; never a hand-built `AlertDialogContent`. The only exceptions are
  forms behind a trigger, listed in `tests/components/confirm-dialog.test.ts`.
- A chat thread panel takes its polling, send, composer reset and mark-read
  from `useChatThreadPanel` (`src/components/chat`) and its message and thread
  schema from `src/lib/chat/schemas.ts`; only the header differs per audience.
- Use `nuqs` for shareable URL-backed filter and pagination state.
- Use existing shared shadcn/Radix primitives, form fields, tables, empty states, metrics and entity components before creating new abstractions.
- A subsection of a detail page is a `Card`, rendered through
  `DetailSectionCard` and `DetailSectionTitle` (`src/components/DetailSectionCard.tsx`),
  never a hand-built `bg-card rounded-lg border p-4` div with a bare `Heading`.
  A record inside such a card (its lines on the left, its status or actions on
  the right) is a `RecordRow` (`src/components/RecordRow.tsx`), never a
  hand-built `bg-muted` flex row.

## File names

One rule, enforced by the local `file-name` ESLint rule in `eslint.config.mjs`
(part of `pnpm nx check web`):

- A component (`.tsx` exporting one) is `PascalCase.tsx`; everything else,
  including hooks (`use-exam-clock.ts`), helpers and tests, is kebab-case.
- The module roles of a `lib/` folder carry fixed names: `schemas.ts`,
  `actions.ts`, `api.ts`, `searchParams.ts` (the one camelCase name, kept for
  Next's `searchParams` prop). Several files of one role go under `schemas/`,
  `actions/` or `api/` as kebab-case files, never as `foo-schemas.ts`.
- Exceptions: Next's route files (`page.tsx`, `layout.tsx`, `not-found.tsx`,
  `[param]` segments and the rest of its reserved names) and `*.module.css`.
- Renaming is `git mv` plus the import specifiers; content does not change in
  the same commit.

## UI conventions

- Only `font-normal` and `font-bold`.
- Do not use native select/date/time/datetime-local inputs; use shared adapters.
  A labelled single choice outside a form adapter is a `SingleSelect`
  (`src/components/select`), with its clear option for an optional value; never
  a hand-built `Label`, `Select` and `SelectItem.map`.
- Barrel files use explicit named exports, never `export *`.
- Headings render through `Heading` (`src/components/Heading.tsx`): `level`
  picks the tag, `size` the step of the scale in `DESIGN.md`; a literal
  heading tag of any level lives only in print documents (`*Document.tsx`) and
  in `PrintSection`, and the school panel leaves `<main>` to the dashboard
  layout (`tests/app/szkoly/school-heading-scale.test.ts`).
- A print document is built from `PrintSection` and `PrintRows`
  (`src/components/print/PrintSection.tsx`); never a local copy of either. A
  print page whose record does not exist yet renders `PrintRecordMissing`
  (`szkoly/[slug]/shared/components`), which shows the message in `ErrorBox`.
- Preserve keyboard, screen-reader and focus behavior for dialogs, sheets, menus, forms and dense school-panel views.
- One way to show an error in content: `ErrorState` when a whole data
  section failed and offers a retry, `ErrorBox` when the message stands
  beside a form or an action. `NoticeBox` is `info` or `warning` only; both
  error components carry `role="alert"`, and a form that moves focus to its
  error does so on the `ErrorBox` ref. A refusal that belongs to one field
  outside a form adapter renders under it through `FieldErrorMessage`
  (`src/components/FieldErrorMessage.tsx`), which keeps the line's height while
  empty, with focus moved to the field and the field's `aria-describedby`
  pointing at it.
- Design responsive behavior intentionally; do not hide core actions at narrow widths.

## Design and motion routing

- New substantial UI: use `frontend-design`.
- Existing UI audit/polish: use `drively-web-design-review` and the chosen audit tool.
- Substantial motion: use the pinned web-only `design-motion-principles` skill. It is the sole motion authority.
- Respect reduced motion and test interaction with Playwright.
- Never apply web animation implementations to `apps/mobile`.

## Completion

Run `drively-test-and-verify`. For API changes also run `drively-api-contract`; for school-scoped behavior run `drively-school-permissions`.
