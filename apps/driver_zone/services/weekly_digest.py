from __future__ import annotations

from dataclasses import dataclass
from datetime import timedelta

from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZonePost, DriverZoneUserPreference
from apps.driver_zone.selectors.posts.querysets import published_driver_zone_posts
from apps.users.models import (
    UserNotification,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

DRIVER_ZONE_WEEKLY_DIGEST_LOOKBACK_DAYS = 7
DRIVER_ZONE_WEEKLY_DIGEST_PREVIEW_LIMIT = 3
DRIVER_ZONE_WEEKLY_DIGEST_ACTION_URL = "/strefa-kierowcy/dla-mnie"


@dataclass(frozen=True)
class DriverZoneDigestSection:
    kind: str
    label: str
    items: tuple[DriverZonePost, ...]

    @property
    def count(self) -> int:
        return len(self.items)


@dataclass(frozen=True)
class DriverZoneWeeklyDigest:
    preference: DriverZoneUserPreference
    period_start: object
    period_end: object
    sections: tuple[DriverZoneDigestSection, ...]

    @property
    def total_count(self) -> int:
        return sum(section.count for section in self.sections)


MATERIAL_TOPIC_VALUES = {
    DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS.value,
    DriverZonePreferenceTopic.EXAM_PREPARATION.value,
    DriverZonePreferenceTopic.FORMALITIES.value,
    DriverZonePreferenceTopic.AFTER_PASSING.value,
    DriverZonePreferenceTopic.DRIVER_CAREER.value,
}
JOB_TOPIC_VALUES = {
    DriverZonePreferenceTopic.JOB_OFFERS.value,
    DriverZonePreferenceTopic.DRIVER_CAREER.value,
}
LEGAL_TOPIC_VALUES = {DriverZonePreferenceTopic.LEGAL_UPDATES.value}


def _has_matching_topic(
    preference: DriverZoneUserPreference,
    allowed_topics: set[str],
) -> bool:
    if not preference.topics:
        return True
    return bool(set(preference.topics) & allowed_topics)


def _base_digest_queryset(*, since, now) -> QuerySet[DriverZonePost]:
    return published_driver_zone_posts().filter(
        published_at__gt=since,
        published_at__lte=now,
    )


def _apply_license_filter(
    queryset: QuerySet[DriverZonePost],
    license_categories: list[str],
) -> QuerySet[DriverZonePost]:
    if not license_categories:
        return queryset
    return queryset.filter(license_category__in=license_categories)


def _digest_materials(
    *,
    preference: DriverZoneUserPreference,
    since,
    now,
) -> tuple[DriverZonePost, ...]:
    if not _has_matching_topic(preference, MATERIAL_TOPIC_VALUES):
        return ()

    queryset = _base_digest_queryset(since=since, now=now).filter(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
    )
    queryset = _apply_license_filter(queryset, preference.license_categories)
    if preference.learning_categories:
        queryset = queryset.filter(learning_category__in=preference.learning_categories)
    if preference.course_stage:
        queryset = queryset.filter(course_stage=preference.course_stage)

    return tuple(
        queryset.order_by(
            "-is_featured",
            "-rating_average",
            "-published_at",
            "-id",
        )[:DRIVER_ZONE_WEEKLY_DIGEST_PREVIEW_LIMIT]
    )


def _digest_job_offers(
    *,
    preference: DriverZoneUserPreference,
    since,
    now,
) -> tuple[DriverZonePost, ...]:
    if not _has_matching_topic(preference, JOB_TOPIC_VALUES):
        return ()

    queryset = _base_digest_queryset(since=since, now=now).filter(
        kind=DriverZonePostKind.JOB_OFFER,
    )
    queryset = _apply_license_filter(queryset, preference.license_categories)
    if preference.city:
        queryset = queryset.filter(city__iexact=preference.city)
    if preference.job_offer_types:
        queryset = queryset.filter(job_offer_type__in=preference.job_offer_types)

    return tuple(
        queryset.order_by("-is_featured", "-published_at", "-id")[
            :DRIVER_ZONE_WEEKLY_DIGEST_PREVIEW_LIMIT
        ]
    )


def _digest_legal_updates(
    *,
    preference: DriverZoneUserPreference,
    since,
    now,
) -> tuple[DriverZonePost, ...]:
    if not _has_matching_topic(preference, LEGAL_TOPIC_VALUES):
        return ()

    queryset = _base_digest_queryset(since=since, now=now).filter(
        kind=DriverZonePostKind.LEGAL_UPDATE,
    )
    queryset = _apply_license_filter(queryset, preference.license_categories)
    if preference.city:
        queryset = queryset.filter(Q(city__iexact=preference.city) | Q(city=""))

    return tuple(
        queryset.order_by("-is_legal_alert", "-published_at", "-id")[
            :DRIVER_ZONE_WEEKLY_DIGEST_PREVIEW_LIMIT
        ]
    )


def build_driver_zone_weekly_digest(
    *,
    preference: DriverZoneUserPreference,
    now,
) -> DriverZoneWeeklyDigest:
    period_start = now - timedelta(days=DRIVER_ZONE_WEEKLY_DIGEST_LOOKBACK_DAYS)
    sections = (
        DriverZoneDigestSection(
            kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            label="materiały edukacyjne",
            items=_digest_materials(
                preference=preference,
                since=period_start,
                now=now,
            ),
        ),
        DriverZoneDigestSection(
            kind=DriverZonePostKind.LEGAL_UPDATE,
            label="aktualności prawne",
            items=_digest_legal_updates(
                preference=preference,
                since=period_start,
                now=now,
            ),
        ),
        DriverZoneDigestSection(
            kind=DriverZonePostKind.JOB_OFFER,
            label="oferty pracy",
            items=_digest_job_offers(
                preference=preference,
                since=period_start,
                now=now,
            ),
        ),
    )
    return DriverZoneWeeklyDigest(
        preference=preference,
        period_start=period_start,
        period_end=now,
        sections=sections,
    )


def has_recent_driver_zone_weekly_digest(
    *,
    preference: DriverZoneUserPreference,
    since,
) -> bool:
    return UserNotification.objects.filter(
        user=preference.user,
        type=UserNotificationType.DRIVER_ZONE_WEEKLY_DIGEST,
        created_at__gte=since,
    ).exists()


def _format_count(count: int, label: str) -> str:
    return f"{label}: {count}"


def build_driver_zone_weekly_digest_message(
    digest: DriverZoneWeeklyDigest,
) -> str:
    section_summaries = [
        _format_count(section.count, section.label)
        for section in digest.sections
        if section.count > 0
    ]
    newest_titles = [
        f"„{post.title}”"
        for section in digest.sections
        for post in section.items[:1]
    ]
    message = (
        "Twój tygodniowy przegląd Strefy kierowcy zawiera: "
        f"{', '.join(section_summaries)}."
    )
    if newest_titles:
        message = f"{message} Najnowsze propozycje: {', '.join(newest_titles)}."
    return message


def notify_driver_zone_weekly_digest_for_preference(
    *,
    preference: DriverZoneUserPreference,
    now,
) -> bool:
    if not preference.notify_about_recommendations:
        return False

    digest = build_driver_zone_weekly_digest(preference=preference, now=now)
    if digest.total_count == 0:
        return False
    if has_recent_driver_zone_weekly_digest(
        preference=preference,
        since=digest.period_start,
    ):
        return False

    create_user_notification(
        user=preference.user,
        title="Tygodniowy przegląd Strefy kierowcy",
        message=build_driver_zone_weekly_digest_message(digest),
        notification_type=UserNotificationType.DRIVER_ZONE_WEEKLY_DIGEST,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.LOW,
        action_url=DRIVER_ZONE_WEEKLY_DIGEST_ACTION_URL,
        action_label="Zobacz rekomendacje",
    )
    return True


def notify_driver_zone_weekly_digests() -> int:
    now = timezone.now()
    sent_count = 0
    preferences = DriverZoneUserPreference.objects.select_related("user").filter(
        notify_about_recommendations=True,
    )
    for preference in preferences.iterator():
        if notify_driver_zone_weekly_digest_for_preference(
            preference=preference,
            now=now,
        ):
            sent_count += 1
    return sent_count
