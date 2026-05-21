from datetime import date, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.models import (
    CourseEnrollment,
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
)
from apps.users.models import UserNotificationPreferences

pytestmark = pytest.mark.django_db


def create_user(email="driver@example.com", **extra_fields):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        email_verified_at=timezone.now(),
        **extra_fields,
    )


def create_school(name="OSK AutoStart"):
    return DrivingSchool.objects.create(
        name=name,
        city="Kraków",
        street="ul. Karmelicka 12",
        postal_code="31-128",
        phone="+48 12 345 67 89",
        email="kontakt@example.com",
    )


def test_dashboard_nav_state_reflects_user_school_and_course_data():
    user = create_user()
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    UserNotificationPreferences.objects.create(
        user=user,
        show_learning_section=False,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.status_code == 200
    assert response.data["hideLearningSection"] is True
    assert response.data["hasEnrollments"] is True
    assert response.data["unreadNotificationsCount"] == 0
    assert response.data["schools"] == [
        {"uuid": str(school.uuid), "name": "OSK AutoStart"}
    ]


def test_user_connections_include_courses_and_staff_affiliations():
    user = create_user()
    school = create_school()
    next_lesson_at = timezone.now() + timedelta(days=1)
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        active_students_count=12,
        next_lesson_at=next_lesson_at,
    )
    CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        instructor_phone="+48 987 654 321",
        started_at=date(2026, 1, 10),
        last_lesson_at=timezone.now() - timedelta(days=1),
        next_lesson_at=next_lesson_at,
        theory_done=10,
        theory_required=30,
        first_aid_done=2,
        first_aid_required=6,
        practice_done=5,
        practice_required=30,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/schools/connections/")

    assert response.status_code == 200
    assert len(response.data["studentCourses"]) == 1
    assert response.data["studentCourses"][0]["school"]["name"] == "OSK AutoStart"
    assert response.data["studentCourses"][0]["progress"]["practice"] == {
        "done": 5,
        "required": 30,
    }
    assert len(response.data["instructorAffiliations"]) == 1
    assert response.data["instructorAffiliations"][0]["name"] == "OSK AutoStart"
    assert "Prowadzenie zajęć" in response.data["instructorAffiliations"][0]["permissions"]


def test_school_membership_detail_is_limited_to_current_user():
    owner = create_user("owner@example.com")
    other = create_user("other@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=owner,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=other)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert response.status_code == 404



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
        is_active=False,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {
            "szukaj": "anna",
            "rola": "instructor",
            "status": "active",
            "dostep": "limited",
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

    list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
    )

    assert list_response.status_code == 200
    assert list_response.data[0]["uuid"] == str(join_request.uuid)
    assert list_response.data[0]["email"] == candidate.email

    approve_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
        f"{join_request.uuid}/approve/",
    )

    assert approve_response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.APPROVED
    assert join_request.reviewed_by == manager

    staff_membership = SchoolStaffMembership.objects.get(user=candidate, school=school)
    assert staff_membership.is_active is True
    assert staff_membership.permissions == INSTRUCTOR_WORK_PERMISSIONS

    empty_list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
    )
    assert empty_list_response.data == []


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
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
        f"{join_request.uuid}/reject/",
    )

    assert response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.REJECTED
    assert join_request.reviewed_by == manager
    assert not SchoolStaffMembership.objects.filter(
        user=candidate,
        school=school,
    ).exists()
