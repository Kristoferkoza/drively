import random
from typing import Any

from django.db.models import Count, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.theory.constants import THEORY_CATEGORY_CONFIG
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionStatus,
    Question,
    TheoryPracticeAnswer,
)
from apps.theory.services.answer_evaluation import (
    get_latest_theory_answer_events,
    get_latest_theory_mistake_events,
    latest_mistakes_in,
)
from apps.theory.services.common import TheoryAnswerEvent
from apps.theory.services.exam_sessions import get_global_deadline_at, sync_exam_session
from apps.theory.services.question_selection import (
    get_active_questions_for_license_category,
    normalize_license_category_code,
    serialize_question_from_model,
)


def get_answered_question_ids_for_user(
    user,
    *,
    license_category_code: str | None = None,
) -> set[int]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    exam_question_ids = (
        ExamAnswer.objects.filter(
            session__user=user,
            session__license_category_id=normalized_license_category,
        )
        .exclude(session__status=ExamSessionStatus.IN_PROGRESS)
        .values_list("session_question__question_id", flat=True)
    )
    practice_question_ids = TheoryPracticeAnswer.objects.filter(
        user=user,
        question__license_categories__code=normalized_license_category,
    ).values_list("question_id", flat=True)

    return {int(question_id) for question_id in exam_question_ids if question_id is not None} | {
        int(question_id) for question_id in practice_question_ids if question_id is not None
    }


def get_completed_question_ids_for_user(
    user,
    *,
    license_category_code: str | None = None,
) -> set[int]:
    return completed_question_ids_in(
        get_latest_theory_answer_events(
            user, license_category_code=license_category_code, with_question_details=False
        )
    )


def completed_question_ids_in(events: list[TheoryAnswerEvent]) -> set[int]:
    """The questions whose newest answer among the events is correct."""
    latest_correctness_by_question_id: dict[int, bool] = {}

    for event in events:
        question_id = event.question.id
        if question_id in latest_correctness_by_question_id:
            continue

        latest_correctness_by_question_id[int(question_id)] = event.is_correct

    return {
        question_id
        for question_id, is_correct in latest_correctness_by_question_id.items()
        if is_correct
    }


def get_category_practice_questions(
    user,
    category_id: str,
    *,
    license_category_code: str | None = None,
):
    completed_question_ids = get_completed_question_ids_for_user(
        user,
        license_category_code=license_category_code,
    )

    return (
        get_active_questions_for_license_category(license_category_code)
        .filter(category=category_id)
        .exclude(id__in=completed_question_ids)
        .prefetch_related("options", "options__translations", "translations")
        .order_by("scope", "-points", "external_id")
    )


def get_theory_categories(
    user,
    *,
    license_category_code: str | None = None,
) -> list[dict[str, Any]]:
    completed_question_ids = get_completed_question_ids_for_user(
        user,
        license_category_code=license_category_code,
    )
    active_questions = get_active_questions_for_license_category(license_category_code)

    total_by_category = dict(
        active_questions.order_by()
        .values("category")
        .annotate(total=Count("id", distinct=True))
        .values_list("category", "total")
    )
    completed_by_category = dict(
        active_questions.filter(id__in=completed_question_ids)
        .order_by()
        .values("category")
        .annotate(total=Count("id", distinct=True))
        .values_list("category", "total")
    )

    return [
        {
            **category,
            "completedQuestions": completed_by_category.get(category["id"], 0),
            "totalQuestions": total_by_category.get(category["id"], 0),
        }
        for category in THEORY_CATEGORY_CONFIG
    ]


def get_in_progress_exam(user, license_category_code: str) -> dict[str, Any] | None:
    """The mock exam the learner can resume, or None.

    Synced first, because expiry is lazy: a session past its deadline reads in progress until somebody looks.
    """
    session_id = (
        ExamSession.objects.filter(
            user=user,
            license_category_id=license_category_code,
            status=ExamSessionStatus.IN_PROGRESS,
        )
        .order_by("-started_at")
        .values_list("id", flat=True)
        .first()
    )
    if session_id is None:
        return None
    session = sync_exam_session(user=user, session_id=session_id)
    now = timezone.now()
    if session.status != ExamSessionStatus.IN_PROGRESS:
        return None
    return {
        "sessionId": str(session.id),
        "currentIndex": session.current_index,
        "totalQuestions": session.total_questions,
        "remainingSeconds": max(int((get_global_deadline_at(session) - now).total_seconds()), 0),
    }


def get_theory_summary(
    user,
    *,
    license_category_code: str | None = None,
) -> dict[str, Any]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    # Before the counts, which a session the sync just expired joins.
    in_progress_exam = get_in_progress_exam(user, normalized_license_category)
    completed_sessions = ExamSession.objects.filter(
        user=user,
        license_category_id=normalized_license_category,
    ).exclude(status=ExamSessionStatus.IN_PROGRESS)

    answer_events = get_latest_theory_answer_events(
        user,
        license_category_code=normalized_license_category,
        with_question_details=False,
    )
    total_answers = len(answer_events)
    correct_answers = sum(1 for event in answer_events if event.is_correct)
    accuracy = round((correct_answers / total_answers) * 100) if total_answers else 0

    scored_sessions = completed_sessions.annotate(
        score=Coalesce(Sum("answers__awarded_points"), 0),
    )
    scores = list(scored_sessions.values_list("score", flat=True))
    last_session = scored_sessions.order_by("-started_at").first()
    active_questions = get_active_questions_for_license_category(normalized_license_category)

    return {
        "totalQuestions": active_questions.count(),
        "answeredQuestions": len(completed_question_ids_in(answer_events)),
        "accuracy": accuracy,
        "mistakesCount": len(latest_mistakes_in(answer_events, limit=None)),
        "examAttemptsCount": completed_sessions.count(),
        "bestExamScore": max(scores) if scores else None,
        "lastExamScore": last_session.score if last_session else None,
        "inProgressExam": in_progress_exam,
    }


def get_quick_review_questions(
    user,
    *,
    limit: int = 5,
    license_category_code: str | None = None,
    language: str | None = None,
) -> list[dict[str, Any]]:
    priority_questions: list[Question] = []
    priority_ids: set[int] = set()

    normalized_license_category = normalize_license_category_code(license_category_code)
    for event in get_latest_theory_mistake_events(
        user,
        limit=None,
        license_category_code=normalized_license_category,
    ):
        if not event.question.is_active or event.question.id in priority_ids:
            continue
        priority_questions.append(event.question)
        priority_ids.add(event.question.id)

    answered_question_ids = get_answered_question_ids_for_user(
        user,
        license_category_code=normalized_license_category,
    )
    unanswered_questions = list(
        get_active_questions_for_license_category(normalized_license_category)
        .exclude(id__in=answered_question_ids | priority_ids)
        .prefetch_related("options", "options__translations", "translations")
    )

    priority_questions.extend(unanswered_questions)
    random.shuffle(priority_questions)

    selected_questions = priority_questions[:limit]
    selected_ids = {question.id for question in selected_questions}

    remaining = limit - len(selected_questions)
    if remaining > 0:
        fallback_questions = (
            get_active_questions_for_license_category(
                normalized_license_category,
            )
            .exclude(
                id__in=selected_ids,
            )
            .prefetch_related("options", "options__translations", "translations")
            .order_by("?")[:remaining]
        )

        selected_questions.extend(fallback_questions)

    return [
        serialize_question_from_model(question, language=language)
        for question in selected_questions
    ]
