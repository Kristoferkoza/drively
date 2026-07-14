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

    Single source of truth for the leave window: the availability layer turns
    these into unavailable date exceptions and the lesson scheduler skips them,
    so background lessons never land inside the absence.
    """
    leave_start = background_window_start_date(now) + timedelta(weeks=BACKGROUND_LEAVE_WEEK_OFFSET)
    return {leave_start + timedelta(days=offset) for offset in range(BACKGROUND_LEAVE_DAYS)}


def create_background_availability(
    *, school, background_instructors, now, scenario_key: str = ""
) -> None:
    memberships = [instr.membership for instr in background_instructors]
    # Delete-then-create scoped strictly to background instructors keeps the layer
    # idempotent without touching curated or school-wide availability. Unlike
    # the top-level create_demo_availability, this does not purge stale
    # registry rows via clear_scenario_model: that helper clears every
    # InstructorAvailabilitySlot row for the whole scenario_key, which would
    # also drop the unrelated school-wide rows registered earlier in the same
    # scenario. delete_scenario already tolerates registry rows whose target
    # object was already deleted, so any stale rows left by a repeated run are
    # harmless no-ops during cleanup.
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
                    note="Grafik instruktora tła w seedzie demo.",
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
    # Mirrors the curated per-instructor date-exception pattern in
    # ..availability.create_demo_availability ("Urlop instruktora..."): a
    # multi-day unavailable exception instead of a recurring weekly slot.
    for value in sorted(background_leave_dates(now)):
        create_date_exception(
            school=school,
            instructor=instructor.membership,
            value=value,
            starts_at="08:00",
            ends_at="18:00",
            note="Urlop instruktora tła w seedzie demo - termin niedostępny do zapisów.",
            scenario_key=scenario_key,
        )
