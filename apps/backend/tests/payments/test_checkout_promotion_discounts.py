import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentProductType,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProviderEventType,
)
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentProviderEvent,
    PaymentSubscription,
)
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import DrivingSchool, SchoolCourseOffer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import get_category
from tests.helpers.users import create_user
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _enroll_with_promotion_code(email: str, *, base_price: int, promotion_code: str):
    user = create_user(
        email=email,
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    school = DrivingSchool.objects.create(name="OSK Promocje Drively", city="Warszawa")
    # A school in onboarding cannot sell (L26-PAY-02); this test is about the
    # commission split, not about the gate.
    approve_school_seller_account(school)
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        base_price=base_price,
    )

    response = authenticated_client(user).post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
            "promotionCode": promotion_code,
        },
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(
        source_type="course_enrollment", source_id=str(offer.uuid)
    )


@override_settings(FEATURE_MARKETPLACE=True)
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


@override_settings(FEATURE_MARKETPLACE=True)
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


@override_settings(FEATURE_MARKETPLACE=True)
def test_promotion_discount_smaller_than_commission_is_absorbed_by_platform_fee():
    # QA-FIN-003: the commission base stays the offer price (PRODUCT.md §2),
    # so a Drively promo code costs Drively its own commission first. Here the
    # discount (1% of 4000 = 40) is smaller than the course-enrollment default
    # commission (1.5% of 4000 = 60), so the school's payout is fully
    # protected: it gets exactly what it would have without any discount.
    PaymentPromotionCode.objects.create(
        code="SMALL10",
        name="Mały rabat Drively",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="1.00",
        applies_to_product_type=PaymentProductType.COURSE_ENROLLMENT,
    )

    checkout = _enroll_with_promotion_code(
        "fin003-small@example.com",
        base_price=4000,
        promotion_code="SMALL10",
    )

    assert checkout.amount == 3960
    assert checkout.promotion_discount_amount == 40
    assert checkout.platform_fee_amount == 20
    assert checkout.seller_amount == 3940


@override_settings(FEATURE_MARKETPLACE=True)
def test_promotion_discount_larger_than_commission_floors_platform_fee_at_zero():
    # Discount (10% of 4000 = 400) exceeds the full-price commission
    # (1.5% of 4000 = 60): Drively's fee floors at 0 rather than going
    # negative, and only the excess beyond Drively's own commission spills
    # onto the seller_amount actually collected.
    PaymentPromotionCode.objects.create(
        code="BIG10",
        name="Duży rabat Drively",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="10.00",
        applies_to_product_type=PaymentProductType.COURSE_ENROLLMENT,
    )

    checkout = _enroll_with_promotion_code(
        "fin003-big@example.com",
        base_price=4000,
        promotion_code="BIG10",
    )

    assert checkout.amount == 3600
    assert checkout.promotion_discount_amount == 400
    assert checkout.platform_fee_amount == 0
    assert checkout.seller_amount == 3600


@override_settings(FEATURE_MARKETPLACE=True)
@pytest.mark.parametrize("with_bonus", [False, True])
def test_a_redeemed_checkout_code_records_one_event_naming_its_bonus(user, with_bonus):
    price = PaymentPrice.objects.get(code="theory-monthly")
    bonus = (
        {
            "bonus_product": PaymentProduct.objects.get(code="drively-premium"),
            "bonus_entitlement_code": PREMIUM_ACCESS_ENTITLEMENT,
            "bonus_duration_days": 3,
        }
        if with_bonus
        else {}
    )
    PaymentPromotionCode.objects.create(
        code="EVENT20",
        name="20% i ewentualny bonus",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
        **bonus,
    )

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", promotionCode="event20"),
        format="json",
    )

    assert response.status_code == 201
    redemption = PaymentPromotionRedemption.objects.get(
        checkout_session__uuid=response.data["uuid"]
    )
    event = PaymentProviderEvent.objects.get(
        event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
        event_id=f"PROMO:EVENT20:{redemption.uuid}:REDEEMED",
    )
    assert event.payload["checkoutSessionUuid"] == response.data["uuid"]
    assert event.payload["discountAmount"] == 3
    if with_bonus:
        assert event.payload["bonusEntitlementUuid"] == str(redemption.bonus_entitlement.uuid)
        assert event.payload["bonusEntitlementCode"] == PREMIUM_ACCESS_ENTITLEMENT
    else:
        assert event.payload["bonusEntitlementUuid"] is None
        assert event.payload["bonusEntitlementCode"] == ""
