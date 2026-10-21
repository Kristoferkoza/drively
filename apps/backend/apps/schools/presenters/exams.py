from django.utils import timezone

from ..models import CourseExamKind, CourseExamStatus, CourseExamType


def get_exam_display_label(exam) -> str:
    kind_label = "wewnętrzny" if exam.kind == CourseExamKind.INTERNAL else "WORD"
    type_label = "teoretyczny" if exam.type == CourseExamType.THEORY else "praktyczny"
    return f"Egzamin {kind_label} {type_label}"


def get_exam_label_in_sentence(exam) -> str:
    # Only the first letter drops, so "WORD" stays an acronym mid-sentence.
    label = get_exam_display_label(exam)
    return label[0].lower() + label[1:]


def format_scheduled_at(exam) -> str | None:
    if exam.scheduled_at is None:
        return None
    return timezone.localtime(exam.scheduled_at).strftime("%d.%m.%Y %H:%M")


def _describe_current_exam_state(exam) -> str:
    if exam.status == CourseExamStatus.SCHEDULED:
        scheduled_at = format_scheduled_at(exam)
        if scheduled_at is None:
            return "Egzamin jest teraz zaplanowany, bez ustalonej godziny."
        return f"Egzamin jest teraz zaplanowany na {scheduled_at}."
    if exam.status == CourseExamStatus.CANCELLED:
        return "Egzamin jest teraz oznaczony jako odwołany."
    if exam.status not in (CourseExamStatus.PASSED, CourseExamStatus.FAILED):
        # Only a status this function does not know yet reaches here; a generic line beats
        # guessing "niezdany" for a status that may not mean that.
        return "Stan egzaminu się zmienił. Otwórz formularz ponownie, aby go zobaczyć."
    result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
    detail = f"Egzamin jest teraz oznaczony jako {result_label}"
    if exam.type == CourseExamType.THEORY and exam.theory_points is not None:
        detail += f" ({exam.theory_points} pkt)"
    return detail + "."


def describe_exam_update_conflict(exam) -> str:
    """What the loser of a concurrent edit is told.
    `select_for_update` keeps one write, and this names the row's current state so the
    member whose write did not stick learns it.
    """
    return (
        "Ktoś zapisał zmianę w tym egzaminie, zanim Twoja zdążyła się zapisać. "
        f"{_describe_current_exam_state(exam)} Otwórz formularz ponownie, aby "
        "wprowadzić zmianę na aktualny stan."
    )
