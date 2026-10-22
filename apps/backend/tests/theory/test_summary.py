from datetime import timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.theory.constants import TOTAL_QUESTIONS
from apps.theory.models import (
    ExamSession,
    QuestionOption,
    QuestionOptionTranslation,
    QuestionTranslation,
    TheoryPracticeAnswer,
)
from apps.theory.services import (
    create_exam_session,
    finish_exam_session,
    get_theory_summary,
    submit_exam_answer,
)
from apps.theory.services.answer_evaluation import get_latest_theory_mistake_events
from apps.theory.services.progress import get_completed_question_ids_for_user
from tests.helpers.schools import create_user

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
        "inProgressExam": None,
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


def test_theory_summary_loads_the_answer_events_once_without_question_details(
    user, seeded_questions
):
    finish_exam_session(user=user, session_id=create_exam_session(user).id)
    for question in seeded_questions[:3]:
        TheoryPracticeAnswer.objects.create(
            user=user, question=question, selected_answer="A", is_correct=False
        )
    practice_table = TheoryPracticeAnswer._meta.db_table
    detail_tables = {
        model._meta.db_table
        for model in (QuestionOption, QuestionOptionTranslation, QuestionTranslation)
    }

    with CaptureQueriesContext(connection) as queries:
        summary = get_theory_summary(user)

    assert summary["answeredQuestions"] == len(get_completed_question_ids_for_user(user))
    assert summary["mistakesCount"] == len(get_latest_theory_mistake_events(user, limit=None))
    statements = [query["sql"] for query in queries.captured_queries]
    assert sum(f'"{practice_table}"' in sql for sql in statements) == 1
    assert not [sql for sql in statements if any(f'"{table}"' in sql for table in detail_tables)]


def test_theory_summary_offers_the_running_exam_with_its_question_and_time(user, seeded_questions):
    session = create_exam_session(user)

    summary = get_theory_summary(user)

    assert summary["inProgressExam"]["sessionId"] == str(session.id)
    assert summary["inProgressExam"]["currentIndex"] == 0
    assert summary["inProgressExam"]["totalQuestions"] == TOTAL_QUESTIONS
    assert 0 < summary["inProgressExam"]["remainingSeconds"] <= session.total_seconds
    assert summary["examAttemptsCount"] == 0


def test_theory_summary_drops_an_exam_past_its_deadline(user, seeded_questions):
    session = create_exam_session(user)
    long_ago = timezone.now() - timedelta(seconds=session.total_seconds + 60)
    ExamSession.objects.filter(pk=session.pk).update(
        started_at=long_ago, current_question_started_at=long_ago
    )

    summary = get_theory_summary(user)

    assert summary["inProgressExam"] is None
    # Expired by the same read, so it already counts as an attempt.
    assert summary["examAttemptsCount"] == 1


def test_theory_summary_does_not_offer_another_learners_exam(user, seeded_questions):
    create_exam_session(create_user("inny-kursant@example.com"))

    assert get_theory_summary(user)["inProgressExam"] is None
