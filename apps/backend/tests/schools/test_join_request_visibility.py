"""QA-WEB-042: the requester can see a pending join request, and learns the
decision.

Before this, ``join-requests/`` only accepted a ``POST``: the screen that
submits a code had no way to learn its own request was still pending, and
the school's approval or rejection reached nobody. These tests pin the two
halves of the fix, a ``GET`` that shows the requester their own pending
requests, and a notification the moment the school decides.
"""

import pytest

from apps.schools.models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.users.models import (
    UserNotification,
    UserNotificationStatus,
    UserNotificationType,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _manager_client(school):
    manager = create_user("join-visibility-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(manager)


def test_a_pending_request_shows_up_on_the_requesters_own_list():
    school = create_school(name="OSK Widoczność")
    candidate = create_user("join-visibility-candidate@example.com")
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    client = authenticated_client(candidate)

    response = client.get("/api/v1/schools/join-requests/")

    assert response.status_code == 200
    assert len(response.data) == 1
    entry = response.data[0]
    assert entry["schoolName"] == "OSK Widoczność"
    assert entry["status"] == SchoolStaffJoinRequestStatus.PENDING


def test_the_list_never_shows_another_users_request():
    school = create_school()
    candidate = create_user("join-visibility-owner@example.com")
    stranger = create_user("join-visibility-stranger@example.com")
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    client = authenticated_client(stranger)

    response = client.get("/api/v1/schools/join-requests/")

    assert response.status_code == 200
    assert response.data == []


def test_an_approved_request_drops_off_the_pending_list():
    school = create_school()
    candidate = create_user("join-visibility-approved@example.com")
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    join_request.approve(create_user("join-visibility-reviewer@example.com"))

    client = authenticated_client(candidate)
    response = client.get("/api/v1/schools/join-requests/")

    assert response.status_code == 200
    assert response.data == []


def test_approving_a_join_request_notifies_the_requester():
    school = create_school(name="OSK Powiadomienie")
    candidate = create_user("join-notify-approved-candidate@example.com")
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    client = _manager_client(school)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/approve/",
        {"preset": "INSTRUCTOR"},
        format="json",
    )

    assert response.status_code == 200
    notification = UserNotification.objects.get(user=candidate)
    assert notification.type == UserNotificationType.SCHOOL_JOIN_REQUEST_DECIDED
    assert notification.status == UserNotificationStatus.SUCCESS
    assert "OSK Powiadomienie" in notification.message
    assert notification.action_url == "/szkoly"


def test_rejecting_a_join_request_notifies_the_requester():
    school = create_school(name="OSK Odmowa")
    candidate = create_user("join-notify-rejected-candidate@example.com")
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    client = _manager_client(school)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/reject/",
    )

    assert response.status_code == 200
    notification = UserNotification.objects.get(user=candidate)
    assert notification.type == UserNotificationType.SCHOOL_JOIN_REQUEST_DECIDED
    assert notification.status == UserNotificationStatus.WARNING
    assert "OSK Odmowa" in notification.message
