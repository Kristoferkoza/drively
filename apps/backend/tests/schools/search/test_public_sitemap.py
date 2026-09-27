import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db

SITEMAP = "/api/v1/schools/public/sitemap/"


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
    # The sitemap lists schools with a live offer, like the search;
    # the school is listed, its inactive offer is not.
    live_offer = SchoolCourseOffer.objects.create(
        school=active_school,
        category=LicenseCategory.objects.get(code="A"),
        base_price=3500,
    )

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    assert [entry["slug"] for entry in response.data["schools"]] == [active_school.slug]
    assert [entry["uuid"] for entry in response.data["courseOffers"]] == [str(live_offer.uuid)]
    assert response.data["cities"] == [{"citySlug": "warszawa"}]


def test_an_active_school_without_an_offer_is_in_neither_sitemap_nor_featured():
    """The sitemap and the featured list read the same population as the search and the city
    counter: schools with an active offer.
    """
    selling = create_school("Sprzedaje")
    SchoolCourseOffer.objects.create(
        school=selling,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )
    silent = create_school("Bez oferty")

    client = APIClient()
    sitemap = client.get("/api/v1/schools/public/sitemap/")
    cities = client.get("/api/v1/schools/public/cities/")

    assert sitemap.status_code == 200
    listed = {entry["slug"] for entry in sitemap.data["schools"]}
    assert selling.slug in listed
    assert silent.slug not in listed

    assert cities.status_code == 200
    city = next(entry for entry in cities.data if entry["citySlug"] == "lodz")
    featured = {entry["slug"] for entry in city["featuredSchools"]}
    assert selling.slug in featured
    assert silent.slug not in featured
    # The counter already read this population; the three now agree.
    assert city["schoolCount"] == 1


def test_the_sitemap_lists_a_school_once_however_many_offers_it_sells():
    """The offer filter joins, and a school with three offers must not appear
    three times in a list of URLs."""
    school = create_school("Trzy oferty")
    for code in ("B", "A", "C"):
        SchoolCourseOffer.objects.create(
            school=school,
            category=LicenseCategory.objects.get(code=code),
            base_price=3900,
        )

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    assert response.status_code == 200
    assert [entry["slug"] for entry in response.data["schools"]] == [school.slug]


def test_sitemap_updated_at_is_timezone_aware_iso():
    school = create_school("Auto Szkoła")
    # Listed only with a live offer.
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )

    response = APIClient().get("/api/v1/schools/public/sitemap/")

    updated_at = response.data["schools"][0]["updatedAt"]
    assert "+" in updated_at or updated_at.endswith("Z")


def test_a_city_whose_schools_all_lost_their_offers_leaves_the_sitemap():
    """The city page stays and keeps its internal link, but its sitemap entry goes: nobody there
    takes enrolments, which is not worth inviting a search engine to.
    """
    selling = create_school("Sprzedaje w Łodzi")
    offer = SchoolCourseOffer.objects.create(
        school=selling,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )
    create_school("Milczy w Krakowie", city="Kraków")

    client = APIClient()
    listed = {entry["citySlug"] for entry in client.get(SITEMAP).data["cities"]}
    assert listed == {"lodz"}

    # The silent city still has its page, which is the half that does not change.
    cities = client.get("/api/v1/schools/public/cities/")
    krakow = next(entry for entry in cities.data if entry["citySlug"] == "krakow")
    assert krakow["schoolCount"] == 0

    # And the other way: the last offer goes, the city goes with it.
    offer.is_active = False
    offer.save(update_fields=["is_active", "updated_at"])

    assert client.get(SITEMAP).data["cities"] == []


def test_a_city_returns_to_the_sitemap_when_an_offer_does():
    """The rule reads the same population as the counter, so nothing has to
    remember to put the city back."""
    school = create_school("Wraca do sprzedaży")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
        is_active=False,
    )

    client = APIClient()
    assert client.get(SITEMAP).data["cities"] == []

    offer.is_active = True
    offer.save(update_fields=["is_active", "updated_at"])

    assert client.get(SITEMAP).data["cities"] == [{"citySlug": "lodz"}]
