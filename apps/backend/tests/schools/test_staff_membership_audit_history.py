"""QA-WEB-043, the membership audit trail can finally be read back.

``SchoolStaffMembershipAudit`` has recorded every status and permission
change since it was introduced, and the staff card's own copy promises it
("zostaje w historii czlonkostwa"), but nothing in ``api/``, ``selectors/``
or ``urls/`` ever read it. These tests pin the endpoint that gives the
existing audit trail a screen, its ordering, its school scope and its gate.
"""

import pytest

from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("audit-admin@example.com")
    colleague = create_user("audit-colleague@example.com")
    admin_membership = create_membership(admin, school, admin_permissions)
    # School-wide on purpose: the first test grants the office keys, which the
    # card refuses next to the "own rows" scope the helper would derive for an
    # instructor (QA-26). The trail is the subject here, not the reach.
    target = create_membership(
        colleague,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(admin)
    return client, school, admin_membership, target


def _url(school, membership):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/staff/{membership.user.uuid}/membership-audit/"
    )


def test_a_permission_change_shows_up_in_the_history():
    client, school, admin_membership, target = _setup()

    client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/permissions/",
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    response = client.get(_url(school, target))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    entry = response.data["items"][0]
    assert entry["action"] == "PERMISSIONS_CHANGED"
    assert entry["actorName"]
    assert entry["toPermissions"]["canManageStudents"] is True
    assert entry["fromStatus"] == ""
    assert entry["reason"]


def test_a_status_change_shows_up_in_the_history():
    client, school, _, target = _setup()

    client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/status/",
        {"status": "suspended"},
        format="json",
    )

    response = client.get(_url(school, target))

    assert response.status_code == 200
    entry = response.data["items"][0]
    assert entry["action"] == "STATE_CHANGED"
    assert entry["fromStatus"] == "active"
    assert entry["toStatus"] == "suspended"
    assert entry["fromStatusLabel"] == "Aktywny"
    assert entry["toStatusLabel"] == "Zawieszony"


def test_entries_come_back_newest_first():
    client, school, _, target = _setup()
    detail_url = f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}"

    client.patch(f"{detail_url}/status/", {"status": "suspended"}, format="json")
    client.patch(f"{detail_url}/status/", {"status": "active"}, format="json")

    response = client.get(_url(school, target))

    assert response.data["totalCount"] == 2
    assert [item["toStatus"] for item in response.data["items"]] == ["active", "suspended"]


def test_a_membership_with_no_history_returns_an_empty_list():
    client, school, _, target = _setup()

    response = client.get(_url(school, target))

    assert response.status_code == 200
    assert response.data["totalCount"] == 0
    assert response.data["items"] == []


def test_an_admin_without_the_permissions_capability_is_refused():
    """Same gate as the mutations the trail records: reading who changed
    access is not weaker than changing it."""
    roster_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStaff": True,
        "canManageStaff": True,
    }
    client, school, _, target = _setup(admin_permissions=roster_only)

    response = client.get(_url(school, target))

    assert response.status_code == 403


def test_a_staff_uuid_from_another_school_is_not_reachable():
    """Same school in the URL, somebody else's member in the path: the request
    that reaches the target filter, which the test below never does."""
    client, school, _, _ = _setup()
    outsider = create_membership(
        create_user("audit-cross-school@example.com"),
        create_school("OSK Obca Historia"),
        INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.get(_url(school, outsider))

    assert response.status_code == 404


def test_a_membership_from_another_school_is_not_reachable():
    client, _, _, _ = _setup()
    other_school = create_school("OSK Obca")
    outsider = create_membership(
        create_user("audit-outsider@example.com"),
        other_school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.get(_url(other_school, outsider))

    assert response.status_code == 404
