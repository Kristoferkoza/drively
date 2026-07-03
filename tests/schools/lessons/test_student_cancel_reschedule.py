from datetime import timedelta

import pytest
from rest_framework.test import APIClient

from apps.schools.models import DrivingLesson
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
