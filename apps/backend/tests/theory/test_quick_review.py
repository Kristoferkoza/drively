import pytest
from rest_framework.test import APIClient

from apps.theory.models import TheoryPracticeAnswer
from tests.helpers.theory import get_wrong_option_key, grant_theory_access

pytestmark = pytest.mark.django_db


def test_quick_review_endpoint_returns_five_questions_without_answers(user, seeded_questions):
    grant_theory_access(user)
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/quick-review/")

    assert response.status_code == 200
    assert len(response.data) == 5
    assert all("sourceQuestionId" in question for question in response.data)
    assert all("correctAnswer" not in question for question in response.data)


def test_quick_review_randomizes_mistakes_and_unanswered_pool(user, seeded_questions, monkeypatch):
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    assert question is not None
    wrong_answer = get_wrong_option_key(question)
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=wrong_answer,
        is_correct=False,
    )

    def move_first_item_to_end(items):
        items.append(items.pop(0))

    monkeypatch.setattr("apps.theory.services.progress.random.shuffle", move_first_item_to_end)

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/quick-review/")

    assert response.status_code == 200
    assert response.data[0]["sourceQuestionId"] != question.external_id


def test_quick_review_answer_is_saved_as_practice_answer(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    assert question is not None

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        f"/api/v1/theory/quick-review/{question.external_id}/answer/",
        {"selectedAnswer": question.correct_answer},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["sourceQuestionId"] == question.external_id
    assert response.data["selectedAnswer"] == question.correct_answer
    assert response.data["isCorrect"] is True
    assert response.data["resolved"] is True
    assert response.data["correctAnswer"] == question.correct_answer
    assert TheoryPracticeAnswer.objects.filter(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
    ).exists()
