import pytest
from django.test import override_settings
from django.utils import timezone

from apps.payments.constants import (
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentSellerAccount,
)
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolCourseOffer,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import get_category
from tests.helpers.users import create_user
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def test_premium_checkout_grants_premium_and_theory_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-yearly"),
        format="json",
    )

    assert response.status_code == 201
    assert {entitlement.code for entitlement in PaymentEntitlement.objects.filter(user=user)} == {
        PREMIUM_ACCESS_ENTITLEMENT,
        THEORY_ACCESS_ENTITLEMENT,
    }


@override_settings(FEATURE_MARKETPLACE=True)
def test_course_enrollment_uses_central_checkout_session(django_user_model):
    user = create_user(
        email="central-course@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    school = DrivingSchool.objects.create(name="OSK Centralne Platnosci", city="Warszawa")
    # A school in onboarding cannot sell (L26-PAY-02), and this test is about the
    # checkout, not about the gate.
    approve_school_seller_account(school)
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
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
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
