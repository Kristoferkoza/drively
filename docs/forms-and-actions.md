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

When a mutation works directly with a `Response`, use:

- `responseSucceeded` as the `isSuccess` predicate,
- `getApiErrorMessage(response, fallback)` in the `failure` callback.

Modules may still keep specialized parsers when they need extra information from the backend. Lesson scheduling does this for conflict responses because those responses are mapped to field errors shown next to individual controls.

## Recommended action shape

```ts
export const saveEntity = createMutationAction({
    parse: getEntityInput,
    mutate: saveEntityService,
    revalidate: ({ input }) => [`/szkoly/${input.schoolUuid}`],
    success: () => ({ success: true, message: 'Zmiany zostały zapisane.' }),
    invalidMessage: 'Nieprawidłowe dane formularza.',
    errorMessage: 'Nie udało się zapisać zmian.',
    logLabel: 'saveEntity',
});
```

Avoid repeating the same `try/catch -> if (!response.ok) -> revalidatePath -> return FormState` structure directly in route modules unless the action has intentionally unusual control flow.
