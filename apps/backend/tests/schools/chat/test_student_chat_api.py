import pytest
from django.utils import timezone

from apps.schools.models import CourseChatMessage, CourseClosureReason, CourseEnrollmentStatus
from apps.schools.services.course_chat import send_course_chat_message
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


def _chat_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/"


def _messages_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/"


def _read_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/read/"


def _detail_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/"


def test_student_can_send_message_and_it_persists_in_db():
    student, _school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    client = authenticated_client(student)

    response = client.post(_messages_url(enrollment), {"body": "Dzien dobry"}, format="json")

    assert response.status_code == 201
    assert response.data["body"] == "Dzien dobry"
    assert response.data["senderRole"] == "student"
    assert response.data["isOwn"] is True
    message = CourseChatMessage.objects.get(enrollment=enrollment)
    assert message.body == "Dzien dobry"
    assert message.sender == student


def test_student_can_read_chat_payload():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Odpowiedz szkoly")
    client = authenticated_client(student)

    response = client.get(_chat_url(enrollment))

    assert response.status_code == 200
    assert response.data["unreadCount"] == 1
    assert len(response.data["messages"]) == 1
    assert response.data["messages"][0]["body"] == "Odpowiedz szkoly"
    assert response.data["messages"][0]["senderRole"] == "staff"
    assert response.data["canSend"] is True
    # Staff only: the learner is not told about their own account here.
    assert "studentAccountActivated" not in response.data


def test_student_can_mark_chat_read():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Odpowiedz szkoly")
    client = authenticated_client(student)

    response = client.post(_read_url(enrollment), {}, format="json")

    assert response.status_code == 204
    unread_response = client.get(_chat_url(enrollment))
    assert unread_response.data["unreadCount"] == 0


def test_send_empty_body_returns_400():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    client = authenticated_client(student)

    response = client.post(_messages_url(enrollment), {"body": ""}, format="json")

    assert response.status_code == 400
    assert not CourseChatMessage.objects.filter(enrollment=enrollment).exists()


def test_stranger_cannot_access_someone_elses_course_chat():
    _student, _school, enrollment, *_ = _create_student_booking_fixture()
    stranger = create_user("obcy-kursant-chat@example.com")
    stranger_client = authenticated_client(stranger)

    get_response = stranger_client.get(_chat_url(enrollment))
    post_response = stranger_client.post(_messages_url(enrollment), {"body": "Halo"}, format="json")

    assert get_response.status_code == 404
    assert post_response.status_code == 404


def test_inactive_course_blocks_send_but_allows_read():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.save(update_fields=["status"])
    client = authenticated_client(student)

    post_response = client.post(_messages_url(enrollment), {"body": "Halo"}, format="json")
    get_response = client.get(_chat_url(enrollment))

    assert post_response.status_code == 400
    assert get_response.status_code == 200
    assert get_response.data["canSend"] is False


def test_a_course_closed_as_completed_keeps_the_thread_open_for_both_sides():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.closure_reason = CourseClosureReason.COMPLETED
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["status", "closure_reason", "closed_at"])
    client = authenticated_client(student)

    post_response = client.post(
        _messages_url(enrollment), {"body": "Pytanie o kategorię A"}, format="json"
    )
    get_response = client.get(_chat_url(enrollment))
    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Zapraszamy")

    assert post_response.status_code == 201
    assert get_response.data["canSend"] is True
    assert CourseChatMessage.objects.filter(enrollment=enrollment).count() == 2


def test_a_course_closed_as_interrupted_stays_read_only():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.closure_reason = CourseClosureReason.INTERRUPTED
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["status", "closure_reason", "closed_at"])

    post_response = authenticated_client(student).post(
        _messages_url(enrollment), {"body": "Halo"}, format="json"
    )

    assert post_response.status_code == 400


def test_chat_unread_count_in_course_detail_rises_after_staff_message_and_resets_on_read():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    client = authenticated_client(student)

    baseline = client.get(_detail_url(enrollment))
    assert baseline.data["chatUnreadCount"] == 0

    send_course_chat_message(enrollment=enrollment, sender=instructor.user, body="Wiadomosc szkoly")

    after_message = client.get(_detail_url(enrollment))
    assert after_message.data["chatUnreadCount"] == 1

    client.post(_read_url(enrollment), {}, format="json")

    after_read = client.get(_detail_url(enrollment))
    assert after_read.data["chatUnreadCount"] == 0


@pytest.mark.parametrize(
    ("status", "closure_reason", "can_send"),
    [
        (CourseEnrollmentStatus.ACTIVE, "", True),
        (CourseEnrollmentStatus.INACTIVE, CourseClosureReason.COMPLETED, True),
        (CourseEnrollmentStatus.INACTIVE, CourseClosureReason.INTERRUPTED, False),
    ],
    ids=["active", "closed-completed", "closed-interrupted"],
)
def test_course_detail_says_whether_the_learner_can_write_in_the_thread(
    status, closure_reason, can_send
):
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    enrollment.status = status
    enrollment.closure_reason = closure_reason
    enrollment.save(update_fields=["status", "closure_reason"])

    response = authenticated_client(student).get(_detail_url(enrollment))

    assert response.data["chatCanSend"] is can_send
