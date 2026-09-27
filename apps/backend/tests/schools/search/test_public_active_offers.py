import pytest
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer
from apps.schools.serializers.public_search.common import get_public_active_offers

pytestmark = pytest.mark.django_db


def _school_with_open_and_closed_offer():
    school = DrivingSchool.objects.create(
        name="OSK Oferty Publiczne",
        city="Warszawa",
        street="ul. Testowa 2",
        email="oferty@example.com",
        phone="+48 123 123 124",
        registry_number="OSK/124/2026",
        registry_authority="Prezydent m.st. Warszawy",
        registry_verified_at=timezone.now(),
        is_registry_verified=True,
    )
    open_offer = SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="A"),
        base_price=4900,
        accepts_enrollments=False,
    )
    return school, open_offer


@override_settings(FEATURE_MARKETPLACE=True)
def test_the_public_profile_lists_only_offers_open_for_enrollment():
    school, _open_offer = _school_with_open_and_closed_offer()

    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/")

    assert response.status_code == 200
    assert response.data["categories"] == ["B"]


def test_without_a_prefetch_the_same_offers_are_read_from_the_database():
    school, open_offer = _school_with_open_and_closed_offer()

    assert list(get_public_active_offers(school)) == [open_offer]

    # The search prefetch already filtered, so it is taken as it is.
    school.prefetched_active_offers = []
    assert get_public_active_offers(school) == []
