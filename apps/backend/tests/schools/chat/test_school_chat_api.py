from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseChatMessage,
    CourseEnrollmentStatus,
)
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.course_chat import send_course_chat_message
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_user,
)
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def _threads_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/chat/threads/"


def _chat_url(school, enrollment):
    return f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/chat/"


def _messages_url(school, enrollment):
    return f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/chat/messages/"


def _read_url(school, enrollment):
    return f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/chat/read/"


def test_manager_can_view_inbox_thread_and_send_message_notifying_student():
    student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie kursanta")

    manager_user = create_user(
        "manager-chat-inbox@example.com", first_name="Marek", last_name="Kierownik"
    )
    create_membership(
        manager_user,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageStudents": True},
        categories=["B"],
    )

    client = authenticated_client(manager_user)

    threads_response = client.get(_threads_url(school))
    assert threads_response.status_code == 200
    assert len(threads_response.data["threads"]) == 1
    assert threads_response.data["threads"][0]["enrollmentUuid"] == str(enrollment.uuid)
    assert threads_response.data["threads"][0]["awaitingReply"] is True

    chat_response = client.get(_chat_url(school, enrollment))
    assert chat_response.status_code == 200
    assert chat_response.data["messages"][0]["body"] == "Pytanie kursanta"

    send_response = client.post(
        _messages_url(school, enrollment), {"body": "Odpowiedz szkoly"}, format="json"
    )
    assert send_response.status_code == 201
    assert send_response.data["senderRole"] == "staff"
    assert UserNotification.objects.filter(
        user=student, type=UserNotificationType.CHAT_MESSAGE
    ).exists()

    read_response = client.post(_read_url(school, enrollment), {}, format="json")
    assert read_response.status_code == 204
    assert client.get(_threads_url(school)).data["threads"][0]["awaitingReply"] is False


def test_assigned_instructor_sees_only_own_threads():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie kursanta")

    other_student = create_user(
        "other-student-chat@example.com", first_name="Ola", last_name="Inna"
    )
    other_instructor_user = create_user(
        "other-instructor-chat@example.com", first_name="Ela", last_name="Druga"
    )
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_enrollment = create_enrollment(
        user=other_student,
        school=school,
        category="B",
        course_label="Inny kurs",
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor=other_instructor,
        instructor_name="Ela Druga",
        started_at=date(2026, 1, 10),
    )
    send_course_chat_message(
        enrollment=other_enrollment, sender=other_student, body="Pytanie innego kursanta"
    )

    client = authenticated_client(instructor.user)

    threads_response = client.get(_threads_url(school))
    assert threads_response.status_code == 200
    uuids = {t["enrollmentUuid"] for t in threads_response.data["threads"]}
    assert uuids == {str(enrollment.uuid)}

    chat_response = client.get(_chat_url(school, enrollment))
    assert chat_response.status_code == 200

    send_response = client.post(
        _messages_url(school, enrollment), {"body": "Odpowiedz instruktora"}, format="json"
    )
    assert send_response.status_code == 201
    assert send_response.data["senderRole"] == "staff"
    assert CourseChatMessage.objects.filter(enrollment=enrollment, sender=instructor.user).exists()

    other_chat_response = client.get(_chat_url(school, other_enrollment))
    assert other_chat_response.status_code == 404


def test_unassigned_instructor_without_manage_permission_sees_empty_inbox_and_404_thread():
    student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=student, body="Pytanie kursanta")

    bystander_user = create_user(
        "bystander-instructor-chat@example.com", first_name="Kuba", last_name="Boczny"
    )
    create_membership(
        bystander_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    client = authenticated_client(bystander_user)

    threads_response = client.get(_threads_url(school))
    assert threads_response.status_code == 200
    assert threads_response.data["threads"] == []

    chat_response = client.get(_chat_url(school, enrollment))
    assert chat_response.status_code == 404

    send_response = client.post(_messages_url(school, enrollment), {"body": "Halo"}, format="json")
    assert send_response.status_code == 404


def test_membership_without_chat_permissions_gets_403():
    _student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()

    limited_user = create_user(
        "limited-staff-chat@example.com", first_name="Zosia", last_name="Bezuprawnien"
    )
    create_membership(
        limited_user,
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewStudents": True},
        categories=["B"],
    )

    client = authenticated_client(limited_user)

    threads_response = client.get(_threads_url(school))
    assert threads_response.status_code == 403

    chat_response = client.get(_chat_url(school, enrollment))
    assert chat_response.status_code == 403


def test_school_chat_inbox_sorts_by_last_message_desc_and_shows_unread_count():
    student, school, enrollment_a, instructor, *_ = _create_student_booking_fixture()
    enrollment_b = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Weekendowy",
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor=instructor,
        instructor_name="Adam Instruktor",
        started_at=date(2026, 1, 10),
    )

    manager_user = create_user(
        "manager-chat-sort@example.com", first_name="Maria", last_name="Kierowniczka"
    )
    create_membership(
        manager_user,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageStudents": True},
        categories=["B"],
    )

    now = timezone.now()
    msg_a = send_course_chat_message(
        enrollment=enrollment_a, sender=student, body="Kurs A - pytanie"
    )
    CourseChatMessage.objects.filter(pk=msg_a.pk).update(created_at=now - timedelta(hours=1))
    msg_b1 = send_course_chat_message(
        enrollment=enrollment_b, sender=student, body="Kurs B - pytanie 1"
    )
    CourseChatMessage.objects.filter(pk=msg_b1.pk).update(created_at=now)
    msg_b2 = send_course_chat_message(
        enrollment=enrollment_b, sender=student, body="Kurs B - pytanie 2"
    )
    CourseChatMessage.objects.filter(pk=msg_b2.pk).update(created_at=now)

    client = authenticated_client(manager_user)

    response = client.get(_threads_url(school))
    assert response.status_code == 200
    threads = response.data["threads"]
    assert [t["enrollmentUuid"] for t in threads] == [
        str(enrollment_b.uuid),
        str(enrollment_a.uuid),
    ]
    assert threads[0]["unreadCount"] == 2
    assert threads[1]["unreadCount"] == 1


def test_school_chat_says_whether_the_learner_uses_the_account():
    """A learner a school entered and never invited reads none of the messages, so
    the staff thread carries the flag the panel warns with."""
    student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    manager_user = create_user("manager-chat-account@example.com")
    create_membership(
        manager_user,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageStudents": True},
        categories=["B"],
    )
    client = authenticated_client(manager_user)

    assert client.get(_chat_url(school, enrollment)).data["studentAccountActivated"] is True

    student.email_verified_at = None
    student.set_unusable_password()
    student.save(update_fields=["email_verified_at", "password"])

    assert client.get(_chat_url(school, enrollment)).data["studentAccountActivated"] is False
