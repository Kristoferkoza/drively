import pytest
from rest_framework.test import APIClient

from apps.schools.models import SchoolStaffMembership, SchoolVehicle, SchoolVehicleStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_school_vehicles_can_be_managed_by_manager():
    manager = create_user("vehicles-manager@example.com")
    school = create_school("OSK Flota")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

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
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Hyundai",
        model="i20",
        year=2024,
        registration_number="KR 987CD",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/{vehicle.uuid}/deactivate/"
    )

    assert response.status_code == 200
    assert response.data["status"] == SchoolVehicleStatus.RETIRED
    vehicle.refresh_from_db()
    assert vehicle.is_active is False
