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

from django.db.models import Q

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLessonStatus,
    DrivingSchool,
    SchoolReview,
    SchoolReviewStatus,
)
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


def _qualifying_enrollments_by_category(
    school: DrivingSchool,
) -> dict[str, list[CourseEnrollment]]:
    """Group the school's review-eligible enrollments by license category code.

    Mirrors the qualification rule enforced by
    `CourseReviewCreateSerializer.validate`
    (apps/backend/apps/schools/serializers/reviews.py): an enrollment
    qualifies for a review once it has a completed driving lesson, recorded
    practice progress, or is fully finished (`INACTIVE`). Ordered by primary
    key so repeated seed runs see the same enrollments in the same order,
    which keeps the review<->enrollment pairing below deterministic.
    """
    qualifying = (
        CourseEnrollment.objects.filter(school=school)
        .filter(
            Q(driving_lessons__status=DrivingLessonStatus.COMPLETED)
            | Q(practice_done__gt=0)
            | Q(status=CourseEnrollmentStatus.INACTIVE)
        )
        .distinct()
        .order_by("id")
    )
    by_category: dict[str, list[CourseEnrollment]] = {}
    for enrollment in qualifying:
        by_category.setdefault(enrollment.category, []).append(enrollment)
    return by_category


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

    Best-effort links each review to a real, review-eligible `CourseEnrollment`
    of the demo school when one is available (see
    `_qualifying_enrollments_by_category`), matching the review's `category`
    to the linked enrollment's category so the two never disagree. When no
    school-data workflow ran (`--with-synthetic-school-data` was omitted),
    there are no qualifying enrollments, so every review keeps
    `enrollment=None` exactly as before. Author fields stay synthetic
    (`Kursant Demo NNN`, `author=None`) even when a review is linked to a
    real enrollment's user, by design: synthetic review authors must never
    resemble real people from source data.
    """
    anchor = now.date() if hasattr(now, "date") else now
    category_by_code = {category.code: category for category in categories}
    qualifying_by_code = _qualifying_enrollments_by_category(school)
    # Deterministic queue: enrollments grouped in the caller's category order,
    # each group already ordered by primary key.
    enrollment_queue: list[CourseEnrollment] = []
    for category in categories:
        enrollment_queue.extend(qualifying_by_code.get(category.code, []))

    reviews = []
    for index in range(SYNTHETIC_REVIEW_COUNT):
        enrollment = enrollment_queue[index] if index < len(enrollment_queue) else None
        category = (
            category_by_code[enrollment.category]
            if enrollment is not None and enrollment.category in category_by_code
            else categories[index % len(categories)]
        )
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
                "enrollment": enrollment,
            },
        )
        register(scenario_key, review)
        reviews.append(review)
    return reviews
