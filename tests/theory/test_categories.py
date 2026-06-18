import pytest
from rest_framework.test import APIClient

from apps.theory.constants import THEORY_CATEGORY_CONFIG
from apps.theory.models import TheoryPracticeAnswer
from apps.theory.services import (
    get_theory_categories,
)
from tests.helpers.theory import get_wrong_option_key, grant_theory_access

pytestmark = pytest.mark.django_db


def test_theory_categories_endpoint_returns_backend_categories(user, seeded_questions):
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/")

    assert response.status_code == 200
    assert [category["id"] for category in response.data] == [
        category["id"] for category in THEORY_CATEGORY_CONFIG
    ]
    assert [category["slug"] for category in response.data] == [
        category["slug"] for category in THEORY_CATEGORY_CONFIG
    ]
    assert sum(category["totalQuestions"] for category in response.data) == len(seeded_questions)
    assert all(category["category"] == "B" for category in response.data)


def test_theory_categories_count_completed_questions(user, seeded_questions):
    question = seeded_questions.filter(category="road-rules").first()
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
    )

    categories = get_theory_categories(user)
    road_rules = next(category for category in categories if category["id"] == "road-rules")

    assert road_rules["completedQuestions"] == 1


def test_theory_categories_do_not_count_latest_wrong_answer_as_completed(user, seeded_questions):
    question = seeded_questions.filter(category="road-rules").prefetch_related("options").first()
    assert question is not None
    wrong_answer = get_wrong_option_key(question)
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
    )
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=wrong_answer,
        is_correct=False,
    )

    categories = get_theory_categories(user)
    road_rules = next(category for category in categories if category["id"] == "road-rules")

    assert road_rules["completedQuestions"] == 0


def test_theory_category_questions_endpoint_filters_by_category(user, seeded_questions):
    grant_theory_access(user)
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/road-rules/questions/")

    assert response.status_code == 200
    assert response.data
    assert {question["category"] for question in response.data} == {"road-rules"}
    assert "correctAnswer" not in response.data[0]


def test_theory_category_questions_endpoint_returns_only_uncompleted_questions(
    user, seeded_questions
):
    grant_theory_access(user)
    question = seeded_questions.filter(category="road-rules").first()
    assert question is not None
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/road-rules/questions/")

    assert response.status_code == 200
    source_question_ids = {item["sourceQuestionId"] for item in response.data}
    assert question.external_id not in source_question_ids


def test_theory_category_questions_endpoint_returns_404_for_unknown_category(user):
    grant_theory_access(user)
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/unknown/questions/")

    assert response.status_code == 404


def test_category_quiz_answer_is_saved_as_practice_answer(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.filter(category="road-rules").prefetch_related("options").first()
    assert question is not None

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        f"/api/v1/theory/categories/road-rules/questions/{question.external_id}/answer/",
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


def test_category_quiz_answer_returns_404_for_question_from_other_category(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.filter(category="driving-technique").first()
    assert question is not None

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        f"/api/v1/theory/categories/road-rules/questions/{question.external_id}/answer/",
        {"selectedAnswer": question.correct_answer},
        format="json",
    )

    assert response.status_code == 404
