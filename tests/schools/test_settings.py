import pytest
from rest_framework.test import APIClient

from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_school_settings_can_be_read_by_settings_viewer():
    user = create_user("settings-viewer@example.com")
    school = create_school("OSK Ustawienia")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewSchoolSettings": True},
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/settings/")

    assert response.status_code == 200
    assert response.data["data"]["name"] == "OSK Ustawienia"
    assert response.data["data"]["latitude"] is None
    assert response.data["data"]["longitude"] is None
    assert response.data["organization"]["joinCode"] == school.join_code
    assert response.data["preferences"]["isActive"] is True


def test_school_settings_update_requires_edit_permission():
    viewer = create_user("settings-readonly@example.com")
    school = create_school("OSK Tylko podgląd")
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewSchoolSettings": True},
    )

    client = APIClient()
    client.force_authenticate(user=viewer)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
        {"data": {"name": "Nowa nazwa"}},
        format="json",
    )

    assert response.status_code == 403
    school.refresh_from_db()
    assert school.name == "OSK Tylko podgląd"


def test_school_settings_can_be_updated_by_settings_manager():
    manager = create_user("settings-manager@example.com")
    school = create_school("OSK Przed zmianą")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
        {
            "data": {
                "name": "OSK Po zmianie",
                "city": "Warszawa",
                "postalCode": "00-001",
                "website": "https://example.com",
                "imageUrl": "https://example.com/school.jpg",
                "openingHours": "Pon-Pt 8:00-18:00",
                "latitude": 52.2297,
                "longitude": 21.0132,
            },
            "organization": {
                "registryNumber": "12345",
                "registryAuthority": "Prezydent miasta",
            },
            "preferences": {"isActive": False},
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["data"]["name"] == "OSK Po zmianie"
    assert response.data["data"]["latitude"] == 52.2297
    assert response.data["data"]["longitude"] == 21.0132
    assert response.data["organization"]["registryNumber"] == "12345"
    assert response.data["preferences"]["isActive"] is False

    school.refresh_from_db()
    assert school.name == "OSK Po zmianie"
    assert school.city == "Warszawa"
    assert float(school.latitude) == 52.2297
    assert float(school.longitude) == 21.0132
    assert school.registry_number == "12345"
    assert school.is_active is False
