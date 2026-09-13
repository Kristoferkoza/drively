"""Read-only queries behind the theory endpoints."""

from .models import ExamSession, Question


def get_practice_questions(license_category_code: str):
    """The active question bank for one licence category, ready to render.

    Distinct because a question can be tied to several categories, and the join would otherwise hand the same one back once per match.
    """

    return (
        Question.objects.filter(
            is_active=True,
            license_categories__code=license_category_code,
        )
        .distinct()
        .prefetch_related("options", "options__translations", "translations")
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
