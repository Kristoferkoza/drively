"""A plain edit over the daily practical cap leaves the same trace a correction does.

The cap (§ 11 ust. 1) governs planning, where `validate_daily_practice_limit`
refuses the lesson outright. Documentation is not planning: it records a drive
that already happened, so an entry that breaks the cap is written and the day it
lands on is written down beside it.

The correction path has done that for a while. The edit path had not, and it is
the easier road of the two: before the entry is signed, raising a drive from
three hours to four is one PATCH, with nobody to request it and nobody to
approve it, and the audit event said only which field names were touched.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import (
    ensure_lesson_completion_documentation,
    update_lesson_documentation,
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


def _complete(lesson, user):
    """Complete the lesson and leave the entry unsigned, which is the edit path."""
    lesson.complete(completed_by=user, completion_note="Jazda testowa.")
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=user
    )
    return official_entry


def _edit(*, membership, lesson, official_entry_data, updated_by):
    return update_lesson_documentation(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={"officialEntry": official_entry_data},
        updated_by=updated_by,
    )


def _update_metadata(lesson):
    event = (
        LessonDocumentationAuditLog.objects.filter(
            lesson=lesson,
            action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
        )
        .order_by("-id")
        .first()
    )
    assert event is not None
    return event.metadata


def _manager_for(school, email):
    manager = create_user(email)
    return manager, create_membership(manager, school, MANAGER_WORK_PERMISSIONS)


def test_raising_practice_units_over_the_cap_is_saved_and_recorded():
    """The introductory phase caps category B at two hours a day, and the seeded
    lesson already fills it, so 2.00 -> 3.00 breaks the day."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    official_entry = _complete(lesson, instructor_user)
    manager, membership = _manager_for(school, "edit-daily-limit-units@example.com")

    _edit(
        membership=membership,
        lesson=lesson,
        official_entry_data={"practiceUnits": Decimal("3.00")},
        updated_by=manager,
    )

    official_entry.refresh_from_db()
    assert official_entry.practice_units == Decimal("3.00")
    metadata = _update_metadata(lesson)
    assert metadata["fields"] == ["practiceUnits"]
    assert metadata["dailyLimitExceeded"] is True
    assert metadata["dailyLimitHours"] == "2 godziny"
    assert metadata["dailyDocumentedHours"] == "3 godziny"
    assert metadata["dailyLimitDate"] == str(timezone.localdate() - timedelta(days=1))


def test_an_edit_within_the_cap_reports_nothing():
    """The trace has to mean something, so a day that kept the cap stays quiet."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    # Past the introductory phase, so the day is under the three-hour cap.
    enrollment.practice_done = Decimal("20.00")
    enrollment.save(update_fields=["practice_done", "updated_at"])
    official_entry = _complete(lesson, instructor_user)
    manager, membership = _manager_for(school, "edit-daily-limit-quiet@example.com")

    _edit(
        membership=membership,
        lesson=lesson,
        official_entry_data={"practiceUnits": Decimal("3.00")},
        updated_by=manager,
    )

    official_entry.refresh_from_db()
    assert official_entry.practice_units == Decimal("3.00")
    assert "dailyLimitExceeded" not in _update_metadata(lesson)


def test_an_edit_of_an_unrelated_field_reports_nothing():
    """Only a write that can move a day over the cap is measured against it."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=_local_datetime(1, 9)
    )
    _complete(lesson, instructor_user)
    manager, membership = _manager_for(school, "edit-daily-limit-other@example.com")

    _edit(
        membership=membership,
        lesson=lesson,
        official_entry_data={"kilometers": 42},
        updated_by=manager,
    )

    metadata = _update_metadata(lesson)
    assert metadata["fields"] == ["kilometers"]
    assert "dailyLimitExceeded" not in metadata
