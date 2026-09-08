import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

from ...helpers.schools import give_public_reviews

pytestmark = pytest.mark.django_db


def create_school(name, city, **kwargs):
    return DrivingSchool.objects.create(name=name, city=city, email="kontakt@example.com", **kwargs)


def give_active_course_offer(school: DrivingSchool) -> SchoolCourseOffer:
    return SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )


def test_cities_endpoint_aggregates_active_schools():
    first = create_school("OSK 1", "Warszawa", latitude=52.2297, longitude=21.0122)
    second = create_school("OSK 2", "Warszawa", latitude=52.24, longitude=21.02)
    give_public_reviews(first, 4, 5)
    give_public_reviews(second, 5, 5)
    give_active_course_offer(first)
    give_active_course_offer(second)
    third = create_school("OSK 3", "Łódź")
    give_active_course_offer(third)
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
        # Featured since QA-48 means "on the list this city shows", so each of
        # the seven needs a live offer. The cap at five is what this test is
        # about, and without the offers there would be nothing to cap.
        give_active_course_offer(school)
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


def test_cities_endpoint_excludes_schools_with_no_active_course_offer_from_the_count():
    # QA-WEB-081: a registry school without an active offer has a public
    # detail page and an empty "not accepting enrollments" state, but the
    # city landing page's header promised it as a school to compare. The city
    # keeps its index entry, its count just stops claiming a school nobody
    # can enroll with.
    with_offer = create_school("OSK Counted", "Poznań")
    give_active_course_offer(with_offer)
    create_school("OSK No Offers", "Poznań")

    response = APIClient().get("/api/v1/schools/public/cities/")

    city = next(entry for entry in response.data if entry["citySlug"] == "poznan")
    assert city["schoolCount"] == 1


def test_cities_endpoint_keeps_a_city_with_zero_countable_schools():
    # Same class of bug at its extreme: every school in the city lacks an
    # active offer. The landing page still has to exist (it renders the
    # empty state), so the city stays in the index at a count of zero rather
    # than disappearing.
    create_school("OSK No Offers", "Szczecin")

    response = APIClient().get("/api/v1/schools/public/cities/")

    city = next(entry for entry in response.data if entry["citySlug"] == "szczecin")
    assert city["schoolCount"] == 0


def test_cities_endpoint_school_count_matches_the_citys_search_result_count():
    # The header/title/map-pin all read `schoolCount`; the list below them
    # reads the search endpoint the city page calls with the same citySlug.
    # QA-WEB-081 was these two numbers coming from two different queries -
    # asserting equality here is what keeps them from splitting again.
    with_offer = create_school("OSK Counted", "Poznań")
    give_active_course_offer(with_offer)
    create_school("OSK No Offers", "Poznań")

    cities_response = APIClient().get("/api/v1/schools/public/cities/")
    search_response = APIClient().get(
        "/api/v1/schools/search/",
        {"citySlug": "poznan", "limit": 60, "offset": 0},
    )

    city = next(entry for entry in cities_response.data if entry["citySlug"] == "poznan")
    assert search_response.status_code == 200
    assert city["schoolCount"] == search_response.data["totalCount"] == 1
    assert len(search_response.data["items"]) == city["schoolCount"]
