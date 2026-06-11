import pytest
from django.utils import timezone

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.constants import (
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentSubscription,
)
from apps.schools.models import CoursePayment, DrivingSchool, SchoolCourseOffer
from tests.helpers.schools import get_category
from tests.payments.helpers import authenticated_client, subscription_checkout_payload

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
