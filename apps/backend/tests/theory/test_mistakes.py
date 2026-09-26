import pytest

from apps.theory.models import TheoryPracticeAnswer
from apps.theory.services import (
    answer_evaluation,
    create_exam_session,
    finish_exam_session,
    submit_exam_answer,
)
from tests.helpers.api import authenticated_client
from tests.helpers.theory import get_wrong_snapshot_option_key, grant_theory_access
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_theory_mistakes_endpoint_returns_quiz_questions_without_answers(user, seeded_questions):
    grant_theory_access(user)
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    wrong_answer = get_wrong_snapshot_option_key(first_question)

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=wrong_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    client = authenticated_client(user)

    response = client.get("/api/v1/theory/mistakes/")

    assert response.status_code == 200
    assert response.data

    source_question_ids = {item["sourceQuestionId"] for item in response.data}
    assert first_question.snapshot_external_id in source_question_ids

    first_mistake = next(
        item
        for item in response.data
        if item["sourceQuestionId"] == first_question.snapshot_external_id
    )
    assert first_mistake["id"] == first_question.question_id
    assert first_mistake["lastAnsweredAt"]
    assert "selectedAnswer" not in first_mistake
    assert "correctAnswer" not in first_mistake
    assert "sessionId" not in first_mistake


def test_correct_mistake_quiz_answer_removes_question_from_active_mistakes(user, seeded_questions):
    grant_theory_access(user)
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    wrong_answer = get_wrong_snapshot_option_key(first_question)

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=wrong_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/theory/mistakes/{first_question.snapshot_external_id}/answer/",
        {"selectedAnswer": first_question.snapshot_correct_answer},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["isCorrect"] is True
    assert response.data["resolved"] is True
    assert response.data["correctAnswer"] == first_question.snapshot_correct_answer
    assert TheoryPracticeAnswer.objects.filter(
        user=user,
        question=first_question.question,
        is_correct=True,
    ).exists()

    mistakes_response = client.get("/api/v1/theory/mistakes/")
    source_question_ids = {item["sourceQuestionId"] for item in mistakes_response.data}
    assert first_question.snapshot_external_id not in source_question_ids


def test_theory_mistakes_endpoint_hides_other_users_mistakes(user, seeded_questions):
    grant_theory_access(user)
    other_user = create_user(
        email="other-mistakes@example.com",
        password="StrongPass123!",
    )
    finish_exam_session(user=other_user, session_id=create_exam_session(other_user).id)

    client = authenticated_client(user)

    response = client.get("/api/v1/theory/mistakes/")

    assert response.status_code == 200
    assert response.data == []


def test_a_trimmed_mistakes_quiz_can_tell_its_full_size(user, seeded_questions, monkeypatch):
    """The quiz serves the newest MISTAKES_QUIZ_LIMIT mistakes and the summary
    counts all of them, which is what lets the page say "2 z 3"."""
    monkeypatch.setattr(answer_evaluation, "MISTAKES_QUIZ_LIMIT", 2)
    grant_theory_access(user)
    session = create_exam_session(user)
    for question in session.session_questions.all()[:3]:
        submit_exam_answer(
            user=user,
            session_id=session.id,
            question_id=str(question.id),
            selected_answer=get_wrong_snapshot_option_key(question),
        )
    finish_exam_session(user=user, session_id=session.id)
    client = authenticated_client(user)

    quiz = client.get("/api/v1/theory/mistakes/")
    summary = client.get("/api/v1/theory/summary/")

    assert len(quiz.data) == 2
    assert summary.data["mistakesCount"] > len(quiz.data)
