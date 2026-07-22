import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_school_staff_list_returns_staff_members_and_pending_count():
    manager = create_user(
        "staff-manager@example.com",
        first_name="Maria",
        last_name="Zarządca",
    )
    instructor = create_user(
        "staff-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    candidate = create_user("staff-candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert response.data["pendingRequestsCount"] == 1
    assert response.data["items"][0]["email"] == instructor.email
    assert response.data["items"][0]["firstName"] == "Adam"
    assert response.data["items"][0]["lastName"] == "Instruktor"
    assert response.data["items"][0]["status"] == "ACTIVE"
    assert response.data["items"][0]["position"] == "Instruktor"
    assert response.data["items"][0]["permissions"] == INSTRUCTOR_WORK_PERMISSIONS
    assert response.data["items"][0]["schoolUuid"] == str(school.uuid)


def test_school_staff_list_supports_search_filters_and_pagination():
    manager = create_user("filter-manager@example.com")
    instructor = create_user(
        "filter-instructor@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    office = create_user(
        "filter-office@example.com",
        first_name="Biuro",
        last_name="Szkoły",
    )
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=office,
        school=school,
        position="Biuro",
        permissions={"canViewStaff": True},
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {
            "search": "anna",
            "role": "instructor",
            "status": "active",
            "access": "limited",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["email"] == instructor.email


def test_school_staff_list_requires_staff_view_permission():
    user = create_user("no-staff-view@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewLessons": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 403


def test_request_join_school_by_code_creates_pending_request():
    user = create_user("candidate@example.com")
    school = create_school()
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/schools/join-requests/",
        {"code": " ".join([school.join_code[:2], school.join_code[2:]])},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["email"] == user.email
    assert response.data["status"] == SchoolStaffJoinRequestStatus.PENDING
    assert SchoolStaffJoinRequest.objects.filter(
        user=user,
        school=school,
        status=SchoolStaffJoinRequestStatus.PENDING,
    ).exists()

    duplicate_response = client.post(
        "/api/v1/schools/join-requests/",
        {"code": school.join_code.lower()},
        format="json",
    )

    assert duplicate_response.status_code == 200
    assert SchoolStaffJoinRequest.objects.filter(user=user, school=school).count() == 1


def test_pending_staff_requests_can_be_listed_and_approved_by_manager():
    manager = create_user("manager@example.com")
    candidate = create_user("candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    list_response = client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/")

    assert list_response.status_code == 200
    assert list_response.data[0]["uuid"] == str(join_request.uuid)
    assert list_response.data[0]["email"] == candidate.email

    approve_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/approve/",
        {"preset": "INSTRUCTOR"},
        format="json",
    )

    assert approve_response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.APPROVED
    assert join_request.reviewed_by == manager

    staff_membership = SchoolStaffMembership.objects.get(user=candidate, school=school)
    assert staff_membership.status == SchoolStaffMembershipStatus.ACTIVE
    assert staff_membership.permissions == INSTRUCTOR_WORK_PERMISSIONS

    empty_list_response = client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/")
    assert empty_list_response.data == []


def test_approving_join_request_does_not_reactivate_revoked_membership():
    manager = create_user("revoked-manager@example.com")
    candidate = create_user("revoked-candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    revoked_membership = SchoolStaffMembership.objects.create(
        user=candidate,
        school=school,
        status=SchoolStaffMembershipStatus.REVOKED,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/approve/",
        {"preset": "INSTRUCTOR"},
        format="json",
    )

    assert response.status_code == 400
    revoked_membership.refresh_from_db()
    assert revoked_membership.status == SchoolStaffMembershipStatus.REVOKED
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.PENDING


def test_pending_staff_requests_require_staff_management_permission():
    user = create_user("viewer@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/")

    assert response.status_code == 403


def test_pending_staff_request_can_be_rejected_by_manager():
    manager = create_user("reject-manager@example.com")
    candidate = create_user("reject-candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/{join_request.uuid}/reject/",
    )

    assert response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.REJECTED
    assert join_request.reviewed_by == manager
    assert not SchoolStaffMembership.objects.filter(
        user=candidate,
        school=school,
    ).exists()
