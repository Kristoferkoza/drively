from ..models import DrivingLessonStatus
from ..selectors.lessons import lesson_awaits_settlement

ACTIVE_LESSON_PROPOSAL_STATUSES = (
    DrivingLessonStatus.PROPOSED,
    DrivingLessonStatus.SCHEDULED,
)

CALENDAR_LESSON_STATUS_LABELS = {
    "PROPOSED": "Oczekuje na potwierdzenie",
    "SCHEDULED": "Zaplanowana i potwierdzona",
    "COMPLETED": "Zakończona",
    "CANCELLED": "Odwołana",
    "EXPIRED": "Wygasła",
    "NO_SHOW": "Nieobecność",
}

CALENDAR_LESSON_STATUS_TONES = {
    "PROPOSED": "warning",
    "SCHEDULED": "primary",
    "COMPLETED": "success",
    "CANCELLED": "muted",
    "EXPIRED": "muted",
    "NO_SHOW": "destructive",
}


# A confirmed lesson whose time passed without anyone closing it is no longer
# "scheduled and confirmed": every calendar shows it as waiting for its entry.
LESSON_AWAITING_ENTRY_STATUS = "awaiting_school_confirmation"
LESSON_AWAITING_ENTRY_LABEL = "Czeka na wpis"
LESSON_AWAITING_ENTRY_TONE = "warning"


def lesson_status_display(lesson):
    """The (status, label, tone) a calendar shows for a lesson."""
    if lesson_awaits_settlement(lesson):
        return (
            LESSON_AWAITING_ENTRY_STATUS,
            LESSON_AWAITING_ENTRY_LABEL,
            LESSON_AWAITING_ENTRY_TONE,
        )
    return (
        lesson.status.lower(),
        CALENDAR_LESSON_STATUS_LABELS.get(lesson.status, lesson.get_status_display()),
        CALENDAR_LESSON_STATUS_TONES.get(lesson.status, "muted"),
    )
