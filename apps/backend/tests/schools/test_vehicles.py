import pytest

from apps.schools.models import Branch, SchoolStaffDataScope, SchoolVehicle, SchoolVehicleStatus
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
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


def test_the_fleet_lists_cars_in_use_before_the_garage_and_the_retired():
    manager = create_user("vehicles-order-manager@example.com")
    school = create_school("OSK Kolejność")
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    for brand, status in (
        ("Audi", SchoolVehicleStatus.RETIRED),
        ("BMW", SchoolVehicleStatus.SERVICE),
        ("Citroen", SchoolVehicleStatus.ACTIVE),
        ("Dacia", SchoolVehicleStatus.ACTIVE),
    ):
        create_vehicle(school, category, brand=brand, status=status)

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    )

    assert response.status_code == 200
    assert [vehicle["brand"] for vehicle in response.data] == ["Citroen", "Dacia", "BMW", "Audi"]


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


def test_the_vehicle_summary_counts_the_fleet_and_the_retired_cars_apart():
    manager = create_user("vehicles-summary-manager@example.com")
    school = create_school("OSK Flota Sumy")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    category = get_category("B")
    create_vehicle(school, category, status=SchoolVehicleStatus.ACTIVE)
    create_vehicle(school, category, status=SchoolVehicleStatus.SERVICE)
    create_vehicle(school, category, status=SchoolVehicleStatus.RETIRED)
    create_vehicle(create_school("OSK Inna Flota"), category)

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/summary/"
    )

    assert response.status_code == 200
    assert response.data == {
        "totalCount": 2,
        "activeCount": 1,
        "inServiceCount": 1,
        "retiredCount": 1,
    }


def test_the_vehicle_summary_is_refused_without_the_vehicle_view():
    member = create_user("vehicles-summary-no-view@example.com")
    school = create_school("OSK Flota Bez Wglądu")
    create_membership(member, school, EMPTY_WORK_PERMISSIONS)

    response = authenticated_client(member).get(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/summary/"
    )

    assert response.status_code == 403


def test_the_vehicle_summary_is_refused_to_someone_outside_the_school():
    stranger = create_user("vehicles-summary-stranger@example.com")
    school = create_school("OSK Flota Obca")
    create_membership(stranger, create_school("OSK Własna"), MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(stranger).get(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/summary/"
    )

    # A school the reader does not belong to is not found, rather than confirmed and refused.
    assert response.status_code == 404


def test_the_vehicle_summary_counts_only_the_cars_of_a_branch_readers_branches():
    school = create_school("OSK Flota Oddziały")
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    category = get_category("B")
    create_vehicle(school, category, branch=here)
    create_vehicle(school, category, branch=elsewhere)
    reader = create_user("vehicles-summary-branch@example.com")
    membership = create_membership(
        reader, school, MANAGER_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.BRANCHES
    )
    membership.branches.set([here])

    response = authenticated_client(reader).get(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/summary/"
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
