from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from apps.common.brand import BRAND_NAME
from apps.common.demo_seed.reviews import (
    NEGATIVE_REVIEW_COMMENTS,
    NEUTRAL_REVIEW_COMMENTS,
    POSITIVE_REVIEW_COMMENTS,
    REVIEW_TEMPLATES,
)
from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolReview, SchoolReviewStatus


def delete_generated_school_reviews(school: DrivingSchool) -> None:
    SchoolReview.objects.filter(school=school).delete()


def upsert_reviews(
    school: DrivingSchool,
    school_data: dict[str, Any],
    categories: dict[str, LicenseCategory],
) -> None:
    offer_categories = [categories[offer_data["category"]] for offer_data in school_data["offers"]]
    target_review_count = school_data["review_count"]
    expected_public_reviews = [
        build_review_seed_data(index, offer_categories, school_data["rating"])
        for index in range(target_review_count)
    ]

    for review_data in expected_public_reviews:
        SchoolReview.objects.update_or_create(
            school=school,
            author_name=review_data["author_name"],
            category=review_data["category"],
            date=review_data["date"],
            defaults={
                "rating": review_data["rating"],
                "comment": review_data["comment"],
                "status": SchoolReviewStatus.PUBLIC,
            },
        )

    SchoolReview.objects.update_or_create(
        school=school,
        author_name="Ukryta Opinia Testowa",
        category=offer_categories[0],
        date=date(2026, 1, 1),
        defaults={
            "rating": 1,
            "comment": "Ta opinia nie powinna być widoczna publicznie.",
            "status": SchoolReviewStatus.HIDDEN,
        },
    )


def build_review_seed_data(
    index: int,
    offer_categories: list[LicenseCategory],
    school_rating: str,
) -> dict[str, Any]:
    if index < len(REVIEW_TEMPLATES):
        template = REVIEW_TEMPLATES[index]
        return {
            **template,
            "category": offer_categories[index % len(offer_categories)],
        }

    author_number = index + 1
    rating = get_generated_review_rating(index, school_rating)
    return {
        "author_name": f"Kursant {BRAND_NAME} {author_number:03d}",
        "category": offer_categories[index % len(offer_categories)],
        "rating": rating,
        "date": date(2026, 1, 29) - timedelta(days=index - len(REVIEW_TEMPLATES)),
        "comment": get_generated_review_comment(index, rating),
    }


def get_generated_review_rating(index: int, school_rating: str) -> int:
    rating_value = float(school_rating)
    if rating_value >= 4.8:
        pattern: tuple[int, ...] = (
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            4,
            5,
            5,
            4,
            5,
            3,
            5,
            4,
            5,
            2,
            5,
            1,
        )
    elif rating_value >= 4.6:
        pattern = (5, 5, 5, 4, 5, 4, 5, 3, 5, 4, 2, 5, 4, 1)
    elif rating_value >= 4.3:
        pattern = (5, 4, 5, 4, 3, 5, 4, 2, 5, 4, 3, 1)
    else:
        pattern = (5, 4, 3, 4, 2, 5, 3, 4, 1, 3, 2, 4)
    return pattern[index % len(pattern)]


def get_generated_review_comment(index: int, rating: int) -> str:
    if index % 9 == 0:
        return ""
    if rating >= 4:
        return POSITIVE_REVIEW_COMMENTS[index % len(POSITIVE_REVIEW_COMMENTS)]
    if rating == 3:
        return NEUTRAL_REVIEW_COMMENTS[index % len(NEUTRAL_REVIEW_COMMENTS)]
    return NEGATIVE_REVIEW_COMMENTS[index % len(NEGATIVE_REVIEW_COMMENTS)]
