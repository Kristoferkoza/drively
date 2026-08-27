"""QA-DATA-003: an approved `practiceUnits` correction on a signed/locked
official entry moves `CourseEnrollment.practice_done` by exactly the
requested delta. The training register (§ 17) and the completion certificate
(art. 27) both read `practice_done` directly, so they inherit the fix without
any change of their own; this file only exercises the write side.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from rest_framework.exceptions import ValidationError

from apps.schools.models import DrivingLesson, DrivingLessonStatus, LessonEntryAmendmentStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.course_closure import close_course_enrollment
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    ensure_lesson_completion_documentation,
    reject_lesson_entry_amendment,
    request_lesson_entry_amendment,
)
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_user,
    get_next_available_lesson_start,
)
from tests.schools.lessons.test_driving_hour_balances import create_standalone_balance_fixture

pytestmark = pytest.mark.django_db


def _complete_and_sign(lesson, user):
    """Complete a lesson through the real credit path and freeze its entry.

    Every field but `status` requires a frozen (signed or locked) entry
    before a correction is even offered (`_is_official_entry_frozen`), so
    every test below needs this, unlike the status-only fixtures elsewhere.
    """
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


def _request_and_approve_practice_units(*, membership, lesson, new_value, resolved_by):
    amendment = request_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": "practiceUnits",
            "newValue": new_value,
            "reason": "Korekta liczby jednostek po weryfikacji karty.",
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


def test_approved_correction_moves_practice_done_by_the_signed_delta():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)
    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("7.00")  # 5 seeded + 2 credited

    manager = create_user("practice-units-delta-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = _request_and_approve_practice_units(
        membership=manager_membership,
        lesson=lesson,
        new_value="5.00",
        resolved_by=manager,
    )

    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("10.00")  # +3.00 delta (5.00 - 2.00)
    assert amendment.status == LessonEntryAmendmentStatus.APPROVED
    assert amendment.practice_done_synced_at is not None


def test_approved_correction_is_not_clamped_to_practice_required():
    """D3 (owner decision, spec 2026-08-26): unlike a plain lesson completion,
    the correction never clamps to `practice_required` - the surplus stays
    visible, symmetrically with QA-DATA-007's package-hour credit."""
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)  # practice_done -> 7.00, practice_required=30

    manager = create_user("practice-units-no-clamp-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _request_and_approve_practice_units(
        membership=manager_membership,
        lesson=lesson,
        new_value="10.00",  # 2.00 -> 10.00, a +8.00 delta
        resolved_by=manager,
    )
    # `_apply_practice_units_correction` writes through a freshly queried
    # `CourseEnrollment` row, not this stale Python object - refresh before
    # handing it to `DrivingLesson.objects.create(enrollment=enrollment, ...)`
    # below, or the second lesson's own (legitimate) credit would compute
    # from the pre-correction value and clobber the correction just applied.
    enrollment.refresh_from_db()

    second_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=get_next_available_lesson_start(2),
        ends_at=get_next_available_lesson_start(2) + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )
    _complete_and_sign(second_lesson, instructor_user)
    _request_and_approve_practice_units(
        membership=manager_membership,
        lesson=second_lesson,
        new_value="10.00",
        resolved_by=manager,
    )

    enrollment.refresh_from_db()
    # 5 seeded + (2 + 8) first lesson + (2 + 8) second lesson = 25.00, above
    # the 30.00 plan and left visible rather than clamped.
    assert enrollment.practice_done == Decimal("25.00")


def test_approved_correction_on_a_package_lesson_without_a_matched_enrollment_is_a_noop():
    """D3: `official_entry.enrollment_id` is `None` when no course was open to
    credit at completion time (QA-DATA-007 D1). The correction still resolves
    and still records that it was checked."""
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    starts_at = get_next_available_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )
    official_entry = _complete_and_sign(lesson, manager)
    assert official_entry.enrollment_id is None  # no open enrollment to match

    manager_membership = manager.school_staff_memberships.get(school=school)
    amendment = _request_and_approve_practice_units(
        membership=manager_membership,
        lesson=lesson,
        new_value="4.00",
        resolved_by=manager,
    )

    assert amendment.status == LessonEntryAmendmentStatus.APPROVED
    assert amendment.practice_done_synced_at is not None


def test_practice_done_synced_at_stays_none_for_other_field_corrections():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)
    manager = create_user("practice-units-other-field-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": "kilometers",
            "newValue": "15.0",
            "reason": "Korekta kilometrów po weryfikacji licznika.",
        },
        requested_by=manager,
    )
    approve_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )
    amendment.refresh_from_db()
    enrollment.refresh_from_db()

    assert enrollment.practice_done == Decimal("7.00")  # unchanged
    assert amendment.practice_done_synced_at is None


def test_rejecting_a_practice_units_amendment_does_not_change_practice_done():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)
    manager = create_user("practice-units-reject-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": "practiceUnits",
            "newValue": "8.00",
            "reason": "Zgłoszenie do odrzucenia.",
        },
        requested_by=manager,
    )
    reject_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )
    amendment.refresh_from_db()
    enrollment.refresh_from_db()

    assert amendment.status == LessonEntryAmendmentStatus.REJECTED
    assert enrollment.practice_done == Decimal("7.00")
    assert amendment.practice_done_synced_at is None


def test_a_closed_course_refuses_a_practice_units_amendment_request():
    """D2: symmetrical with the existing status-branch guard - a closed
    course's register entry is frozen, so a new correction request must not
    be accepted for it either."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)
    close_course_enrollment(enrollment, reason="COMPLETED", closed_by=instructor_user)

    manager = create_user("practice-units-closed-request-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    with pytest.raises(ValidationError, match="Kurs jest zamknięty"):
        request_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            data={
                "fieldName": "practiceUnits",
                "newValue": "5.00",
                "reason": "Test.",
            },
            requested_by=manager,
        )


def test_a_closed_course_refuses_a_practice_units_amendment_approval_after_closing():
    """D2: a correction requested while the course was still open must not
    slip through approval after the register entry has since been frozen."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_and_sign(lesson, instructor_user)
    manager = create_user("practice-units-closed-approve-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={
            "fieldName": "practiceUnits",
            "newValue": "5.00",
            "reason": "Test.",
        },
        requested_by=manager,
    )

    close_course_enrollment(enrollment, reason="COMPLETED", closed_by=instructor_user)

    with pytest.raises(ValidationError, match="Kurs jest zamknięty"):
        approve_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            amendment_uuid=amendment.uuid,
            data={},
            resolved_by=manager,
        )
