import pytest
from rest_framework.test import APIClient

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.models import InstructorAvailabilitySlot, SchoolStaffMembership
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_my_instructor_availability_can_be_updated():
    instructor_user = create_user("availability-instructor@example.com")
    school = create_school("OSK Dostępność Instruktora")
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "09:00", "to": "15:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
            "dateExceptions": [
                {
                    "date": "2026-06-01",
                    "from": "00:00",
                    "to": "23:59",
                    "isAvailable": False,
                    "note": "Urlop",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "09:00", "to": "15:00"}],
    }
    assert response.data["dateExceptions"][0]["note"] == "Urlop"
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=membership,
    ).count() == 2

def test_manager_can_update_instructor_availability():
    manager = create_user("availability-manager@example.com")
    instructor_user = create_user("availability-managed-instructor@example.com")
    school = create_school("OSK Dostępność Kadry")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/"
        f"availability/instructors/{instructor.user.uuid}/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "10:00", "to": "14:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "10:00", "to": "14:00"}],
    }
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
        weekday=0,
    ).exists()
