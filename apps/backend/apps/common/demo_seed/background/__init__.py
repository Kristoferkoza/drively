from ..registry import register
from .archive import create_background_archived_courses
from .availability import create_background_availability
from .fleet import create_background_fleet
from .lessons import create_background_lessons, settle_background_documentation
from .payments import create_background_payments
from .people import create_background_people

__all__ = ["create_demo_background_operations"]


def create_demo_background_operations(
    *,
    school,
    offer,
    now,
    scenario_key: str = "",
    plate_prefix: str = "WAB",
    presentation: bool = False,
) -> None:
    # Registration order is creation order: parents first, then the children
    # that reference them. Scenario deletion walks it in reverse, so children
    # are removed before their parents - register accordingly.
    vehicles = create_background_fleet(school=school, now=now, plate_prefix=plate_prefix)
    instructors = create_background_people(
        school=school,
        offer=offer,
        now=now,
        scenario_key=scenario_key,
        varied=presentation,
    )
    create_background_archived_courses(
        school=school,
        offer=offer,
        instructors=instructors,
        now=now,
        scenario_key=scenario_key,
        presentation=presentation,
    )
    create_background_payments(school=school, now=now, scenario_key=scenario_key)
    create_background_availability(
        school=school,
        background_instructors=instructors,
        now=now,
        scenario_key=scenario_key,
    )
    create_background_lessons(
        school=school,
        background_instructors=instructors,
        vehicles=vehicles,
        now=now,
        scenario_key=scenario_key,
        presentation=presentation,
    )
    if presentation:
        settle_background_documentation(school=school, now=now)
    if scenario_key:
        for vehicle in vehicles:
            register(scenario_key, vehicle)
