from __future__ import annotations

from typing import Any


def instructor(
    name: str,
    rating: str,
    experience_years: int,
    categories: list[str],
) -> dict[str, Any]:
    return {
        "name": name,
        "rating": rating,
        "experience_years": experience_years,
        "categories": categories,
    }
