"""One theory class on the school's schedule.

The panel has a page per class and the seed produced none, so the only ones that ever existed were leftovers from browser tests; one class, held last week, so the screen shows a class that happened.
"""

from datetime import timedelta

from apps.schools.models import TheorySession

from .registry import register


def create_demo_theory_sessions(*, school, branch, instructor, created_by, now, scenario_key):
    starts_at = (now - timedelta(days=7)).replace(hour=17, minute=0, second=0, microsecond=0)
    session, _created = TheorySession.objects.update_or_create(
        school=school,
        topic="Zasady ruchu drogowego: skrzyżowania i pierwszeństwo",
        starts_at=starts_at,
        defaults={
            "branch": branch,
            "location": f"Sala wykładowa, {school.city}",
            "ends_at": starts_at + timedelta(hours=2),
            "instructor": instructor,
            "notes": "Zajęcia z pierwszeństwa przejazdu, z omówieniem zadań egzaminacyjnych.",
            "created_by": created_by,
        },
    )
    register(scenario_key, session)
    return session
