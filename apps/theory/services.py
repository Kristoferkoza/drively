import random
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from django.db import transaction
from django.db.models import Count, Prefetch, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from .constants import (
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    DEFAULT_LICENSE_CATEGORY_CODE,
    EXAM_SESSION_BLUEPRINT,
    EXAM_TOTAL_SECONDS,
    MAX_SCORE,
    PASS_SCORE,
    SPECIALIST_TOTAL_SECONDS,
    TOTAL_QUESTIONS,
    THEORY_CATEGORY_CONFIG,
)
from .models import (
    ExamAnswer,
    ExamSession,
    ExamSessionQuestion,
    ExamSessionStatus,
    LicenseCategory,
    Question,
    QuestionOption,
    QuestionScope,
    TheoryPracticeAnswer,
)


class ExamSessionError(Exception):
    """Base exception for exam session domain errors."""


class NotEnoughQuestionsError(ExamSessionError):
    """Raised when the question bank cannot satisfy the exam blueprint."""


class StaleQuestionError(ExamSessionError):
    """Raised when the submitted question id does not match the current question."""


class InvalidAnswerError(ExamSessionError):
    """Raised when the submitted answer is not allowed for the current question."""


@dataclass(frozen=True)
class QuestionTiming:
    read_seconds: int
    answer_seconds: int

    @property
    def total_seconds(self) -> int:
        return self.read_seconds + self.answer_seconds


@dataclass(frozen=True)
class TheoryAnswerEvent:
    source_id: str
    question: Question
    selected_answer: str | None
    is_correct: bool
    timed_out: bool
    answered_at: Any


def normalize_license_category_code(license_category_code: str | None = None) -> str:
    return (license_category_code or DEFAULT_LICENSE_CATEGORY_CODE).upper()


def get_active_questions_for_license_category(license_category_code: str | None = None):
    return Question.objects.filter(
        is_active=True,
        license_categories__code=normalize_license_category_code(license_category_code),
    ).distinct()


def get_license_categories() -> list[dict[str, Any]]:
    return [
        {
            "code": category.code,
            "name": category.name,
            "order": category.order,
        }
        for category in LicenseCategory.objects.filter(is_active=True).order_by("order", "code")
    ]


def get_answered_question_ids_for_user(
    user,
    *,
    license_category_code: str | None = None,
) -> set[int]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    exam_question_ids = ExamAnswer.objects.filter(
        session__user=user,
        session__license_category_id=normalized_license_category,
    ).exclude(
        session__status=ExamSessionStatus.IN_PROGRESS
    ).values_list("session_question__question_id", flat=True)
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
    latest_correctness_by_question_id: dict[int, bool] = {}

    for event in get_latest_theory_answer_events(
        user,
        license_category_code=license_category_code,
    ):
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
        .prefetch_related("options")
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
        active_questions
        .order_by()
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


def get_theory_summary(
    user,
    *,
    license_category_code: str | None = None,
) -> dict[str, Any]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    completed_sessions = ExamSession.objects.filter(
        user=user,
        license_category_id=normalized_license_category,
    ).exclude(
        status=ExamSessionStatus.IN_PROGRESS
    )

    answer_queryset = ExamAnswer.objects.filter(
        session__user=user,
        session__license_category_id=normalized_license_category,
    )
    total_answers = answer_queryset.count()
    correct_answers = answer_queryset.filter(is_correct=True).count()
    accuracy = round((correct_answers / total_answers) * 100) if total_answers else 0

    scored_sessions = completed_sessions.annotate(
        score=Coalesce(Sum("answers__awarded_points"), 0),
    )
    scores = list(scored_sessions.values_list("score", flat=True))
    last_session = scored_sessions.order_by("-started_at").first()
    active_questions = get_active_questions_for_license_category(normalized_license_category)

    return {
        "totalQuestions": active_questions.count(),
        "answeredQuestions": len(
            get_answered_question_ids_for_user(
                user,
                license_category_code=normalized_license_category,
            )
        ),
        "accuracy": accuracy,
        "mistakesCount": len(
            get_latest_theory_mistake_events(
                user,
                limit=None,
                license_category_code=normalized_license_category,
            )
        ),
        "examAttemptsCount": completed_sessions.count(),
        "bestExamScore": max(scores) if scores else None,
        "lastExamScore": last_session.score if last_session else None,
    }


def get_latest_theory_answer_events(
    user,
    *,
    license_category_code: str | None = None,
) -> list[TheoryAnswerEvent]:
    normalized_license_category = normalize_license_category_code(license_category_code)
    exam_answers = (
        ExamAnswer.objects.filter(
            session__user=user,
            session__license_category_id=normalized_license_category,
        )
        .exclude(session__status=ExamSessionStatus.IN_PROGRESS)
        .select_related("session_question", "session_question__question")
        .order_by("-answered_at", "-pk")
    )
    practice_answers = (
        TheoryPracticeAnswer.objects.filter(
            user=user,
            question__license_categories__code=normalized_license_category,
        )
        .select_related("question")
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


def serialize_question_from_model(question: Question, *, last_answered_at=None) -> dict[str, Any]:
    data = {
        "id": question.id,
        "sourceQuestionId": question.external_id,
        "scope": question.scope,
        "points": question.points,
        "category": question.category,
        "topic": question.topic,
        "text": question.text,
        "options": build_options_snapshot(question),
        "media": build_media_snapshot(question),
    }
    if last_answered_at is not None:
        data["lastAnsweredAt"] = last_answered_at.isoformat()
    return data


def serialize_theory_mistake(event: TheoryAnswerEvent) -> dict[str, Any]:
    return serialize_question_from_model(event.question, last_answered_at=event.answered_at)


def get_theory_mistakes(
    user,
    *,
    limit: int = 50,
    license_category_code: str | None = None,
) -> list[dict[str, Any]]:
    return [
        serialize_theory_mistake(event)
        for event in get_latest_theory_mistake_events(
            user,
            limit=limit,
            license_category_code=license_category_code,
        )
    ]


def get_quick_review_questions(
    user,
    *,
    limit: int = 5,
    license_category_code: str | None = None,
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
        .prefetch_related("options")
    )

    priority_questions.extend(unanswered_questions)
    random.shuffle(priority_questions)

    selected_questions = priority_questions[:limit]
    selected_ids = {question.id for question in selected_questions}

    remaining = limit - len(selected_questions)
    if remaining > 0:
        fallback_questions = get_active_questions_for_license_category(
            normalized_license_category,
        ).exclude(
            id__in=selected_ids,
        ).prefetch_related("options").order_by("?")[:remaining]

        selected_questions.extend(fallback_questions)

    return [serialize_question_from_model(question) for question in selected_questions]


def submit_quick_review_answer(
    *,
    user,
    question_external_id: str,
    selected_answer: str,
    license_category_code: str | None = None,
) -> dict[str, Any]:
    return submit_theory_practice_answer(
        user=user,
        question_external_id=question_external_id,
        selected_answer=selected_answer,
        license_category_code=license_category_code,
    )


def submit_theory_practice_answer(
    *,
    user,
    question_external_id: str,
    selected_answer: str,
    category_id: str | None = None,
    license_category_code: str | None = None,
) -> dict[str, Any]:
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

    is_correct = selected_answer == question.correct_answer
    answer = TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=selected_answer,
        is_correct=is_correct,
    )

    return {
        "sourceQuestionId": question.external_id,
        "selectedAnswer": answer.selected_answer,
        "isCorrect": answer.is_correct,
        "correctAnswer": question.correct_answer,
        "explanation": question.explanation or None,
        "answeredAt": answer.answered_at.isoformat(),
        "resolved": answer.is_correct,
    }


def submit_theory_mistake_answer(
    *,
    user,
    question_external_id: str,
    selected_answer: str,
    license_category_code: str | None = None,
) -> dict[str, Any]:
    return submit_theory_practice_answer(
        user=user,
        question_external_id=question_external_id,
        selected_answer=selected_answer,
        license_category_code=license_category_code,
    )


def submit_theory_category_answer(
    *,
    user,
    category_id: str,
    question_external_id: str,
    selected_answer: str,
    license_category_code: str | None = None,
) -> dict[str, Any]:
    return submit_theory_practice_answer(
        user=user,
        category_id=category_id,
        question_external_id=question_external_id,
        selected_answer=selected_answer,
        license_category_code=license_category_code,
    )


def get_question_timing(scope: str) -> QuestionTiming:
    if scope == QuestionScope.BASIC:
        return QuestionTiming(read_seconds=BASIC_READ_SECONDS, answer_seconds=BASIC_ANSWER_SECONDS)
    return QuestionTiming(read_seconds=0, answer_seconds=SPECIALIST_TOTAL_SECONDS)


def get_global_deadline_at(session: ExamSession):
    return session.started_at + timedelta(seconds=session.total_seconds)


def get_question_deadline_at(session_question: ExamSessionQuestion, started_at):
    return started_at + timedelta(seconds=session_question.total_seconds)


def get_effective_question_deadline_at(session: ExamSession, session_question: ExamSessionQuestion):
    return min(
        get_question_deadline_at(session_question, session.current_question_started_at),
        get_global_deadline_at(session),
    )


def get_active_questions_for_blueprint(license_category_code: str | None = None) -> list[Question]:
    selected: list[Question] = []
    option_prefetch = Prefetch("options", queryset=QuestionOption.objects.order_by("order", "key"))

    for entry in EXAM_SESSION_BLUEPRINT:
        qs = list(
            get_active_questions_for_license_category(license_category_code)
            .filter(
                scope=entry["scope"],
                points=entry["points"],
            )
            .prefetch_related(option_prefetch)
        )
        if len(qs) < entry["count"]:
            raise NotEnoughQuestionsError(
                f"Not enough {entry['scope']} questions worth {entry['points']} points. "
                f"Required {entry['count']}, found {len(qs)}."
            )
        selected.extend(random.sample(qs, entry["count"]))

    basic_questions = [q for q in selected if q.scope == QuestionScope.BASIC]
    specialist_questions = [q for q in selected if q.scope == QuestionScope.SPECIALIST]
    random.shuffle(basic_questions)
    random.shuffle(specialist_questions)
    return [*basic_questions, *specialist_questions]


def build_media_snapshot(question: Question) -> dict[str, Any] | None:
    if not question.media_url:
        return None

    return {
        "type": question.media_type,
        "url": question.media_url,
        "mimeType": question.media_mime_type,
        "title": question.media_title,
        "alt": question.media_alt,
    }


def build_options_snapshot(question: Question) -> list[dict[str, str]]:
    return [{"key": option.key, "label": option.label} for option in question.options.all()]


def create_exam_session(
    user,
    *,
    license_category_code: str | None = None,
) -> ExamSession:
    now = timezone.now()
    normalized_license_category = normalize_license_category_code(license_category_code)
    questions = get_active_questions_for_blueprint(normalized_license_category)

    with transaction.atomic():
        session = ExamSession.objects.create(
            user=user,
            license_category_id=normalized_license_category,
            started_at=now,
            current_question_started_at=now,
            total_questions=TOTAL_QUESTIONS,
            total_seconds=EXAM_TOTAL_SECONDS,
            pass_score=PASS_SCORE,
            max_score=MAX_SCORE,
        )

        session_questions = []
        for index, question in enumerate(questions):
            timing = get_question_timing(question.scope)
            session_questions.append(
                ExamSessionQuestion(
                    session=session,
                    question=question,
                    order=index,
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
            )

        ExamSessionQuestion.objects.bulk_create(session_questions)

    return get_session_for_user(user=user, session_id=session.id, for_update=False)


def get_session_for_user(*, user, session_id, for_update: bool = False) -> ExamSession:
    qs = ExamSession.objects.filter(user=user).prefetch_related(
        "answers",
        Prefetch(
            "session_questions",
            queryset=ExamSessionQuestion.objects.order_by("order").select_related("question"),
        ),
    )
    if for_update:
        qs = qs.select_for_update()
    return qs.get(id=session_id)


def get_current_session_question(session: ExamSession) -> ExamSessionQuestion | None:
    questions = list(session.session_questions.all())
    if session.current_index >= len(questions):
        return None
    return questions[session.current_index]


def create_timeout_answer(session: ExamSession, session_question: ExamSessionQuestion, now):
    ExamAnswer.objects.get_or_create(
        session=session,
        session_question=session_question,
        defaults={
            "selected_answer": None,
            "is_correct": False,
            "awarded_points": 0,
            "timed_out": True,
            "answered_at": now,
        },
    )


def mark_session_finished(session: ExamSession, *, status: str, now):
    session.status = status
    session.finished_at = session.finished_at or now
    session.save(update_fields=("status", "finished_at", "updated_at"))


def sync_session_with_now(session: ExamSession, now=None) -> ExamSession:
    now = now or timezone.now()
    if session.status != ExamSessionStatus.IN_PROGRESS:
        return session

    global_deadline_at = get_global_deadline_at(session)

    while session.status == ExamSessionStatus.IN_PROGRESS:
        current_question = get_current_session_question(session)
        if current_question is None:
            mark_session_finished(session, status=ExamSessionStatus.FINISHED, now=now)
            break

        effective_deadline_at = get_effective_question_deadline_at(session, current_question)
        if now < effective_deadline_at:
            break

        create_timeout_answer(session, current_question, now=effective_deadline_at)
        session.current_index += 1

        if session.current_index >= session.total_questions:
            mark_session_finished(session, status=ExamSessionStatus.FINISHED, now=now)
            break

        if effective_deadline_at >= global_deadline_at:
            mark_session_finished(session, status=ExamSessionStatus.EXPIRED, now=now)
            break

        session.current_question_started_at = effective_deadline_at
        session.save(update_fields=("current_index", "current_question_started_at", "updated_at"))

    return session


def submit_exam_answer(*, user, session_id, question_id: str, selected_answer: str | None) -> ExamSession:
    now = timezone.now()

    with transaction.atomic():
        session = get_session_for_user(user=user, session_id=session_id, for_update=True)

        if session.status != ExamSessionStatus.IN_PROGRESS:
            return session

        current_question = get_current_session_question(session)
        if current_question is None:
            mark_session_finished(session, status=ExamSessionStatus.FINISHED, now=now)
            return session

        if str(current_question.id) != str(question_id):
            sync_session_with_now(session, now=now)
            raise StaleQuestionError("Submitted answer does not match the current question.")

        effective_deadline_at = get_effective_question_deadline_at(session, current_question)
        if now >= effective_deadline_at:
            create_timeout_answer(session, current_question, now=effective_deadline_at)
            session.current_index += 1
            if session.current_index >= session.total_questions:
                mark_session_finished(session, status=ExamSessionStatus.FINISHED, now=now)
            else:
                session.current_question_started_at = effective_deadline_at
                session.save(update_fields=("current_index", "current_question_started_at", "updated_at"))
                sync_session_with_now(session, now=now)
            return session

        allowed_keys = {option["key"] for option in current_question.snapshot_options}
        if selected_answer is not None and selected_answer not in allowed_keys:
            raise InvalidAnswerError("Selected answer is not valid for this question.")

        is_correct = selected_answer == current_question.snapshot_correct_answer
        ExamAnswer.objects.create(
            session=session,
            session_question=current_question,
            selected_answer=selected_answer,
            is_correct=is_correct,
            awarded_points=current_question.snapshot_points if is_correct else 0,
            timed_out=False,
            answered_at=now,
        )

        session.current_index += 1
        if session.current_index >= session.total_questions:
            mark_session_finished(session, status=ExamSessionStatus.FINISHED, now=now)
        else:
            session.current_question_started_at = now
            session.save(update_fields=("current_index", "current_question_started_at", "updated_at"))

        return session


def finish_exam_session(*, user, session_id) -> ExamSession:
    now = timezone.now()
    with transaction.atomic():
        session = get_session_for_user(user=user, session_id=session_id, for_update=True)
        if session.status != ExamSessionStatus.IN_PROGRESS:
            return session

        existing_answer_question_ids = set(session.answers.values_list("session_question_id", flat=True))
        missing_answers = []
        for session_question in session.session_questions.all():
            if session_question.id not in existing_answer_question_ids:
                missing_answers.append(
                    ExamAnswer(
                        session=session,
                        session_question=session_question,
                        selected_answer=None,
                        is_correct=False,
                        awarded_points=0,
                        timed_out=False,
                        answered_at=now,
                    )
                )
        ExamAnswer.objects.bulk_create(missing_answers)
        session.current_index = session.total_questions
        session.status = ExamSessionStatus.FINISHED
        session.finished_at = now
        session.save(update_fields=("current_index", "status", "finished_at", "updated_at"))
        return session


def serialize_exam_attempt_summary(session: ExamSession) -> dict[str, Any]:
    result = calculate_result(session)
    duration_seconds = None
    if session.finished_at:
        duration_seconds = max(
            0,
            round((session.finished_at - session.started_at).total_seconds()),
        )

    return {
        "sessionId": str(session.id),
        "licenseCategory": session.license_category_id,
        "status": session.status,
        "startedAt": session.started_at.isoformat(),
        "finishedAt": session.finished_at.isoformat() if session.finished_at else None,
        "durationSeconds": duration_seconds,
        "score": result["score"],
        "maxScore": result["maxScore"],
        "passScore": result["passScore"],
        "passed": result["passed"],
        "correctAnswers": result["correctAnswers"],
        "totalAnswers": result["totalAnswers"],
    }


def calculate_result(session: ExamSession) -> dict[str, Any]:
    answers = list(session.answers.all())
    score = sum(answer.awarded_points for answer in answers)
    correct_answers = sum(1 for answer in answers if answer.is_correct)
    return {
        "score": score,
        "maxScore": session.max_score,
        "passScore": session.pass_score,
        "passed": score >= session.pass_score,
        "correctAnswers": correct_answers,
        "totalAnswers": session.total_questions,
    }


def serialize_answer(answer: ExamAnswer, *, include_correctness: bool) -> dict[str, Any]:
    data = {
        "questionId": str(answer.session_question_id),
        "selectedAnswer": answer.selected_answer,
        "timedOut": answer.timed_out,
    }
    if include_correctness:
        data.update(
            {
                "isCorrect": answer.is_correct,
                "awardedPoints": answer.awarded_points,
            }
        )
    return data


def serialize_question(
    session_question: ExamSessionQuestion,
    *,
    started_at=None,
    global_deadline_at=None,
    include_correct_answer: bool = False,
) -> dict[str, Any]:
    data = {
        "id": str(session_question.id),
        "sourceQuestionId": session_question.snapshot_external_id,
        "scope": session_question.snapshot_scope,
        "points": session_question.snapshot_points,
        "text": session_question.snapshot_text,
        "options": session_question.snapshot_options,
        "media": session_question.snapshot_media,
    }

    if started_at is not None:
        question_deadline_at = get_question_deadline_at(session_question, started_at)
        if global_deadline_at is not None:
            question_deadline_at = min(question_deadline_at, global_deadline_at)
        data.update(
            {
                "startedAt": started_at.isoformat(),
                "readSeconds": session_question.read_seconds,
                "answerSeconds": session_question.answer_seconds,
                "deadlineAt": question_deadline_at.isoformat(),
            }
        )

    if include_correct_answer:
        data.update(
            {
                "correctAnswer": session_question.snapshot_correct_answer,
                "explanation": session_question.snapshot_explanation,
            }
        )
    return data


def serialize_session_payload(session: ExamSession) -> dict[str, Any]:
    now = timezone.now()
    sync_session_with_now(session, now=now)

    is_finished = session.status != ExamSessionStatus.IN_PROGRESS
    questions = list(session.session_questions.all())
    current_question = None
    global_deadline_at = get_global_deadline_at(session)

    if not is_finished:
        current = get_current_session_question(session)
        if current is not None:
            current_question = serialize_question(
                current,
                started_at=session.current_question_started_at,
                global_deadline_at=global_deadline_at,
                include_correct_answer=False,
            )

    return {
        "sessionId": str(session.id),
        "licenseCategory": session.license_category_id,
        "status": session.status,
        "currentIndex": session.current_index,
        "totalQuestions": session.total_questions,
        "startedAt": session.started_at.isoformat(),
        "serverNow": now.isoformat(),
        "globalDeadlineAt": global_deadline_at.isoformat(),
        "currentQuestion": current_question,
        "answers": [
            serialize_answer(answer, include_correctness=is_finished)
            for answer in session.answers.all()
        ],
        "reviewQuestions": [
            serialize_question(question, include_correct_answer=True) for question in questions
        ]
        if is_finished
        else None,
        "result": calculate_result(session) if is_finished else None,
    }
