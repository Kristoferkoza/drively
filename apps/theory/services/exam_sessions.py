from datetime import timedelta
from typing import Any

from django.db import IntegrityError, transaction
from django.db.models import Prefetch
from django.utils import timezone

from apps.theory.constants import EXAM_TOTAL_SECONDS, MAX_SCORE, PASS_SCORE, TOTAL_QUESTIONS
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionAccessMode,
    ExamSessionQuestion,
    ExamSessionStatus,
)
from apps.theory.services.common import InvalidAnswerError, StaleQuestionError
from apps.theory.services.question_selection import (
    build_media_snapshot,
    build_options_snapshot,
    get_active_questions_for_blueprint,
    get_question_timing,
    localized_question_text,
    normalize_license_category_code,
)


class GuestExamLimitReachedError(Exception):
    """Raised when an anonymous visitor already used today's free exam attempt."""


def get_global_deadline_at(session: ExamSession):
    return session.started_at + timedelta(seconds=session.total_seconds)


def get_question_deadline_at(session_question: ExamSessionQuestion, started_at):
    return started_at + timedelta(seconds=session_question.total_seconds)


def get_effective_question_deadline_at(session: ExamSession, session_question: ExamSessionQuestion):
    return min(
        get_question_deadline_at(session_question, session.current_question_started_at),
        get_global_deadline_at(session),
    )


def get_stored_language(language: str | None) -> str:
    return language if language in {"uk", "de", "en"} else "pl"


def build_session_questions(session: ExamSession, questions, stored_language: str) -> list[ExamSessionQuestion]:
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
                snapshot_text=localized_question_text(question, stored_language),
                snapshot_options=build_options_snapshot(question, language=stored_language),
                snapshot_correct_answer=question.correct_answer,
                snapshot_explanation=question.explanation,
                snapshot_media=build_media_snapshot(question),
            )
        )
    return session_questions


def create_exam_session(
    user,
    *,
    license_category_code: str | None = None,
    language: str | None = None,
) -> ExamSession:
    now = timezone.now()
    normalized_license_category = normalize_license_category_code(license_category_code)
    questions = get_active_questions_for_blueprint(normalized_license_category, language=language)
    stored_language = get_stored_language(language)

    with transaction.atomic():
        session = ExamSession.objects.create(
            user=user,
            access_mode=ExamSessionAccessMode.USER,
            license_category_id=normalized_license_category,
            started_at=now,
            started_local_date=timezone.localdate(now),
            current_question_started_at=now,
            total_questions=TOTAL_QUESTIONS,
            total_seconds=EXAM_TOTAL_SECONDS,
            pass_score=PASS_SCORE,
            max_score=MAX_SCORE,
            language=stored_language,
        )

        ExamSessionQuestion.objects.bulk_create(
            build_session_questions(session, questions, stored_language)
        )

    return get_session_for_user(user=user, session_id=session.id, for_update=False)


def create_guest_exam_session(
    *,
    guest_key_hash: str,
    license_category_code: str | None = None,
    language: str | None = None,
) -> ExamSession:
    now = timezone.now()
    started_local_date = timezone.localdate(now)
    normalized_license_category = normalize_license_category_code(license_category_code)
    questions = get_active_questions_for_blueprint(normalized_license_category, language=language)
    stored_language = get_stored_language(language)

    try:
        with transaction.atomic():
            session = ExamSession.objects.create(
                user=None,
                access_mode=ExamSessionAccessMode.GUEST_FREE,
                guest_key_hash=guest_key_hash,
                started_local_date=started_local_date,
                license_category_id=normalized_license_category,
                started_at=now,
                current_question_started_at=now,
                total_questions=TOTAL_QUESTIONS,
                total_seconds=EXAM_TOTAL_SECONDS,
                pass_score=PASS_SCORE,
                max_score=MAX_SCORE,
                language=stored_language,
            )

            ExamSessionQuestion.objects.bulk_create(
                build_session_questions(session, questions, stored_language)
            )
    except IntegrityError as exc:
        raise GuestExamLimitReachedError from exc

    return get_session_for_guest(guest_key_hash=guest_key_hash, session_id=session.id)


def claim_guest_exam_sessions_for_user(*, user, guest_key_hash: str) -> int:
    if not guest_key_hash:
        return 0

    with transaction.atomic():
        sessions = list(
            ExamSession.objects.select_for_update().filter(
                access_mode=ExamSessionAccessMode.GUEST_FREE,
                guest_key_hash=guest_key_hash,
                user__isnull=True,
            )
        )

        if not sessions:
            return 0

        session_ids = [session.id for session in sessions]
        return ExamSession.objects.filter(id__in=session_ids).update(user=user)


def get_session_queryset():
    return ExamSession.objects.prefetch_related(
        "answers",
        Prefetch(
            "session_questions",
            queryset=ExamSessionQuestion.objects.order_by("order").select_related("question"),
        ),
    )


def get_session_for_user(*, user, session_id, for_update: bool = False) -> ExamSession:
    qs = get_session_queryset().filter(user=user)
    if for_update:
        qs = qs.select_for_update()
    return qs.get(id=session_id)


def get_session_for_guest(
    *,
    guest_key_hash: str,
    session_id,
    for_update: bool = False,
) -> ExamSession:
    qs = get_session_queryset().filter(
        access_mode=ExamSessionAccessMode.GUEST_FREE,
        guest_key_hash=guest_key_hash,
    )
    if for_update:
        qs = qs.select_for_update()
    return qs.get(id=session_id)


def get_session_for_exam_identity(
    *,
    session_id,
    user=None,
    guest_key_hash: str | None = None,
    for_update: bool = False,
) -> ExamSession:
    if user is not None:
        return get_session_for_user(user=user, session_id=session_id, for_update=for_update)
    if guest_key_hash:
        return get_session_for_guest(
            guest_key_hash=guest_key_hash,
            session_id=session_id,
            for_update=for_update,
        )
    raise ExamSession.DoesNotExist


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


def submit_exam_answer(
    *,
    user=None,
    guest_key_hash: str | None = None,
    session_id,
    question_id: str,
    selected_answer: str | None,
) -> ExamSession:
    now = timezone.now()

    with transaction.atomic():
        session = get_session_for_exam_identity(
            user=user,
            guest_key_hash=guest_key_hash,
            session_id=session_id,
            for_update=True,
        )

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
                session.save(
                    update_fields=("current_index", "current_question_started_at", "updated_at")
                )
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


def finish_exam_session(*, user=None, guest_key_hash: str | None = None, session_id) -> ExamSession:
    now = timezone.now()
    with transaction.atomic():
        session = get_session_for_exam_identity(
            user=user,
            guest_key_hash=guest_key_hash,
            session_id=session_id,
            for_update=True,
        )
        if session.status != ExamSessionStatus.IN_PROGRESS:
            return session

        existing_answer_question_ids = set(
            session.answers.values_list("session_question_id", flat=True)
        )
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
