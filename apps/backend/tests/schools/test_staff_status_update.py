"""QA-WEB-037, a panel admin can end or restore a staff membership.

``transition_membership_status`` (suspend/revoke, audit trail, mobile
kill-switch) previously had exactly one call site, join-request approval, so a
school that parted ways with someone had no lever except stripping every
permission, which leaves that person an active member of the team. These tests
pin the endpoint that gives the existing status machine a screen to act from.
"""

import pytest

from apps.schools.models import (
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("status-admin@example.com")
    colleague = create_user("status-colleague@example.com")
    admin_membership = create_membership(admin, school, admin_permissions)
    target = create_membership(colleague, school, INSTRUCTOR_WORK_PERMISSIONS)

    client = authenticated_client(admin)
    return client, school, admin_membership, target


def _url(school, membership):
    return f"/api/v1/schools/memberships/{school.uuid}/staff/{membership.user.uuid}/status/"


def test_an_admin_suspends_a_colleague():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), {"status": "suspended"}, format="json")

    assert response.status_code == 200
    assert response.data["status"] == "suspended"
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.SUSPENDED


def test_an_admin_revokes_a_colleague():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), {"status": "revoked"}, format="json")

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.REVOKED
    assert target.revoked_at is not None


def test_a_suspended_colleague_can_be_restored():
    client, school, _, target = _setup()
    target.status = SchoolStaffMembershipStatus.SUSPENDED
    target.save(update_fields=["status"])

    response = client.patch(_url(school, target), {"status": "active"}, format="json")

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.ACTIVE


def test_a_revoked_membership_cannot_be_reactivated():
    """Revoked is terminal: the same rule the QA-WEB-038 investigation relies on."""
    client, school, _, target = _setup()
    target.status = SchoolStaffMembershipStatus.REVOKED
    target.save(update_fields=["status"])

    response = client.patch(_url(school, target), {"status": "active"}, format="json")

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.REVOKED


def test_the_change_is_recorded_in_the_membership_audit():
    client, school, admin_membership, target = _setup()

    client.patch(_url(school, target), {"status": "suspended"}, format="json")

    entry = SchoolStaffMembershipAudit.objects.get(
        membership=target,
        action=SchoolStaffMembershipAuditAction.STATE_CHANGED,
    )
    assert entry.actor == admin_membership.user
    assert entry.from_status == SchoolStaffMembershipStatus.ACTIVE
    assert entry.to_status == SchoolStaffMembershipStatus.SUSPENDED
    assert entry.reason


def test_an_admin_without_the_permissions_capability_is_refused():
    """Same gate as the permission editor: narrowing access is narrowing access."""
    roster_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStaff": True,
        "canManageStaff": True,
    }
    client, school, _, target = _setup(admin_permissions=roster_only)

    response = client.patch(_url(school, target), {"status": "revoked"}, format="json")

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.ACTIVE


def test_an_admin_cannot_change_their_own_status():
    """One click away from locking yourself out, with no guaranteed second admin."""
    client, school, admin_membership, _ = _setup()

    response = client.patch(_url(school, admin_membership), {"status": "revoked"}, format="json")

    assert response.status_code == 403
    admin_membership.refresh_from_db()
    assert admin_membership.status == SchoolStaffMembershipStatus.ACTIVE


def test_a_membership_from_another_school_is_not_reachable():
    client, _, _, _ = _setup()
    other_school = create_school("OSK Obca")
    outsider = create_membership(
        create_user("status-outsider@example.com"),
        other_school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.patch(_url(other_school, outsider), {"status": "revoked"}, format="json")

    assert response.status_code == 404
    outsider.refresh_from_db()
    assert outsider.status == SchoolStaffMembershipStatus.ACTIVE


def test_an_unrecognised_status_is_rejected():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), {"status": "invited"}, format="json")

    assert response.status_code == 400
    target.refresh_from_db()
    assert target.status == SchoolStaffMembershipStatus.ACTIVE
