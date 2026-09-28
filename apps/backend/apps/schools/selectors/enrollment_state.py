"""Named enrollment predicates: one definition each for every list, count, stage and report."""

from django.db.models import F, Q


def without_instructor_q():
    """Neither an assigned staff member nor a free-text instructor name."""
    return Q(assigned_instructor__isnull=True, instructor_name="")


def has_instructor(enrollment):
    """The row-level negation of ``without_instructor_q``."""
    return bool(enrollment.assigned_instructor_id or enrollment.instructor_name)


def practice_completed_q():
    return Q(practice_done__gte=F("practice_required"))


def has_completed_practice(enrollment):
    return enrollment.practice_done >= enrollment.practice_required
