"""Daily cap on a learner's practical driving hours, from § 11 ust. 1.

The constants below carry the regulation's own numbers, and one hour is one practice unit of sixty minutes; theory has no cap.
"""

from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.day_bounds import get_local_day_bounds

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonOfficialEntry,
    find_active_enrollment_for_balance,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .readiness.payload import format_hours_pl

MOTORCYCLE_CATEGORY_CODES = frozenset({"AM", "A1", "A2", "A"})
HEAVY_CATEGORY_CODES = frozenset({"C1", "C1+E", "C", "C+E", "D1", "D1+E", "D", "D+E"})

INTRODUCTORY_PHASE_HOURS = Decimal("8.00")
MOTORCYCLE_INTRODUCTORY_PHASE_HOURS = Decimal("4.00")
INTRODUCTORY_DAILY_LIMIT = Decimal("2.00")
STANDARD_DAILY_LIMIT = Decimal("3.00")
HEAVY_DAILY_LIMIT = Decimal("4.00")

# Writes that can change how many practical hours a day holds, by correction
# or by plain edit. `endedAt` and `durationMinutes` are not among them: the cap
# counts units on the day the drive began. Here because neither writer owns it.
DAILY_LIMIT_SENSITIVE_FIELDS = frozenset({"practiceUnits", "startedAt"})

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


def resolve_training_hours_before_day(
    *, enrollment, hours_since_day, hours_before_day, scheduled_before_day
):
    """Practical training the learner had behind them before a given day.

    Read off the course counter, which also holds paper and package hours no lesson carries, and wrong in the safe direction: too low a phase invents a breach rather than hiding one.
    """
    hours_done = (
        max(enrollment.practice_done - hours_since_day, ZERO_HOURS)
        if enrollment is not None
        else hours_before_day
    )
    return hours_done + scheduled_before_day


def get_daily_practice_room(
    *,
    school,
    student_user,
    category,
    enrollment,
    driving_hour_balance,
    day,
    excluded_lesson=None,
):
    """The learner's cap for ``day`` and the hours that day already holds.

    This school only, because training done elsewhere is that school's record, and one aggregate because the check runs while the instructor and vehicle rows are locked.
    """
    # A range predicate on `starts_at` is served by the (school, status, starts_at)
    # index, which a `starts_at__date` cast is not.
    day_start, day_end = get_local_day_bounds(day)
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
        # category, so its phase is read off that course too.
        enrollment = find_active_enrollment_for_balance(driving_hour_balance, at=day_start.date())

    training_hours_before_day = resolve_training_hours_before_day(
        enrollment=enrollment,
        hours_since_day=totals["completed_since_day"] or ZERO_HOURS,
        hours_before_day=totals["completed_before_day"] or ZERO_HOURS,
        scheduled_before_day=totals["scheduled_before_day"] or ZERO_HOURS,
    )

    return get_daily_practice_limit(category.code, training_hours_before_day), same_day_units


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
    """Refuse a lesson that would push the learner over that day's cap."""
    limit, same_day_units = get_daily_practice_room(
        school=school,
        student_user=student_user,
        category=category,
        enrollment=enrollment,
        driving_hour_balance=driving_hour_balance,
        day=timezone.localdate(starts_at),
        excluded_lesson=excluded_lesson,
    )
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
        },
        code="daily_practice_limit_exceeded",
    )


def describe_documented_daily_practice_excess(official_entry):
    """The § 11 daily cap measured against the record book, or None when kept.

    Describes rather than refuses, because a correction documents a drive that happened; the day comes off the cards, which is what a correction moves, and the phase off the course counter, which also holds imported paper hours no card carries.
    """
    lesson = official_entry.lesson
    if lesson.enrollment_id is not None:
        student_user_id = lesson.enrollment.user_id
    elif lesson.driving_hour_balance_id is not None:
        student_user_id = lesson.driving_hour_balance.user_id
    else:  # pragma: no cover - `driving_lesson_single_source` rules this out
        return None

    day_start, day_end = get_local_day_bounds(timezone.localdate(official_entry.started_at))
    entries = LessonOfficialEntry.objects.filter(
        school_id=official_entry.school_id,
        lesson__category_id=lesson.category_id,
        # A status correction leaves the card standing as the record that an
        # entry was made, but § 11 counts driving, so those hours are out.
        lesson__status=DrivingLessonStatus.COMPLETED,
    ).filter(
        Q(lesson__enrollment__user_id=student_user_id)
        | Q(lesson__driving_hour_balance__user_id=student_user_id)
    )
    totals = entries.aggregate(
        same_day=Sum(
            "practice_units",
            filter=Q(started_at__gte=day_start, started_at__lt=day_end),
        ),
        before_day=Sum("practice_units", filter=Q(started_at__lt=day_start)),
        since_day=Sum("practice_units", filter=Q(started_at__gte=day_start)),
    )
    documented_units = totals["same_day"] or ZERO_HOURS

    enrollment = official_entry.enrollment
    if enrollment is None and lesson.driving_hour_balance_id is not None:
        enrollment = find_active_enrollment_for_balance(
            lesson.driving_hour_balance, at=day_start.date()
        )
    # `since_day` comes off the cards rather than the lessons on purpose: the
    # course counter it is subtracted from has already taken this correction,
    # and only the cards moved with it.
    scheduled_before_day = (
        DrivingLesson.objects.filter(
            school_id=official_entry.school_id,
            category_id=lesson.category_id,
            starts_at__lt=day_start,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        )
        .filter(
            Q(enrollment__user_id=student_user_id)
            | Q(driving_hour_balance__user_id=student_user_id)
        )
        .aggregate(total=Sum("practice_units"))["total"]
        or ZERO_HOURS
    )
    training_hours_before_day = resolve_training_hours_before_day(
        enrollment=enrollment,
        hours_since_day=totals["since_day"] or ZERO_HOURS,
        hours_before_day=totals["before_day"] or ZERO_HOURS,
        scheduled_before_day=scheduled_before_day,
    )

    limit = get_daily_practice_limit(lesson.category.code, training_hours_before_day)
    if documented_units <= limit:
        return None
    return {
        "dailyLimitExceeded": True,
        "dailyLimitDate": timezone.localdate(official_entry.started_at).isoformat(),
        "dailyLimitHours": format_hours_with_unit_pl(limit),
        "dailyDocumentedHours": format_hours_with_unit_pl(documented_units),
    }
