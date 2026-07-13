"""Opt-in synthetic reviews for the demo-managed school.

This is a separate opt-in path from the real-only `seed_reviews` profile key
consumed by `apps.schools.services.seed_school_reviews.upsert_reviews`: that
helper only ever runs for real school profiles that explicitly documented a
source for their reviews (none currently do). This module instead generates
clearly synthetic reviews for `--demo-school`, gated behind
`--with-synthetic-reviews`, and registers every row so
`--reset-demo-school-data` removes them again.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolReview, SchoolReviewStatus
from apps.schools.services.seed_school_reviews import (
    get_generated_review_comment,
    get_generated_review_rating,
)

from .registry import register

# Within the 30-50 range required by SEED-006, comfortably inside it so future
# tuning has room to move without crossing either boundary.
SYNTHETIC_REVIEW_COUNT = 40
# Skews generation toward a realistic, not-perfect high rating; independent of
# any real school's stored `rating` field.
SYNTHETIC_REVIEW_TARGET_RATING = "4.60"
# Every 15th review (after the first) sits in the moderation queue instead of
# being public, so status filters have more than one non-hidden bucket to show.
SYNTHETIC_PENDING_EVERY = 15


def create_demo_synthetic_reviews(
    *,
    school: DrivingSchool,
    categories: list[LicenseCategory],
    scenario_key: str,
    now: Any,
) -> list[SchoolReview]:
    """Create/update `SYNTHETIC_REVIEW_COUNT` opt-in synthetic reviews.

    Reuses the rating-pattern and comment-bank helpers already used by the
    real-only reviews service, but is driven purely by the caller's opt-in
    flag rather than a school profile's `seed_reviews`/`review_count` keys.
    Idempotent: rows are keyed by (school, author_name, category, date), so
    running twice updates the same rows instead of duplicating them. Dates
    are spread roughly nine days apart so the batch spans well over a year of
    distinct months.
    """
    anchor = now.date() if hasattr(now, "date") else now
    reviews = []
    for index in range(SYNTHETIC_REVIEW_COUNT):
        category = categories[index % len(categories)]
        rating = get_generated_review_rating(index, SYNTHETIC_REVIEW_TARGET_RATING)
        status = (
            SchoolReviewStatus.PENDING
            if index and index % SYNTHETIC_PENDING_EVERY == 0
            else SchoolReviewStatus.PUBLIC
        )
        review, _ = SchoolReview.objects.update_or_create(
            school=school,
            author_name=f"Kursant Demo {index + 1:03d}",
            category=category,
            date=anchor - timedelta(days=index * 9),
            defaults={
                "rating": rating,
                "comment": get_generated_review_comment(index, rating),
                "status": status,
            },
        )
        register(scenario_key, review)
        reviews.append(review)
    return reviews
