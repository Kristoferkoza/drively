"""Mutations for theory classes and attendance (L26-TEO-01)."""

from django.db import transaction
from django.db.models import Q

from ..models import CourseEnrollmentStatus, TheoryAttendance, TheoryAttendanceStatus


@transaction.atomic
def set_session_attendance(session, *, entries, marked_by):
    """Replace the attendance record of one class with ``entries``.

    ``entries`` is a list of ``(enrollment, status, note)``. Marking is a
    whole-class operation because that is how it is done in the room: the
    teacher goes down the list once. An enrollment left out of the payload has
    its record removed rather than silently kept, the list the school sees is
    the list it saved.

    That removal is bounded to enrollments the sheet can actually offer, which
    means the active ones filed in the class’s branch: the same rule
    `get_attendance_candidates` applies to the list. A student whose course
    closed after the class drops out of that list, so re-saving the sheet
    months later would otherwise delete an attendance record the school is
    required to keep for ten years, and it would do so without anyone naming
    that student.
    """
    kept_ids = []
    for enrollment, status, note in entries:
        attendance, _ = TheoryAttendance.objects.update_or_create(
            session=session,
            enrollment=enrollment,
            defaults={
                "status": status or TheoryAttendanceStatus.PRESENT,
                "note": note or "",
                "marked_by": marked_by,
            },
        )
        kept_ids.append(attendance.pk)

    removable = TheoryAttendance.objects.filter(
        session=session,
        enrollment__status=CourseEnrollmentStatus.ACTIVE,
    )
    if session.branch_id is not None:
        # QA-43: removal is bounded to the rows the sheet offers, and the
        # candidate list narrows by the branch of the class as well as by
        # status. Without this an active learner of another branch, whose
        # record the panel shows read-only as "not on the active list",
        # would be deleted by the next save of a sheet that never offered
        # them.
        removable = removable.filter(
            Q(enrollment__branch_id=session.branch_id) | Q(enrollment__branch__isnull=True)
        )
    removable.exclude(pk__in=kept_ids).delete()
    return TheoryAttendance.objects.filter(session=session)
