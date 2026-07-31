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


def standard_theory_options(
    *,
    on_site_description: str = "Teoria realizowana stacjonarnie w sali szkoły jazdy.",
    online_description: str = "Teoria realizowana online.",
    online_price_delta: int = 0,
) -> list[dict[str, Any]]:
    return [
        theory_option(
            CourseTheoryMode.ON_SITE,
            CourseTheoryMode.ON_SITE.label,
            description=on_site_description,
            sort_order=0,
            is_default=True,
        ),
        theory_option(
            CourseTheoryMode.ONLINE,
            CourseTheoryMode.ONLINE.label,
            description=online_description,
            price_delta=online_price_delta,
            sort_order=1,
        ),
    ]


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


def scope(item: str, is_included: bool, note: str = "") -> dict[str, Any]:
    """One answered question about what the price covers (L26-SUPPLY-03)."""
    return {"item": item, "is_included": is_included, "note": note}


def standard_scope() -> list[dict[str, Any]]:
    """A typical Polish OSK answer set, for the offers the seed marks verified.

    The state exam fee is excluded and the internal one included, because that is
    the common shape - a seed that answered everything "yes" would make the scope
    look like decoration rather than a differentiator.
    """
    return [
        scope("INTERNAL_EXAM", True),
        scope("LEARNING_MATERIALS", True),
        scope("MEDICAL_EXAM", False, "Do wykonania u lekarza uprawnionego."),
        scope("STATE_EXAM_FEE", False),
    ]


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
    supports_online_theory: bool = False,
    # L26-SUPPLY-03. Left off by default on purpose: an offer nobody described is
    # the normal state of a new listing, and the demo has to contain it.
    verified: bool = False,
    price_source: str = "",
    next_course_start: str | None = None,
    # L26-MKT-04. None by default, and that is the honest default: most schools
    # never state a seat limit, and the demo has to contain that state too.
    seat_capacity: int | None = None,
    scope_items: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    if theory_options is None and supports_online_theory:
        theory_options = standard_theory_options()

    return {
        "category": category,
        "name": name,
        "base_price": base_price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "installments_available": installments_available,
        "variants": variants,
        "theory_options": theory_options,
        "verified": verified,
        "price_source": price_source,
        "next_course_start": next_course_start,
        "seat_capacity": seat_capacity,
        "scope": scope_items or [],
    }
