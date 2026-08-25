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
from ..presenters.users import get_user_display_name
from ..selectors.theory import get_theory_attendance_summary
from .training_register import current_ordinal


@transaction.atomic
def close_course_enrollment(enrollment, *, reason, closed_by, note=""):
    """Close a course as completed or interrupted, snapshotting the register entry.

    Everything the register prints for a closed course is copied, not
    referenced (QA-WEB-077): the hours, the ordinal, the trainee's name and
    birth date, and the instructor's name and record number all read from the
    live state one last time here and freeze. `assert_enrollment_open`
    (QA-WEB-019) then refuses further work on the enrollment, lesson status
    amendments and instructor reassignment included, so nothing moves the
    snapshot again after this.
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
    locked.closed_ordinal = current_ordinal(locked)
    # An account anonymised before closing already carries the real identity
    # here (`_snapshot_identity`, QA-WEB-077): the live account was cleared on
    # purpose, so reading it now would overwrite the one copy of the name and
    # birth date the erasure was supposed to leave behind. Anonymising after
    # closing is still safe without a matching guard there, that snapshot
    # updates every enrollment unconditionally and finds the same closed row.
    if not locked.user.anonymized_at:
        locked.student_name = get_user_display_name(locked.user)
        locked.student_birth_date = locked.user.birth_date
    instructor = locked.assigned_instructor
    locked.closed_instructor_name = (
        f"{instructor.user.first_name} {instructor.user.last_name}".strip()
        if instructor
        else locked.instructor_name
    )
    locked.closed_instructor_record_number = (
        instructor.instructor_record_number if instructor else ""
    )
    locked.status = CourseEnrollmentStatus.INACTIVE
    locked.save(
        update_fields=[
            "closed_at",
            "closure_reason",
            "closure_note",
            "closed_by",
            "closed_theory_hours",
            "closed_practice_hours",
            "closed_ordinal",
            "student_name",
            "student_birth_date",
            "closed_instructor_name",
            "closed_instructor_record_number",
            "status",
            "updated_at",
        ]
    )
    return locked


def assert_enrollment_open(enrollment):
    """Refuse work on a closed course.

    Scheduling a lesson, or reassigning the instructor (QA-WEB-077), on a
    course whose register entry is already written would make the register
    wrong, which is worse than an inconvenient error message.
    """
    if enrollment is not None and getattr(enrollment, "closed_at", None) is not None:
        raise DRFValidationError(
            {"detail": "Kurs jest zamknięty, nie można planować jazd ani zmieniać przebiegu."}
        )
