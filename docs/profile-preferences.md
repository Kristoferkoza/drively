# Profile preferences

User notification and UI preferences are stored in `UserNotificationPreferences` and exposed through the authentication API.

## Model

```text
apps/users/models/users.py::UserNotificationPreferences
```

The model is also exported from `apps.users.models`, which remains the stable import path for
application code and migrations.

Current fields:

- `email`
- `push`
- `sms`
- `lesson_reminders`
- `exam_reminders`
- `progress_updates`
- `marketing`
- `show_learning_section`

The preferences row is created lazily with `get_or_create` when preferences or dashboard navigation state are requested.

## API endpoint

```text
GET   /api/v1/auth/preferences/
PATCH /api/v1/auth/preferences/
```

The endpoint requires authentication and is handled by
`apps/users/api/notifications.py::NotificationPreferencesView` with `NotificationPreferencesSerializer`.

API fields are camelCase where needed:

```json
{
  "email": true,
  "push": true,
  "sms": false,
  "lessonReminders": true,
  "examReminders": true,
  "progressUpdates": true,
  "marketing": false,
  "showLearningSection": true
}
```

## Dashboard navigation dependency

The dashboard navigation endpoint returns `hideLearningSection`, which is derived from the inverse of `show_learning_section`:

```text
hideLearningSection = !show_learning_section
```

The selector responsible for this mapping is:

```text
apps/schools/selectors/common.py::get_user_learning_hidden
```

This means a preference change can affect UI outside the profile page. Frontend changes to this preference should update dashboard navigation state immediately and then synchronize with the persisted backend value.

## Maintenance rules

- Add every new preference field to the model, serializer, frontend schema and documentation in one change.
- Keep API fields camelCase even when model fields are snake_case.
- If a preference changes another backend selector or frontend navigation state, document the dependency in this file.
