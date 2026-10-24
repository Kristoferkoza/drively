"""The shared query-parameter fields, pinned once instead of once per report."""

from datetime import date

import pytest
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from apps.common.query_serializers import (
    ClampedIntegerField,
    FlagField,
    LenientDateField,
    OptionalDateField,
    OptionalUUIDField,
    PagedQuerySerializer,
)


class _Query(PagedQuerySerializer):
    days = ClampedIntegerField(default=90, minimum=1, maximum=365)
    includeDone = FlagField()
    branch = OptionalUUIDField()
    dateFrom = OptionalDateField()
    startsBefore = LenientDateField()


def _read(params):
    query = _Query(data=params)
    query.is_valid(raise_exception=True)
    return query.validated_data


def test_a_window_is_clamped_rather_than_refused():
    assert _read({"days": "30"})["days"] == 30
    assert _read({})["days"] == 90
    assert _read({"days": "nonsens"})["days"] == 90
    assert _read({"days": "0"})["days"] == 1
    assert _read({"days": "-5"})["days"] == 1
    assert _read({"days": "99999"})["days"] == 365


def test_a_page_reads_like_every_other_page():
    assert (_read({})["limit"], _read({})["offset"]) == (10, 0)
    assert _read({"limit": "500", "offset": "-3"})["limit"] == 100
    assert _read({"limit": "500", "offset": "-3"})["offset"] == 0
    assert _read({"limit": "", "offset": "abc"})["limit"] == 10


def test_a_flag_is_on_for_one_and_true_only():
    assert _read({"includeDone": "1"})["includeDone"] is True
    assert _read({"includeDone": "true"})["includeDone"] is True
    assert _read({"includeDone": "yes"})["includeDone"] is False
    assert _read({})["includeDone"] is False


def test_an_empty_uuid_or_date_means_no_filter():
    assert _read({"branch": "", "dateFrom": ""}) == {
        **_read({}),
        "branch": None,
        "dateFrom": None,
    }
    assert _read({"dateFrom": "2026-03-01"})["dateFrom"] == date(2026, 3, 1)
    with pytest.raises(ValidationError):
        _read({"branch": "not-a-uuid"})
    with pytest.raises(ValidationError):
        _read({"dateFrom": "wczoraj"})


def test_a_list_overrides_only_the_page_size():
    class _Wide(PagedQuerySerializer):
        limit = ClampedIntegerField(default=50, minimum=1, maximum=100)

    query = _Wide(data={"limit": "0"})
    query.is_valid(raise_exception=True)
    assert query.validated_data == {"limit": 1, "offset": 0}
    assert isinstance(_Wide().fields["offset"], serializers.IntegerField)


def test_a_lenient_date_ignores_what_it_cannot_read():
    assert _read({"startsBefore": "kiedykolwiek"})["startsBefore"] is None
    assert _read({"startsBefore": "9999-12-31"})["startsBefore"] is None
    assert _read({"startsBefore": "1899-12-31"})["startsBefore"] is None
    assert _read({"startsBefore": "2026-03-01"})["startsBefore"] == date(2026, 3, 1)
