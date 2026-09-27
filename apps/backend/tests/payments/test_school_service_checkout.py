from datetime import date

import pytest

from apps.payments.choices import (
    PaymentCheckoutConsentType,
    PaymentPromotionDiscountType,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProduct,
    PaymentPromotionCode,
)
from apps.schools.models import (
    CourseEnrollmentStatus,
    DrivingHourBalance,
    SchoolCourseOffer,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceType,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_selling_school, get_category
from tests.payments.helpers import (
    school_service_bundle_checkout_payload,
    school_service_checkout_payload,
)

pytestmark = pytest.mark.django_db


def create_standalone_driving_service(school):
    service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca B",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=170,
        standalone_price=200,
        unit_label="godz.",
        min_quantity=1,
        max_quantity=20,
        course_addon_discount_rules=[{"minQuantity": 10, "unitPrice": 160}],
        standalone_discount_rules=[{"minQuantity": 10, "unitPrice": 190}],
        available_as_course_addon=True,
        available_standalone=True,
    )
    service.categories.add(get_category("B"))
    return service


def test_school_service_checkout_uses_standalone_quantity_discount(user):
    school = create_selling_school("OSK Checkout Uslug")
    service = create_standalone_driving_service(school)

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=10),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "SUCCEEDED"
    assert response.data["productCode"] == "school-service"
    assert response.data["sourceType"] == "school_service"
    assert response.data["sourceId"] == str(service.uuid)
    assert response.data["sourceLabel"] == "Jazda doszkalająca B x 10 godz."
    assert response.data["amount"] == 1900
    assert response.data["originalAmount"] == 1900
    assert response.data["platformFeeAmount"] == 29
    assert response.data["providerFeeAmount"] == 23
    assert response.data["sellerAmount"] == 1871
    assert response.data["commissionPolicyCode"] == "school-service-default"
    assert response.data["sellerAccountName"] == school.name
    assert response.data["acceptedConsents"]

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    assert session.metadata["quantity"] == 10
    assert session.metadata["unitPrice"] == 190
    assert session.metadata["serviceAmount"] == 1900
    assert session.metadata["hasSchoolCourse"] is False
    assert session.seller_account.source_type == "school"
    assert session.seller_account.source_id == str(school.uuid)
    line = PaymentOrder.objects.get(checkout_session=session).lines.get()
    assert line.quantity == 10
    assert line.unit_amount == 190
    assert line.total_amount == 1900

    service_order = SchoolServiceOrder.objects.get(checkout_session=session)
    assert service_order.service == service
    assert service_order.quantity == 10
    assert service_order.unit_price == 190
    assert service_order.total_amount == 1900
    balance = DrivingHourBalance.objects.get(service_order=service_order)
    assert balance.user == user
    assert balance.school == school
    assert balance.service == service
    assert balance.category.code == "B"
    assert balance.purchased_units == 10
    assert balance.used_units == 0
    assert balance.available_units == 10

    assert PaymentEntitlement.objects.filter(
        user=user,
        code=f"school.service.{service.uuid}",
        expires_at__isnull=True,
    ).exists()


def test_school_service_checkout_requires_the_early_service_start_request(user):
    """QA-PRAWO-002. Buying a school service can start delivery inside the
    14-day withdrawal window, so it needs the same explicit request the
    driver-zone material and subscription checkouts already require."""
    school = create_selling_school("OSK Brak Zgody")
    service = create_standalone_driving_service(school)

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {
            "sourceType": "school_service",
            "sourceUuid": str(service.uuid),
            "acceptedConsents": [
                PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
                PaymentCheckoutConsentType.REFUND_POLICY,
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_school_service_checkout_records_the_early_service_start_consent(user):
    """QA-PRAWO-002. Once accepted, the request is stored the same way the
    driver-zone material and subscription checkouts already store it: a
    PaymentCheckoutConsent row with its IP and user agent."""
    school = create_selling_school("OSK Zgoda Zapisana")
    service = create_standalone_driving_service(school)

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid),
        format="json",
        HTTP_USER_AGENT="pytest-agent/1.0",
        REMOTE_ADDR="203.0.113.20",
    )

    assert response.status_code == 201
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    assert {consent.consent_type for consent in session.consents.all()} == {
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    }
    service_start_consent = session.consents.get(
        consent_type=PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    )
    # The stored statement has to name the service, not the generic "digital
    # content" wording written for materials and subscriptions - a school
    # service is not digital content (QA-PRAWO-002).
    assert "usługi" in service_start_consent.statement
    assert "dostępu cyfrowego" not in service_start_consent.statement
    assert service_start_consent.ip_address == "203.0.113.20"
    assert service_start_consent.user_agent == "pytest-agent/1.0"


def test_school_service_bundle_checkout_creates_single_payment_for_multiple_services(user):
    school = create_selling_school("OSK Koszyk Uslug")
    driving_service = create_standalone_driving_service(school)
    exam_car_service = SchoolService.objects.create(
        school=school,
        name="Podstawienie auta na egzamin",
        service_type=SchoolServiceType.EXAM_CAR_RENTAL,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        standalone_price=300,
        unit_label="szt.",
        min_quantity=1,
        max_quantity=1,
        available_standalone=True,
    )
    exam_car_service.categories.add(get_category("B"))

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_bundle_checkout_payload(
            [
                {"service_uuid": driving_service.uuid, "quantity": 2},
                {"service_uuid": exam_car_service.uuid, "quantity": 1},
            ]
        ),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "SUCCEEDED"
    assert response.data["sourceType"] == "school_service"
    assert response.data["sourceId"] == str(school.uuid)
    assert response.data["amount"] == 700
    assert response.data["sourceLabel"].startswith("Usługi dodatkowe OSK Koszyk Uslug")
    assert len(response.data["orderLines"]) == 2
    assert response.data["acceptedConsents"]

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    assert session.metadata["serviceItemsAmount"] == 700
    assert [item["quantity"] for item in session.metadata["serviceItems"]] == [2, 1]
    assert PaymentOrder.objects.get(checkout_session=session).lines.count() == 2

    service_orders = SchoolServiceOrder.objects.filter(checkout_session=session)
    assert service_orders.count() == 2
    assert service_orders.get(service=driving_service).quantity == 2
    assert service_orders.get(service=exam_car_service).total_amount == 300
    assert (
        DrivingHourBalance.objects.get(
            service_order__checkout_session=session,
            service=driving_service,
        ).purchased_units
        == 2
    )
    assert PaymentEntitlement.objects.filter(
        user=user,
        checkout_session=session,
        code=f"school.service.{driving_service.uuid}",
    ).exists()
    exam_car_entitlement = PaymentEntitlement.objects.get(
        user=user,
        checkout_session=session,
        code=f"school.service.{exam_car_service.uuid}",
    )
    assert exam_car_entitlement.metadata["sourceId"] == str(exam_car_service.uuid)
    assert exam_car_entitlement.metadata["checkoutSourceId"] == str(school.uuid)


def test_school_service_bundle_promotion_preview_and_checkout_allocates_discount(user):
    school = create_selling_school("OSK Koszyk Promocja")
    driving_service = create_standalone_driving_service(school)
    exam_car_service = SchoolService.objects.create(
        school=school,
        name="Podstawienie auta na egzamin",
        service_type=SchoolServiceType.EXAM_CAR_RENTAL,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        standalone_price=300,
        unit_label="szt.",
        min_quantity=1,
        max_quantity=1,
        available_standalone=True,
    )
    exam_car_service.categories.add(get_category("B"))
    product = PaymentProduct.objects.get(code="school-service")
    PaymentPromotionCode.objects.create(
        code="KOSZYK10",
        name="10% na koszyk usług",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="10.00",
        applies_to_product=product,
    )
    payload_items = [
        {"service_uuid": driving_service.uuid, "quantity": 2},
        {"service_uuid": exam_car_service.uuid, "quantity": 1},
    ]
    client = authenticated_client(user)

    preview_response = client.post(
        "/api/v1/payments/promotion-codes/preview/",
        {
            "code": "koszyk10",
            "sourceType": "school_service",
            "schoolServiceItems": [
                {"serviceUuid": str(item["service_uuid"]), "quantity": item["quantity"]}
                for item in payload_items
            ],
        },
        format="json",
    )
    checkout_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        school_service_bundle_checkout_payload(
            payload_items,
            promotionCode="KOSZYK10",
        ),
        format="json",
    )

    assert preview_response.status_code == 200
    assert preview_response.data["originalAmount"] == 700
    assert preview_response.data["discountAmount"] == 70
    assert preview_response.data["finalAmount"] == 630
    assert checkout_response.status_code == 201
    assert checkout_response.data["amount"] == 630
    assert checkout_response.data["promotionDiscountAmount"] == 70

    session = PaymentCheckoutSession.objects.get(uuid=checkout_response.data["uuid"])
    order = PaymentOrder.objects.get(checkout_session=session)
    driving_line = order.lines.get(source_id=str(driving_service.uuid))
    exam_car_line = order.lines.get(source_id=str(exam_car_service.uuid))
    assert driving_line.total_amount == 360
    assert driving_line.metadata["grossAmount"] == 400
    assert driving_line.metadata["promotionDiscountAmount"] == 40
    assert exam_car_line.total_amount == 270
    assert exam_car_line.metadata["grossAmount"] == 300
    assert exam_car_line.metadata["promotionDiscountAmount"] == 30

    driving_order = SchoolServiceOrder.objects.get(
        checkout_session=session,
        service=driving_service,
    )
    exam_car_order = SchoolServiceOrder.objects.get(
        checkout_session=session,
        service=exam_car_service,
    )
    assert driving_order.unit_price == 200
    assert driving_order.total_amount == 360
    assert driving_order.metadata["grossTotalAmount"] == 400
    assert driving_order.metadata["paidTotalAmount"] == 360
    assert driving_order.metadata["promotionDiscountAmount"] == 40
    # A standalone order says so and carries no course of its own.
    assert driving_order.metadata["purchaseContext"] == "STANDALONE"
    assert driving_order.metadata["hasSchoolCourse"] is False
    assert "courseOfferUuid" not in driving_order.metadata
    assert exam_car_order.total_amount == 270
    assert exam_car_order.metadata["grossTotalAmount"] == 300
    assert exam_car_order.metadata["paidTotalAmount"] == 270


def test_school_service_bundle_checkout_rejects_mixed_school_services(user):
    first_service = create_standalone_driving_service(create_selling_school("OSK Pierwszy Koszyk"))
    second_service = create_standalone_driving_service(create_selling_school("OSK Drugi Koszyk"))

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_bundle_checkout_payload(
            [
                {"service_uuid": first_service.uuid, "quantity": 1},
                {"service_uuid": second_service.uuid, "quantity": 1},
            ]
        ),
        format="json",
    )

    assert response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_school_service_checkout_uses_course_price_for_existing_school_student(user):
    category = get_category("B")
    school = create_selling_school("OSK Kursant Uslugi")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        base_price=3900,
    )
    service = create_standalone_driving_service(school)
    create_enrollment(
        user=user,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs kat. B",
        status=CourseEnrollmentStatus.ACTIVE,
        total_price=3900,
        started_at=date(2026, 1, 1),
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=10),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["amount"] == 1600
    assert response.data["platformFeeAmount"] == 24
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    assert session.metadata["unitPrice"] == 160
    assert session.metadata["hasSchoolCourse"] is True


def test_school_service_checkout_keeps_standalone_price_for_free_course_addon(user):
    category = get_category("B")
    school = create_selling_school("OSK Bezplatny Dodatek")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        base_price=3900,
    )
    service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        course_addon_price=0,
        standalone_price=260,
        available_as_course_addon=True,
        available_standalone=True,
    )
    create_enrollment(
        user=user,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs kat. B",
        status=CourseEnrollmentStatus.ACTIVE,
        total_price=3900,
        started_at=date(2026, 1, 1),
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["amount"] == 260
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    assert session.metadata["unitPrice"] == 260
    assert session.metadata["hasSchoolCourse"] is True


def test_school_service_checkout_rejects_inactive_course_only_or_invalid_quantity(user):
    school = create_selling_school("OSK Niedostepne Uslugi")
    course_only_service = SchoolService.objects.create(
        school=school,
        name="Pakiet materialow do kursu",
        course_addon_price=120,
        standalone_price=0,
        available_as_course_addon=True,
        available_standalone=False,
    )
    quantity_limited_service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        standalone_price=250,
        min_quantity=1,
        max_quantity=1,
        available_standalone=True,
    )
    price_missing_service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca bez ceny standalone",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=180,
        standalone_price=0,
        available_as_course_addon=True,
        available_standalone=True,
    )
    client = authenticated_client(user)

    course_only_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(course_only_service.uuid),
        format="json",
    )
    quantity_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(quantity_limited_service.uuid, quantity=2),
        format="json",
    )
    price_missing_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(price_missing_service.uuid),
        format="json",
    )

    assert course_only_response.status_code == 400
    assert quantity_response.status_code == 400
    assert price_missing_response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_school_service_promotion_preview_and_checkout(user):
    school = create_selling_school("OSK Promocja Uslug")
    service = create_standalone_driving_service(school)
    product = PaymentProduct.objects.get(code="school-service")
    PaymentPromotionCode.objects.create(
        code="JAZDY10",
        name="10% na jazdy doszkalające",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="10.00",
        applies_to_product=product,
    )
    client = authenticated_client(user)

    preview_response = client.post(
        "/api/v1/payments/promotion-codes/preview/",
        {
            "code": "jazdy10",
            "sourceType": "school_service",
            "sourceUuid": str(service.uuid),
            "quantity": 10,
        },
        format="json",
    )
    checkout_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(
            service.uuid,
            quantity=10,
            promotionCode="JAZDY10",
        ),
        format="json",
    )

    assert preview_response.status_code == 200
    assert preview_response.data["productCode"] == "school-service"
    assert preview_response.data["sourceType"] == "school_service"
    assert preview_response.data["originalAmount"] == 1900
    assert preview_response.data["discountAmount"] == 190
    assert preview_response.data["finalAmount"] == 1710
    assert checkout_response.status_code == 201
    assert checkout_response.data["amount"] == 1710
    assert checkout_response.data["originalAmount"] == 1900
    assert checkout_response.data["promotionDiscountAmount"] == 190
