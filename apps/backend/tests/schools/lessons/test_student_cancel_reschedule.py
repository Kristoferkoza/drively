from datetime import time, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import DrivingLesson, DrivingLessonStatus, SchoolVehicleStatus
from apps.schools.services.lessons import get_used_course_practice_units
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import create_bookable_lesson_slot, create_user
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def _reserve_lesson(client, enrollment, bookable_slot):
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/",
        {"bookableSlotUuid": str(bookable_slot.uuid)},
        format="json",
    )
    assert response.status_code == 201
    return DrivingLesson.objects.get(uuid=response.data["uuid"])


def test_student_reservation_links_lesson_to_booked_slot():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)

    lesson = _reserve_lesson(client, enrollment, bookable_slot)

    assert lesson.booked_slot == bookable_slot


def test_student_can_cancel_scheduled_lesson_and_slot_returns_to_pool():
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Choroba"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancelled_by == student
    assert lesson.cancellation_reason == "Choroba"
    assert lesson.hours_forfeited is False
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is True
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student, type=UserNotificationType.LESSON_CANCELLED
    ).exists()
    assert UserNotification.objects.filter(
        user=instructor.user, type=UserNotificationType.LESSON_CANCELLED
    ).exists()


def test_student_cancel_uses_default_reason_when_blank():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.cancellation_reason == "Odwołana przez kursanta."


def test_student_late_cancel_succeeds_with_hours_forfeited():
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    # The slot is ~2 days ahead; a 96 h policy pushes it into the forfeiture window.
    school.cancellation_policy_hours = 96
    school.save(update_fields=["cancellation_policy_hours"])

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Za późno"},
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.hours_forfeited is True
    # The slot returns to the pool: the instructor can still fill it.
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is True
    # Forfeited hours count for billing like a no-show, but they do not reduce the
    # bookable pool (the student must still be able to drive the required course hours).
    assert get_used_course_practice_units(enrollment) == enrollment.practice_done + Decimal(
        str(lesson.practice_units)
    )
    staff_notification = UserNotification.objects.get(
        user=instructor.user, type=UserNotificationType.LESSON_CANCELLED
    )
    assert "przepada" in staff_notification.message


def test_student_cannot_cancel_lesson_after_its_start():
    student, school, enrollment, instructor, vehicle, category, _bookable_slot = (
        _create_student_booking_fixture()
    )
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.now() - timedelta(hours=1),
        ends_at=timezone.now() + timedelta(hours=1),
    )
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 400
    assert "rozpoczęła" in str(response.data)
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_student_cancel_requires_scheduled_status():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    cancel_url = f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/"
    assert client.post(cancel_url, {}, format="json").status_code == 200

    second_response = client.post(cancel_url, {}, format="json")

    assert second_response.status_code == 400
    assert "zaplanowaną" in str(second_response.data)


def test_student_cannot_cancel_someone_elses_lesson():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    stranger = create_user("obcy-kursant@example.com")
    stranger_client = APIClient()
    stranger_client.force_authenticate(user=stranger)

    response = stranger_client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 404
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_student_cancel_does_not_reactivate_past_slot():
    student, school, enrollment, instructor, vehicle, category, _bookable_slot = (
        _create_student_booking_fixture()
    )
    yesterday = timezone.localdate() - timedelta(days=1)
    past_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=yesterday,
        start=time(10, 0),
        end=time(11, 0),
    )
    past_slot.is_active = False
    past_slot.save(update_fields=["is_active"])
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.now() + timedelta(days=3),
        ends_at=timezone.now() + timedelta(days=3, hours=1),
        booked_slot=past_slot,
    )
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 200
    past_slot.refresh_from_db()
    assert past_slot.is_active is False


def _create_second_slot(school, instructor, *, days_ahead=4, start=time(12, 0), end=time(13, 30)):
    from tests.helpers.schools import get_next_available_lesson_start

    target = get_next_available_lesson_start(days_ahead=days_ahead)
    return create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target.date(),
        start=start,
        end=end,
    )


def test_student_can_reschedule_lesson_to_another_slot():
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    new_slot = _create_second_slot(school, instructor)
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/reschedule/",
        {"bookableSlotUuid": str(new_slot.uuid)},
        format="json",
    )

    assert response.status_code == 201
    new_lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert new_lesson.status == DrivingLessonStatus.SCHEDULED
    assert new_lesson.rescheduled_from == lesson
    assert new_lesson.booked_slot == new_slot
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Przełożona przez kursanta na inny termin."
    assert lesson.cancelled_by == student
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is True
    new_slot.refresh_from_db()
    assert new_slot.is_active is False
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == new_lesson.starts_at
    assert UserNotification.objects.filter(
        user=student, type=UserNotificationType.LESSON_RESCHEDULED
    ).exists()
    assert UserNotification.objects.filter(
        user=instructor.user, type=UserNotificationType.LESSON_RESCHEDULED
    ).exists()


def test_student_reschedule_blocked_inside_policy_window():
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    new_slot = _create_second_slot(school, instructor)
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    school.cancellation_policy_hours = 96
    school.save(update_fields=["cancellation_policy_hours"])

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/reschedule/",
        {"bookableSlotUuid": str(new_slot.uuid)},
        format="json",
    )

    assert response.status_code == 400
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    new_slot.refresh_from_db()
    assert new_slot.is_active is True


def test_student_reschedule_fails_when_new_slot_is_taken_and_keeps_lesson():
    student, school, enrollment, instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    new_slot = _create_second_slot(school, instructor)
    new_slot.is_active = False
    new_slot.save(update_fields=["is_active"])
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/reschedule/",
        {"bookableSlotUuid": str(new_slot.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert "nie jest już dostępny" in str(response.data)
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is False


def test_student_reschedule_rolls_back_cancel_when_no_vehicle_available():
    student, school, enrollment, instructor, vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    new_slot = _create_second_slot(school, instructor)
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    vehicle.status = SchoolVehicleStatus.SERVICE
    vehicle.save(update_fields=["status"])

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/reschedule/",
        {"bookableSlotUuid": str(new_slot.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert "Brak wolnego pojazdu" in str(response.data)
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    bookable_slot.refresh_from_db()
    assert bookable_slot.is_active is False


def test_student_reschedule_works_at_full_practice_capacity():
    # Student with no spare hours: cancel-first must release the old lesson's units,
    # otherwise booking the new slot would bounce off the practice limit.
    student, school, enrollment, instructor, _vehicle, _category, _slot = (
        _create_student_booking_fixture(practice_done=29, practice_required=30)
    )
    from tests.helpers.schools import get_next_available_lesson_start

    first_start = get_next_available_lesson_start(days_ahead=2)
    one_hour_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=first_start.date(),
        start=time(9, 0),
        end=time(10, 0),
    )
    new_slot = _create_second_slot(
        school,
        instructor,
        start=time(9, 0),
        end=time(10, 0),
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, one_hour_slot)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/reschedule/",
        {"bookableSlotUuid": str(new_slot.uuid)},
        format="json",
    )

    assert response.status_code == 201
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED


def test_my_course_calendar_range_exposes_cancellation_policy_hours():
    student, school, enrollment, _instructor, _vehicle, _category, _slot = (
        _create_student_booking_fixture()
    )
    school.cancellation_policy_hours = 48
    school.save(update_fields=["cancellation_policy_hours"])
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/range/",
    )

    assert response.status_code == 200
    assert response.data["cancellationPolicyHours"] == 48
