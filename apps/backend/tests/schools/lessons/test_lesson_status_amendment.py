"""Correcting a lesson's terminal status through the audited amendment mechanism, away from
COMPLETED to CANCELLED or NO_SHOW; the reverse needs an entry created at approval.
"""

from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.payments.choices import PaymentProvider, PaymentRefundStatus
from apps.payments.models import PaymentRefund
from apps.schools.models import (
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    DrivingLessonStatus,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.lesson_documentation import outstanding_official_entries
from apps.schools.services.course_closure import close_course_enrollment
from apps.schools.services.lesson_documentation import (
    approve_lesson_entry_amendment,
    ensure_lesson_completion_documentation,
    request_lesson_entry_amendment,
)
from apps.schools.services.lesson_documentation.amendments import STATUS_AMENDMENT_LESSON_NOTE
from apps.schools.services.payments import unwind_school_service_fulfilment_after_refund
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_lesson_fixture,
    create_membership,
    create_user,
    get_next_available_lesson_start,
)
from tests.schools.lessons.test_driving_hour_balances import (
    create_standalone_balance_fixture,
)

pytestmark = pytest.mark.django_db


def _amendments_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/amendments/"
    )


def _amendment_approve_url(school, lesson, amendment):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/amendments/{amendment.uuid}/approve/"
    )


def _complete_via_service(lesson, user):
    """Complete a lesson as `complete_school_driving_lesson` does: `lesson.complete()` credits
    hours, then the entry is created.
    """
    lesson.complete(completed_by=user, completion_note="Manewrowanie na placu.")
    return ensure_lesson_completion_documentation(lesson=lesson, created_by=user)


def test_status_amendment_can_be_requested_for_an_unsigned_entry():
    """Unlike every other field, `status` has no frozen-entry requirement:
    there is no plain-edit alternative for it to fall back to."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    manager = create_user("status-amend-request-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).post(
        _amendments_url(school, lesson),
        {
            "fieldName": "status",
            "newValue": "CANCELLED",
            "reason": "Zamknięto niewłaściwą lekcję.",
        },
    )

    assert response.status_code == 201
    amendment = LessonEntryAmendment.objects.get(lesson=lesson, field_name="status")
    assert amendment.status == LessonEntryAmendmentStatus.PENDING
    assert amendment.new_value == "CANCELLED"


def test_status_amendment_cannot_be_requested_for_a_scheduled_lesson():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("status-amend-scheduled-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    with pytest.raises(ValidationError, match="nie jest korygowalny"):
        request_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Test."},
            requested_by=manager,
        )


def test_status_amendment_offers_only_cancelled_and_no_show_from_completed():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    manager = create_user("status-amend-options-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).get(_amendments_url(school, lesson))

    assert response.status_code == 200
    assert response.data["statusOptions"] == [
        {"status": "CANCELLED", "label": "Odwołana"},
        {"status": "NO_SHOW", "label": "Nieobecność"},
    ]
    assert "status" in response.data["fields"]


def test_only_status_is_offered_for_an_unsigned_entry():
    """Every other field needs a frozen entry, so an unsigned entry offers status only;
    `_complete_via_service` never signs.
    """
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    manager = create_user("status-amend-unsigned-fields-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).get(_amendments_url(school, lesson))

    assert response.status_code == 200
    assert response.data["fields"] == {"status": "Status lekcji"}


def test_status_is_not_offered_for_a_scheduled_lesson():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("status-amend-none-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).get(_amendments_url(school, lesson))

    assert response.status_code == 200
    assert response.data["statusOptions"] == []
    assert "status" not in response.data["fields"]


def test_correcting_to_cancelled_releases_enrollment_hours():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("7.00")  # 5 seeded + 2 credited

    manager = create_user("status-amend-cancel-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Zła lekcja zamknięta."},
        requested_by=manager,
    )

    approve_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )

    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    amendment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancelled_by == manager
    # The office's actual justification stays on the amendment record
    # (visible in the correction history); the lesson gets a fixed, neutral
    # note (security review, B2/H6) since it also reaches the student.
    assert lesson.cancellation_reason == STATUS_AMENDMENT_LESSON_NOTE
    assert amendment.reason == "Zła lekcja zamknięta."
    assert lesson.completed_by is None
    assert lesson.completion_note == ""
    assert lesson.completed_at is None
    assert lesson.hours_forfeited is False
    assert enrollment.practice_done == Decimal("5.00")
    assert amendment.status == LessonEntryAmendmentStatus.APPROVED


def test_correcting_to_no_show_also_releases_hours():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)

    manager = create_user("status-amend-noshow-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "NO_SHOW", "reason": "Kursant się nie pojawił."},
        requested_by=manager,
    )
    approve_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )

    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    amendment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.NO_SHOW
    assert lesson.no_show_marked_by == manager
    assert lesson.no_show_note == STATUS_AMENDMENT_LESSON_NOTE
    assert amendment.reason == "Kursant się nie pojawił."
    assert enrollment.practice_done == Decimal("5.00")


def test_correcting_a_balance_sourced_lesson_releases_units():
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    starts_at = get_next_available_lesson_start()
    lesson = create_driving_lesson(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        practice_units=Decimal("2.00"),
    )
    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    balance.refresh_from_db()
    assert balance.used_units == Decimal("2.00")

    manager_membership = manager.school_staff_memberships.get(school=school)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Pomyłka biura."},
        requested_by=manager,
    )
    approve_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )

    balance.refresh_from_db()
    assert balance.used_units == Decimal("0.00")
    assert balance.status == DrivingHourBalanceStatus.ACTIVE


def _refund_balance_order_in_full(balance):
    """Drive the real refund unwind (`services/payments.py`): a fully used balance is then
    `USED_UP`, not `CANCELLED`, the case a status-only guard misses.
    """
    session = balance.service_order.checkout_session
    PaymentRefund.objects.create(
        checkout_session=session,
        provider=PaymentProvider.DEMO,
        provider_reference=f"qa-web-019-refund-{balance.uuid}",
        status=PaymentRefundStatus.SUCCEEDED,
        amount=session.amount,
    )
    unwind_school_service_fulfilment_after_refund(session)


def test_a_refunded_balance_refuses_the_hours_back():
    """A balance refunded before its hours were used is clamped to `used_units` and CANCELLED;
    releasing units would return hours the school already refunded.
    """
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    starts_at = get_next_available_lesson_start()
    lesson = create_driving_lesson(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        practice_units=Decimal("2.00"),
    )
    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)

    _refund_balance_order_in_full(balance)
    balance.refresh_from_db()
    assert balance.status == DrivingHourBalanceStatus.CANCELLED

    manager_membership = manager.school_staff_memberships.get(school=school)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Pomyłka biura."},
        requested_by=manager,
    )

    with pytest.raises(ValidationError, match="nie jest opłacony"):
        approve_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            amendment_uuid=amendment.uuid,
            data={},
            resolved_by=manager,
        )


def _completed_balance_lesson_awaiting_correction():
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    lesson = create_driving_lesson(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=get_next_available_lesson_start(),
        practice_units=Decimal("2.00"),
    )
    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    membership = manager.school_staff_memberships.get(school=school)
    amendment = request_lesson_entry_amendment(
        membership=membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Pomyłka biura."},
        requested_by=manager,
    )

    def approve():
        approve_lesson_entry_amendment(
            membership=membership,
            lesson_uuid=lesson.uuid,
            amendment_uuid=amendment.uuid,
            data={},
            resolved_by=manager,
        )

    return balance, approve


def test_a_refund_settled_while_the_release_waits_still_refuses_the_hours_back(monkeypatch):
    balance, approve = _completed_balance_lesson_awaiting_correction()
    release_units = DrivingHourBalance.release_units

    def refund_commits_during_the_wait(self, units):
        # What the release sees once its balance lock is granted after a full refund committed.
        SchoolServiceOrder.objects.filter(pk=self.service_order_id).update(
            status=SchoolServiceOrderStatus.REFUNDED
        )
        release_units(self, units)

    monkeypatch.setattr(DrivingHourBalance, "release_units", refund_commits_during_the_wait)

    with pytest.raises(ValidationError, match="nie jest opłacony"):
        approve()
    balance.refresh_from_db()
    assert balance.used_units == Decimal("2.00")


@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="select_for_update is a no-op on SQLite",
)
def test_the_release_locks_the_balance_and_not_the_order():
    _balance, approve = _completed_balance_lesson_awaiting_correction()

    with CaptureQueriesContext(connection) as queries:
        approve()

    balance_locks = [
        query["sql"]
        for query in queries.captured_queries
        if "FOR UPDATE" in query["sql"] and 'FROM "schools_drivinghourbalance"' in query["sql"]
    ]
    assert balance_locks
    for sql in balance_locks:
        assert 'FOR UPDATE OF "schools_drivinghourbalance"' in sql
        assert "schools_schoolserviceorder" not in sql


def test_a_fully_used_refunded_balance_refuses_the_hours_back():
    """A balance fully used before a full refund is `USED_UP` when the unwind runs, so a guard on
    the balance's own status alone would let the hours come back after the refund.
    """
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    starts_at = get_next_available_lesson_start()
    lesson = create_driving_lesson(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        practice_units=Decimal("2.00"),
    )
    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")
    ensure_lesson_completion_documentation(lesson=lesson, created_by=manager)
    balance.refresh_from_db()
    assert balance.status == DrivingHourBalanceStatus.USED_UP

    _refund_balance_order_in_full(balance)
    balance.refresh_from_db()
    assert balance.status == DrivingHourBalanceStatus.USED_UP  # unwind skips non-ACTIVE balances

    manager_membership = manager.school_staff_memberships.get(school=school)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Pomyłka biura."},
        requested_by=manager,
    )

    with pytest.raises(ValidationError, match="nie jest opłacony"):
        approve_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            amendment_uuid=amendment.uuid,
            data={},
            resolved_by=manager,
        )

    balance.refresh_from_db()
    assert balance.used_units == Decimal("2.00")
    assert balance.status == DrivingHourBalanceStatus.USED_UP


def test_a_closed_course_refuses_a_status_amendment_request():
    """D2: `assert_enrollment_open` already refuses scheduling and progress
    changes on a closed course; a status correction is the same kind of
    change to the same live counters."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    close_course_enrollment(enrollment, reason="INTERRUPTED", closed_by=instructor_user)

    manager = create_user("status-amend-closed-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    with pytest.raises(ValidationError, match="Kurs jest zamknięty"):
        request_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Test."},
            requested_by=manager,
        )


def test_approval_is_refused_when_the_status_changed_since_the_request():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    manager = create_user("status-amend-race-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Test."},
        requested_by=manager,
    )

    # Something else resolves the lesson differently before this amendment
    # is approved.
    lesson.status = DrivingLessonStatus.NO_SHOW
    lesson.save(update_fields=["status", "updated_at"])

    with pytest.raises(ValidationError, match="zmieniła się po jej zgłoszeniu"):
        approve_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            amendment_uuid=amendment.uuid,
            data={},
            resolved_by=manager,
        )


def test_a_second_pending_status_amendment_is_refused():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)
    manager = create_user("status-amend-dup-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Pierwsza korekta."},
        requested_by=manager,
    )

    with pytest.raises(ValidationError, match="Istnieje już oczekująca korekta"):
        request_lesson_entry_amendment(
            membership=manager_membership,
            lesson_uuid=lesson.uuid,
            data={"fieldName": "status", "newValue": "NO_SHOW", "reason": "Druga korekta."},
            requested_by=manager,
        )


def test_a_lesson_corrected_away_from_completed_leaves_the_outstanding_queue():
    """With status amendments an entry may belong to a lesson that is no longer COMPLETED,
    so `outstanding_official_entries` must filter on it.
    """
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    school.documentation_workflow_enabled = True
    school.save(update_fields=["documentation_workflow_enabled", "updated_at"])
    _complete_via_service(lesson, instructor_user)
    assert lesson.official_entry.status == LessonOfficialEntry.objects.get(lesson=lesson).status
    assert outstanding_official_entries().filter(lesson=lesson).exists()

    manager = create_user("status-amend-queue-manager@example.com")
    manager_membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = request_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Zła lekcja zamknięta."},
        requested_by=manager,
    )
    approve_lesson_entry_amendment(
        membership=manager_membership,
        lesson_uuid=lesson.uuid,
        amendment_uuid=amendment.uuid,
        data={},
        resolved_by=manager,
    )

    assert not outstanding_official_entries().filter(lesson=lesson).exists()


def test_a_membership_without_correction_permission_cannot_request_status_amendment():
    """`INSTRUCTOR_WORK_PERMISSIONS` does not grant
    `canCorrectLessonDocumentation` - the standard instructor preset cannot
    request any correction, status included, own lesson or not."""
    _student, instructor_user, _school, _enrollment, instructor, lesson = create_lesson_fixture()
    _complete_via_service(lesson, instructor_user)

    with pytest.raises(PermissionDenied):
        request_lesson_entry_amendment(
            membership=instructor,
            lesson_uuid=lesson.uuid,
            data={"fieldName": "status", "newValue": "CANCELLED", "reason": "Test."},
            requested_by=instructor_user,
        )
