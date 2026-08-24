"""ONB-01, approving a join request grants what the admin chose, and no more.

Approval used to write ``INSTRUCTOR_WORK_PERMISSIONS`` unconditionally: one
click handed out thirteen permissions nobody picked, including the price list
and the school settings. These tests pin the three things that replaced it,
the grant is required, it is the admin's choice, and it cannot exceed the
admin's own access.
"""

import pytest

from apps.schools.models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _setup(approver_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    approver = create_user("grant-approver@example.com")
    candidate = create_user("grant-candidate@example.com")
    create_membership(approver, school, approver_permissions)
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)

    client = authenticated_client(approver)
    return client, school, candidate, join_request


def _approve(client, school, join_request, payload):
    return client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/approve/",
        payload,
        format="json",
    )


def test_approval_without_a_chosen_preset_is_rejected():
    """No body, no grant. The old endpoint answered a missing choice with the
    instructor preset, which is the whole bug, a default is not a decision."""
    client, school, candidate, join_request = _setup()

    response = _approve(client, school, join_request, {})

    assert response.status_code == 400
    assert "preset" in response.data
    assert not SchoolStaffMembership.objects.filter(user=candidate, school=school).exists()
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.PENDING


def test_an_unknown_preset_is_rejected():
    client, school, candidate, join_request = _setup()

    response = _approve(client, school, join_request, {"preset": "SUPERUSER"})

    assert response.status_code == 400
    assert not SchoolStaffMembership.objects.filter(user=candidate, school=school).exists()


@pytest.mark.parametrize(
    ("preset", "expected"),
    [
        ("INSTRUCTOR", INSTRUCTOR_WORK_PERMISSIONS),
        ("OFFICE", OFFICE_WORK_PERMISSIONS),
        ("OWNER", MANAGER_WORK_PERMISSIONS),
    ],
)
def test_the_granted_permissions_are_the_chosen_preset(preset, expected):
    client, school, candidate, join_request = _setup()

    response = _approve(client, school, join_request, {"preset": preset})

    assert response.status_code == 200
    membership = SchoolStaffMembership.objects.get(user=candidate, school=school)
    assert membership.status == SchoolStaffMembershipStatus.ACTIVE
    assert membership.permissions == expected


def test_the_office_grant_does_not_smuggle_in_the_instructor_default():
    """The regression this task exists for: picking the front desk must not end
    with someone able to teach, price lessons or read the school settings."""
    client, school, candidate, join_request = _setup()

    _approve(client, school, join_request, {"preset": "OFFICE"})

    granted = SchoolStaffMembership.objects.get(user=candidate, school=school).permissions
    assert granted["canTeachLessons"] is False
    assert granted["canViewPricing"] is True  # the front desk quotes prices
    assert granted["canViewFinances"] is False
    assert granted["canManageStaffPermissions"] is False


def test_an_approver_cannot_grant_permissions_they_lack():
    """The join code grants nothing on its own; an approval that can exceed the
    approver would give it teeth. A staff manager without finances registers a
    second account, joins with the code, and approves it as the owner, this is
    the door that closes."""
    staff_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStaff": True,
        "canManageStaff": True,
    }
    client, school, candidate, join_request = _setup(approver_permissions=staff_only)

    response = _approve(client, school, join_request, {"preset": "OWNER"})

    assert response.status_code == 403
    assert "Finanse" in response.data["detail"]
    assert not SchoolStaffMembership.objects.filter(user=candidate, school=school).exists()
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.PENDING


def test_an_approver_can_grant_a_subset_of_their_own_access():
    """The rule bounds the grant, it does not freeze it: everything the approver
    holds stays grantable."""
    client, school, candidate, join_request = _setup()

    assert _approve(client, school, join_request, {"preset": "OWNER"}).status_code == 200


def test_reapproving_a_suspended_full_access_member_is_refused_without_a_backup():
    """QA-WEB-039 follow-up: approval can land on an existing membership
    (``get_or_create``), not only a fresh one, because a suspended member is
    free to submit a new join request. Re-approving one down from full access
    to a lesser preset, with nobody else in the school holding full access,
    hits the same floor a live permissions edit would."""
    school = create_school()
    approver = create_user("grant-approver-reapprove@example.com")
    candidate = create_user("grant-candidate-reapprove@example.com")
    create_membership(
        approver,
        school,
        {
            **INSTRUCTOR_WORK_PERMISSIONS,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
    )
    create_membership(
        candidate,
        school,
        MANAGER_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    client = authenticated_client(approver)

    response = _approve(client, school, join_request, {"preset": "INSTRUCTOR"})

    assert response.status_code == 403
    membership = SchoolStaffMembership.objects.get(user=candidate, school=school)
    assert membership.status == SchoolStaffMembershipStatus.SUSPENDED
    assert membership.permissions == MANAGER_WORK_PERMISSIONS
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.PENDING


def test_a_pending_membership_reaches_nothing():
    """The grant lands with the approval, so the placeholder in between is inert
    , and a membership stuck in `pending` for any other reason is too."""
    school = create_school()
    user = create_user("pending-member@example.com")
    create_membership(
        user,
        school,
        MANAGER_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.PENDING,
    )

    client = authenticated_client(user)

    assert client.get(f"/api/v1/schools/memberships/{school.uuid}/").status_code == 404
    assert (
        client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/").status_code == 404
    )
