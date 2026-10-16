"""The rule for a Polish postal code, the same for a school's address and each of its branches."""

from django.core.validators import RegexValidator

postal_code_validator = RegexValidator(
    regex=r"^[0-9]{2}-[0-9]{3}$",
    message="Podaj kod pocztowy w formacie 00-000.",
    code="invalid_postal_code",
)
