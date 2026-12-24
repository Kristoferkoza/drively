import csv
import io
from datetime import date

import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentPromotionDiscountType,
    PaymentProvider,
    PaymentScenario,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentPayout,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentSellerAccount,
)
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.schools.models import (
    CoursePayment,
    SchoolCourseOffer,
    SchoolStaffDataScope,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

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
    )
    offer_a = SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        name="Kurs A",
        base_price=2600,
        practice_hours=20,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True, "canViewStudents": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    paid_enrollment = create_enrollment(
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
        product_type=payment_product.product_type,
        access_mode=payment_product.access_mode,
        provider=PaymentProvider.DEMO,
        provider_reference=payment.provider_reference,
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=3200,
        platform_fee_amount=48,
        seller_amount=3152,
        seller_account=seller_account,
        platform_commission_rate="1.50",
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
    create_enrollment(
        user=missing_student,
        school=school,
        course_offer=offer_a,
        category="A",
        course_label="Kurs A",
        status="ACTIVE",
        started_at=date(2026, 1, 12),
        total_price=2600,
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    assert response.data["summary"]["totalRevenue"] == 3200
    assert response.data["summary"]["totalPlatformFeeAmount"] == 48
    assert response.data["summary"]["totalSellerAmount"] == 3152
    assert response.data["summary"]["outstandingAmount"] == 2600
    assert response.data["summary"]["paidCount"] == 1
    assert response.data["summary"]["overdueCount"] == 1
    assert response.data["settlement"]["sellerName"] == school.name
    assert response.data["settlement"]["grossAmount"] == 3200
    assert response.data["settlement"]["platformFeeAmount"] == 48
    assert response.data["settlement"]["sellerAmount"] == 3152
    assert response.data["settlement"]["providerPaidAmount"] == 980
    # The payout settles none of the sales, so the sale stays pending beside the operator's 980.
    assert response.data["settlement"]["operatorDifferenceAmount"] == -980
    assert response.data["settlement"]["providerPendingAmount"] == 3152
    assert response.data["settlement"]["lastProviderPayout"]["status"] == "PAID"
    assert {item["status"] for item in response.data["payments"]} == {
        "SUCCEEDED",
        "MISSING",
    }
    paid_payment = next(item for item in response.data["payments"] if item["status"] == "SUCCEEDED")
    assert paid_payment["platformFeeAmount"] == 48
    assert paid_payment["sellerAmount"] == 3152
    assert response.data["paymentsTotalCount"] == 2
    assert {item["category"] for item in response.data["categoryTotals"]} == {"A", "B"}
    category_b_total = next(
        item for item in response.data["categoryTotals"] if item["category"] == "B"
    )
    assert category_b_total["platformFeeAmount"] == 48
    assert category_b_total["sellerAmount"] == 3152

    filtered_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"status": "MISSING"},
    )
    assert filtered_response.status_code == 200
    assert len(filtered_response.data["payments"]) == 1
    assert filtered_response.data["paymentsTotalCount"] == 1
    assert filtered_response.data["payments"][0]["studentName"] == "Anna Nowak"


def test_owed_to_school_nets_out_the_provider_fee_shown_next_to_it():
    """The "Nalezne szkole" row has to net both costs the same row shows,
    or the row does not sum to itself and an accountant reconciling the CSV
    gets a different number than the column."""
    manager = create_user("finance-provider-fee-manager@example.com")
    student = create_user(
        "finance-provider-fee-student@example.com", first_name="Ola", last_name="Kowalska"
    )
    school = create_school("OSK Oplata Operatora")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=4960,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=4960,
    )
    payment = CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=4960,
        provider_reference="DEMO-FINANCE-PROVIDER-FEE",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    payment_product = PaymentProduct.objects.create(
        code="finance-provider-fee-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    seller_account = ensure_school_seller_account(school)
    PaymentCheckoutSession.objects.create(
        user=student,
        product=payment_product,
        product_type=payment_product.product_type,
        access_mode=payment_product.access_mode,
        provider=PaymentProvider.DEMO,
        provider_reference=payment.provider_reference,
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4960,
        platform_fee_amount=248,
        provider_fee_amount=60,
        seller_amount=4712,
        seller_account=seller_account,
        platform_commission_rate="5.00",
        completed_at=timezone.now(),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    paid_payment = next(item for item in response.data["payments"] if item["status"] == "SUCCEEDED")
    assert paid_payment["providerFeeAmount"] == 60
    assert paid_payment["sellerAmount"] == 4652
    assert (
        paid_payment["amount"]
        - paid_payment["platformFeeAmount"]
        - paid_payment["providerFeeAmount"]
        == paid_payment["sellerAmount"]
    )
    assert response.data["summary"]["totalSellerAmount"] == 4652
    category_total = next(
        item for item in response.data["categoryTotals"] if item["category"] == "B"
    )
    assert category_total["sellerAmount"] == 4652


def test_a_drively_promotion_code_is_visible_on_the_schools_own_row():
    """The school does not decide a Drively promotion code, so at
    minimum it has to see, on its own row, that a discount happened and how
    large it was."""
    manager = create_user("finance-promo-manager@example.com")
    student = create_user(
        "finance-promo-student@example.com", first_name="Kuba", last_name="Rabatowy"
    )
    school = create_school("OSK Kod Promocyjny")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=5000,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=5000,
    )
    payment = CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=4500,
        provider_reference="DEMO-FINANCE-PROMO",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    payment_product = PaymentProduct.objects.create(
        code="finance-promo-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    promotion_code = PaymentPromotionCode.objects.create(
        code="DRIVELY10",
        name="10% od Drively",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="10.00",
    )
    seller_account = ensure_school_seller_account(school)
    PaymentCheckoutSession.objects.create(
        user=student,
        product=payment_product,
        product_type=payment_product.product_type,
        access_mode=payment_product.access_mode,
        provider=PaymentProvider.DEMO,
        provider_reference=payment.provider_reference,
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4500,
        platform_fee_amount=225,
        seller_amount=4275,
        promotion_code=promotion_code,
        promotion_code_snapshot={"code": "DRIVELY10"},
        promotion_discount_amount=500,
        seller_account=seller_account,
        platform_commission_rate="5.00",
        completed_at=timezone.now(),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    paid_payment = next(item for item in response.data["payments"] if item["status"] == "SUCCEEDED")
    assert paid_payment["promotionCode"] == "DRIVELY10"
    assert paid_payment["promotionDiscountAmount"] == 500

    export = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")
    assert export.status_code == 200
    rows = list(csv.DictReader(io.StringIO(export.content.decode("utf-8-sig"))))
    promo_row = next(row for row in rows if row["Kod promocyjny"] == "DRIVELY10")
    assert promo_row["Rabat"] == "500"


def test_a_failed_payment_never_shows_a_promotion_discount():
    """A code applied to an abandoned checkout never moved any
    money, so it must not inflate the school's Rabat total."""
    manager = create_user("finance-promo-failed-manager@example.com")
    student = create_user(
        "finance-promo-failed-student@example.com", first_name="Ola", last_name="Nieudana"
    )
    school = create_school("OSK Kod Promocyjny Nieudany")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=5000,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=5000,
    )
    payment = CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=4500,
        provider_reference="DEMO-FINANCE-PROMO-FAILED",
        status="FAILED",
    )
    payment_product = PaymentProduct.objects.create(
        code="finance-promo-failed-course-enrollment",
        name="Zapis na kurs",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    promotion_code = PaymentPromotionCode.objects.create(
        code="DRIVELY20",
        name="20% od Drively",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
    )
    seller_account = ensure_school_seller_account(school)
    PaymentCheckoutSession.objects.create(
        user=student,
        product=payment_product,
        product_type=payment_product.product_type,
        access_mode=payment_product.access_mode,
        provider=PaymentProvider.DEMO,
        provider_reference=payment.provider_reference,
        scenario=PaymentScenario.FAILURE,
        status=CheckoutSessionStatus.FAILED,
        amount=4500,
        promotion_code=promotion_code,
        promotion_code_snapshot={"code": "DRIVELY20"},
        promotion_discount_amount=1000,
        seller_account=seller_account,
        platform_commission_rate="5.00",
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    failed_payment = next(item for item in response.data["payments"] if item["status"] == "FAILED")
    assert failed_payment["promotionCode"] == ""
    assert failed_payment["promotionDiscountAmount"] == 0

    export = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")
    assert export.status_code == 200
    rows = list(csv.DictReader(io.StringIO(export.content.decode("utf-8-sig"))))
    failed_row = next(row for row in rows if row["Status"] == "Odrzucona")
    assert failed_row["Kod promocyjny"] == ""
    assert failed_row["Rabat"] == "0"


def test_school_finances_overview_paginates_payments_without_limiting_summary():
    manager = create_user("finance-pagination-manager@example.com")
    school = create_school("OSK Paginacja Finansów")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=3000,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True, "canViewStudents": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    for index in range(3):
        student = create_user(
            f"finance-pagination-student-{index}@example.com",
            first_name=f"Kursant{index}",
            last_name="Finanse",
        )
        create_enrollment(
            user=student,
            school=school,
            course_offer=offer,
            category="B",
            course_label=f"Kurs B {index}",
            status="ACTIVE",
            started_at=date(2026, 1, 10 + index),
            total_price=3000 + index,
        )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"limit": 1, "offset": 1},
    )

    assert response.status_code == 200
    assert response.data["paymentsTotalCount"] == 3
    assert len(response.data["payments"]) == 1
    assert (
        response.data["payments"][0]["studentEmail"] == "finance-pagination-student-1@example.com"
    )
    assert response.data["summary"]["overdueCount"] == 3
    assert response.data["summary"]["outstandingAmount"] == 9003


def test_the_overview_hides_who_paid_from_a_bookkeeper_without_the_student_list():
    school = create_school("OSK Same Finanse")
    bookkeeper = create_user("finance-only@example.com")
    create_membership(
        bookkeeper, school, {"canViewFinances": True}, data_scope=SchoolStaffDataScope.SCHOOL
    )
    create_enrollment(
        user=create_user("hidden-payer@example.com", first_name="Ewa", last_name="Ukryta"),
        school=school,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )

    response = authenticated_client(bookkeeper).get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/"
    )

    assert response.status_code == 200
    [payment] = response.data["payments"]
    assert payment["totalPrice"] == 3200
    assert payment["studentName"] == ""
    assert payment["studentEmail"] == ""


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
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    create_membership(viewer, school, {"canViewStudents": True})
    enrollment = create_enrollment(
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

    client = authenticated_client(viewer)
    forbidden_response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")
    assert forbidden_response.status_code == 403

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")

    assert response.status_code == 200
    assert response["Content-Type"].startswith("text/csv")
    assert "Kursant" in response.content.decode("utf-8-sig")


def test_finance_csv_export_reconciles_with_overview_totals():
    # The export and the screen come from the same rows (build_school_finance_rows),
    # so the file must add up to the overview summary.
    manager = create_user("finance-reconcile-manager@example.com")
    paid_student = create_user("finance-reconcile-paid@example.com")
    missing_student = create_user("finance-reconcile-missing@example.com")
    school = create_school("OSK Rekoncyliacja")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs B",
        base_price=3200,
    )
    create_membership(
        manager,
        school,
        {"canViewFinances": True, "canViewStudents": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    paid_enrollment = create_enrollment(
        user=paid_student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=paid_student,
        course_offer=offer,
        enrollment=paid_enrollment,
        amount=3200,
        provider_reference="DEMO-RECONCILE-PAID",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    create_enrollment(
        user=missing_student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 12),
        total_price=2600,
    )

    client = authenticated_client(manager)

    overview = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")
    assert overview.status_code == 200
    summary = overview.data["summary"]

    export = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")
    assert export.status_code == 200
    rows = list(csv.DictReader(io.StringIO(export.content.decode("utf-8-sig"))))

    # The file covers the same population as the paginated overview total.
    assert len(rows) == overview.data["paymentsTotalCount"]
    # Receivables in the file add up to the summary's outstanding total.
    assert sum(int(row["Zaleglosc"]) for row in rows) == summary["outstandingAmount"]
    # Gross minus refunds across the file equals the summary revenue.
    assert (
        sum(
            int(row["Kwota brutto"]) - int(row["Zwrocono"])
            for row in rows
            if row["Status"] == "Opłacona"
        )
        == summary["totalRevenue"]
    )


def test_school_finance_settlement_lists_provider_transactions_and_payouts():
    manager = create_user("settlement-manager@example.com")
    student = create_user("settlement-student@example.com")
    school = create_school("OSK Rozliczenia")
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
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
        product_type=product.product_type,
        access_mode=product.access_mode,
        provider=PaymentProvider.DEMO,
        provider_reference="DEMO-SETTLEMENT-PAID",
        scenario=PaymentScenario.SUCCESS,
        status=CheckoutSessionStatus.SUCCEEDED,
        amount=4000,
        platform_fee_amount=60,
        seller_amount=3940,
        seller_account=seller_account,
        platform_commission_rate="1.50",
        source_type="course_enrollment",
        source_label="Kurs kategorii B",
        completed_at=timezone.now(),
    )

    client = authenticated_client(manager)

    details_response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/settlement/")

    assert details_response.status_code == 200
    assert details_response.data["summary"]["provider"] == "DEMO"
    assert details_response.data["summary"]["settlementModel"] == "PROVIDER_SPLIT"
    assert details_response.data["summary"]["payoutsManagedByProvider"] is True
    assert details_response.data["summary"]["providerPendingAmount"] == 3940
    assert details_response.data["summary"]["providerScheduledAmount"] == 0
    assert details_response.data["providerPayoutsTotalCount"] == 0
    assert details_response.data["transactionsTotalCount"] == 1
    assert details_response.data["transactions"][0]["sellerAmount"] == 3940


def test_school_finance_does_not_accept_drively_payout_requests():
    manager = create_user("empty-settlement-manager@example.com")
    school = create_school("OSK Brak Sald")
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/finances/payout-request/",
        {},
        format="json",
    )

    assert response.status_code == 404


def _school_wide_finance_client(email, school_name):
    manager = create_user(email)
    school = create_school(school_name)
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    return authenticated_client(manager), school


@override_settings(FEATURE_MARKETPLACE=False)
def test_with_the_marketplace_off_no_finance_read_hands_out_settlements():
    client, school = _school_wide_finance_client(
        "bez-marketplace@example.com", "OSK Bez Marketplace"
    )
    base = f"/api/v1/schools/memberships/{school.uuid}/finances"

    assert client.get(f"{base}/settlement/").status_code == 404
    assert client.get(f"{base}/").data["settlement"] is None
    assert client.get(f"{base}/managerial/").data["settlements"] is None
    assert not PaymentSellerAccount.objects.exists()


@override_settings(FEATURE_MARKETPLACE=True)
def test_reading_settlements_does_not_create_a_seller_account():
    client, school = _school_wide_finance_client("tylko-odczyt@example.com", "OSK Tylko Odczyt")
    base = f"/api/v1/schools/memberships/{school.uuid}/finances"

    settlement = client.get(f"{base}/settlement/")
    overview = client.get(f"{base}/")
    managerial = client.get(f"{base}/managerial/")

    assert settlement.status_code == 200
    assert settlement.data["providerPayouts"] == []
    assert overview.data["settlement"]["sellerAccountUuid"] is None
    assert managerial.data["settlements"]["paidAmount"] == 0
    assert not PaymentSellerAccount.objects.exists()


def test_school_finances_sort_the_whole_list_before_cutting_a_page():
    client, school = _school_wide_finance_client(
        "finance-sort-manager@example.com", "OSK Sortowanie Finansów"
    )
    offer = SchoolCourseOffer.objects.create(
        school=school, category=get_category("B"), name="Kurs B", base_price=3000
    )
    # Nothing is paid, so each arrears is the course price.
    for index, total_price in enumerate((3000, 5000, 4000)):
        create_enrollment(
            user=create_user(f"finance-sort-student-{index}@example.com"),
            school=school,
            course_offer=offer,
            category="B",
            course_label="Kurs B",
            status="ACTIVE",
            started_at=date(2026, 1, 10 + index),
            total_price=total_price,
        )
    url = f"/api/v1/schools/memberships/{school.uuid}/finances/"

    def outstanding(**params):
        response = client.get(url, params)
        assert response.status_code == 200
        return [row["outstandingAmount"] for row in response.data["payments"]]

    # The default stays the newest course first.
    assert outstanding() == [4000, 5000, 3000]
    assert outstanding(sortBy="outstanding-desc") == [5000, 4000, 3000]
    assert outstanding(sortBy="outstanding-asc") == [3000, 4000, 5000]
    assert outstanding(sortBy="outstanding-desc", limit=1, offset=1) == [4000]
    assert outstanding(sortBy="unknown-desc") == [4000, 5000, 3000]
