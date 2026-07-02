from .availability import create_background_availability
from .fleet import create_background_fleet
from .lessons import create_background_lessons
from .people import create_background_people

__all__ = ["create_demo_background_operations"]


def create_demo_background_operations(*, school, offer, now) -> None:
    vehicles = create_background_fleet(school=school, now=now)
    instructors = create_background_people(school=school, offer=offer, now=now)
    create_background_availability(school=school, background_instructors=instructors)
    create_background_lessons(
        school=school,
        background_instructors=instructors,
        vehicles=vehicles,
        now=now,
    )
