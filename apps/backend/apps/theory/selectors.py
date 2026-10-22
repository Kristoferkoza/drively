"""Read-only queries behind the theory endpoints."""

from .models import ExamSession
from .services.question_selection import get_active_questions_for_license_category


def get_practice_questions(license_category_code: str):
    """The active question bank for one licence category, ready to render."""

    return get_active_questions_for_license_category(license_category_code).prefetch_related(
        "options", "options__translations", "translations"
    )


def get_user_exam_sessions(user):
    """One person's mock exams, with the questions and answers each one holds."""

    return ExamSession.objects.filter(user=user).prefetch_related("session_questions", "answers")


def get_finished_exam_attempts(user, license_category_code: str):
    """The attempts the history screen lists, newest first.

    An exam still in progress is left out: it has no result to summarise yet.
    """

    return (
        get_user_exam_sessions(user)
        .filter(license_category_id=license_category_code)
        .exclude(status="in-progress")
        .order_by("-started_at")
    )
