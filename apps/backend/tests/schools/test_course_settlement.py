"""Where a course's money stands: one state from instalments, the checkout and money
paid before import, the same on a loaded course and in the roster's query.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    CourseInstallment,
    CoursePayment,
    CoursePaymentStatus,
    CourseSettlementState,
)
from apps.schools.permissions import OFFICE_WORK_PERMISSIONS
from apps.schools.selectors.course_settlement import (
    annotate_course_settlement,
    get_course_settlement,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

TODAY = date(2026, 10, 7)
PRICE = 3000

# (name, prepaid before import, checkout (status, amount, refunded) or None,
#  instalments as (amount, days from today to the due date, paid), expected state)
CASES = [
    ("nothing_received", 0, None, [], CourseSettlementState.MISSING),
    ("prepaid_part", 500, None, [], CourseSettlementState.PARTIALLY_PAID),
    ("prepaid_whole_price", PRICE, None, [], CourseSettlementState.PAID),
    (
        "checkout_succeeded",
        0,
        (CoursePaymentStatus.SUCCEEDED, PRICE, 0),
        [],
        CourseSettlementState.PAID,
    ),
    (
        "checkout_failed",
        0,
        (CoursePaymentStatus.FAILED, PRICE, 0),
        [],
        CourseSettlementState.MISSING,
    ),
    (
        "checkout_partly_refunded",
        0,
        (CoursePaymentStatus.PARTIALLY_REFUNDED, PRICE, 1000),
        [],
        CourseSettlementState.PARTIALLY_PAID,
    ),
    (
        "refund_yields_to_instalments",
        0,
        (CoursePaymentStatus.REFUNDED, PRICE, PRICE),
        [(PRICE, -30, True)],
        CourseSettlementState.PAID,
    ),
    (
        "one_instalment_paid",
        0,
        None,
        [(1000, -10, True), (2000, 20, False)],
        CourseSettlementState.PARTIALLY_PAID,
    ),
    (
        "overdue_wins_over_paid",
        PRICE,
        None,
        [(500, -1, False)],
        CourseSettlementState.OVERDUE,
    ),
    ("due_today_is_not_overdue", 0, None, [(1000, 0, False)], CourseSettlementState.MISSING),
]


def _course(school, name, prepaid, checkout, installments, *, price=PRICE):
    user = create_user(f"settlement-{name}@example.com")
    enrollment = create_enrollment(
        user=user,
        school=school,
        started_at=date(2026, 9, 1),
        total_price=price,
        prepaid_before_import=prepaid,
    )
    if checkout is not None:
        status, amount, refunded = checkout
        CoursePayment.objects.create(
            user=user,
            enrollment=enrollment,
            amount=amount,
            refunded_amount=refunded,
            provider_reference=f"SETTLEMENT-{name}",
            status=status,
            paid_at=None if status == CoursePaymentStatus.FAILED else timezone.now(),
        )
    for amount, due_in_days, paid in installments:
        CourseInstallment.objects.create(
            enrollment=enrollment,
            amount=amount,
            due_on=TODAY + timedelta(days=due_in_days),
            paid_at=timezone.now() if paid else None,
        )
    return enrollment


@pytest.mark.parametrize(
    ("prepaid", "checkout", "installments", "expected"),
    [case[1:] for case in CASES],
    ids=[case[0] for case in CASES],
)
def test_the_function_and_the_query_agree_on_the_state(prepaid, checkout, installments, expected):
    school = create_school("OSK Rozliczenie")
    enrollment = _course(school, "case", prepaid, checkout, installments)

    loaded = CourseEnrollment.objects.select_related("payment").get(pk=enrollment.pk)
    annotated = annotate_course_settlement(
        CourseEnrollment.objects.filter(pk=enrollment.pk), today=TODAY
    ).get()

    assert get_course_settlement(loaded, today=TODAY)["state"] == expected
    assert annotated.settlement_state == expected


def test_a_course_with_no_price_and_nothing_received_is_not_paid():
    school = create_school("OSK Bez Ceny")
    enrollment = _course(school, "no-price", 0, None, [], price=0)

    annotated = annotate_course_settlement(
        CourseEnrollment.objects.filter(pk=enrollment.pk), today=TODAY
    ).get()

    assert get_course_settlement(enrollment, today=TODAY)["state"] == "MISSING"
    assert annotated.settlement_state == "MISSING"


def test_the_amounts_count_every_source_of_money():
    school = create_school("OSK Kwoty")
    enrollment = _course(
        school,
        "amounts",
        200,
        (CoursePaymentStatus.PARTIALLY_REFUNDED, 1000, 300),
        [(500, -5, True), (400, -2, False), (900, 30, False)],
    )

    settlement = get_course_settlement(enrollment, today=TODAY)

    assert settlement == {
        "state": CourseSettlementState.OVERDUE,
        "agreed": PRICE,
        "received": 200 + 700 + 500,
        "remaining": PRICE - 1400,
        "overdue": 400,
    }


def test_recording_an_instalment_payment_clears_no_payments_on_the_roster():
    school = create_school("OSK Wpłata Raty")
    office = create_membership(
        create_user("settlement-office@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(office.user)
    enrollment = _course(school, "roster", 0, None, [])
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1000,
        due_on=timezone.localdate() + timedelta(days=14),
    )
    roster_url = f"/api/v1/schools/memberships/{school.uuid}/students/"
    detail_url = f"{roster_url}{enrollment.uuid}/"

    before = client.get(roster_url)
    missing_before = client.get(roster_url, {"paymentStatus": "MISSING"})
    risks_before = {risk["code"] for risk in client.get(detail_url).data["risks"]}

    paid = client.post(
        f"{detail_url}installments/{installment.uuid}/payment/",
        {},
        format="json",
    )

    after = client.get(roster_url)
    missing_after = client.get(roster_url, {"paymentStatus": "MISSING"})
    partly_after = client.get(roster_url, {"paymentStatus": "PARTIALLY_PAID"})
    risks_after = {risk["code"] for risk in client.get(detail_url).data["risks"]}

    assert paid.status_code == 200
    assert before.data["items"][0]["payment"]["status"] == "MISSING"
    assert before.data["unpaidCount"] == 1
    assert missing_before.data["totalCount"] == 1
    assert "PAYMENT_MISSING" in risks_before
    assert after.data["items"][0]["payment"]["status"] == "PARTIALLY_PAID"
    assert after.data["unpaidCount"] == 1
    assert missing_after.data["totalCount"] == 0
    assert partly_after.data["totalCount"] == 1
    assert "PAYMENT_MISSING" not in risks_after


def test_an_overdue_instalment_is_a_high_risk_on_the_card():
    school = create_school("OSK Rata Po Terminie")
    office = create_membership(
        create_user("settlement-overdue-office@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(office.user)
    enrollment = _course(school, "overdue", 0, None, [])
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1000,
        due_on=timezone.localdate() - timedelta(days=3),
    )

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")

    risks = {risk["code"]: risk for risk in response.data["risks"]}
    assert response.data["payment"]["status"] == "OVERDUE"
    assert risks["PAYMENT_OVERDUE"]["severity"] == "HIGH"
    assert "PAYMENT_MISSING" not in risks
