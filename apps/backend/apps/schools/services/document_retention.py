"""Retention of course document attachments, the most sensitive payload stored.

Two clocks must both run out, the attachment's age and its course no longer being active, so a course that drags on keeps its paperwork. The 24-month window is a product decision by analogy to § 18 rather than a legal finding: no statute names these scans.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.retention import months_before
from apps.schools.models import CourseDocumentAttachment
from apps.schools.models.choices import CourseEnrollmentStatus

# A product decision by analogy to § 18 (the lesson card's 24 months), not a
# statutory period: no regulation names these scans. See the module docstring.
ATTACHMENT_RETENTION_MONTHS = 24


def get_attachment_retention_cutoff(now):
    """Return the moment ``ATTACHMENT_RETENTION_MONTHS`` before `now`."""
    return months_before(now, ATTACHMENT_RETENTION_MONTHS)


def get_expired_attachments(cutoff):
    """Return attachments past `cutoff` whose course is no longer running.

    Every school at once and declared, because scoping retention to one tenant would quietly stop it deleting anything.
    """
    with global_scope():
        return CourseDocumentAttachment.objects.filter(created_at__lt=cutoff).exclude(
            document__enrollment__status=CourseEnrollmentStatus.ACTIVE
        )


def purge_expired_document_attachments(*, now=None) -> int:
    """Delete every expired attachment and return how many went.

    Through the ORM, because the ``post_delete`` receiver is the only thing that unlinks the stored file.
    """
    cutoff = get_attachment_retention_cutoff(now or timezone.now())

    with global_scope():
        # ponytail: one batch per run. Chunk it if a purge ever spans tens of
        # thousands of rows, the ORM loads each instance to fire the signal.
        _total, per_model = get_expired_attachments(cutoff).delete()
    return per_model.get("schools.CourseDocumentAttachment", 0)
