"""Build the school a presentation profile describes.

A presentation school is not one the public dataset knows, so it is upserted through the same helpers rather than a second implementation of "school with offers, services and a fleet".
"""

from django.utils import timezone

from apps.schools.services.seed_course_offers import (
    load_categories,
    upsert_school,
    upsert_school_assets,
)


def ensure_presentation_school(profile: dict):
    """Idempotent: the same profile seeded twice leaves one school."""

    school_data = profile["school"]
    categories = load_categories(profiles=[school_data])
    school = upsert_school(school_data, now=timezone.now())
    upsert_school_assets(school, school_data, categories)
    return school
