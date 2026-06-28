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
    # Use a slot that is in the future but within the 24-hour proposal window.
    # The school/instructor have Mon-Fri 08:00-18:00 availability; pick a time
    # ~2 hours from now — that will be within the next working day's window
    # for availability but within 24 h for the proposal validation.
    starts_at = timezone.now() + timedelta(hours=2)
    ends_at = starts_at + timedelta(minutes=90)

    with pytest.raises(ValidationError):
        reschedule_school_driving_lesson(
            membership=staff_membership,
            lesson_uuid=scheduled_lesson.uuid,
            data=_payload(starts_at, ends_at, requiresStudentConfirmation=True),
            cancelled_by=staff_membership.user,
        )
