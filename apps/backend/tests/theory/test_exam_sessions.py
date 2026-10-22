from datetime import timedelta

import pytest
from django.conf import settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.theory.constants import MAX_SCORE, PASS_SCORE, TOTAL_QUESTIONS
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionAccessMode,
    ExamSessionStatus,
    QuestionOptionTranslation,
    QuestionTranslation,
    TranslationLanguage,
)
from apps.theory.services import (
    create_exam_session,
    finish_exam_session,
    get_session_for_user,
    serialize_session_payload,
    submit_exam_answer,
    sync_exam_session,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_create_exam_session_uses_exam_blueprint(user, seeded_questions):
    session = create_exam_session(user)

    assert session.total_questions == TOTAL_QUESTIONS
    assert session.max_score == MAX_SCORE
    assert session.pass_score == PASS_SCORE
    assert session.session_questions.count() == TOTAL_QUESTIONS


def test_in_progress_payload_does_not_expose_correct_answer_or_correctness(user, seeded_questions):
    session = create_exam_session(user)
    payload = serialize_session_payload(session)

    assert payload["status"] == ExamSessionStatus.IN_PROGRESS
    assert "correctAnswer" not in payload["currentQuestion"]
    assert payload["result"] is None
    assert payload["reviewQuestions"] is None


def test_submit_answer_scores_on_server_but_hides_correctness_while_in_progress(
    user, seeded_questions
):
    session = create_exam_session(user)
    current_question = session.session_questions.all()[0]

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(current_question.id),
        selected_answer=current_question.snapshot_correct_answer,
    )
    session = get_session_for_user(user=user, session_id=session.id)
    payload = serialize_session_payload(session)

    answer = payload["answers"][0]
    assert answer["selectedAnswer"] == current_question.snapshot_correct_answer
    assert "isCorrect" not in answer
    assert "awardedPoints" not in answer

    db_answer = ExamAnswer.objects.get(session=session, session_question=current_question)
    assert db_answer.is_correct is True
    assert db_answer.awarded_points == current_question.snapshot_points


def test_finished_payload_exposes_review_and_result(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=first_question.snapshot_correct_answer,
    )
    finish_exam_session(user=user, session_id=session.id)
    session = get_session_for_user(user=user, session_id=session.id)
    payload = serialize_session_payload(session)

    assert payload["status"] == ExamSessionStatus.FINISHED
    assert payload["result"]["score"] >= first_question.snapshot_points
    assert payload["reviewQuestions"]
    assert "correctAnswer" in payload["reviewQuestions"][0]
    assert "isCorrect" in payload["answers"][0]
    assert "awardedPoints" in payload["answers"][0]


def test_question_timeout_adds_timed_out_answer(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    session.current_question_started_at = timezone.now() - timedelta(seconds=120)
    session.save(update_fields=("current_question_started_at", "updated_at"))

    sync_exam_session(user=user, session_id=session.id)
    payload = serialize_session_payload(get_session_for_user(user=user, session_id=session.id))

    assert payload["currentIndex"] >= 1
    assert payload["answers"][0]["timedOut"] is True
    timed_out_answer = ExamAnswer.objects.get(session=session, session_question=first_question)
    assert timed_out_answer.timed_out is True
    assert timed_out_answer.selected_answer is None
    assert timed_out_answer.awarded_points == 0


def test_reading_a_session_past_its_deadline_writes_nothing(user, seeded_questions):
    session = create_exam_session(user)
    long_ago = timezone.now() - timedelta(seconds=session.total_seconds + 60)
    ExamSession.objects.filter(pk=session.pk).update(
        started_at=long_ago, current_question_started_at=long_ago
    )

    payload = serialize_session_payload(get_session_for_user(user=user, session_id=session.id))

    assert payload["status"] == ExamSessionStatus.IN_PROGRESS
    assert not ExamAnswer.objects.filter(session=session).exists()
    assert ExamSession.objects.get(pk=session.pk).status == ExamSessionStatus.IN_PROGRESS


def test_detail_lists_the_timeouts_its_read_records(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    session.current_question_started_at = timezone.now() - timedelta(seconds=120)
    session.save(update_fields=("current_question_started_at", "updated_at"))

    response = authenticated_client(user).get(f"/api/v1/theory/exam-sessions/{session.id}/")

    assert response.status_code == 200
    assert response.data["currentIndex"] >= 1
    assert response.data["answers"][0]["questionId"] == str(first_question.id)
    assert response.data["answers"][0]["timedOut"] is True


def test_an_answer_after_the_exam_deadline_times_out_only_the_question_shown(
    user, seeded_questions
):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    now = timezone.now()
    # The question still has time of its own, the exam ran out ten seconds ago.
    ExamSession.objects.filter(pk=session.pk).update(
        started_at=now - timedelta(seconds=session.total_seconds + 10),
        current_question_started_at=now - timedelta(seconds=20),
    )

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=first_question.snapshot_correct_answer,
    )

    session.refresh_from_db()
    assert session.status == ExamSessionStatus.EXPIRED
    assert session.current_index == 1
    assert list(ExamAnswer.objects.filter(session=session).values_list("timed_out", flat=True)) == [
        True
    ]


def test_exam_attempt_list_returns_compact_history(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=first_question.snapshot_correct_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    client = authenticated_client(user)

    response = client.get("/api/v1/theory/exam-attempts/")

    assert response.status_code == 200
    assert len(response.data) == 1

    attempt = response.data[0]
    assert attempt["sessionId"] == str(session.id)
    assert attempt["status"] == ExamSessionStatus.FINISHED
    assert attempt["score"] == first_question.snapshot_points
    assert attempt["maxScore"] == MAX_SCORE
    assert attempt["passScore"] == PASS_SCORE
    assert attempt["passed"] is False
    assert attempt["correctAnswers"] == 1
    assert attempt["totalAnswers"] == TOTAL_QUESTIONS
    assert attempt["startedAt"]
    assert attempt["finishedAt"]
    assert isinstance(attempt["durationSeconds"], int)
    assert "reviewQuestions" not in attempt
    assert "answers" not in attempt


def test_create_exam_session_localizes_snapshots_and_stores_language(user, seeded_questions):
    for question in seeded_questions:
        QuestionTranslation.objects.create(
            question=question, language=TranslationLanguage.EN, text=f"EN {question.external_id}"
        )
        for option in question.options.all():
            QuestionOptionTranslation.objects.create(
                option=option, language=TranslationLanguage.EN, label=f"EN {option.key}"
            )

    session = create_exam_session(user, language="en")

    stored = ExamSession.objects.get(id=session.id)
    assert stored.language == "en"
    first = stored.session_questions.order_by("order").first()
    assert first.snapshot_text.startswith("EN ")
    assert all(option["label"].startswith("EN ") for option in first.snapshot_options)


def test_create_exam_session_defaults_to_pl_language(user, seeded_questions):
    session = create_exam_session(user)

    stored = ExamSession.objects.get(id=session.id)
    assert stored.language == "pl"


def test_exam_attempt_list_hides_other_users_attempts(user, seeded_questions):
    other_user = create_user(
        email="other@example.com",
        password="StrongPass123!",
    )
    finish_exam_session(user=other_user, session_id=create_exam_session(other_user).id)

    client = authenticated_client(user)

    response = client.get("/api/v1/theory/exam-attempts/")

    assert response.status_code == 200
    assert response.data == []


def test_claim_guest_exam_session_assigns_attempt_to_authenticated_user(user, seeded_questions):
    client = APIClient()
    response = client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )

    assert response.status_code == 201
    session = ExamSession.objects.get(id=response.data["sessionId"])
    assert session.user is None

    # The same client must keep its guest cookie, so it signs in in place.
    client.force_authenticate(user=user)
    response = client.post("/api/v1/theory/public/exam-sessions/claim/")

    assert response.status_code == 200
    assert response.data == {"claimedCount": 1}

    session.refresh_from_db()
    assert session.user == user


def test_claimed_guest_exam_still_uses_guest_daily_limit(user, seeded_questions):
    client = APIClient()
    response = client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )
    assert response.status_code == 201
    guest_cookie = client.cookies[settings.THEORY_GUEST_EXAM_COOKIE_NAME].value

    # The same client must keep its guest cookie, so it signs in in place.
    client.force_authenticate(user=user)
    response = client.post("/api/v1/theory/public/exam-sessions/claim/")
    assert response.status_code == 200

    anonymous_client = APIClient()
    anonymous_client.cookies[settings.THEORY_GUEST_EXAM_COOKIE_NAME] = guest_cookie
    response = anonymous_client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )

    assert response.status_code == 403
    assert response.data["codes"] == "free_exam_limit_reached"


def test_guest_exam_flow_allows_create_answer_finish_with_cookie(seeded_questions):
    client = APIClient()
    create_response = client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )

    assert create_response.status_code == 201
    assert settings.THEORY_GUEST_EXAM_COOKIE_NAME in client.cookies

    session_id = create_response.data["sessionId"]
    session = ExamSession.objects.get(id=session_id)
    assert session.user is None
    assert session.access_mode == ExamSessionAccessMode.GUEST_FREE
    assert session.guest_key_hash

    detail_response = client.get(f"/api/v1/theory/public/exam-sessions/{session_id}/")
    assert detail_response.status_code == 200
    assert detail_response.data["sessionId"] == session_id
    assert detail_response.data["currentQuestion"] is not None
    assert "correctAnswer" not in detail_response.data["currentQuestion"]

    current_question = detail_response.data["currentQuestion"]
    selected_answer = current_question["options"][0]["key"]
    answer_response = client.post(
        f"/api/v1/theory/public/exam-sessions/{session_id}/answers/",
        {
            "questionId": current_question["id"],
            "selectedAnswer": selected_answer,
        },
        format="json",
    )
    assert answer_response.status_code == 200
    assert answer_response.data["currentIndex"] == 1
    assert answer_response.data["reviewQuestions"] is None

    finish_response = client.post(
        f"/api/v1/theory/public/exam-sessions/{session_id}/finish/",
    )
    assert finish_response.status_code == 200
    assert finish_response.data["status"] == ExamSessionStatus.FINISHED
    assert finish_response.data["result"] is not None
    assert finish_response.data["reviewQuestions"]
    assert "correctAnswer" in finish_response.data["reviewQuestions"][0]


def test_guest_detail_lists_the_timeouts_its_read_records(seeded_questions):
    client = APIClient()
    session_id = client.post(
        "/api/v1/theory/public/exam-sessions/", {"licenseCategory": "B"}, format="json"
    ).data["sessionId"]
    ExamSession.objects.filter(pk=session_id).update(
        current_question_started_at=timezone.now() - timedelta(seconds=120)
    )

    response = client.get(f"/api/v1/theory/public/exam-sessions/{session_id}/")

    assert response.status_code == 200
    assert response.data["currentIndex"] >= 1
    assert response.data["answers"][0]["timedOut"] is True


def test_guest_exam_session_cannot_be_read_with_different_cookie(seeded_questions):
    owner = APIClient()
    create_response = owner.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )
    assert create_response.status_code == 201

    stranger = APIClient()
    stranger.cookies[settings.THEORY_GUEST_EXAM_COOKIE_NAME] = "different-guest-token"
    detail_response = stranger.get(
        f"/api/v1/theory/public/exam-sessions/{create_response.data['sessionId']}/"
    )

    assert detail_response.status_code == 404


def test_guest_exam_session_requires_cookie_after_creation(seeded_questions):
    client = APIClient()
    create_response = client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )
    assert create_response.status_code == 201

    client.cookies.clear()
    detail_response = client.get(
        f"/api/v1/theory/public/exam-sessions/{create_response.data['sessionId']}/"
    )

    assert detail_response.status_code == 404


def test_guest_answer_refusals_carry_their_status_and_code(seeded_questions):
    client = APIClient()
    create_response = client.post(
        "/api/v1/theory/public/exam-sessions/",
        {"licenseCategory": "B"},
        format="json",
    )
    session_id = create_response.data["sessionId"]
    current_question = create_response.data["currentQuestion"]
    answers_url = f"/api/v1/theory/public/exam-sessions/{session_id}/answers/"

    stale = client.post(
        answers_url,
        {"questionId": "00000000-0000-0000-0000-000000000000", "selectedAnswer": None},
        format="json",
    )
    assert stale.status_code == 409
    assert stale.data == {"detail": "To pytanie nie jest już aktualne.", "codes": "stale_question"}

    allowed = {option["key"] for option in current_question["options"]}
    outside = next(key for key in ("YES", "NO", "A", "B", "C") if key not in allowed)
    invalid = client.post(
        answers_url,
        {"questionId": current_question["id"], "selectedAnswer": outside},
        format="json",
    )
    assert invalid.status_code == 400
    assert invalid.data == {
        "detail": "Wybrana odpowiedź nie pasuje do pytania.",
        "codes": "invalid_answer",
    }
