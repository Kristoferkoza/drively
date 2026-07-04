import pytest
from django.db import IntegrityError
from django.utils import timezone

from apps.schools.models import CourseChatMessage, CourseChatReadState
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def test_chat_message_orders_by_created_at():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    first = CourseChatMessage.objects.create(enrollment=enrollment, sender=student, body="Pierwsza")
    second = CourseChatMessage.objects.create(enrollment=enrollment, sender=student, body="Druga")
    assert list(enrollment.chat_messages.all()) == [first, second]


def test_chat_read_state_unique_per_enrollment_and_user():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    CourseChatReadState.objects.create(
        enrollment=enrollment, user=student, last_read_at=timezone.now()
    )
    with pytest.raises(IntegrityError):
        CourseChatReadState.objects.create(
            enrollment=enrollment, user=student, last_read_at=timezone.now()
        )
