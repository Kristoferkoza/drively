import pytest
from rest_framework.test import APIClient

from apps.schools.models import DrivingSchool

pytestmark = pytest.mark.django_db


def create_school(name, city, **kwargs):
    return DrivingSchool.objects.create(name=name, city=city, email="kontakt@example.com", **kwargs)


def test_cities_endpoint_aggregates_active_schools():
    create_school("OSK 1", "Warszawa")
    create_school("OSK 2", "Warszawa")
    create_school("OSK 3", "Łódź")
    create_school("OSK 4", "Łódź", is_active=False)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    assert response.data == [
        {"city": "Warszawa", "citySlug": "warszawa", "schoolCount": 2},
        {"city": "Łódź", "citySlug": "lodz", "schoolCount": 1},
    ]


def test_cities_endpoint_sorts_ties_by_city_name():
    create_school("OSK 1", "Gdańsk")
    create_school("OSK 2", "Kraków")

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert [entry["citySlug"] for entry in response.data] == ["gdansk", "krakow"]


def test_cities_endpoint_empty_when_no_active_schools():
    create_school("OSK 1", "Warszawa", is_active=False)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    assert response.data == []
