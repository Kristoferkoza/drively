import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.schools.management.commands.seed_school_course_offers import (
    SEED_REGISTRY_PREFIX,
)
from apps.schools.models import DrivingSchool, SchoolCourseExtra, SchoolCourseOffer

pytestmark = pytest.mark.django_db


def test_seed_school_course_offers_creates_broad_search_dataset():
    call_command("seed_school_course_offers", verbosity=0)

    seed_schools = DrivingSchool.objects.filter(
        registry_number__startswith=SEED_REGISTRY_PREFIX,
    )
    active_offers = SchoolCourseOffer.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        school__is_active=True,
        is_active=True,
        accepts_enrollments=True,
    )

    assert seed_schools.count() == 11
    assert active_offers.count() >= 30
    assert active_offers.filter(category__code="B").count() >= 6
    assert active_offers.filter(category__code="D").exists()
    assert active_offers.filter(category__code="TRAM").exists()
    assert SchoolCourseExtra.objects.filter(
        course_offer__school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        is_active=False,
    ).exists()


def test_seed_school_course_offers_is_idempotent():
    call_command("seed_school_course_offers", verbosity=0)
    first_school_count = DrivingSchool.objects.filter(
        registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count()
    first_offer_count = SchoolCourseOffer.objects.filter(
        school__registry_number__startswith=SEED_REGISTRY_PREFIX,
    ).count()

    call_command("seed_school_course_offers", verbosity=0)

    assert (
        DrivingSchool.objects.filter(
            registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == first_school_count
    )
    assert (
        SchoolCourseOffer.objects.filter(
            school__registry_number__startswith=SEED_REGISTRY_PREFIX,
        ).count()
        == first_offer_count
    )


def test_seed_school_course_offers_supports_public_search_variants():
    call_command("seed_school_course_offers", verbosity=0)

    client = APIClient()
    warsaw_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "miasto": "Warszawa", "sortowanie": "price"},
    )
    professional_response = client.get(
        "/api/v1/schools/search/",
        {"kategoria": "D", "sortowanie": "pass_rate"},
    )
    inactive_response = client.get(
        "/api/v1/schools/search/",
        {"nazwa": "Archiwalny"},
    )

    assert warsaw_response.status_code == 200
    assert warsaw_response.data["totalCount"] >= 1
    assert all(
        "B" in item["categories"] and item["city"] == "Warszawa"
        for item in warsaw_response.data["items"]
    )

    assert professional_response.status_code == 200
    assert professional_response.data["totalCount"] == 1
    assert professional_response.data["items"][0]["city"] == "Poznań"

    assert inactive_response.status_code == 200
    assert inactive_response.data["totalCount"] == 0
