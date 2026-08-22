"""The city filter a picked city uses, as opposed to the one a typed name uses.

`city` matches with `icontains`, which is right for something somebody typed and
wrong for something they chose from a list: picking "Ruda" also returned schools
from "Ruda Slaska", a different city. `citySlug` matches exactly, and the two
live side by side because the mobile client still sends a plain name.
"""

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db


def _school(name: str, city: str) -> DrivingSchool:
    school = DrivingSchool.objects.create(
        name=name,
        city=city,
        street="ul. Testowa 1",
        email=f"{name.lower().replace(' ', '.')}@example.com",
        phone="+48 123 123 123",
        is_active=True,
    )
    # A school with no buyable offer is not a search result, so every fixture
    # here needs one before the city filter has anything to filter.
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def _search(**params) -> list[str]:
    response = APIClient().get("/api/v1/schools/search/", {"category": "B", **params})
    assert response.status_code == 200
    return [item["name"] for item in response.data["items"]]


def test_city_slug_matches_one_city_exactly():
    _school("OSK Ruda", "Ruda")
    _school("OSK Slaska", "Ruda Slaska")

    assert _search(citySlug="ruda") == ["OSK Ruda"]


def test_city_slug_resolves_polish_characters():
    _school("OSK Torunska", "Toruń")
    _school("OSK Warszawska", "Warszawa")

    assert _search(citySlug="torun") == ["OSK Torunska"]


def test_plain_city_still_matches_loosely_for_the_mobile_client():
    # Mobile sends a typed name and has no slug, so the old behaviour has to
    # keep working: this is the looseness `citySlug` exists to avoid, not a bug
    # to fix here.
    _school("OSK Ruda", "Ruda")
    _school("OSK Slaska", "Ruda Slaska")

    assert sorted(_search(city="Ruda")) == ["OSK Ruda", "OSK Slaska"]


def test_city_slug_wins_when_both_are_sent():
    _school("OSK Ruda", "Ruda")
    _school("OSK Slaska", "Ruda Slaska")

    assert _search(city="Ruda", citySlug="ruda-slaska") == ["OSK Slaska"]


def test_unknown_city_slug_returns_nothing_rather_than_everything():
    _school("OSK Ruda", "Ruda")

    assert _search(citySlug="miasto-ktorego-nie-ma") == []
