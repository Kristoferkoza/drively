from django.contrib.contenttypes.models import ContentType
from django.utils import timezone

from ..models import ContentReport, ContentReportStatus, SchoolReview, SchoolReviewStatus


def create_content_report(*, content_object, reporter, reason, note):
    # Idempotent per (reporter, target): without this, one account pressing
    # "Zgłoś" repeatedly on the same review or message would write a fresh row
    # every time, flooding the moderator's queue with duplicates of a report
    # already sitting in it (QA-STORE-005 security review).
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

    # Founded review reports are the only resolution with a content-side effect
    # (D1 in the spec): a chat message report resolves against the account, not
    # the message, since messages are never edited or hidden (v1).
    target = report.content_object
    if hide_content and isinstance(target, SchoolReview):
        target.status = SchoolReviewStatus.HIDDEN
        target.save(update_fields=["status"])

    return report
