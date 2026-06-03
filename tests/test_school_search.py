import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.users.models import User

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CoursePayment,
    CoursePaymentProvider,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
)

pytestmark = pytest.mark.django_db


def create_practical_exam_results(school, *, passed: int, failed: int):
    category = LicenseCategory.objects.get(code="B")
    for index, status in enumerate(
        [CourseExamStatus.PASSED] * passed + [CourseExamStatus.FAILED] * failed,
        start=1,
    ):
        student = User.objects.create_user(
            email=f"{school.uuid}-result-{index}@example.com",
            password="testpass123",
        )
        enrollment = CourseEnrollment.objects.create(
            user=student,
            school=school,
            category=category.code,
            course_label="Kurs B",
            status="INACTIVE",
            started_at=timezone.datetime(2025, 1, 1).date(),
        )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            scheduled_at=timezone.now(),
            practice_passed=status == CourseExamStatus.PASSED,
        )


def test_public_school_search_returns_only_active_offers_for_requested_category():
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        street="ul. Testowa 1",
        email="kontakt@example.com",
        phone="+48 123 123 123",
        rating=4.8,
        pass_rate=72,
        registry_number="OSK/123/2026",
        registry_authority="Prezydent m.st. Warszawy",
        registry_verified_at=timezone.now(),
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        base_price=4900,
        is_active=False,
    )

    response = APIClient().get("/api/v1/schools/search/", {"kategoria": "B"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["categories"] == ["B"]
    assert response.data["items"][0]["location"] is None
    assert response.data["items"][0]["distanceKm"] is None
    assert response.data["items"][0]["isRegistryVerified"] is True


def test_public_school_search_filters_and_sorts_by_distance():
    category_b = LicenseCategory.objects.get(code="B")
    nearby_school = DrivingSchool.objects.create(
        name="OSK Blisko",
        city="Warszawa",
        street="ul. Bliska 1",
        email="blisko@example.com",
        phone="+48 123 123 123",
        latitude="52.229700",
        longitude="21.013200",
        rating=4.6,
        pass_rate=72,
        is_registry_verified=True,
    )
    far_school = DrivingSchool.objects.create(
        name="OSK Daleko",
        city="Warszawa",
        street="ul. Daleka 1",
        email="daleko@example.com",
        phone="+48 123 123 123",
        latitude="52.400600",
        longitude="20.926200",
        rating=4.9,
        pass_rate=80,
        is_registry_verified=True,
    )
    no_location_school = DrivingSchool.objects.create(
        name="OSK Bez lokalizacji",
        city="Warszawa",
        street="ul. Nieznana 1",
        email="bez-lokalizacji@example.com",
        phone="+48 123 123 123",
        rating=5.0,
        pass_rate=90,
        is_registry_verified=True,
    )
    for school in [nearby_school, far_school, no_location_school]:
        SchoolCourseOffer.objects.create(
            school=school,
            category=category_b,
            base_price=3900,
        )

    response = APIClient().get(
        "/api/v1/schools/search/",
        {
            "kategoria": "B",
            "latitude": "52.229700",
            "longitude": "21.013200",
            "radiusKm": "10",
            "sortowanie": "distance",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(nearby_school.uuid)
    assert response.data["items"][0]["distanceKm"] == 0
    assert response.data["items"][0]["location"] == {
        "latitude": 52.2297,
        "longitude": 21.0132,
        "googleMapsUrl": (
            "https://www.google.com/maps/search/?api=1&query=52.229700,21.013200"
        ),
    }


def test_public_school_search_supports_advanced_course_filters():
    category_b = LicenseCategory.objects.get(code="B")
    matching_school = DrivingSchool.objects.create(
        name="OSK Dopasowane Filtry",
        city="Warszawa",
        street="ul. Dobra 1",
        email="dopasowane@example.com",
        phone="+48 123 123 123",
        rating=4.7,
        pass_rate=76,
        is_registry_verified=True,
    )
    too_expensive_school = DrivingSchool.objects.create(
        name="OSK Za Drogo",
        city="Warszawa",
        street="ul. Droga 1",
        email="drogo@example.com",
        phone="+48 123 123 123",
        rating=4.9,
        pass_rate=90,
        is_registry_verified=True,
    )
    unverified_school = DrivingSchool.objects.create(
        name="OSK Niezweryfikowane",
        city="Warszawa",
        street="ul. Robocza 1",
        email="niezweryfikowane@example.com",
        phone="+48 123 123 123",
        rating=4.8,
        pass_rate=88,
        is_registry_verified=False,
    )
    SchoolCourseOffer.objects.create(
        school=matching_school,
        category=category_b,
        base_price=4100,
        practice_hours=36,
        installments_available=True,
    )
    create_practical_exam_results(matching_school, passed=8, failed=2)
    SchoolCourseOffer.objects.create(
        school=too_expensive_school,
        category=category_b,
        base_price=5200,
        practice_hours=40,
        installments_available=True,
    )
    SchoolCourseOffer.objects.create(
        school=unverified_school,
        category=category_b,
        base_price=3900,
        practice_hours=38,
        installments_available=True,
    )

    response = APIClient().get(
        "/api/v1/schools/search/",
        {
            "kategoria": "B",
            "cenaOd": "3500",
            "cenaDo": "4500",
            "raty": "true",
            "minOcena": "4.5",
            "minZdawalnosc": "70",
            "minGodzinPraktyki": "35",
            "tylkoZweryfikowane": "true",
            "sortowanie": "price",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_school.uuid)
    assert response.data["items"][0]["passRate"] == 80
    assert response.data["items"][0]["courses"][0]["basePrice"] == 4100


def test_public_school_search_filters_courses_available_for_current_user(
    django_user_model,
):
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Dostępny Kurs",
        city="Warszawa",
        email="dostepny@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    adult_user = django_user_model.objects.create_user(
        email="adult-filter@example.com",
        password="testpass123",
        birth_date=timezone.datetime(1995, 1, 1).date(),
    )
    too_young_user = django_user_model.objects.create_user(
        email="young-filter@example.com",
        password="testpass123",
        birth_date=timezone.localdate(),
    )

    client = APIClient()
    client.force_authenticate(user=adult_user)
    adult_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "dostepneTeraz": "true"},
    )

    client.force_authenticate(user=too_young_user)
    young_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "dostepneTeraz": "true"},
    )

    assert adult_response.status_code == 200
    assert adult_response.data["totalCount"] == 1
    assert adult_response.data["items"][0]["uuid"] == str(school.uuid)
    assert young_response.status_code == 200
    assert young_response.data["totalCount"] == 0


def test_public_school_detail_marks_unavailable_course_offers_for_user(
    django_user_model,
):
    user = django_user_model.objects.create_user(
        email="too-young-detail@example.com",
        password="testpass123",
        birth_date=timezone.localdate(),
    )
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Niedostępne Kategorie",
        city="Warszawa",
        email="niedostepne@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.get(f"/api/v1/schools/public/{school.uuid}/")

    assert response.status_code == 200
    course = response.data["courses"][0]
    assert course["category"] == "B"
    assert course["requirements"]["canStartCourse"] is False
    assert course["requirements"]["eligibleFrom"] is not None


def test_public_school_search_paginates_results_without_losing_total_count():
    category_b = LicenseCategory.objects.get(code="B")
    school_names = ["OSK Alfa", "OSK Bravo", "OSK Charlie"]

    for name in school_names:
        school = DrivingSchool.objects.create(
            name=name,
            city="Warszawa",
            email=f"{name.lower().replace(' ', '.')}@example.com",
            phone="+48 123 123 123",
            rating=4.8,
            pass_rate=70,
            is_registry_verified=True,
        )
        SchoolCourseOffer.objects.create(
            school=school,
            category=category_b,
            base_price=3900,
        )

    response = APIClient().get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "limit": "1", "offset": "1"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 3
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["name"] == "OSK Bravo"


def test_public_school_reviews_support_filters_summary_and_pagination():
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    school = DrivingSchool.objects.create(
        name="OSK Publiczne Opinie",
        city="Warszawa",
        email="opinie@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    public_newest = SchoolReview.objects.create(
        school=school,
        author_name="Anna Kursantka",
        category=category_b,
        rating=5,
        date=timezone.datetime(2026, 3, 1).date(),
        comment="Bardzo dobra szkoła jazdy.",
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Marek Kursant",
        category=category_b,
        rating=4,
        date=timezone.datetime(2026, 2, 1).date(),
        comment="Polecam instruktora.",
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Katarzyna Kursantka",
        category=category_a,
        rating=5,
        date=timezone.datetime(2026, 1, 1).date(),
        comment="Dobry kurs motocyklowy.",
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Ukryty kursant",
        category=category_b,
        rating=1,
        date=timezone.datetime(2026, 4, 1).date(),
        comment="Niepubliczna opinia.",
        status=SchoolReviewStatus.HIDDEN,
    )

    response = APIClient().get(
        f"/api/v1/schools/public/{school.uuid}/reviews/",
        {
            "szukaj": "dobra",
            "ocena": "5",
            "kategoria": "B",
            "sortowanie": "date-asc",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(public_newest.uuid)
    assert "status" not in response.data["items"][0]
    assert response.data["items"][0]["category"] == "B"
    assert response.data["items"][0]["categoryName"] == category_b.name
    assert response.data["summary"]["publicCount"] == 3
    rating_counts = {
        item["rating"]: item["count"]
        for item in response.data["summary"]["ratingCounts"]
    }
    assert rating_counts[5] == 2
    assert rating_counts[1] == 0


def test_public_school_reviews_returns_404_for_inactive_school():
    school = DrivingSchool.objects.create(
        name="OSK Nieaktywne Opinie",
        city="Warszawa",
        is_active=False,
    )

    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/reviews/")

    assert response.status_code == 404


def test_course_offer_detail_includes_legal_requirements_and_school_assets():
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        email="kontakt@example.com",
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
    SchoolInstructor.objects.create(
        school=school,
        name="Anna Instruktor",
        categories=["B"],
        rating=4.9,
    )
    SchoolVehicle.objects.create(
        school=school,
        brand="Toyota",
        model="Yaris",
        year=2025,
        license_category=category_b,
    )

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert response.data["category"] == "B"
    assert response.data["requirements"]["minAgeYears"] == 17
    assert response.data["requirements"]["requiresMedicalCertificate"] is True
    assert response.data["instructors"][0]["name"] == "Anna Instruktor"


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
            "selectedExtraUuids": [str(extra.uuid), str(extra.uuid)],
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
    assert enrollment.selected_extra_uuids == [str(extra.uuid)]
    assert enrollment.total_price == 4080

    payment = CoursePayment.objects.get(enrollment=enrollment)
    assert payment.amount == 4080
    assert payment.status == CoursePaymentStatus.SUCCEEDED
    assert payment.provider == CoursePaymentProvider.DEMO
    assert payment.provider_reference.startswith("DEMO-")

    assert response.data["totalPrice"] == 4080
    assert response.data["payment"]["status"] == CoursePaymentStatus.SUCCEEDED
    assert response.data["enrollment"]["courseOfferUuid"] == str(offer.uuid)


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
            "selectedExtraUuids": [],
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
            "selectedExtraUuids": [],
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
            "selectedExtraUuids": [],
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
