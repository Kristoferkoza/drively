from datetime import timedelta

import pytest
from django.utils import timezone

from apps.theory.models import ExamAnswer, ExamSession, TheoryPracticeAnswer
from tests.helpers.api import authenticated_client
from tests.helpers.theory import get_wrong_option_key, grant_theory_access
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

UPLOAD_URL = "/api/v1/theory/exam-sessions/offline/"


def build_payload(questions, *, correct=True, client_session_id="offline-1", **extra):
    started = timezone.now() - timedelta(minutes=20)
    answers = [
        {
            "sourceQuestionId": question.external_id,
            "selectedAnswer": (
                question.correct_answer if correct else get_wrong_option_key(question)
            ),
            "timedOut": False,
            "answeredAt": (started + timedelta(seconds=30 * index)).isoformat(),
        }
        for index, question in enumerate(questions)
    ]
    return {
        "clientSessionId": client_session_id,
        "licenseCategory": "B",
        "startedAt": started.isoformat(),
        "finishedAt": (started + timedelta(minutes=15)).isoformat(),
        "answers": answers,
        **extra,
    }


def test_offline_exam_lands_in_history_scored_from_our_own_questions(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    client = authenticated_client(user)

    response = client.post(UPLOAD_URL, build_payload(questions, correct=True), format="json")

    assert response.status_code == 201
    assert response.data["score"] == sum(question.points for question in questions)
    assert response.data["maxScore"] == sum(question.points for question in questions)
    assert response.data["skippedQuestions"] == 0
    session = ExamSession.objects.get(user=user, client_session_id="offline-1")
    assert session.status == "finished"
    assert ExamAnswer.objects.filter(session=session).count() == len(questions)


def test_a_score_sent_by_the_device_is_ignored(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    client = authenticated_client(user)

    # Every answer is wrong, and the device claims a perfect result anyway.
    payload = build_payload(questions, correct=False, score=999, passed=True)
    response = client.post(UPLOAD_URL, payload, format="json")

    assert response.status_code == 201
    assert response.data["score"] == 0
    assert response.data["passed"] is False


def test_repeating_an_upload_does_not_record_a_second_attempt(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    client = authenticated_client(user)
    payload = build_payload(questions)

    first = client.post(UPLOAD_URL, payload, format="json")
    second = client.post(UPLOAD_URL, payload, format="json")

    assert first.status_code == 201
    # 200 rather than 201: nothing was created, which is exactly what a phone
    # whose queue never got the first response needs to hear.
    assert second.status_code == 200
    assert second.data["sessionId"] == first.data["sessionId"]
    assert ExamSession.objects.filter(user=user).count() == 1


def test_two_devices_of_two_users_may_use_the_same_identifier(user, seeded_questions):
    other_user = create_user(email="other@example.com", password="StrongPass123!")
    grant_theory_access(user)
    grant_theory_access(other_user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    payload = build_payload(questions)

    first = authenticated_client(user).post(UPLOAD_URL, payload, format="json")
    second = authenticated_client(other_user).post(UPLOAD_URL, payload, format="json")

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.data["sessionId"] != second.data["sessionId"]


def test_a_question_withdrawn_since_the_download_is_dropped_and_reported(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    payload = build_payload(questions)
    withdrawn = questions[0]
    withdrawn.is_active = False
    withdrawn.save(update_fields=["is_active"])

    response = authenticated_client(user).post(UPLOAD_URL, payload, format="json")

    assert response.status_code == 201
    assert response.data["skippedQuestions"] == 1
    kept = questions[1:]
    assert response.data["maxScore"] == sum(question.points for question in kept)
    # The threshold is stated as 68 of 74, and it is the ratio that carries the
    # meaning, so a shorter attempt keeps the same demand.
    assert response.data["passScore"] < 68


def test_an_upload_of_only_withdrawn_questions_is_refused(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:2])
    payload = build_payload(questions)
    for question in questions:
        question.is_active = False
        question.save(update_fields=["is_active"])

    response = authenticated_client(user).post(UPLOAD_URL, payload, format="json")

    assert response.status_code == 422
    assert response.data["codes"] == "offline_exam_unknown_questions"
    assert not ExamSession.objects.filter(user=user).exists()


def test_upload_requires_paid_theory_access(user, seeded_questions):
    questions = list(seeded_questions.prefetch_related("options")[:2])

    response = authenticated_client(user).post(UPLOAD_URL, build_payload(questions), format="json")

    assert response.status_code == 403
    assert not ExamSession.objects.filter(user=user).exists()


def test_uploaded_attempt_shows_up_in_exam_history(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])
    client = authenticated_client(user)
    client.post(UPLOAD_URL, build_payload(questions), format="json")

    history = client.get("/api/v1/theory/exam-attempts/?license_category=B")

    assert history.status_code == 200
    assert len(history.data) == 1
    assert history.data[0]["status"] == "finished"


def test_a_clock_ahead_of_ours_cannot_date_an_attempt_into_the_future(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:2])
    ahead = timezone.now() + timedelta(days=3)
    payload = build_payload(questions)
    payload["startedAt"] = ahead.isoformat()
    payload["finishedAt"] = (ahead + timedelta(minutes=10)).isoformat()

    response = authenticated_client(user).post(UPLOAD_URL, payload, format="json")

    assert response.status_code == 201
    session = ExamSession.objects.get(user=user)
    assert session.started_at <= timezone.now()
    assert session.finished_at <= timezone.now()


def test_replaying_a_practice_answer_records_it_once(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    client = authenticated_client(user)
    body = {
        "selectedAnswer": question.correct_answer,
        "licenseCategory": "B",
        "clientAnswerId": "offline-answer-1",
    }

    first = client.post(
        f"/api/v1/theory/quick-review/{question.external_id}/answer/", body, format="json"
    )
    second = client.post(
        f"/api/v1/theory/quick-review/{question.external_id}/answer/", body, format="json"
    )

    assert first.status_code == 201
    assert second.status_code == 201
    assert second.data["answeredAt"] == first.data["answeredAt"]
    assert TheoryPracticeAnswer.objects.filter(user=user, question=question).count() == 1


def test_a_replayed_answer_keeps_the_time_it_was_given(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    client = authenticated_client(user)
    given_offline = timezone.now() - timedelta(hours=6)

    # Wrong offline, right online an hour later, and only then does the queue
    # empty. Without the timestamp the replay would land last and the question
    # would go back to being a mistake it no longer is.
    client.post(
        f"/api/v1/theory/quick-review/{question.external_id}/answer/",
        {"selectedAnswer": question.correct_answer, "licenseCategory": "B"},
        format="json",
    )
    client.post(
        f"/api/v1/theory/quick-review/{question.external_id}/answer/",
        {
            "selectedAnswer": get_wrong_option_key(question),
            "licenseCategory": "B",
            "clientAnswerId": "offline-answer-2",
            "answeredAt": given_offline.isoformat(),
        },
        format="json",
    )

    mistakes = client.get("/api/v1/theory/mistakes/?license_category=B")

    assert mistakes.status_code == 200
    assert question.external_id not in [item["sourceQuestionId"] for item in mistakes.data]


def test_the_same_question_answered_twice_counts_once(user, seeded_questions):
    """An exam asks each question once, so a repeat is a malformed upload."""
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:2])
    payload = build_payload(questions)
    payload["answers"].append(payload["answers"][0])

    response = authenticated_client(user).post(UPLOAD_URL, payload, format="json")

    assert response.status_code == 201
    assert response.data["totalAnswers"] == 2
    assert response.data["score"] == sum(question.points for question in questions)


def test_offline_exam_keeps_its_accelerated_mode(user, seeded_questions):
    grant_theory_access(user)
    questions = list(seeded_questions.prefetch_related("options")[:4])

    response = authenticated_client(user).post(
        UPLOAD_URL, build_payload(questions, accelerated=True), format="json"
    )

    assert response.status_code == 201
    assert response.data["accelerated"] is True
    session = ExamSession.objects.get(user=user, client_session_id="offline-1")
    assert {question.read_seconds for question in session.session_questions.all()} == {0}
