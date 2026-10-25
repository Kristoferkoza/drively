"""A real one-hour lesson in the repeated autumn hour: both ends share one tzinfo, so plain
comparison ignores `fold`. Both call sites go through `to_real_utc`, so the lesson is not
refused as ending first and its `practice_units` use the real duration.
"""

from datetime import datetime, time
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from apps.schools.models import DrivingLessonStatus, InstructorAvailabilitySlot
from apps.schools.services.lesson_mutations import create_school_driving_lesson
from tests.helpers.schools import get_next_october_fold

pytestmark = pytest.mark.django_db

# Europe/Warsaw clocks fall back from 03:00 CEST to 02:00 CET, so local 02:00-03:00 happens twice.
FOLD_DATE = get_next_october_fold()


def test_the_fold_date_is_ahead_and_repeats_the_hour():
    half_past_two = datetime.combine(FOLD_DATE, time(2, 30), tzinfo=timezone.get_current_timezone())

    assert timezone.localdate() < FOLD_DATE
    assert half_past_two.utcoffset() != half_past_two.replace(fold=1).utcoffset()


def _local(iso_utc):
    """Parse a UTC ISO string exactly as DrivingLessonWriteSerializer does."""
    return serializers.DateTimeField().to_internal_value(iso_utc)


@pytest.fixture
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
