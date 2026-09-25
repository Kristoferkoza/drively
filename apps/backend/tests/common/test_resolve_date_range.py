from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.query_serializers import resolve_date_range

TOO_LONG = "Zakres kalendarza może obejmować maksymalnie 31 dni."


def test_defaults_to_two_weeks_from_today():
    attrs = resolve_date_range({}, too_long_message=TOO_LONG)

    assert attrs["dateFrom"] == timezone.localdate()
    assert attrs["dateTo"] == timezone.localdate() + timedelta(days=13)


def test_accepts_31_days_and_refuses_32_with_the_callers_message():
    start = date(2026, 10, 1)
    assert resolve_date_range(
        {"dateFrom": start, "dateTo": start + timedelta(days=30)}, too_long_message=TOO_LONG
    )["dateTo"] == start + timedelta(days=30)

    with pytest.raises(ValidationError) as refused:
        resolve_date_range(
            {"dateFrom": start, "dateTo": start + timedelta(days=31)}, too_long_message=TOO_LONG
        )
    assert refused.value.detail["dateTo"] == TOO_LONG


def test_refuses_an_end_before_the_start():
    with pytest.raises(ValidationError) as refused:
        resolve_date_range(
            {"dateFrom": date(2026, 10, 5), "dateTo": date(2026, 10, 4)}, too_long_message=TOO_LONG
        )
    assert refused.value.get_codes() == {"dateTo": "date_to_before_date_from"}
