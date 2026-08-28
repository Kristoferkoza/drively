"""FIN-01: refunds must be visible and consistent on the schools side.

The refund ledger lives in apps.payments; these tests pin the mirror onto
CoursePayment (signal + service) and the no-contradiction guarantee between
the finance summary and the settlement in one response.
"""

from datetime import date

import pytest
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentProductType,
    PaymentProvider,
    PaymentRefundType,
    PaymentScenario,
)
from apps.payments.models import PaymentCheckoutSession, PaymentProduct
from apps.payments.refunds import create_refund_for_session
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    CoursePaymentStatus,
    SchoolCourseOffer,
)
from apps.schools.models.choices import SchoolStaffDataScope
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    get_category,
)
from tests.payments.helpers import settle_refund

pytestmark = pytest.mark.django_db


def create_paid_enrollment(
    *,
    school,
    offer,
    student,
    provider_reference,
    amount,
    platform_fee_amount,
    payment_product,
    provider_fee_amount=0,
):
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        course_offer=offer,
        category=offer.category.code,
        course_label=offer.name,
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=amount,
    )
    payment = CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=amount,
        provider_reference=provider_reference,
        status=CoursePaymentStatus.SUCCEEDED,
        paid_at=timezone.now(),
    )
    session = PaymentCheckoutSession.objects.create(
        user=student,
        product=payment_product,
        provider=PaymentProvider.DEMO,
        provider_reference=provider_reference,
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=amount,
        platform_fee_amount=platform_fee_amount,
        provider_fee_amount=provider_fee_amount,
        seller_amount=amount - platform_fee_amount,
        seller_account=ensure_school_seller_account(school),
        platform_commission_rate="1.50",
        completed_at=timezone.now(),
    )
    return enrollment, payment, session


def create_finance_fixture():
    manager = create_user("refund-manager@example.com")
    student = create_user("refund-student@example.com", first_name="Jan", last_name="Zwrotny")
    kept_student = create_user("refund-kept@example.com", first_name="Anna", last_name="Opłacona")
    school = create_school("OSK Zwroty")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs B",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True, "canViewStudents": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    payment_product = PaymentProduct.objects.create(
        code="refund-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    refunded = create_paid_enrollment(
        school=school,
        offer=offer,
        student=student,
        provider_reference="DEMO-REFUND-FULL",
        amount=3200,
        platform_fee_amount=48,
        provider_fee_amount=38,
        payment_product=payment_product,
    )
    kept = create_paid_enrollment(
        school=school,
        offer=offer,
        student=kept_student,
        provider_reference="DEMO-REFUND-KEPT",
        amount=2600,
        platform_fee_amount=39,
        provider_fee_amount=31,
        payment_product=payment_product,
    )
    return manager, school, refunded, kept


def test_refund_service_mirrors_course_payment_state():
    _manager, _school, (enrollment, payment, session), _kept = create_finance_fixture()

    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=700,
            reason="Korekta",
        )
    )

    payment.refresh_from_db()
    assert payment.status == CoursePaymentStatus.PARTIALLY_REFUNDED
    assert payment.refunded_amount == 700
    assert payment.refunded_at is not None

    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Rezygnacja",
        )
    )

    payment.refresh_from_db()
    assert payment.status == CoursePaymentStatus.REFUNDED
    assert payment.refunded_amount == 3200


def test_finances_overview_has_no_summary_settlement_contradiction():
    manager, school, (enrollment, payment, session), _kept = create_finance_fixture()
    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Rezygnacja z kursu",
        )
    )

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    summary = response.data["summary"]
    settlement = response.data["settlement"]

    # The two blocks of the same response must tell one story. "Owed to
    # school" nets both costs (QA-FIN-001), which on the settlement side is
    # providerNetAmount, not the pre-provider-fee sellerAmount.
    assert summary["totalRevenue"] == 2600
    assert summary["totalSellerAmount"] == settlement["providerNetAmount"]
    assert summary["totalPlatformFeeAmount"] == settlement["platformFeeAmount"]
    assert settlement["grossAmount"] == 2600

    # A fully refunded course is a receivable again, not a paid one.
    assert summary["outstandingAmount"] == 3200
    assert summary["paidCount"] == 1
    assert summary["overdueCount"] == 1

    refunded_row = next(item for item in response.data["payments"] if item["status"] == "REFUNDED")
    assert refunded_row["refundedAmount"] == 3200
    assert refunded_row["outstandingAmount"] == 3200
    assert refunded_row["sellerAmount"] == 0
    assert refunded_row["refundedAt"] is not None

    monthly_total = sum(item["revenue"] for item in response.data["monthlyRevenue"])
    assert monthly_total == 2600

    filtered = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"status": "REFUNDED"},
    )
    assert filtered.status_code == 200
    assert filtered.data["paymentsTotalCount"] == 1
    assert filtered.data["payments"][0]["studentName"] == "Jan Zwrotny"


def test_partial_refund_keeps_net_revenue_and_outstanding():
    manager, school, (enrollment, payment, session), _kept = create_finance_fixture()
    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=700,
            reason="Korekta",
        )
    )

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    summary = response.data["summary"]
    assert summary["totalRevenue"] == 3200 - 700 + 2600
    assert summary["totalSellerAmount"] == response.data["settlement"]["providerNetAmount"]
    assert summary["outstandingAmount"] == 700
    assert summary["overdueCount"] == 1
    row = next(item for item in response.data["payments"] if item["status"] == "PARTIALLY_REFUNDED")
    assert row["refundedAmount"] == 700
    assert row["outstandingAmount"] == 700
    # QA-FIN-001, the refund-adjusted half of the same invariant: a partial
    # refund with a non-zero provider fee must still net both costs.
    assert (
        row["amount"] - row["refundedAmount"] - row["platformFeeAmount"] - row["providerFeeAmount"]
        == row["sellerAmount"]
    )


def test_students_roster_filters_and_reports_refunded_payment():
    manager, school, (enrollment, payment, session), _kept = create_finance_fixture()
    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Rezygnacja",
        )
    )

    client = authenticated_client(manager)

    filtered = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/",
        {"paymentStatus": "REFUNDED"},
    )
    assert filtered.status_code == 200
    items = filtered.data["items"] if "items" in filtered.data else filtered.data
    assert len(items) == 1
    roster_payment = items[0]["payment"]
    assert roster_payment["status"] == "REFUNDED"
    assert roster_payment["refundedAmount"] == 3200
    assert roster_payment["refundedAt"] is not None

    detail = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")
    assert detail.status_code == 200
    risk_codes = {risk["code"] for risk in detail.data["risks"]}
    assert "PAYMENT_REFUNDED" in risk_codes
    ledger = detail.data["payments"]
    assert ledger[0]["refundedAmount"] == 3200
    timeline_types = {event["type"] for event in detail.data["timeline"]}
    assert "PAYMENT_SUCCEEDED" in timeline_types
    assert "PAYMENT_REFUNDED" in timeline_types


def test_my_courses_shows_refund_to_student():
    _manager, _school, (enrollment, payment, session), _kept = create_finance_fixture()
    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Rezygnacja",
        )
    )

    client = authenticated_client(enrollment.user)
    response = client.get("/api/v1/schools/my-courses/")

    assert response.status_code == 200
    course = next(item for item in response.data if item["uuid"] == str(enrollment.uuid))
    assert course["payment"]["status"] == "REFUNDED"
    assert course["payment"]["refundedAmount"] == 3200
    assert course["payment"]["refundedAt"] is not None
