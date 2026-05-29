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

The helper supports custom state shapes that extend `FormState`, for example lesson actions can still return field-level conflict errors through `fieldErrors`.

## `runMutationAction`

Use `runMutationAction` for imperative mutations that do not receive `FormData`, such as delete, deactivate, complete or approve actions.

## Backend error responses

Shared API error parsing lives in `src/lib/api-errors.ts`.

Use:

- `parseApiErrorResponse(response, fallback)` when the action needs the parsed message and raw backend payload,
- `parseApiErrorMessage(response, fallback)` when the action only needs a user-facing message,
- `parseApiFieldErrors(raw, fieldMap)` when backend field names or conflict fields should be mapped to local form fields,
- `parseApiMutationResponse(response, schemaParser, fallback)` when a service should return a typed `{ success, data, error }` result instead of throwing or returning `null` for expected validation/permission errors.

The parser understands common backend shapes such as `detail`, `message`, `error`, `errors`, `fields`, `nonFieldErrors`, `non_field_errors` and `conflicts`. Route modules should avoid one-off JSON parsing for these shapes unless the endpoint has intentionally unusual semantics.

When a mutation works directly with a `Response`, use:

- `responseSucceeded` as the `isSuccess` predicate,
- `parseApiErrorMessage(response, fallback)` in the `failure` callback.

When a service already returns `ApiMutationResult<T>`, the action should use `result.error?.message` in `failure` and read successful payloads from `result.data`.

## Recommended action shape

```ts
export const saveEntity = createMutationAction({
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
```

Avoid repeating the same `try/catch -> if (!response.ok) -> revalidatePath -> return FormState` structure directly in route modules unless the action has intentionally unusual control flow.
