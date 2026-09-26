from apps.common.panel_urls import student_course_exams_url
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import CourseExamStatus, CourseExamType
from ..presenters.exams import format_scheduled_at


def _exam_reminders_enabled(user) -> bool:
    """Preferences live in their own model and may simply not exist yet.

    Absent preferences mean the defaults, and the default is to notify.
    """
    preferences = getattr(user, "notification_preferences", None)
    return preferences is None or preferences.exam_reminders


def create_exam_notification(exam, *, created):
    """Build the message that tells a student their exam changed.

    Names the date, and the points for theory, because two exams of the same kind produced two notifications nobody could tell apart.
    """
    user = exam.enrollment.user
    if not _exam_reminders_enabled(user):
        return
    label = f"{exam.get_kind_display().lower()} {exam.get_type_display().lower()}"
    scheduled_at = format_scheduled_at(exam)
    if exam.status == CourseExamStatus.SCHEDULED:
        if scheduled_at is None:
            message = f"Dodano planowany {label}."
        else:
            message = f"Twój {label} jest zaplanowany na {scheduled_at}."
        title = "Egzamin zaplanowany" if created else "Termin egzaminu zaktualizowany"
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif exam.status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}:
        result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
        title = "Wynik egzaminu dostępny"
        message = f"Oznaczono {label}"
        if scheduled_at is not None:
            message += f" z {scheduled_at}"
        message += f" jako {result_label}"
        if exam.type == CourseExamType.THEORY and exam.theory_points is not None:
            message += f" ({exam.theory_points} pkt)"
        message += "."
        notification_type = UserNotificationType.EXAM_RESULT
        notification_status = (
            UserNotificationStatus.SUCCESS
            if exam.status == CourseExamStatus.PASSED
            else UserNotificationStatus.WARNING
        )
        priority = (
            UserNotificationPriority.HIGH
            if exam.status == CourseExamStatus.FAILED
            else UserNotificationPriority.MEDIUM
        )
    elif exam.status == CourseExamStatus.CANCELLED:
        title = "Egzamin odwołany"
        if scheduled_at is None:
            message = f"Oznaczono {label} jako odwołany."
        else:
            message = f"Oznaczono {label} z {scheduled_at} jako odwołany."
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    else:
        return

    create_user_notification(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        status=notification_status,
        priority=priority,
        school_name=exam.school.name,
        action_url=student_course_exams_url(exam.enrollment),
        action_label="Zobacz egzaminy",
    )


def create_exam_reassignment_notifications(exam, *, previous_enrollment):
    """Tell both sides when an exam is corrected onto a different enrollment.

    The move used to be silent, and it is neither a schedule nor a result change, so it has its own pair of messages.
    """
    label = f"{exam.get_kind_display().lower()} {exam.get_type_display().lower()}"

    previous_user = previous_enrollment.user
    if _exam_reminders_enabled(previous_user):
        create_user_notification(
            user=previous_user,
            notification_type=UserNotificationType.EXAM_REASSIGNED,
            title="Egzamin poprawiony",
            message=f"Twój {label} został przeniesiony do innego kursanta po korekcie w panelu szkoły.",
            status=UserNotificationStatus.WARNING,
            priority=UserNotificationPriority.MEDIUM,
            # The enrolment's own school, not `exam.school`: naming where the
            # learner was enrolled stays correct if that constraint is relaxed.
            school_name=previous_enrollment.school.name,
            action_url=student_course_exams_url(previous_enrollment),
            action_label="Zobacz egzaminy",
        )

    new_user = exam.enrollment.user
    if _exam_reminders_enabled(new_user):
        create_user_notification(
            user=new_user,
            notification_type=UserNotificationType.EXAM_REASSIGNED,
            title="Egzamin przypisany do Ciebie",
            message=f"Przypisano Ci {label} po korekcie w panelu szkoły.",
            status=UserNotificationStatus.INFO,
            priority=UserNotificationPriority.MEDIUM,
            school_name=exam.school.name,
            action_url=student_course_exams_url(exam.enrollment),
            action_label="Zobacz egzaminy",
        )
