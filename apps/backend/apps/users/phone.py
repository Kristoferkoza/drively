"""The rule for a stored phone number, the same whether the person or the school panel types it."""

from django.core.validators import RegexValidator

PHONE_MAX_LENGTH = 32
phone_validator = RegexValidator(
    regex=r"^\+?[0-9\s-]{7,}$",
    message="Podaj poprawny numer telefonu.",
)
