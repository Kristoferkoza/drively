import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
)
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_lesson_fixture, create_user

pytestmark = pytest.mark.django_db


def _card_list_url(enrollment):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/lesson-cards/"


def _student_signature_url(enrollment, lesson):
    return f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/signature/"


def _staff_signature_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}"
        "/documentation/sign/student/"
    )


def _instructor_signature_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}"
        "/documentation/sign/instructor/"
    )


def _complete_signable_lesson(lesson, instructor, instructor_user):
    instructor.instructor_record_number = "INS/1234/WA"
    instructor.save(update_fields=["instructor_record_number", "updated_at"])
    lesson.vehicle.registration_number = "KR 12345"
    lesson.vehicle.save(update_fields=["registration_number"])
    lesson.status = "COMPLETED"
    lesson.completed_by = instructor_user
    lesson.completed_at = lesson.ends_at
    lesson.save(update_fields=["status", "completed_by", "completed_at", "updated_at"])
    return ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor_user)


def _sign_as_instructor(school, lesson, instructor_user):
    response = authenticated_client(instructor_user).post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )
    assert response.status_code == 200


def test_student_signs_own_lesson_card_in_their_own_session():
    student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    _sign_as_instructor(school, lesson, instructor_user)

    client = authenticated_client(student)
    listed = client.get(_card_list_url(enrollment))

    assert listed.status_code == 200
    assert [card["lessonUuid"] for card in listed.data] == [str(lesson.uuid)]

    signed = client.post(_student_signature_url(enrollment, lesson), {}, format="json")

    assert signed.status_code == 200
    assert signed.data["studentSignedAt"] is not None
    assert signed.data["studentSignatureMethod"] == "SESSION_CONFIRMATION"

    lesson.official_entry.refresh_from_db()
    assert lesson.official_entry.status == "SIGNED"

    event = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.STUDENT_SIGNATURE_CONFIRMED,
    )
    assert event.actor_id == student.pk
    assert event.membership_id is None
    assert event.metadata["signedByStudent"] is True


def test_signed_card_leaves_the_list_and_cannot_be_signed_twice():
    student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    _sign_as_instructor(school, lesson, instructor_user)

    client = authenticated_client(student)
    assert client.post(_student_signature_url(enrollment, lesson), {}, format="json").status_code

    again = client.post(_student_signature_url(enrollment, lesson), {}, format="json")

    assert again.status_code == 400
    assert client.get(_card_list_url(enrollment)).data == []


def test_card_waiting_for_the_instructor_is_not_offered_to_the_student():
    student, instructor_user, _school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)

    listed = authenticated_client(student).get(_card_list_url(enrollment))

    assert listed.status_code == 200
    assert listed.data == []


def test_another_learner_cannot_reach_the_card():
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    _sign_as_instructor(school, lesson, instructor_user)

    intruder = create_user("lesson-card-intruder@example.com")
    client = authenticated_client(intruder)

    assert client.get(_card_list_url(enrollment)).status_code == 404
    assert (
        client.post(_student_signature_url(enrollment, lesson), {}, format="json").status_code
        == 404
    )


def test_both_learner_routes_require_authentication():
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    _sign_as_instructor(school, lesson, instructor_user)

    client = APIClient()

    assert client.get(_card_list_url(enrollment)).status_code == 401
    assert (
        client.post(_student_signature_url(enrollment, lesson), {}, format="json").status_code
        == 401
    )


def test_staff_cannot_record_a_session_confirmation_for_the_learner():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    _sign_as_instructor(school, lesson, instructor_user)

    client = authenticated_client(instructor_user)
    refused = client.post(
        _staff_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )

    assert refused.status_code == 400

    lesson.official_entry.refresh_from_db()
    assert lesson.official_entry.student_signed_at is None

    accepted = client.post(
        _staff_signature_url(school, lesson),
        {"signatureMethod": "paper"},
        format="json",
    )

    assert accepted.status_code == 200
    assert accepted.data["officialEntry"]["studentSignatureMethod"] == "PAPER"


def _documentation_url(school, lesson):
    return f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/documentation/"


def test_learner_cannot_sign_a_card_before_the_instructor():
    student, instructor_user, _school, enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)

    refused = authenticated_client(student).post(
        _student_signature_url(enrollment, lesson), {}, format="json"
    )

    assert refused.status_code == 400
    assert refused.data["codes"] == ["instructor_signature_required"]
    lesson.official_entry.refresh_from_db()
    assert lesson.official_entry.student_signed_at is None


def test_school_cannot_record_a_paper_signature_before_the_instructor():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)

    refused = authenticated_client(instructor_user).post(
        _staff_signature_url(school, lesson), {"signatureMethod": "paper"}, format="json"
    )

    assert refused.status_code == 400
    assert refused.data["codes"] == ["instructor_signature_required"]
    lesson.official_entry.refresh_from_db()
    assert lesson.official_entry.student_signed_at is None


def test_entry_says_when_it_is_the_learners_turn_to_sign():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _complete_signable_lesson(lesson, instructor, instructor_user)
    client = authenticated_client(instructor_user)

    def learners_turn():
        entry = client.get(_documentation_url(school, lesson)).data["officialEntry"]
        return entry["canConfirmStudentSignature"]

    assert learners_turn() is False
    _sign_as_instructor(school, lesson, instructor_user)
    assert learners_turn() is True
    client.post(_staff_signature_url(school, lesson), {"signatureMethod": "paper"}, format="json")
    assert learners_turn() is False
