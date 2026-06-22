from __future__ import annotations

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer, SchoolInstructor


def upsert_inactive_school_variants(
    school: DrivingSchool,
    categories: dict[str, LicenseCategory],
) -> None:
    create_inactive_offer_variant(school, categories)
    create_inactive_instructor_variant(school)


def create_inactive_offer_variant(
    school: DrivingSchool,
    categories: dict[str, LicenseCategory],
) -> None:
    if not school.is_active:
        return

    existing_inactive_offer = (
        school.course_offers.filter(
            is_active=False,
            name__startswith="Nieaktywna oferta kategorii ",
        )
        .select_related("category")
        .first()
    )
    if existing_inactive_offer is not None:
        inactive_category = existing_inactive_offer.category
    else:
        existing_category_codes = set(school.course_offers.values_list("category__code", flat=True))
        inactive_category = next(
            (
                categories[category_code]
                for category_code in ("D+E", "TRAM", "T")
                if category_code in categories and category_code not in existing_category_codes
            ),
            None,
        )
        if inactive_category is None:
            return

    SchoolCourseOffer.objects.update_or_create(
        school=school,
        category=inactive_category,
        defaults={
            "name": f"Nieaktywna oferta kategorii {inactive_category.code}",
            "base_price": 9999,
            "theory_hours": 20,
            "practice_hours": 30,
            "installments_available": False,
            "is_active": False,
            "accepts_enrollments": False,
        },
    )


def create_inactive_instructor_variant(school: DrivingSchool) -> None:
    SchoolInstructor.objects.update_or_create(
        school=school,
        name="Archiwalny Instruktor Testowy",
        defaults={
            "rating": "1.00",
            "experience_years": 1,
            "categories": ["B"],
            "is_active": False,
        },
    )
