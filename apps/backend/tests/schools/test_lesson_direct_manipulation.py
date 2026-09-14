"""Tests for calendar direct-manipulation v1, lesson rescheduling behavior.

Covers:
- Confirmed (SCHEDULED) lesson rescheduled with requiresStudentConfirmation=True
  must produce a PROPOSED replacement (re-engages the student consent flow).
- Confirmed lesson rescheduled without the flag stays SCHEDULED.
- PROPOSED lesson rescheduled (with or without flag) stays PROPOSED.
- Shorter endsAt on reschedule recomputes practice_units downward.
- Reschedule within 24 h ahead + requiresStudentConfirmation=True is rejected.
"""

from datetime import datetime, time as dtime, timedelta
from unittest import mock

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError, ValidationError as DRFValidationError

from apps.schools.models import DrivingLessonStatus, InstructorAvailabilitySlot
from apps.schools.services.lesson_mutations import (
    create_school_driving_lesson,
    reschedule_school_driving_lesson,
)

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


def test_reschedule_confirmed_within_24h_rejected(staff_membership, scheduled_lesson):
    """requiresStudentConfirmation=True on a slot <24 h ahead must be rejected.

    Deterministic: we pick a fixed weekday slot at 14:00 (always within the
    08:00-18:00 instructor availability window) and mock ``timezone.now`` in
    ``apps.schools.services.lessons`` to be ~23 h before that slot.  Both the
    ``starts_at <= now`` guard and the 24-hour proposal window check in
    ``validate_lesson_proposal_start`` read ``now`` from that module, so the
    slot is reliably in the future yet inside the 24-hour window regardless of
    the wall-clock time the suite runs.
    """
    # A fixed weekday (Monday) at 14:00 local time, far in the future so the
    # exact calendar date never matters.
    target_date = timezone.localdate() + timedelta(days=30)
    while target_date.weekday() != 0:  # 0 == Monday
        target_date += timedelta(days=1)
    near_starts_at = timezone.make_aware(
        datetime.combine(target_date, dtime(14, 0)),
        timezone.get_current_timezone(),
    )
    near_ends_at = near_starts_at + timedelta(minutes=90)

    # Pretend "now" is 23 h before the slot: in the future (passes the
    # starts_at <= now guard) but inside the 24-hour proposal window.
    fake_now = near_starts_at - timedelta(hours=23)

    with mock.patch("apps.schools.services.lessons.timezone.now", return_value=fake_now):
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
    assert exc.value.get_codes()["availability"] == ["outside_instructor_availability"]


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
            starts_at,
            ends_at,
            extendAvailability=True,
            requiresStudentConfirmation=True,
        ),
        cancelled_by=staff_membership.user,
    )

    assert new_lesson.status == DrivingLessonStatus.PROPOSED


# ---------------------------------------------------------------------------
# extendAvailability remedy on lesson creation, not just reschedule (QA-WEB-001)
# ---------------------------------------------------------------------------


def _create_payload(enrollment, instructor_membership, vehicle, starts_at, ends_at, **extra):
    return {
        "enrollmentUuid": str(enrollment.uuid),
        "instructorUuid": str(instructor_membership.user.uuid),
        "vehicleUuid": str(vehicle.uuid),
        "category": "B",
        "startsAt": starts_at,
        "endsAt": ends_at,
        **extra,
    }


def test_create_outside_availability_raises_detectable_error(
    staff_membership, enrollment, vehicle, outside_availability_range
):
    starts_at, ends_at = outside_availability_range

    with pytest.raises(DRFValidationError) as exc:
        create_school_driving_lesson(
            membership=staff_membership,
            data=_create_payload(enrollment, staff_membership, vehicle, starts_at, ends_at),
        )

    assert "availability" in exc.value.detail
    assert exc.value.get_codes()["availability"] == ["outside_instructor_availability"]


def test_create_outside_availability_with_extend_flag_creates_slot(
    staff_membership, enrollment, vehicle, outside_availability_range
):
    starts_at, ends_at = outside_availability_range

    lesson = create_school_driving_lesson(
        membership=staff_membership,
        data=_create_payload(
            enrollment,
            staff_membership,
            vehicle,
            starts_at,
            ends_at,
            extendAvailability=True,
        ),
    )

    local_start = timezone.localtime(starts_at)
    assert InstructorAvailabilitySlot.objects.filter(
        school=staff_membership.school,
        instructor=staff_membership,
        date=local_start.date(),
        is_available=True,
    ).exists()
    assert lesson.starts_at == starts_at
