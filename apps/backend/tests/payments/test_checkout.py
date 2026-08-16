import pytest
from django.utils import timezone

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
    PaymentCheckoutConsentType,
    PaymentOrderStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentCommissionPolicy,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProduct,
    PaymentProviderEvent,
    PaymentProviderFeePolicy,
    PaymentTransaction,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import (
    material_checkout_payload,
    subscription_checkout_payload,
)

pytestmark = pytest.mark.django_db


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
    assert {item["consentType"] for item in theory["requiredConsents"]} == {
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
        PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
    }


def test_checkout_session_requires_digital_consents_for_subscription(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly"},
        format="json",
    )

    assert response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_checkout_session_for_theory_plan_grants_entitlement(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "SUCCEEDED"
    assert response.data["latestTransactionStatus"] == "SUCCEEDED"
    assert response.data["checkoutUrl"].startswith("/platnosci/")
    assert {item["consentType"] for item in response.data["acceptedConsents"]} == {
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
        PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
    }
    assert (
        PaymentCheckoutConsent.objects.filter(
            checkout_session__uuid=response.data["uuid"],
        ).count()
        == 4
    )
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        expires_at__gt=timezone.now(),
    ).exists()


def test_failed_checkout_session_does_not_grant_entitlement(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="failure"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "FAILED"
    assert response.data["latestTransactionStatus"] == "FAILED"
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_checkout_session_pending_scenario_keeps_access_locked(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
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
        subscription_checkout_payload("premium-monthly", paymentScenario=scenario),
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
    payload = subscription_checkout_payload(
        "theory-monthly",
        idempotencyKey="theory-monthly-click-1",
    )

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
        subscription_checkout_payload("theory-14-days", idempotencyKey="reused-key"),
        format="json",
    )
    second_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", idempotencyKey="reused-key"),
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 1


def test_checkout_without_idempotency_key_can_create_new_sessions(user):
    client = authenticated_client(user)

    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-14-days"),
        format="json",
    )
    second_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-14-days"),
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["uuid"] != first_response.data["uuid"]
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 2


def test_checkout_creation_records_provider_events(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", idempotencyKey="provider-events-demo"),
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
        PaymentProviderEventType.BILLING_DOCUMENT_ISSUED,
    }

    checkout_event = PaymentProviderEvent.objects.get(
        checkout_session__uuid=response.data["uuid"],
        event_type=PaymentProviderEventType.CHECKOUT_CREATED,
    )
    assert checkout_event.payload["idempotencyKey"] == "provider-events-demo"
    assert checkout_event.payload["status"] == "SUCCEEDED"
    assert checkout_event.payload["commissionPolicyCode"] == "theory-access-platform"
    assert checkout_event.payload["providerFeePolicyCode"] == "demo-provider-fee-default"


def test_price_checkout_uses_catalog_commission_policy_snapshot(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["commissionPolicyCode"] == "theory-access-platform"
    assert response.data["commissionPolicySnapshot"]["rate"] == "0.00"
    assert response.data["platformCommissionRate"] == 0
    assert response.data["platformFeeAmount"] == 0
    assert response.data["providerFeePolicyCode"] == "demo-provider-fee-default"
    assert response.data["providerFeePolicySnapshot"]["rate"] == "1.20"
    assert response.data["providerFeeAmount"] == 0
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
        material_checkout_payload(post.uuid),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["commissionPolicyCode"] == "night-driving-author-special"
    assert response.data["platformCommissionRate"] == 5
    assert response.data["platformFeeAmount"] == 5
    assert response.data["providerFeeAmount"] == 1
    assert response.data["providerFeePolicyCode"] == "demo-provider-fee-default"
    assert response.data["sellerAmount"] == 95


def test_specific_provider_fee_policy_overrides_default_for_source(user):
    product = PaymentProduct.objects.get(code="driver-zone-material-lifetime")
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PUBLISHED,
        title="Premium: jazda w deszczu",
        excerpt="Materiał o jeździe w deszczu.",
        content="Pełna treść premium o jeździe w deszczu." * 3,
        material_type=DriverZoneMaterialType.ARTICLE,
        learning_category=DriverZoneLearningCategory.PRACTICAL_EXAM,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=20,
        learning_goal="Przygotować jazdę po mokrej nawierzchni.",
        price_amount=100,
        price_currency="PLN",
        is_drively_intermediated=True,
        published_at=timezone.now(),
    )
    PaymentProviderFeePolicy.objects.create(
        code="rain-driving-provider-fee-special",
        name="Specjalna opłata operatora dla jazdy w deszczu",
        provider="DEMO",
        product_type=product.product_type,
        source_type="driver_zone_material",
        source_id=str(post.uuid),
        rate="2.00",
        priority=300,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        material_checkout_payload(post.uuid),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["providerFeePolicyCode"] == "rain-driving-provider-fee-special"
    assert response.data["providerFeePolicySnapshot"]["rate"] == "2.00"
    assert response.data["providerFeeAmount"] == 2
    assert response.data["platformFeeAmount"] == 10
    assert response.data["sellerAmount"] == 90


def test_checkout_session_creates_order_with_primary_line(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-monthly"),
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

    assert response.data["providerFeeAmount"] == 1
    order = PaymentOrder.objects.get(uuid=response.data["orderUuid"])
    assert str(order.checkout_session.uuid) == response.data["uuid"]
    assert order.provider_fee_amount == 1
    assert order.lines.count() == 1
    transaction = PaymentTransaction.objects.get(checkout_session=order.checkout_session)
    assert transaction.provider_fee_amount == 1
