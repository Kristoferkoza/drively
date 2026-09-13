"""Opt-in synthetic reviews for the demo-managed school.

Separate from the real-only `seed_reviews` profile key, which runs for school profiles that documented a source for their reviews: this generates clearly synthetic rows behind `--with-synthetic-reviews` and registers every one so `--reset-demo-school-data` removes it.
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

from .background.constants import BACKGROUND_STUDENT_EMAIL_PREFIX
from .registry import register

# Within the 30-50 range the seed spec requires, comfortably inside it so future
# tuning has room to move without crossing either boundary.
SYNTHETIC_REVIEW_COUNT = 40
# Skews generation toward a realistic, not-perfect high rating; independent of
# any real school's stored `rating` field.
SYNTHETIC_REVIEW_TARGET_RATING = "4.60"
# The seed needs all three review statuses, so two coprime cadences never
# hitting the same index carve a pending and a hidden bucket out of an otherwise
# public batch, and the status filter has something to show.
SYNTHETIC_PENDING_EVERY = 15
SYNTHETIC_HIDDEN_EVERY = 11


def _synthetic_review_status(index: int) -> str:
    if index and index % SYNTHETIC_PENDING_EVERY == 0:
        return SchoolReviewStatus.PENDING
    if index and index % SYNTHETIC_HIDDEN_EVERY == 0:
        return SchoolReviewStatus.HIDDEN
    return SchoolReviewStatus.PUBLIC


def _qualifying_enrollments_by_category(
    school: DrivingSchool,
) -> dict[str, list[CourseEnrollment]]:
    """Group the school's review-eligible background enrollments by category.

    The serializer's own qualification rule, ordered by primary key so repeated runs pair the same way, and restricted to background students: a review takes the enrollment's one `review` slot, which a curated persona needs for the "leave your own review" flow.
    """
    qualifying = (
        CourseEnrollment.objects.filter(school=school)
        .filter(user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX)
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

    Idempotent by (school, author_name, category, date) and spread over more than a year, linked best-effort to a background enrollment of the matching category, and the author fields stay synthetic however the row is linked: a synthetic reviewer must never resemble a real person.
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
        status = _synthetic_review_status(index)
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
