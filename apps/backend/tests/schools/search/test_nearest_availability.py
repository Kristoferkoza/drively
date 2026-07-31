from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingSchool,
    InstructorBookableLessonSlot,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from apps.users.models import User

pytestmark = pytest.mark.django_db


def _school(name: str) -> DrivingSchool:
    school = DrivingSchool.objects.create(
        name=name,
        city="Warszawa",
        street="ul. Testowa 1",
        email=f"{name.lower().replace(' ', '.')}@example.com",
        phone="+48 123 123 123",
        rating=4.5,
        pass_rate=70,
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


def _instructor(school: DrivingSchool, email: str) -> SchoolStaffMembership:
    user = User.objects.create_user(email=email, password="StrongPass123!")
    return SchoolStaffMembership.objects.create(
        school=school,
        user=user,
        position="Instruktor",
    )


def _slot(school, instructor, on_date: date, at: time) -> InstructorBookableLessonSlot:
    return InstructorBookableLessonSlot.objects.create(
        school=school,
        instructor=instructor,
        date=on_date,
        starts_at=at,
        ends_at=time(at.hour + 1, at.minute),
    )


def _search():
    response = APIClient().get("/api/v1/schools/search/", {"category": "B"})
    assert response.status_code == 200
    return {item["name"]: item for item in response.data["items"]}


def test_search_result_carries_the_nearest_free_slot():
    school = _school("OSK Z Terminami")
    instructor = _instructor(school, "wolne@example.com")
    tomorrow = timezone.localdate() + timedelta(days=1)
    _slot(school, instructor, tomorrow, time(16, 0))
    _slot(school, instructor, tomorrow + timedelta(days=3), time(9, 0))

    availability = _search()["OSK Z Terminami"]["nearestAvailability"]

    assert availability["date"] == tomorrow.isoformat()
    assert availability["startsAt"] == "16:00"
    assert availability["scheduleUpdatedAt"] is not None


def test_a_school_that_publishes_nothing_answers_null():
    # The normal case: 25 of 27 demo schools come from the register and have no
    # Drively account, so the card offers contact instead of a date.
    _school("OSK Bez Grafiku")

    assert _search()["OSK Bez Grafiku"]["nearestAvailability"] is None


def test_a_booked_slot_is_not_offered_as_free():
    # Booking does not deactivate the slot, it creates an overlapping lesson.
    # Reading is_active alone would advertise a taken hour.
    school = _school("OSK Zajete")
    instructor = _instructor(school, "zajete@example.com")
    tomorrow = timezone.localdate() + timedelta(days=1)
    taken = _slot(school, instructor, tomorrow, time(16, 0))
    free = _slot(school, instructor, tomorrow, time(18, 0))

    student = User.objects.create_user(email="kursant@example.com", password="StrongPass123!")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )
    DrivingLesson.objects.create(
        school=school,
        enrollment=enrollment,
        instructor=instructor,
        category=LicenseCategory.objects.get(code="B"),
        starts_at=timezone.make_aware(datetime.combine(taken.date, taken.starts_at)),
        ends_at=timezone.make_aware(datetime.combine(taken.date, taken.ends_at)),
        status="SCHEDULED",
    )

    availability = _search()["OSK Zajete"]["nearestAvailability"]

    assert availability["startsAt"] == free.starts_at.strftime("%H:%M")


def test_a_slot_beyond_the_window_does_not_count():
    school = _school("OSK Odlegle")
    instructor = _instructor(school, "odlegle@example.com")
    _slot(school, instructor, timezone.localdate() + timedelta(days=45), time(10, 0))

    assert _search()["OSK Odlegle"]["nearestAvailability"] is None


def test_a_slot_earlier_today_does_not_count():
    school = _school("OSK Dzis")
    instructor = _instructor(school, "dzis@example.com")
    _slot(school, instructor, timezone.localdate(), time(0, 1))

    assert _search()["OSK Dzis"]["nearestAvailability"] is None
