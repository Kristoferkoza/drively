from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.theory.exceptions import AcceleratedExamAccessRequiredError
from apps.theory.models import ExamAnswer, ExamSession
from apps.theory.services import create_exam_session, finish_exam_session, submit_exam_answer
from tests.helpers.api import authenticated_client
from tests.helpers.theory import grant_theory_access

pytestmark = pytest.mark.django_db

CREATE_URL = "/api/v1/theory/exam-sessions/"
GUEST_CREATE_URL = "/api/v1/theory/public/exam-sessions/"
REFUSAL_CODE = "accelerated_exam_requires_theory_access"


def timings(session):
    return {
        (question.snapshot_scope, question.read_seconds, question.answer_seconds)
        for question in session.session_questions.all()
    }


def test_accelerated_session_drops_the_reading_phase_and_keeps_each_total(user, seeded_questions):
    # Two attempts a day are a paid learner's, and only a paid learner may take the accelerated one.
    grant_theory_access(user)
    normal = create_exam_session(user)
    accelerated = create_exam_session(user, accelerated=True)

    assert timings(normal) == {("basic", 20, 15), ("specialist", 0, 50)}
    assert timings(accelerated) == {("basic", 0, 35), ("specialist", 0, 50)}
    assert accelerated.total_seconds == normal.total_seconds


def test_learner_with_access_starts_an_accelerated_exam(user, seeded_questions):
    grant_theory_access(user)

    response = authenticated_client(user).post(
        CREATE_URL, {"licenseCategory": "B", "accelerated": True}, format="json"
    )

    assert response.status_code == 201
    assert response.data["accelerated"] is True
    assert response.data["currentQuestion"]["readSeconds"] == 0
    assert response.data["currentQuestion"]["answerSeconds"] == 35


def test_free_daily_exam_cannot_be_accelerated(user, seeded_questions):
    client = authenticated_client(user)

    refused = client.post(CREATE_URL, {"licenseCategory": "B", "accelerated": True}, format="json")
    normal = client.post(CREATE_URL, {"licenseCategory": "B"}, format="json")

    assert refused.status_code == 403
    assert refused.data["codes"] == REFUSAL_CODE
    # The refusal did not spend the free attempt.
    assert normal.status_code == 201
    assert normal.data["accelerated"] is False


def test_guest_exam_cannot_be_accelerated(seeded_questions):
    response = APIClient().post(
        GUEST_CREATE_URL, {"licenseCategory": "B", "accelerated": True}, format="json"
    )

    assert response.status_code == 403
    assert response.data["codes"] == REFUSAL_CODE
    assert not ExamSession.objects.exists()


def test_access_summary_says_who_can_use_the_accelerated_mode(user, seeded_questions):
    client = authenticated_client(user)

    before = client.get("/api/v1/payments/access/").data["theory"]
    grant_theory_access(user)
    after = client.get("/api/v1/payments/access/").data["theory"]

    assert before["canUseAcceleratedExam"] is False
    assert after["canUseAcceleratedExam"] is True


def test_resumed_session_keeps_the_mode_after_a_timeout(user, seeded_questions):
    grant_theory_access(user)
    session = create_exam_session(user, accelerated=True)
    session.current_question_started_at = timezone.now() - timedelta(seconds=40)
    session.save(update_fields=("current_question_started_at",))

    response = authenticated_client(user).get(f"{CREATE_URL}{session.id}/")

    assert response.data["currentIndex"] == 1
    assert response.data["accelerated"] is True
    assert response.data["currentQuestion"]["readSeconds"] == 0


def test_history_marks_an_accelerated_attempt(user, seeded_questions):
    grant_theory_access(user)
    finish_exam_session(user=user, session_id=create_exam_session(user).id)
    finish_exam_session(user=user, session_id=create_exam_session(user, accelerated=True).id)

    response = authenticated_client(user).get("/api/v1/theory/exam-attempts/")

    assert sorted(attempt["accelerated"] for attempt in response.data) == [False, True]


def start_current_question(session, *, seconds_ago):
    session.current_question_started_at = timezone.now() - timedelta(seconds=seconds_ago)
    session.save(update_fields=("current_question_started_at",))
    return session.current_question_started_at


def test_the_service_refuses_an_accelerated_exam_without_access(user, seeded_questions):
    with pytest.raises(AcceleratedExamAccessRequiredError):
        create_exam_session(user, accelerated=True)

    assert not ExamSession.objects.filter(user=user).exists()


def test_accelerated_basic_answer_counts_up_to_the_thirty_fifth_second(user, seeded_questions):
    grant_theory_access(user)
    session = create_exam_session(user, accelerated=True)
    first = session.session_questions.all()[0]
    assert first.snapshot_scope == "basic"
    start_current_question(session, seconds_ago=34)

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first.id),
        selected_answer=first.snapshot_correct_answer,
    )

    answer = ExamAnswer.objects.get(session=session, session_question=first)
    assert answer.timed_out is False
    assert answer.awarded_points == first.snapshot_points


def test_accelerated_basic_answer_sent_after_the_deadline_is_a_timeout(user, seeded_questions):
    grant_theory_access(user)
    session = create_exam_session(user, accelerated=True)
    first = session.session_questions.all()[0]
    started_at = start_current_question(session, seconds_ago=35)

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first.id),
        selected_answer=first.snapshot_correct_answer,
    )

    answer = ExamAnswer.objects.get(session=session, session_question=first)
    session.refresh_from_db()
    assert answer.timed_out is True
    assert answer.selected_answer is None
    assert answer.awarded_points == 0
    # The next question's clock starts at the deadline, not when the late answer arrived.
    assert session.current_index == 1
    assert session.current_question_started_at == started_at + timedelta(seconds=35)


def test_accelerated_session_outlives_access_that_expires_during_it(user, seeded_questions):
    entitlement = grant_theory_access(user)
    client = authenticated_client(user)
    created = client.post(
        CREATE_URL, {"licenseCategory": "B", "accelerated": True}, format="json"
    ).data
    entitlement.expires_at = timezone.now() - timedelta(seconds=1)
    entitlement.save(update_fields=("expires_at",))

    answered = client.post(
        f"{CREATE_URL}{created['sessionId']}/answers/",
        {"questionId": created["currentQuestion"]["id"], "selectedAnswer": None},
        format="json",
    )
    summary = client.get("/api/v1/payments/access/").data["theory"]

    # The mode is fixed for the attempt it was chosen for; only a new one asks again.
    assert answered.status_code == 200
    assert answered.data["accelerated"] is True
    assert answered.data["currentIndex"] == 1
    assert answered.data["currentQuestion"]["readSeconds"] == 0
    assert summary["canUseAcceleratedExam"] is False
