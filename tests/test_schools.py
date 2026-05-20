from datetime import date, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.models import CourseEnrollment, DrivingSchool, SchoolStaffMembership
from apps.users.models import UserNotificationPreferences

pytestmark = pytest.mark.django_db


def create_user(email="driver@example.com"):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        email_verified_at=timezone.now(),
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
