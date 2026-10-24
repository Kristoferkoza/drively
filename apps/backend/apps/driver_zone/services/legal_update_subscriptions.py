from urllib.parse import urlencode

from django.db import transaction
from django.db.models import QuerySet
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZoneLegalUpdateSubscription, DriverZonePost
from apps.driver_zone.selectors.legal_update_subscriptions import (
    active_driver_zone_legal_update_subscriptions,
)
from apps.driver_zone.selectors.posts.querysets import (
    active_legal_alert_posts,
    published_driver_zone_posts,
)
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL = "/strefa-kierowcy/aktualnosci"
LEGAL_UPDATE_SUBSCRIPTION_MATCH_PREVIEW_LIMIT = 3


def apply_legal_update_subscription_filters(
    queryset: QuerySet[DriverZonePost],
    subscription: DriverZoneLegalUpdateSubscription,
) -> QuerySet[DriverZonePost]:
    if subscription.city:
        queryset = queryset.filter(city__iexact=subscription.city)
    if subscription.license_category:
        queryset = queryset.filter(
            license_category__iexact=subscription.license_category,
        )
    if subscription.legal_scope:
        queryset = queryset.filter(legal_scope=subscription.legal_scope)
    if subscription.legal_impact_level:
        queryset = queryset.filter(legal_impact_level=subscription.legal_impact_level)
    if subscription.important_only:
        queryset = active_legal_alert_posts(queryset)
    return queryset


def get_legal_update_subscription_matching_posts(
    *,
    subscription: DriverZoneLegalUpdateSubscription,
    since,
    until,
) -> QuerySet[DriverZonePost]:
    # Bounded by the run's own clock: an entry published mid-run belongs to the next run only.
    queryset = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        published_at__gt=since,
        published_at__lte=until,
    )
    return apply_legal_update_subscription_filters(queryset, subscription).order_by(
        "-is_legal_alert",
        "-published_at",
        "-id",
    )


def get_legal_update_subscription_action_url(
    subscription: DriverZoneLegalUpdateSubscription,
) -> str:
    params = {
        "miasto": subscription.city,
        "kategoria": subscription.license_category,
        "zakres": subscription.legal_scope,
        "poziomWplywu": subscription.legal_impact_level,
        "alerty": "1" if subscription.important_only else "",
    }
    query = urlencode({key: value for key, value in params.items() if value})
    if not query:
        return LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL
    return f"{LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL}?{query}"


def build_legal_update_subscription_notification_message(
    *,
    subscription: DriverZoneLegalUpdateSubscription,
    match_count: int,
    matching_posts: list[DriverZonePost],
    has_important_alert: bool,
) -> str:
    preview_titles = ", ".join(f"„{post.title}”" for post in matching_posts)
    # The count stands after a colon, so the sentence needs no Polish plural form per number.
    if match_count == 1:
        message = f"Do powiadomienia „{subscription.name}” pasuje nowa aktualność prawna."
        alert_sentence = "To ważny alert prawny."
        preview_label = "Tytuł"
    else:
        message = (
            f"Nowe aktualności prawne pasujące do powiadomienia „{subscription.name}”: "
            f"{match_count}."
        )
        alert_sentence = "Wśród nich jest ważny alert prawny."
        preview_label = "Najnowsze"
    if has_important_alert:
        message = f"{message} {alert_sentence}"
    if preview_titles:
        message = f"{message} {preview_label}: {preview_titles}."
    return message


def notify_driver_zone_legal_update_subscription(
    *,
    subscription: DriverZoneLegalUpdateSubscription,
    now,
) -> bool:
    # A run started by hand beside the scheduled one waits on this row, then sees the
    # mark the first run left; a mark already past this run's clock means nothing is owed.
    with transaction.atomic():
        locked = (
            DriverZoneLegalUpdateSubscription.objects.select_for_update(of=("self",))
            .select_related("user")
            .filter(pk=subscription.pk, is_active=True, user__is_active=True)
            .first()
        )
        if locked is None:
            return False
        since = locked.last_notified_at or locked.created_at
        if since >= now:
            return False
        return _notify_locked_subscription(subscription=locked, since=since, now=now)


def _notify_locked_subscription(
    *,
    subscription: DriverZoneLegalUpdateSubscription,
    since,
    now,
) -> bool:
    matching_queryset = get_legal_update_subscription_matching_posts(
        subscription=subscription,
        since=since,
        until=now,
    )
    match_count = matching_queryset.count()
    if match_count == 0:
        subscription.last_notified_at = now
        subscription.save(update_fields=("last_notified_at", "updated_at"))
        return False

    matching_posts = list(matching_queryset[:LEGAL_UPDATE_SUBSCRIPTION_MATCH_PREVIEW_LIMIT])
    has_important_alert = active_legal_alert_posts(matching_queryset).exists()
    create_user_notification(
        user=subscription.user,
        title=(
            "Ważna zmiana prawna w Strefie kierowcy"
            if has_important_alert
            else "Nowe aktualności prawne w Strefie kierowcy"
        ),
        message=build_legal_update_subscription_notification_message(
            subscription=subscription,
            match_count=match_count,
            matching_posts=matching_posts,
            has_important_alert=has_important_alert,
        ),
        notification_type=UserNotificationType.DRIVER_ZONE_LEGAL_UPDATE,
        status=(
            UserNotificationStatus.WARNING if has_important_alert else UserNotificationStatus.INFO
        ),
        priority=(
            UserNotificationPriority.HIGH
            if has_important_alert
            else UserNotificationPriority.MEDIUM
        ),
        action_url=get_legal_update_subscription_action_url(subscription),
        action_label="Zobacz aktualności",
    )
    subscription.last_notified_at = now
    subscription.save(update_fields=("last_notified_at", "updated_at"))
    return True


def notify_driver_zone_legal_update_subscriptions() -> int:
    now = timezone.now()
    sent_count = 0
    for subscription in active_driver_zone_legal_update_subscriptions().iterator():
        if notify_driver_zone_legal_update_subscription(
            subscription=subscription,
            now=now,
        ):
            sent_count += 1
    return sent_count
