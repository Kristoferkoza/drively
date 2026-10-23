import pytest
from django.utils import timezone

from apps.payments.choices import (
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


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


def test_an_unknown_code_says_unknown_not_that_it_needs_a_purchase(user):
    """A typo used to get the "requires purchase" message,
    which describes a code that exists, not the one that does not."""
    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/redeem/",
        {"code": "NIEISTNIEJACY-KOD-123"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["promotion_code_unknown"]


def test_a_code_that_requires_a_purchase_says_so_without_the_word_grant(user):
    """The old message called this "samodzielny grant", an
    English loanword outside the language convention for user-facing text."""
    PaymentPromotionCode.objects.create(
        code="LINKED10",
        name="Rabat przy zakupie",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=True,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/promotion-codes/redeem/",
        {"code": "linked10"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["nonFieldErrors"] == [
        "Kod promocyjny nie nadaje samodzielnego dostępu.",
    ]
    assert "grant" not in response.data["nonFieldErrors"][0]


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
    other_user = create_user(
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


def test_redeeming_with_an_empty_catalog_fails_as_the_preview_does(user):
    PaymentProduct.objects.update(is_active=False)
    PaymentPromotionCode.objects.create(
        code="BEZ-KATALOGU",
        name="Kod bez produktu",
        discount_type=PaymentPromotionDiscountType.NONE,
        requires_purchase=False,
        bonus_entitlement_code=PREMIUM_ACCESS_ENTITLEMENT,
        bonus_duration_days=3,
    )
    client = authenticated_client(user)

    preview_response = client.post(
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "bez-katalogu"},
        format="json",
    )
    redeem_response = client.post(
        "/api/v1/payments/promotion-codes/redeem/",
        {"code": "bez-katalogu"},
        format="json",
    )

    assert preview_response.status_code == 400
    assert redeem_response.status_code == 400
    assert redeem_response.data == preview_response.data
    assert not PaymentEntitlement.objects.filter(user=user).exists()
    assert not PaymentPromotionRedemption.objects.filter(user=user).exists()
