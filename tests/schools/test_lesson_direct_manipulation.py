"""Tests for calendar direct-manipulation v1 — lesson rescheduling behavior.

Covers:
- Confirmed (SCHEDULED) lesson rescheduled with requiresStudentConfirmation=True
  must produce a PROPOSED replacement (re-engages the student consent flow).
- Confirmed lesson rescheduled without the flag stays SCHEDULED.
- PROPOSED lesson rescheduled (with or without flag) stays PROPOSED.
- Shorter endsAt on reschedule recomputes practice_units downward.
- Reschedule within 24 h ahead + requiresStudentConfirmation=True is rejected.
"""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import DrivingLessonStatus
from apps.schools.services.lesson_mutations import reschedule_school_driving_lesson

pytestmark = pytest.mark.django_db


def _payload(starts_at, ends_at, **extra):
    return {"startsAt": starts_at, "endsAt": ends_at, **extra}


# ---------------------------------------------------------------------------
# Core consent-flag tests (from the brief)
# ---------------------------------------------------------------------------


def test_reschedule_confirmed_lesson_with_consent_flag_creates_proposal(
    staff_membership, scheduled_lesson, future_available_range
):
    # future_available_range: (starts_at, ends_at) inside instructor availability, >24h ahead
    starts_at, ends_at = future_available_range

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=scheduled_lesson.uuid,
        data=_payload(starts_at, ends_at, requiresStudentConfirmation=True),
        cancelled_by=staff_membership.user,
    )

    scheduled_lesson.refresh_from_db()
    assert scheduled_lesson.status == DrivingLessonStatus.CANCELLED
    assert new_lesson.status == DrivingLessonStatus.PROPOSED
    assert new_lesson.rescheduled_from_id == scheduled_lesson.id


def test_reschedule_confirmed_lesson_without_flag_stays_scheduled(
    staff_membership, scheduled_lesson, future_available_range
):
    starts_at, ends_at = future_available_range

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=scheduled_lesson.uuid,
        data=_payload(starts_at, ends_at),
        cancelled_by=staff_membership.user,
    )

    assert new_lesson.status == DrivingLessonStatus.SCHEDULED


def test_reschedule_proposed_lesson_stays_proposed(
    staff_membership, proposed_lesson, future_available_range
):
    starts_at, ends_at = future_available_range

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=proposed_lesson.uuid,
        data=_payload(starts_at, ends_at),
        cancelled_by=staff_membership.user,
    )

    assert new_lesson.status == DrivingLessonStatus.PROPOSED


# ---------------------------------------------------------------------------
# Extra tests from the self-review checklist
# ---------------------------------------------------------------------------


def test_resize_recomputes_practice_units(
    staff_membership, scheduled_lesson, future_available_range
):
    """Rescheduling with a shorter duration decreases practice_units."""
    starts_at, _ = future_available_range
    # Original fixture is 90 min (practice_units=2.00 h via service calculation,
    # but the fixture sets it to 2 directly).  Use a 45-min window instead.
    shorter_ends_at = starts_at + timedelta(minutes=45)

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=scheduled_lesson.uuid,
        data=_payload(starts_at, shorter_ends_at),
        cancelled_by=staff_membership.user,
    )

    # resolve_scheduled_lesson_payload calculates practice_units from the time
    # range: 45 min = 0.75 h, which is less than the original 2 units.
    assert new_lesson.practice_units < scheduled_lesson.practice_units


def test_reschedule_confirmed_within_24h_rejected(
    staff_membership, scheduled_lesson
):
    """requiresStudentConfirmation=True on a slot <24 h ahead must be rejected."""
    from datetime import datetime, time as dtime

    # Use a time today at 14:00 (peak working hour, well within the 08:00-18:00
    # availability window) but shifted to be within 24 h.  If 14:00 today is
    # already past, add 1 day but still keep it on a weekday.
    now = timezone.now()
    local_now = timezone.localtime(now)
    candidate = timezone.make_aware(
        datetime.combine(local_now.date(), dtime(14, 0)),
        timezone.get_current_timezone(),
    )
    # If 14:00 today is in the past, advance to tomorrow; keep it a weekday.
    while candidate <= now:
        candidate += timedelta(days=1)
        while timezone.localtime(candidate).weekday() >= 5:
            candidate += timedelta(days=1)

    # candidate is now a weekday at 14:00, within 08:00-18:00, and in the
    # future.  Ensure it is strictly within the 24-hour proposal window.
    if candidate > now + timedelta(hours=24):
        pytest.skip("Cannot construct a <24 h slot within availability — skipping")

    near_starts_at = candidate
    near_ends_at = near_starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError) as exc:
        reschedule_school_driving_lesson(
            membership=staff_membership,
            lesson_uuid=scheduled_lesson.uuid,
            data=_payload(near_starts_at, near_ends_at, requiresStudentConfirmation=True),
            cancelled_by=staff_membership.user,
        )

    # Confirm the rejection is due to the 24-hour window, not availability
    assert "24 godzin" in str(exc.value.detail)


def test_reschedule_proposed_lesson_with_consent_flag_stays_proposed(
    staff_membership, proposed_lesson, future_available_range
):
    """Rescheduling a PROPOSED lesson with requiresStudentConfirmation=True
    keeps the replacement PROPOSED (the flag only promotes SCHEDULED → PROPOSED).
    """
    starts_at, ends_at = future_available_range

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=proposed_lesson.uuid,
        data=_payload(starts_at, ends_at, requiresStudentConfirmation=True),
        cancelled_by=staff_membership.user,
    )

    assert new_lesson.status == DrivingLessonStatus.PROPOSED


# ---------------------------------------------------------------------------
# extendAvailability remedy + detectable instructor-availability error (Task 2)
# ---------------------------------------------------------------------------

from rest_framework.exceptions import ValidationError as DRFValidationError  # noqa: E402

from apps.schools.models import InstructorAvailabilitySlot  # noqa: E402


def test_reschedule_outside_availability_raises_detectable_error(
    staff_membership, scheduled_lesson, outside_availability_range
):
    starts_at, ends_at = outside_availability_range

    with pytest.raises(DRFValidationError) as exc:
        reschedule_school_driving_lesson(
            membership=staff_membership,
            lesson_uuid=scheduled_lesson.uuid,
            data=_payload(starts_at, ends_at),
            cancelled_by=staff_membership.user,
        )

    assert "availability" in exc.value.detail
    assert exc.value.detail["availability"][0] == "outside_instructor_availability"


def test_reschedule_outside_availability_with_extend_flag_creates_slot(
    staff_membership, scheduled_lesson, outside_availability_range
):
    starts_at, ends_at = outside_availability_range
    instructor = scheduled_lesson.instructor

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=scheduled_lesson.uuid,
        data=_payload(starts_at, ends_at, extendAvailability=True),
        cancelled_by=staff_membership.user,
    )

    local_start = timezone.localtime(starts_at)
    assert InstructorAvailabilitySlot.objects.filter(
        school=staff_membership.school,
        instructor=instructor,
        date=local_start.date(),
        is_available=True,
    ).exists()
    assert new_lesson.starts_at == starts_at


def test_reschedule_outside_availability_extend_and_confirm_combine(
    staff_membership, scheduled_lesson, outside_availability_range
):
    starts_at, ends_at = outside_availability_range

    new_lesson = reschedule_school_driving_lesson(
        membership=staff_membership,
        lesson_uuid=scheduled_lesson.uuid,
        data=_payload(
            starts_at, ends_at,
            extendAvailability=True,
            requiresStudentConfirmation=True,
        ),
        cancelled_by=staff_membership.user,
    )

    assert new_lesson.status == DrivingLessonStatus.PROPOSED
