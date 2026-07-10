# Profile preferences (frontend)

Frontend implementation. Domain rules, the preference field set, and the API contract
live in the shared [profile preferences domain doc](../../../docs/domain/profile-preferences.md).

Location:

```text
src/app/(dashboard)/profil/preferencje/
```

The page loads the current preferences on the server and renders `ProfilePreferencesTab`
as the interactive client component. The frontend schema is `notificationPreferencesSchema`.

## Learning section: optimistic navigation update

`showLearningSection` drives dashboard navigation (see the shared doc's
[cross-app invariant](../../../docs/domain/profile-preferences.md#cross-app-invariant-learning-section-visibility)).
When it changes, the client updates `DashboardNavStateProvider` optimistically so the
sidebar and mobile bottom navigation react immediately, then calls `router.refresh()` to
synchronize the server-rendered layout with persisted backend state. On API failure it
rolls back both the local form state and the optimistic navigation update.

## Implementation files

```text
components/ProfilePreferencesTab.tsx      Client form and optimistic navigation update.
components/PreferenceSwitchRow.tsx        Shared preference switch row.
lib/actions.ts                            Server actions for reading/updating preferences.
lib/schemas.ts                            Zod schema and TypeScript type for preferences.
lib/constants.ts                          UI labels and descriptions.
```

## Frontend maintenance rules

- Keep optimistic updates narrow: update only the client state that directly mirrors the changed preference.
- When adding a preference field, update `lib/schemas.ts` together with the backend (see the shared doc's maintenance rule).
