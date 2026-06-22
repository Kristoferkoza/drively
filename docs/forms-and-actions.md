# Forms and server actions

Server actions that validate form input, call the backend, revalidate routes and return a `FormState` should prefer the shared helpers from `src/lib/actions.ts`.

## `createMutationAction`

Use `createMutationAction` for form-backed mutations that receive `FormData` from `useActionState` or `useFormState`.

The helper centralizes the common flow:

1. parse and validate `FormData`,
2. call the backend mutation,
3. map non-success backend responses to a user-facing `FormState`,
4. revalidate affected routes,
5. return a success `FormState`,
6. catch and log unexpected errors with a stable `logLabel`.

The helper supports custom state shapes that extend `FormState`, for example lesson actions can still return field-level conflict errors through `fieldErrors`. Parsers may return `{ success: false, message }` when the invalid state needs a schema-specific message instead of the action-level `invalidMessage` fallback.

## `runMutationAction`

Use `runMutationAction` for imperative mutations that do not receive `FormData`, such as notification read-state changes, public auth requests, practice-answer submissions, delete, deactivate, complete or approve actions.

## FormData parsing helpers

Server actions that parse plain `FormData` should use `src/lib/forms/formData.ts` instead of route-local copies of the same helpers. Use `getStringValue` for trimmed string fields, `getOptionalStringValue` for optional identifiers, `getStringArrayValue` for repeated checkbox/select values, `getBooleanValue` for checkbox or explicit `true` values, and `getFormArrayIndexes` for dynamic rows such as course variants, service discount rules or availability ranges.

Keep custom parsers only when the field has route-specific semantics, for example a boolean value with a default fallback or a field that must preserve whitespace exactly. Otherwise avoid one-off `formData.get(...)` wrappers in action files.

## Backend error responses

Shared API error parsing lives in `src/lib/api-errors.ts`.

Use:

- `parseApiErrorResponse(response, fallback)` when the action needs the parsed message and raw backend payload,
- `parseApiErrorMessage(response, fallback)` when the action only needs a user-facing message from a raw `Response`,
- `parseApiErrorMessageFromUnknown(error, fallback)` when a catch block should handle both typed API errors and legacy raw `Response` errors,
- `throwApiErrorResponse(response, fallback)` when a service intentionally throws after a failed backend mutation; do not throw the raw `Response` object,
- `parseApiFieldErrors(raw, fieldMap)` when backend field names or conflict fields should be mapped to local form fields,
- `parseApiMutationResponse(response, schemaParser, fallback)` when a service should return a typed `{ success, data, error }` result instead of throwing or returning `null` for expected validation/permission errors.

The parser understands common backend shapes such as `detail`, `message`, `error`, `errors`, `fields`, `nonFieldErrors`, `non_field_errors` and `conflicts`. Route modules should avoid one-off JSON parsing for these shapes unless the endpoint has intentionally unusual semantics.

Services and server actions must not do `throw response` for failed backend calls. Throwing a raw `Response` can surface in Next.js as an opaque runtime error named `Response`, especially for `<form action={...}>` submissions. Use `throwApiErrorResponse` or a feature-level helper such as `ensureDriverZoneMutationResponse`, then map the typed error back to a `FormState`, redirect status or toast message in the action layer.

When a mutation works directly with a `Response`, use:

- `responseSucceeded` as the `isSuccess` predicate,
- `parseApiErrorMessage(response, fallback)` in the `failure` callback.

When a service already returns `ApiMutationResult<T>`, the action should use `result.error?.message` in `failure` and read successful payloads from `result.data`.

## `use server` entrypoints

Files marked with `'use server'` must export only async server-action functions. Do not use them as re-export barrels, even when every re-exported symbol points to an async action in another file. Do not export types or interfaces from a `'use server'` file either; import those types directly from a sibling `types.ts` module. Client components must never import type aliases from server-action files, because Turbopack still validates the server boundary and can fail the build even when the import is type-only.

When a route needs a stable import surface, keep implementation helpers and mutation factories in focused submodules without the `'use server'` directive, then expose them through explicit async wrappers from the single `'use server'` entrypoint. Factory-created actions and actions imported from focused implementation modules should be called from those wrappers instead of being exported directly from a server-action boundary, so the module boundary remains easy for Next.js to validate.

## Recommended action shape

```ts
const saveEntityMutation = createMutationAction<
    EntityFormInput,
    EntityMutationResult,
    FormState
>({
    parse: getEntityInput,
    mutate: saveEntityService,
    isSuccess: (result) => result.success && Boolean(result.data),
    failure: ({ result }) => ({
        success: false,
        message: result.error?.message ?? 'Nie udało się zapisać zmian.',
    }),
    revalidate: ({ input }) => [`/szkoly/${input.schoolUuid}`],
    success: () => ({ success: true, message: 'Zmiany zostały zapisane.' }),
    invalidMessage: 'Nieprawidłowe dane formularza.',
    errorMessage: 'Nie udało się zapisać zmian.',
    logLabel: 'saveEntity',
});

export const saveEntity = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => saveEntityMutation(previousState, formData);
```

Do not export `createMutationAction(...)` or another factory-created action directly from a `'use server'` file. Keep the factory result in a non-exported `*Mutation` constant and expose an explicit `async` wrapper, otherwise Next.js/Turbopack can reject the module with `Server Actions must be async functions`. Prefer `export async function actionName(...) { ... }` for route-level server actions, especially in files imported by client components; it keeps Next.js/Turbopack analysis explicit and avoids brittle multiline `export const action = async (...) => ...` forms.

Route helpers that build anchor links or select route variants should avoid dynamic object indexing such as `routeMap[key]` when the key comes from a parameter. Prefer explicit `if` / `switch` branches for small unions so ESLint's `security/detect-object-injection` rule stays clean without disabling security checks.

Avoid repeating the same `try/catch -> if (!response.ok) -> revalidatePath -> return FormState` structure directly in route modules unless the action has intentionally unusual control flow. Keep explicit `try/catch` blocks only when the action must throw a domain-specific error to an imperative client handler or preserve redirect/auth control flow.

Large route-level action files should be split by responsibility instead of growing inline helpers. Keep the server-action entrypoint focused on composition, move `FormData` parsing and backend payload mapping to `*-payload.ts`, move field-error mapping to `*-errors.ts`, and move repeated route invalidation to `*-revalidation.ts` or a small action factory when several actions share the same API/revalidation flow.

## Zod v4 schemas

Schemas should use the Zod v4 API consistently. Prefer top-level string format validators such as `z.email()`, `z.url()` and `z.uuid()` instead of deprecated chained formats like `z.string().email()`, `z.string().url()` or `z.string().uuid()`. When form values need normalization before validation, normalize first and then pipe into the format schema, for example `z.string().trim().pipe(z.email({ error: 'Podaj poprawny adres email' }))`.

Custom validation messages should use the unified `{ error: '...' }` parameter. Avoid the deprecated second-argument string form such as `.min(1, '...')` and the deprecated `{ message: '...' }` option on refinements. `ctx.addIssue({ message: '...' })` remains valid for custom issues created inside `superRefine`, because `message` is the issue payload field there rather than the schema error customization API.

## FormState toast handling

Client forms that submit through `useHookFormActionState` should use `useFormStateToast(state, options)` from `src/hooks/useFormStateToast.tsx` instead of repeating a local `useEffect` that checks `state.message`, calls `toast.success` / `toast.error`, refreshes the router, resets the form or closes a dialog. Keep the server action responsible for returning a clear `FormState`; keep post-submit UI effects declarative through the hook.

Use the hook without options when the form only needs standard success/error toasts:

```ts
useFormStateToast(state);
```

Pass `onSuccess` for local side effects such as `router.push(...)` after a toastable save. Prefer this over writing success/error status into URL query params only to render one-off alert boxes after a redirect. Dialog forms should usually compose the smaller dialog hooks instead of repeating inline close/reset/refresh effects. Dense dialog forms should also cap the content height with `max-h-[90vh] overflow-y-auto` so mobile screens and short laptop viewports can still reach the footer actions:

```ts
const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

useDialogFormReset({ form, open, values: defaultValues });

useFormStateToast(state, {
    onSuccess: closeDialogOnSuccess,
});
```

Use `useDialogFormReset` when a dialog form should discard dirty local values and return to current defaults after opening, especially in create/edit dialogs that stay mounted. Use `useCloseDialogOnSuccess` when successful submission should close the dialog and refresh route data. Pass `onSuccess` to that hook only for additional local work such as `form.reset()` or parent state updates.

Prefer a local `useEffect` only when the form has intentionally unusual behavior, for example it must derive dependent fields, apply backend field errors, focus an inline alert for screen readers, or show a non-standard toast description.

## Backend field error mapping

When a server action returns backend field errors for a React Hook Form form, map them with `applyFieldErrors` from `src/lib/forms/applyFieldErrors.ts` instead of repeating one `form.setError(...)` block per field in the component. Keep backend-to-form field name differences explicit at the call site:

```ts
applyFieldErrors(form, state.fieldErrors, {
    enrollmentUuid: 'enrollmentUuid',
    instructorUuid: 'instructorUuid',
    startsAt: 'lessonDate',
    endsAt: 'durationMinutes',
});
```

The action layer should still parse and normalize backend payloads with `parseApiFieldErrors(raw, fieldMap)`. The client helper is only responsible for applying the already-normalized messages to the relevant RHF controls, so feature components stay focused on form flow instead of repetitive error plumbing.

## Shared form controls

React Hook Form based forms should use the shadcn form primitives from `src/components/ui/form`. Repeated controlled fields should compose the adapters from `src/components/form-fields`: `InputFormField`, `TextareaFormField`, `DatePickerFormField`, `CheckboxFormField`, `SwitchFormField`, `SingleSelectFormField`, `MultiSelectFormField`, `BoolSelectFormField` and compound groups such as `TimeRangeFormFields`. Time-of-day fields should use `TimeInput` through `InputFormField`, while repeated from/to pairs should use `TimeRangeFormFields`. Keep `src/components/form-fields/index.ts` as a barrel only; component code should live in separate files so field adapters stay easy to review and extend.

The adapters are responsible for connecting labels, descriptions, validation messages and `aria-describedby` through shadcn `FormControl`. Use `showLabel={false}` only when the field has a visible contextual label elsewhere; the adapter still renders a screen-reader-only label. `InputFormField` can receive custom input components such as `EmailInput` and `PasswordInput`, so auth forms should not duplicate local `Label` + input wiring. Use its `formatValue` prop for simple display normalization, such as grouping and uppercasing school invite codes, instead of writing local `FormField` blocks only to customize `onChange`. Keep the shared adapters compatible with Zod schemas that transform or default values: React Hook Form controls store the schema input shape while `handleSubmit` can expose the parsed output shape, so adapter typings must preserve both generic sides instead of assuming they are identical. When a React Hook Form value also has to be submitted through `new FormData(formRef.current)`, prefer an adapter that writes the needed native value for you, for example `SingleSelectFormField` forwards the RHF field name to Radix Select, `DatePickerFormField` writes the selected date through the shared date picker, and `CheckboxFormField` writes a `true`/`false` hidden input for Radix checkbox state. Set `submitValue={false}` only when the form already submits a serialized payload instead of individual checkbox fields.

Server-action forms that still submit plain `FormData` may keep `FormSection` from `src/components/form-controls` for route-local section layout, but field-level wrappers should come from the current React Hook Form adapters instead of the removed legacy `FormControlGroup` and `FieldError` components. Select-like controls should use `SingleSelect`, `MultiSelect` and `BoolSelect` from `src/components/select`. `SingleSelect` supports uncontrolled `defaultValue` and normal form submission through its `name` prop; `MultiSelect` renders repeated hidden inputs when `name` is provided.

Use `Input`, `TimeInput`, `Textarea`, `DatePicker`, `SingleSelect`, `MultiSelect` and `BoolSelect` instead of copying low-level Tailwind classes such as `border-input bg-background ring-offset-background ...` in feature forms. This keeps dialog forms, inline edit forms and course/student cards visually aligned while preserving normal HTML form submission.

Lesson scheduling uses the same `useHookFormActionState` bridge as the smaller lesson forms. `LessonScheduleDialog` should remain the dialog shell: open state, default values, server-action submit, toast/close behavior and field composition. Defaults derived from the edited lesson live in `lesson-schedule-defaults.ts`, select filtering and labels live in `lesson-schedule-options.ts`, and `LessonScheduleFields` composes the student/resource/date/time/number fields through shared adapters before the action builds backend `startsAt` / `endsAt` values from the validated date, time and duration fields.

Profile personal data is a React Hook Form form even though it saves through an imperative `onSave` callback instead of a `FormData` server action. The edit mode uses `userProfileFormSchema`, `InputFormField`, `DatePickerFormField` and `CheckboxFormField`; read-only rows stay presentational through `ProfileReadOnlyFields` and `ReadOnlyProfileField` so the profile tab does not keep a parallel local draft object.

Imperative dialogs that do not submit `FormData` should still prefer React Hook Form when they collect user input. Use `useForm` with a shared Zod schema and the same `form-fields` adapters, then call the imperative action from `form.handleSubmit`. This keeps edit dialogs, confirmation dialogs and auth utility flows aligned with the rest of the form system without forcing every mutation through `useActionState`.

Announcement editing, email-verification resend and account deactivation now follow this imperative RHF pattern. Announcement editing uses `announcementEditFormSchema`, `InputFormField`, `TextareaFormField` and `SwitchFormField`; the resend flow uses `emailVerificationRequestSchema` with `InputFormField` and `EmailInput`; account deactivation uses `deleteAccountSchema` with `InputFormField` inside the destructive confirmation dialog. The announcements list page keeps dialog state in `components/announcement-dialogs/useAnnouncementDialogs.ts` and dialog composition in `ManagedAnnouncementDialogs.tsx`, so `AnnouncementsDialogsController` stays focused on connecting the list to the active dialog. Announcement server actions keep the public `lib/actions.ts` entrypoint small and move constants, payload parsing, mutation result mapping and revalidation paths to `lib/announcement-actions/*`.

Payment checkout follows the same imperative RHF pattern. `CourseCheckout` wraps the checkout page in a semantic `Form`, validates `courseCheckoutSchema`, renders terms acceptance through `TermsCard` and `CheckboxFormField`, and calls `createCourseEnrollmentAction` from `form.handleSubmit` with the validated acceptance values. The server action reuses `createEnrollmentInputSchema` so client and server validation agree that both acceptance fields must be true.

## Current form patterns

The profile security password-change card now follows the same pattern as password reset: `changePasswordSchema` is used through `zodResolver`, password inputs are rendered through `InputFormField` with `PasswordInput`, and the submit UI is a semantic `<form>` with `noValidate` so browser validation does not conflict with Zod messages.

Course detail forms use the same server-action bridge through `useHookFormActionState`: course review and WORD exam creation keep their Zod schemas in `src/app/(dashboard)/moje-kursy/lib/schemas.ts`, render fields through `SingleSelectFormField`, `InputFormField` and `TextareaFormField`, and let the action parse the same schema from `FormData` before calling the backend. Schema outputs passed to shared API helpers should match the helper input types exactly; for example optional datetime form fields should emit an empty string when unset if the API helper maps that value to `null`.

`CourseDetails` under `src/app/(dashboard)/moje-kursy/components/` is a composition component. Header, summary tiles, progress, next lesson, payment and contact sections live in focused child cards, while course documents/readiness, exams and reviews keep their existing form-owning components. Keep new course-detail sections in separate files instead of growing `CourseDetails` again.

Document upload and update forms follow the same pattern. `CourseDocumentUploadForm` uses `FileFormField` and `courseDocumentUploadSchema` from `src/lib/course-readiness/schemas.ts`, while school-side document edits use `schoolCourseDocumentUpdateSchema`. File inputs must stay uncontrolled at the DOM level, but the adapter still registers the selected `File` with React Hook Form for client validation and keeps the native input name available for `new FormData(formRef.current)` submissions.

Course readiness checklist edits are split into `CourseReadinessForm` so the read-only `CourseReadinessCard` can stay focused on presentation. The form uses `courseReadinessUpdateSchema`, `InputFormField`, `TextareaFormField` and `CheckboxFormField`; checkbox adapters submit explicit hidden `true`/`false` values so server actions can parse boolean fields from `FormData` without relying on native unchecked-checkbox omissions.

Lesson cancellation uses the same pattern as the smaller course forms. `CancelLessonDialog` validates `cancelLessonSchema`, registers hidden route identifiers through React Hook Form, renders the reason through `TextareaFormField`, and lets `cancelLessonAction` parse the same schema before sending the trimmed reason to the backend.

School preference settings are the first school settings form migrated to the shared bridge. `SchoolPreferencesSettingsForm` uses `schoolSettingsPreferencesUpdateSchema`, registers hidden `schoolUuid` and `section` fields through React Hook Form, and renders the active toggle with `CheckboxFormField` so the server action receives explicit `true`/`false` values instead of depending on native checkbox omission behavior.

School organization settings continue the same school-settings pattern. `SchoolOrganizationSettingsForm` uses `schoolSettingsOrganizationUpdateSchema`, keeps read-only join-code and registry metadata in `components/school-organization-settings/SchoolOrganizationMetadata.tsx`, renders editable registry fields through `SchoolOrganizationEditableFields`, and lets the shared action build the partial `organization` PATCH payload.

School data settings now use the same bridge as the other settings tabs. `SchoolDataSettingsForm` uses `schoolSettingsDataUpdateSchema`, registers hidden `schoolUuid` and `section` values through React Hook Form, and composes visible fields from `components/school-data-settings/*`: public copy, address/location, contact data and links. The action still builds the partial `data` PATCH payload from the parsed schema output.

Weekly availability forms use `AvailabilityWeeklyEditor` with `availabilityWeeklyFormSchema`, `CheckboxFormField` and `TimeRangeFormFields`, which renders shared `TimeInput` controls internally. Keep the form shape close to UI needs (`DAY.enabled`, `DAY.from`, `DAY.to`) and convert it to the backend `WeeklyAvailability` payload inside the action layer after Zod validation. This avoids duplicating time-range markup while preserving the existing one-range-per-day API payload.

Fleet and school exam forms now follow the shared bridge too. `VehicleDialog` uses `schoolVehicleFormSchema` with `InputFormField`, `SingleSelectFormField`, `DatePickerFormField` and `TextareaFormField`; numeric inputs should be coerced in the schema so browser number inputs and server `FormData` parsing stay aligned. Keep the vehicle dialog shell focused on open state, hidden identifiers, submit state and toast behavior. Reusable defaults live in `components/vehicle-dialog/vehicleFormDefaults.ts`, select option lists in `vehicleFormOptions.ts`, and visible fields in `VehicleFormFields.tsx`. `ExamForm` uses `courseExamWriteSchema` directly, keeps `examKind` as a hidden internal-exam value, renders the term as `DatePickerFormField` plus `TimeInput`, and lets the schema transform `scheduledDate` / `scheduledTime` into the backend `scheduledAt` value. Keep result inputs conditional by exam type: theory points only for theory, while practical pass/fail is represented through status instead of a separate conflicting field. Keep the dialog/form shell focused on submission state and hidden identifiers; move reusable defaults to `exam-form-defaults.ts` and the visible field layout to `ExamFields.tsx`.

Availability date exceptions and course offers now use React Hook Form field arrays for dynamic rows. `AvailabilityDateExceptionsEditor` keeps exception rows under `exceptions.*`, validates `availabilityDateExceptionsFormSchema` before building the backend `dateExceptions` payload and composes row/list/action pieces from `components/date-exceptions/*`. `CourseOfferDialog` is a dialog shell for open state, default values, server-action submit and section composition; base fields, flags and variants live in focused child components. Course add-ons are no longer configured inside course-offer forms; they belong to the school service catalog under `/szkoly/[uuid]/finanse/oferta/uslugi`.

`pnpm lint` also enforces the most important form migration rules inside application code: do not add native `<select>` controls, native `input type="date"`, native `input type="time"` or native `input type="datetime-local"` in feature code. Use the shared select, `DatePicker` and `TimeInput` components so validation, keyboard behavior and ARIA wiring stay consistent across forms. `TimeInput.tsx` is the only source file allowed to render the native time input directly, because it is the shared wrapper. Generated Next.js files are intentionally excluded from linting because they are build artifacts, not source code we can maintain.
