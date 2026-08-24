import pytest
from rest_framework import serializers

from apps.common.aware_datetimes import to_real_utc

pytestmark = pytest.mark.django_db


def _local(iso_utc):
    """Parse a UTC ISO string the same way DRF's DateTimeField does.

    This converts to `settings.TIME_ZONE` (Europe/Warsaw), exactly what
    `DrivingLessonWriteSerializer` does for `startsAt`/`endsAt`.
    """
    return serializers.DateTimeField().to_internal_value(iso_utc)


def test_the_fold_bug_this_helper_exists_to_defeat():
    """QA-WEB-003 repro: two instants a real hour apart, during the autumn
    DST fold, share one wall-clock label and one tzinfo instance.

    Per the datetime docs, "if both are aware and have the same tzinfo
    attribute, the common tzinfo attribute is ignored" for comparison and
    subtraction, so PEP 495's `fold` is silently dropped and the pair
    compares as equal or reversed.
    """
    earlier = _local("2026-10-25T00:00:00Z")
    later = _local("2026-10-25T01:00:00Z")

    assert earlier.tzinfo is later.tzinfo
    assert earlier.time() == later.time() == later.replace(fold=0).time()
    # The bug: naive comparison says `later` is not after `earlier`.
    assert not (later > earlier)


def test_to_real_utc_restores_the_real_order():
    earlier = _local("2026-10-25T00:00:00Z")
    later = _local("2026-10-25T01:00:00Z")

    assert to_real_utc(later) > to_real_utc(earlier)


def test_to_real_utc_is_a_no_op_away_from_a_fold():
    earlier = _local("2026-06-01T10:00:00Z")
    later = _local("2026-06-01T11:00:00Z")

    assert to_real_utc(later) > to_real_utc(earlier)
    assert later > earlier
