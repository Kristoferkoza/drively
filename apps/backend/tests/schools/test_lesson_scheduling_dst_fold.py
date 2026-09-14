"""QA-WEB-003: a genuine one-hour lesson across the autumn DST fold.

`TIME_ZONE = "Europe/Warsaw"` repeats the 02:00-03:00 wall-clock hour on the
last Sunday of October. `DrivingLessonWriteSerializer` converts `startsAt`
and `endsAt` to that zone, so both endpoints of a lesson booked in that hour
share one `tzinfo` instance. Per the stdlib datetime docs, comparing or
subtracting two aware datetimes with the *same* tzinfo attribute ignores that
attribute entirely, PEP 495's `fold` included, so the pair silently compares
and subtracts as naive wall-clock values.

Two symptoms followed: a real 60-minute lesson landing on the repeated hour
was rejected as "endsAt before startsAt", and a lesson that WAS accepted
could get its `practice_units` computed from the wall-clock gap instead of
the real one. Both call sites now route through `apps.common.aware_datetimes
.to_real_utc` before comparing or subtracting.
"""

from datetime import date, time
from decimal import Decimal

import pytest
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from apps.schools.models import DrivingLessonStatus, InstructorAvailabilitySlot
from apps.schools.services.lesson_mutations import create_school_driving_lesson

pytestmark = pytest.mark.django_db

# The last Sunday of October 2026: Europe/Warsaw clocks fall back from
# 03:00 CEST to 02:00 CET, so local 02:00-03:00 happens twice.
FOLD_DATE = date(2026, 10, 25)


def _local(iso_utc):
    """Parse a UTC ISO string exactly as DrivingLessonWriteSerializer does."""
    return serializers.DateTimeField().to_internal_value(iso_utc)


@pytest.fixture()
def fold_night_availability(staff_membership):
    """A wide one-off availability window covering both fold occurrences."""
    return InstructorAvailabilitySlot.objects.create(
        school=staff_membership.school,
        instructor=staff_membership,
        date=FOLD_DATE,
        starts_at=time(2, 0),
        ends_at=time(4, 0),
        is_available=True,
    )


def test_a_real_hour_long_lesson_across_the_fold_is_accepted(
    staff_membership, enrollment, vehicle, fold_night_availability
):
    # 00:00Z -> 01:00Z is a genuine, real 60-minute range that lands on the
    # repeated Europe/Warsaw wall-clock hour (F5 in the QA finding).
    starts_at = _local(f"{FOLD_DATE}T00:00:00Z")
    ends_at = _local(f"{FOLD_DATE}T01:00:00Z")

    lesson = create_school_driving_lesson(
        membership=staff_membership,
        data={
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(staff_membership.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at,
            "endsAt": ends_at,
        },
    )

    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert lesson.starts_at == starts_at
    assert lesson.ends_at == ends_at
    # The real gap is 60 minutes: 1.00 practice unit, not the 2.00 a
    # wall-clock-naive subtraction of "02:30" to "02:30" (or worse) would
    # have produced.
    assert lesson.practice_units == Decimal("1.00")


def test_a_reversed_range_across_the_fold_is_still_rejected(
    staff_membership, enrollment, vehicle, fold_night_availability
):
    # Genuinely backwards (ends before starts), even accounting for the fold:
    # this must keep failing so the fix doesn't just always accept the pair.
    starts_at = _local(f"{FOLD_DATE}T01:00:00Z")
    ends_at = _local(f"{FOLD_DATE}T00:00:00Z")

    with pytest.raises(ValidationError) as exc_info:
        create_school_driving_lesson(
            membership=staff_membership,
            data={
                "enrollmentUuid": str(enrollment.uuid),
                "instructorUuid": str(staff_membership.user.uuid),
                "vehicleUuid": str(vehicle.uuid),
                "category": "B",
                "startsAt": starts_at,
                "endsAt": ends_at,
            },
        )

    assert exc_info.value.get_codes() == ["end_before_start"]
