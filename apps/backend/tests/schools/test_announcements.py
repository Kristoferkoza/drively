import pytest
from rest_framework.test import APIClient

from apps.schools.models import SchoolAnnouncement, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_school_announcements_can_be_listed_by_staff_member():
    author = create_user("ann-author@example.com", first_name="Anna", last_name="Admin")
    school = create_school("OSK Ogłoszenia")
    SchoolStaffMembership.objects.create(
        user=author,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    announcement = SchoolAnnouncement.objects.create(
        school=school,
        author=author,
        title="Nowe zasady obiegu dokumentów",
        content="Od poniedziałku wszystkie dokumenty kursantów wpisujemy bezpośrednio w systemie.",
        pinned=True,
    )

    client = APIClient()
    client.force_authenticate(user=author)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/announcements/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(announcement.uuid)
    assert response.data[0]["title"] == "Nowe zasady obiegu dokumentów"
    assert response.data[0]["authorName"] == "Anna Admin"
    assert response.data[0]["pinned"] is True


def test_school_announcement_crud_requires_manage_permission():
    manager = create_user("ann-manager@example.com")
    instructor = create_user("ann-instructor@example.com")
    school = create_school("OSK CRUD Ogłoszeń")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=instructor)
    forbidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/",
        {
            "title": "Ważne ogłoszenie testowe",
            "content": "Instruktor bez uprawnienia nie może tworzyć ogłoszeń.",
            "pinned": False,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/",
        {
            "title": "Ważne ogłoszenie testowe",
            "content": "Manager z uprawnieniem może tworzyć ogłoszenia szkoły.",
            "pinned": False,
        },
        format="json",
    )
    assert create_response.status_code == 201
    announcement_uuid = create_response.data["uuid"]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/{announcement_uuid}/",
        {"pinned": True},
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["pinned"] is True
    assert update_response.data["editedAt"] is not None

    delete_response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/{announcement_uuid}/"
    )
    assert delete_response.status_code == 204
    assert not SchoolAnnouncement.objects.filter(uuid=announcement_uuid).exists()
