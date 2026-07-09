# Notifications

The dashboard notifications page is connected to the backend platform inbox. The backend is prepared for multiple delivery channels, but the current UI renders platform notifications only.

## Route

```text
/powiadomienia
```

The page reads paginated notifications from:

```text
GET /api/v1/auth/notifications/
```

The route keeps pagination in the URL using shared pagination params:

- `page`,
- `pageSize`.

The page currently requests `status=all`, renders the shared `EmptyState` when no notification sections contain items and groups the returned page of notifications into date sections:

- today,
- yesterday,
- last 7 days,
- last 30 days,
- older.

## Frontend structure

The notification inbox keeps the page and browser component thin:

- `components/NotificationsList.tsx` composes the inbox toolbar, date sections and pagination,
- `components/notifications-list/useNotificationsListState.ts` owns optimistic read-state updates and navigation badge synchronization,
- `components/notifications-list/*` renders the empty state, toolbar and date sections,
- `lib/utils.ts` is an explicit barrel for notification helpers,
- `lib/utils/icons.ts` maps notification types to icons,
- `lib/utils/sections.ts` maps date section ids to labels,
- `lib/utils/grouping.ts` groups backend items into date sections for the current page.

Keep user-facing notification copy product-focused. Do not expose implementation notes about inactive delivery channels in the inbox UI.

## Backend response

The frontend validates the response with `src/app/(dashboard)/powiadomienia/lib/schemas.ts`.

The main list response contains:

- `items` - current page of notifications,
- `totalCount` - total filtered count,
- `unreadCount` - global unread count for the current user,
- `channels` - delivery channels supported by the backend contract.

Each notification contains `deliveredChannels`. Today this is mostly `platform`; later the UI can expose e-mail, SMS and push delivery state without changing the page-level API.

## Read state

Clicking a notification marks it as read through:

```text
POST /api/v1/auth/notifications/{notification_uuid}/read/
```

The action returns the updated unread count. The client then updates `DashboardNavStateProvider`, so the sidebar and mobile bottom navigation badge stay in sync with the inbox.

The page also exposes a bulk action:

```text
POST /api/v1/auth/notifications/read-all/
```

It marks all notifications owned by the current user as read and clears the navigation badge.

## Extension rules

- Keep browser components behind server actions. Browser components should not call backend URLs directly.
- Keep `UserNotification` as the platform inbox entity.
- Use backend delivery rows for future e-mail, SMS and push processing.
- Add UI filters only after the backend contract and product behavior for read/unread/channel filters are final.

## Typy domenowe

Skrzynka obsługuje płatnicze typy powiadomień zwracane przez backend: `payment_status`, `payment_refund`, `payment_subscription` i `payment_complaint`. Obsługuje też `driver_zone_submission` dla decyzji moderacyjnych w Strefie kierowcy, `driver_zone_job_alert` dla nowych ofert pracy pasujących do alertów użytkownika, `driver_zone_legal_update` dla aktualności prawnych pasujących do zapisanych powiadomień użytkownika oraz `driver_zone_weekly_digest` dla tygodniowego przeglądu nowych rekomendowanych treści. Przypomnienia o ofertach pracy wygasających wkrótce oraz prywatne przypomnienia kierowcy przychodzą jako istniejący typ `deadline_reminder`; link prowadzi odpowiednio do „Moich zgłoszeń” albo do `/strefa-kierowcy/po-zdaniu/przypomnienia`. Każdy wpis nadal używa tego samego kontraktu `actionUrl`/`actionLabel`; frontend nie wylicza statusu domenowego samodzielnie, tylko renderuje wiadomość i link otrzymany z API.
