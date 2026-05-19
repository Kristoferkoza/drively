from datetime import timedelta

import pytest
from django.utils import timezone

from apps.theory.constants import MAX_SCORE, PASS_SCORE, TOTAL_QUESTIONS
from apps.theory.models import ExamAnswer, ExamSessionStatus
from apps.theory.services import (
    create_exam_session,
    finish_exam_session,
    get_session_for_user,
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
