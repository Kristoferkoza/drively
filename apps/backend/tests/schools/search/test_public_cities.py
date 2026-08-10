import pytest
from rest_framework.test import APIClient

from apps.schools.models import DrivingSchool

from ...helpers.schools import give_public_reviews

pytestmark = pytest.mark.django_db


def create_school(name, city, **kwargs):
    return DrivingSchool.objects.create(name=name, city=city, email="kontakt@example.com", **kwargs)


def test_cities_endpoint_aggregates_active_schools():
    first = create_school("OSK 1", "Warszawa", latitude=52.2297, longitude=21.0122)
    second = create_school("OSK 2", "Warszawa", latitude=52.24, longitude=21.02)
    give_public_reviews(first, 4, 5)
    give_public_reviews(second, 5, 5)
    create_school("OSK 3", "Łódź")
    create_school("OSK 4", "Łódź", is_active=False)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    assert response.data == [
        {
            "city": "Warszawa",
            "citySlug": "warszawa",
            "schoolCount": 2,
            "lat": 52.23485,
            "lng": 21.0161,
            "featuredSchools": [
                {
                    "name": "OSK 2",
                    "slug": "osk-2",
                    "rating": 5.0,
                    "reviewCount": 2,
                    "isRegistryVerified": False,
                },
                {
                    "name": "OSK 1",
                    "slug": "osk-1",
                    "rating": 4.5,
                    "reviewCount": 2,
                    "isRegistryVerified": False,
                },
            ],
        },
        {
            "city": "Łódź",
            "citySlug": "lodz",
            "schoolCount": 1,
            "lat": None,
            "lng": None,
            "featuredSchools": [
                {
                    "name": "OSK 3",
                    "slug": "osk-3",
                    "rating": 0.0,
                    "reviewCount": 0,
                    "isRegistryVerified": False,
                }
            ],
        },
    ]


def test_cities_endpoint_sorts_ties_by_city_name():
    create_school("OSK 1", "Gdańsk")
    create_school("OSK 2", "Kraków")

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert [entry["citySlug"] for entry in response.data] == ["gdansk", "krakow"]


def test_cities_endpoint_limits_featured_schools():
    # Descending distinct averages, so the order the assertion checks is the
    # order the endpoint has to produce: 5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0.
    for index in range(7):
        school = create_school(f"OSK {index}", "Warszawa")
        give_public_reviews(school, 2 + index // 2, 2 + (index + 1) // 2)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    assert [school["name"] for school in response.data[0]["featuredSchools"]] == [
        "OSK 6",
        "OSK 5",
        "OSK 4",
        "OSK 3",
        "OSK 2",
    ]


def test_cities_endpoint_empty_when_no_active_schools():
    create_school("OSK 1", "Warszawa", is_active=False)

    response = APIClient().get("/api/v1/schools/public/cities/")

    assert response.status_code == 200
    assert response.data == []
