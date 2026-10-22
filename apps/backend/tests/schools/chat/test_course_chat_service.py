import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseChatMessage,
    CourseEnrollmentStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.presenters.users import get_user_display_name
from apps.schools.selectors.course_chat import get_course_chat_payload, get_school_chat_threads
from apps.schools.services.course_chat import mark_course_chat_read, send_course_chat_message
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_user,
)
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def test_student_message_notifies_assigned_instructor_with_dedup():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Dzien dobry")
    send_course_chat_message(enrollment=enrollment, sender=student, body="Mam pytanie")
    notifications = UserNotification.objects.filter(
        user=instructor.user, type=UserNotificationType.CHAT_MESSAGE
    )
    assert notifications.count() == 1  # dedup while one stays unread
    assert notifications[0].message == (
        f"Nowa wiadomość w kursie kat. {enrollment.category}: {get_user_display_name(student)}."
    )
    # Addressed by slug: the panel answers to the slug alone, so
    # a link built from the uuid loaded the page without being able to name the
    # school. This used to assert the uuid spelling.
    action_url = notifications[0].action_url
    assert f"/szkoly/{school.slug}/wiadomosci/{enrollment.uuid}" in action_url
    assert str(school.uuid) not in action_url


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
    threads = get_school_chat_threads(instructor)  # assigned instructor
    assert len(threads) == 1
    assert threads[0]["enrollmentUuid"] == enrollment.uuid
    assert threads[0]["unreadCount"] == 1
    assert threads[0]["lastMessageBody"] == "Pytanie"


def test_null_sender_message_counts_as_staff_side_for_student():
    # The sender account may disappear (SET_NULL) - the message must stay visible
    # as a school message and count toward the student's unread messages.
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    CourseChatMessage.objects.create(enrollment=enrollment, sender=None, body="Archiwalna")

    payload = get_course_chat_payload(enrollment=enrollment, user=student)
    assert payload["unreadCount"] == 1
    assert payload["messages"][0]["senderName"] == "Konto usunięte"
    assert payload["messages"][0]["senderRole"] == "staff"
    assert payload["messages"][0]["isOwn"] is False

    threads = get_school_chat_threads(instructor)
    assert threads[0]["lastMessageIsOwn"] is False
    # A message without a sender is not a student message - staff has no unread.
    assert threads[0]["unreadCount"] == 0
    assert threads[0]["awaitingReply"] is False


def test_staff_payload_counts_only_student_messages_and_can_send_flag():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Od staffu")
    send_course_chat_message(enrollment=enrollment, sender=student, body="Od kursanta")

    payload = get_course_chat_payload(enrollment=enrollment, user=instructor.user)
    assert payload["unreadCount"] == 1  # only the student message
    assert payload["messages"][0]["isOwn"] is True
    assert payload["canSend"] is True

    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.save(update_fields=["status"])
    payload = get_course_chat_payload(enrollment=enrollment, user=instructor.user)
    assert payload["canSend"] is False


def test_notification_dedup_resets_after_previous_is_read():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pierwsza")
    notification = UserNotification.objects.get(
        user=instructor.user, type=UserNotificationType.CHAT_MESSAGE
    )
    notification.read_at = timezone.now()
    notification.save(update_fields=["read_at"])

    send_course_chat_message(enrollment=enrollment, sender=student, body="Druga")
    assert (
        UserNotification.objects.filter(
            user=instructor.user, type=UserNotificationType.CHAT_MESSAGE
        ).count()
        == 2
    )


def test_school_chat_threads_scope_by_permission():
    student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie")

    other_instructor_user = create_user(
        "other-instructor@example.com",
        first_name="Ola",
        last_name="Niezwiazana",
    )
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    assert get_school_chat_threads(other_instructor) == []

    office_user = create_user(
        "office-staff@example.com",
        first_name="Ela",
        last_name="Biurowa",
    )
    office_staff = create_membership(
        office_user,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageStudents": True},
        categories=["B"],
    )
    threads = get_school_chat_threads(office_staff)
    assert len(threads) == 1
    assert threads[0]["enrollmentUuid"] == enrollment.uuid


def test_the_thread_list_and_the_open_thread_count_the_same_unread_messages():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pierwsze")
    mark_course_chat_read(enrollment=enrollment, user=instructor.user)
    send_course_chat_message(enrollment=enrollment, sender=student, body="Drugie")
    send_course_chat_message(enrollment=enrollment, sender=student, body="Trzecie")
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Odpowiedz")
    CourseChatMessage.objects.create(enrollment=enrollment, sender=None, body="Archiwalna")

    listed = get_school_chat_threads(instructor)[0]["unreadCount"]
    opened = get_course_chat_payload(enrollment=enrollment, user=instructor.user)["unreadCount"]

    assert listed == opened == 2


def test_a_thread_awaits_a_reply_while_the_learner_wrote_last_even_after_it_is_read():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie")
    mark_course_chat_read(enrollment=enrollment, user=instructor.user)

    read = get_school_chat_threads(instructor)[0]
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Odpowiedź")
    answered = get_school_chat_threads(instructor)[0]

    assert (read["unreadCount"], read["awaitingReply"]) == (0, True)
    assert answered["awaitingReply"] is False


def test_threads_awaiting_a_reply_sort_above_newer_answered_ones():
    student, school, waiting, instructor, *_ = _create_student_booking_fixture()
    other_student = create_user("chat-answered-learner@example.com")
    answered = create_enrollment(
        user=other_student,
        school=school,
        assigned_instructor=instructor,
        started_at=waiting.started_at,
    )
    send_course_chat_message(enrollment=waiting, sender=student, body="Czekam")
    send_course_chat_message(enrollment=answered, sender=other_student, body="Pytanie")
    send_course_chat_message(enrollment=answered, sender=instructor.user, body="Już odpisuję")

    threads = get_school_chat_threads(instructor)

    assert [thread["enrollmentUuid"] for thread in threads] == [waiting.uuid, answered.uuid]
    assert [thread["awaitingReply"] for thread in threads] == [True, False]


def test_a_colleagues_reply_is_not_awaiting_a_reply():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    colleague = create_user("chat-colleague@example.com")
    create_membership(colleague, school, INSTRUCTOR_WORK_PERMISSIONS)
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie")
    send_course_chat_message(enrollment=enrollment, sender=colleague, body="Odpisuje biuro")

    thread = get_school_chat_threads(instructor)[0]

    assert thread["lastMessageIsOwn"] is False
    assert thread["awaitingReply"] is False
