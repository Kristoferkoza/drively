from datetime import date, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_lesson_fixture,
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_school_lesson_schedule_blocks_instructor_vacation():
    manager = create_user("lesson-vacation-manager@example.com")
    student = create_user("lesson-vacation-student@example.com")
    instructor_user = create_user("lesson-vacation-instructor@example.com")
    school = create_school("OSK Urlopy")
    create_weekly_availability(school)
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=timezone.localdate(starts_at),
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Urlop",
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data[0] == "Termin lekcji jest poza dostępnością instruktora."

def test_my_upcoming_lessons_returns_student_lessons():
    student, _instructor_user, _school, _enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.get("/api/v1/schools/my-lessons/upcoming/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(lesson.uuid)
    assert response.data[0]["studentName"] == "Lena Kursantka"
    assert response.data[0]["vehicleName"] == "Toyota Yaris"
    assert response.data[0]["status"] == "scheduled"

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
    _student, instructor_user, school, _enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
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


def test_school_lesson_can_be_scheduled_by_manager():
    manager = create_user("lesson-manager@example.com")
    student = create_user("lesson-new-student@example.com")
    instructor_user = create_user("lesson-new-instructor@example.com")
    school = create_school("OSK Planowanie Lekcji")
    create_weekly_availability(school)
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert response.data["status"] == "scheduled"
    assert response.data["canCancel"] is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()

def test_school_lesson_schedule_blocks_student_conflict():
    student, _instructor_user, school, enrollment, instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-conflict-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    category = get_category("B")
    second_instructor = SchoolStaffMembership.objects.create(
        user=create_user("lesson-conflict-instructor@example.com"),
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, second_instructor)
    second_vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Hyundai",
        model="i20",
        year=2024,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(second_instructor.user.uuid),
            "vehicleUuid": str(second_vehicle.uuid),
            "category": "B",
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
            "practiceUnits": 1,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["conflicts"] == [
        {
            "field": "enrollmentUuid",
            "message": "Kursant ma już zaplanowaną lekcję w tym terminie.",
        }
    ]
    assert UserNotification.objects.filter(user=student).count() == 0


def test_school_lesson_reschedule_returns_structured_conflicts():
    _student, _instructor_user, school, _enrollment, instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-reschedule-conflict-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    second_student = create_user("lesson-reschedule-conflict-student@example.com")
    second_enrollment = CourseEnrollment.objects.create(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    second_lesson_start = get_next_available_lesson_start(days_ahead=3)
    second_lesson = DrivingLesson.objects.create(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=second_lesson_start,
        ends_at=second_lesson_start + timedelta(minutes=90),
        practice_units=2,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{second_lesson.uuid}/",
        {
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["conflicts"] == [
        {
            "field": "instructorUuid",
            "message": "Instruktor ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "vehicleUuid",
            "message": "Pojazd jest już zajęty w tym terminie.",
        },
    ]
    second_lesson.refresh_from_db()
    assert second_lesson.status == DrivingLessonStatus.SCHEDULED


def test_school_lesson_options_can_be_filtered_by_category():
    manager = create_user("lesson-options-manager@example.com")
    school = create_school("OSK Opcje Lekcji")
    category_b = get_category("B")
    category_a = get_category("A")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor_b = SchoolStaffMembership.objects.create(
        user=create_user("lesson-options-b-instructor@example.com"),
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    SchoolStaffMembership.objects.create(
        user=create_user("lesson-options-a-instructor@example.com"),
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["A"],
    )
    student_b = create_user("lesson-options-b-student@example.com")
    CourseEnrollment.objects.create(
        user=student_b,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseEnrollment.objects.create(
        user=create_user("lesson-options-a-student@example.com"),
        school=school,
        category="A",
        course_label="Motocyklowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    vehicle_b = SchoolVehicle.objects.create(
        school=school,
        license_category=category_b,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    SchoolVehicle.objects.create(
        school=school,
        license_category=category_a,
        brand="Yamaha",
        model="MT-07",
        year=2024,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/options/",
        {"category": "B"},
    )

    assert response.status_code == 200
    assert response.data["students"] == [
        {
            "uuid": str(student_b.course_enrollments.get().uuid),
            "name": student_b.email,
            "email": student_b.email,
            "category": "B",
        }
    ]
    assert [item["uuid"] for item in response.data["instructors"]] == [
        str(instructor_b.user.uuid)
    ]
    assert response.data["vehicles"] == [
        {
            "uuid": str(vehicle_b.uuid),
            "name": "Toyota Yaris",
            "category": "B",
        }
    ]


def test_school_lesson_can_be_rescheduled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-reschedule-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    starts_at = get_next_available_lesson_start(days_ahead=3)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/",
        {
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancelled_by == manager
    assert response.data["status"] == "scheduled"
    assert response.data["uuid"] != str(lesson.uuid)
    new_lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert new_lesson.rescheduled_from == lesson
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_RESCHEDULED,
    ).exists()

def test_school_lesson_can_be_cancelled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-cancel-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Instruktor jest niedostępny."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Instruktor jest niedostępny."
    assert lesson.cancelled_by == manager
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CANCELLED,
    ).exists()

def test_school_lesson_completion_updates_enrollment_progress():
    _student, instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/"
    )

    assert response.status_code == 200
    assert response.data["status"] == "completed"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == "COMPLETED"
    assert lesson.completed_at is not None
    assert enrollment.practice_done == 7
    assert enrollment.last_lesson_at == lesson.starts_at
    assert enrollment.next_lesson_at is None
