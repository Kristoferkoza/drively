import pytest
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.models import PaymentPrice, PaymentPromotionCode, PaymentPromotionRedemption
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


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
    other_user = create_user(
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
    assert (
        PaymentPromotionRedemption.objects.filter(
            promotion_code__code="ONE-USE",
            status=PaymentPromotionRedemptionStatus.APPLIED,
        ).count()
        == 1
    )
    assert second_response.status_code == 400
    assert "Limit wykorzystań kodu promocyjnego został wyczerpany." in str(second_response.data)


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
    assert (
        PaymentPromotionRedemption.objects.filter(
            promotion_code__code="RETRY20",
            user=user,
        ).count()
        == 1
    )
