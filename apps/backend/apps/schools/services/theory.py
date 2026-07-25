"""Mutations for theory classes and attendance (L26-TEO-01)."""

from django.db import transaction

from ..models import TheoryAttendance, TheoryAttendanceStatus


@transaction.atomic
def set_session_attendance(session, *, entries, marked_by):
    """Replace the attendance record of one class with ``entries``.

    ``entries`` is a list of ``(enrollment, status, note)``. Marking is a
    whole-class operation because that is how it is done in the room: the
    teacher goes down the list once. An enrollment left out of the payload has
    its record removed rather than silently kept — the list the school sees is
    the list it saved.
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

    TheoryAttendance.objects.filter(session=session).exclude(pk__in=kept_ids).delete()
    return TheoryAttendance.objects.filter(session=session)
