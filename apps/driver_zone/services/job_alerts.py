from urllib.parse import urlencode

from django.db.models import QuerySet
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZoneJobAlert, DriverZonePost
from apps.driver_zone.selectors.job_alerts import active_driver_zone_job_alerts
from apps.driver_zone.selectors.posts.querysets import published_driver_zone_posts
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

JOB_ALERT_ACTION_BASE_URL = "/strefa-kierowcy/praca"
JOB_ALERT_MATCH_PREVIEW_LIMIT = 3


def apply_job_alert_filters(
    queryset: QuerySet[DriverZonePost],
    alert: DriverZoneJobAlert,
) -> QuerySet[DriverZonePost]:
    if alert.city:
        queryset = queryset.filter(city__iexact=alert.city)
    if alert.license_category:
        queryset = queryset.filter(license_category__iexact=alert.license_category)
    if alert.job_offer_type:
        queryset = queryset.filter(job_offer_type=alert.job_offer_type)
    if alert.job_contract_type:
        queryset = queryset.filter(job_contract_type=alert.job_contract_type)
    if alert.job_work_mode:
        queryset = queryset.filter(job_work_mode=alert.job_work_mode)
    if alert.job_experience_level:
        queryset = queryset.filter(job_experience_level=alert.job_experience_level)
    return queryset


def get_job_alert_matching_posts(
    *,
    alert: DriverZoneJobAlert,
    since,
) -> QuerySet[DriverZonePost]:
    queryset = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.JOB_OFFER,
        published_at__gt=since,
    )
    return apply_job_alert_filters(queryset, alert).order_by("-published_at", "-id")


def get_job_alert_action_url(alert: DriverZoneJobAlert) -> str:
    params = {
        "miasto": alert.city,
        "kategoria": alert.license_category,
        "typPracy": alert.job_offer_type,
        "typUmowy": alert.job_contract_type,
        "trybPracy": alert.job_work_mode,
        "doswiadczenie": alert.job_experience_level,
    }
    query = urlencode({key: value for key, value in params.items() if value})
    if not query:
        return JOB_ALERT_ACTION_BASE_URL
    return f"{JOB_ALERT_ACTION_BASE_URL}?{query}"


def build_job_alert_notification_message(
    *,
    alert: DriverZoneJobAlert,
    match_count: int,
    matching_posts: list[DriverZonePost],
) -> str:
    preview_titles = ", ".join(f"„{post.title}”" for post in matching_posts)
    if match_count == 1:
        count_label = "1 nową ofertę pracy"
    else:
        count_label = f"{match_count} nowe oferty pracy"
    message = (
        f"Znaleźliśmy {count_label} pasujące do alertu „{alert.name}”."
    )
    if preview_titles:
        message = f"{message} Najnowsze: {preview_titles}."
    return message


def notify_driver_zone_job_alert(*, alert: DriverZoneJobAlert, now) -> bool:
    since = alert.last_notified_at or alert.created_at
    matching_queryset = get_job_alert_matching_posts(alert=alert, since=since)
    match_count = matching_queryset.count()
    if match_count == 0:
        alert.last_notified_at = now
        alert.save(update_fields=("last_notified_at", "updated_at"))
        return False

    matching_posts = list(matching_queryset[:JOB_ALERT_MATCH_PREVIEW_LIMIT])
    create_user_notification(
        user=alert.user,
        title="Nowe oferty pracy w Strefie kierowcy",
        message=build_job_alert_notification_message(
            alert=alert,
            match_count=match_count,
            matching_posts=matching_posts,
        ),
        notification_type=UserNotificationType.DRIVER_ZONE_JOB_ALERT,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_job_alert_action_url(alert),
        action_label="Zobacz oferty",
    )
    alert.last_notified_at = now
    alert.save(update_fields=("last_notified_at", "updated_at"))
    return True


def notify_driver_zone_job_alerts() -> int:
    now = timezone.now()
    sent_count = 0
    for alert in active_driver_zone_job_alerts().iterator():
        if notify_driver_zone_job_alert(alert=alert, now=now):
            sent_count += 1
    return sent_count
