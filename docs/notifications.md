# Notifications

Drively stores user-facing notifications as logical records and separates them from delivery attempts. This keeps the platform inbox simple today while leaving room for e-mail, SMS and push processors later.

## Data model

Notification models live in `apps/users/models/notifications.py` and are exported from `apps.users.models`.

### `UserNotification`

`UserNotification` is the canonical notification shown in the platform inbox. It contains:

- recipient user,
- notification type, status and priority,
- title and message,
- optional school name,
- optional action URL and action label,
- `read_at` for the platform inbox read state.

The dashboard navigation unread badge counts `UserNotification` rows where `read_at IS NULL`.

### `UserNotificationDelivery`

`UserNotificationDelivery` describes one delivery channel for one logical notification. Supported channels are:

- `platform`,
- `email`,
- `sms`,
- `push`.

Delivery statuses are:

- `pending`,
- `delivered`,
- `failed`,
- `skipped`.

The platform channel is available immediately in the dashboard inbox. External providers can later consume `pending` delivery rows for e-mail, SMS and push without changing the platform inbox API.

## Service layer

Create new notifications through:

```py
from apps.users.services.notifications import create_user_notification
```

The helper creates the logical notification and one delivery row per selected channel. If no channel list is provided, the notification uses the `platform` channel. The platform delivery row is created as `delivered`; external delivery rows are created as `pending`.

Avoid creating new `UserNotification` rows directly in domain services when the notification should participate in the delivery pipeline. Driver Zone moderation decisions use the `driver_zone_submission` type and are created by `apps.driver_zone.services.notifications` after publish, request-changes or reject actions. Driver Zone job-offer alert notifications use the `driver_zone_job_alert` type and are created by the job-alert notification command. Driver Zone legal-update subscription notifications use the `driver_zone_legal_update` type and are created by `notify_driver_zone_legal_updates`. Weekly recommendation digests use `driver_zone_weekly_digest` and are created by `notify_driver_zone_weekly_digest` for users who kept recommendation notifications enabled in Driver Zone preferences.

## API

Base path:

```text
/api/v1/auth/notifications/
```

Notification inbox endpoints are implemented in `apps/users/api/notifications.py`; serializers remain in
`apps/users/serializers/notifications.py`.

### List notifications

```text
GET /api/v1/auth/notifications/?status=all&limit=20&offset=0
```

Supported filters:

- `status=all` - all notifications,
- `status=unread` - only notifications where `read_at IS NULL`,
- `status=read` - only notifications with `read_at`,
- `type` - optional notification type filter,
- `priority` - optional priority filter,
- `limit` and `offset` - pagination.

Response shape:

```json
{
  "items": [
    {
      "uuid": "...",
      "type": "lesson_reminder",
      "title": "Nadchodząca jazda",
      "message": "Twoja jazda rozpocznie się jutro.",
      "status": "info",
      "priority": "medium",
      "read": false,
      "schoolName": "OSK AutoStart Warszawa",
      "actionUrl": "/moje-kursy/...",
      "actionLabel": "Zobacz kurs",
      "createdAt": "2026-05-26T10:00:00Z",
      "deliveredChannels": ["platform"]
    }
  ],
  "totalCount": 1,
  "unreadCount": 1,
  "channels": ["platform", "email", "sms", "push"]
}
```

`totalCount` applies to the filtered list. `unreadCount` always counts all unread notifications for the user, independent of the list filter.

### Mark one notification as read

```text
POST /api/v1/auth/notifications/{notification_uuid}/read/
```

The endpoint is idempotent for already-read notifications. It returns the updated notification and the current global unread count.

### Mark all notifications as read

```text
POST /api/v1/auth/notifications/read-all/
```

The endpoint marks all unread notifications owned by the authenticated user as read and returns:

```json
{
  "updatedCount": 3,
  "unreadCount": 0
}
```

## Frontend contract

The frontend currently renders platform notifications only. The response still includes `channels` and `deliveredChannels`, so the UI can later expose per-channel delivery state or user preferences without replacing the API contract.

Driver Zone moderation decisions use the `driver_zone_submission` type. New matching job offers use the `driver_zone_job_alert` type, link to the filtered `/strefa-kierowcy/praca` list, and are created by the `notify_driver_zone_job_alerts` command. New matching legal updates use the `driver_zone_legal_update` type, link to the filtered `/strefa-kierowcy/aktualnosci` list, and are created by the `notify_driver_zone_legal_updates` command. Important legal alerts are sent with high priority and warning status. Weekly recommendation digests use `driver_zone_weekly_digest`, link to `/strefa-kierowcy/dla-mnie`, summarize matching materials, legal updates and job offers from the last seven days, and are idempotent for one notification per user per seven-day period. Job offer expiry reminders reuse the existing `deadline_reminder` type, link to `/strefa-kierowcy/moje-zgloszenia`, and are created by the `notify_expiring_driver_zone_job_offers` command.
