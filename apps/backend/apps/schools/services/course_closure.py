"""Closing a course, which is when the training register entry is written.

§ 17 wants a register entry once training ends or is interrupted. A one-way door: reopening would falsify the entry, so a course that resumes is a new enrolment.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.common.models import fit_to_column

from ..models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
)
from ..presenters.users import get_user_display_name
from ..selectors.theory import get_theory_attendance_summary, measured_theory_hours
from .candidate_profile import course_pkk
from .completion_certificates import REQUIREMENT_LABELS, evaluate_completion_eligibility
from .training_register import next_closed_ordinal


@transaction.atomic
def close_course_enrollment(enrollment, *, reason, closed_by, note=""):
    """Close a course as completed or interrupted, snapshotting the register entry.

    Everything the register prints is copied rather than referenced, and `assert_enrollment_open` then refuses the work that could move it again.
    """
    if reason not in CourseClosureReason.values:
        raise DRFValidationError(
            {"reason": "Nieprawidłowy powód zakończenia kursu."}, code="invalid_closure_reason"
        )

    # The school first, as certificate issuing does: two closings would otherwise
    # read the same highest number and print it twice.
    DrivingSchool.objects.select_for_update(of=("self",)).get(pk=enrollment.school_id)
    locked = CourseEnrollment.objects.select_for_update(of=("self",)).get(pk=enrollment.pk)
    if locked.closed_at is not None:
        raise DRFValidationError(
            {"detail": "Ten kurs został już zamknięty. Wznowienie szkolenia to nowy zapis."},
            code="course_already_closed",
        )

    # A closed course can no longer settle its lessons, so one left scheduled would hang in two
    # calendars; the office cancels or settles it knowingly rather than the closure doing it quietly.
    now = timezone.now()
    scheduled = list(
        DrivingLesson.objects.filter(enrollment=locked, status=DrivingLessonStatus.SCHEDULED)
        .order_by("starts_at")
        .values_list("starts_at", flat=True)
    )
    upcoming = [start for start in scheduled if start > now]
    if upcoming:
        raise DRFValidationError(
            {"detail": _scheduled_lessons_message(upcoming)}, code="course_has_scheduled_lessons"
        )
    # Practice hours are frozen from what was settled, so a lesson already driven would go missing.
    started = [start for start in scheduled if start <= now]
    if started:
        raise DRFValidationError(
            {
                "detail": _scheduled_message(
                    started,
                    what="nierozliczone jazdy, które już się zaczęły",
                    ask="Zakończ je, oznacz nieobecność albo odwołaj je",
                    why="po zamknięciu nie da się ich rozliczyć",
                )
            },
            code="course_has_unsettled_lessons",
        )
    # The school's own exam can no longer take a result once the course is closed.
    exams = list(
        CourseExam.objects.filter(
            enrollment=locked,
            kind=CourseExamKind.INTERNAL,
            status=CourseExamStatus.SCHEDULED,
        )
        .order_by("scheduled_at")
        .values_list("scheduled_at", flat=True)
    )
    upcoming_exams = [term for term in exams if term is not None and term > now]
    if upcoming_exams:
        raise DRFValidationError(
            {
                "detail": _scheduled_message(
                    upcoming_exams,
                    what="zaplanowane egzaminy wewnętrzne",
                    why="po zamknięciu nie da się wpisać ich wyniku",
                )
            },
            code="course_has_scheduled_exams",
        )
    # Past its term or never given one, the exam still waits for a result, and a closed course
    # refuses both the result and the cancellation.
    unsettled_exams = [term for term in exams if term is None or term <= now]
    if unsettled_exams:
        raise DRFValidationError(
            {
                "detail": _scheduled_message(
                    unsettled_exams,
                    what="egzaminy wewnętrzne, które czekają na wynik",
                    ask="Wpisz ich wynik albo je odwołaj",
                    why="po zamknięciu nie da się ich ocenić ani odwołać",
                )
            },
            code="course_has_unsettled_exams",
        )

    # The register entry reads "ukończone" for good, so it carries the same
    # statutory conditions the certificate does.
    if reason == CourseClosureReason.COMPLETED:
        evaluation = evaluate_completion_eligibility(locked)
        if not evaluation["eligible"]:
            raise DRFValidationError(
                {
                    "detail": "Nie można zakończyć szkolenia. Kurs nie spełnia jeszcze wymagań ustawowych.",
                    "missing": [REQUIREMENT_LABELS[key] for key in evaluation["missing"]],
                },
                code="course_requirements_unmet",
            )

    # Read while the course is still open: once closed it answers with this copy.
    pkk = course_pkk(locked)
    locked.closed_at = timezone.now()
    locked.closure_reason = reason
    locked.closure_note = note or ""
    locked.closed_by = closed_by
    locked.closed_theory_hours = measured_theory_hours(
        locked, get_theory_attendance_summary(locked)
    )
    locked.closed_practice_hours = locked.practice_done
    locked.closed_ordinal = next_closed_ordinal(locked)
    # An account anonymised before closing already carries the real identity
    # here, and the live one was cleared on purpose, so reading it now would
    # overwrite the one copy the erasure was supposed to leave behind.
    if not locked.user.anonymized_at:
        locked.student_name = fit_to_column(
            CourseEnrollment, "student_name", get_user_display_name(locked.user)
        )
        locked.student_birth_date = locked.user.birth_date
    instructor = locked.assigned_instructor
    locked.closed_instructor_name = fit_to_column(
        CourseEnrollment,
        "closed_instructor_name",
        (
            f"{instructor.user.first_name} {instructor.user.last_name}".strip()
            if instructor
            else locked.instructor_name
        ),
    )
    locked.closed_instructor_record_number = (
        instructor.instructor_record_number if instructor else ""
    )
    locked.closed_pkk_number, locked.closed_pkk_downloaded_at, locked.closed_pkk_returned_at = pkk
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
            "closed_pkk_number",
            "closed_pkk_downloaded_at",
            "closed_pkk_returned_at",
            "status",
            "updated_at",
        ]
    )
    return locked


LISTED_LESSONS = 5


def _scheduled_message(starts, *, what, why, ask="Odwołaj je"):
    """The refusal names the terms, since every client shows only `detail`."""
    listed = ", ".join(
        timezone.localtime(start).strftime("%d.%m.%Y %H:%M") if start else "bez terminu"
        for start in starts[:LISTED_LESSONS]
    )
    rest = len(starts) - LISTED_LESSONS
    more = f" i jeszcze {rest}" if rest > 0 else ""
    return f"Kurs ma {what}: {listed}{more}. {ask} przed zamknięciem kursu, {why}."


def _scheduled_lessons_message(starts):
    return _scheduled_message(
        starts, what="zaplanowane jazdy", why="po zamknięciu nie da się ich rozliczyć"
    )


def is_enrollment_closed(enrollment):
    return enrollment is not None and getattr(enrollment, "closed_at", None) is not None


def assert_enrollment_open(enrollment):
    """Refuse work on a closed course.

    A written register entry is worth more than the convenience of a late edit.
    """
    if is_enrollment_closed(enrollment):
        raise DRFValidationError(
            {"detail": "Kurs jest zamknięty, więc nie można już w nim niczego zmieniać."},
            code="course_closed",
        )
