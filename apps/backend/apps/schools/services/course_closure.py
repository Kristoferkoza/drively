"""Closing a course (L26-KUR-03).

Until now a course ran forever: nothing in the product ever ended one. That is
not a missing button, it is the moment two legal obligations start counting
from. § 17 of the training regulation requires an entry in the training register
after training **ends or is interrupted**, and art. 27 ust. 1 pkt 4 gives the
school 14 days from the end to report the participants' data to the starosta.
Neither clock could start.

Closing is deliberately a one-way door with a reason. Reopening a closed course
would falsify the register entry that has already been made, so a course that
resumes is a new enrollment, the same rule the record book follows on paper.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseClosureReason, CourseEnrollment, CourseEnrollmentStatus
from ..selectors.theory import get_theory_attendance_summary


@transaction.atomic
def close_course_enrollment(enrollment, *, reason, closed_by, note=""):
    """Close a course as completed or interrupted, snapshotting the hours.

    The hours are copied, not referenced: the register records what had been
    realised on the closing date. `assert_enrollment_open` (QA-WEB-019) then
    refuses further work on the enrollment, lesson status amendments
    included, so the live counters do not move after this snapshot either.
    """
    if reason not in CourseClosureReason.values:
        raise DRFValidationError({"reason": "Nieprawidłowy powód zakończenia kursu."})

    locked = CourseEnrollment.objects.select_for_update(of=("self",)).get(pk=enrollment.pk)
    if locked.closed_at is not None:
        raise DRFValidationError(
            {"detail": "Ten kurs został już zamknięty. Wznowienie szkolenia to nowy zapis."}
        )

    locked.closed_at = timezone.now()
    locked.closure_reason = reason
    locked.closure_note = note or ""
    locked.closed_by = closed_by
    # Hours the register can prove beat hours somebody declared: for a student
    # with recorded classes the ten-year entry carries the attended ones, and
    # only a course without a register falls back to the declared counter.
    _, theory_total, theory_hours = get_theory_attendance_summary(locked)
    locked.closed_theory_hours = theory_hours if theory_total else locked.theory_done
    locked.closed_practice_hours = locked.practice_done
    locked.status = CourseEnrollmentStatus.INACTIVE
    locked.save(
        update_fields=[
            "closed_at",
            "closure_reason",
            "closure_note",
            "closed_by",
            "closed_theory_hours",
            "closed_practice_hours",
            "status",
            "updated_at",
        ]
    )
    return locked


def assert_enrollment_open(enrollment):
    """Refuse work on a closed course.

    Scheduling a lesson on a course whose register entry is already written
    would make the register wrong, which is worse than an inconvenient error
    message.
    """
    if enrollment is not None and getattr(enrollment, "closed_at", None) is not None:
        raise DRFValidationError(
            {"detail": "Kurs jest zamknięty, nie można planować jazd ani zmieniać przebiegu."}
        )
