from datetime import timedelta
from typing import Iterable

from django.core.management.base import CommandError

from apps.theory.constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    EXAM_SESSION_BLUEPRINT,
    EXAM_TOTAL_SECONDS,
    MAX_SCORE,
    PASS_SCORE,
    TOTAL_QUESTIONS,
)
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionQuestion,
    ExamSessionStatus,
    Question,
    TheoryPracticeAnswer,
)
from apps.theory.services import (
    build_media_snapshot,
    build_options_snapshot,
    get_question_timing,
)


def pick_demo_questions() -> list[Question]:
    selected: list[Question] = []
    for entry in EXAM_SESSION_BLUEPRINT:
        questions = list(
            Question.objects.filter(
                is_active=True,
                license_categories__code=DEFAULT_LICENSE_CATEGORY_CODE,
                scope=entry["scope"],
                points=entry["points"],
            )
            .prefetch_related("options")
            .order_by("external_id")[: entry["count"]]
        )
        if len(questions) < entry["count"]:
            raise CommandError(
                f"Not enough {entry['scope']} questions worth "
                f"{entry['points']} points. "
                f"Required {entry['count']}, found {len(questions)}."
            )
        selected.extend(questions)
    return selected


def create_finished_attempt(
    *,
    user,
    questions: list[Question],
    started_at,
    wrong_orders: Iterable[int],
) -> ExamSession:
    wrong_order_set = set(wrong_orders)
    finished_at = started_at + timedelta(minutes=18, seconds=30)
    session = ExamSession.objects.create(
        user=user,
        status=ExamSessionStatus.FINISHED,
        started_at=started_at,
        current_index=TOTAL_QUESTIONS,
        current_question_started_at=finished_at,
        total_questions=TOTAL_QUESTIONS,
        total_seconds=EXAM_TOTAL_SECONDS,
        pass_score=PASS_SCORE,
        max_score=MAX_SCORE,
        finished_at=finished_at,
    )

    for order, question in enumerate(questions):
        timing = get_question_timing(question.scope)
        session_question = ExamSessionQuestion.objects.create(
            session=session,
            question=question,
            order=order,
            read_seconds=timing.read_seconds,
            answer_seconds=timing.answer_seconds,
            snapshot_external_id=question.external_id,
            snapshot_scope=question.scope,
            snapshot_points=question.points,
            snapshot_text=question.text,
            snapshot_options=build_options_snapshot(question),
            snapshot_correct_answer=question.correct_answer,
            snapshot_explanation=question.explanation,
            snapshot_media=build_media_snapshot(question),
        )
        selected_answer = (
            get_wrong_answer(question)
            if order in wrong_order_set
            else question.correct_answer
        )
        is_correct = selected_answer == question.correct_answer
        ExamAnswer.objects.create(
            session=session,
            session_question=session_question,
            selected_answer=selected_answer,
            is_correct=is_correct,
            awarded_points=question.points if is_correct else 0,
            timed_out=False,
            answered_at=started_at + timedelta(seconds=35 * (order + 1)),
        )

    return session


def create_resolved_mistake_answer(*, user, question: Question, answered_at):
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
        answered_at=answered_at,
    )


def get_wrong_answer(question: Question) -> str:
    for option in question.options.all():
        if option.key != question.correct_answer:
            return option.key
    raise CommandError(
        f"Question {question.external_id} does not have a wrong answer option."
    )
