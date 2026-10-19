"""A correction that moves a drive to another day moves all of it: the date follows the
start in both directions, and the lesson record agrees with the entry.
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import LessonEntryAmendmentStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    ensure_lesson_completion_documentation,
    request_lesson_entry_amendment,
)
from tests.helpers.schools import create_lesson_fixture, create_membership, create_user

pytestmark = pytest.mark.django_db


def _complete_and_sign(lesson, user):
    """A correction is only offered on a frozen entry, so every test needs one."""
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


def _correct(*, membership, lesson, field_name, new_value, resolved_by):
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
    approve_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=resolved_by,
    )
    amendment.refresh_from_db()
    return amendment


def _manager_for(school, address):
    manager = create_user(address)
    return manager, create_membership(manager, school, MANAGER_WORK_PERMISSIONS)


def _place_just_after_midnight(lesson, official_entry):
    """Put the drive at 00:30 to 02:00: a correction cannot push the start past the end, so a
    drive moves to another day backwards across midnight, and 23:45 the day before is valid.
    """
    local_start = timezone.localtime(official_entry.started_at).replace(
        hour=0, minute=30, second=0, microsecond=0
    )
    started_at = local_start.astimezone(timezone.get_current_timezone())
    ended_at = started_at + timedelta(hours=1, minutes=30)

    official_entry.started_at = started_at
    official_entry.ended_at = ended_at
    official_entry.lesson_date = timezone.localtime(started_at).date()
    official_entry.save(update_fields=["started_at", "ended_at", "lesson_date", "updated_at"])
    lesson.starts_at = started_at
    lesson.ends_at = ended_at
    lesson.save(update_fields=["starts_at", "ends_at", "updated_at"])
    return started_at, ended_at


def test_correcting_the_start_moves_the_day_with_it():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    official_entry = _complete_and_sign(lesson, instructor_user)
    started_at, _ended_at = _place_just_after_midnight(lesson, official_entry)
    manager, membership = _manager_for(school, "amendment-day-start@example.com")

    # 00:30 back to 23:45, which is the day before.
    moved_start = started_at - timedelta(minutes=45)
    assert timezone.localtime(moved_start).date() != official_entry.lesson_date

    amendment = _correct(
        membership=membership,
        lesson=lesson,
        field_name="startedAt",
        new_value=moved_start.isoformat(),
        resolved_by=manager,
    )

    official_entry.refresh_from_db()
    lesson.refresh_from_db()
    assert amendment.status == LessonEntryAmendmentStatus.APPROVED
    assert official_entry.started_at == moved_start
    assert official_entry.lesson_date == timezone.localtime(moved_start).date()
    assert lesson.starts_at == official_entry.started_at
    assert lesson.ends_at == official_entry.ended_at


def test_correcting_the_day_carries_the_hours_onto_it():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    official_entry = _complete_and_sign(lesson, instructor_user)
    manager, membership = _manager_for(school, "amendment-day-date@example.com")

    was_started = timezone.localtime(official_entry.started_at)
    span = official_entry.ended_at - official_entry.started_at
    moved_day = official_entry.lesson_date + timedelta(days=2)

    amendment = _correct(
        membership=membership,
        lesson=lesson,
        field_name="lessonDate",
        new_value=moved_day.isoformat(),
        resolved_by=manager,
    )

    official_entry.refresh_from_db()
    lesson.refresh_from_db()
    started = timezone.localtime(official_entry.started_at)
    assert amendment.status == LessonEntryAmendmentStatus.APPROVED
    assert official_entry.lesson_date == moved_day
    assert started.date() == moved_day
    # The time of day the instructor wrote, and the span they recorded.
    assert started.time() == was_started.time()
    assert official_entry.ended_at - official_entry.started_at == span
    assert lesson.starts_at == official_entry.started_at
    assert lesson.ends_at == official_entry.ended_at


def test_the_entry_never_claims_two_days_at_once():
    """The defect in one assertion, against both corrections in turn."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    official_entry = _complete_and_sign(lesson, instructor_user)
    started_at, _ended_at = _place_just_after_midnight(lesson, official_entry)
    manager, membership = _manager_for(school, "amendment-day-both@example.com")

    _correct(
        membership=membership,
        lesson=lesson,
        field_name="startedAt",
        new_value=(started_at - timedelta(minutes=45)).isoformat(),
        resolved_by=manager,
    )
    official_entry.refresh_from_db()
    assert official_entry.lesson_date == timezone.localtime(official_entry.started_at).date()

    _correct(
        membership=membership,
        lesson=lesson,
        field_name="lessonDate",
        new_value=(official_entry.lesson_date - timedelta(days=1)).isoformat(),
        resolved_by=manager,
    )
    official_entry.refresh_from_db()
    assert official_entry.lesson_date == timezone.localtime(official_entry.started_at).date()


def test_a_start_without_an_offset_is_the_local_wall_clock():
    """The web form sends `2026-06-29 09:00` from its date and time pickers: Warsaw time."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    official_entry = _complete_and_sign(lesson, instructor_user)
    manager, membership = _manager_for(school, "amendment-day-local@example.com")

    moved_start = timezone.localtime(official_entry.started_at).replace(
        second=0, microsecond=0
    ) - timedelta(minutes=15)

    _correct(
        membership=membership,
        lesson=lesson,
        field_name="startedAt",
        new_value=moved_start.strftime("%Y-%m-%d %H:%M"),
        resolved_by=manager,
    )

    official_entry.refresh_from_db()
    assert official_entry.started_at == moved_start
