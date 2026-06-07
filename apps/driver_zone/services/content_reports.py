from dataclasses import dataclass

from django.db import transaction
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.constants import DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD
from apps.driver_zone.models import DriverZoneContentReport, DriverZonePost


@dataclass(frozen=True)
class ContentReportResult:
    report: DriverZoneContentReport
    report_count: int
    was_auto_hidden: bool


@transaction.atomic
def report_driver_zone_post(*, user, post: DriverZonePost, reason: str, note: str = ""):
    report, created = DriverZoneContentReport.objects.update_or_create(
        user=user,
        post=post,
        defaults={"reason": reason, "note": note},
    )
    report_count = DriverZoneContentReport.objects.filter(post=post).count()
    was_auto_hidden = False

    fields_to_update = []
    if post.report_count != report_count:
        post.report_count = report_count
        fields_to_update.append("report_count")

    if (
        created
        and post.status == DriverZonePostStatus.PUBLISHED
        and report_count >= DRIVER_ZONE_REPORT_AUTO_HIDE_THRESHOLD
    ):
        post.status = DriverZonePostStatus.PENDING
        post.moderation_note = (
            "Automatycznie ukryto po zgłoszeniach użytkowników. "
            "Wpis wymaga ponownej weryfikacji."
        )
        post.reviewed_at = None
        post.reviewed_by = None
        was_auto_hidden = True
        fields_to_update.extend(
            ["status", "moderation_note", "reviewed_at", "reviewed_by"]
        )

    if fields_to_update:
        post.updated_at = timezone.now()
        fields_to_update.append("updated_at")
        post.save(update_fields=fields_to_update)

    return ContentReportResult(
        report=report,
        report_count=report_count,
        was_auto_hidden=was_auto_hidden,
    )
