import pytest

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentSubscription,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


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
