from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from django.core.management.base import CommandError
from django.utils import timezone

from apps.common.demo_seed.school_profiles import SCHOOLS
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingHourBalance,
    DrivingLesson,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolServiceOrder,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.schools.services.seed_school_catalog import (
    upsert_course_theory_options,
    upsert_course_variants,
    upsert_school_services,
)
from apps.schools.services.seed_school_exam_attempts import (
    delete_generated_practical_exam_attempts,
    upsert_practical_exam_attempts,
)
from apps.schools.services.seed_school_reviews import (
    delete_generated_school_reviews,
    upsert_reviews,
)

SEED_REGISTRY_PREFIX = "DRIVELY-SEED"


def get_seed_registry_number(school_key: str) -> str:
    return f"{SEED_REGISTRY_PREFIX}-{school_key.upper()}"


def get_current_seed_registry_numbers() -> set[str]:
    return {get_seed_registry_number(school_data["key"]) for school_data in SCHOOLS}


def seed_schools_queryset():
    return DrivingSchool.objects.filter(
        registry_number__startswith=SEED_REGISTRY_PREFIX,
    )


def deprecated_seed_schools_queryset():
    return seed_schools_queryset().exclude(
        registry_number__in=get_current_seed_registry_numbers(),
    )


def delete_seed_school_operational_data(seed_schools) -> int:
    deleted_count = 0

    deleted, _ = DrivingLesson.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = DrivingHourBalance.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = SchoolServiceOrder.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    return deleted_count


def delete_deprecated_seed_schools() -> int:
    seed_schools = deprecated_seed_schools_queryset()
    deleted_count = delete_seed_school_operational_data(seed_schools)
    deleted, _ = seed_schools.delete()
    return deleted_count + deleted


@dataclass(frozen=True)
class SchoolCourseOfferSeedResult:
    schools_count: int
    offers_count: int


def delete_seed_schools() -> int:
    seed_schools = seed_schools_queryset()
    deleted_count = delete_seed_school_operational_data(seed_schools)
    deleted, _ = seed_schools.delete()
    return deleted_count + deleted


def seed_school_course_offer_dataset() -> SchoolCourseOfferSeedResult:
    categories = load_categories()
    now = timezone.now()
    schools_count = 0
    offers_count = 0

    for school_data in SCHOOLS:
        school = upsert_school(school_data, now=now)
        schools_count += 1
        offers_count += upsert_school_assets(school, school_data, categories)

    return SchoolCourseOfferSeedResult(
        schools_count=schools_count,
        offers_count=offers_count,
    )


def load_categories() -> dict[str, LicenseCategory]:
    categories = {category.code: category for category in LicenseCategory.objects.all()}
    missing_codes = sorted(
        {
            offer_data["category"]
            for school_data in SCHOOLS
            for offer_data in school_data["offers"]
            if offer_data["category"] not in categories
        }
    )
    missing_codes.extend(
        sorted(
            {
                fleet_data["category"]
                for school_data in SCHOOLS
                for fleet_data in school_data["fleet"]
                if fleet_data["category"] not in categories
            }
        )
    )
    missing_codes.extend(
        sorted(
            {
                category_code
                for school_data in SCHOOLS
                for service_data in school_data.get("services", [])
                for category_code in service_data.get("categories", [])
                if category_code not in categories
            }
        )
    )
    if missing_codes:
        raise CommandError(
            "Missing license categories: "
            f"{', '.join(sorted(set(missing_codes)))}. Run migrations before seeding offers."
        )
    return categories


def upsert_school(school_data: dict[str, Any], *, now):
    registry_number = get_seed_registry_number(school_data["key"])
    school, _ = DrivingSchool.objects.update_or_create(
        registry_number=registry_number,
        defaults={
            "name": school_data["name"],
            "slug": school_data["key"],
            "description": school_data["description"],
            "city": school_data["city"],
            "street": school_data["street"],
            "postal_code": school_data["postal_code"],
            "latitude": school_data["latitude"],
            "longitude": school_data["longitude"],
            "phone": school_data["phone"],
            "email": school_data["email"],
            "website": school_data["website"],
            "image_url": school_data["image_url"],
            "opening_hours": school_data["opening_hours"],
            "rating": school_data["rating"],
            "review_count": school_data["review_count"],
            "pass_rate": school_data["pass_rate"],
            "registry_authority": school_data["registry_authority"],
            "registry_verified_at": now if school_data["is_registry_verified"] else None,
            "is_registry_verified": school_data["is_registry_verified"],
            "is_active": school_data["is_active"],
        },
    )
    return school


def upsert_school_assets(
    school: DrivingSchool,
    school_data: dict[str, Any],
    categories: dict[str, LicenseCategory],
) -> int:
    offers_count = 0
    for offer_data in school_data["offers"]:
        category = categories[offer_data["category"]]
        offer_object, _ = SchoolCourseOffer.objects.update_or_create(
            school=school,
            category=category,
            defaults={
                "name": offer_data["name"],
                "base_price": offer_data["base_price"],
                "theory_hours": offer_data["theory_hours"],
                "practice_hours": offer_data["practice_hours"],
                "installments_available": offer_data.get("installments_available", True),
                "is_active": offer_data.get("is_active", True),
                "accepts_enrollments": offer_data.get("accepts_enrollments", True),
            },
        )
        offers_count += 1
        normalized_variants = upsert_course_variants(offer_object, offer_data)
        upsert_course_theory_options(
            offer_object,
            offer_data,
            normalized_variants,
        )
    upsert_school_services(school, school_data.get("services", []), categories)
    upsert_instructors(school, school_data["instructors"])
    upsert_vehicles(school, school_data["fleet"], categories, school_data["plate_prefix"])
    if school_data.get("seed_reviews", True):
        upsert_reviews(school, school_data, categories)
    else:
        delete_generated_school_reviews(school)

    if school_data.get("seed_practical_exam_attempts", True):
        upsert_practical_exam_attempts(school, school_data)
    else:
        delete_generated_practical_exam_attempts(school)

    if school_data.get("seed_inactive_variants", True):
        create_inactive_offer_variant(school, categories)
        create_inactive_instructor_variant(school)
    return offers_count


def upsert_instructors(school: DrivingSchool, instructors: list[dict[str, Any]]) -> None:
    for instructor_data in instructors:
        SchoolInstructor.objects.update_or_create(
            school=school,
            name=instructor_data["name"],
            defaults={
                "rating": instructor_data["rating"],
                "experience_years": instructor_data["experience_years"],
                "categories": instructor_data["categories"],
                "is_active": True,
            },
        )

def upsert_vehicles(
    school: DrivingSchool,
    fleet_specs: list[dict[str, Any]],
    categories: dict[str, LicenseCategory],
    plate_prefix: str,
) -> None:
    vehicle_number = 1
    for fleet_data in fleet_specs:
        category = categories[fleet_data["category"]]
        for fleet_index in range(fleet_data["count"]):
            registration_number = f"{plate_prefix} {vehicle_number:04d}"
            SchoolVehicle.objects.update_or_create(
                school=school,
                registration_number=registration_number,
                defaults={
                    "license_category": category,
                    "brand": fleet_data["brand"],
                    "model": fleet_data["model"],
                    "year": fleet_data["year"] - (fleet_index % 4),
                    "transmission": fleet_data["transmission"],
                    "status": SchoolVehicleStatus.ACTIVE,
                    "inspection_valid_until": date(2027, 12, 31) - timedelta(days=fleet_index * 7),
                    "insurance_valid_until": date(2027, 11, 30) - timedelta(days=fleet_index * 5),
                    "service_notes": "Pojazd testowy z publicznego seedu Drively.",
                },
            )
            vehicle_number += 1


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
