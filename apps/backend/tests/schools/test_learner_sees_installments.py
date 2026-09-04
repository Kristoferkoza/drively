"""PANEL-02. The learner reads the schedule their school agreed with them.

``payment`` on a course is a Drively checkout transaction, so it is null for
everybody a school entered itself, which during the pilot is everybody. Money
that arrives in cash or by transfer is recorded by the office as an instalment,
and the learner could not see any of it: their screens said "Brak płatności"
while the panel showed the same course part paid.
"""

from datetime import date, timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
    CoursePayment,
    CoursePaymentStatus,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _enrollment(user, school, *, total_price=4000):
    return CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        total_price=total_price,
    )


def _course_payload(user):
    response = authenticated_client(user).get(reverse("my-course-list"))
    assert response.status_code == 200
    return response.data[0]


def test_a_learner_sees_what_was_agreed_and_what_the_office_recorded():
    school = create_school("OSK Raty")
    learner = create_user("kursantka@example.com")
    enrollment = _enrollment(learner, school)
    today = timezone.localdate()

    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1500,
        due_on=today - timedelta(days=30),
        paid_at=timezone.now(),
        note="zaliczka gotówką, pokwitowanie 12/2026",
    )
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=2500, due_on=today + timedelta(days=30)
    )

    summary = _course_payload(learner)["installments"]

    # The criterion the row states: an amount paid and an amount left, not
    # "Brak płatności".
    assert summary["totalAmount"] == 4000
    assert summary["paidAmount"] == 1500
    assert summary["outstandingAmount"] == 2500
    assert len(summary["installments"]) == 2


def test_the_office_note_stays_in_the_office():
    school = create_school("OSK Notatka")
    learner = create_user("kursantka@example.com")
    enrollment = _enrollment(learner, school)

    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1000,
        due_on=timezone.localdate(),
        note="dopłata po rozmowie z mamą",
    )

    payload = _course_payload(learner)

    # The note is the office writing to itself. A column nobody wrote for the
    # learner is not a column to hand them.
    assert "note" not in payload["installments"]["installments"][0]
    assert "mamą" not in str(payload)


def test_a_course_with_nothing_agreed_yet_reads_as_zero_not_as_missing():
    school = create_school("OSK Pusto")
    learner = create_user("kursantka@example.com")
    _enrollment(learner, school)

    summary = _course_payload(learner)["installments"]

    # No schedule yet is a real answer with real numbers, not a null the screen
    # has to translate into "Brak płatności" a second time.
    assert summary["totalAmount"] == 0
    assert summary["outstandingAmount"] == 0
    assert summary["installments"] == []


def test_a_checkout_purchase_and_a_cash_instalment_both_survive():
    school = create_school("OSK Mieszane")
    learner = create_user("kursantka@example.com")
    enrollment = _enrollment(learner, school)
    CoursePayment.objects.create(
        enrollment=enrollment,
        user=learner,
        amount=2000,
        provider="demo",
        provider_reference=f"demo-{enrollment.uuid}",
        status=CoursePaymentStatus.SUCCEEDED,
    )
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1000, due_on=timezone.localdate()
    )

    payload = _course_payload(learner)

    # The two are different money and the screen shows both: hiding the
    # transaction once a schedule appears would take away a status and any
    # refund the learner already had.
    assert payload["payment"]["amount"] == 2000
    assert payload["installments"]["totalAmount"] == 1000


def test_the_detail_route_answers_the_same_as_the_list():
    school = create_school("OSK Szczegóły")
    mine = create_user("moja@example.com")
    theirs = create_user("cudza@example.com")
    enrollment = _enrollment(mine, school)
    other = _enrollment(theirs, school)
    CourseInstallment.objects.create(enrollment=enrollment, amount=500, due_on=timezone.localdate())
    CourseInstallment.objects.create(enrollment=other, amount=9999, due_on=timezone.localdate())

    # The per-course route is where a second selector could quietly widen the
    # reach, so it is asserted rather than assumed to share the list's one.
    response = authenticated_client(mine).get(reverse("my-course-detail", args=[enrollment.uuid]))

    assert response.status_code == 200
    assert response.data["installments"]["totalAmount"] == 500


def test_one_learner_does_not_read_another_learner_schedule():
    school = create_school("OSK Cudze")
    mine = create_user("moja@example.com")
    theirs = create_user("cudza@example.com")
    _enrollment(mine, school)
    other = _enrollment(theirs, school)
    CourseInstallment.objects.create(enrollment=other, amount=9999, due_on=timezone.localdate())

    summary = _course_payload(mine)["installments"]

    assert summary["totalAmount"] == 0
    assert len(_course_payload(theirs)["installments"]["installments"]) == 1
