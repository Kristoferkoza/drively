from decimal import Decimal

from django.db.models import Sum
from rest_framework.exceptions import ValidationError

from apps.common.aware_datetimes import to_real_utc

from ..models import (
    DrivingLessonStatus,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .readiness.payload import format_hours_pl


def _sum_practice_units(lessons, excluded_lesson=None):
    if excluded_lesson is not None and excluded_lesson.pk:
        lessons = lessons.exclude(pk=excluded_lesson.pk)
    return lessons.aggregate(total=Sum("practice_units"))["total"] or Decimal("0.00")


def get_scheduled_driving_hour_units(balance, *, excluded_lesson=None):
    return _sum_practice_units(
        balance.driving_lessons.filter(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES),
        excluded_lesson,
    )


def get_bookable_driving_hour_units(balance, *, excluded_lesson=None):
    return max(
        balance.available_units
        - get_scheduled_driving_hour_units(
            balance,
            excluded_lesson=excluded_lesson,
        ),
        Decimal("0.00"),
    )


def get_scheduled_course_practice_units(enrollment, *, excluded_lesson=None):
    return _sum_practice_units(
        enrollment.driving_lessons.filter(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES),
        excluded_lesson,
    )


def get_bookable_course_practice_units(enrollment, *, excluded_lesson=None):
    return max(
        enrollment.practice_required
        - enrollment.practice_done
        - get_scheduled_course_practice_units(
            enrollment,
            excluded_lesson=excluded_lesson,
        ),
        Decimal("0.00"),
    )


def get_no_show_course_practice_units(enrollment):
    return _sum_practice_units(
        enrollment.driving_lessons.filter(status=DrivingLessonStatus.NO_SHOW)
    )


def get_forfeited_course_practice_units(enrollment):
    return _sum_practice_units(
        enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.CANCELLED, hours_forfeited=True
        )
    )


def get_used_course_practice_units(enrollment):
    """Course practice hours that are permanently gone.

    Realized and forfeited only: an ordinary cancellation releases the hour back into the bookable pool, so it was never used.
    """
    return (
        enrollment.practice_done
        + get_no_show_course_practice_units(enrollment)
        + get_forfeited_course_practice_units(enrollment)
    )


def validate_course_practice_capacity(
    *,
    enrollment,
    practice_units,
    excluded_lesson=None,
):
    if enrollment is None:
        return

    bookable_units = get_bookable_course_practice_units(
        enrollment,
        excluded_lesson=excluded_lesson,
    )
    if practice_units > bookable_units:
        raise ValidationError(
            {
                "practiceUnits": (
                    "Limit godzin praktyki w kursie nie wystarcza na zaplanowanie lekcji. "
                    f"Dostępne do zaplanowania: {format_hours_pl(bookable_units)}."
                )
            },
            code="practice_limit_exceeded",
        )


# One practice unit is one clock hour of driving; the hours shown as "godz." are these units.
MINUTES_PER_PRACTICE_UNIT = 60


def calculate_practice_units_from_time_range(starts_at, ends_at):
    # Subtract on the real UTC instant: two Europe/Warsaw-zoned datetimes
    # share one tzinfo instance, so a naive subtraction here ignores `fold`
    # and misreads the autumn DST hour (apps/common/aware_datetimes.py).
    duration_seconds = Decimal(str((to_real_utc(ends_at) - to_real_utc(starts_at)).total_seconds()))
    return (duration_seconds / Decimal(MINUTES_PER_PRACTICE_UNIT * 60)).quantize(Decimal("0.01"))


def validate_driving_hour_balance_capacity(
    *,
    balance,
    practice_units,
    excluded_lesson=None,
):
    if balance is None:
        return

    bookable_units = get_bookable_driving_hour_units(
        balance,
        excluded_lesson=excluded_lesson,
    )
    if practice_units > bookable_units:
        raise ValidationError(
            {
                "practiceUnits": (
                    "Saldo godzin jazdy nie wystarcza na zaplanowanie lekcji. "
                    f"Dostępne do zaplanowania: {format_hours_pl(bookable_units)}."
                )
            },
            code="balance_insufficient",
        )
