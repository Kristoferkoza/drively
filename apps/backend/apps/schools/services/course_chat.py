"""Course chat writes: student <-> office/assigned instructor, one thread per course."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.panel_urls import school_course_chat_url, student_course_chat_url
from apps.users.models import UserNotification, UserNotificationType
from apps.users.services.notifications import create_user_notification

from ..models import (
    CourseChatMessage,
    CourseChatReadState,
    CourseClosureReason,
    CourseEnrollmentStatus,
    SchoolStaffMembershipStatus,
)
from ..presenters.users import get_user_display_name

COURSE_CHAT_MESSAGE_MAX_LENGTH = 2000


def can_write_course_chat(enrollment) -> bool:
    """A running course, or one the school closed as completed.

    A graduate asks the school about what comes next in the same thread; any other ended course stays read only.
    """
    return (
        enrollment.status == CourseEnrollmentStatus.ACTIVE
        or enrollment.closure_reason == CourseClosureReason.COMPLETED
    )


def _student_chat_url(enrollment):
    return student_course_chat_url(enrollment)


def _staff_chat_url(enrollment):
    return school_course_chat_url(enrollment)


def _notify_chat_recipient(*, user, enrollment, action_url, message):
    if UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.CHAT_MESSAGE,
        read_at__isnull=True,
        action_url=action_url,
    ).exists():
        return
    create_user_notification(
        user=user,
        notification_type=UserNotificationType.CHAT_MESSAGE,
        title="Nowa wiadomość",
        message=message,
        school_name=enrollment.school.name,
        action_url=action_url,
        action_label="Otwórz wiadomości",
    )


def send_course_chat_message(*, enrollment, sender, body):
    if not can_write_course_chat(enrollment):
        raise ValidationError(
            "Ten kurs nie jest już aktywny, więc nie można wysyłać nowych wiadomości.",
            code="course_inactive",
        )
    body = (body or "").strip()
    if not body:
        raise ValidationError("Wiadomość nie może być pusta.", code="message_empty")
    if len(body) > COURSE_CHAT_MESSAGE_MAX_LENGTH:
        raise ValidationError(
            f"Wiadomość może mieć najwyżej {COURSE_CHAT_MESSAGE_MAX_LENGTH} znaków.",
            code="message_too_long",
        )
    message = CourseChatMessage.objects.create(enrollment=enrollment, sender=sender, body=body)
    sender_is_student = sender is not None and sender.pk == enrollment.user_id
    if sender_is_student:
        instructor = enrollment.assigned_instructor
        if instructor is not None and instructor.status == SchoolStaffMembershipStatus.ACTIVE:
            _notify_chat_recipient(
                user=instructor.user,
                enrollment=enrollment,
                action_url=_staff_chat_url(enrollment),
                message=(
                    f"Nowa wiadomość w kursie kat. {enrollment.category}: "
                    f"{get_user_display_name(sender)}."
                ),
            )
    else:
        _notify_chat_recipient(
            user=enrollment.user,
            enrollment=enrollment,
            action_url=_student_chat_url(enrollment),
            message=f"Szkoła {enrollment.school.name} odpowiedziała w Twoim kursie.",
        )
    return message


def mark_course_chat_read(*, enrollment, user):
    CourseChatReadState.objects.update_or_create(
        enrollment=enrollment,
        user=user,
        defaults={"last_read_at": timezone.now()},
    )
