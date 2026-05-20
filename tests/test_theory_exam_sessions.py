from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.theory.constants import MAX_SCORE, PASS_SCORE, TOTAL_QUESTIONS
from apps.theory.models import ExamAnswer, ExamSessionStatus, TheoryPracticeAnswer
from apps.theory.services import (
    create_exam_session,
    finish_exam_session,
    get_session_for_user,
    get_theory_categories,
    get_theory_summary,
    serialize_session_payload,
    submit_exam_answer,
)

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


def test_submit_answer_scores_on_server_but_hides_correctness_while_in_progress(user, seeded_questions):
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

    payload = serialize_session_payload(session)

    assert payload["currentIndex"] >= 1
    timed_out_answer = ExamAnswer.objects.get(session=session, session_question=first_question)
    assert timed_out_answer.timed_out is True
    assert timed_out_answer.selected_answer is None
    assert timed_out_answer.awarded_points == 0


def test_theory_categories_endpoint_returns_backend_categories(user, seeded_questions):
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/")

    assert response.status_code == 200
    assert [category["id"] for category in response.data] == [
        "road-rules",
        "driving-technique",
        "vehicle-maintenance",
        "accident-and-first-aid",
    ]
    assert [category["slug"] for category in response.data] == [
        "przepisy-ruchu-drogowego",
        "technika-kierowania-pojazdem",
        "budowa-pojazdu-i-obsluga-techniczna",
        "wypadek-i-pierwsza-pomoc",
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
    wrong_answer = next(
        option.key
        for option in question.options.all()
        if option.key != question.correct_answer
    )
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
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/road-rules/questions/")

    assert response.status_code == 200
    assert response.data
    assert {question["category"] for question in response.data} == {"road-rules"}
    assert "correctAnswer" not in response.data[0]


def test_theory_category_questions_endpoint_returns_only_uncompleted_questions(user, seeded_questions):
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
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/categories/unknown/questions/")

    assert response.status_code == 404


def test_theory_summary_is_empty_before_practice(user, seeded_questions):
    summary = get_theory_summary(user)

    assert summary == {
        "totalQuestions": len(seeded_questions),
        "answeredQuestions": 0,
        "accuracy": 0,
        "mistakesCount": 0,
        "examAttemptsCount": 0,
        "bestExamScore": None,
        "lastExamScore": None,
    }


def test_theory_summary_counts_finished_exam_attempt(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=first_question.snapshot_correct_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    summary = get_theory_summary(user)

    assert summary["totalQuestions"] == len(seeded_questions)
    assert summary["answeredQuestions"] == TOTAL_QUESTIONS
    assert summary["examAttemptsCount"] == 1
    assert summary["bestExamScore"] == first_question.snapshot_points
    assert summary["lastExamScore"] == first_question.snapshot_points
    assert summary["mistakesCount"] == TOTAL_QUESTIONS - 1
    assert summary["accuracy"] == round((1 / TOTAL_QUESTIONS) * 100)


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

    client = APIClient()
    client.force_authenticate(user=user)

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


def test_exam_attempt_list_hides_other_users_attempts(user, seeded_questions):
    other_user = user.__class__.objects.create_user(
        email="other@example.com",
        password="StrongPass123!",
    )
    finish_exam_session(user=other_user, session_id=create_exam_session(other_user).id)

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/exam-attempts/")

    assert response.status_code == 200
    assert response.data == []


def test_theory_mistakes_endpoint_returns_quiz_questions_without_answers(user, seeded_questions):
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    wrong_answer = next(
        option["key"]
        for option in first_question.snapshot_options
        if option["key"] != first_question.snapshot_correct_answer
    )

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=wrong_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    client = APIClient()
    client.force_authenticate(user=user)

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
    session = create_exam_session(user)
    first_question = session.session_questions.all()[0]
    wrong_answer = next(
        option["key"]
        for option in first_question.snapshot_options
        if option["key"] != first_question.snapshot_correct_answer
    )

    submit_exam_answer(
        user=user,
        session_id=session.id,
        question_id=str(first_question.id),
        selected_answer=wrong_answer,
    )
    finish_exam_session(user=user, session_id=session.id)

    client = APIClient()
    client.force_authenticate(user=user)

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
    other_user = user.__class__.objects.create_user(
        email="other-mistakes@example.com",
        password="StrongPass123!",
    )
    finish_exam_session(user=other_user, session_id=create_exam_session(other_user).id)

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/mistakes/")

    assert response.status_code == 200
    assert response.data == []


def test_category_quiz_answer_is_saved_as_practice_answer(user, seeded_questions):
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


def test_quick_review_endpoint_returns_five_questions_without_answers(user, seeded_questions):
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/quick-review/")

    assert response.status_code == 200
    assert len(response.data) == 5
    assert all("sourceQuestionId" in question for question in response.data)
    assert all("correctAnswer" not in question for question in response.data)


def test_quick_review_randomizes_mistakes_and_unanswered_pool(user, seeded_questions, monkeypatch):
    question = seeded_questions.prefetch_related("options").first()
    assert question is not None
    wrong_answer = next(
        option.key
        for option in question.options.all()
        if option.key != question.correct_answer
    )
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=wrong_answer,
        is_correct=False,
    )

    def move_first_item_to_end(items):
        items.append(items.pop(0))

    monkeypatch.setattr("apps.theory.services.random.shuffle", move_first_item_to_end)

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/theory/quick-review/")

    assert response.status_code == 200
    assert response.data[0]["sourceQuestionId"] != question.external_id


def test_quick_review_answer_is_saved_as_practice_answer(user, seeded_questions):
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
