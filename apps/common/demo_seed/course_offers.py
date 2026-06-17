from __future__ import annotations

from typing import Any

from apps.schools.models import CourseOfferVariantType, CourseTheoryMode


def theory_option(
    mode: CourseTheoryMode | str,
    name: str,
    *,
    description: str = "",
    price_delta: int = 0,
    sort_order: int = 0,
    is_default: bool = False,
    is_active: bool = True,
) -> dict[str, Any]:
    return {
        "mode": mode.value if hasattr(mode, "value") else str(mode),
        "name": name,
        "description": description,
        "price_delta": price_delta,
        "sort_order": sort_order,
        "is_default": is_default,
        "is_active": is_active,
    }


def course_variant(
    variant_type: CourseOfferVariantType | str,
    name: str,
    price: int,
    *,
    description: str = "",
    theory_hours: int | None = None,
    practice_hours: int | None = None,
    sort_order: int = 0,
    is_default: bool = False,
    is_active: bool = True,
    accepts_enrollments: bool = True,
) -> dict[str, Any]:
    return {
        "variant_type": variant_type.value if hasattr(variant_type, "value") else str(variant_type),
        "name": name,
        "description": description,
        "price": price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "sort_order": sort_order,
        "is_default": is_default,
        "is_active": is_active,
        "accepts_enrollments": accepts_enrollments,
    }


def offer(
    category: str,
    name: str,
    base_price: int,
    *,
    theory_hours: int = 30,
    practice_hours: int = 30,
    installments_available: bool = True,
    variants: list[dict[str, Any]] | None = None,
    theory_options: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return {
        "category": category,
        "name": name,
        "base_price": base_price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "installments_available": installments_available,
        "variants": variants,
        "theory_options": theory_options,
    }
