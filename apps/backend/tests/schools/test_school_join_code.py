"""ONB-03, the join code is revocable.

Before this the code was generated once and never rotated: a leak was permanent,
because the only way to stop someone knocking was to hope they stopped. Two
independent controls replace that, and these tests pin both, rotation kills the
old code, and the switch closes the door without changing the code behind it.
"""

from itertools import count

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

INVALID_CODE_MESSAGE = "Nie znaleziono aktywnej szkoły o podanym kodzie."


def _manager_client(school, permissions=MANAGER_WORK_PERMISSIONS):
    manager = create_user("join-code-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=permissions,
    )
    return authenticated_client(manager)


_joiners = count()


def _join(code):
    """A fresh candidate each time, the same person joining twice would hit the
    duplicate-request path and hide whether the code itself was accepted."""
    client = APIClient()
    client.force_authenticate(user=create_user(f"joiner-{next(_joiners)}@example.com"))
    return client.post("/api/v1/schools/join-requests/", {"code": code}, format="json")


def test_rotating_the_code_invalidates_the_old_one_immediately():
    school = create_school()
    old_code = school.join_code
    client = _manager_client(school)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/join-code/rotate/",
    )

    assert response.status_code == 200
    new_code = response.data["joinCode"]
    assert new_code != old_code
    school.refresh_from_db()
    assert school.join_code == new_code

    stale = _join(old_code)
    assert stale.status_code == 400
    assert not SchoolStaffJoinRequest.objects.filter(school=school).exists()

    assert _join(new_code).status_code == 201


def test_rotation_requires_settings_management():
    school = create_school()
    old_code = school.join_code
    viewer = {**EMPTY_WORK_PERMISSIONS, "canViewSchoolSettings": True}
    client = _manager_client(school, permissions=viewer)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/settings/join-code/rotate/",
    )

    assert response.status_code == 403
    school.refresh_from_db()
    assert school.join_code == old_code


def test_a_disabled_code_is_refused_without_saying_it_exists():
    """The refusal is byte-for-byte the wrong-code refusal.

    A distinct message would confirm the code is real and merely switched off,
    which is the one thing the holder of a leaked code still wants to learn.
    """
    school = create_school()
    DrivingSchool.objects.filter(pk=school.pk).update(join_code_enabled=False)

    response = _join(school.join_code)

    assert response.status_code == 400
    assert response.data["code"][0] == INVALID_CODE_MESSAGE
    assert _join("NOTACODE01").data["code"][0] == INVALID_CODE_MESSAGE
    assert not SchoolStaffJoinRequest.objects.filter(school=school).exists()


def test_the_switch_can_be_flipped_from_the_settings_endpoint():
    school = create_school()
    client = _manager_client(school)
    url = f"/api/v1/schools/memberships/{school.uuid}/settings/"

    assert client.get(url).data["organization"]["joinCodeEnabled"] is True

    response = client.patch(
        url,
        {"organization": {"joinCodeEnabled": False}},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["organization"]["joinCodeEnabled"] is False
    school.refresh_from_db()
    assert school.join_code_enabled is False
    assert _join(school.join_code).status_code == 400


def test_closing_the_door_does_not_change_the_code_behind_it():
    """The two controls stay independent: turning joining off is not a rotation,
    so a leaked code is still leaked until someone rotates it."""
    school = create_school()
    code = school.join_code
    client = _manager_client(school)

    client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/settings/",
        {"organization": {"joinCodeEnabled": False}},
        format="json",
    )

    school.refresh_from_db()
    assert school.join_code == code
