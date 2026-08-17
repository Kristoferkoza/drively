"""The platform does not publish a school's phone number, e-mail or website.

Drively takes 5% of a deposit. A public profile that prints the school's number
hands a learner the one thing needed to take the whole transaction elsewhere,
and every party is better off for it except the platform that produced the
lead. `L26-AN-08` already measures that leakage; nothing limited it.

The substitute path exists and is the point: an inquiry form the school answers
on its own channel, after which the two of them have each other's details. What
is withheld here is publication to a stranger, not contact itself.

The website joined the two of them in `L26-MKT-07` (owner's decision of
2026-08-06). It was the weakest of the three on its own: a school's page
usually prints the same number, so withholding the number and linking to the
page that publishes it withheld nothing.

The test sweeps every anonymous read, not just the one serializer that carried
the fields, because the interesting failure is the *next* endpoint someone adds
by copying an existing one.
"""

import json

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db

PHONE = "+48 601 700 800"
EMAIL = "biuro@osk-kontaktowa.example.com"
WEBSITE = "https://osk-kontaktowa.example.com"


@pytest.fixture(autouse=True)
def _empty_throttle_bucket():
    # The sweep makes seven anonymous reads in a row and the shipped discovery
    # budget is per address, so a bucket left full by a neighbouring test would
    # fail this one with 429 and say nothing about contact details.
    cache.clear()
    yield
    cache.clear()


@pytest.fixture()
def school():
    school = DrivingSchool.objects.create(
        name="OSK Kontaktowa",
        city="Warszawa",
        phone=PHONE,
        email=EMAIL,
        website=WEBSITE,
        latitude=52.2297,
        longitude=21.0122,
    )
    # Without an offer the school is absent from search, and the sweep below is
    # about what stands next to it there.
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def public_reads(school):
    """Every route an anonymous visitor can reach, with its response body."""

    client = APIClient()
    offer = school.course_offers.first()
    paths = (
        "/api/v1/schools/search/?city=warszawa",
        f"/api/v1/schools/public/{school.uuid}/",
        f"/api/v1/schools/public/by-slug/{school.slug}/",
        f"/api/v1/schools/public/{school.uuid}/reviews/",
        f"/api/v1/schools/course-offers/{offer.uuid}/",
        "/api/v1/schools/public/cities/",
        "/api/v1/schools/public/sitemap/",
    )
    for path in paths:
        response = client.get(path)
        assert response.status_code == 200, f"{path} answered {response.status_code}"
        yield path, response.content.decode()


def test_no_public_read_carries_the_phone_number_the_e_mail_or_the_website(school):
    for path, body in public_reads(school):
        assert PHONE not in body, f"{path} published the phone number"
        assert EMAIL not in body, f"{path} published the e-mail address"
        assert WEBSITE not in body, f"{path} published the website"


def test_the_digits_alone_are_not_published_either(school):
    # A number reformatted on the way out is still the number, so the literal
    # comparison above is not enough on its own. Both sides lose their spacing:
    # nine digits are what a `tel:` link carries, and a response that groups
    # them differently would otherwise slip past a string match.
    digits = PHONE.replace(" ", "").removeprefix("+48")

    for path, body in public_reads(school):
        assert digits not in "".join(body.split()), f"{path} published the number in another shape"


def test_the_profile_still_answers_with_everything_else(school):
    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/")
    payload = json.loads(response.content)

    # The fields are gone from the contract, not blanked: an empty string would
    # keep every consumer rendering a label with nothing under it.
    assert "phone" not in payload
    assert "email" not in payload
    assert "website" not in payload
    assert payload["name"] == "OSK Kontaktowa"
    assert payload["city"] == "Warszawa"
