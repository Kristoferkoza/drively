"""Mutations for theory classes and attendance."""

from django.db import transaction
from django.db.models import Q

from ..models import CourseEnrollmentStatus, TheoryAttendance, TheoryAttendanceStatus


@transaction.atomic
def set_session_attendance(session, *, entries, marked_by):
    """Replace the attendance record of one class with ``entries``.

    A whole-class operation, and the removal is bounded to the rows the sheet offers, so re-saving months later cannot delete a closed course's record the school must keep for ten years.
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
        # The candidate list narrows by branch as well as status, so without
        # this a learner of another branch would be deleted by the next save of
        # a sheet that never offered them.
        removable = removable.filter(
            Q(enrollment__branch_id=session.branch_id) | Q(enrollment__branch__isnull=True)
        )
    removable.exclude(pk__in=kept_ids).delete()
    return TheoryAttendance.objects.filter(session=session)
