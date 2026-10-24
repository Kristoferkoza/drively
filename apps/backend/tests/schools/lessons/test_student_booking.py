from datetime import date, time, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    InstructorAvailabilitySlot,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.presenters.users import get_user_display_name
from apps.schools.services.lesson_conflicts import build_lesson_time_label
from apps.schools.services.lesson_practice_units import validate_course_practice_capacity
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _create_student_booking_fixture(*, vehicle_kwargs=None, **enrollment_kwargs):
    student = create_user(
        "student-booking@example.com",
        first_name="Julia",
        last_name="Nowak",
    )
    instructor_user = create_user(
        "student-booking-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    school = create_school("OSK Rezerwacja Kursanta")
    create_weekly_availability(school, start=time(9, 0), end=time(14, 0))
    category = get_category("B")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        instructor,
        start=time(9, 0),
        end=time(14, 0),
    )
    vehicle = create_vehicle(school, category, **(vehicle_kwargs or {}))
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
    starts_at = get_next_available_lesson_start(days_ahead=2)
    bookable_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=starts_at.date(),
        start=starts_at.time().replace(second=0, microsecond=0),
        end=(starts_at + timedelta(minutes=90))
        .time()
        .replace(
            second=0,
            microsecond=0,
        ),
    )
    return student, school, enrollment, instructor, vehicle, category, bookable_slot


def test_my_course_available_slots_include_assigned_instructor_and_vehicle():
    # The registration number is what tells two same-model cars
    # apart, so it travels in the vehicle name shown before the student picks
    # a slot, not only in the fleet table.
    student, _school, enrollment, instructor, vehicle, _category, bookable_slot = (
        _create_student_booking_fixture(vehicle_kwargs={"registration_number": "WI 10001"})
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(student)
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    assert response.data["courseUuid"] == str(enrollment.uuid)
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["category"] == "B"
    assert response.data["bookablePracticeUnits"] == 26.0
    assert response.data["durationPracticeUnits"] == 1.5
    assert response.data["days"][0]["date"] == starts_at.date().isoformat()
    [first_slot] = response.data["days"][0]["slots"][:1]
    assert first_slot["bookableSlotUuid"] == str(bookable_slot.uuid)
    assert first_slot["vehicleUuid"] == str(vehicle.uuid)
    assert first_slot["vehicleName"] == "Toyota Yaris · WI 10001"


def test_my_course_bookable_slots_use_instructor_availability_without_school_hours():
    student, school, enrollment, instructor, vehicle, _category, _bookable_slot = (
        _create_student_booking_fixture()
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    target_date = starts_at.date()
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=target_date,
        starts_at=time(8, 0),
        ends_at=time(9, 0),
        is_available=True,
    )
    early_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(8, 0),
        end=time(9, 0),
    )
    client = authenticated_client(student)

    slots_response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "durationMinutes": 60,
            "stepMinutes": 30,
        },
    )
    reserve_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(early_slot.uuid)},
        format="json",
    )

    assert slots_response.status_code == 200
    assert slots_response.data["days"][0]["slots"][0]["bookableSlotUuid"] == str(early_slot.uuid)
    assert slots_response.data["days"][0]["slots"][0]["vehicleUuid"] == str(vehicle.uuid)
    assert reserve_response.status_code == 201
    lesson = DrivingLesson.objects.get(uuid=reserve_response.data["uuid"])
    assert timezone.localtime(lesson.starts_at).time() == time(8, 0)
    assert timezone.localtime(lesson.ends_at).time() == time(9, 0)


def test_my_course_lesson_reservation_creates_lesson_and_notifies_people():
    student, school, enrollment, instructor, vehicle, category, bookable_slot = (
        _create_student_booking_fixture()
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    client = authenticated_client(student)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {
            "bookableSlotUuid": str(bookable_slot.uuid),
            "startLocation": "Plac manewrowy AUTOWERA",
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert lesson.enrollment == enrollment
    assert lesson.school == school
    assert lesson.instructor == instructor
    assert lesson.vehicle == vehicle
    assert lesson.category == category
    assert float(lesson.practice_units) == response.data["practiceUnits"]
    assert response.data["status"] == "scheduled"
    assert response.data["startLocation"] == "Plac manewrowy AUTOWERA"
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is False

    second_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(bookable_slot.uuid)},
        format="json",
    )

    assert second_response.status_code == 400
    assert "slot_no_longer_available" in str(second_response.data["codes"])
    assert DrivingLesson.objects.filter(enrollment=enrollment).count() == 1
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
        action_url=f"/moje-kursy/{enrollment.uuid}",
    ).exists()
    staff_notification = UserNotification.objects.get(
        user=instructor.user,
        type=UserNotificationType.LESSON_CONFIRMED,
        action_url=f"/szkoly/{school.slug}/lekcje/nadchodzace",
    )
    # The name closes the sentence, so no verb has to agree with it.
    assert staff_notification.message == (
        f"Rezerwacja jazdy na {build_lesson_time_label(lesson)}: "
        f"{get_user_display_name(student)}."
    )


def test_my_course_available_slots_do_not_split_broad_availability_without_bookable_slot():
    student, _school, enrollment, _instructor, _vehicle, _category, _bookable_slot = (
        _create_student_booking_fixture()
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(student)
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 60,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    assert response.data["days"][0]["slots"] == []


def test_a_school_closure_hides_a_published_slot_and_refuses_its_booking():
    """A closure added after the slot was published, as for a holiday, covers the whole day."""
    student, school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=bookable_slot.date,
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Święto",
    )
    client = authenticated_client(student)

    slots = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": bookable_slot.date.isoformat(),
            "dateTo": bookable_slot.date.isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )
    booking = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(bookable_slot.uuid)},
        format="json",
    )

    assert slots.status_code == 200
    assert slots.data["days"][0]["slots"] == []
    assert booking.status_code == 400
    assert "outside_instructor_availability" in str(booking.data["codes"])
    assert not DrivingLesson.objects.filter(enrollment=enrollment).exists()


def test_my_course_lesson_booking_requires_assigned_instructor():
    student, _school, enrollment, _instructor, _vehicle, _category, _bookable_slot = (
        _create_student_booking_fixture(assigned_instructor=None, instructor_name="")
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(student)
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
        },
    )

    assert response.status_code == 400
    assert "instructor_not_assigned" in str(response.data["codes"])


def test_my_course_available_slots_exclude_vehicle_past_inspection():
    """The student never sees a vehicle picker, so a vehicle past
    its inspection date must never be the one silently offered here, unlike
    the office's own scheduling dialog, there is nowhere to put a warning."""
    today = timezone.localdate()
    student, _school, enrollment, _instructor, _vehicle, _category, _bookable_slot = (
        _create_student_booking_fixture(
            vehicle_kwargs={"inspection_valid_until": today - timedelta(days=1)},
        )
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(student)
    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    assert response.data["days"][0]["slots"] == []


def test_my_course_lesson_reservation_rejects_when_only_vehicle_past_oc():
    """The reservation excludes an expired-OC vehicle instead of assigning it,
    so with no other vehicle the booking fails cleanly.
    """
    today = timezone.localdate()
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture(
            vehicle_kwargs={"insurance_valid_until": today - timedelta(days=1)},
        )
    )

    client = authenticated_client(student)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(bookable_slot.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert "no_vehicle_available" in str(response.data["codes"])


def test_my_course_lesson_reservation_respects_course_practice_capacity():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture(
            practice_done=29,
            practice_required=30,
        )
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    client = authenticated_client(student)
    slots_response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 90,
        },
    )
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {
            "bookableSlotUuid": str(bookable_slot.uuid),
        },
        format="json",
    )

    assert slots_response.status_code == 200
    assert slots_response.data["bookablePracticeUnits"] == 1.0
    assert slots_response.data["days"] == []
    assert response.status_code == 400
    assert "practiceUnits" in response.data
    assert response.data["codes"]["practiceUnits"] == "practice_limit_exceeded"


def test_course_practice_capacity_error_writes_hours_with_a_polish_comma():
    """The course-limit message used an English decimal point
    while the readiness card, on the same backend, already used a comma."""
    student = create_user("student-comma@example.com", first_name="Ola", last_name="Kowalska")
    school = create_school("OSK Przecinek")
    category = get_category("B")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category=category.code,
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("12.50"),
        practice_required=Decimal("30.00"),
    )

    with pytest.raises(ValidationError) as excinfo:
        validate_course_practice_capacity(enrollment=enrollment, practice_units=Decimal("20.00"))

    message = str(excinfo.value.detail["practiceUnits"])
    assert "17,5" in message
    assert "17.5" not in message


def test_my_course_lesson_reservation_accepts_slot_across_adjacent_availability_ranges():
    # 09:00-14:00 and 14:00-16:00 are one continuous afternoon: the generator offers
    # 13:00-14:30, so booking it must not fail on the boundary between the two entries.
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    create_weekly_availability(school, start=time(14, 0), end=time(16, 0))
    create_weekly_availability(school, instructor, start=time(14, 0), end=time(16, 0))
    across = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=bookable_slot.date,
        start=time(13, 0),
        end=time(14, 30),
    )
    day = bookable_slot.date.isoformat()
    client = authenticated_client(student)

    slots = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/available-slots/",
        {"dateFrom": day, "dateTo": day, "durationMinutes": 90, "stepMinutes": 30},
    )
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(across.uuid)},
        format="json",
    )

    offered = {
        slot["bookableSlotUuid"] for listed in slots.data["days"] for slot in listed["slots"]
    }
    assert str(across.uuid) in offered
    assert response.status_code == 201
    assert not InstructorAvailabilitySlot.objects.filter(
        instructor=instructor, date__isnull=False
    ).exists()
