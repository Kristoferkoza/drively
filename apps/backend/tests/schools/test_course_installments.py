"""L26-FIN-02, the instalment schedule a school keeps for a course.

Paying in instalments is what driving schools actually do; the product knew only
about one online payment per enrollment. An overdue instalment warns whoever
schedules a lesson and never blocks one (owner's decision, 2026-07-26).
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    CourseInstallment,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

INSTALMENTS_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/installments/"
INSTALMENT_URL = (
    "/api/v1/schools/memberships/{uuid}/students/{enrollment}/installments/{installment}/"
)
PAYMENT_URL = (
    "/api/v1/schools/memberships/{uuid}/students/{enrollment}"
    "/installments/{installment}/payment/"
)


def _staff(school, slug, permissions):
    membership = create_membership(
        create_user(f"instalment-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        position=slug,
        categories=["B"],
    )
    client = authenticated_client(membership.user)
    return client, membership


def _enrollment(school, slug="a"):
    return CourseEnrollment.objects.create(
        user=create_user(f"instalment-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def test_the_office_agrees_an_instalment_and_the_summary_adds_up():
    school = create_school("OSK Raty")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 1200, "dueOn": "2026-09-01", "note": "Zaliczka"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["totalAmount"] == 1200
    assert response.data["outstandingAmount"] == 1200
    assert response.data["paidAmount"] == 0
    assert response.data["installments"][0]["note"] == "Zaliczka"


def test_an_overdue_instalment_is_reported_but_never_blocks_scheduling():
    """The owner's decision: warn, do not refuse to teach."""
    school = create_school("OSK Raty Zalegle")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "overdue")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=800,
        due_on=timezone.localdate() - timedelta(days=3),
    )

    response = client.get(INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["overdueCount"] == 1
    assert response.data["overdueAmount"] == 800
    assert response.data["installments"][0]["isOverdue"] is True
    assert response.data["blocksScheduling"] is False


def test_an_instalment_due_later_is_not_overdue():
    school = create_school("OSK Raty Przyszle")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "future")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=500,
        due_on=timezone.localdate() + timedelta(days=10),
    )

    response = client.get(INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["overdueCount"] == 0
    assert response.data["installments"][0]["isOverdue"] is False


def test_recording_a_payment_twice_is_not_an_error():
    """Confirming a payment the office already confirmed means the same thing."""
    school = create_school("OSK Raty Oplacone")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "paid")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=600,
        due_on=timezone.localdate(),
    )
    url = PAYMENT_URL.format(
        uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
    )

    first = client.post(url, {}, format="json")
    installment.refresh_from_db()
    paid_at = installment.paid_at
    second = client.post(url, {}, format="json")
    installment.refresh_from_db()

    assert first.status_code == 200
    assert second.status_code == 200
    assert installment.paid_at == paid_at
    assert second.data["paidAmount"] == 600
    assert second.data["outstandingAmount"] == 0


def test_an_instructor_cannot_agree_an_instalment():
    school = create_school("OSK Raty Uprawnienia")
    client, _ = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "guard")

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 100, "dueOn": "2026-09-01"},
        format="json",
    )

    assert response.status_code in (403, 404)


def test_a_closed_course_takes_no_new_instalments():
    """History stays; nothing new is agreed on a course that ended (L26-KUR-03)."""
    school = create_school("OSK Raty Zamkniety")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "closed")
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["closed_at"])

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 100, "dueOn": "2026-09-01"},
        format="json",
    )

    assert response.status_code == 400


def test_the_office_corrects_an_unpaid_instalment():
    """QA-WEB-025: a typo in the manually entered schedule is fixable in place."""
    school = create_school("OSK Raty Poprawka")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "correction")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1200,
        due_on=date(2026, 9, 1),
        note="Zaliczka",
    )

    response = client.patch(
        INSTALMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
        {"amount": 1500, "dueOn": "2026-09-10", "note": "Zaliczka poprawiona"},
        format="json",
    )
    installment.refresh_from_db()

    assert response.status_code == 200
    assert installment.amount == 1500
    assert installment.due_on == date(2026, 9, 10)
    assert installment.note == "Zaliczka poprawiona"
    assert response.data["totalAmount"] == 1500


def test_a_paid_instalment_cannot_be_corrected():
    """The amount and date describe money already reconciled, not a draft."""
    school = create_school("OSK Raty Poprawka Oplacona")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "correction-paid")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1200,
        due_on=date(2026, 9, 1),
        paid_at=timezone.now(),
    )

    response = client.patch(
        INSTALMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
        {"amount": 1500, "dueOn": "2026-09-10"},
        format="json",
    )
    installment.refresh_from_db()

    assert response.status_code == 400
    assert installment.amount == 1200


def test_the_office_deletes_an_unpaid_instalment():
    """QA-WEB-025: a duplicate row can be removed instead of living forever."""
    school = create_school("OSK Raty Usuniecie")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "deletion")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=900,
        due_on=date(2026, 9, 1),
    )

    response = client.delete(
        INSTALMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
    )

    assert response.status_code == 200
    assert response.data["installments"] == []
    assert not CourseInstallment.objects.filter(uuid=installment.uuid).exists()


def test_a_paid_instalment_cannot_be_deleted():
    """Deleting a reconciled row would erase that the payment happened."""
    school = create_school("OSK Raty Usuniecie Oplacona")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "deletion-paid")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=900,
        due_on=date(2026, 9, 1),
        paid_at=timezone.now(),
    )

    response = client.delete(
        INSTALMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
    )

    assert response.status_code == 400
    assert CourseInstallment.objects.filter(uuid=installment.uuid).exists()


def test_the_office_undoes_a_payment_marked_by_mistake():
    """QA-WEB-025: 'Odnotuj wpłatę' gets a way back."""
    school = create_school("OSK Raty Cofniecie")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "undo")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=700,
        due_on=date(2026, 9, 1),
        paid_at=timezone.now(),
    )

    response = client.delete(
        PAYMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
    )
    installment.refresh_from_db()

    assert response.status_code == 200
    assert installment.paid_at is None
    assert response.data["outstandingAmount"] == 700


def test_undoing_a_payment_that_was_never_recorded_is_not_an_error():
    """Symmetric with recording one twice: nothing here is worth refusing."""
    school = create_school("OSK Raty Cofniecie Puste")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "undo-noop")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=700,
        due_on=date(2026, 9, 1),
    )

    response = client.delete(
        PAYMENT_URL.format(
            uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
        ),
    )
    installment.refresh_from_db()

    assert response.status_code == 200
    assert installment.paid_at is None


def test_an_instructor_cannot_correct_delete_or_undo_an_instalment():
    """Same gate as agreeing an instalment: `students:manage`, not `students:view`."""
    school = create_school("OSK Raty Uprawnienia Korekta")
    client, _ = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "guard-correction")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=700,
        due_on=date(2026, 9, 1),
    )
    detail_url = INSTALMENT_URL.format(
        uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
    )
    payment_url = PAYMENT_URL.format(
        uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
    )

    patch_response = client.patch(detail_url, {"amount": 800, "dueOn": "2026-09-05"}, format="json")
    delete_response = client.delete(detail_url)
    undo_response = client.delete(payment_url)

    # The membership itself resolves (the instructor is real staff at this
    # school); only the capability check fails, so this is always 403, never
    # a 404 that could just as well mean a broken lookup.
    assert patch_response.status_code == 403
    assert delete_response.status_code == 403
    assert undo_response.status_code == 403


def test_correcting_deleting_or_undoing_across_schools_is_not_found():
    """QA-WEB-025: a school's own credentials must not reach another school's row.

    Covers both halves of the lookup: the office's own enrollment paired with
    someone else's instalment, and someone else's enrollment altogether.
    """
    school_a = create_school("OSK Raty Miedzyszkolne A")
    school_b = create_school("OSK Raty Miedzyszkolne B")
    client, _ = _staff(school_a, "office", OFFICE_WORK_PERMISSIONS)
    enrollment_a = _enrollment(school_a, "cross-a")
    enrollment_b = _enrollment(school_b, "cross-b")
    installment_a = CourseInstallment.objects.create(
        enrollment=enrollment_a, amount=500, due_on=date(2026, 9, 1)
    )
    installment_b = CourseInstallment.objects.create(
        enrollment=enrollment_b, amount=500, due_on=date(2026, 9, 1)
    )

    # School A's own enrollment, but the instalment actually belongs to B.
    mixed_url = INSTALMENT_URL.format(
        uuid=school_a.uuid, enrollment=enrollment_a.uuid, installment=installment_b.uuid
    )
    # School A's staff, but B's enrollment altogether.
    foreign_enrollment_url = INSTALMENT_URL.format(
        uuid=school_a.uuid, enrollment=enrollment_b.uuid, installment=installment_a.uuid
    )
    mixed_payment_url = PAYMENT_URL.format(
        uuid=school_a.uuid, enrollment=enrollment_a.uuid, installment=installment_b.uuid
    )

    assert (
        client.patch(mixed_url, {"amount": 999, "dueOn": "2026-09-05"}, format="json").status_code
        == 404
    )
    assert client.delete(mixed_url).status_code == 404
    assert (
        client.patch(
            foreign_enrollment_url, {"amount": 999, "dueOn": "2026-09-05"}, format="json"
        ).status_code
        == 404
    )
    assert client.delete(foreign_enrollment_url).status_code == 404
    assert client.post(mixed_payment_url, {}, format="json").status_code == 404
    assert client.delete(mixed_payment_url).status_code == 404

    installment_a.refresh_from_db()
    installment_b.refresh_from_db()
    assert installment_a.amount == 500
    assert installment_b.amount == 500
