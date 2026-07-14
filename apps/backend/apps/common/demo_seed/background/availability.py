from datetime import time

from apps.schools.models import InstructorAvailabilitySlot

from ..registry import register


def _parse_time(value: str) -> time:
    return time.fromisoformat(value)


def create_background_availability(
    *, school, background_instructors, scenario_key: str = ""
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
