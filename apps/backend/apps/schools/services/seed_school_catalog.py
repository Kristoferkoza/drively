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

DEFAULT_COURSE_VARIANT = {
    "name": "Standard",
    "description": "Podstawowy wariant kursu dla tej kategorii.",
    "is_default": True,
}


def normalize_course_variant_data(
    offer_object: SchoolCourseOffer,
    variant_data: dict[str, Any],
    *,
    sort_order: int,
) -> dict[str, Any]:
    # A field the profile leaves out takes the model's default, except the price,
    # the hours and enrollment, which follow the offer the variant belongs to.
    return {
        "description": "",
        "is_default": False,
        **variant_data,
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
        "accepts_enrollments": variant_data.get(
            "accepts_enrollments",
            offer_object.accepts_enrollments,
        ),
        "sort_order": sort_order,
    }


def upsert_course_variants(
    offer_object: SchoolCourseOffer,
    offer_data: dict[str, Any],
) -> list[dict[str, Any]]:
    variants_data = offer_data.get("variants") or [DEFAULT_COURSE_VARIANT]
    normalized_variants = [
        normalize_course_variant_data(offer_object, variant_data, sort_order=index)
        for index, variant_data in enumerate(variants_data)
    ]
    if not any(variant_data["is_default"] for variant_data in normalized_variants):
        normalized_variants[0]["is_default"] = True

    offer_object.variants.update(is_default=False)

    seen_ids = []
    for variant_data in normalized_variants:
        variant_object, _ = SchoolCourseVariant.objects.update_or_create(
            course_offer=offer_object,
            name=variant_data["name"],
            defaults={key: value for key, value in variant_data.items() if key != "name"},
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
                "is_default": True,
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
    has_on_site_variant = any(variant["theory_hours"] > 0 for variant in normalized_variants)

    options = []
    if has_on_site_variant:
        options.append(
            {
                "mode": CourseTheoryMode.ON_SITE,
                "name": CourseTheoryMode.ON_SITE.label,
                "description": "Zajęcia teoretyczne realizowane w sali szkoły jazdy.",
                "is_default": not has_online_variant,
            }
        )
    if has_online_variant or not options:
        options.append(
            {
                "mode": CourseTheoryMode.ONLINE,
                "name": CourseTheoryMode.ONLINE.label,
                "description": "Zajęcia teoretyczne realizowane zdalnie.",
                "is_default": True,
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
        {"sort_order": index, "is_default": False, **option_data}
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
            defaults={key: value for key, value in option_data.items() if key != "mode"},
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
                key: value
                for key, value in service_data.items()
                if key not in ("name", "categories")
            },
        )
        service_object.categories.set(
            categories[category_code] for category_code in service_data.get("categories", [])
        )
        seen_ids.append(service_object.id)

    if services_data:
        school.services.exclude(id__in=seen_ids).delete()
