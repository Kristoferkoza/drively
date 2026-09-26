import pytest

from apps.schools.models import SchoolVehicle, SchoolVehicleStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_school_vehicles_can_be_managed_by_manager():
    manager = create_user("vehicles-manager@example.com")
    school = create_school("OSK Flota")
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    client = authenticated_client(manager)

    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/",
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "kr 123ab",
            "licenseCategory": category.code,
            "transmission": "MANUAL",
            "status": "ACTIVE",
            "inspectionValidUntil": "2026-12-31",
            "insuranceValidUntil": "2026-11-30",
            "autocascoValidUntil": "2026-10-31",
            "serviceNotes": "Auto po przeglądzie.",
        },
        format="json",
    )

    assert create_response.status_code == 201
    assert create_response.data["registrationNumber"] == "KR 123AB"
    assert create_response.data["status"] == SchoolVehicleStatus.ACTIVE
    assert create_response.data["autocascoValidUntil"] == "2026-10-31"

    vehicle = SchoolVehicle.objects.get(uuid=create_response.data["uuid"])
    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/{vehicle.uuid}/",
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "KR 123AB",
            "licenseCategory": category.code,
            "transmission": "AUTOMATIC",
            "status": "SERVICE",
            "inspectionValidUntil": "2026-12-31",
            "insuranceValidUntil": "2026-11-30",
            "serviceNotes": "Wymiana opon.",
        },
        format="json",
    )

    assert update_response.status_code == 200
    assert update_response.data["status"] == SchoolVehicleStatus.SERVICE
    vehicle.refresh_from_db()
    assert vehicle.is_active is False


def test_school_vehicle_deactivate_retires_vehicle():
    manager = create_user("vehicles-retire-manager@example.com")
    school = create_school("OSK Wycofanie")
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    vehicle = create_vehicle(
        school,
        category,
        brand="Hyundai",
        model="i20",
        year=2024,
        registration_number="KR 987CD",
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/{vehicle.uuid}/deactivate/"
    )

    assert response.status_code == 200
    assert response.data["status"] == SchoolVehicleStatus.RETIRED
    vehicle.refresh_from_db()
    assert vehicle.is_active is False


def test_a_vehicle_is_not_saved_without_a_registration_number():
    """The plate is what a car is called; a blank one also slipped past uniqueness."""
    manager = create_user("vehicles-plate-manager@example.com")
    school = create_school("OSK Flota Numer")
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    car = {"brand": "Toyota", "model": "Yaris", "year": 2025, "licenseCategory": category.code}
    existing = create_vehicle(school, category, registration_number="KR 555AA")

    missing = client.post(url, car, format="json")
    blank = client.post(url, {**car, "registrationNumber": "   "}, format="json")
    cleared = client.patch(
        f"{url}{existing.uuid}/", {**car, "registrationNumber": ""}, format="json"
    )

    for response in (missing, blank, cleared):
        assert response.status_code == 400
        assert response.data["registrationNumber"] == ["Podaj numer rejestracyjny."]
    existing.refresh_from_db()
    assert existing.registration_number == "KR 555AA"
