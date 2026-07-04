import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db


def create_school(name="Auto Szkoła Łódzka", city="Łódź", **kwargs):
    return DrivingSchool.objects.create(
        name=name,
        city=city,
        email="kontakt@example.com",
        phone="+48 123 123 123",
        **kwargs,
    )


def create_offer(school):
    return SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )


def test_public_detail_by_slug_returns_school():
    school = create_school()
    create_offer(school)

    response = APIClient().get(f"/api/v1/schools/public/by-slug/{school.slug}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(school.uuid)
    assert response.data["slug"] == "auto-szkola-lodzka"
    assert response.data["citySlug"] == "lodz"


def test_public_detail_by_slug_unknown_returns_404():
    response = APIClient().get("/api/v1/schools/public/by-slug/nie-ma-takiej/")
    assert response.status_code == 404


def test_public_detail_by_slug_inactive_school_returns_404():
    school = create_school(is_active=False)

    response = APIClient().get(f"/api/v1/schools/public/by-slug/{school.slug}/")

    assert response.status_code == 404


def test_public_detail_by_uuid_includes_slug_fields():
    school = create_school()
    create_offer(school)

    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/")

    assert response.status_code == 200
    assert response.data["slug"] == school.slug
    assert response.data["citySlug"] == "lodz"


def test_public_search_items_include_slug_fields():
    school = create_school()
    create_offer(school)

    response = APIClient().get("/api/v1/schools/search/")

    assert response.status_code == 200
    item = response.data["items"][0]
    assert item["slug"] == school.slug
    assert item["citySlug"] == "lodz"
