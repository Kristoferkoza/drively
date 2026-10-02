import math
from dataclasses import dataclass

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.theory.constants import EXAM_TOTAL_SECONDS, MAX_SCORE, PASS_SCORE
from apps.theory.exceptions import UnknownOfflineQuestionsError
from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionAccessMode,
    ExamSessionQuestion,
    ExamSessionStatus,
    Question,
)
from apps.theory.services.exam_sessions import build_session_questions
from apps.theory.services.question_selection import normalize_license_category_code


@dataclass(frozen=True)
class OfflineExamUpload:
    session: ExamSession
    # Answers dropped because the question is gone from the catalog.
    skipped: int
    # False when this upload had already been recorded.
    created: bool


def record_offline_exam_session(
    *,
    user,
    license_category_code: str | None,
    client_session_id: str,
    started_at,
    finished_at,
    answers: list[dict],
    accelerated: bool = False,
) -> OfflineExamUpload:
    """Record an exam solved with no network, once, and score it from our own data.

    The phone sends answers and never points, or the history becomes a field the user fills in, and a repeated upload finds the first attempt through the device's own identifier.
    """
    normalized_license_category = normalize_license_category_code(license_category_code)

    already_recorded = _find_recorded(user, client_session_id)
    if already_recorded is not None:
        return _as_repeat(already_recorded, answers)

    questions_by_external_id = {
        question.external_id: question
        for question in Question.objects.filter(
            external_id__in=[answer["sourceQuestionId"] for answer in answers],
            is_active=True,
            license_categories__code=normalized_license_category,
        )
        .distinct()
        .prefetch_related("options")
    }

    # A question withdrawn since the download cannot be recorded: inventing the
    # row from what the device sent would let a client write its own history.
    # The first answer wins, a repeated id being a malformed upload.
    recorded = []
    seen: set[str] = set()
    for answer in answers:
        external_id = answer["sourceQuestionId"]
        if external_id in seen or external_id not in questions_by_external_id:
            continue
        seen.add(external_id)
        recorded.append((answer, questions_by_external_id[external_id]))

    if not recorded:
        raise UnknownOfflineQuestionsError

    now = timezone.now()
    started = min(started_at, now)
    finished = min(max(finished_at, started), now)
    max_score = sum(question.points for _, question in recorded)
    # The ministry states the threshold as 68 of 74, and it is the ratio that
    # carries the meaning. Applying the ratio keeps the attempt fair when a
    # question has been withdrawn between the download and the upload.
    pass_score = math.ceil(PASS_SCORE / MAX_SCORE * max_score)

    try:
        with transaction.atomic():
            session = ExamSession.objects.create(
                user=user,
                access_mode=ExamSessionAccessMode.USER,
                license_category_id=normalized_license_category,
                client_session_id=client_session_id,
                accelerated=accelerated,
                # Uploading takes paid access, so the attempt never spent a free exam.
                free_attempt=False,
                status=ExamSessionStatus.FINISHED,
                started_at=started,
                started_local_date=timezone.localdate(started),
                current_question_started_at=started,
                current_index=len(recorded),
                total_questions=len(recorded),
                total_seconds=EXAM_TOTAL_SECONDS,
                pass_score=pass_score,
                max_score=max_score,
                finished_at=finished,
            )
            session_questions = build_session_questions(
                session, [question for _, question in recorded], "pl"
            )
            ExamSessionQuestion.objects.bulk_create(session_questions)
            ExamAnswer.objects.bulk_create(
                [
                    _build_answer(session, session_question, answer, started, finished)
                    for session_question, (answer, _) in zip(
                        session_questions, recorded, strict=True
                    )
                ]
            )
    except IntegrityError:
        # Two uploads of the same attempt raced and the constraint is the
        # arbiter, so the winning row is the answer; anything else was a
        # different conflict and is let out rather than hidden as a duplicate.
        winner = _find_recorded(user, client_session_id)
        if winner is None:
            raise
        return _as_repeat(winner, answers)

    return OfflineExamUpload(session=session, skipped=len(answers) - len(recorded), created=True)


def _find_recorded(user, client_session_id: str) -> ExamSession | None:
    return ExamSession.objects.filter(user=user, client_session_id=client_session_id).first()


def _as_repeat(session: ExamSession, answers: list[dict]) -> OfflineExamUpload:
    return OfflineExamUpload(
        session=session,
        skipped=max(0, len(answers) - session.total_questions),
        created=False,
    )


def _build_answer(
    session: ExamSession,
    session_question: ExamSessionQuestion,
    answer: dict,
    started,
    finished,
) -> ExamAnswer:
    selected_answer = answer.get("selectedAnswer")
    # Graded against the snapshot this server just built from its own question
    # row, which is the whole point of taking answers rather than points.
    is_correct = (
        selected_answer is not None and selected_answer == session_question.snapshot_correct_answer
    )
    answered_at = answer.get("answeredAt") or finished
    return ExamAnswer(
        session=session,
        session_question=session_question,
        selected_answer=selected_answer,
        is_correct=is_correct,
        awarded_points=session_question.snapshot_points if is_correct else 0,
        timed_out=bool(answer.get("timedOut")),
        answered_at=min(max(answered_at, started), finished),
    )
