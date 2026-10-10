"""Named enrollment predicates: one definition each for every list, count, stage and report."""

from django.db.models import F, Q

from ..models import CourseEnrollmentStatus


def without_instructor_q():
    """Neither an assigned staff member nor a free-text instructor name."""
    return Q(assigned_instructor__isnull=True, instructor_name="")


def waiting_for_instructor_q():
    """An active course nobody teaches yet: the roster, the dashboard tile, the queue and the pipeline count this."""
    return Q(status=CourseEnrollmentStatus.ACTIVE) & without_instructor_q()


def awaiting_first_lesson_q():
    """An active course with an instructor and no lesson held or booked: the operations queue and the roster filter list this."""
    return Q(
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor__isnull=False,
        last_lesson_at__isnull=True,
        next_lesson_at__isnull=True,
    )


def has_instructor(enrollment):
    """The row-level negation of ``without_instructor_q``."""
    return bool(enrollment.assigned_instructor_id or enrollment.instructor_name)


def practice_completed_q():
    return Q(practice_done__gte=F("practice_required"))


def has_completed_practice(enrollment):
    return enrollment.practice_done >= enrollment.practice_required
