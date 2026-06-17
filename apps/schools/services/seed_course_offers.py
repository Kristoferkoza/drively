from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from django.core.management.base import CommandError
from django.utils import timezone

from apps.common.demo_seed.reviews import (
    NEGATIVE_REVIEW_COMMENTS,
    NEUTRAL_REVIEW_COMMENTS,
    POSITIVE_REVIEW_COMMENTS,
    REVIEW_TEMPLATES,
)
from apps.common.demo_seed.school_profiles import SCHOOLS
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseOfferVariantType,
    CourseTheoryMode,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingHourBalance,
    DrivingLesson,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    SchoolInstructor,
    SchoolService,
    SchoolServiceOrder,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.users.models import User

SEED_REGISTRY_PREFIX = "DRIVELY-SEED"
LEGACY_ELEARNING_VARIANT_TYPE = "E_LEARNING"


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


@dataclass(frozen=True)
class CourseVariantSeedResult:
    variants: list[dict[str, Any]]
    theory_options: list[dict[str, Any]]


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
        variant_seed_result = upsert_course_variants(offer_object, offer_data)
        upsert_course_theory_options(
            offer_object,
            offer_data,
            variant_seed_result.variants,
            variant_seed_result.theory_options,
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


def build_default_course_variant(offer_object: SchoolCourseOffer) -> dict[str, Any]:
    return {
        "variant_type": "STANDARD",
        "name": "Standard",
        "description": "Podstawowy wariant kursu dla tej kategorii.",
        "price": offer_object.base_price,
        "theory_hours": offer_object.theory_hours,
        "practice_hours": offer_object.practice_hours,
        "sort_order": 0,
        "is_default": True,
        "is_active": True,
        "accepts_enrollments": offer_object.accepts_enrollments,
    }


def normalize_course_variant_data(
    offer_object: SchoolCourseOffer,
    variant_data: dict[str, Any],
    *,
    fallback_sort_order: int,
) -> dict[str, Any]:
    return {
        "variant_type": variant_data.get("variant_type", "STANDARD"),
        "name": variant_data["name"],
        "description": variant_data.get("description", ""),
        "price": variant_data.get("price", offer_object.base_price),
        "theory_hours": (
            variant_data["theory_hours"]
            if variant_data.get("theory_hours") is not None
            else offer_object.theory_hours
        ),
        "practice_hours": (
            variant_data["practice_hours"]
            if variant_data.get("practice_hours") is not None
            else offer_object.practice_hours
        ),
        "sort_order": variant_data.get("sort_order", fallback_sort_order),
        "is_default": variant_data.get("is_default", False),
        "is_active": variant_data.get("is_active", True),
        "accepts_enrollments": variant_data.get(
            "accepts_enrollments",
            offer_object.accepts_enrollments,
        ),
    }


def upsert_course_variants(
    offer_object: SchoolCourseOffer,
    offer_data: dict[str, Any],
) -> CourseVariantSeedResult:
    variants_data = offer_data.get("variants")
    if not variants_data:
        variants_data = [build_default_course_variant(offer_object)]

    normalized_variants = [
        normalize_course_variant_data(
            offer_object,
            variant_data,
            fallback_sort_order=index,
        )
        for index, variant_data in enumerate(variants_data)
    ]
    seed_result = collapse_theory_delivery_variants(
        normalized_variants,
        collapse_enabled=offer_data.get("theory_options") is None,
    )
    normalized_variants = seed_result.variants

    for variant_data in normalized_variants:
        if variant_data["variant_type"] == LEGACY_ELEARNING_VARIANT_TYPE:
            variant_data["variant_type"] = CourseOfferVariantType.STANDARD

    if not any(variant_data["is_default"] for variant_data in normalized_variants):
        normalized_variants[0]["is_default"] = True

    for index, variant_data in enumerate(normalized_variants):
        variant_data["sort_order"] = index

    if any(variant_data["is_default"] for variant_data in normalized_variants):
        offer_object.variants.update(is_default=False)

    seen_ids = []
    for variant_data in normalized_variants:
        variant_object, _ = SchoolCourseVariant.objects.update_or_create(
            course_offer=offer_object,
            name=variant_data["name"],
            defaults={
                "variant_type": variant_data["variant_type"],
                "description": variant_data["description"],
                "price": variant_data["price"],
                "theory_hours": variant_data["theory_hours"],
                "practice_hours": variant_data["practice_hours"],
                "sort_order": variant_data["sort_order"],
                "is_default": variant_data["is_default"],
                "is_active": variant_data["is_active"],
                "accepts_enrollments": variant_data["accepts_enrollments"],
            },
        )
        seen_ids.append(variant_object.id)

    offer_object.variants.exclude(id__in=seen_ids).delete()
    return CourseVariantSeedResult(
        variants=normalized_variants,
        theory_options=seed_result.theory_options,
    )


def find_matching_on_site_variant(
    theory_variant: dict[str, Any],
    variants: list[dict[str, Any]],
) -> dict[str, Any] | None:
    matches = [
        variant
        for variant in variants
        if variant["variant_type"] != LEGACY_ELEARNING_VARIANT_TYPE
        and variant["theory_hours"] == theory_variant["theory_hours"]
        and variant["practice_hours"] == theory_variant["practice_hours"]
        and variant["is_active"] == theory_variant["is_active"]
        and variant["accepts_enrollments"] == theory_variant["accepts_enrollments"]
        and variant["theory_hours"] > 0
    ]
    if not matches:
        return None
    return next(
        (variant for variant in matches if variant["price"] == theory_variant["price"]),
        next(
            (variant for variant in matches if variant["is_default"]),
            matches[0],
        ),
    )


def collapse_theory_delivery_variants(
    variants: list[dict[str, Any]],
    *,
    collapse_enabled: bool,
) -> CourseVariantSeedResult:
    if not collapse_enabled:
        return CourseVariantSeedResult(variants=variants, theory_options=[])

    collapsed_options: list[dict[str, Any]] = []
    kept_variants: list[dict[str, Any]] = []
    online_price_delta: int | None = None
    should_keep_theory_variants = False

    for variant in variants:
        if variant["variant_type"] != LEGACY_ELEARNING_VARIANT_TYPE:
            continue

        matching_variant = find_matching_on_site_variant(variant, variants)
        if matching_variant is None:
            should_keep_theory_variants = True
            break

        variant_price_delta = variant["price"] - matching_variant["price"]
        if online_price_delta is None:
            online_price_delta = variant_price_delta
        elif online_price_delta != variant_price_delta:
            should_keep_theory_variants = True
            break

    if should_keep_theory_variants or online_price_delta is None:
        return CourseVariantSeedResult(variants=variants, theory_options=[])

    had_default_theory_variant = False
    for variant in variants:
        if variant["variant_type"] == LEGACY_ELEARNING_VARIANT_TYPE:
            had_default_theory_variant = (
                had_default_theory_variant or variant["is_default"]
            )
            continue
        kept_variants.append(variant)

    if had_default_theory_variant and not any(
        variant["is_default"] for variant in kept_variants
    ):
        kept_variants[0]["is_default"] = True

    collapsed_options.append(
        {
            "mode": CourseTheoryMode.ONLINE,
            "name": CourseTheoryMode.ONLINE.label,
            "description": (
                "Teoria realizowana zdalnie zamiast osobnego wariantu e-learning."
            ),
            "price_delta": online_price_delta,
            "sort_order": 1,
            "is_default": False,
            "is_active": True,
        }
    )
    return CourseVariantSeedResult(
        variants=kept_variants,
        theory_options=collapsed_options,
    )


def merge_course_theory_options(
    base_options: list[dict[str, Any]],
    extra_options: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    options_by_mode = {option["mode"]: option for option in base_options}
    for option in extra_options:
        options_by_mode.setdefault(option["mode"], option)
    options = sorted(
        options_by_mode.values(),
        key=lambda option: option.get("sort_order", 0),
    )
    if options and not any(option.get("is_default", False) for option in options):
        options[0]["is_default"] = True
    return options


def build_default_course_theory_options(
    offer_object: SchoolCourseOffer,
    normalized_variants: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if offer_object.theory_hours <= 0 and all(
        variant["theory_hours"] <= 0 for variant in normalized_variants
    ):
        return [
            {
                "mode": CourseTheoryMode.NONE,
                "name": CourseTheoryMode.NONE.label,
                "description": "Ten kurs nie obejmuje zajęć teoretycznych.",
                "price_delta": 0,
                "sort_order": 0,
                "is_default": True,
                "is_active": True,
            }
        ]

    has_online_variant = any(
        variant["theory_hours"] > 0
        and (
            variant["variant_type"] == LEGACY_ELEARNING_VARIANT_TYPE
            or "e-learning" in variant["name"].lower()
            or "online" in variant["description"].lower()
            or "zdal" in variant["description"].lower()
        )
        for variant in normalized_variants
    )
    has_on_site_variant = any(
        variant["theory_hours"] > 0
        and variant["variant_type"] != LEGACY_ELEARNING_VARIANT_TYPE
        for variant in normalized_variants
    )

    options = []
    if has_on_site_variant:
        options.append(
            {
                "mode": CourseTheoryMode.ON_SITE,
                "name": CourseTheoryMode.ON_SITE.label,
                "description": "Zajęcia teoretyczne realizowane w sali szkoły jazdy.",
                "price_delta": 0,
                "sort_order": 0,
                "is_default": not has_online_variant,
                "is_active": True,
            }
        )
    if has_online_variant or not options:
        options.append(
            {
                "mode": CourseTheoryMode.ONLINE,
                "name": CourseTheoryMode.ONLINE.label,
                "description": "Zajęcia teoretyczne realizowane zdalnie.",
                "price_delta": 0,
                "sort_order": 1 if has_on_site_variant else 0,
                "is_default": True,
                "is_active": True,
            }
        )
    return options


def upsert_course_theory_options(
    offer_object: SchoolCourseOffer,
    offer_data: dict[str, Any],
    normalized_variants: list[dict[str, Any]],
    extra_theory_options: list[dict[str, Any]] | None = None,
) -> None:
    options_data = offer_data.get("theory_options")
    if options_data is None:
        options_data = merge_course_theory_options(
            build_default_course_theory_options(
                offer_object,
                normalized_variants,
            ),
            extra_theory_options or [],
        )

    normalized_options = [
        {
            "mode": option_data.get("mode", CourseTheoryMode.ONLINE),
            "name": option_data["name"],
            "description": option_data.get("description", ""),
            "price_delta": option_data.get("price_delta", 0),
            "sort_order": option_data.get("sort_order", index),
            "is_default": option_data.get("is_default", False),
            "is_active": option_data.get("is_active", True),
        }
        for index, option_data in enumerate(options_data)
    ]
    if normalized_options and not any(
        option_data["is_default"] for option_data in normalized_options
    ):
        normalized_options[0]["is_default"] = True

    if any(option_data["is_default"] for option_data in normalized_options):
        offer_object.theory_options.update(is_default=False)

    seen_ids = []
    for option_data in normalized_options:
        option_object, _ = SchoolCourseTheoryOption.objects.update_or_create(
            course_offer=offer_object,
            mode=option_data["mode"],
            defaults={
                "name": option_data["name"],
                "description": option_data["description"],
                "price_delta": option_data["price_delta"],
                "sort_order": option_data["sort_order"],
                "is_default": option_data["is_default"],
                "is_active": option_data["is_active"],
            },
        )
        seen_ids.append(option_object.id)

    offer_object.theory_options.exclude(id__in=seen_ids).delete()


def upsert_school_services(
    school: DrivingSchool,
    services_data: list[dict[str, Any]],
    categories: dict[str, LicenseCategory],
) -> None:
    seen_ids = []
    for service_data in services_data:
        service_object, _ = SchoolService.objects.update_or_create(
            school=school,
            name=service_data["name"],
            defaults={
                "description": service_data.get("description", ""),
                "service_type": service_data.get("service_type", "OTHER"),
                "fulfillment_type": service_data.get(
                    "fulfillment_type",
                    "MANUAL_FULFILLMENT",
                ),
                "course_addon_price": service_data.get("course_addon_price", 0),
                "standalone_price": service_data.get("standalone_price", 0),
                "unit_label": service_data.get("unit_label", "szt."),
                "min_quantity": service_data.get("min_quantity", 1),
                "max_quantity": service_data.get("max_quantity", 1),
                "course_addon_discount_rules": service_data.get(
                    "course_addon_discount_rules",
                    [],
                ),
                "standalone_discount_rules": service_data.get(
                    "standalone_discount_rules",
                    [],
                ),
                "available_as_course_addon": service_data.get(
                    "available_as_course_addon",
                    False,
                ),
                "available_standalone": service_data.get("available_standalone", True),
                "is_active": service_data.get("is_active", True),
                "sort_order": service_data.get("sort_order", 0),
            },
        )
        service_object.categories.set(
            categories[category_code] for category_code in service_data.get("categories", [])
        )
        seen_ids.append(service_object.id)

    if services_data:
        school.services.exclude(id__in=seen_ids).delete()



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


def delete_generated_school_reviews(school: DrivingSchool) -> None:
    SchoolReview.objects.filter(school=school).delete()


def delete_generated_practical_exam_attempts(school: DrivingSchool) -> None:
    CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith=f"seed-{school.slug}-word-",
        user__email__endswith="@drively.test",
    ).delete()


def upsert_reviews(
    school: DrivingSchool,
    school_data: dict[str, Any],
    categories: dict[str, LicenseCategory],
) -> None:
    offer_categories = [
        categories[offer_data["category"]] for offer_data in school_data["offers"]
    ]
    expected_public_reviews = []
    target_review_count = school_data["review_count"]

    for index in range(target_review_count):
        expected_public_reviews.append(
            build_review_seed_data(index, offer_categories, school_data["rating"])
        )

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
        "author_name": f"Kursant Drively {author_number:03d}",
        "category": offer_categories[index % len(offer_categories)],
        "rating": rating,
        "date": date(2026, 1, 29) - timedelta(days=index - len(REVIEW_TEMPLATES)),
        "comment": get_generated_review_comment(index, rating),
    }


def get_generated_review_rating(index: int, school_rating: str) -> int:
    rating_value = float(school_rating)
    if rating_value >= 4.8:
        pattern = (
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


def upsert_practical_exam_attempts(
    school: DrivingSchool,
    school_data: dict[str, Any],
) -> None:
    active_offers = list(
        school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")
    )
    if not active_offers:
        return

    finalized_attempts = 64 if school.is_active else 8
    scheduled_attempts = 10 if school.is_active else 1
    cancelled_attempts = 6 if school.is_active else 1
    target_pass_rate = int(school_data["pass_rate"])
    passed_attempts = round(finalized_attempts * target_pass_rate / 100)

    statuses = (
        [CourseExamStatus.PASSED] * passed_attempts
        + [CourseExamStatus.FAILED] * (finalized_attempts - passed_attempts)
        + [CourseExamStatus.SCHEDULED] * scheduled_attempts
        + [CourseExamStatus.CANCELLED] * cancelled_attempts
    )

    for index, status in enumerate(statuses, start=1):
        offer = active_offers[(index - 1) % len(active_offers)]
        user = upsert_seed_exam_user(school_data, index)
        enrollment, _ = CourseEnrollment.objects.update_or_create(
            user=user,
            school=school,
            category=offer.category.code,
            defaults={
                "course_offer": offer,
                "course_label": offer.display_name,
                "status": (
                    CourseEnrollmentStatus.INACTIVE
                    if status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}
                    else CourseEnrollmentStatus.ACTIVE
                ),
                "instructor_name": "Instruktor Drively",
                "instructor_phone": school.phone,
                "selected_service_addons": [],
                "total_price": offer.base_price,
                "started_at": date(2025, 1, 1) + timedelta(days=index % 180),
                "last_lesson_at": timezone.make_aware(
                    timezone.datetime(2026, 1, 1, 12, 0)
                )
                + timedelta(days=index),
                "next_lesson_at": None,
                "theory_done": 30,
                "theory_required": 30,
                "first_aid_done": 6,
                "first_aid_required": 6,
                "practice_done": 30,
                "practice_required": 30,
            },
        )
        scheduled_at = timezone.make_aware(
            timezone.datetime(2026, 1, 15, 9, 0)
        ) + timedelta(days=index * 3, hours=index % 5)
        if status == CourseExamStatus.SCHEDULED:
            scheduled_at = timezone.make_aware(
                timezone.datetime(2026, 9, 1, 9, 0)
            ) + timedelta(days=index, hours=index % 5)

        CourseExam.objects.update_or_create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            scheduled_at=scheduled_at,
            defaults={
                "status": status,
                "theory_points": None,
                "practice_passed": (
                    True
                    if status == CourseExamStatus.PASSED
                    else False
                    if status == CourseExamStatus.FAILED
                    else None
                ),
                "result_note": get_practical_attempt_seed_note(index, status),
            },
        )


def upsert_seed_exam_user(school_data: dict[str, Any], index: int):
    email = f"seed-{school_data['key']}-word-{index:03d}@drively.test"
    user, created = User.objects.update_or_create(
        email=email,
        defaults={
            "first_name": f"Kursant {index:03d}",
            "last_name": school_data["city"],
            "is_active": True,
            "birth_date": date(1998, 1, 1) + timedelta(days=index),
        },
    )
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    return user


def get_practical_attempt_seed_note(index: int, status: str) -> str:
    if status == CourseExamStatus.PASSED:
        return "Egzamin praktyczny WORD zaliczony w seedzie publicznym."
    if status == CourseExamStatus.FAILED:
        reason = (
            "plac manewrowy",
            "wymuszenie pierwszeństwa",
            "zgaśnięcie silnika na skrzyżowaniu",
            "nieprawidłowa obserwacja",
        )[index % 4]
        return f"Egzamin praktyczny WORD niezaliczony: {reason}."
    if status == CourseExamStatus.CANCELLED:
        return "Termin odwołany przed rozpoczęciem egzaminu."
    return "Zaplanowany termin egzaminu praktycznego WORD."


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
        existing_category_codes = set(
            school.course_offers.values_list("category__code", flat=True)
        )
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
