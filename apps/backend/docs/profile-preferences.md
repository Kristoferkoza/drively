# Profile preferences (backend)

Backend implementation. Domain rules, the preference field set, and the API contract
live in the shared [profile preferences domain doc](../../../docs/domain/profile-preferences.md).

## Model

```text
apps/users/models/users.py::UserNotificationPreferences
```

Also exported from `apps.users.models`, which remains the stable import path for
application code and migrations. The preferences row is created lazily with
`get_or_create` when preferences or dashboard navigation state are requested.

## API handler

The endpoint (`GET`/`PATCH /api/v1/auth/preferences/`) requires authentication and is
handled by `apps/users/api/notifications.py::NotificationPreferencesView` with
`NotificationPreferencesSerializer`.

## Dashboard navigation dependency

`hideLearningSection` is derived from the inverse of `show_learning_section` by:

```text
apps/schools/selectors/common.py::get_user_learning_hidden
```

See the shared doc's
[cross-app invariant](../../../docs/domain/profile-preferences.md#cross-app-invariant-learning-section-visibility).
A preference change can therefore affect UI outside the profile page.

## Backend maintenance rules

- Keep API fields camelCase even when model fields are snake_case.
- When adding a preference field, update the model and serializer together with the frontend schema (see the shared doc's maintenance rule).
