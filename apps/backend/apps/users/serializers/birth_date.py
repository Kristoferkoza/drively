from datetime import date

from django.utils import timezone
from rest_framework import serializers

MAX_BIRTH_AGE_YEARS = 120
FUTURE_BIRTH_DATE_MESSAGE = "Data urodzenia nie może być z przyszłości."
TOO_OLD_BIRTH_DATE_MESSAGE = f"Podaj datę urodzenia nie starszą niż {MAX_BIRTH_AGE_YEARS} lat."


def _subtract_years(value: date, years: int) -> date:
    try:
        return value.replace(year=value.year - years)
    except ValueError:
        # February 29 does not exist in non-leap years. In that case we treat
        # February 28 as the boundary, the way age anniversaries are normally counted.
        return value.replace(year=value.year - years, day=28)


def validate_birth_date(value: date | None) -> date | None:
    if value is None:
        return value

    today = timezone.localdate()
    oldest_allowed = _subtract_years(today, MAX_BIRTH_AGE_YEARS)

    if value > today:
        raise serializers.ValidationError(FUTURE_BIRTH_DATE_MESSAGE, code="birth_date_in_future")

    if value < oldest_allowed:
        raise serializers.ValidationError(TOO_OLD_BIRTH_DATE_MESSAGE, code="birth_date_too_old")

    return value
