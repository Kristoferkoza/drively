from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from django.core.management.base import CommandError
from django.utils import timezone
from django.utils.dateparse import parse_date

from apps.common.brand import BRAND_NAME, BRAND_SLUG
from apps.common.db_scope import global_scope
from apps.common.demo_seed.media import save_demo_school_cover, save_demo_school_logo
from apps.common.demo_seed.presentation import PRESENTATION_ONLY_SCHOOLS
from apps.common.demo_seed.school_profiles import SCHOOLS
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingHourBalance,
    DrivingLesson,
    DrivingSchool,
    OfficeTask,
    SchoolCourseOffer,
    SchoolCourseOfferScope,
    SchoolServiceOrder,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
    StudentLead,
    TheorySession,
)
from apps.schools.services.lesson_documentation import purge_lesson_documentation
from apps.schools.services.seed_school_catalog import (
    upsert_course_theory_options,
    upsert_course_variants,
    upsert_school_services,
)
from apps.schools.services.seed_school_exam_attempts import (
    delete_generated_practical_exam_attempts,
    upsert_practical_exam_attempts,
)
from apps.schools.services.seed_school_inactive_variants import (
    upsert_inactive_school_variants,
)
from apps.schools.services.seed_school_reviews import (
    delete_generated_school_reviews,
    upsert_reviews,
)

SEED_REGISTRY_PREFIX = f"{BRAND_SLUG.upper()}-SEED"


def get_seed_registry_number(school_key: str) -> str:
    return f"{SEED_REGISTRY_PREFIX}-{school_key.upper()}"


def get_current_seed_registry_numbers() -> set[str]:
    # Presentation schools carry the same registry prefix but are seeded on
    # demand rather than with the dataset, so they belong here too: without them
    # the next reset would read one as a leftover of an older profile list.
    return {
        get_seed_registry_number(school_data["key"])
        for school_data in (*SCHOOLS, *PRESENTATION_ONLY_SCHOOLS)
    }


def seed_schools_queryset():
    return DrivingSchool.objects.filter(
        registry_number__startswith=SEED_REGISTRY_PREFIX,
    )


def deprecated_seed_schools_queryset():
    return seed_schools_queryset().exclude(
        registry_number__in=get_current_seed_registry_numbers(),
    )


# Every model holding a ``PROTECT`` foreign key to ``Branch``. A school delete
# cascades to its branches, so all of these have to go first, and a missing one
# does not surface until somebody uses the product and then reseeds.
# ``tests/schools/test_seed_branch_protection.py`` compares this tuple against
# Django's relation graph, so it cannot fall behind the models again.
BRANCH_PROTECTING_MODELS = (
    CourseEnrollment,
    DrivingLesson,
    OfficeTask,
    SchoolServiceOrder,
    SchoolVehicle,
    StudentLead,
    TheorySession,
)


def delete_seed_school_operational_data(seed_schools) -> int:
    """Remove the operational rows of seeded schools, journal first.

    Training documentation, staff memberships and branch resources are
    ``PROTECT``-guarded, so a seed reset has to destroy them explicitly and in
    dependency order: documentation, then lessons, then memberships, then every
    model in ``BRANCH_PROTECTING_MODELS`` and finally the branches themselves.
    Anything left behind blocks the school delete that follows, because a school
    delete cascades to ``Branch``.

    Keeping this list in step by hand did not work. ``TheorySession`` was
    missing once and ``OfficeTask`` after it, and neither failed on seeded
    data, because the scenario registry removes what the seed itself created.
    They failed on rows made through the product: an e2e run scheduling a
    theory class or opening an office task was enough to leave the demo
    database unseedable until somebody deleted them by hand, which is the one
    thing an unattended session cannot ask for.

    So the list is declared once in ``BRANCH_PROTECTING_MODELS`` and checked
    against Django's own relation graph by a test. Adding a ``PROTECT`` to
    ``Branch`` now fails that test until this function is taught about it.
    """
    deleted_count = 0

    seed_lessons = DrivingLesson.objects.filter(school__in=seed_schools)
    deleted_count += purge_lesson_documentation(lessons=seed_lessons)

    deleted, _ = seed_lessons.delete()
    deleted_count += deleted

    deleted, _ = SchoolStaffMembership.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = DrivingHourBalance.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = SchoolServiceOrder.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = SchoolVehicle.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    # Seeding runs outside any request, so the cross-school delete says so.
    with global_scope():
        deleted, _ = CourseEnrollment.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = TheorySession.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    # Both are made through the product rather than by the seed: a task the
    # office opens and a lead that arrives from the school's public profile.
    deleted, _ = OfficeTask.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = StudentLead.objects.filter(school__in=seed_schools).delete()
    deleted_count += deleted

    deleted, _ = Branch.objects.filter(school__in=seed_schools).delete()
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


def seed_school_course_offer_dataset(profiles=SCHOOLS) -> SchoolCourseOfferSeedResult:
    categories = load_categories(profiles=profiles)
    now = timezone.now()
    schools_count = 0
    offers_count = 0

    for school_data in profiles:
        school = upsert_school(school_data, now=now)
        schools_count += 1
        offers_count += upsert_school_assets(school, school_data, categories)

    return SchoolCourseOfferSeedResult(
        schools_count=schools_count,
        offers_count=offers_count,
    )


def load_categories(profiles=SCHOOLS) -> dict[str, LicenseCategory]:
    categories = {category.code: category for category in LicenseCategory.objects.all()}
    missing_codes = sorted(
        {
            offer_data["category"]
            for school_data in profiles
            for offer_data in school_data["offers"]
            if offer_data["category"] not in categories
        }
    )
    missing_codes.extend(
        sorted(
            {
                fleet_data["category"]
                for school_data in profiles
                for fleet_data in school_data["fleet"]
                if fleet_data["category"] not in categories
            }
        )
    )
    missing_codes.extend(
        sorted(
            {
                category_code
                for school_data in profiles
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


def get_school_upsert_defaults(school_data: dict[str, Any], *, now) -> dict[str, Any]:
    defaults = {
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
        "image_url": school_data["image_url"]
        or save_demo_school_cover(
            school_key=school_data["key"],
            school_name=school_data["name"],
        ),
        "logo_url": school_data.get("logo_url")
        or save_demo_school_logo(
            school_key=school_data["key"],
            school_name=school_data["name"],
        ),
        "opening_hours": school_data["opening_hours"],
        "pass_rate": school_data["pass_rate"],
        "registry_authority": school_data["registry_authority"],
        "registry_verified_at": now if school_data["is_registry_verified"] else None,
        "is_registry_verified": school_data["is_registry_verified"],
        # Provenance of the publicly sourced profile data. Unlike
        # `registry_verified_at`, this date is the day the data was actually
        # confirmed against `data_source_url`, so it is carried by the profile
        # rather than stamped with the current run's `now`.
        "data_source_url": school_data.get("data_source_url", ""),
        "data_verified_at": parse_date(school_data.get("data_verified_at") or ""),
        "is_active": school_data["is_active"],
    }
    model_field_names = {field.name for field in DrivingSchool._meta.get_fields()}
    if "cancellation_policy_hours" in model_field_names:
        cancellation_policy_hours = school_data.get("cancellation_policy_hours")
        defaults["cancellation_policy_hours"] = (
            24 if cancellation_policy_hours is None else cancellation_policy_hours
        )
    return defaults


def upsert_school(school_data: dict[str, Any], *, now):
    registry_number = get_seed_registry_number(school_data["key"])
    school, _ = DrivingSchool.objects.update_or_create(
        registry_number=registry_number,
        defaults=get_school_upsert_defaults(school_data, now=now),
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
                "price_source": offer_data.get("price_source", ""),
                "next_course_start": offer_data.get("next_course_start"),
                "seat_capacity": offer_data.get("seat_capacity"),
            },
        )
        offers_count += 1
        upsert_offer_verification(offer_object, offer_data)
        normalized_variants = upsert_course_variants(offer_object, offer_data)
        upsert_course_theory_options(
            offer_object,
            offer_data,
            normalized_variants,
        )
    upsert_school_services(school, school_data.get("services", []), categories)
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
        upsert_inactive_school_variants(school, categories)
    return offers_count


def upsert_offer_verification(
    offer: SchoolCourseOffer,
    offer_data: dict[str, Any],
) -> None:
    """Seeds the offer's declared scope and, for some offers, a verification.

    The dataset deliberately contains **both** states. A demo where every
    offer is verified proves nothing about the badge, and one where none is
    leaves the comparison permanently empty - so the seed has to show the
    difference for anyone to judge whether it reads correctly.

    Verification is stamped without a reviewer: seeded data was checked by
    nobody, and inventing a person here would put a fake name in a field whose
    whole job is naming a real one.
    """
    scope_specs = offer_data.get("scope", [])
    seen_items = []
    for scope_spec in scope_specs:
        SchoolCourseOfferScope.objects.update_or_create(
            course_offer=offer,
            item=scope_spec["item"],
            defaults={
                "is_included": scope_spec["is_included"],
                "note": scope_spec.get("note", ""),
            },
        )
        seen_items.append(scope_spec["item"])
    offer.scope_items.exclude(item__in=seen_items).delete()

    verified = offer_data.get("verified", False)
    offer.verified_at = timezone.now() if verified else None
    offer.verified_by = None
    offer.save(update_fields=["verified_at", "verified_by", "updated_at"])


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
                    "autocasco_valid_until": date(2027, 10, 31) - timedelta(days=fleet_index * 6),
                    "service_notes": f"Pojazd testowy z publicznego seedu {BRAND_NAME}.",
                },
            )
            vehicle_number += 1
