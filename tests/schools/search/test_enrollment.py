import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    CoursePaymentProvider,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseVariant,
    SchoolInstructor,
)

pytestmark = pytest.mark.django_db


def test_course_offer_enrollment_creates_active_course_from_checkout_selection(
    django_user_model,
):
    user = django_user_model.objects.create_user(
        email="kursant@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Checkout",
        city="Warszawa",
        email="checkout@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )
    extra = offer.extras.create(
        name="Dodatkowa jazda",
        description="Jedna godzina praktyki",
        price=180,
        unit_label="godz.",
        min_quantity=1,
        max_quantity=10,
        discount_rules=[{"minQuantity": 3, "unitPrice": 160}],
    )
    instructor = SchoolInstructor.objects.create(
        school=school,
        name="Anna Instruktor",
        categories=["B"],
        rating=4.9,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedInstructorUuid": str(instructor.uuid),
            "selectedExtras": [{"uuid": str(extra.uuid), "quantity": 3}],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.course_offer == offer
    assert enrollment.school == school
    assert enrollment.category == "B"
    assert enrollment.instructor_name == "Anna Instruktor"
    assert enrollment.selected_extras == [
        {
            "uuid": str(extra.uuid),
            "name": "Dodatkowa jazda",
            "quantity": 3,
            "unitLabel": "godz.",
            "unitPrice": 160,
            "totalPrice": 480,
        }
    ]
    assert enrollment.total_price == 4380

    payment = CoursePayment.objects.get(enrollment=enrollment)
    assert payment.amount == 4380
    assert payment.status == CoursePaymentStatus.SUCCEEDED
    assert payment.provider == CoursePaymentProvider.DEMO
    assert payment.provider_reference.startswith("DEMO-")

    assert response.data["totalPrice"] == 4380
    assert response.data["payment"]["status"] == CoursePaymentStatus.SUCCEEDED
    assert response.data["enrollment"]["courseOfferUuid"] == str(offer.uuid)
    assert response.data["enrollment"]["selectedExtras"][0]["quantity"] == 3


def test_course_offer_enrollment_allows_more_than_one_active_course(django_user_model):
    user = django_user_model.objects.create_user(
        email="aktywny@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    category_am = LicenseCategory.objects.get(code="AM")
    school = DrivingSchool.objects.create(
        name="OSK Wiele Kursow",
        city="Warszawa",
    )
    existing_offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_am,
        base_price=1700,
    )
    new_offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    CourseEnrollment.objects.create(
        user=user,
        school=school,
        course_offer=existing_offer,
        category="AM",
        course_label="Kurs kategorii AM",
        started_at=timezone.localdate(),
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{new_offer.uuid}/enroll/",
        {
            "selectedExtras": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert CourseEnrollment.objects.filter(user=user).count() == 2
    assert CourseEnrollment.objects.filter(user=user, category="B").exists()


def test_course_offer_enrollment_requires_eligible_user(django_user_model):
    user = django_user_model.objects.create_user(
        email="mlody@example.com",
        password="testpass123",
        birth_date=timezone.localdate(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Wiek",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedExtras": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "najwcześniej" in str(response.data["non_field_errors"][0])
    assert CourseEnrollment.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_rejects_failed_demo_payment(django_user_model):
    user = django_user_model.objects.create_user(
        email="platnosc@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Demo Payment",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedExtras": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "paymentScenario": "failure",
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    payment = CoursePayment.objects.get(user=user)
    assert payment.status == CoursePaymentStatus.FAILED
    assert payment.enrollment is None


def test_course_offer_enrollment_uses_selected_course_variant(django_user_model):
    user = django_user_model.objects.create_user(
        email="wariant@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Wariant",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        name="Kurs B",
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )
    variant = SchoolCourseVariant.objects.create(
        course_offer=offer,
        variant_type="EXPRESS",
        name="Kurs B ekspresowy",
        price=5300,
        theory_hours=30,
        practice_hours=30,
        is_default=False,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedVariantUuid": str(variant.uuid),
            "selectedExtras": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.course_variant == variant
    assert enrollment.course_label == "Kurs B · Kurs B ekspresowy"
    assert enrollment.total_price == 5300
    assert enrollment.theory_required == 30
    assert enrollment.practice_required == 30
    assert response.data["totalPrice"] == 5300
    assert response.data["enrollment"]["courseVariantUuid"] == str(variant.uuid)


def test_course_offer_enrollment_allows_be_course_without_existing_b_license(
    django_user_model,
):
    user = django_user_model.objects.create_user(
        email="be@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_be = LicenseCategory.objects.get(code="B+E")
    school = DrivingSchool.objects.create(
        name="OSK Przyczepa",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_be,
        name="Kurs B+E",
        base_price=2800,
        theory_hours=0,
        practice_hours=15,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedExtras": [],
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.category == "B+E"
    assert enrollment.total_price == 2800
