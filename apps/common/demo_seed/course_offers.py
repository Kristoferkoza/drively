from __future__ import annotations

from typing import Any

from apps.schools.models import CourseOfferVariantType


def course_extra(
    name: str,
    description: str,
    price: int,
    *,
    unit_label: str = "szt.",
    min_quantity: int = 1,
    max_quantity: int = 1,
    quantity_step: int = 1,
    discount_rules: list[dict[str, int]] | None = None,
) -> dict[str, Any]:
    return {
        "name": name,
        "description": description,
        "price": price,
        "unit_label": unit_label,
        "min_quantity": min_quantity,
        "max_quantity": max_quantity,
        "quantity_step": quantity_step,
        "discount_rules": discount_rules or [],
    }


COMMON_EXTRAS = [
    course_extra(
        "Dodatkowa godzina jazdy",
        "Jedna dodatkowa godzina praktyki z instruktorem.",
        190,
        unit_label="godz.",
        max_quantity=50,
        discount_rules=[{"minQuantity": 5, "unitPrice": 180}],
    ),
    course_extra(
        "Pakiet egzaminacyjny",
        "Powtórka manewrów i przejazd po trasach WORD.",
        450,
    ),
    course_extra(
        "Materiały online premium",
        "Dostęp do testów, fiszek i nagrań z wykładów przez 90 dni.",
        129,
    ),
    course_extra(
        "Konsultacja instruktorska",
        "Indywidualne omówienie planu kursu i najczęstszych błędów.",
        160,
    ),
]

CAR_EXTRAS = [
    course_extra(
        "Jazdy po zmroku",
        "Pakiet trzech jazd wieczornych w ruchu miejskim.",
        520,
    ),
    course_extra(
        "Jazdy po trasach ekspresowych",
        "Dodatkowa jazda poza miastem i na trasach szybkiego ruchu.",
        360,
    ),
    course_extra(
        "Automat zamiast manuala",
        "Realizacja części jazd pojazdem z automatyczną skrzynią biegów.",
        300,
    ),
]

MOTORCYCLE_EXTRAS = [
    course_extra(
        "Plac manewrowy premium",
        "Dodatkowa sesja manewrów z instruktorem motocyklowym.",
        280,
    ),
    course_extra(
        "Kask i interkom na kurs",
        "Wypożyczenie kasku z interkomem na cały kurs.",
        180,
    ),
    course_extra(
        "Jazda defensywna motocyklem",
        "Ćwiczenia hamowania awaryjnego i obserwacji ruchu.",
        420,
    ),
]

PROFESSIONAL_EXTRAS = [
    course_extra(
        "Jazda z ładunkiem",
        "Dodatkowe ćwiczenia z masą i gabarytami pojazdu.",
        720,
    ),
    course_extra(
        "Przygotowanie do kwalifikacji",
        "Konsultacja organizacyjna przed kwalifikacją zawodową.",
        390,
    ),
    course_extra(
        "Manewry na placu zawodowym",
        "Dodatkowy blok placu dla pojazdów ciężkich lub autobusów.",
        640,
    ),
]

TRAM_EXTRAS = [
    course_extra(
        "Symulator tramwaju",
        "Dodatkowa sesja na symulatorze sytuacji awaryjnych.",
        540,
    ),
    course_extra(
        "Praktyka na pętli",
        "Dodatkowy blok manewrów i procedur na pętli tramwajowej.",
        620,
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


def offer(
    category: str,
    name: str,
    base_price: int,
    *,
    theory_hours: int = 30,
    practice_hours: int = 30,
    installments_available: bool = True,
    variants: list[dict[str, Any]] | None = None,
    extras: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return {
        "category": category,
        "name": name,
        "base_price": base_price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "installments_available": installments_available,
        "variants": variants,
        "extras": extras,
    }
