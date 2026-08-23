import pytest
from django.utils import timezone

from apps.payments.choices import PaymentPromotionDiscountType
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from tests.helpers.api import authenticated_client

pytestmark = pytest.mark.django_db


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


def test_previewing_an_unknown_standalone_code_says_unknown_not_that_it_needs_a_purchase(
    user,
):
    """QA-DESIGN-046: same fix as the redeem path, mirrored here since
    preview_standalone_promotion_code had the identical two-in-one message."""
    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "NIEISTNIEJACY-KOD-123"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["nonFieldErrors"] == [
        "Nie znamy takiego kodu. Sprawdź pisownię.",
    ]


def test_previewing_a_code_that_requires_a_purchase_says_so_without_the_word_grant(
    user,
):
    PaymentPromotionCode.objects.create(
        code="LINKED10",
        name="Rabat przy zakupie",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=True,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "linked10"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["nonFieldErrors"] == [
        "Kod promocyjny nie nadaje samodzielnego dostępu.",
    ]
    assert "grant" not in response.data["nonFieldErrors"][0]
