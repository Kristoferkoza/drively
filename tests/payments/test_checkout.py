import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost
from apps.payments.choices import (
    PaymentOrderStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from apps.payments.constants import (
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentCommissionPolicy,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentProduct,
    PaymentSellerAccount,
    PaymentTransaction,
)
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolCourseOffer,
)
from tests.helpers.schools import get_category

pytestmark = pytest.mark.django_db


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_payment_products_list_exposes_theory_and_premium_plans(user):
    response = authenticated_client(user).get("/api/v1/payments/products/")

    assert response.status_code == 200
    product_codes = {item["code"] for item in response.data}
    assert "theory-access" in product_codes
    assert "drively-premium" in product_codes
    theory = next(item for item in response.data if item["code"] == "theory-access")
    assert {price["code"] for price in theory["prices"]} == {
        "theory-14-days",
        "theory-monthly",
        "theory-quarterly",
        "theory-yearly",
    }


def test_checkout_session_for_theory_plan_grants_entitlement(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "SUCCEEDED"
    assert response.data["latestTransactionStatus"] == "SUCCEEDED"
    assert response.data["checkoutUrl"].startswith("/platnosci/")
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        expires_at__gt=timezone.now(),
    ).exists()


def test_failed_checkout_session_does_not_grant_entitlement(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly", "paymentScenario": "failure"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "FAILED"
    assert response.data["latestTransactionStatus"] == "FAILED"
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_checkout_session_pending_scenario_keeps_access_locked(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly", "paymentScenario": "pending"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "PENDING"
    assert response.data["latestTransactionStatus"] == PaymentTransactionStatus.CREATED
    assert response.data["accessGranted"] is False
    assert response.data["expiresAt"] is not None
    assert not PaymentEntitlement.objects.filter(user=user).exists()


@pytest.mark.parametrize(
    ("scenario", "checkout_status", "transaction_status"),
    (
        ("requires_action", "REQUIRES_ACTION", PaymentTransactionStatus.REQUIRES_ACTION),
        ("cancelled", "CANCELLED", PaymentTransactionStatus.CANCELLED),
        ("expired", "EXPIRED", PaymentTransactionStatus.EXPIRED),
    ),
)
def test_non_success_checkout_scenarios_create_transaction_without_access(
    user,
    scenario,
    checkout_status,
    transaction_status,
):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "premium-monthly", "paymentScenario": scenario},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == checkout_status
    assert response.data["latestTransactionStatus"] == transaction_status
    assert PaymentTransaction.objects.filter(
        checkout_session__uuid=response.data["uuid"],
        status=transaction_status,
    ).exists()
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_checkout_session_uses_idempotency_key_for_repeated_request(user):
    client = authenticated_client(user)
    payload = {
        "priceCode": "theory-monthly",
        "idempotencyKey": "theory-monthly-click-1",
    }

    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        payload,
        format="json",
    )
    second_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        payload,
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["uuid"] == first_response.data["uuid"]
    assert second_response.data["idempotencyKey"] == "theory-monthly-click-1"
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 1
    assert PaymentTransaction.objects.filter(checkout_session__user=user).count() == 1
    assert PaymentOrder.objects.filter(user=user).count() == 1
    assert PaymentEntitlement.objects.filter(user=user).count() == 1


def test_reused_idempotency_key_for_different_checkout_is_rejected(user):
    client = authenticated_client(user)

    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-14-days", "idempotencyKey": "reused-key"},
        format="json",
    )
    second_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly", "idempotencyKey": "reused-key"},
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 1


def test_checkout_without_idempotency_key_can_create_new_sessions(user):
    client = authenticated_client(user)

    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-14-days"},
        format="json",
    )
    second_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-14-days"},
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["uuid"] != first_response.data["uuid"]
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 2


def test_checkout_creation_records_provider_events(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly", "idempotencyKey": "provider-events-demo"},
        format="json",
    )

    assert response.status_code == 201
    event_types = set(
        PaymentProviderEvent.objects.filter(
            checkout_session__uuid=response.data["uuid"],
        ).values_list("event_type", flat=True)
    )
    assert event_types == {
        PaymentProviderEventType.CHECKOUT_CREATED,
        PaymentProviderEventType.ORDER_CREATED,
        PaymentProviderEventType.TRANSACTION_CREATED,
        PaymentProviderEventType.ENTITLEMENT_GRANTED,
        PaymentProviderEventType.SUBSCRIPTION_CREATED,
    }

    checkout_event = PaymentProviderEvent.objects.get(
        checkout_session__uuid=response.data["uuid"],
        event_type=PaymentProviderEventType.CHECKOUT_CREATED,
    )
    assert checkout_event.payload["idempotencyKey"] == "provider-events-demo"
    assert checkout_event.payload["status"] == "SUCCEEDED"
    assert checkout_event.payload["commissionPolicyCode"] == "theory-access-platform"


def test_price_checkout_uses_catalog_commission_policy_snapshot(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["commissionPolicyCode"] == "theory-access-platform"
    assert response.data["commissionPolicySnapshot"]["rate"] == "0.00"
    assert response.data["platformCommissionRate"] == 0
    assert response.data["platformFeeAmount"] == 0
    assert response.data["sellerAmount"] == 15


def test_specific_commission_policy_overrides_default_for_source(user):
    product = PaymentProduct.objects.get(code="driver-zone-material-lifetime")
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PUBLISHED,
        title="Premium: jazda nocą",
        excerpt="Materiał o jeździe nocą.",
        content="Pełna treść premium o jeździe nocą." * 3,
        material_type=DriverZoneMaterialType.ARTICLE,
        learning_category=DriverZoneLearningCategory.PRACTICAL_EXAM,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=25,
        learning_goal="Przygotować jazdę po zmroku.",
        price_amount=100,
        price_currency="PLN",
        is_drively_intermediated=True,
        published_at=timezone.now(),
    )
    PaymentCommissionPolicy.objects.create(
        code="night-driving-author-special",
        name="Specjalna prowizja autora jazdy nocnej",
        product_type=product.product_type,
        source_type="driver_zone_material",
        source_id=str(post.uuid),
        rate="5.00",
        priority=300,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {
            "sourceType": "driver_zone_material",
            "sourceUuid": str(post.uuid),
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["commissionPolicyCode"] == "night-driving-author-special"
    assert response.data["platformCommissionRate"] == 5
    assert response.data["platformFeeAmount"] == 5
    assert response.data["sellerAmount"] == 95



def test_checkout_session_creates_order_with_primary_line(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "premium-monthly"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["orderUuid"] is not None
    assert response.data["orderStatus"] == PaymentOrderStatus.PAID
    assert response.data["orderLines"] == [
        {
            "uuid": response.data["orderLines"][0]["uuid"],
            "lineKey": "primary",
            "productCode": "drively-premium",
            "productName": "Drively Premium",
            "priceCode": "premium-monthly",
            "label": "Premium miesięcznie",
            "quantity": 1,
            "unitAmount": 79,
            "totalAmount": 79,
            "currency": "PLN",
            "sourceType": "",
            "sourceId": "",
        }
    ]

    order = PaymentOrder.objects.get(uuid=response.data["orderUuid"])
    assert str(order.checkout_session.uuid) == response.data["uuid"]
    assert order.lines.count() == 1


def test_pending_checkout_creates_pending_order(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly", "paymentScenario": "pending"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "PENDING"
    assert response.data["orderStatus"] == PaymentOrderStatus.PENDING_PAYMENT
    assert PaymentOrder.objects.get(uuid=response.data["orderUuid"]).status == (
        PaymentOrderStatus.PENDING_PAYMENT
    )

def test_premium_checkout_grants_premium_and_theory_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "premium-yearly"},
        format="json",
    )

    assert response.status_code == 201
    assert {
        entitlement.code for entitlement in PaymentEntitlement.objects.filter(user=user)
    } == {PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT}


def test_driver_zone_material_checkout_grants_lifetime_access(user):
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PUBLISHED,
        title="Premium: parkowanie równoległe",
        excerpt="Praktyczny materiał premium dla kursantów.",
        content="Pełna treść premium dla kursantów przygotowujących się do egzaminu." * 3,
        material_type=DriverZoneMaterialType.ARTICLE,
        learning_category=DriverZoneLearningCategory.PRACTICAL_EXAM,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=45,
        learning_goal="Przygotować manewr parkowania.",
        price_amount=39,
        price_currency="PLN",
        is_drively_intermediated=True,
        published_at=timezone.now(),
    )

    client = authenticated_client(user)
    locked_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {
            "sourceType": "driver_zone_material",
            "sourceUuid": str(post.uuid),
        },
        format="json",
    )
    unlocked_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert locked_response.status_code == 200
    assert locked_response.data["requiresPayment"] is True
    assert locked_response.data["hasAccess"] is False
    assert locked_response.data["content"] == post.excerpt
    assert unlocked_response.status_code == 200
    assert unlocked_response.data["hasAccess"] is True
    assert unlocked_response.data["content"] == post.content
    assert response.status_code == 201
    assert response.data["status"] == "SUCCEEDED"
    assert response.data["amount"] == 39
    assert response.data["platformFeeAmount"] == 4
    assert response.data["commissionPolicyCode"] == "driver-zone-material-default"
    assert response.data["sellerAccountName"] == "Autor materiałów"
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=f"driver_zone.material.{post.uuid}",
        expires_at__isnull=True,
    ).exists()


def test_course_enrollment_uses_central_checkout_session(django_user_model):
    user = django_user_model.objects.create_user(
        email="central-course@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    school = DrivingSchool.objects.create(name="OSK Centralne Platnosci", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        base_price=4000,
        theory_hours=30,
        practice_hours=30,
    )

    response = authenticated_client(user).post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedExtraUuids": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    payment = CoursePayment.objects.get(enrollment=enrollment)
    checkout = PaymentCheckoutSession.objects.get(provider_reference=payment.provider_reference)
    assert checkout.product.code == "course-enrollment"
    assert checkout.platform_fee_amount == 60
    assert checkout.seller_amount == 3940
    assert checkout.commission_policy.code == "course-enrollment-default"
    assert checkout.commission_policy_snapshot["rate"] == "1.50"
    assert checkout.seller_account is not None
    assert checkout.seller_account.source_type == "school"
    assert checkout.seller_account.source_id == str(school.uuid)
    assert PaymentSellerAccount.objects.filter(
        source_type="school",
        source_id=str(school.uuid),
    ).exists()
    assert payment.status == CoursePaymentStatus.SUCCEEDED
