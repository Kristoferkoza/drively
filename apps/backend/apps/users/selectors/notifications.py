from apps.users.models import UserNotification


def get_user_notifications(user):
    """The platform inbox of one person, with the delivery rows each notice has."""

    return UserNotification.objects.filter(user=user).prefetch_related("deliveries")


def apply_notification_filters(queryset, params):
    """Narrow the inbox to what the request asked for, ignoring what it did not."""

    status_filter = params.get("status") or "all"
    if status_filter == "unread":
        queryset = queryset.filter(read_at__isnull=True)
    elif status_filter == "read":
        queryset = queryset.filter(read_at__isnull=False)

    type_filter = params.get("type") or ""
    if type_filter:
        queryset = queryset.filter(type=type_filter)

    priority_filter = params.get("priority") or ""
    if priority_filter:
        queryset = queryset.filter(priority=priority_filter)

    return queryset


def count_unread_notifications(user) -> int:
    """How many notifications this person has not opened yet."""

    return UserNotification.objects.filter(user=user, read_at__isnull=True).count()
