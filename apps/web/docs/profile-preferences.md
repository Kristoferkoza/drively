# Profile preferences

Profile preferences live in:

```text
src/app/(dashboard)/profil/preferencje/
```

The page loads the current preferences on the server and renders `ProfilePreferencesTab` as the interactive client component.

## Backend contract

Preferences are read and updated through:

```text
GET   /api/v1/auth/preferences/
PATCH /api/v1/auth/preferences/
```

The frontend schema is `notificationPreferencesSchema` and currently includes notification channels, notification types, marketing, and the learning-section UI preference.

## Learning section preference

The preferences form exposes:

```text
showLearningSection
```

Dashboard navigation receives the inverse backend-derived value:

```text
hideLearningSection = !showLearningSection
```

When this preference changes, the client updates `DashboardNavStateProvider` optimistically so the sidebar and mobile bottom navigation react immediately. After the API request succeeds, the page calls `router.refresh()` to synchronize the server-rendered layout with persisted backend state.

If the API request fails, the component rolls back both the local form state and the optimistic dashboard navigation update.

## Implementation files

```text
components/ProfilePreferencesTab.tsx      Client form and optimistic navigation update.
components/PreferenceSwitchRow.tsx        Shared preference switch row.
lib/actions.ts                            Server actions for reading/updating preferences.
lib/schemas.ts                            Zod schema and TypeScript type for preferences.
lib/constants.ts                          UI labels and descriptions.
```

## Maintenance rules

- Add new preference fields to the backend serializer and frontend Zod schema in the same change.
- Document side effects here when a preference changes behavior outside the preferences page.
- Keep optimistic updates narrow: update only the client state that directly mirrors the changed preference.
