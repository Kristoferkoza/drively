from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _create_student_calendar_fixture(**enrollment_kwargs):
    student = create_user(
        "calendar-student@example.com",
        first_name="Julia",
        last_name="Nowak",
    )
    instructor_user = create_user(
        "calendar-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    school = create_school("OSK Kalendarz Kursanta")
    create_weekly_availability(school, start=time(9, 0), end=time(14, 0))
    category = get_category("B")
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor, start=time(9, 0), end=time(14, 0))
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment_defaults = {
        "user": student,
        "school": school,
        "category": "B",
        "course_label": "Standardowy",
        "status": "ACTIVE",
        "assigned_instructor": instructor,
        "instructor_name": "Adam Instruktor",
        "started_at": date(2026, 1, 10),
        "practice_done": 4,
        "practice_required": 30,
    }
    enrollment_defaults.update(enrollment_kwargs)
    enrollment = CourseEnrollment.objects.create(**enrollment_defaults)
    slot_start = get_next_available_lesson_start(days_ahead=2)
    bookable_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=slot_start.date(),
        start=time(10, 0),
        end=time(11, 30),
    )
    return student, school, enrollment, instructor, vehicle, category, bookable_slot


def _calendar_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/range/"


def _events_by_type(response, event_type):
    return [event for event in response.data["events"] if event["type"] == event_type]


def test_my_course_calendar_returns_lessons_and_bookable_slots():
    student, _school, enrollment, instructor, vehicle, category, bookable_slot = (
        _create_student_calendar_fixture()
    )
    slot_date = get_next_available_lesson_start(days_ahead=2).date()
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.make_aware(datetime.combine(slot_date, time(12, 0))),
        ends_at=timezone.make_aware(datetime.combine(slot_date, time(13, 0))),
        practice_units=1,
    )

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(
        _calendar_url(enrollment),
        {
            "dateFrom": timezone.localdate().isoformat(),
            "dateTo": slot_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["courseUuid"] == str(enrollment.uuid)
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["category"] == "B"
    # 30 required - 4 done - 1 reserved by the scheduled lesson.
    assert response.data["bookablePracticeUnits"] == 25.0
    assert [item["type"] for item in response.data["legend"]] == [
        "lesson",
        "bookable_slot",
    ]

    [lesson_event] = _events_by_type(response, "lesson")
    assert lesson_event["title"] == "Twoja jazda"
    assert lesson_event["isOwnLesson"] is True
    assert lesson_event["isBlocking"] is True

    [slot_event] = _events_by_type(response, "bookable_slot")
    assert slot_event["bookableSlotUuid"] == str(bookable_slot.uuid)
    assert slot_event["vehicleUuid"] == str(vehicle.uuid)
    assert slot_event["vehicleName"] == "Toyota Yaris"
    assert slot_event["durationMinutes"] == 90
    assert slot_event["canReserve"] is True
    assert slot_event["isBlocking"] is False


def test_my_course_calendar_hides_inactive_bookable_slots():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_calendar_fixture()
    )
    bookable_slot.is_active = False
    bookable_slot.save(update_fields=["is_active"])
    slot_date = get_next_available_lesson_start(days_ahead=2).date()

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(
        _calendar_url(enrollment),
        {
            "dateFrom": timezone.localdate().isoformat(),
            "dateTo": slot_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert _events_by_type(response, "bookable_slot") == []


def test_my_course_calendar_requires_course_ownership():
    _student, _school, enrollment, _instructor, _vehicle, _category, _slot = (
        _create_student_calendar_fixture()
    )
    other_user = create_user("intruder@example.com")

    client = APIClient()
    client.force_authenticate(user=other_user)
    response = client.get(_calendar_url(enrollment))

    assert response.status_code == 404


def test_my_course_calendar_requires_assigned_instructor():
    student, _school, enrollment, _instructor, _vehicle, _category, _slot = (
        _create_student_calendar_fixture(assigned_instructor=None, instructor_name="")
    )

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(_calendar_url(enrollment))

    assert response.status_code == 400
    assert "przypisać instruktora" in str(response.data)


def test_my_course_calendar_marks_slot_over_practice_capacity():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_calendar_fixture(practice_done=29, practice_required=30)
    )
    slot_date = get_next_available_lesson_start(days_ahead=2).date()

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(
        _calendar_url(enrollment),
        {
            "dateFrom": timezone.localdate().isoformat(),
            "dateTo": slot_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["bookablePracticeUnits"] == 1.0
    [slot_event] = _events_by_type(response, "bookable_slot")
    assert slot_event["bookableSlotUuid"] == str(bookable_slot.uuid)
    assert slot_event["canReserve"] is False
    assert slot_event["status"] == "over_capacity"
    assert slot_event["tone"] == "muted"


def test_my_course_calendar_rejects_range_over_31_days():
    student, _school, enrollment, _instructor, _vehicle, _category, _slot = (
        _create_student_calendar_fixture()
    )
    date_from = timezone.localdate()

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(
        _calendar_url(enrollment),
        {
            "dateFrom": date_from.isoformat(),
            "dateTo": (date_from + timedelta(days=40)).isoformat(),
        },
    )

    assert response.status_code == 400
    assert "maksymalnie 31 dni" in str(response.data)
