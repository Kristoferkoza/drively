from collections.abc import Iterable
from datetime import timedelta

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

THEORY_HEAVY_CORRECT_ANSWERS = 1400
THEORY_HEAVY_WRONG_ANSWERS = 50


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


def pick_demo_practice_questions() -> list[Question]:
    questions = list(
        Question.objects.filter(
            is_active=True,
            license_categories__code=DEFAULT_LICENSE_CATEGORY_CODE,
        )
        .distinct()
        .prefetch_related("options")
        .order_by("category", "scope", "-points", "external_id")
    )
    if not questions:
        raise CommandError(
            "Not enough active theory questions for demo practice history. "
            "Run import_sample_theory_questions before seed_demo_data."
        )
    return questions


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
            get_wrong_answer(question) if order in wrong_order_set else question.correct_answer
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


def create_practice_history(
    *,
    user,
    questions: list[Question],
    started_at,
    correct_answers: int,
    wrong_answers: int,
    seconds_between_answers: int = 45,
):
    answers = []
    total_answers = correct_answers + wrong_answers
    question_count = len(questions)
    # The rest come first and are answered right later, or a small catalog would end mostly wrong.
    open_mistakes = min(wrong_answers, max(1, question_count // 10))
    corrected_mistakes = wrong_answers - open_mistakes

    for index in range(total_answers):
        question = questions[index % question_count]
        is_correct = corrected_mistakes <= index < total_answers - open_mistakes
        answers.append(
            TheoryPracticeAnswer(
                user=user,
                question=question,
                selected_answer=(
                    question.correct_answer if is_correct else get_wrong_answer(question)
                ),
                is_correct=is_correct,
                answered_at=started_at + timedelta(seconds=seconds_between_answers * index),
            )
        )

    TheoryPracticeAnswer.objects.bulk_create(answers, batch_size=500)


def create_resolved_mistake_answer(*, user, question: Question, answered_at):
    TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
        answered_at=answered_at,
    )


def create_demo_theory_progress(*, users: dict, questions: list[Question], now):
    practice_questions = pick_demo_practice_questions()

    create_student_theory_progress(user=users["student"], questions=questions, now=now)
    create_enrolled_theory_progress(
        user=users["enrolled"],
        questions=practice_questions,
        now=now,
    )
    create_theory_heavy_progress(
        user=users["theory_heavy"],
        questions=practice_questions,
        now=now,
    )
    create_exam_ready_theory_progress(
        user=users["exam_ready"],
        questions=questions,
        now=now,
    )
    create_failed_exam_theory_progress(
        user=users["failed_exam"],
        questions=questions,
        now=now,
    )
    create_passed_theory_progress(user=users["passed"], questions=questions, now=now)


def create_student_theory_progress(*, user, questions: list[Question], now):
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=14, minutes=35),
        wrong_orders=set(range(0, TOTAL_QUESTIONS, 2)),
    )
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=7, minutes=24),
        wrong_orders=set(range(1, TOTAL_QUESTIONS, 4)),
    )
    latest_mistake_orders = {16, 17, 18, 19, 30, 31}
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=1, minutes=18),
        wrong_orders=latest_mistake_orders,
    )
    create_resolved_mistake_answer(
        user=user,
        question=questions[16],
        answered_at=now - timedelta(hours=2),
    )


def create_enrolled_theory_progress(*, user, questions: list[Question], now):
    create_practice_history(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=9),
        correct_answers=80,
        wrong_answers=12,
        seconds_between_answers=120,
    )


def create_theory_heavy_progress(*, user, questions: list[Question], now):
    create_practice_history(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=21),
        correct_answers=THEORY_HEAVY_CORRECT_ANSWERS,
        wrong_answers=THEORY_HEAVY_WRONG_ANSWERS,
        seconds_between_answers=60,
    )


def create_exam_ready_theory_progress(*, user, questions: list[Question], now):
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=10, minutes=20),
        wrong_orders={0, 4, 8, 12},
    )
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=3, minutes=12),
        wrong_orders={3},
    )


def create_failed_exam_theory_progress(*, user, questions: list[Question], now):
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=12, minutes=30),
        wrong_orders=set(range(16)),
    )
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=2, minutes=45),
        wrong_orders={0, 1, 2, 3, 4, 5, 6, 16, 17, 18, 28, 29, 30, 31},
    )


def create_passed_theory_progress(*, user, questions: list[Question], now):
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=18, minutes=22),
        wrong_orders={0, 3, 6, 9, 12, 15, 18, 21},
    )
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=8, minutes=26),
        wrong_orders={1, 5},
    )
    create_finished_attempt(
        user=user,
        questions=questions,
        started_at=now - timedelta(days=2, minutes=22),
        wrong_orders=set(),
    )


def get_wrong_answer(question: Question) -> str:
    for option in question.options.all():
        if option.key != question.correct_answer:
            return option.key
    raise CommandError(f"Question {question.external_id} does not have a wrong answer option.")
