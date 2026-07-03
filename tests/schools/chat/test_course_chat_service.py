import pytest
from rest_framework.exceptions import ValidationError

from apps.schools.models import CourseEnrollmentStatus, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.course_chat import (
    get_course_chat_payload,
    get_school_chat_threads,
    mark_course_chat_read,
    send_course_chat_message,
)
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import create_user
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def test_student_message_notifies_assigned_instructor_with_dedup():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Dzien dobry")
    send_course_chat_message(enrollment=enrollment, sender=student, body="Mam pytanie")
    notifications = UserNotification.objects.filter(
        user=instructor.user, type=UserNotificationType.CHAT_MESSAGE
    )
    assert notifications.count() == 1  # dedup przy nieprzeczytanej
    assert f"/szkoly/{school.uuid}/wiadomosci/{enrollment.uuid}" in notifications[0].action_url


def test_staff_message_notifies_student_and_unread_counts_work():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Odpisuje")
    assert (
        UserNotification.objects.filter(
            user=student, type=UserNotificationType.CHAT_MESSAGE
        ).count()
        == 1
    )
    payload = get_course_chat_payload(enrollment=enrollment, user=student)
    assert payload["unreadCount"] == 1
    mark_course_chat_read(enrollment=enrollment, user=student)
    payload = get_course_chat_payload(enrollment=enrollment, user=student)
    assert payload["unreadCount"] == 0
    assert payload["messages"][0]["senderRole"] == "staff"
    assert payload["messages"][0]["isOwn"] is False


def test_send_validates_body_and_course_activity():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    with pytest.raises(ValidationError):
        send_course_chat_message(enrollment=enrollment, sender=student, body="   ")
    with pytest.raises(ValidationError):
        send_course_chat_message(enrollment=enrollment, sender=student, body="x" * 2001)
    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.save(update_fields=["status"])
    with pytest.raises(ValidationError):
        send_course_chat_message(enrollment=enrollment, sender=student, body="Halo")


def test_school_chat_threads_scope_sort_and_unread():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie")
    threads = get_school_chat_threads(instructor)  # przypisany instruktor
    assert len(threads) == 1
    assert threads[0]["enrollmentUuid"] == enrollment.uuid
    assert threads[0]["unreadCount"] == 1
    assert threads[0]["lastMessageBody"] == "Pytanie"


def test_school_chat_threads_scope_by_permission():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie")

    other_instructor_user = create_user(
        "other-instructor@example.com",
        first_name="Ola",
        last_name="Niezwiazana",
    )
    other_instructor = SchoolStaffMembership.objects.create(
        user=other_instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    assert get_school_chat_threads(other_instructor) == []

    office_user = create_user(
        "office-staff@example.com",
        first_name="Ela",
        last_name="Biurowa",
    )
    office_staff = SchoolStaffMembership.objects.create(
        user=office_user,
        school=school,
        permissions={**INSTRUCTOR_WORK_PERMISSIONS, "canManageStudents": True},
        categories=["B"],
    )
    threads = get_school_chat_threads(office_staff)
    assert len(threads) == 1
    assert threads[0]["enrollmentUuid"] == enrollment.uuid
