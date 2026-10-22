from django.contrib.contenttypes.models import ContentType
from django.utils import timezone

from ..models import ContentReport, ContentReportStatus
from ..presenters.moderation import report_target_kind


def create_content_report(*, content_object, reporter, reason, note):
    # Idempotent per (reporter, target): one account pressing "Zgłoś" again
    # would otherwise flood the queue with duplicates already sitting in it.
    report, _created = ContentReport.objects.get_or_create(
        reporter=reporter,
        content_type=ContentType.objects.get_for_model(content_object),
        object_id=content_object.pk,
        defaults={"reason": reason, "note": note},
    )
    return report


def resolve_content_report(*, report, resolved_by, resolution_note, hide_content):
    report.status = ContentReportStatus.RESOLVED
    report.resolved_by = resolved_by
    report.resolution_note = resolution_note
    report.resolved_at = timezone.now()
    report.save(update_fields=["status", "resolved_by", "resolution_note", "resolved_at"])

    target = report.content_object
    kind = report_target_kind(target)
    if hide_content and kind is not None and kind.hidden_status is not None:
        target.status = kind.hidden_status
        target.save(update_fields=["status"])

    return report
