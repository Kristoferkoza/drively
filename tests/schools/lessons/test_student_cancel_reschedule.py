from datetime import time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import DrivingLesson, DrivingLessonStatus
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


def test_student_cancel_blocked_inside_policy_window():
    student, school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    # Slot jest ~2 dni w przod; polityka 96 h wpycha go w zabronione okno.
    school.cancellation_policy_hours = 96
    school.save(update_fields=["cancellation_policy_hours"])

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Za późno"},
        format="json",
    )

    assert response.status_code == 400
    assert "96 h" in str(response.data)
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_student_cancel_requires_scheduled_status():
    student, _school, enrollment, _instructor, _vehicle, _category, bookable_slot = (
        _create_student_booking_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)
    lesson = _reserve_lesson(client, enrollment, bookable_slot)
    cancel_url = (
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/cancel/"
    )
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
