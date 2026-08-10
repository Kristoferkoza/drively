import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
)
from tests.helpers.school_search import create_practical_exam_results
from tests.helpers.schools import give_public_reviews

pytestmark = pytest.mark.django_db


def test_public_school_search_returns_only_active_offers_for_requested_category():
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        street="ul. Testowa 1",
        email="kontakt@example.com",
        phone="+48 123 123 123",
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

    response = APIClient().get("/api/v1/schools/search/", {"category": "B"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["categories"] == ["B"]
    assert response.data["items"][0]["location"] is None
    assert response.data["items"][0]["distanceKm"] is None
    assert response.data["items"][0]["isRegistryVerified"] is True


def test_public_school_search_supports_advanced_course_filters():
    category_b = LicenseCategory.objects.get(code="B")
    matching_school = DrivingSchool.objects.create(
        name="OSK Dopasowane Filtry",
        city="Warszawa",
        street="ul. Dobra 1",
        email="dopasowane@example.com",
        phone="+48 123 123 123",
        pass_rate=76,
        is_registry_verified=True,
    )
    too_expensive_school = DrivingSchool.objects.create(
        name="OSK Za Drogo",
        city="Warszawa",
        street="ul. Droga 1",
        email="drogo@example.com",
        phone="+48 123 123 123",
        pass_rate=90,
        is_registry_verified=True,
    )
    unverified_school = DrivingSchool.objects.create(
        name="OSK Niezweryfikowane",
        city="Warszawa",
        street="ul. Robocza 1",
        email="niezweryfikowane@example.com",
        phone="+48 123 123 123",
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
    # The query below asks for minRating 4.5, and the rating comes from reviews
    # now, so the school that is meant to match has to have them.
    give_public_reviews(matching_school, 4, 5)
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
            "category": "B",
            "minPrice": "3500",
            "maxPrice": "4500",
            "installmentsAvailable": "true",
            "minRating": "4.5",
            "minPassRate": "70",
            "minPracticeHours": "35",
            "verifiedOnly": "true",
            "sort": "price",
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
        {"category": "B", "availableNow": "true"},
    )

    client.force_authenticate(user=too_young_user)
    young_response = client.get(
        "/api/v1/schools/search/",
        {"category": "B", "availableNow": "true"},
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
