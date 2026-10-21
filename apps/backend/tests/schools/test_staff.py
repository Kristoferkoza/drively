import pytest

from apps.schools.models import (
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert response.data["pendingRequestsCount"] == 1
    assert response.data["items"][0]["email"] == instructor.email
    assert response.data["items"][0]["firstName"] == "Adam"
    assert response.data["items"][0]["lastName"] == "Instruktor"
    assert response.data["items"][0]["isActive"] is True
    assert response.data["items"][0]["dataScope"] == SchoolStaffDataScope.OWN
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    create_membership(
        office,
        school,
        {"canViewStaff": True},
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {
            "search": "anna",
            "scope": SchoolStaffDataScope.OWN,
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


def test_school_staff_list_inactive_status_filter_finds_suspended_and_revoked_members():
    """The list row collapses `suspended` and `revoked` into the
    same "Nieaktywny" label, so the "Nieaktywni" filter has to match both, not
    only the reversible one it used to."""
    manager = create_user("qa-web-041-manager@example.com")
    suspended = create_user(
        "qa-web-041-suspended@example.com",
        first_name="Zawieszona",
        last_name="Osoba",
    )
    revoked = create_user(
        "qa-web-041-revoked@example.com",
        first_name="Odwolana",
        last_name="Osoba",
    )
    school = create_school()
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        suspended,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    create_membership(
        revoked,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.REVOKED,
    )

    client = authenticated_client(manager)

    unfiltered = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")
    assert unfiltered.status_code == 200
    active_by_email = {item["email"]: item["isActive"] for item in unfiltered.data["items"]}
    assert active_by_email[suspended.email] is False
    assert active_by_email[revoked.email] is False

    inactive_only = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"status": "inactive"},
    )
    assert inactive_only.status_code == 200
    assert inactive_only.data["totalCount"] == 2
    assert {item["email"] for item in inactive_only.data["items"]} == {
        suspended.email,
        revoked.email,
    }

    active_only = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"status": "active"},
    )
    assert active_only.status_code == 200
    assert active_only.data["totalCount"] == 1
    assert active_only.data["items"][0]["email"] == manager.email


def test_school_staff_list_reports_and_filters_by_data_scope():
    """Nothing in the panel writes `position`, so the "ROLA" label and the "Rola" filter
    derive from `permissions`.
    """
    owner = create_user("qa-web-036-owner@example.com")
    instructor = create_user(
        "qa-web-036-instructor@example.com",
        first_name="Ewa",
        last_name="Uczy",
    )
    office = create_user(
        "qa-web-036-office@example.com",
        first_name="Marek",
        last_name="Przyjmuje",
    )
    school = create_school()
    create_membership(owner, school, OWNER_WORK_PERMISSIONS)
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    create_membership(office, school, OFFICE_WORK_PERMISSIONS)

    client = authenticated_client(owner)

    all_staff = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")
    assert all_staff.status_code == 200
    scopes = {item["email"]: item["dataScope"] for item in all_staff.data["items"]}
    assert scopes[owner.email] == SchoolStaffDataScope.SCHOOL
    assert scopes[instructor.email] == SchoolStaffDataScope.OWN
    assert scopes[office.email] == SchoolStaffDataScope.SCHOOL

    instructor_only = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"scope": SchoolStaffDataScope.OWN},
    )
    assert instructor_only.status_code == 200
    assert instructor_only.data["totalCount"] == 1
    assert instructor_only.data["items"][0]["email"] == instructor.email

    school_wide = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"scope": SchoolStaffDataScope.SCHOOL},
    )
    assert school_wide.data["totalCount"] == 2

    # An unrecognised value (including the retired role slugs) falls back to no
    # filter rather than a silent zero-result page.
    unknown_scope = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"scope": "admin"},
    )
    assert unknown_scope.data["totalCount"] == 3


def test_school_staff_list_sort_by_scope_orders_the_widest_first():
    owner = create_user("qa-web-036-sort-owner@example.com")
    instructor = create_user("qa-web-036-sort-instructor@example.com")
    school = create_school()
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    create_membership(owner, school, OWNER_WORK_PERMISSIONS)

    client = authenticated_client(owner)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {"sortBy": "scope"},
    )

    assert response.status_code == 200
    assert [item["email"] for item in response.data["items"]] == [
        owner.email,
        instructor.email,
    ]


def test_school_staff_list_pages_the_scope_sort_after_the_access_filter():
    owner = create_user("staff-sort-page-owner@example.com", last_name="Zawada")
    office = create_user("staff-sort-page-office@example.com", last_name="Adamska")
    branch_office = create_user("staff-sort-page-branch@example.com", last_name="Kowal")
    instructor = create_user("staff-sort-page-instructor@example.com", last_name="Baran")
    school = create_school()
    create_membership(owner, school, OWNER_WORK_PERMISSIONS)
    create_membership(office, school, OFFICE_WORK_PERMISSIONS)
    create_membership(
        branch_office,
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(owner)
    url = f"/api/v1/schools/memberships/{school.uuid}/staff/"

    everyone = client.get(url, {"sortBy": "scope"})
    assert [item["lastName"] for item in everyone.data["items"]] == [
        "Adamska",
        "Zawada",
        "Kowal",
        "Baran",
    ]

    limited_page = client.get(
        url, {"sortBy": "scope", "access": "limited", "offset": 1, "limit": 1}
    )
    assert limited_page.status_code == 200
    assert limited_page.data["totalCount"] == 3
    assert [item["lastName"] for item in limited_page.data["items"]] == ["Kowal"]


def test_school_staff_list_hides_the_pending_count_from_a_reader_who_cannot_decide():
    office = create_user("staff-pending-office@example.com")
    school = create_school()
    create_membership(office, school, OFFICE_WORK_PERMISSIONS)
    SchoolStaffJoinRequest.objects.create(
        user=create_user("staff-pending-candidate@example.com"), school=school
    )

    response = authenticated_client(office).get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 200
    assert response.data["pendingRequestsCount"] == 0


def test_school_staff_list_requires_staff_view_permission():
    user = create_user("no-staff-view@example.com")
    school = create_school()
    create_membership(user, school, {"canViewLessons": True})
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 403


def test_request_join_school_by_code_creates_pending_request():
    user = create_user("candidate@example.com")
    school = create_school()
    client = authenticated_client(user)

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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = authenticated_client(manager)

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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    revoked_membership = create_membership(
        candidate,
        school,
        {},
        status=SchoolStaffMembershipStatus.REVOKED,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = authenticated_client(manager)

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
    create_membership(user, school, INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/")

    assert response.status_code == 403


def test_pending_staff_request_can_be_rejected_by_manager():
    manager = create_user("reject-manager@example.com")
    candidate = create_user("reject-candidate@example.com")
    school = create_school()
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = authenticated_client(manager)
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
