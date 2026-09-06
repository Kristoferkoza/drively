"""Daily cap on a learner's practical driving hours (PANEL-05).

§ 11 ust. 1 of the training regulation (rozporządzenie w sprawie szkolenia
osób ubiegających się o uprawnienia do kierowania pojazdami) caps practical
training per calendar day: 2 hours during the introductory phase, which is
the first 8 hours of practical training (the first 4 for the motorcycle
categories AM, A1, A2 and A), then 3 hours a day, or 4 hours a day for the
truck and bus categories (the C and D families). Theory has no cap.

One hour here is one practice unit, i.e. sixty minutes of driving
(`calculate_practice_units_from_time_range` in lessons.py).
"""

from datetime import datetime, time, timedelta
from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import DrivingLesson, DrivingLessonStatus, find_active_enrollment_for_balance
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .readiness.payload import format_hours_pl

MOTORCYCLE_CATEGORY_CODES = frozenset({"AM", "A1", "A2", "A"})
HEAVY_CATEGORY_CODES = frozenset({"C1", "C1+E", "C", "C+E", "D1", "D1+E", "D", "D+E"})

INTRODUCTORY_PHASE_HOURS = Decimal("8.00")
MOTORCYCLE_INTRODUCTORY_PHASE_HOURS = Decimal("4.00")
INTRODUCTORY_DAILY_LIMIT = Decimal("2.00")
STANDARD_DAILY_LIMIT = Decimal("3.00")
HEAVY_DAILY_LIMIT = Decimal("4.00")

REGULATION_REFERENCE = (
    "§ 11 ust. 1 rozporządzenia w sprawie szkolenia osób ubiegających się "
    "o uprawnienia do kierowania pojazdami"
)

# Lessons that put, or will put, the learner behind the wheel that day. A
# cancelled or expired lesson never happened, and a no-show is a lesson the
# learner did not drive, so it trains nothing and counts for nothing here.
COUNTED_LESSON_STATUSES = (*ACTIVE_LESSON_PROPOSAL_STATUSES, DrivingLessonStatus.COMPLETED)

ZERO_HOURS = Decimal("0.00")


def get_introductory_phase_hours(category_code):
    if category_code in MOTORCYCLE_CATEGORY_CODES:
        return MOTORCYCLE_INTRODUCTORY_PHASE_HOURS
    return INTRODUCTORY_PHASE_HOURS


def get_daily_practice_limit(category_code, training_hours_before_day):
    """Hours of practical driving the learner may have on one calendar day."""
    if training_hours_before_day < get_introductory_phase_hours(category_code):
        return INTRODUCTORY_DAILY_LIMIT
    if category_code in HEAVY_CATEGORY_CODES:
        return HEAVY_DAILY_LIMIT
    return STANDARD_DAILY_LIMIT


def format_hours_with_unit_pl(value):
    """Number and noun in the nominative, "1 godzina", "1,5 godziny", "3 godziny",
    "8 godzin": the ending follows the number the way a Polish reader expects."""
    quantized = Decimal(value).quantize(Decimal("0.01"))
    number = format_hours_pl(quantized)
    if quantized != quantized.to_integral_value():
        return f"{number} godziny"
    whole = int(quantized)
    if whole == 1:
        return f"{number} godzina"
    if 2 <= whole % 10 <= 4 and not 12 <= whole % 100 <= 14:
        return f"{number} godziny"
    return f"{number} godzin"


def build_daily_practice_limit_message(*, category_code, limit, same_day_units, practice_units):
    phase_hours = get_introductory_phase_hours(category_code)
    if limit == INTRODUCTORY_DAILY_LIMIT:
        phase = f"Przez pierwsze {format_hours_with_unit_pl(phase_hours)} szkolenia praktycznego"
    else:
        phase = f"Po pierwszych {format_hours_pl(phase_hours)} godzinach szkolenia praktycznego"
    return (
        f"{phase} kursant może mieć najwyżej {format_hours_with_unit_pl(limit)} jazd dziennie "
        f"({REGULATION_REFERENCE}). "
        f"Zaplanowane tego dnia: {format_hours_with_unit_pl(same_day_units)}, "
        f"razem z tą jazdą: {format_hours_with_unit_pl(same_day_units + practice_units)}."
    )


def get_local_day_bounds(starts_at):
    """The calendar day of `starts_at` in the project time zone as an aware
    [start, end) range: a range predicate on `starts_at` is served by the
    (school, status, starts_at) index, which a `starts_at__date` cast is not."""
    day_start = timezone.make_aware(datetime.combine(timezone.localdate(starts_at), time.min))
    return day_start, day_start + timedelta(days=1)


def validate_daily_practice_limit(
    *,
    school,
    student_user,
    category,
    enrollment,
    driving_hour_balance,
    starts_at,
    practice_units,
    excluded_lesson=None,
):
    """Refuse a lesson that would push the learner over that day's cap.

    Counts the learner's lessons of this category in this school, course and
    package-hour lessons alike, and never another school's: training done
    elsewhere is that school's record. `excluded_lesson` is the lesson being
    moved, which must not count against its own new slot. One aggregate, as
    it runs while the instructor and vehicle rows are locked for the insert.
    """
    day_start, day_end = get_local_day_bounds(starts_at)
    lessons = DrivingLesson.objects.filter(
        school=school,
        category=category,
        status__in=COUNTED_LESSON_STATUSES,
    ).filter(Q(enrollment__user=student_user) | Q(driving_hour_balance__user=student_user))
    if excluded_lesson is not None and excluded_lesson.pk:
        lessons = lessons.exclude(pk=excluded_lesson.pk)

    completed = Q(status=DrivingLessonStatus.COMPLETED)
    before_day = Q(starts_at__lt=day_start)
    totals = lessons.aggregate(
        same_day=Sum("practice_units", filter=Q(starts_at__gte=day_start, starts_at__lt=day_end)),
        scheduled_before_day=Sum("practice_units", filter=~completed & before_day),
        completed_before_day=Sum("practice_units", filter=completed & before_day),
        completed_since_day=Sum("practice_units", filter=completed & ~before_day),
    )
    same_day_units = totals["same_day"] or ZERO_HOURS

    if enrollment is None and driving_hour_balance is not None:
        # A package lesson credits its hours to the open course of the same
        # category (QA-DATA-007), so its phase is read off that course too.
        enrollment = find_active_enrollment_for_balance(driving_hour_balance, at=day_start.date())

    # Training done before that day. The course counter is the record of it
    # (it also carries hours imported from paper and hours credited from a
    # package, neither of which has a lesson row here), read as of the lesson's
    # day by taking off what was completed from that day on: nothing for a
    # future day, the later lessons for a backdated entry. Without a course
    # the completed package lessons before that day are all there is.
    if enrollment is not None:
        completed_since_day = totals["completed_since_day"] or ZERO_HOURS
        hours_done = max(enrollment.practice_done - completed_since_day, ZERO_HOURS)
    else:
        hours_done = totals["completed_before_day"] or ZERO_HOURS
    # Plus what is already on the calendar before that day: two hours booked on
    # each of the next four days end the introductory phase, and the fifth day
    # may carry three. Cancelling one of them later does not revisit the fifth.
    training_hours_before_day = hours_done + (totals["scheduled_before_day"] or ZERO_HOURS)

    limit = get_daily_practice_limit(category.code, training_hours_before_day)
    if same_day_units + practice_units <= limit:
        return
    raise ValidationError(
        {
            "startsAt": build_daily_practice_limit_message(
                category_code=category.code,
                limit=limit,
                same_day_units=same_day_units,
                practice_units=practice_units,
            )
        }
    )
