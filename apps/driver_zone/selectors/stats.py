from dataclasses import dataclass
from datetime import timedelta
from uuid import UUID

from django.db.models import Count
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import DriverZoneContentReport, DriverZonePost


@dataclass(frozen=True)
class DriverZoneModerationBreakdownItem:
    value: str
    label: str
    count: int


@dataclass(frozen=True)
class DriverZoneMostReportedPost:
    uuid: UUID
    title: str
    kind: str
    kind_label: str
    report_count: int


@dataclass(frozen=True)
class DriverZoneModerationStats:
    pending_submissions_count: int
    changes_requested_count: int
    reported_posts_count: int
    open_reports_count: int
    published_last_7_days_count: int
    rejected_last_7_days_count: int
    archived_last_7_days_count: int
    average_review_hours: float | None
    oldest_pending_submission_created_at: object | None
    most_reported_post: DriverZoneMostReportedPost | None
    pending_by_kind: list[DriverZoneModerationBreakdownItem]
    rejection_reasons: list[DriverZoneModerationBreakdownItem]


def get_driver_zone_average_review_hours(*, since) -> float | None:
    reviewed_posts = DriverZonePost.objects.filter(
        reviewed_at__isnull=False,
        reviewed_at__gte=since,
    ).only("created_at", "reviewed_at")
    durations = [
        (post.reviewed_at - post.created_at).total_seconds() / 3600
        for post in reviewed_posts
        if post.reviewed_at and post.created_at
    ]
    if not durations:
        return None

    return round(sum(durations) / len(durations), 1)


def get_driver_zone_pending_by_kind() -> list[DriverZoneModerationBreakdownItem]:
    labels = dict(DriverZonePostKind.choices)
    counts = {
        row["kind"]: row["count"]
        for row in DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PENDING,
            report_count=0,
        )
        .values("kind")
        .annotate(count=Count("id"))
    }

    return [
        DriverZoneModerationBreakdownItem(
            value=value,
            label=label,
            count=counts.get(value, 0),
        )
        for value, label in DriverZonePostKind.choices
    ]


def get_driver_zone_rejection_reason_breakdown(
    *,
    since,
) -> list[DriverZoneModerationBreakdownItem]:
    labels = dict(DriverZoneSubmissionRejectionReason.choices)
    counts = {
        row["rejection_reason"]: row["count"]
        for row in DriverZonePost.objects.filter(
            status=DriverZonePostStatus.REJECTED,
            reviewed_at__gte=since,
        )
        .exclude(rejection_reason="")
        .values("rejection_reason")
        .annotate(count=Count("id"))
    }

    return [
        DriverZoneModerationBreakdownItem(
            value=value,
            label=label,
            count=counts.get(value, 0),
        )
        for value, label in DriverZoneSubmissionRejectionReason.choices
        if counts.get(value, 0) > 0
    ]


def get_driver_zone_most_reported_post() -> DriverZoneMostReportedPost | None:
    post = (
        DriverZonePost.objects.filter(
            content_reports__status=DriverZoneContentReportStatus.OPEN,
        )
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .order_by("-report_count", "-updated_at")
        .first()
    )
    if not post:
        return None

    return DriverZoneMostReportedPost(
        uuid=post.uuid,
        title=post.title,
        kind=post.kind,
        kind_label=post.get_kind_display(),
        report_count=post.report_count,
    )


def get_driver_zone_moderation_stats() -> DriverZoneModerationStats:
    now = timezone.now()
    last_7_days = now - timedelta(days=7)
    last_30_days = now - timedelta(days=30)
    oldest_pending = (
        DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PENDING,
            report_count=0,
        )
        .order_by("created_at")
        .values_list("created_at", flat=True)
        .first()
    )

    return DriverZoneModerationStats(
        pending_submissions_count=DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PENDING,
            report_count=0,
        ).count(),
        changes_requested_count=DriverZonePost.objects.filter(
            status=DriverZonePostStatus.CHANGES_REQUESTED,
        ).count(),
        reported_posts_count=DriverZonePost.objects.filter(
            content_reports__status=DriverZoneContentReportStatus.OPEN,
        )
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .distinct()
        .count(),
        open_reports_count=DriverZoneContentReport.objects.filter(
            status=DriverZoneContentReportStatus.OPEN,
        ).count(),
        published_last_7_days_count=DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PUBLISHED,
            published_at__gte=last_7_days,
        ).count(),
        rejected_last_7_days_count=DriverZonePost.objects.filter(
            status=DriverZonePostStatus.REJECTED,
            reviewed_at__gte=last_7_days,
        ).count(),
        archived_last_7_days_count=DriverZonePost.objects.filter(
            status=DriverZonePostStatus.ARCHIVED,
            reviewed_at__gte=last_7_days,
        ).count(),
        average_review_hours=get_driver_zone_average_review_hours(
            since=last_30_days,
        ),
        oldest_pending_submission_created_at=oldest_pending,
        most_reported_post=get_driver_zone_most_reported_post(),
        pending_by_kind=get_driver_zone_pending_by_kind(),
        rejection_reasons=get_driver_zone_rejection_reason_breakdown(
            since=last_30_days,
        ),
    )
