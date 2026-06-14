from __future__ import annotations

from typing import Any

from apps.schools.models import CourseOfferVariantType

COMMON_EXTRAS = [
    {
        "name": "Dodatkowa godzina jazdy",
        "description": "Jedna dodatkowa godzina praktyki z instruktorem.",
        "price": 190,
    },
    {
        "name": "Pakiet egzaminacyjny",
        "description": "Powtórka manewrów i przejazd po trasach WORD.",
        "price": 450,
    },
    {
        "name": "Materiały online premium",
        "description": "Dostęp do testów, fiszek i nagrań z wykładów przez 90 dni.",
        "price": 129,
    },
    {
        "name": "Konsultacja instruktorska",
        "description": "Indywidualne omówienie planu kursu i najczęstszych błędów.",
        "price": 160,
    },
]

CAR_EXTRAS = [
    {
        "name": "Jazdy po zmroku",
        "description": "Pakiet trzech jazd wieczornych w ruchu miejskim.",
        "price": 520,
    },
    {
        "name": "Jazdy po trasach ekspresowych",
        "description": "Dodatkowa jazda poza miastem i na trasach szybkiego ruchu.",
        "price": 360,
    },
    {
        "name": "Automat zamiast manuala",
        "description": "Realizacja części jazd pojazdem z automatyczną skrzynią biegów.",
        "price": 300,
    },
]

MOTORCYCLE_EXTRAS = [
    {
        "name": "Plac manewrowy premium",
        "description": "Dodatkowa sesja manewrów z instruktorem motocyklowym.",
        "price": 280,
    },
    {
        "name": "Kask i interkom na kurs",
        "description": "Wypożyczenie kasku z interkomem na cały kurs.",
        "price": 180,
    },
    {
        "name": "Jazda defensywna motocyklem",
        "description": "Ćwiczenia hamowania awaryjnego i obserwacji ruchu.",
        "price": 420,
    },
]

PROFESSIONAL_EXTRAS = [
    {
        "name": "Jazda z ładunkiem",
        "description": "Dodatkowe ćwiczenia z masą i gabarytami pojazdu.",
        "price": 720,
    },
    {
        "name": "Przygotowanie do kwalifikacji",
        "description": "Konsultacja organizacyjna przed kwalifikacją zawodową.",
        "price": 390,
    },
    {
        "name": "Manewry na placu zawodowym",
        "description": "Dodatkowy blok placu dla pojazdów ciężkich lub autobusów.",
        "price": 640,
    },
]

TRAM_EXTRAS = [
    {
        "name": "Symulator tramwaju",
        "description": "Dodatkowa sesja na symulatorze sytuacji awaryjnych.",
        "price": 540,
    },
    {
        "name": "Praktyka na pętli",
        "description": "Dodatkowy blok manewrów i procedur na pętli tramwajowej.",
        "price": 620,
    },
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
) -> dict[str, Any]:
    return {
        "category": category,
        "name": name,
        "base_price": base_price,
        "theory_hours": theory_hours,
        "practice_hours": practice_hours,
        "installments_available": installments_available,
        "variants": variants,
    }
