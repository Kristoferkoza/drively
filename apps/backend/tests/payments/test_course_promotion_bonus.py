import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentRefundType,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from apps.payments.refunds import create_refund_for_session
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import CoursePayment, DrivingSchool, SchoolCourseOffer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import get_category
from tests.helpers.users import create_user
from tests.payments.helpers import settle_refund

pytestmark = pytest.mark.django_db


def _enroll_with_theory_bonus(email):
    user = create_user(
        email=email,
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    theory_product = PaymentProduct.objects.get(code="theory-access")
    school = DrivingSchool.objects.create(name="OSK Bonus Teoria", city="Warszawa")
    approve_school_seller_account(school)
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        base_price=4000,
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
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
            "promotionCode": "KURS-TEORIA7",
        },
        format="json",
    )
    assert response.status_code == 201
    payment = CoursePayment.objects.get(enrollment__user=user)
    checkout = PaymentCheckoutSession.objects.get(provider_reference=payment.provider_reference)
    return user, checkout


def _bonus(user):
    return PaymentEntitlement.objects.get(
        user=user, code=THEORY_ACCESS_ENTITLEMENT, grant_source="PROMOTION"
    )


@override_settings(FEATURE_MARKETPLACE=True)
def test_course_checkout_promotion_can_grant_theory_bonus():
    user, checkout = _enroll_with_theory_bonus("course-promo@example.com")

    redemption = PaymentPromotionRedemption.objects.get(checkout_session=checkout)
    assert checkout.amount == 4000
    assert checkout.promotion_code.code == "KURS-TEORIA7"
    assert redemption.status == PaymentPromotionRedemptionStatus.REDEEMED
    assert _bonus(user).status == PaymentEntitlementStatus.ACTIVE


@override_settings(FEATURE_MARKETPLACE=True)
def test_full_refund_revokes_the_promotion_bonus_with_the_purchase():
    user, checkout = _enroll_with_theory_bonus("course-promo-refund@example.com")

    settle_refund(
        create_refund_for_session(
            session=checkout,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Zwrot testowy",
        )
    )

    bonus = _bonus(user)
    assert bonus.status == PaymentEntitlementStatus.REVOKED
    assert bonus.metadata["revokedBy"] == "payment_refund"


@override_settings(FEATURE_MARKETPLACE=True)
def test_partial_refund_leaves_the_promotion_bonus():
    user, checkout = _enroll_with_theory_bonus("course-promo-partial@example.com")

    settle_refund(
        create_refund_for_session(
            session=checkout,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=1000,
            reason="Zwrot częściowy",
        )
    )

    assert _bonus(user).status == PaymentEntitlementStatus.ACTIVE
