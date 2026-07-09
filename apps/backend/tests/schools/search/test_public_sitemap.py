import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db


def create_school(name, city="Łódź", **kwargs):
    return DrivingSchool.objects.create(name=name, city=city, email="kontakt@example.com", **kwargs)


def test_sitemap_lists_active_schools_offers_and_cities():
    school = create_school("Auto Szkoła Łódzka")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    assert response.status_code == 200
    assert response.data["schools"] == [
        {
            "slug": school.slug,
            "citySlug": "lodz",
            "updatedAt": school.updated_at.isoformat(),
        }
    ]
    assert response.data["courseOffers"] == [
        {
            "uuid": str(offer.uuid),
            "schoolSlug": school.slug,
            "citySlug": "lodz",
            "updatedAt": offer.updated_at.isoformat(),
        }
    ]
    assert response.data["cities"] == [{"citySlug": "lodz"}]


def test_sitemap_excludes_inactive_schools_and_offers():
    inactive_school = create_school("Nieaktywna", is_active=False)
    active_school = create_school("Aktywna", city="Warszawa")
    SchoolCourseOffer.objects.create(
        school=inactive_school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3000,
    )
    SchoolCourseOffer.objects.create(
        school=active_school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3500,
        is_active=False,
    )

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    assert [entry["slug"] for entry in response.data["schools"]] == [active_school.slug]
    assert response.data["courseOffers"] == []
    assert response.data["cities"] == [{"citySlug": "warszawa"}]


def test_sitemap_updated_at_is_timezone_aware_iso():
    create_school("Auto Szkoła")

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    updated_at = response.data["schools"][0]["updatedAt"]
    assert "+" in updated_at or updated_at.endswith("Z")
