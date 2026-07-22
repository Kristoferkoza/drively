"""Retention of course document attachments (L26-SEC-02).

An attachment is the most sensitive payload the platform stores: a scan of the
student's own paperwork — PKK, a medical certificate (health data under art. 9
GDPR), a guardian's consent. Nothing obliges a school to keep those scans once
the course is over, so keeping them forever is the one option that is certainly
wrong.

Two clocks guard the deletion, and both must have run out:

* the attachment itself is older than the retention window, and
* its enrollment is no longer ``ACTIVE``.

The second clock is what makes the first safe. A course that drags on past the
window still needs its paperwork, so an ongoing enrollment keeps every scan
alive regardless of age; only a finished or suspended course lets them expire.

The window is deliberately the same 24 months the lesson card gets under § 18
of Dz.U. 2018 poz. 1885 (see ``lesson_documentation.retention``). That regime
does not govern these scans — no statute names them — so this is a product
default chosen to match the shortest period already accepted in the product
rather than to invent a second one. It is a knob, not a legal finding, and the
legal review tracked in ``docs/backlog/prawo`` may move it.
"""

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.schools.models import CourseDocumentAttachment
from apps.schools.models.choices import CourseEnrollmentStatus

ATTACHMENT_RETENTION_MONTHS = 24


def get_attachment_retention_cutoff(now):
    """Return the moment ``ATTACHMENT_RETENTION_MONTHS`` before `now`.

    Calendar months rather than a fixed day count, for the same reason the
    lesson card uses them: a day count drifts across leap years. 29 February
    has no counterpart two years back and clamps to 28 February.
    """
    years = ATTACHMENT_RETENTION_MONTHS // 12
    try:
        return now.replace(year=now.year - years)
    except ValueError:
        return now.replace(year=now.year - years, day=28)


def get_expired_attachments(cutoff):
    """Return attachments past `cutoff` whose course is no longer running.

    Every school at once, declared rather than assumed (SEC-07): retention is
    one of the few things that is *supposed* to sweep the whole database, and
    scoping it to a tenant would quietly stop it deleting anything.
    """
    with global_scope():
        return CourseDocumentAttachment.objects.filter(created_at__lt=cutoff).exclude(
            document__enrollment__status=CourseEnrollmentStatus.ACTIVE
        )


def purge_expired_document_attachments(*, now=None) -> int:
    """Delete every expired attachment and return how many went.

    The stored files follow the rows through the ``post_delete`` receiver in
    ``apps.schools.signals``, which is also why this deletes through the ORM
    instead of a raw query: the signal is the only thing that unlinks a file.

    Idempotent — a purged attachment leaves no row, so a second run finds it no
    longer.
    """
    cutoff = get_attachment_retention_cutoff(now or timezone.now())

    with global_scope():
        # ponytail: one batch per run. Chunk it if a purge ever spans tens of
        # thousands of rows — the ORM loads each instance to fire the signal.
        _total, per_model = get_expired_attachments(cutoff).delete()
    return per_model.get("schools.CourseDocumentAttachment", 0)
