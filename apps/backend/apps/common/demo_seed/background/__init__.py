from ..registry import register
from .availability import create_background_availability
from .fleet import create_background_fleet
from .lessons import create_background_lessons
from .people import create_background_people

__all__ = ["create_demo_background_operations"]


def create_demo_background_operations(*, school, offer, now, scenario_key: str = "") -> None:
    # Vehicles are registered last (after instructors, students, availability
    # and lessons) so that scenario deletion - which processes registry rows
    # in ascending registration order - removes any lesson referencing a
    # background vehicle before the vehicle itself.
    vehicles = create_background_fleet(school=school, now=now)
    instructors = create_background_people(
        school=school,
        offer=offer,
        now=now,
        scenario_key=scenario_key,
    )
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
    )
    if scenario_key:
        for vehicle in vehicles:
            register(scenario_key, vehicle)
