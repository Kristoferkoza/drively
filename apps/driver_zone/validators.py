import re
from urllib.parse import urlparse

from rest_framework import serializers

from apps.driver_zone.constants import (
    DRIVER_ZONE_BLOCKED_LINK_DOMAINS,
    DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES,
    DRIVER_ZONE_MAX_INLINE_LINKS,
)

INLINE_URL_PATTERN = re.compile(r"https?://[^\s<>()]+", re.IGNORECASE)


TextFieldRule = tuple[str, str, str]


def get_url_domain(value: str) -> str:
    parsed = urlparse(value.strip())
    return parsed.netloc.lower().removeprefix("www.")


def has_blocked_domain(value: str) -> bool:
    domain = get_url_domain(value)
    if not domain:
        return False

    return any(
        domain == blocked_domain or domain.endswith(f".{blocked_domain}")
        for blocked_domain in DRIVER_ZONE_BLOCKED_LINK_DOMAINS
    )


def get_inline_urls(value: str) -> list[str]:
    return [url.rstrip(".,;:!?)]}") for url in INLINE_URL_PATTERN.findall(value)]


def normalize_text(value: str) -> str:
    return " ".join(value.casefold().split())


def validate_blocked_submission_phrases(*, text_fields: list[TextFieldRule]):
    for field_name, label, value in text_fields:
        normalized_value = normalize_text(value)
        for phrase in DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES:
            if phrase in normalized_value:
                raise serializers.ValidationError(
                    {
                        field_name: [
                            f"Pole {label} zawiera obietnicę lub sformułowanie, "
                            "którego nie można publikować w Strefie kierowcy."
                        ]
                    }
                )


def validate_inline_link_count(*, text_fields: list[TextFieldRule]):
    inline_link_count = sum(
        len(get_inline_urls(value)) for _, _, value in text_fields if value
    )
    if inline_link_count <= DRIVER_ZONE_MAX_INLINE_LINKS:
        return

    raise serializers.ValidationError(
        {
            "nonFieldErrors": [
                "Zgłoszenie może zawierać maksymalnie "
                f"{DRIVER_ZONE_MAX_INLINE_LINKS} linki w opisach. "
                "Najważniejsze adresy podaj w dedykowanych polach formularza."
            ]
        }
    )


def validate_blocked_inline_links(*, text_fields: list[TextFieldRule]):
    for field_name, label, value in text_fields:
        if not value:
            continue

        if any(has_blocked_domain(url) for url in get_inline_urls(value)):
            raise serializers.ValidationError(
                {
                    field_name: [
                        f"Pole {label} zawiera link ze skracacza URL. "
                        "Podaj pełny, docelowy adres strony."
                    ]
                }
            )


def validate_blocked_structured_links(*, url_fields: list[TextFieldRule]):
    for field_name, label, value in url_fields:
        if value and has_blocked_domain(value):
            raise serializers.ValidationError(
                {
                    field_name: [
                        f"Pole {label} nie może prowadzić przez skracacz URL. "
                        "Podaj pełny, docelowy adres strony."
                    ]
                }
            )


def validate_driver_zone_submission_policy(
    *,
    text_fields: list[TextFieldRule],
    url_fields: list[TextFieldRule],
):
    validate_inline_link_count(text_fields=text_fields)
    validate_blocked_inline_links(text_fields=text_fields)
    validate_blocked_structured_links(url_fields=url_fields)
    validate_blocked_submission_phrases(text_fields=text_fields)
