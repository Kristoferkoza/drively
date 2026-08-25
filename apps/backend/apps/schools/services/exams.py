from django.utils import timezone

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import CourseExamStatus, CourseExamType


def _exam_reminders_enabled(user) -> bool:
    """Preferences live in their own model and may simply not exist yet.

    Absent preferences mean the defaults, and the default is to notify.
    """
    preferences = getattr(user, "notification_preferences", None)
    return preferences is None or preferences.exam_reminders


def _format_scheduled_at(exam) -> str | None:
    if exam.scheduled_at is None:
        return None
    return timezone.localtime(exam.scheduled_at).strftime("%d.%m.%Y %H:%M")


def create_exam_notification(exam, *, created):
    """Build the message that tells a student their exam changed.

    QA-WEB-064: a student with more than one exam of the same kind and type
    could not tell two "wynik dostępny" notifications apart, because the
    message named neither the exam's date nor its score. The date and, for
    theory, the points are already on `exam` by the time this runs (the
    write serializer sets them before calling here), so every branch that
    has a date to show now shows it.
    """
    user = exam.enrollment.user
    if not _exam_reminders_enabled(user):
        return
    label = f"{exam.get_kind_display().lower()} {exam.get_type_display().lower()}"
    scheduled_at = _format_scheduled_at(exam)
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
        action_url=f"/moje-kursy/{exam.enrollment.uuid}",
        action_label="Zobacz kurs",
    )


def create_exam_reassignment_notifications(exam, *, previous_enrollment):
    """Tell both sides when an exam is corrected onto a different enrollment.

    Before this, `SchoolCourseExamDetailView.patch` accepted a new
    `enrollmentUuid` and moved the exam silently: nobody heard that a result
    left their history, and nobody heard that a new one arrived in theirs.
    A reassignment is not a schedule or a result change, so it does not fit
    `create_exam_notification` above and gets its own pair of messages.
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
            # The enrollment's own school, not `exam.school`: they now differ
            # in kind (reassignment is same-school today), but naming the
            # school this student was actually enrolled in stays correct even
            # if that constraint is ever relaxed.
            school_name=previous_enrollment.school.name,
            action_url=f"/moje-kursy/{previous_enrollment.uuid}",
            action_label="Zobacz kurs",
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
            action_url=f"/moje-kursy/{exam.enrollment.uuid}",
            action_label="Zobacz kurs",
        )
