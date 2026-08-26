import pytest
from django.utils import timezone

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
from tests.payments.checkout_materials import create_paid_driver_zone_material
from tests.payments.helpers import (
    material_checkout_payload,
    subscription_checkout_payload,
)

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
