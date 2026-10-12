"""Mutations for theory classes and attendance."""

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import (
    CourseEnrollmentStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)


@transaction.atomic
def set_session_attendance(session, *, entries, marked_by):
    """Replace the attendance record of one class with ``entries``.

    A whole-class operation, and the removal is bounded to the rows the sheet offers, so re-saving months later cannot delete a closed course's record the school must keep for ten years.
    """
    # From the start, not the end, so a class in progress can be marked.
    if session.starts_at > timezone.now():
        raise ValidationError(
            {"detail": "Obecność można odnotować dopiero po rozpoczęciu zajęć."},
            code="session_not_started",
        )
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


def create_theory_session(*, membership, branch, data, created_by, instructor=None):
    """Put a theory class in the school's schedule."""

    return TheorySession.objects.create(
        school=membership.school,
        branch=branch,
        topic=data["topic"],
        location=data["location"],
        starts_at=data["startsAt"],
        ends_at=data["endsAt"],
        notes=data.get("notes", ""),
        instructor=instructor,
        created_by=created_by,
    )
