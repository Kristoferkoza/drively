"""Theory classes on the school's schedule.

The panel has a page per class and the seed produced none, so the only ones that ever existed were leftovers from browser tests; one class, held last week, so the screen shows a class that happened, and in a presentation one more ahead.
"""

from datetime import timedelta

from apps.schools.models import TheorySession

from .registry import register
from .time_helpers import demo_datetime_at


def _create_session(
    *, school, branch, instructor, created_by, scenario_key, topic, notes, starts_at
):
    session, _created = TheorySession.objects.update_or_create(
        school=school,
        topic=topic,
        starts_at=starts_at,
        defaults={
            "branch": branch,
            "location": f"Sala wykładowa, {school.city}",
            "ends_at": starts_at + timedelta(hours=2),
            "instructor": instructor,
            "notes": notes,
            "created_by": created_by,
        },
    )
    register(scenario_key, session)
    return session


def create_demo_theory_sessions(
    *, school, branch, instructor, created_by, now, scenario_key, presentation: bool = False
):
    common = {
        "school": school,
        "branch": branch,
        "instructor": instructor,
        "created_by": created_by,
        "scenario_key": scenario_key,
    }
    session = _create_session(
        **common,
        topic="Zasady ruchu drogowego: skrzyżowania i pierwszeństwo",
        notes="Zajęcia z pierwszeństwa przejazdu, z omówieniem zadań egzaminacyjnych.",
        starts_at=(now - timedelta(days=7)).replace(hour=17, minute=0, second=0, microsecond=0),
    )
    # The report to the starost names the first class of a new intake, read from the next one ahead.
    if presentation:
        _create_session(
            **common,
            topic="Znaki i sygnały drogowe",
            notes="Znaki pionowe, poziome i sygnały świetlne, z zadaniami z bazy egzaminacyjnej.",
            starts_at=demo_datetime_at(now, days_offset=5, hour=17),
        )
    return session
