from django.utils import timezone

from ..models import CourseExamStatus, CourseExamType


def _format_scheduled_at(exam) -> str | None:
    if exam.scheduled_at is None:
        return None
    return timezone.localtime(exam.scheduled_at).strftime("%d.%m.%Y %H:%M")


def _describe_current_exam_state(exam) -> str:
    if exam.status == CourseExamStatus.SCHEDULED:
        scheduled_at = _format_scheduled_at(exam)
        if scheduled_at is None:
            return "Egzamin jest teraz zaplanowany, bez ustalonej godziny."
        return f"Egzamin jest teraz zaplanowany na {scheduled_at}."
    if exam.status == CourseExamStatus.CANCELLED:
        return "Egzamin jest teraz oznaczony jako odwołany."
    if exam.status not in (CourseExamStatus.PASSED, CourseExamStatus.FAILED):
        # `CourseExamStatus` today has exactly four values and the two above
        # are handled, so this only fires for a status this function does not
        # know about yet. A generic line beats a security-reviewed guess
        # ("niezdany" for a status that may not mean that at all).
        return "Stan egzaminu się zmienił. Otwórz formularz ponownie, aby go zobaczyć."
    result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
    detail = f"Egzamin jest teraz oznaczony jako {result_label}"
    if exam.type == CourseExamType.THEORY and exam.theory_points is not None:
        detail += f" ({exam.theory_points} pkt)"
    return detail + "."


def describe_exam_update_conflict(exam) -> str:
    """QA-WEB-068: what the loser of a concurrent edit is told.

    Two office members recording a result for the same exam within the same
    request window both used to get a `200` naming their own submitted result,
    even though only one write survived: `select_for_update` serializes the
    two transactions so the database stays consistent, but neither response
    said so, so the one whose write did not stick never found out. This names
    the row's actual, current state, so the conflict reads as news rather than
    a bare error code.
    """
    return (
        "Ktoś zapisał zmianę w tym egzaminie, zanim Twoja zdążyła się zapisać. "
        f"{_describe_current_exam_state(exam)} Otwórz formularz ponownie, aby "
        "wprowadzić zmianę na aktualny stan."
    )
