from __future__ import annotations

from typing import Any

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseTheoryMode,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    SchoolService,
)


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
) -> list[dict[str, Any]]:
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
    return normalized_variants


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
            "e-learning" in variant["name"].lower()
            or "online" in variant["name"].lower()
            or "zdal" in variant["name"].lower()
            or "online" in variant["description"].lower()
            or "zdal" in variant["description"].lower()
        )
        for variant in normalized_variants
    )
    has_on_site_variant = any(
        variant["theory_hours"] > 0 for variant in normalized_variants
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
) -> None:
    options_data = offer_data.get("theory_options")
    if options_data is None:
        options_data = build_default_course_theory_options(
            offer_object,
            normalized_variants,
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
