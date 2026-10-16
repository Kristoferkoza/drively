"""The rule for a person's first and last name, the same whether the person or the school panel types it."""

import unicodedata

from django.core.exceptions import ValidationError


def name_validator(value: str) -> None:
    # A control or format character is invisible, and U+202E reverses every list the name is shown in.
    if any(unicodedata.category(char) in ("Cc", "Cf") for char in value):
        raise ValidationError(
            "Usuń z tego pola niewidoczne znaki sterujące.", code="control_character"
        )
