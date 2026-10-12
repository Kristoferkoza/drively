from unittest import mock

import pytest
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.payments.choices import PaymentCheckoutConsentType
from apps.payments.models import PaymentCheckoutSession, PaymentOrder
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    CoursePayment,
    CoursePaymentProvider,
    CoursePaymentStatus,
    CourseTheoryMode,
    DrivingHourBalance,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceType,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import approve_school_for_sale, create_enrollment, create_membership
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def _selling_school(**fields):
    """A school approved to take money, because these tests buy a course.

    A school in onboarding cannot sell, and the subject here is
    the enrollment checkout, not the gate in front of it.
    """
    school = DrivingSchool.objects.create(**fields)
    approve_school_for_sale(school)
    return school


def test_course_offer_enrollment_creates_active_course_from_checkout_selection(
    django_user_model,
):
    user = create_user(
        email="kursant@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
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
    )
    instructor = create_membership(
        create_user(
            email="checkout-instructor@example.com",
            password="testpass123",
            birth_date=timezone.datetime(1990, 1, 1).date(),
            first_name="Anna",
            last_name="Instruktor",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedInstructorUuid": str(instructor.user.uuid),
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.course_offer == offer
    assert enrollment.school == school
    assert enrollment.category == "B"
    assert enrollment.preferred_instructor == instructor
    assert enrollment.preferred_instructor_name == "Anna Instruktor"
    assert enrollment.instructor_name == ""
    assert enrollment.assigned_instructor is None
    assert enrollment.selected_service_addons == []
    assert enrollment.total_price == 3900
    # This path is the paid Drively checkout, so the match belongs to the
    # marketplace, the column has to say so, not fall back to its default.
    assert enrollment.source == CourseEnrollmentSource.MARKETPLACE

    payment = CoursePayment.objects.get(enrollment=enrollment)
    assert payment.amount == 3900
    assert payment.status == CoursePaymentStatus.SUCCEEDED
    assert payment.provider == CoursePaymentProvider.DEMO
    assert payment.provider_reference.startswith("DEMO-")

    assert response.data["totalPrice"] == 3900
    assert response.data["payment"]["status"] == CoursePaymentStatus.SUCCEEDED
    assert response.data["enrollment"]["courseOfferUuid"] == str(offer.uuid)
    assert response.data["enrollment"]["selectedServiceAddons"] == []


def test_course_offer_enrollment_uses_selected_theory_mode(django_user_model):
    user = create_user(
        email="teoria@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
        name="OSK Teoria",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    SchoolCourseTheoryOption.objects.create(
        course_offer=offer,
        mode=CourseTheoryMode.ONLINE,
        name="Teoria zdalna",
        is_default=True,
    )
    SchoolCourseTheoryOption.objects.create(
        course_offer=offer,
        mode=CourseTheoryMode.ON_SITE,
        name="Teoria stacjonarna",
        price_delta=250,
        sort_order=1,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedTheoryMode": CourseTheoryMode.ON_SITE,
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.theory_mode == CourseTheoryMode.ON_SITE
    assert enrollment.theory_mode_label == "Teoria stacjonarna"
    assert enrollment.theory_price_delta == 250
    assert enrollment.total_price == 4150
    assert response.data["totalPrice"] == 4150
    assert response.data["enrollment"]["theoryMode"] == CourseTheoryMode.ON_SITE
    assert response.data["enrollment"]["theoryPriceDelta"] == 250

    payment = CoursePayment.objects.get(enrollment=enrollment)
    checkout = PaymentCheckoutSession.objects.get(
        provider_reference=payment.provider_reference,
    )
    assert checkout.amount == 4150
    assert checkout.metadata["courseBaseAmount"] == 4150
    assert checkout.metadata["theoryOption"]["mode"] == CourseTheoryMode.ON_SITE
    assert checkout.metadata["theoryOption"]["priceDelta"] == 250


def test_course_offer_enrollment_rejects_no_theory_for_theory_variant(
    django_user_model,
):
    user = create_user(
        email="bez-teorii@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Bez Teorii", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedTheoryMode": CourseTheoryMode.NONE,
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_forces_no_theory_for_practice_only_variant(
    django_user_model,
):
    user = create_user(
        email="praktyka-only@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_be = LicenseCategory.objects.get(code="B+E")
    school = _selling_school(name="OSK Praktyka", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_be,
        base_price=2800,
        theory_hours=0,
        practice_hours=15,
    )

    client = authenticated_client(user)
    response = client.post(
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
    assert enrollment.theory_mode == CourseTheoryMode.NONE
    assert enrollment.theory_required == 0
    # B+E has no statutory theory minimum at all (§ 9 ust. 1 pkt 1
    # omits the trailer categories), so there is no first aid figure to claim.
    assert enrollment.first_aid_required == 0


def test_course_offer_enrollment_allows_more_than_one_active_course(django_user_model):
    user = create_user(
        email="aktywny@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    category_am = LicenseCategory.objects.get(code="AM")
    school = _selling_school(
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
    create_enrollment(
        user=user,
        school=school,
        course_offer=existing_offer,
        category="AM",
        course_label="Kurs kategorii AM",
        started_at=timezone.localdate(),
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{new_offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert CourseEnrollment.objects.filter(user=user).count() == 2
    assert CourseEnrollment.objects.filter(user=user, category="B").exists()


def test_course_offer_enrollment_requires_eligible_user(django_user_model):
    user = create_user(
        email="mlody@example.com",
        password="testpass123",
        birth_date=timezone.localdate(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
        name="OSK Wiek",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"nonFieldErrors": ["enrollment_not_eligible"]}
    assert CourseEnrollment.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_rejects_failed_demo_payment(django_user_model):
    user = create_user(
        email="platnosc@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
        name="OSK Demo Payment",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
            "paymentScenario": "failure",
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    payment = CoursePayment.objects.get(user=user)
    assert payment.status == CoursePaymentStatus.FAILED
    assert payment.enrollment is None


def test_course_offer_enrollment_rolls_back_charge_when_enrollment_fails(
    django_user_model,
):
    """A crash after a successful charge must roll back the payment as well, so a
    student is never billed for a course that was not actually created."""
    user = create_user(
        email="rollback@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Rollback", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    client.raise_request_exception = False

    with mock.patch(
        "apps.schools.serializers.enrollments.create.sync_required_course_documents",
        side_effect=RuntimeError("document sync exploded"),
    ):
        response = client.post(
            f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
            {
                "acceptedTerms": True,
                "acceptedPolicy": True,
                "acceptedServiceStart": True,
            },
            format="json",
        )

    assert response.status_code == 500
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    # The successful charge was rolled back together with the failed enrollment.
    assert CoursePayment.objects.filter(user=user).count() == 0
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_uses_selected_course_variant(django_user_model):
    user = create_user(
        email="wariant@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
        name="OSK Wariant",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        name="Kurs B",
        base_price=3900,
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

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedVariantUuid": str(variant.uuid),
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.course_variant == variant
    assert enrollment.course_label == "Kurs B · Kurs B ekspresowy"
    assert enrollment.total_price == 5300
    # The variant's 30h theory total is 26h of lectures plus 4h of
    # first aid (§ 9 ust. 1 pkt 1), not 30h plus a separate first aid block.
    assert enrollment.theory_required == 26
    assert enrollment.first_aid_required == 4
    assert enrollment.practice_required == 30
    assert response.data["totalPrice"] == 5300
    assert response.data["enrollment"]["courseVariantUuid"] == str(variant.uuid)


def test_course_offer_enrollment_allows_be_course_without_existing_b_license(
    django_user_model,
):
    user = create_user(
        email="be@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_be = LicenseCategory.objects.get(code="B+E")
    school = _selling_school(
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

    client = authenticated_client(user)
    response = client.post(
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
    assert enrollment.category == "B+E"
    assert enrollment.total_price == 2800


def test_course_offer_enrollment_accepts_catalog_service_addons(django_user_model):
    user = create_user(
        email="service-addon@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(
        name="OSK Dodatki Katalogowe",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    service = SchoolService.objects.create(
        school=school,
        name="Pakiet jazd doszkalających",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=170,
        standalone_price=200,
        unit_label="godz.",
        min_quantity=1,
        max_quantity=20,
        course_addon_discount_rules=[{"minQuantity": 10, "unitPrice": 160}],
        available_as_course_addon=True,
        available_standalone=True,
    )
    service.categories.add(category_b)

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedServiceAddons": [
                {"uuid": str(service.uuid), "quantity": 10},
            ],
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    assert enrollment.total_price == 5500
    assert enrollment.selected_service_addons == [
        {
            "uuid": str(service.uuid),
            "sourceType": "school_service",
            "name": "Pakiet jazd doszkalających",
            "serviceType": SchoolServiceType.DRIVING_HOURS,
            "fulfillmentType": SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
            "quantity": 10,
            "unitLabel": "godz.",
            "unitPrice": 160,
            "totalPrice": 1600,
            "purchaseContext": "COURSE_ADDON",
        }
    ]

    payment = CoursePayment.objects.get(enrollment=enrollment)
    checkout = PaymentCheckoutSession.objects.get(
        provider_reference=payment.provider_reference,
    )
    assert checkout.amount == 5500
    assert checkout.metadata["courseBaseAmount"] == 3900
    assert checkout.metadata["serviceAddonsAmount"] == 1600
    assert checkout.metadata["serviceAddons"][0]["uuid"] == str(service.uuid)

    order = PaymentOrder.objects.get(checkout_session=checkout)
    lines = {line.line_key: line for line in order.lines.order_by("line_key")}
    assert set(lines) == {"primary", f"school-service:{service.uuid}"}
    assert lines["primary"].total_amount == 3900
    assert lines[f"school-service:{service.uuid}"].quantity == 10
    assert lines[f"school-service:{service.uuid}"].unit_amount == 160
    assert lines[f"school-service:{service.uuid}"].total_amount == 1600
    assert lines[f"school-service:{service.uuid}"].source_type == "school_service"

    service_order = SchoolServiceOrder.objects.get(
        checkout_session=checkout,
        service=service,
    )
    assert service_order.user == user
    assert service_order.school == school
    assert service_order.quantity == 10
    assert service_order.unit_price == 160
    assert service_order.total_amount == 1600
    assert service_order.metadata["purchaseContext"] == "COURSE_ADDON"
    assert service_order.metadata["courseOfferUuid"] == str(offer.uuid)
    assert service_order.metadata["courseCategory"] == offer.category.code
    assert "hasSchoolCourse" not in service_order.metadata

    balance = DrivingHourBalance.objects.get(service_order=service_order)
    assert balance.user == user
    assert balance.school == school
    assert balance.service == service
    assert balance.category == category_b
    assert balance.purchased_units == 10
    assert balance.available_units == 10


def test_course_offer_enrollment_creates_multiple_service_orders_for_addons(
    django_user_model,
):
    user = create_user(
        email="multiple-service-addons@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Kilka Uslug", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    driving_service = SchoolService.objects.create(
        school=school,
        name="Jazdy doszkalające",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=180,
        standalone_price=200,
        unit_label="godz.",
        min_quantity=1,
        max_quantity=20,
        available_as_course_addon=True,
        available_standalone=True,
    )
    medical_service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        course_addon_price=0,
        standalone_price=250,
        min_quantity=1,
        max_quantity=1,
        available_as_course_addon=True,
        available_standalone=True,
    )
    driving_service.categories.add(category_b)
    medical_service.categories.add(category_b)

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedServiceAddons": [
                {"uuid": str(driving_service.uuid), "quantity": 2},
                {"uuid": str(medical_service.uuid), "quantity": 1},
            ],
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(user=user)
    payment = CoursePayment.objects.get(enrollment=enrollment)
    checkout = PaymentCheckoutSession.objects.get(
        provider_reference=payment.provider_reference,
    )
    orders = SchoolServiceOrder.objects.filter(checkout_session=checkout).order_by(
        "service__name",
    )
    assert orders.count() == 2
    assert {order.service for order in orders} == {driving_service, medical_service}
    medical_order = next(order for order in orders if order.service == medical_service)
    assert medical_order.unit_price == 0
    assert medical_order.total_amount == 0
    assert (
        DrivingHourBalance.objects.filter(
            service_order__checkout_session=checkout,
        ).count()
        == 1
    )


def test_course_offer_enrollment_rejects_unmatched_service_addon_category(
    django_user_model,
):
    user = create_user(
        email="invalid-service-addon@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    school = _selling_school(
        name="OSK Kategorie Dodatkow",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    service = SchoolService.objects.create(
        school=school,
        name="Wypożyczenie motocykla",
        service_type=SchoolServiceType.VEHICLE_RENTAL,
        fulfillment_type=SchoolServiceFulfillmentType.RENTAL_RESERVATION,
        course_addon_price=300,
        standalone_price=400,
        available_as_course_addon=True,
        available_standalone=True,
    )
    service.categories.add(category_a)

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "selectedServiceAddons": [
                {"uuid": str(service.uuid), "quantity": 1},
            ],
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_requires_the_early_service_start_request(
    django_user_model,
):
    """Art. 15 ust. 3 / art. 21 ust. 2 u.p.k. require an explicit
    request to start performance before the withdrawal deadline; the checkout
    must refuse to charge without it, not assume the request was made."""
    user = create_user(
        email="brak-zgody@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Brak Zgody", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": False,
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_requires_the_early_service_start_field(
    django_user_model,
):
    """The field is required, not merely checked for truthiness:
    an old client that never sends it must 400 too, not fall back to a
    default that silently grants the request nobody made."""
    user = create_user(
        email="pole-brakuje@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Pole Brakuje", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert CourseEnrollment.objects.filter(user=user).count() == 0
    assert PaymentCheckoutSession.objects.filter(user=user).count() == 0


def test_course_offer_enrollment_records_the_early_service_start_consent(
    django_user_model,
):
    """An accepted early-start request is stored as a PaymentCheckoutConsent row with version,
    statement, IP and user agent, as the other checkouts store it.
    """
    user = create_user(
        email="zgoda-zapisana@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = _selling_school(name="OSK Zgoda Zapisana", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = authenticated_client(user)
    response = client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
        },
        format="json",
        HTTP_USER_AGENT="pytest-agent/1.0",
        REMOTE_ADDR="203.0.113.10",
    )

    assert response.status_code == 201
    payment = CoursePayment.objects.get(user=user)
    checkout = PaymentCheckoutSession.objects.get(
        provider_reference=payment.provider_reference,
    )
    assert {consent.consent_type for consent in checkout.consents.all()} == {
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    }
    service_start_consent = checkout.consents.get(
        consent_type=PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    )
    assert service_start_consent.version
    # The stored statement names the course, not the "digital content" wording
    # of materials and subscriptions.
    assert "szkolenia" in service_start_consent.statement
    assert "dostępu cyfrowego" not in service_start_consent.statement
    assert service_start_consent.ip_address == "203.0.113.10"
    assert service_start_consent.user_agent == "pytest-agent/1.0"


@pytest.mark.parametrize(
    (
        "category_code",
        "offer_theory_hours",
        "expected_first_aid_required",
        "expected_theory_required",
    ),
    [
        # § 9 ust. 1 pkt 1 of the training-hours regulation (Dz.U. 2018 poz.
        # 1885), folded into apps.licensing.services.FIRST_AID_REQUIRED_HOURS_BY_CATEGORY
        # (docs/research/2026-08-14-egzamin-teoretyczny-pl.md §4.1):
        ("B", 30, 4, 26),  # 26h of lectures + 4h of first aid = 30h total
        ("AM", 6, 1, 5),  # 5h of lectures + 1h of first aid (Dz.U. 2016 poz. 1584 lit. e)
        ("C", 20, 0, 20),  # recognised from cat. B (§ 5 ust. 4), no hours of its own
    ],
)
def test_course_offer_enrollment_sets_first_aid_hours_by_category(
    django_user_model,
    category_code,
    offer_theory_hours,
    expected_first_aid_required,
    expected_theory_required,
):
    user = create_user(
        email=f"pierwsza-pomoc-{category_code.lower()}@example.com",
        password="testpass123",
        birth_date=timezone.datetime(1995, 1, 1).date(),
    )
    category = LicenseCategory.objects.get(code=category_code)
    school = _selling_school(
        name=f"OSK Pierwsza Pomoc {category_code}",
        city="Warszawa",
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        base_price=3000,
        theory_hours=offer_theory_hours,
        practice_hours=20,
    )

    client = authenticated_client(user)
    response = client.post(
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
    # Carving first aid out of the offer's advertised theory total keeps the
    # sum equal to what the buyer saw before paying.
    assert enrollment.first_aid_required == expected_first_aid_required
    assert enrollment.theory_required == expected_theory_required
    assert enrollment.theory_required + enrollment.first_aid_required == offer_theory_hours


def _checkout(client, offer, **fields):
    return client.post(
        f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
        {
            "acceptedTerms": True,
            "acceptedPolicy": True,
            "acceptedServiceStart": True,
            "paymentScenario": "success",
            **fields,
        },
        format="json",
    )


def test_checkout_refuses_an_offer_without_a_price(django_user_model):
    """A price of 0 zł is a gap in the price list, not a free course."""
    user = create_user(
        email="bez-ceny@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    school = _selling_school(name="OSK Bez Ceny", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school, category=LicenseCategory.objects.get(code="B"), base_price=0
    )
    unpriced_variant = SchoolCourseVariant.objects.create(
        course_offer=offer, name="Bez ceny", price=0, theory_hours=30, practice_hours=30
    )
    client = authenticated_client(user)

    without_variant = _checkout(client, offer)
    chosen_unpriced = _checkout(client, offer, selectedVariantUuid=str(unpriced_variant.uuid))

    assert without_variant.status_code == 400
    assert "price_missing" in str(without_variant.data["codes"])
    assert chosen_unpriced.status_code == 400
    assert "price_missing" in str(chosen_unpriced.data["codes"])
    assert not CourseEnrollment.objects.filter(user=user).exists()
    assert not CoursePayment.objects.filter(user=user).exists()


def test_checkout_picks_a_priced_variant_over_an_unpriced_default(django_user_model):
    user = create_user(
        email="z-cena@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    school = _selling_school(name="OSK Wariant Z Cena", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school, category=LicenseCategory.objects.get(code="B"), base_price=0
    )
    SchoolCourseVariant.objects.create(
        course_offer=offer,
        name="Domyślny bez ceny",
        price=0,
        theory_hours=30,
        practice_hours=30,
        is_default=True,
    )
    SchoolCourseVariant.objects.create(
        course_offer=offer, name="Standard", price=3600, theory_hours=30, practice_hours=30
    )

    response = _checkout(authenticated_client(user), offer)

    assert response.status_code == 201
    assert CourseEnrollment.objects.get(user=user).course_variant.name == "Standard"
