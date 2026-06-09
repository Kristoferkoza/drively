from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentProvider,
    PaymentScenario,
)
from apps.payments.models import PaymentCheckoutSession, PaymentPayout, PaymentProduct
from apps.payments.services import ensure_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_school_finances_overview_lists_payments_and_summaries():
    manager = create_user("finance-manager@example.com")
    paid_student = create_user("finance-paid@example.com", first_name="Jan", last_name="Kowalski")
    missing_student = create_user(
        "finance-missing@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    school = create_school("OSK Finanse")
    category_b = get_category("B")
    category_a = get_category("A")
    offer_b = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        name="Kurs B",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    offer_a = SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        name="Kurs A",
        base_price=2600,
        theory_hours=30,
        practice_hours=20,
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    paid_enrollment = CourseEnrollment.objects.create(
        user=paid_student,
        school=school,
        course_offer=offer_b,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    payment = CoursePayment.objects.create(
        user=paid_student,
        course_offer=offer_b,
        enrollment=paid_enrollment,
        amount=3200,
        provider_reference="DEMO-FINANCE-PAID",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    payment_product = PaymentProduct.objects.create(
        code="finance-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    seller_account = ensure_school_seller_account(school)
    PaymentCheckoutSession.objects.create(
        user=paid_student,
        product=payment_product,
        provider=PaymentProvider.DEMO,
        provider_reference=payment.provider_reference,
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=3200,
        platform_fee_amount=64,
        seller_amount=3136,
        seller_account=seller_account,
        platform_commission_rate="2.00",
        completed_at=timezone.now(),
    )
    PaymentPayout.objects.create(
        seller_account=seller_account,
        status=PaymentPayoutStatus.PAID,
        period_start=date(2026, 1, 1),
        period_end=date(2026, 1, 31),
        gross_amount=1000,
        platform_fee_amount=20,
        seller_amount=980,
        payout_amount=980,
        paid_at=timezone.now(),
    )
    CourseEnrollment.objects.create(
        user=missing_student,
        school=school,
        course_offer=offer_a,
        category="A",
        course_label="Kurs A",
        status="ACTIVE",
        started_at=date(2026, 1, 12),
        total_price=2600,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    assert response.data["summary"]["totalRevenue"] == 3200
    assert response.data["summary"]["totalPlatformFeeAmount"] == 64
    assert response.data["summary"]["totalSellerAmount"] == 3136
    assert response.data["summary"]["outstandingAmount"] == 2600
    assert response.data["summary"]["paidCount"] == 1
    assert response.data["summary"]["overdueCount"] == 1
    assert response.data["settlement"]["sellerName"] == school.name
    assert response.data["settlement"]["grossAmount"] == 3200
    assert response.data["settlement"]["platformFeeAmount"] == 64
    assert response.data["settlement"]["sellerAmount"] == 3136
    assert response.data["settlement"]["paidPayoutAmount"] == 980
    assert response.data["settlement"]["pendingPayoutAmount"] == 2156
    assert response.data["settlement"]["lastPayout"]["status"] == "PAID"
    assert {item["status"] for item in response.data["payments"]} == {
        "SUCCEEDED",
        "MISSING",
    }
    paid_payment = next(
        item for item in response.data["payments"] if item["status"] == "SUCCEEDED"
    )
    assert paid_payment["platformFeeAmount"] == 64
    assert paid_payment["sellerAmount"] == 3136
    assert response.data["paymentsTotalCount"] == 2
    assert {item["category"] for item in response.data["categoryTotals"]} == {"A", "B"}
    category_b_total = next(
        item for item in response.data["categoryTotals"] if item["category"] == "B"
    )
    assert category_b_total["platformFeeAmount"] == 64
    assert category_b_total["sellerAmount"] == 3136

    filtered_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"status": "MISSING"},
    )
    assert filtered_response.status_code == 200
    assert len(filtered_response.data["payments"]) == 1
    assert filtered_response.data["paymentsTotalCount"] == 1
    assert filtered_response.data["payments"][0]["studentName"] == "Anna Nowak"


def test_school_finances_overview_paginates_payments_without_limiting_summary():
    manager = create_user("finance-pagination-manager@example.com")
    school = create_school("OSK Paginacja Finansów")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=3000,
        theory_hours=30,
        practice_hours=30,
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )

    for index in range(3):
        student = create_user(
            f"finance-pagination-student-{index}@example.com",
            first_name=f"Kursant{index}",
            last_name="Finanse",
        )
        CourseEnrollment.objects.create(
            user=student,
            school=school,
            course_offer=offer,
            category="B",
            course_label=f"Kurs B {index}",
            status="ACTIVE",
            started_at=date(2026, 1, 10 + index),
            total_price=3000 + index,
        )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"limit": 1, "offset": 1},
    )

    assert response.status_code == 200
    assert response.data["paymentsTotalCount"] == 3
    assert len(response.data["payments"]) == 1
    assert (
        response.data["payments"][0]["studentEmail"]
        == "finance-pagination-student-1@example.com"
    )
    assert response.data["summary"]["overdueCount"] == 3
    assert response.data["summary"]["outstandingAmount"] == 9003


def test_school_finances_export_requires_finance_permission():
    manager = create_user("finance-export-manager@example.com")
    viewer = create_user("finance-export-viewer@example.com")
    student = create_user("finance-export-student@example.com")
    school = create_school("OSK Eksport Finansów")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewStudents": True},
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=3200,
        provider_reference="DEMO-FINANCE-EXPORT",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/export/"
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/export/"
    )

    assert response.status_code == 200
    assert response["Content-Type"].startswith("text/csv")
    assert "Kursant" in response.content.decode("utf-8-sig")


def test_school_finance_settlement_lists_transactions_and_requests_payout():
    manager = create_user("settlement-manager@example.com")
    student = create_user("settlement-student@example.com")
    school = create_school("OSK Rozliczenia")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    product = PaymentProduct.objects.create(
        code="settlement-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    seller_account = ensure_school_seller_account(school)
    PaymentCheckoutSession.objects.create(
        user=student,
        product=product,
        provider=PaymentProvider.DEMO,
        provider_reference="DEMO-SETTLEMENT-PAID",
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4000,
        platform_fee_amount=80,
        seller_amount=3920,
        seller_account=seller_account,
        platform_commission_rate="2.00",
        source_type="course_enrollment",
        source_label="Kurs kategorii B",
        completed_at=timezone.now(),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    details_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/settlement/"
    )

    assert details_response.status_code == 200
    assert details_response.data["summary"]["pendingPayoutAmount"] == 3920
    assert details_response.data["summary"]["scheduledPayoutAmount"] == 0
    assert details_response.data["transactionsTotalCount"] == 1
    assert details_response.data["transactions"][0]["sellerAmount"] == 3920

    payout_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/finances/payout-request/",
        {"notes": "Proszę o wypłatę po rozliczeniu miesiąca."},
        format="json",
    )

    assert payout_response.status_code == 201
    assert payout_response.data["payout"]["status"] == "PENDING"
    assert payout_response.data["payout"]["payoutAmount"] == 3920
    assert (
        payout_response.data["payout"]["notes"]
        == "Proszę o wypłatę po rozliczeniu miesiąca."
    )
    assert payout_response.data["settlement"]["scheduledPayoutAmount"] == 3920
    assert payout_response.data["settlement"]["pendingPayoutAmount"] == 0
    assert PaymentPayout.objects.filter(
        seller_account=seller_account,
        status=PaymentPayoutStatus.PENDING,
        payout_amount=3920,
    ).exists()


def test_school_finance_payout_request_requires_available_balance():
    manager = create_user("empty-settlement-manager@example.com")
    school = create_school("OSK Brak Sald")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/finances/payout-request/",
        {},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["code"] == "payout-not-available"
