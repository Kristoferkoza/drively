"""QA-38: an approved record-book correction that pushes a calendar day over
the daily practical cap goes through and says so in the audit log.

The cap itself (§ 11 ust. 1) governs planning, where `validate_daily_practice_limit`
refuses the lesson outright. A correction documents a drive that already
happened, so the owner's ruling (2026-09-07) is that it is approved either way
and leaves a trace, rather than forcing the school to choose between an
uncorrected card and a false one.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    ensure_lesson_completion_documentation,
    request_lesson_entry_amendment,
)
from tests.helpers.schools import create_lesson_fixture, create_membership, create_user

pytestmark = pytest.mark.django_db


def _local_datetime(days_ago, hour, minute=0):
    """An aware moment in the project time zone, `days_ago` days back."""
    day = timezone.localdate() - timedelta(days=days_ago)
    return timezone.make_aware(
        timezone.datetime.combine(day, timezone.datetime.min.time()).replace(
            hour=hour, minute=minute
        )
    )


def _complete_and_sign(lesson, user):
    """Complete the lesson and freeze its entry, which corrections require."""
    lesson.complete(completed_by=user, completion_note="Jazda testowa.")
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=user
    )
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.instructor_signature_method = "SESSION_CONFIRMATION"
    official_entry.student_signed_at = lesson.ends_at
    official_entry.student_signature_method = "PAPER"
    official_entry.save(
        update_fields=[
            "instructor_signed_at",
            "instructor_signature_method",
            "student_signed_at",
            "student_signature_method",
            "updated_at",
        ]
    )
    return official_entry


def _approve(*, membership, lesson, field_name, new_value, resolved_by):
    amendment = request_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": field_name,
            "newValue": new_value,
            "reason": "Korekta po weryfikacji karty zajęć.",
        },
        requested_by=resolved_by,
    )
    return approve_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=resolved_by,
    )


def _approval_metadata(lesson):
    event = (
        LessonDocumentationAuditLog.objects.filter(
            lesson=lesson,
            action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
        )
        .order_by("-id")
        .first()
    )
    assert event is not None
    return event.metadata


def _manager_for(school, email):
    manager = create_user(email)
    return manager, create_membership(manager, school, MANAGER_WORK_PERMISSIONS)


def test_paper_hours_on_the_course_counter_keep_the_larger_cap():
    """A school joining mid-course imports its paper hours onto the counter and
    has no cards for them. Reading the phase off the cards alone would put the
    learner back under the introductory two-hour cap and stamp a breach on a
    day that kept the three-hour one."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    enrollment.practice_done = Decimal("20.00")
    enrollment.save(update_fields=["practice_done", "updated_at"])
    _complete_and_sign(lesson, instructor_user)
    manager, membership = _manager_for(school, "daily-limit-paper-manager@example.com")

    _approve(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="3.00",
        resolved_by=manager,
    )

    # Three hours documented against the three-hour cap the learner has been
    # under since their ninth hour of training: nothing to report.
    assert "dailyLimitExceeded" not in _approval_metadata(lesson)


def test_raising_practice_units_over_the_cap_is_approved_and_recorded():
    """The introductory phase caps category B at two hours a day, and the
    seeded lesson already fills it, so 2.00 -> 3.00 breaks the day."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    _complete_and_sign(lesson, instructor_user)
    manager, membership = _manager_for(school, "daily-limit-units-manager@example.com")

    _approve(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="3.00",
        resolved_by=manager,
    )

    lesson.official_entry.refresh_from_db()
    assert lesson.official_entry.practice_units == Decimal("3.00")
    metadata = _approval_metadata(lesson)
    assert metadata["dailyLimitExceeded"] is True
    assert metadata["dailyLimitHours"] == "2 godziny"
    assert metadata["dailyDocumentedHours"] == "3 godziny"
    assert metadata["dailyLimitDate"] == str(timezone.localdate() - timedelta(days=1))


def test_moving_the_start_onto_another_day_is_approved_and_recorded():
    """A night drive corrected backwards over midnight lands on the previous
    day, which already holds its own two hours."""
    _student, instructor_user, school, enrollment, instructor, night_lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 0, 30)
    )
    earlier_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=night_lesson.vehicle,
        category=night_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=_local_datetime(2, 10),
        ends_at=_local_datetime(2, 10) + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )
    _complete_and_sign(earlier_lesson, instructor_user)
    _complete_and_sign(night_lesson, instructor_user)
    manager, membership = _manager_for(school, "daily-limit-date-manager@example.com")

    _approve(
        membership=membership,
        lesson=night_lesson,
        field_name="startedAt",
        new_value=_local_datetime(2, 23).isoformat(),
        resolved_by=manager,
    )

    metadata = _approval_metadata(night_lesson)
    assert metadata["dailyLimitExceeded"] is True
    assert metadata["dailyDocumentedHours"] == "4 godziny"
    assert metadata["dailyLimitDate"] == str(timezone.localdate() - timedelta(days=2))


def test_a_correction_that_keeps_the_day_within_the_cap_records_nothing():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    _complete_and_sign(lesson, instructor_user)
    manager, membership = _manager_for(school, "daily-limit-clean-manager@example.com")

    _approve(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="1.50",
        resolved_by=manager,
    )

    metadata = _approval_metadata(lesson)
    assert "dailyLimitExceeded" not in metadata
    assert metadata["fieldName"] == "practiceUnits"


def test_a_cancelled_lessons_card_does_not_fill_the_day():
    """A status correction leaves the card standing on a lesson that is now a
    cancellation, and § 11 counts driving, so those hours are not the day's."""
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    _complete_and_sign(lesson, instructor_user)
    cancelled_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=_local_datetime(1, 14),
        ends_at=_local_datetime(1, 14) + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )
    _complete_and_sign(cancelled_lesson, instructor_user)
    manager, membership = _manager_for(school, "daily-limit-cancelled-manager@example.com")
    _approve(
        membership=membership,
        lesson=cancelled_lesson,
        field_name="status",
        new_value=DrivingLessonStatus.CANCELLED.value,
        resolved_by=manager,
    )

    _approve(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="1.75",
        resolved_by=manager,
    )

    # Two cards on the day. Counting both would make it 3.75 against a 2.00
    # cap; counting the driving alone makes it 1.75, so nothing to record.
    assert "dailyLimitExceeded" not in _approval_metadata(lesson)
