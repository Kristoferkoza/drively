"""Corrections that move a drive's hours keep the course counter equal to the cards, in
whichever order a units, an hours and a status correction are approved.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from rest_framework.exceptions import ValidationError

from apps.schools.models import DrivingLesson, DrivingLessonStatus, LessonOfficialEntry
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    request_lesson_entry_amendment,
)
from apps.schools.services.lesson_documentation.completeness import (
    evaluate_enrollment_documentation_completeness,
)
from tests.helpers.schools import create_lesson_fixture, create_membership, create_user
from tests.schools.lessons.test_lesson_entry_amendment_practice_units import _complete_and_sign

pytestmark = pytest.mark.django_db


def _signed_lesson(email):
    """A completed drive with a frozen entry: 2.00 units over 90 minutes, the counter at 7.00."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    official_entry = _complete_and_sign(lesson, instructor_user)
    manager = create_user(email)
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    return lesson, official_entry, enrollment, manager, membership


def _request(*, membership, lesson, field_name, new_value, requested_by):
    return request_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": field_name, "newValue": new_value, "reason": "Korekta karty."},
        requested_by=requested_by,
    )


def _approve(*, membership, lesson, amendment, resolved_by):
    return approve_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=resolved_by,
    )


def _hour_long_value(field_name, official_entry):
    if field_name == "startedAt":
        return (official_entry.ended_at - timedelta(minutes=60)).isoformat()
    return (official_entry.started_at + timedelta(minutes=60)).isoformat()


@pytest.mark.parametrize("field_name", ["startedAt", "endedAt"])
def test_an_approved_hours_correction_moves_the_units_and_the_course_counter(field_name):
    lesson, official_entry, enrollment, manager, membership = _signed_lesson(
        f"order-hours-{field_name}@example.com"
    )
    amendment = _request(
        membership=membership,
        lesson=lesson,
        field_name=field_name,
        new_value=_hour_long_value(field_name, official_entry),
        requested_by=manager,
    )

    _approve(membership=membership, lesson=lesson, amendment=amendment, resolved_by=manager)

    official_entry.refresh_from_db()
    enrollment.refresh_from_db()
    amendment.refresh_from_db()
    assert official_entry.duration_minutes == 60
    assert official_entry.practice_units == Decimal("1.00")
    assert enrollment.practice_done == Decimal("6.00")
    assert amendment.practice_done_synced_at is not None
    completeness = evaluate_enrollment_documentation_completeness(
        enrollment=enrollment, entries=[official_entry]
    )
    assert "INCONSISTENT_PRACTICE_UNITS" not in {issue.code for issue in completeness.issues}


@pytest.mark.parametrize(
    ("field_name", "new_value", "corrected_counter"),
    [("practiceUnits", "5.00", Decimal("10.00")), ("endedAt", None, Decimal("6.00"))],
)
def test_a_status_correction_after_a_units_move_hands_back_what_the_entry_holds(
    field_name, new_value, corrected_counter
):
    lesson, official_entry, enrollment, manager, membership = _signed_lesson(
        f"order-units-first-{field_name}@example.com"
    )
    units = _request(
        membership=membership,
        lesson=lesson,
        field_name=field_name,
        new_value=new_value or _hour_long_value(field_name, official_entry),
        requested_by=manager,
    )
    _approve(membership=membership, lesson=lesson, amendment=units, resolved_by=manager)
    enrollment.refresh_from_db()
    assert enrollment.practice_done == corrected_counter

    status = _request(
        membership=membership,
        lesson=lesson,
        field_name="status",
        new_value="CANCELLED",
        requested_by=manager,
    )
    _approve(membership=membership, lesson=lesson, amendment=status, resolved_by=manager)

    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("5.00")


def test_a_status_correction_waits_for_a_units_correction_requested_after_it():
    lesson, _official_entry, enrollment, manager, membership = _signed_lesson(
        "order-status-first@example.com"
    )
    status = _request(
        membership=membership,
        lesson=lesson,
        field_name="status",
        new_value="CANCELLED",
        requested_by=manager,
    )
    units = _request(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="5.00",
        requested_by=manager,
    )

    with pytest.raises(ValidationError) as refused:
        _approve(membership=membership, lesson=lesson, amendment=status, resolved_by=manager)
    assert refused.value.get_codes() == ["other_amendment_pending"]
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.COMPLETED
    assert enrollment.practice_done == Decimal("7.00")

    _approve(membership=membership, lesson=lesson, amendment=units, resolved_by=manager)
    _approve(membership=membership, lesson=lesson, amendment=status, resolved_by=manager)

    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("5.00")


def test_a_status_correction_cannot_be_requested_while_another_correction_pends():
    lesson, _official_entry, _enrollment, manager, membership = _signed_lesson(
        "order-status-request@example.com"
    )
    _request(
        membership=membership,
        lesson=lesson,
        field_name="kilometers",
        new_value="12.5",
        requested_by=manager,
    )

    with pytest.raises(ValidationError) as refused:
        _request(
            membership=membership,
            lesson=lesson,
            field_name="status",
            new_value="NO_SHOW",
            requested_by=manager,
        )
    assert refused.value.get_codes() == ["other_amendment_pending"]


def test_a_correction_is_not_approved_once_the_drive_no_longer_counts():
    """Defence behind the status ordering: the drive's hours were released, so moving them
    again would credit a drive that did not happen."""
    lesson, official_entry, enrollment, manager, membership = _signed_lesson(
        "order-not-completed@example.com"
    )
    units = _request(
        membership=membership,
        lesson=lesson,
        field_name="practiceUnits",
        new_value="5.00",
        requested_by=manager,
    )
    DrivingLesson.objects.filter(pk=lesson.pk).update(status=DrivingLessonStatus.CANCELLED)

    with pytest.raises(ValidationError) as refused:
        _approve(membership=membership, lesson=lesson, amendment=units, resolved_by=manager)

    assert refused.value.get_codes() == ["lesson_not_completed"]
    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("7.00")
    assert LessonOfficialEntry.objects.get(pk=official_entry.pk).practice_units == Decimal("2.00")
