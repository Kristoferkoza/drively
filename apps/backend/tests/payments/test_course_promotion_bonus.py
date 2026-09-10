import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import (
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import CoursePayment, DrivingSchool, SchoolCourseOffer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import get_category
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


@override_settings(FEATURE_MARKETPLACE=True)
def test_course_checkout_promotion_can_grant_theory_bonus(django_user_model):
    user = create_user(
        email="course-promo@example.com",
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
    redemption = PaymentPromotionRedemption.objects.get(checkout_session=checkout)
    assert checkout.amount == 4000
    assert checkout.promotion_code.code == "KURS-TEORIA7"
    assert redemption.status == PaymentPromotionRedemptionStatus.REDEEMED
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        grant_source="PROMOTION",
    ).exists()
