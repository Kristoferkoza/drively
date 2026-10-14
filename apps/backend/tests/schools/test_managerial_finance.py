"""The managerial half of the finances page: refunds and complaints kept apart, the average
divided by enrolments, and service orders not counted as extra lessons.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.payments.choices import (
    PaymentAccessMode,
    PaymentComplaintStatus,
    PaymentPayoutStatus,
    PaymentProductType,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentPayout,
    PaymentProduct,
    PaymentSellerAccount,
)
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.schools.models import (
    CourseInstallment,
    CoursePayment,
    CoursePaymentStatus,
    SchoolCourseOffer,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
    SchoolServiceType,
    SchoolStaffDataScope,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.selectors.managerial_finance import build_managerial_finance
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

_counter = {"n": 0}


def _enroll(school, *, offer=None, total_price=0):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"mf-{_counter['n']}@example.com"),
        school=school,
        course_offer=offer,
        total_price=total_price,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
    )


def _pay(enrollment, *, amount, refunded=0, status=CoursePaymentStatus.SUCCEEDED):
    _counter["n"] += 1
    return CoursePayment.objects.create(
        user=enrollment.user,
        enrollment=enrollment,
        amount=amount,
        status=status,
        provider_reference=f"mf-ref-{_counter['n']}",
        paid_at=timezone.now(),
        refunded_amount=refunded,
        refunded_at=timezone.now() if refunded else None,
    )


def _seller_account(school):
    # The school's one billing account, not a second one alongside it: there is a
    # unique constraint on (source_type, source_id), and the factory only ever
    # worked because nothing had created the first row yet.
    return ensure_school_seller_account(school)


def _checkout_session(user, *, amount, seller_account=None):
    _counter["n"] += 1
    index = _counter["n"]
    product = PaymentProduct.objects.create(
        code=f"mf-product-{index}",
        name="Produkt testowy",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    return PaymentCheckoutSession.objects.create(
        user=user,
        product=product,
        product_type=product.product_type,
        access_mode=product.access_mode,
        seller_account=seller_account,
        amount=amount,
        platform_commission_rate=Decimal("5.00"),
        provider_reference=f"mf-session-{index}",
    )


def _offer(school, *, name, price=4000, category="B"):
    # One offer per school per category is a unique constraint, so two offers
    # in one test need two categories.
    return SchoolCourseOffer.objects.create(
        school=school,
        category=get_category(category),
        name=name,
        base_price=price,
    )


def _service_order(school, *, service_type, amount):
    _counter["n"] += 1
    index = _counter["n"]
    user = create_user(f"mf-service-{index}@example.com")
    service = SchoolService.objects.create(
        school=school,
        name=f"Usługa {index}",
        service_type=service_type,
        fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
        standalone_price=amount,
        available_standalone=True,
    )
    session = _checkout_session(user, amount=amount)
    return SchoolServiceOrder.objects.create(
        user=user,
        school=school,
        service=service,
        checkout_session=session,
        status=SchoolServiceOrderStatus.PAID,
        service_type=service_type,
        fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
        quantity=1,
        unit_price=amount,
        total_amount=amount,
    )


@pytest.fixture
def school():
    return create_school("OSK Zarządcza")


def test_refunds_and_complaints_stay_two_different_numbers(school):
    """Adding them would double-count a refunded complaint and hide a rejected one."""
    enrollment = _enroll(school)
    _pay(enrollment, amount=2000, refunded=500)

    payload = build_managerial_finance(school)

    assert payload["refunds"] == {"amount": 500, "count": 1}
    assert payload["complaints"]["total"] == 0


def test_a_school_that_never_sold_anything_reports_zero_not_an_error(school):
    """The seller account is looked up, never created: a report must not write."""
    payload = build_managerial_finance(school)

    assert payload["complaints"]["total"] == 0
    assert payload["settlements"]["inProgressAmount"] == 0
    assert not PaymentSellerAccount.objects.filter(source_id=str(school.uuid)).exists()


def test_complaints_are_reported_by_state_including_the_rejected_ones(school):
    account = _seller_account(school)
    user = create_user("mf-complainer@example.com")
    for status in (
        PaymentComplaintStatus.NEW,
        PaymentComplaintStatus.IN_REVIEW,
        PaymentComplaintStatus.RESOLVED,
        PaymentComplaintStatus.REJECTED,
    ):
        session = _checkout_session(user, amount=1000, seller_account=account)
        PaymentComplaint.objects.create(
            user=user,
            checkout_session=session,
            status=status,
            subject="Reklamacja",
            message="Treść",
        )

    complaints = build_managerial_finance(school)["complaints"]

    assert complaints == {"total": 4, "open": 2, "resolved": 1, "rejected": 1}


def test_revenue_per_offer_is_net_of_refunds(school):
    """The category breakdown says which licence sells; this says which offer."""
    cheap = _offer(school, name="Kurs standardowy", price=3000)
    premium = _offer(school, name="Kurs intensywny", price=5000, category="A")
    _pay(_enroll(school, offer=cheap), amount=3000)
    _pay(_enroll(school, offer=premium), amount=5000, refunded=2500)

    by_offer = build_managerial_finance(school)["revenueByOffer"]

    # Sorted by net, not by gross. The premium offer took more money and gave
    # half of it back, so it belongs below the cheaper one that kept its money.
    assert [item["title"] for item in by_offer] == [
        "Kurs standardowy",
        "Kurs intensywny",
    ]
    assert by_offer[0]["revenue"] == 3000
    assert by_offer[1]["revenue"] == 2500
    assert by_offer[1]["paymentsCount"] == 1


def test_a_course_bought_without_an_offer_is_left_out_of_the_offer_breakdown(school):
    """Enrolments created by the office carry no offer, and would group as null."""
    _pay(_enroll(school), amount=1000)

    assert build_managerial_finance(school)["revenueByOffer"] == []


def test_only_driving_hours_count_as_extra_lesson_revenue(school):
    """A medical exam is a service the school sold; it is not an extra lesson."""
    _service_order(school, service_type=SchoolServiceType.DRIVING_HOURS, amount=400)
    _service_order(school, service_type=SchoolServiceType.DRIVING_HOURS, amount=200)
    _service_order(school, service_type=SchoolServiceType.MEDICAL_EXAM, amount=150)

    services = build_managerial_finance(school)["services"]

    assert services["extraLessonsAmount"] == 600
    assert services["extraLessonsCount"] == 2
    assert services["otherServicesAmount"] == 150
    assert services["otherServicesCount"] == 1


def test_a_cancelled_service_order_is_not_revenue(school):
    order = _service_order(school, service_type=SchoolServiceType.DRIVING_HOURS, amount=400)
    order.status = SchoolServiceOrderStatus.CANCELLED
    order.save(update_fields=["status"])

    assert build_managerial_finance(school)["services"]["extraLessonsAmount"] == 0


def test_the_average_leaves_out_courses_nobody_ever_paid_for(school):
    """An unpaid course is not a cheap course, and would drag the average below
    every price the school actually charges."""

    _pay(_enroll(school), amount=2000)
    _pay(_enroll(school), amount=4000)
    _enroll(school)
    _enroll(school)

    economics = build_managerial_finance(school)["economics"]

    assert economics["enrollmentCount"] == 4
    assert economics["paidEnrollmentCount"] == 2
    # 6000 over the two that paid, not over all four.
    assert economics["averageEnrollmentValue"] == 3000


def test_the_average_is_null_rather_than_zero_when_nobody_has_paid(school):
    _enroll(school)

    economics = build_managerial_finance(school)["economics"]

    assert economics["averageEnrollmentValue"] is None
    assert economics["enrollmentCount"] == 1


def test_the_instalment_share_counts_courses_not_instalments(school):
    with_plan = _enroll(school)
    for month in range(3):
        CourseInstallment.objects.create(
            enrollment=with_plan,
            amount=500,
            due_on=date(2026, 3 + month, 1),
        )
    _enroll(school)
    _enroll(school)
    _enroll(school)

    economics = build_managerial_finance(school)["economics"]

    assert economics["installmentEnrollmentCount"] == 1
    assert economics["installmentShare"] == 25


def test_a_refunded_payment_reduces_revenue_rather_than_removing_it(school):
    enrollment = _enroll(school)
    _pay(enrollment, amount=3000, refunded=1000)

    economics = build_managerial_finance(school)["economics"]

    assert economics["averageEnrollmentValue"] == 2000


def test_the_tile_and_the_average_count_the_same_paid_courses(school):
    """A course counts as paid when paid in full, in both places; a refunded one is named apart."""
    owner = create_user("mf-parity@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    # Priced like the checkout, so "paid in full" is the course's settlement, not any money at all.
    _pay(_enroll(school, total_price=3000), amount=3000)
    _pay(
        _enroll(school, total_price=2000),
        amount=2000,
        refunded=500,
        status=CoursePaymentStatus.PARTIALLY_REFUNDED,
    )
    _enroll(school, total_price=3000)
    client = authenticated_client(owner)

    summary = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/").json()["summary"]
    economics = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/"
    ).json()["economics"]

    assert summary["paidCount"] == 1
    assert economics["paidEnrollmentCount"] == summary["paidCount"]
    assert economics["partlyPaidEnrollmentCount"] == 1
    assert economics["enrollmentCount"] == 3
    # 3000 and the 1500 kept from the refunded course, over the two that paid.
    assert economics["averageEnrollmentValue"] == 2250


def test_settlements_separate_what_is_owed_from_what_arrived(school):
    account = _seller_account(school)
    for status, amount in (
        (PaymentPayoutStatus.DRAFT, 100),
        (PaymentPayoutStatus.PENDING, 200),
        (PaymentPayoutStatus.PAID, 900),
        (PaymentPayoutStatus.CANCELLED, 5000),
    ):
        PaymentPayout.objects.create(
            seller_account=account,
            status=status,
            period_start=date(2026, 7, 1),
            period_end=date(2026, 7, 31),
            payout_amount=amount,
            paid_at=timezone.now() if status == PaymentPayoutStatus.PAID else None,
        )

    settlements = build_managerial_finance(school)["settlements"]

    # A draft payout and a scheduled one are the same thing from the school's
    # side: money it does not have yet.
    assert settlements["inProgressAmount"] == 300
    assert settlements["inProgressCount"] == 2
    assert settlements["paidAmount"] == 900
    # A cancelled payout is neither owed nor received.
    assert settlements["paidCount"] == 1
    assert settlements["lastPaidAt"] is not None


def test_one_school_never_sees_another_schools_money(school):
    other = create_school("OSK Obok")
    _pay(_enroll(other), amount=5000, refunded=1000)

    payload = build_managerial_finance(school)

    assert payload["refunds"]["amount"] == 0
    assert payload["economics"]["averageEnrollmentValue"] is None


def test_one_school_settlements_do_not_leak_into_another(school):
    other = create_school("OSK Obok")
    PaymentPayout.objects.create(
        seller_account=_seller_account(other),
        status=PaymentPayoutStatus.PAID,
        period_start=date(2026, 7, 1),
        period_end=date(2026, 7, 31),
        payout_amount=7777,
        paid_at=timezone.now(),
    )

    assert build_managerial_finance(school)["settlements"]["paidAmount"] == 0
    assert build_managerial_finance(other)["settlements"]["paidAmount"] == 7777


def test_the_endpoint_answers_for_a_finance_reader(school):
    owner = create_user("mf-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _pay(_enroll(school), amount=2500)
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/")

    assert response.status_code == 200
    assert response.json()["economics"]["averageEnrollmentValue"] == 2500


def test_a_reader_without_the_finance_permission_is_refused(school):
    instructor = create_user("mf-instructor@example.com")
    create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/")

    assert response.status_code == 403


@pytest.mark.parametrize(
    "scope",
    [SchoolStaffDataScope.BRANCHES, SchoolStaffDataScope.OWN],
)
def test_a_narrower_scope_is_refused_with_the_reason_named(school, scope):
    """`finances:view` says nothing about reach, and payouts and complaints cannot be narrowed,
    so a narrower reader gets a refusal that says why.
    """
    reader = create_user(f"mf-narrow-{scope.lower()}@example.com")
    # An office-shaped set: the owner's school-wide keys with a narrower scope are a contradiction
    # the product refuses (`reject_scope_contradiction`).
    create_membership(
        reader,
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewFinances": True},
        categories=["B"],
        data_scope=scope,
    )
    _pay(_enroll(school), amount=2500)
    client = authenticated_client(reader)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/")

    assert response.status_code == 403
    assert response.data["codes"] == "school_wide_scope_required"


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("mf-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/")

    assert response.status_code in (403, 404)


def test_a_course_paid_in_instalments_owes_only_what_is_left(school):
    owner = create_user("mf-instalments@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = _enroll(school, total_price=4200)
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1000, due_on=date(2026, 9, 1), paid_at=timezone.now()
    )
    CourseInstallment.objects.create(enrollment=enrollment, amount=3200, due_on=date(2027, 1, 1))

    body = (
        authenticated_client(owner)
        .get(f"/api/v1/schools/memberships/{school.uuid}/finances/")
        .json()
    )

    row = next(row for row in body["payments"] if row["enrollmentUuid"] == str(enrollment.uuid))
    assert row["outstandingAmount"] == 3200
    assert body["summary"]["outstandingAmount"] == 3200


def test_an_instalment_paid_this_month_is_revenue_on_every_card(school):
    """A course added in the panel has no checkout, and the money it received is still revenue."""
    owner = create_user("mf-revenue@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = _enroll(school, offer=_offer(school, name="Kurs z ratami"), total_price=4200)
    enrollment.prepaid_before_import = 500
    enrollment.save(update_fields=["prepaid_before_import"])
    today = timezone.localdate()
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1000, due_on=today, paid_at=timezone.now()
    )
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=2700, due_on=today + timedelta(days=60)
    )
    client = authenticated_client(owner)
    base = f"/api/v1/schools/memberships/{school.uuid}"

    finances = client.get(f"{base}/finances/").json()
    managerial = client.get(f"{base}/finances/managerial/").json()
    dashboard = client.get(f"{base}/dashboard/").json()

    # Money paid before import has no month, so it reaches the total and no chart.
    assert finances["summary"]["monthlyRevenue"] == 1000
    assert finances["summary"]["totalRevenue"] == 1500
    assert [month["revenue"] for month in finances["monthlyRevenue"]] == [
        1000 if index == today.month else 0 for index in range(1, 13)
    ]
    assert dashboard["finances"][today.month - 1]["revenue"] == 1000
    (category,) = finances["categoryTotals"]
    (by_offer,) = managerial["revenueByOffer"]
    assert category["revenue"] == by_offer["revenue"] == 1500
    assert category["paymentsCount"] == by_offer["paymentsCount"] == 1
    assert "receipts" not in finances["payments"][0]


def test_category_and_offer_payment_counts_agree_for_the_same_amount(school):
    """Two cards showing one amount must not show two different numbers of payments."""
    owner = create_user("mf-counts@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    offer = _offer(school, name="Kurs standardowy", price=3000)
    _pay(_enroll(school, offer=offer), amount=3000)
    _pay(
        _enroll(school, offer=offer),
        amount=3000,
        refunded=500,
        status=CoursePaymentStatus.PARTIALLY_REFUNDED,
    )
    _pay(_enroll(school, offer=offer), amount=3000, status=CoursePaymentStatus.FAILED)
    _enroll(school, offer=offer, total_price=3000)
    client = authenticated_client(owner)

    finances = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/").json()
    managerial = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/managerial/"
    ).json()

    category_b = next(item for item in finances["categoryTotals"] if item["category"] == "B")
    (by_offer,) = managerial["revenueByOffer"]
    assert category_b["revenue"] == by_offer["revenue"] == 5500
    assert category_b["paymentsCount"] == by_offer["paymentsCount"] == 2
    # The unpaid course is still owed, it just is not a payment.
    assert category_b["outstandingAmount"] > 0
