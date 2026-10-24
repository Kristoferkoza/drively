# Frontend patterns

Shared conventions for `apps/web` forms and reusable UI. Reach for the shared
component or helper before hand-rolling one; `pnpm lint` enforces the hard rules.

## Forms and server actions

Server actions that validate input, call the backend, revalidate and return a
`FormState` should use the shared helpers in `src/lib/actions.ts`:

- `createMutationAction` for form-backed mutations driven by `FormData`
  (from `useActionState`). It parses/validates, calls the backend, maps
  failures to a `FormState`, revalidates and logs unexpected errors.
- `runMutationAction` for imperative mutations without `FormData` (delete,
  deactivate, complete, approve, notification read-state, public auth).

Parse `FormData` with `src/lib/forms/form-data.ts` (`getStringValue`,
`getBooleanValue`, `getFormArrayIndexes`, ...) and parse backend errors with
`src/lib/api-errors.ts`. Never `throw response`; use `throwApiErrorResponse`
then map the typed error to a `FormState`. Map backend field errors to RHF with
`applyFieldErrors` (`src/lib/forms/apply-field-errors.ts`).

A required choice of a record (a person, a resource, a field to correct) starts
from the form's context or the edited record, otherwise empty with the schema's
Polish "Wybierz ..." message; never from the first entry of a list. A view
selector (which instructor's calendar is shown) and a default the school
configured (`isDefault`) are not this case.

A `'use server'` module may export only async functions, and
`createMutationAction` returns one, so exporting its result directly is legal:
`branches/actions.ts` and `actions.ts` do exactly that and are
imported by client components. Most actions still wrap the factory in a named
async function, which is worth keeping where the extra name says something (a
different argument order, a log label, a comment about the call). Both shapes
build.

Canonical action shape:

```ts
const saveEntityMutation = createMutationAction<Input, Result, FormState>({
    parse: getEntityInput,
    mutate: saveEntityService,
    isSuccess: (result) => result.success && Boolean(result.data),
    failure: ({ result }) => ({ success: false, message: result.error?.message }),
    revalidate: ({ input }) => [
        schoolRoutes.dashboard.format({ schoolSlug: input.schoolSlug }),
    ],
    success: () => ({ success: true, message: 'ok' }),
    logLabel: 'saveEntity',
});

export async function saveEntity(prev: FormState, data: FormData) {
    return saveEntityMutation(prev, data);
}
```

Rules:

- `'use server'` files export only async server-action functions. No re-export
  barrels, no type exports; import types from a sibling `types.ts`.
- Zod v4: use `z.email()` / `z.uuid()` (not `z.string().email()`) and the
  `{ error: '...' }` message param (not the deprecated second-arg string).
- Post-submit UI is declarative: `useFormStateToast(state, options)` for
  toast/refresh/close on a page form. A form in a dialog renders through
  `EntityFormDialog` with `useDialogForm`, which wires the reset on open, the
  toast and the close after success; `apps/web/CLAUDE.md` states the rule, and
  `tests/components/dialog-form.test.ts` names the two dialogs that still wire
  the hooks by hand and why. Only drop to a local `useEffect` for unusual behavior.
- A failed submit moves focus to the first invalid control in reading order and
  centers it (`focusFirstInvalidControl`, `src/lib/forms/focus-first-invalid.ts`,
  run by `useHookFormActionState` with RHF's own `shouldFocusError` off). It finds
  the control by `aria-invalid`, which `FormControl` sets, so a select or a date
  field is reached although its adapter keeps RHF's ref off the control; a new
  adapter only has to pass the `FormControl` props on to its focusable element.
- RHF forms compose the adapters in `src/components/form-fields`
  (`InputFormField`, `DatePickerFormField`, `SingleSelectFormField`,
  `CheckboxFormField`, `TimeRangeFormFields`, ...). An inline form that stays
  mounted across saves passes the stored state as `values` to
  `useHookFormActionState` as well as `defaultFormValues`: a read that changed
  (a refused stale save, `CourseReadinessForm`) resets the fields to it, an
  identical one leaves the user's typing alone. Even imperative dialogs that
  do not submit `FormData` should use `useForm` + a shared Zod schema and call
  the action from `form.handleSubmit`.
- Hard rule (lint-enforced): no native `<select>`, `input type="date"`,
  `input type="time"` or `input type="datetime-local"` in feature code. Use
  `SingleSelect`/`MultiSelect`, `DatePicker` and `TimeInput` instead.
- A select's reset row reads as the closed field does when empty, its
  `placeholder`: a filter names that state ("Wszyscy instruktorzy", "Każdy
  stan"), not "Wybierz…". Pass `clearOptionText` only where clearing means
  something else ("Brak przypisanego instruktora").

### Destructive and money-writing confirmations

A confirmation whose answer deletes, revokes, cancels, disables or locks passes
`variant="destructive"` to `ConfirmDialog` (or `ConfirmActionButton`), so the
confirm button is red; a money write (recording a payment, creating a refund)
is confirmed with the default variant. That confirm is the only filled red
button: its trigger, and any destructive button outside a dialog, is
`destructive-outline`. A delete never fires on a single click:
a bound server action behind a form goes through a confirmation that submits
the form by id. `tests/components/confirm-dialog.test.ts` fails on a destructive
answer without the variant and on a file that imports a destructive action with
no confirmation, unless `CONFIRMED_ELSEWHERE` names it with the reason.

### Unsaved changes

A form whose edits would be lost asks before they go, through
`useUnsavedChangesGuard(dirty)` (`src/hooks/use-unsaved-changes-guard.tsx`).
While `dirty` holds it hooks `beforeunload` (the browser's own prompt) and
catches in-app link clicks in the capture phase, tabs included, and asks
"Odrzucić niezapisane zmiany?" in a `ConfirmDialog`; render its
`discardDialog` beside the form. A dialog routes its close through
`confirmDiscard(close)`. No draft is kept. A form built on
`useHookFormActionState` reads `form.formState.isDirty` and calls
`form.reset(form.getValues())` on success, because the hook does not reset
after a save. `EntityFormDialog` and `SchoolSettingsFormCard` carry the guard
themselves, so their forms only reset on success; the close after a save
bypasses the question. Built by hand: the lesson documentation dialog, both
schedule editors, the theory attendance sheet, the staff access card and the
announcement edit dialog. A long form keeps its save in view: a dialog footer
through `<DialogFooter sticky>` (it must end the dialog content), a page or
card through `StickyCTAWrapper`. `tests/lib/unsaved-changes.test.ts` fails on a
school, staff or learner form without the guard unless `UNGUARDED` names it
with the reason, a short form with its save right under the fields.

## Reading what a mutation answered

A feature module that writes through `api.post` / `api.patch` reads the response
with `readMutation` (`src/server/read-mutation.ts`), which decides the three
outcomes once:

```ts
export const reserveMyCourseLesson = async (
    input: ReserveMyCourseLesson,
): Promise<MyCourseLessonReservationMutationResult> => {
    const response = await api.post(path, payload);

    return readMutation(response, {
        key: 'lesson',
        parse: (raw) => rawDrivingLessonSchema.parse(raw),
        fallbackMessage: 'Nie udało się zarezerwować jazdy.',
        failureCode: 'MY_COURSE_LESSON_RESERVATION_FAILED',
    });
};
```

- 400, 403 and 404 are refusals the person can act on, so they come back as
  `errorMessage` next to a null record, worded by the backend where it said
  something and by `fallbackMessage` where it did not.
- 401 throws `SessionExpiredError`: the session ended mid-write (signed out in
  another tab), and `createMutationAction` turns it into `redirectToLogin()`,
  so the person signs in and returns to the same address instead of reading a
  polite "nie udało się". An action outside that helper catches it the same way.
- Anything else throws `failureCode`: the caller cannot fix it.
- A write that also refuses with another status passes `refusalStatuses`
  (course exams and the readiness checklist list 409, so the update action can
  revalidate after a stale edit); the result carries `status` for exactly that
  branch.
- `key` names the record the feature calls it by, so the result reads as
  `{ lesson }`, `{ exam }` or `{ message }` at the call site.

Server actions still shape their own `FormState`; `readMutation` is for the data
layer underneath them.

## Date picker

Use `DatePicker` from `@/components/date-picker` instead of native
`input type="date"`. Values are stored as `yyyy-MM-dd` (time-zone independent).
A single date is typed in `dd.mm.rrrr` segments (react-aria `DateField`) and
also picked from the calendar behind its icon; a range keeps the trigger that
displays Polish `dd.MM.yyyy`. Supports `mode="single"` (default) and
`mode="range"`. For date + time render separate `DatePicker` and `TimeInput`
fields, never `input type="datetime-local"`.

Plain `FormData` forms pass `id`/`name`/`required` (a hidden input carries the
ISO value). RHF forms use `DatePickerFormField`.

```tsx
<DatePicker name="birth_date" value={birthDate} onValueChange={setBirthDate} />
```

`TimeInput` takes a typed time as people write it (`9:15`, `9.15`, `915`,
`0915`, or the hour alone) and commits it on blur or Enter, not per keystroke.
Focus selects the shown value, so typing replaces it; a draft it cannot read is
named beside the field and the previous value stays. Focus alone never opens
the picker, a click, a tap or Enter does, so a field focused by a failed
validation does not cover its own message.

## Time input

Use `TimeInput` from `@/components/inputs/TimeInput` instead of native
`input type="time"`. It keeps submit-safe `HH:mm` values (compact `1330` and
spaced `13 : 30` typing both commit as `13:30`); arrows/step buttons move by 15
min (`minuteStep` to change). It is the only file allowed to render the native
time input.

RHF forms compose it through `InputFormField`; use `TimeRangeFormFields` for
paired from/to inputs. Keep time-to-payload conversion in the schema or action.

```tsx
<InputFormField control={form.control} name="startTime"
    label="Godzina" inputComponent={TimeInput} required />
```

## Static table

Read-only entity lists use `StaticTable` from `src/components/static-table`
instead of assembling `TableHeader`/`TableRow`/`TableCell`. Do not import
`@/components/ui/table` in feature code (add a comment for a deliberate one-off).

Keep `columns.tsx` next to the list view; the list component owns empty states
and mobile fallbacks. A server-paginated list with URL filters renders through
`FilteredList` (`src/components/FilteredList.tsx`), which holds the pagination
and the pending state of its filters (`apps/web/CLAUDE.md`). Use a static `createColumn` array
when columns never change, or a `get...Columns({ ... })` factory when cells need
route ids, permission flags or option lists. Do not widen columns with `any`.

A table column is never narrower than its longest word, and `wrap-break-word`
alone does not change that inside a table. Text someone typed in a cell is
capped (`md:max-w-48 wrap-break-word` on the learner's name in the waiting
queue) or, for an address, breaks anywhere (`break-all`); otherwise one surname
with no space in it pushes the whole table into a sideways scroll.

`EmptyState` defaults to a neutral `Inbox` icon. A list a search or a filter
emptied passes `icon={SearchX}` itself, and a list with nothing in it yet passes
its domain icon (`GraduationCap` for courses, `ShoppingBag` for services).

```tsx
export const paymentColumns = [
    createColumn<Payment>({
        header: 'Kursant',
        cell: (payment) => <span>{payment.studentName}</span>,
    }),
];
```

## Conditional rendering

Use the most direct form for the branch:

- Optional JSX: `cond && <X />`, not `cond ? <X /> : null`.
- Two real branches: keep a ternary (`pending ? <Spinner /> : <Icon />`).
- Counts: compare explicitly (`items.length > 0 && ...`), never
  `items.length && ...`, which can render a stray `0`.
- Group `||` before `&&`: `(title || description) && (...)`.

```tsx
{exam.resultNote && <div className="text-xs">{exam.resultNote}</div>}
```

## School panel conventions

School-panel list pages (students, finances, documents, reviews, staff, exams,
lessons) share filter and layout wiring; do not copy the search + sheet markup
per route.

- Filters: `EntitySearchFilters` + `FilterSheetField` from
  `src/components/entity/filters`. Keep search/category/sort inline; put
  statuses, date ranges and flags in the sheet (active count = sheet-only
  filters). Update state with the shared setters
  (`setFiltersWithPageReset`, `createClearFiltersHandler`, ...), never a
  hand-written `{ page: 0 }`. The inline row wraps and no control in it
  shrinks below its content, so on a phone a select that does not fit moves to
  the next line instead of cutting its value; a caller's `min-w-0` there has no
  effect. A sort whose values do not fit beside the inline filters on a phone
  leads the sheet below `sm` (exams, service orders), and filters inside a
  section card pass `card={false}`, since a second card costs the first row of
  the list its place on the first phone screen.
- URL state: filters live in search params; search inputs debounce; paginated
  lists reset the page through the shared helpers.
- Pagination: `createPaginationLoader()` in route-local `lib/searchParams.ts`,
  pass `limit`/`offset` to the fetcher, render the shared `Pagination`. The
  response is validated with `paginatedSchema(itemSchema)` from
  `src/lib/pagination.ts`, extended with whatever counts the list answers
  beside its page; no schema writes `items` plus `totalCount` by hand.
- Layout: area roots render an overview (counters/shortcuts), not an instant
  redirect. Keep `DashboardHeader` + route-backed tabs in an area shell
  (`StudentsAreaShell`, ...) using `SchoolAreaTabs`. Area cards, tabs and
  permission predicates live in `szkoly/[slug]/shared/lib/school-area-navigation*.ts`
  and `school-area-tabs-*.ts`;
  add a tab and its permission predicate together. The dashboard scrolls a
  column (`DashboardScrollArea` in `(dashboard)/components`), not the window,
  so Next's scroll reset never reaches it; that component returns it to the
  top when the path changes, and for an address with `#section` it scrolls the
  section into view once it lands in the column: a page streamed after its
  `loading.tsx` skeleton outran the browser's own jump, which a reload skipped.
- Copy: finance/settlement views use business labels (`wyplaty`,
  `konto rozliczeniowe`, `srodki szkoly`), not operator internals; seller
  account, onboarding and payout labels in `src/lib/status/payments.ts`.
- Glossary, one name per state (the owner's decision of 2026-10-08), guarded by
  `tests/ui-copy-glossary.test.ts`:
  - headings, tabs, tiles and column headers say "jazda"/"jazdy", never
    "lekcja"; the `/lekcje` addresses stay, and print documents keep their
    official wording;
  - "rozliczenie" means money only; a past lesson or exam still awaiting its
    outcome is "Do potwierdzenia" (the tab "Jazdy do potwierdzenia");
  - an instructor-change proposal is "Propozycje instruktora", never
    "Propozycje terminów";
  - a delivered document awaiting review reads "Do weryfikacji" whether it was
    received outside the system or uploaded; "Otrzymany" names only the option;
  - a filter value in the address is a Polish slug, never a backend key
    (`naleznosci=po-terminie-8-30`).
