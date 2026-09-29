from typing import Any

from django.utils import timezone

from apps.theory.models import (
    ExamAnswer,
    ExamSession,
    ExamSessionQuestion,
    ExamSessionStatus,
)

from .exam_sessions import (
    get_current_session_question,
    get_global_deadline_at,
    get_question_deadline_at,
    sync_session_with_now,
)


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
        "accelerated": session.accelerated,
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
    data: dict[str, Any] = {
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
        "accelerated": session.accelerated,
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
        "reviewQuestions": (
            [serialize_question(question, include_correct_answer=True) for question in questions]
            if is_finished
            else None
        ),
        "result": calculate_result(session) if is_finished else None,
    }
