from datetime import time

from apps.schools.models import InstructorAvailabilitySlot


def _parse_time(value: str) -> time:
    return time.fromisoformat(value)


def create_background_availability(*, school, background_instructors) -> None:
    memberships = [instr.membership for instr in background_instructors]
    # Delete-then-create scoped strictly to background instructors keeps the layer
    # idempotent without touching curated or school-wide availability.
    InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__in=memberships,
    ).delete()

    for instr in background_instructors:
        for weekday, ranges in instr.weekly_pattern.items():
            for starts_at, ends_at in ranges:
                InstructorAvailabilitySlot.objects.create(
                    school=school,
                    instructor=instr.membership,
                    weekday=weekday,
                    starts_at=_parse_time(starts_at),
                    ends_at=_parse_time(ends_at),
                    is_available=True,
                    note="Grafik instruktora tla w seedzie demo.",
                )
