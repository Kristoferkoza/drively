from __future__ import annotations

from collections.abc import Iterable
import unicodedata

from apps.theory.importers.constants import VALID_LICENSE_CATEGORY_CODES


def normalize_text(value: object) -> str:
    return str(value or "").replace("\u00a0", " ").strip()


def normalize_key(value: object) -> str:
    text = normalize_text(value).casefold()
    text = unicodedata.normalize("NFKD", text)
    return "".join(char for char in text if not unicodedata.combining(char))


def split_license_categories(value: str) -> list[str]:
    seen_categories = []
    for category in normalize_text(value).split(","):
        code = category.strip().upper()
        if not code or code in seen_categories:
            continue
        seen_categories.append(code)
    return seen_categories


def validate_license_categories(categories: Iterable[str]) -> list[str]:
    normalized_categories = [category.upper() for category in categories]
    unsupported_categories = [
        category
        for category in normalized_categories
        if category not in VALID_LICENSE_CATEGORY_CODES
    ]
    if unsupported_categories:
        joined_categories = ", ".join(unsupported_categories)
        msg = f"Unsupported driving license categories: {joined_categories}."
        raise ValueError(msg)
    if not normalized_categories:
        msg = "Question has no driving license categories."
        raise ValueError(msg)
    return normalized_categories
