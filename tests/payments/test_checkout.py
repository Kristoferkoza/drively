import pytest
from django.test import override_settings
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
    CheckoutSessionStatus,
    PaymentBillingDocumentType,
    PaymentCheckoutConsentType,
    PaymentOrderStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentTransactionStatus,
)
from apps.payments.constants import (
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import (
    PaymentBillingDocument,
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentCommissionPolicy,
    PaymentEntitlement,
    PaymentOrder,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentProviderEvent,
    PaymentProviderFeePolicy,
    PaymentRefund,
    PaymentSellerAccount,
    PaymentSubscription,
    PaymentTransaction,
)
from apps.payments.services import (
    create_demo_refund_for_session,
    expire_stale_checkout_sessions,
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


SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]

MATERIAL_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
]


def create_paid_driver_zone_material(
    *,
    title: str,
    is_premium_included: bool,
) -> DriverZonePost:
    return DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PUBLISHED,
        title=title,
        excerpt=f"Preview materiału: {title}",
        content=f"Pełna treść materiału premium: {title}. " * 5,
        material_type=DriverZoneMaterialType.ARTICLE,
        learning_category=DriverZoneLearningCategory.PRACTICAL_EXAM,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=35,
        learning_goal="Przećwiczyć konkretny problem przed egzaminem praktycznym.",
        price_amount=39,
        price_currency="PLN",
        is_drively_intermediated=True,
        is_premium_included=is_premium_included,
        published_at=timezone.now(),
    )


def subscription_checkout_payload(price_code: str, **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


def material_checkout_payload(source_uuid, **overrides):
    return {
        "sourceType": "driver_zone_material",
        "sourceUuid": str(source_uuid),
        "acceptedConsents": MATERIAL_CHECKOUT_CONSENTS,
        **overrides,
    }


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
    assert PaymentCheckoutConsent.objects.filter(
        checkout_session__uuid=response.data["uuid"],
    ).count() == 4
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        expires_at__gt=timezone.now(),
    ).exists()


def test_successful_checkout_issues_demo_billing_document(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert response.status_code == 201
    assert len(response.data["billingDocuments"]) == 1
    document_data = response.data["billingDocuments"][0]
    assert document_data["documentType"] == PaymentBillingDocumentType.RECEIPT
    assert document_data["status"] == "ISSUED"
    assert document_data["amount"] == response.data["amount"]
    assert document_data["currency"] == "PLN"
    assert document_data["buyerEmail"] == user.email
    assert document_data["number"].startswith("DRV/R/")

    document = PaymentBillingDocument.objects.get(uuid=document_data["uuid"])
    assert str(document.checkout_session.uuid) == response.data["uuid"]
    assert document.order is not None
    assert str(document.order.uuid) == str(response.data["orderUuid"])
    assert document.metadata["demoDocument"] is True
    assert PaymentProviderEvent.objects.filter(
        checkout_session=document.checkout_session,
        event_type=PaymentProviderEventType.BILLING_DOCUMENT_ISSUED,
    ).exists()


def test_billing_documents_list_is_scoped_to_authenticated_user(user):
    other_user = user.__class__.objects.create_user(
        email="other-driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)
    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    other_response = authenticated_client(other_user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert first_response.status_code == 201
    assert other_response.status_code == 201

    response = client.get("/api/v1/payments/billing-documents/")

    assert response.status_code == 200
    assert {item["uuid"] for item in response.data} == {
        first_response.data["billingDocuments"][0]["uuid"],
    }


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


def test_checkout_session_applies_percentage_promotion_code(user):
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="THEORY20",
        name="20% na teorię",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", promotionCode="theory20"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["originalAmount"] == 15
    assert response.data["amount"] == 12
    assert response.data["promotionCode"] == "THEORY20"
    assert response.data["promotionDiscountAmount"] == 3
    assert response.data["promotionCodeSnapshot"]["discountType"] == (
        PaymentPromotionDiscountType.PERCENTAGE
    )
    assert response.data["promotionRedemptions"][0]["status"] == (
        PaymentPromotionRedemptionStatus.REDEEMED
    )
    assert response.data["promotionRedemptions"][0]["discountAmount"] == 3

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    redemption = PaymentPromotionRedemption.objects.get(checkout_session=session)
    assert session.amount == 12
    assert session.promotion_discount_amount == 3
    assert session.promotion_code.code == "THEORY20"
    assert redemption.status == PaymentPromotionRedemptionStatus.REDEEMED
    assert PaymentPromotionCode.objects.get(code="THEORY20").redeemed_count == 1


def test_promotion_code_preview_shows_discount_without_creating_checkout(user):
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="THEORY20",
        name="20% na teorię",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "theory20", "priceCode": "theory-monthly"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["code"] == "THEORY20"
    assert response.data["name"] == "20% na teorię"
    assert response.data["discountType"] == PaymentPromotionDiscountType.PERCENTAGE
    assert response.data["discountPercent"] == "20.00"
    assert response.data["configuredDiscountAmount"] == 0
    assert response.data["originalAmount"] == 15
    assert response.data["discountAmount"] == 3
    assert response.data["finalAmount"] == 12
    assert response.data["currency"] == "PLN"
    assert response.data["requiresPurchase"] is True
    assert response.data["bonusEntitlementCode"] == ""
    assert response.data["bonusEntitlementLabel"] == ""
    assert response.data["bonusDurationDays"] is None
    assert response.data["productCode"] == "theory-access"
    assert response.data["productName"] == "Nauka teorii"
    assert response.data["productType"] == "THEORY_ACCESS"
    assert response.data["priceCode"] == "theory-monthly"
    assert response.data["priceLabel"] == "Miesiąc"
    assert response.data["sourceType"] == ""
    assert response.data["sourceId"] == ""
    assert response.data["sourceLabel"] == "Miesiąc"
    assert response.data["restrictions"]["appliesToPriceCode"] == "theory-monthly"
    assert response.data["restrictions"]["maxRedemptionsPerUser"] == 1
    assert not PaymentCheckoutSession.objects.filter(user=user).exists()
    assert not PaymentPromotionRedemption.objects.filter(user=user).exists()


def test_promotion_code_preview_exposes_usage_restrictions(user):
    price = PaymentPrice.objects.get(code="theory-monthly")
    promotion_code = PaymentPromotionCode.objects.create(
        code="THEORY-LIMIT",
        name="Limitowany kod teorii",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="10.00",
        applies_to_product=price.product,
        applies_to_price=price,
        minimum_amount=10,
        max_redemptions=5,
        max_redemptions_per_user=2,
        ends_at=timezone.now() + timezone.timedelta(days=14),
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "theory-limit", "priceCode": "theory-monthly"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["restrictions"] == {
        "minimumAmount": 10,
        "startsAt": response.data["restrictions"]["startsAt"],
        "endsAt": response.data["restrictions"]["endsAt"],
        "maxRedemptions": 5,
        "maxRedemptionsPerUser": 2,
        "appliesToProductType": "",
        "appliesToProductCode": "theory-access",
        "appliesToProductName": "Nauka teorii",
        "appliesToPriceCode": "theory-monthly",
        "appliesToPriceLabel": "Miesiąc",
        "sourceType": "",
        "sourceId": "",
    }
    assert response.data["restrictions"]["startsAt"] is not None
    assert response.data["restrictions"]["endsAt"] is not None
    assert promotion_code.code == "THEORY-LIMIT"


def test_pending_promotion_redemption_reserves_global_limit(user, django_user_model):
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="ONE-USE",
        name="Jeden kod dla pierwszego użytkownika",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
        max_redemptions=1,
    )
    other_user = django_user_model.objects.create_user(
        email="promo-limit-other@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )

    first_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload(
            "theory-monthly",
            paymentScenario="pending",
            promotionCode="ONE-USE",
        ),
        format="json",
    )
    second_response = authenticated_client(other_user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", promotionCode="ONE-USE"),
        format="json",
    )

    assert first_response.status_code == 201
    assert first_response.data["status"] == CheckoutSessionStatus.PENDING
    assert PaymentPromotionRedemption.objects.filter(
        promotion_code__code="ONE-USE",
        status=PaymentPromotionRedemptionStatus.APPLIED,
    ).count() == 1
    assert second_response.status_code == 400
    assert "Limit wykorzystań kodu promocyjnego został wyczerpany." in str(
        second_response.data
    )


def test_idempotent_checkout_retry_ignores_own_promotion_reservation(user):
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="RETRY20",
        name="Rabat z ponowieniem",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
        max_redemptions=1,
        max_redemptions_per_user=1,
    )
    payload = subscription_checkout_payload(
        "theory-monthly",
        idempotencyKey="checkout-promo-retry",
        promotionCode="RETRY20",
    )

    first_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        payload,
        format="json",
    )
    second_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        payload,
        format="json",
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["uuid"] == first_response.data["uuid"]
    assert PaymentPromotionRedemption.objects.filter(
        promotion_code__code="RETRY20",
        user=user,
    ).count() == 1


def test_checkout_session_accepts_full_discount_code_and_grants_access(user):
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="FREE-THEORY",
        name="Darmowy miesiąc teorii",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="100.00",
        applies_to_price=price,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", promotionCode="FREE-THEORY"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == CheckoutSessionStatus.SUCCEEDED
    assert response.data["amount"] == 0
    assert response.data["originalAmount"] == 15
    assert response.data["promotionDiscountAmount"] == 15
    assert response.data["platformFeeAmount"] == 0
    assert response.data["providerFeeAmount"] == 0
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()
    assert PaymentSubscription.objects.filter(user=user).exists()
    assert response.data["billingDocuments"][0]["amount"] == 0


def test_standalone_promotion_code_grants_short_premium_access(user):
    premium_product = PaymentProduct.objects.get(code="drively-premium")
    PaymentPromotionCode.objects.create(
        code="PREMIUM3",
        name="3 dni Premium za darmo",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=False,
        bonus_product=premium_product,
        bonus_entitlement_code=PREMIUM_ACCESS_ENTITLEMENT,
        bonus_entitlement_label="Drively Premium - kod promocyjny",
        bonus_duration_days=3,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/redeem/",
        {"code": "premium3"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["promotionCode"] == "PREMIUM3"
    assert response.data["status"] == PaymentPromotionRedemptionStatus.REDEEMED
    assert response.data["bonusEntitlementUuid"] is not None
    assert response.data["finalAmount"] == 0

    entitlement = PaymentEntitlement.objects.get(
        user=user,
        code=PREMIUM_ACCESS_ENTITLEMENT,
    )
    assert entitlement.grant_source == "PROMOTION"
    assert entitlement.grant_reference == "PREMIUM3"
    assert entitlement.expires_at is not None
    assert entitlement.expires_at <= timezone.now() + timezone.timedelta(days=4)


def test_user_can_list_own_promotion_redemptions(user, django_user_model):
    premium_product = PaymentProduct.objects.get(code="drively-premium")
    promotion_code = PaymentPromotionCode.objects.create(
        code="PREMIUM3",
        name="3 dni Premium za darmo",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=False,
        bonus_product=premium_product,
        bonus_entitlement_code=PREMIUM_ACCESS_ENTITLEMENT,
        bonus_entitlement_label="Drively Premium - kod promocyjny",
        bonus_duration_days=3,
    )
    other_user = django_user_model.objects.create_user(
        email="promo-history-other@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    PaymentPromotionRedemption.objects.create(
        promotion_code=promotion_code,
        user=other_user,
        status=PaymentPromotionRedemptionStatus.REDEEMED,
        currency="PLN",
        metadata={"note": "other user redemption"},
    )

    client = authenticated_client(user)
    redeem_response = client.post(
        "/api/v1/payments/promotion-codes/redeem/",
        {"code": "premium3"},
        format="json",
    )
    list_response = client.get("/api/v1/payments/promotion-redemptions/")

    assert redeem_response.status_code == 201
    assert list_response.status_code == 200
    assert len(list_response.data) == 1
    assert list_response.data[0]["uuid"] == redeem_response.data["uuid"]
    assert list_response.data[0]["promotionCode"] == "PREMIUM3"
    assert list_response.data[0]["promotionName"] == "3 dni Premium za darmo"
    assert list_response.data[0]["status"] == PaymentPromotionRedemptionStatus.REDEEMED
    assert list_response.data[0]["bonusEntitlementUuid"] is not None


def test_standalone_promotion_code_preview_does_not_redeem_code(user):
    premium_product = PaymentProduct.objects.get(code="drively-premium")
    PaymentPromotionCode.objects.create(
        code="PREMIUM3",
        name="3 dni Premium za darmo",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=False,
        bonus_product=premium_product,
        bonus_entitlement_code=PREMIUM_ACCESS_ENTITLEMENT,
        bonus_entitlement_label="Drively Premium - kod promocyjny",
        bonus_duration_days=3,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "premium3"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["code"] == "PREMIUM3"
    assert response.data["requiresPurchase"] is False
    assert response.data["bonusEntitlementCode"] == PREMIUM_ACCESS_ENTITLEMENT
    assert response.data["bonusDurationDays"] == 3
    assert response.data["finalAmount"] == 0
    assert not PaymentEntitlement.objects.filter(user=user).exists()
    assert not PaymentPromotionRedemption.objects.filter(user=user).exists()


def test_course_checkout_promotion_can_grant_theory_bonus(django_user_model):
    user = django_user_model.objects.create_user(
        email="course-promo@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    theory_product = PaymentProduct.objects.get(code="theory-access")
    school = DrivingSchool.objects.create(name="OSK Bonus Teoria", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        base_price=4000,
        theory_hours=30,
        practice_hours=30,
    )
    PaymentPromotionCode.objects.create(
        code="KURS-TEORIA7",
        name="Tydzień teorii po zakupie kursu",
        discount_type=PaymentPromotionDiscountType.NONE,
        applies_to_product_type="COURSE_ENROLLMENT",
        bonus_product=theory_product,
        bonus_entitlement_code=THEORY_ACCESS_ENTITLEMENT,
        bonus_entitlement_label="Tydzień teorii po zakupie kursu",
        bonus_duration_days=7,
    )

    response = authenticated_client(user).post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedExtraUuids": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "promotionCode": "KURS-TEORIA7",
        },
        format="json",
    )

    assert response.status_code == 201
    payment = CoursePayment.objects.get(enrollment__user=user)
    checkout = PaymentCheckoutSession.objects.get(provider_reference=payment.provider_reference)
    redemption = PaymentPromotionRedemption.objects.get(checkout_session=checkout)
    assert checkout.amount == 4000
    assert checkout.promotion_code.code == "KURS-TEORIA7"
    assert redemption.status == PaymentPromotionRedemptionStatus.REDEEMED
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        grant_source="PROMOTION",
    ).exists()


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


def test_pending_checkout_creates_pending_order(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "PENDING"
    assert response.data["orderStatus"] == PaymentOrderStatus.PENDING_PAYMENT
    assert PaymentOrder.objects.get(uuid=response.data["orderUuid"]).status == (
        PaymentOrderStatus.PENDING_PAYMENT
    )


def test_full_refund_updates_order_and_revokes_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_demo_refund_for_session(
        session=session,
        reason="Zwrot testowy",
    )
    detail_response = authenticated_client(user).get(
        f"/api/v1/payments/checkout-sessions/{session.uuid}/",
    )

    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert refund.amount == 15
    assert refund.platform_fee_amount == 0
    assert refund.provider_fee_amount == 0
    assert refund.seller_amount == 15
    assert PaymentRefund.objects.filter(checkout_session=session).count() == 1
    assert session.order.status == PaymentOrderStatus.REFUNDED
    assert not PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()
    assert detail_response.status_code == 200
    assert detail_response.data["refundedAmount"] == 15
    assert detail_response.data["orderStatus"] == PaymentOrderStatus.REFUNDED
    assert detail_response.data["accessGranted"] is False
    assert len(detail_response.data["refunds"]) == 1
    refund_data = detail_response.data["refunds"][0]
    assert refund_data["uuid"] == str(refund.uuid)
    assert refund_data["checkoutSessionUuid"] == str(session.uuid)
    assert refund_data["orderUuid"] == str(session.order.uuid)
    assert refund_data["transactionUuid"] == str(refund.transaction.uuid)
    assert refund_data["provider"] == "DEMO"
    assert refund_data["providerReference"] == refund.provider_reference
    assert refund_data["status"] == PaymentRefundStatus.SUCCEEDED
    assert refund_data["amount"] == 15
    assert refund_data["platformFeeAmount"] == 0
    assert refund_data["providerFeeAmount"] == 0
    assert refund_data["sellerAmount"] == 15
    assert refund_data["currency"] == "PLN"
    assert refund_data["reason"] == "Zwrot testowy"
    assert refund_data["processedAt"] is not None
    assert refund_data["createdAt"] is not None
    assert set(
        PaymentProviderEvent.objects.filter(refund=refund).values_list(
            "event_type",
            flat=True,
        )
    ) == {
        PaymentProviderEventType.REFUND_CREATED,
        PaymentProviderEventType.REFUND_SUCCEEDED,
    }


def test_partial_refund_keeps_access_and_marks_order_partially_refunded(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-yearly"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_demo_refund_for_session(
        session=session,
        amount=25,
        reason="Częściowy zwrot testowy",
    )
    session.order.refresh_from_db()
    session.refresh_from_db()

    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert session.order.status == PaymentOrderStatus.PARTIALLY_REFUNDED
    assert session.access_granted is True
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=PREMIUM_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()



def test_expire_stale_checkout_sessions_closes_pending_order_without_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    expired_at = timezone.now()
    session.expires_at = expired_at - timezone.timedelta(minutes=1)
    session.save(update_fields=("expires_at", "updated_at"))

    expired_count = expire_stale_checkout_sessions(now=expired_at, batch_size=20)

    session.refresh_from_db()
    transaction = PaymentTransaction.objects.get(checkout_session=session)
    session.order.refresh_from_db()
    event = PaymentProviderEvent.objects.get(
        event_id=f"{session.provider_reference}:CHECKOUT_EXPIRED:auto-expire",
    )

    assert expired_count == 1
    assert session.status == CheckoutSessionStatus.EXPIRED
    assert session.access_granted is False
    assert session.failure_reason == (
        "Sesja checkoutu wygasła przed potwierdzeniem płatności."
    )
    assert session.metadata["expiredBy"] == "checkout_expiration"
    assert transaction.status == PaymentTransactionStatus.EXPIRED
    assert transaction.metadata["expiredBy"] == "checkout_expiration"
    assert session.order.status == PaymentOrderStatus.EXPIRED
    assert session.order.closed_at is not None
    assert event.status == PaymentProviderEventStatus.PROCESSED
    assert event.event_type == PaymentProviderEventType.CHECKOUT_EXPIRED
    assert event.transaction == transaction
    assert event.payload["previousStatus"] == CheckoutSessionStatus.PENDING
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_expire_stale_checkout_sessions_skips_future_and_terminal_checkouts(user):
    client = authenticated_client(user)
    pending_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    paid_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-14-days"),
        format="json",
    )
    assert pending_response.status_code == 201
    assert paid_response.status_code == 201

    now = timezone.now()
    paid_session = PaymentCheckoutSession.objects.get(uuid=paid_response.data["uuid"])
    paid_session.expires_at = now - timezone.timedelta(minutes=1)
    paid_session.save(update_fields=("expires_at", "updated_at"))

    expired_count = expire_stale_checkout_sessions(now=now, batch_size=20)

    pending_session = PaymentCheckoutSession.objects.get(
        uuid=pending_response.data["uuid"],
    )
    paid_session.refresh_from_db()

    assert expired_count == 0
    assert pending_session.status == CheckoutSessionStatus.PENDING
    assert paid_session.status == CheckoutSessionStatus.SUCCEEDED

def test_premium_checkout_grants_premium_and_theory_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-yearly"),
        format="json",
    )

    assert response.status_code == 201
    assert {
        entitlement.code for entitlement in PaymentEntitlement.objects.filter(user=user)
    } == {PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT}


def test_premium_checkout_unlocks_only_included_driver_zone_materials(user):
    included_post = create_paid_driver_zone_material(
        title="Materiał objęty Drively Premium",
        is_premium_included=True,
    )
    standalone_post = create_paid_driver_zone_material(
        title="Materiał sprzedawany tylko osobno",
        is_premium_included=False,
    )

    client = authenticated_client(user)
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-yearly"),
        format="json",
    )

    included_response = client.get(f"/api/v1/driver-zone/posts/{included_post.uuid}/")
    standalone_response = client.get(
        f"/api/v1/driver-zone/posts/{standalone_post.uuid}/",
    )

    assert response.status_code == 201
    assert included_response.status_code == 200
    assert included_response.data["isPremiumIncluded"] is True
    assert included_response.data["hasAccess"] is True
    assert included_response.data["content"] == included_post.content
    assert standalone_response.status_code == 200
    assert standalone_response.data["isPremiumIncluded"] is False
    assert standalone_response.data["hasAccess"] is False
    assert standalone_response.data["content"] == standalone_post.excerpt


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
        material_checkout_payload(post.uuid),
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
    assert response.data["providerFeeAmount"] == 0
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
    assert checkout.provider_fee_amount == 48
    assert checkout.seller_amount == 3940
    assert checkout.commission_policy.code == "course-enrollment-default"
    assert checkout.commission_policy_snapshot["rate"] == "1.50"
    assert checkout.provider_fee_policy.code == "demo-provider-fee-default"
    assert checkout.provider_fee_policy_snapshot["rate"] == "1.20"
    assert checkout.seller_account is not None
    assert checkout.seller_account.source_type == "school"
    assert checkout.seller_account.source_id == str(school.uuid)
    assert PaymentSellerAccount.objects.filter(
        source_type="school",
        source_id=str(school.uuid),
    ).exists()
    assert payment.status == CoursePaymentStatus.SUCCEEDED


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_confirms_pending_checkout_and_grants_access(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    assert create_response.status_code == 201
    assert create_response.data["status"] == CheckoutSessionStatus.PENDING

    webhook_response = APIClient().post(
        "/api/v1/payments/provider-events/demo/",
        {
            "eventId": "demo-webhook-checkout-paid-1",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
            "payload": {"scenario": "async-confirmation"},
        },
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )

    assert webhook_response.status_code == 200
    assert webhook_response.data["status"] == PaymentProviderEventStatus.PROCESSED
    assert webhook_response.data["checkoutStatus"] == CheckoutSessionStatus.SUCCEEDED
    assert webhook_response.data["latestTransactionStatus"] == (
        PaymentTransactionStatus.SUCCEEDED
    )

    session = PaymentCheckoutSession.objects.get(uuid=create_response.data["uuid"])
    assert session.status == CheckoutSessionStatus.SUCCEEDED
    assert session.access_granted is True
    assert session.order.status == PaymentOrderStatus.PAID
    transaction = PaymentTransaction.objects.get(checkout_session=session)
    assert transaction.provider_fee_amount == session.provider_fee_amount
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
    ).exists()
    assert PaymentSubscription.objects.filter(user=user).exists()
    assert PaymentBillingDocument.objects.filter(
        user=user,
        checkout_session=session,
    ).exists()


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_is_idempotent_for_repeated_event(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    payload = {
        "eventId": "demo-webhook-checkout-paid-idempotent",
        "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        "providerReference": create_response.data["providerReference"],
    }
    client = APIClient()

    first_response = client.post(
        "/api/v1/payments/provider-events/demo/",
        payload,
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )
    second_response = client.post(
        "/api/v1/payments/provider-events/demo/",
        payload,
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert PaymentProviderEvent.objects.filter(event_id=payload["eventId"]).count() == 1
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
    ).count() == 1
    assert PaymentSubscription.objects.filter(user=user).count() == 1


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_rejects_invalid_signature(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )

    webhook_response = APIClient().post(
        "/api/v1/payments/provider-events/demo/",
        {
            "eventId": "demo-webhook-invalid-signature",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
        },
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="wrong-secret",
    )

    assert webhook_response.status_code == 403
    session = PaymentCheckoutSession.objects.get(uuid=create_response.data["uuid"])
    assert session.status == CheckoutSessionStatus.PENDING
    assert session.access_granted is False
