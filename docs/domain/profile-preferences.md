# Profile preferences (domain)

Cross-cutting rules for user notification and UI preferences. Implementation detail
lives with each app: [frontend](../../apps/web/docs/profile-preferences.md),
[backend](../../apps/backend/docs/profile-preferences.md).

## What it is

Per-user notification and UI preferences, persisted on the backend and edited on the
profile preferences page. One preferences row per user, created lazily on first read.

## Preference fields

| Model field (snake_case) | API (camelCase) | Meaning |
|---|---|---|
| `email` | `email` | e-mail notification channel |
| `push` | `push` | push notification channel |
| `sms` | `sms` | SMS notification channel |
| `lesson_reminders` | `lessonReminders` | lesson reminder notifications |
| `exam_reminders` | `examReminders` | exam reminder notifications |
| `progress_updates` | `progressUpdates` | progress update notifications |
| `marketing` | `marketing` | marketing consent |
| `show_learning_section` | `showLearningSection` | show the learning section in the dashboard |

## API contract

```text
GET   /api/v1/auth/preferences/
PATCH /api/v1/auth/preferences/
```

Authenticated. API fields are camelCase even though model fields are snake_case.

## Cross-app invariant: learning section visibility

`show_learning_section` is a preference, but the dashboard navigation endpoint exposes
its inverse:

```text
hideLearningSection = !show_learning_section
```

Because of this, changing this one preference affects UI **outside** the profile page
(dashboard sidebar and mobile navigation). The agreed behavior:

- Frontend updates dashboard navigation state optimistically on change, then
  synchronizes with the persisted backend value (and rolls back on failure).
- Backend derives `hideLearningSection` in the dashboard-navigation selector, not in
  the preferences endpoint.

## Maintenance rule (both apps)

A new preference field must be added to the backend model, the backend serializer, the
frontend Zod schema, and this documentation **in one change**. If a preference affects
behavior outside the preferences page (as the learning section does), document that
dependency here.
