import pytest

from apps.theory.constants import TOTAL_QUESTIONS
from apps.theory.services import (
    create_exam_session,
    finish_exam_session,
    get_theory_summary,
    submit_exam_answer,
)

pytestmark = pytest.mark.django_db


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
    assert summary["answeredQuestions"] == 1
    assert summary["examAttemptsCount"] == 1
    assert summary["bestExamScore"] == first_question.snapshot_points
    assert summary["lastExamScore"] == first_question.snapshot_points
    assert summary["mistakesCount"] == TOTAL_QUESTIONS - 1
    assert summary["accuracy"] == round((1 / TOTAL_QUESTIONS) * 100)
