from datetime import date, time, timedelta

from apps.schools.models import InstructorAvailabilitySlot

from ..availability import create_date_exception
from ..registry import register
from .constants import (
    BACKGROUND_LEAVE_DAYS,
    BACKGROUND_LEAVE_INSTRUCTOR_INDEX,
    BACKGROUND_LEAVE_WEEK_OFFSET,
)
from .people import background_window_start_date


def _parse_time(value: str) -> time:
    return time.fromisoformat(value)


def background_leave_dates(now) -> set[date]:
    """Days the "on leave" background instructor is unavailable.

    One source for the leave window, which the availability layer turns into exceptions and the scheduler skips, so no lesson lands inside the absence.
    """
    leave_start = background_window_start_date(now) + timedelta(weeks=BACKGROUND_LEAVE_WEEK_OFFSET)
    return {leave_start + timedelta(days=offset) for offset in range(BACKGROUND_LEAVE_DAYS)}


def create_background_availability(
    *, school, background_instructors, now, scenario_key: str = ""
) -> None:
    memberships = [instr.membership for instr in background_instructors]
    # Delete-then-create scoped to background instructors keeps this idempotent
    # without touching school-wide availability, and it purges no registry rows,
    # which would clear the whole scenario's slots.
    InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=memberships,
    ).delete()

    for instr in background_instructors:
        for weekday, ranges in instr.weekly_pattern.items():
            for starts_at, ends_at in ranges:
                slot = InstructorAvailabilitySlot.objects.create(
                    school=school,
                    instructor=instr.membership,
                    weekday=weekday,
                    starts_at=_parse_time(starts_at),
                    ends_at=_parse_time(ends_at),
                    is_available=True,
                    note="Podstawowy grafik pracy instruktora.",
                )
                if scenario_key:
                    register(scenario_key, slot)

    _create_leave_absence(
        school=school,
        instructor=background_instructors[BACKGROUND_LEAVE_INSTRUCTOR_INDEX],
        now=now,
        scenario_key=scenario_key,
    )


def _create_leave_absence(*, school, instructor, now, scenario_key: str) -> None:
    # Mirrors the curated per-instructor date-exception pattern in.
    # availability.create_demo_availability ("Urlop instruktora..."): a
    # multi-day unavailable exception instead of a recurring weekly slot.
    for value in sorted(background_leave_dates(now)):
        create_date_exception(
            school=school,
            instructor=instructor.membership,
            value=value,
            starts_at="08:00",
            ends_at="18:00",
            note="Urlop instruktora, termin niedostępny do zapisów.",
            scenario_key=scenario_key,
        )
