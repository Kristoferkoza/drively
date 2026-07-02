import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.demo_seed.background.constants import BACKGROUND_FLEET
from apps.common.demo_seed.background.fleet import create_background_fleet
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolVehicle,
    SchoolVehicleStatus,
)

pytestmark = pytest.mark.django_db

MANAGED_SCHOOL = ("AUTOWERA", "Warszawa")


def _managed_school():
    return DrivingSchool.objects.get(name=MANAGED_SCHOOL[0], city=MANAGED_SCHOOL[1])


def test_create_background_fleet_adds_active_b_vehicles():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    vehicles = create_background_fleet(school=school, now=now)

    assert len(vehicles) == len(BACKGROUND_FLEET)
    category_b = LicenseCategory.objects.get(code="B")
    for vehicle in vehicles:
        assert vehicle.school == school
        assert vehicle.license_category == category_b
        assert vehicle.status == SchoolVehicleStatus.ACTIVE
        assert vehicle.is_active is True
    assert SchoolVehicle.objects.filter(
        school=school,
        registration_number="WAB 0008",
    ).exists()


def test_create_background_fleet_is_idempotent():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    create_background_fleet(school=school, now=now)
    first = SchoolVehicle.objects.filter(school=school).count()
    create_background_fleet(school=school, now=now)
    second = SchoolVehicle.objects.filter(school=school).count()

    assert first == second
