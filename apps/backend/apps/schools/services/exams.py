from django.utils import timezone

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import CourseExamStatus


def _exam_reminders_enabled(user) -> bool:
    """Preferences live in their own model and may simply not exist yet.

    Absent preferences mean the defaults, and the default is to notify.
    """
    preferences = getattr(user, "notification_preferences", None)
    return preferences is None or preferences.exam_reminders


def create_exam_notification(exam, *, created):
    user = exam.enrollment.user
    if not _exam_reminders_enabled(user):
        return
    if exam.status == CourseExamStatus.SCHEDULED:
        if exam.scheduled_at is None:
            message = f"Dodano planowany {exam.get_kind_display().lower()} {exam.get_type_display().lower()}."
        else:
            scheduled_at = timezone.localtime(exam.scheduled_at).strftime("%d.%m.%Y %H:%M")
            message = f"Twój {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jest zaplanowany na {scheduled_at}."
        title = "Egzamin zaplanowany" if created else "Termin egzaminu zaktualizowany"
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif exam.status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}:
        result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
        title = "Wynik egzaminu dostępny"
        message = f"Oznaczono {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jako {result_label}."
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
        message = f"Oznaczono {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jako odwołany."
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
        action_url=f"/moje-kursy/{exam.enrollment.uuid}",
        action_label="Zobacz kurs",
    )
