from datetime import date, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLessonTopic,
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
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
            "topic": DrivingLessonTopic.CITY_TRAFFIC,
            "startLocation": "Plac manewrowy OSK Planowanie",
            "startLocationNote": "Wejście od strony biura.",
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert response.data["status"] == "scheduled"
    assert response.data["topic"] == DrivingLessonTopic.CITY_TRAFFIC
    assert response.data["topicLabel"] == "Ruch miejski"
    assert response.data["practiceUnits"] == 1.5
    assert response.data["startLocation"] == "Plac manewrowy OSK Planowanie"
    assert response.data["startLocationNote"] == "Wejście od strony biura."
    assert response.data["canCancel"] is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()


def test_school_lesson_schedule_blocks_student_conflict():
    student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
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
    assert [item["uuid"] for item in response.data["instructors"]] == [str(instructor_b.user.uuid)]
    assert response.data["vehicles"] == [
        {
            "uuid": str(vehicle_b.uuid),
            "name": "Toyota Yaris",
            "category": "B",
        }
    ]


def test_school_lesson_can_be_scheduled_outside_school_hours():
    manager = create_user("lesson-soft-manager@example.com")
    student = create_user("lesson-soft-student@example.com")
    instructor_user = create_user("lesson-soft-instructor@example.com")
    school = create_school("OSK Miekkie Godziny")
    # School hours 08:00-18:00, instructor available wider 06:00-22:00.
    create_weekly_availability(school, start=time(8, 0), end=time(18, 0))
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
    create_weekly_availability(school, instructor, start=time(6, 0), end=time(22, 0))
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
    # 19:00 is outside school hours (08-18) but inside instructor hours (06-22).
    starts_at = get_next_available_lesson_start(days_ahead=2).replace(
        hour=19, minute=0, second=0, microsecond=0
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
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "scheduled"
