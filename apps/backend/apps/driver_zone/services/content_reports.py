from dataclasses import dataclass

from django.db import transaction
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZoneModerationAction,
    DriverZonePostStatus,
)
from apps.driver_zone.constants import DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD
from apps.driver_zone.models import DriverZoneContentReport, DriverZonePost


@dataclass(frozen=True)
class ContentReportResult:
    report: DriverZoneContentReport
    report_count: int
    was_auto_hidden: bool


@dataclass(frozen=True)
class ModerationResolutionResult:
    post: DriverZonePost
    resolved_count: int


def get_open_report_count(post: DriverZonePost) -> int:
    return DriverZoneContentReport.objects.filter(
        post=post,
        status=DriverZoneContentReportStatus.OPEN,
    ).count()


@transaction.atomic
def report_driver_zone_post(*, user, post: DriverZonePost, reason: str, note: str = ""):
    report = (
        DriverZoneContentReport.objects.select_for_update()
        .filter(
            user=user,
            post=post,
        )
        .first()
    )
    was_open = bool(report and report.status == DriverZoneContentReportStatus.OPEN)

    if report:
        report.reason = reason
        report.note = note
        report.status = DriverZoneContentReportStatus.OPEN
        report.resolved_at = None
        report.resolved_by = None
        report.resolution_note = ""
        report.save(
            update_fields=(
                "reason",
                "note",
                "status",
                "resolved_at",
                "resolved_by",
                "resolution_note",
                "updated_at",
            )
        )
    else:
        report = DriverZoneContentReport.objects.create(
            user=user,
            post=post,
            reason=reason,
            note=note,
        )

    report_count = get_open_report_count(post)
    was_auto_hidden = False

    fields_to_update = []
    if post.report_count != report_count:
        post.report_count = report_count
        fields_to_update.append("report_count")

    if (
        not was_open
        and post.status == DriverZonePostStatus.PUBLISHED
        and report_count >= DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD
    ):
        post.status = DriverZonePostStatus.PENDING
        post.moderation_note = (
            "Automatycznie ukryto po zgłoszeniach użytkowników. Wpis wymaga ponownej weryfikacji."
        )
        post.reviewed_at = None
        post.reviewed_by = None
        was_auto_hidden = True
        fields_to_update.extend(["status", "moderation_note", "reviewed_at", "reviewed_by"])

    if fields_to_update:
        post.updated_at = timezone.now()
        fields_to_update.append("updated_at")
        post.save(update_fields=fields_to_update)

    return ContentReportResult(
        report=report,
        report_count=report_count,
        was_auto_hidden=was_auto_hidden,
    )


@transaction.atomic
def resolve_driver_zone_post_reports(
    *,
    moderator,
    post: DriverZonePost,
    action: str,
    note: str = "",
) -> ModerationResolutionResult:
    now = timezone.now()
    open_reports = DriverZoneContentReport.objects.select_for_update().filter(
        post=post,
        status=DriverZoneContentReportStatus.OPEN,
    )
    resolved_count = open_reports.count()

    if action == DriverZoneModerationAction.RESTORE:
        post.publish(reviewer=moderator, published_at=post.published_at or now)
        post.moderation_note = note
        post.rejection_reason = ""
        post.report_count = 0
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "published_at",
                "expires_at",
                "moderation_note",
                "rejection_reason",
                "report_count",
                "updated_at",
            )
        )
    elif action == DriverZoneModerationAction.ARCHIVE:
        post.status = DriverZonePostStatus.ARCHIVED
        post.reviewed_by = moderator
        post.reviewed_at = now
        post.moderation_note = note
        post.rejection_reason = ""
        post.report_count = 0
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "moderation_note",
                "rejection_reason",
                "report_count",
                "updated_at",
            )
        )
    else:
        raise ValueError("Unsupported driver zone moderation action.")

    open_reports.update(
        status=DriverZoneContentReportStatus.RESOLVED,
        resolved_by=moderator,
        resolved_at=now,
        resolution_note=note,
        updated_at=now,
    )

    return ModerationResolutionResult(post=post, resolved_count=resolved_count)
