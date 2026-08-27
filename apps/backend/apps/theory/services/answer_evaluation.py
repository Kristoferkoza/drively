from typing import Any

from django.db import IntegrityError
from django.utils import timezone

from apps.theory.models import (
    ExamAnswer,
    ExamSessionStatus,
    Question,
    TheoryPracticeAnswer,
)
from apps.theory.services.common import InvalidAnswerError, TheoryAnswerEvent
from apps.theory.services.question_selection import (
    normalize_license_category_code,
    serialize_question_from_model,
)


def get_latest_theory_answer_events(
    user,
    *,
    license_category_code: str | None = None,
) -> list[TheoryAnswerEvent]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    # Withdrawn questions drop out here, which is what keeps them off the
    # mistakes list and out of the accuracy. A question the ministry no longer
    # asks is not a mistake worth repeating, and the whole staleness design says
    # so: the catalog is what is active now, not what was ever answered.
    exam_answers = (
        ExamAnswer.objects.filter(
            session__user=user,
            session__license_category_id=normalized_license_category,
            session_question__question__is_active=True,
        )
        .exclude(session__status=ExamSessionStatus.IN_PROGRESS)
        .select_related("session_question", "session_question__question")
        .prefetch_related(
            "session_question__question__options",
            "session_question__question__options__translations",
            "session_question__question__translations",
        )
        .order_by("-answered_at", "-pk")
    )
    practice_answers = (
        TheoryPracticeAnswer.objects.filter(
            user=user,
            question__is_active=True,
            question__license_categories__code=normalized_license_category,
        )
        .select_related("question")
        .prefetch_related(
            "question__options",
            "question__options__translations",
            "question__translations",
        )
        .distinct()
        .order_by("-answered_at", "-pk")
    )

    events: list[TheoryAnswerEvent] = [
        TheoryAnswerEvent(
            source_id=answer.session_question.snapshot_external_id,
            question=answer.session_question.question,
            selected_answer=answer.selected_answer,
            is_correct=answer.is_correct,
            timed_out=answer.timed_out,
            answered_at=answer.answered_at,
        )
        for answer in exam_answers
    ]
    events.extend(
        TheoryAnswerEvent(
            source_id=answer.question.external_id,
            question=answer.question,
            selected_answer=answer.selected_answer,
            is_correct=answer.is_correct,
            timed_out=False,
            answered_at=answer.answered_at,
        )
        for answer in practice_answers
    )
    return sorted(events, key=lambda event: event.answered_at, reverse=True)


def get_latest_theory_mistake_events(
    user,
    *,
    limit: int | None = 50,
    license_category_code: str | None = None,
) -> list[TheoryAnswerEvent]:
    seen_source_ids: set[str] = set()
    mistakes: list[TheoryAnswerEvent] = []

    for event in get_latest_theory_answer_events(
        user,
        license_category_code=license_category_code,
    ):
        if event.source_id in seen_source_ids:
            continue

        seen_source_ids.add(event.source_id)
        if event.is_correct:
            continue

        mistakes.append(event)
        if limit is not None and len(mistakes) >= limit:
            break

    return mistakes


def serialize_theory_mistake(
    event: TheoryAnswerEvent, *, language: str | None = None
) -> dict[str, Any]:
    return serialize_question_from_model(
        event.question, last_answered_at=event.answered_at, language=language
    )


def get_theory_mistakes(
    user,
    *,
    limit: int = 50,
    license_category_code: str | None = None,
    language: str | None = None,
) -> list[dict[str, Any]]:
    return [
        serialize_theory_mistake(event, language=language)
        for event in get_latest_theory_mistake_events(
            user,
            limit=limit,
            license_category_code=license_category_code,
        )
    ]


def submit_theory_practice_answer(
    *,
    user,
    question_external_id: str,
    selected_answer: str,
    category_id: str | None = None,
    license_category_code: str | None = None,
    client_answer_id: str = "",
    answered_at=None,
) -> dict[str, Any]:
    """Record one practice answer.

    ``client_answer_id`` is sent only by an answer given with no network and
    replayed afterwards. It makes the replay safe to repeat: without it a lost
    response would be re-sent and counted twice in the accuracy the summary
    reports. ``answered_at`` travels with it so a replayed answer keeps its place
    in time; whichever answer to a question came last decides whether it is still
    a mistake, and the replay landing "now" would undo a later, better answer.
    """
    filters = {
        "external_id": question_external_id,
        "is_active": True,
        "license_categories__code": normalize_license_category_code(license_category_code),
    }
    if category_id is not None:
        filters["category"] = category_id

    question = Question.objects.prefetch_related("options").distinct().get(**filters)
    allowed_keys = {option.key for option in question.options.all()}
    if selected_answer not in allowed_keys:
        raise InvalidAnswerError("Selected answer is not valid for this question.")

    if client_answer_id:
        already_recorded = TheoryPracticeAnswer.objects.filter(
            user=user, client_answer_id=client_answer_id
        ).first()
        if already_recorded is not None:
            return _serialize_practice_answer(already_recorded, question)

    is_correct = selected_answer == question.correct_answer
    fields = {
        "user": user,
        "question": question,
        "selected_answer": selected_answer,
        "is_correct": is_correct,
        "client_answer_id": client_answer_id,
    }
    if answered_at is not None:
        fields["answered_at"] = min(answered_at, timezone.now())

    try:
        answer = TheoryPracticeAnswer.objects.create(**fields)
    except IntegrityError:
        # Two replays of the same answer raced; the constraint decided.
        return _serialize_practice_answer(
            TheoryPracticeAnswer.objects.get(user=user, client_answer_id=client_answer_id),
            question,
        )

    return _serialize_practice_answer(answer, question)


def _serialize_practice_answer(answer: TheoryPracticeAnswer, question: Question) -> dict[str, Any]:
    return {
        "sourceQuestionId": question.external_id,
        "selectedAnswer": answer.selected_answer,
        "isCorrect": answer.is_correct,
        "correctAnswer": question.correct_answer,
        "explanation": question.explanation or None,
        "answeredAt": answer.answered_at.isoformat(),
        "resolved": answer.is_correct,
    }
