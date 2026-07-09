from datetime import timedelta

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingLessonTopic,
    SchoolStaffMembership,
)
from tests.helpers.schools import (
    create_lesson_fixture,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_my_upcoming_lessons_returns_student_lessons():
    student, _instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.get("/api/v1/schools/my-lessons/upcoming/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(lesson.uuid)
    assert response.data[0]["studentName"] == "Lena Kursantka"
    assert response.data[0]["vehicleName"] == "Toyota Yaris"
    assert response.data[0]["status"] == "scheduled"
    assert response.data[0]["topic"] == DrivingLessonTopic.GENERAL
    assert response.data[0]["topicLabel"] == "Praktyka ogólna"


def test_school_lessons_require_lesson_view_permission():
    user = create_user("lesson-no-permission@example.com")
    school = create_school("OSK Bez Uprawnień")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 403


def test_school_lessons_can_be_listed_by_instructor():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "kategoria": "B"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(lesson.uuid)
    assert response.data["items"][0]["canComplete"] is True


def test_school_lessons_can_be_filtered_by_course_enrollment():
    _student, instructor_user, school, _enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_student = create_user("lesson-filter-second-student@example.com")
    second_enrollment = CourseEnrollment.objects.create(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=first_lesson.starts_at.date(),
    )
    second_lesson = DrivingLesson.objects.create(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"enrollmentUuid": str(second_enrollment.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(second_lesson.uuid)
    assert response.data["items"][0]["courseEnrollmentUuid"] == str(second_enrollment.uuid)
    assert response.data["items"][0]["uuid"] != str(first_lesson.uuid)


def test_school_lessons_return_paginated_response():
    _student, instructor_user, school, enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "limit": 1, "offset": 1},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["uuid"] == str(second_lesson.uuid)
