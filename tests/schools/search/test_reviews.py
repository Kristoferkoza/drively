import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
    SchoolReview,
    SchoolReviewStatus,
)

pytestmark = pytest.mark.django_db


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
