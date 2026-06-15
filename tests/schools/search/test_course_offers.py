import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolVehicle,
)

pytestmark = pytest.mark.django_db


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
    extra = offer.extras.create(
        name="Dodatkowa jazda",
        description="Jedna godzina praktyki",
        price=180,
        unit_label="godz.",
        max_quantity=10,
        discount_rules=[{"minQuantity": 5, "unitPrice": 170}],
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
    assert response.data["courseExtras"] == [
        {
            "uuid": str(extra.uuid),
            "name": "Dodatkowa jazda",
            "description": "Jedna godzina praktyki",
            "price": 180,
            "unitLabel": "godz.",
            "minQuantity": 1,
            "maxQuantity": 10,
            "quantityStep": 1,
            "discountRules": [{"minQuantity": 5, "unitPrice": 170}],
        }
    ]
