"""Course chat: student <-> office/assigned instructor, one thread per course."""

from datetime import UTC, datetime

from django.db.models import BooleanField, Case, Count, F, OuterRef, Q, Subquery, Value, When
from django.db.models.functions import Coalesce
from rest_framework.exceptions import ValidationError

from apps.common.panel_urls import school_course_chat_url, student_course_chat_url
from apps.users.models import UserNotification, UserNotificationType
from apps.users.services.notifications import create_user_notification

from ..models import (
    CourseChatMessage,
    CourseChatReadState,
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLesson,
    SchoolStaffMembershipStatus,
)
from ..presenters.users import get_user_display_name
from ..selectors.object_scope import visible_to

COURSE_CHAT_MESSAGE_MAX_LENGTH = 2000


def can_write_course_chat(enrollment) -> bool:
    """A running course, or one the school closed as completed.

    A graduate asks the school about what comes next in the same thread; any other ended course stays read only.
    """
    return (
        enrollment.status == CourseEnrollmentStatus.ACTIVE
        or enrollment.closure_reason == CourseClosureReason.COMPLETED
    )


COURSE_CHAT_HISTORY_LIMIT = 200
_EPOCH = datetime(1970, 1, 1, tzinfo=UTC)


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
            "Ten kurs nie jest już aktywny - nie można wysyłać nowych wiadomości.",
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
                    f"{get_user_display_name(sender)} napisał wiadomość "
                    f"w kursie kat. {enrollment.category}."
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


def _get_last_read_at(enrollment, user):
    state = CourseChatReadState.objects.filter(enrollment=enrollment, user=user).first()
    return state.last_read_at if state else _EPOCH


def unread_messages_q(*, student_id, reader_is_student, last_read_at, prefix=""):
    # The student side counts staff messages (sender != student, NULL included);
    # the staff side counts student messages. `prefix` lets a thread list annotate it.
    base = Q(**{f"{prefix}created_at__gt": last_read_at})
    from_student = Q(**{f"{prefix}sender_id": student_id})
    return base & ~from_student if reader_is_student else base & from_student


def _unread_filter(enrollment, user, last_read_at):
    return unread_messages_q(
        student_id=enrollment.user_id,
        reader_is_student=user.pk == enrollment.user_id,
        last_read_at=last_read_at,
    )


def is_student_message(message, enrollment):
    # Anything the learner did not write came from the school's side, a deleted account included.
    return message.sender_id == enrollment.user_id


def _message_payload(message, enrollment, user):
    sender_id = message.sender_id
    return {
        "uuid": message.uuid,
        "body": message.body,
        "senderName": (
            get_user_display_name(message.sender)
            if message.sender is not None
            else "Konto usunięte"
        ),
        "senderRole": "student" if is_student_message(message, enrollment) else "staff",
        "isOwn": sender_id == (user.pk if user else None),
        "createdAt": message.created_at,
    }


def build_course_chat_message_payload(message, enrollment, user):
    """Public wrapper for a single message payload (e.g. the POST response)."""
    return _message_payload(message, enrollment, user)


def get_course_chat_payload(*, enrollment, user):
    recent = list(
        enrollment.chat_messages.select_related("sender").order_by("-created_at", "-id")[
            :COURSE_CHAT_HISTORY_LIMIT
        ]
    )[::-1]
    last_read_at = _get_last_read_at(enrollment, user)
    unread_count = enrollment.chat_messages.filter(
        _unread_filter(enrollment, user, last_read_at)
    ).count()
    return {
        "messages": [_message_payload(m, enrollment, user) for m in recent],
        "unreadCount": unread_count,
        "canSend": can_write_course_chat(enrollment),
        "courseLabel": enrollment.course_label,
        "category": enrollment.category,
        "schoolName": enrollment.school.name,
        "studentName": get_user_display_name(enrollment.user),
    }


def mark_course_chat_read(*, enrollment, user):
    from django.utils import timezone

    CourseChatReadState.objects.update_or_create(
        enrollment=enrollment,
        user=user,
        defaults={"last_read_at": timezone.now()},
    )


def get_staff_chat_enrollments(membership):
    """Courses this membership may hold a conversation about.

    Through the shared engine, because a second scope ladder written out of one key gave a branch-scoped secretary the whole school's threads.
    """
    queryset = CourseEnrollment.objects.filter(school=membership.school)
    return visible_to(
        queryset,
        membership,
        owner_field="assigned_instructor",
        also_own=Q(
            pk__in=DrivingLesson.objects.filter(instructor=membership).values("enrollment_id")
        ),
    )


def get_school_chat_threads(membership):
    read_state_sq = CourseChatReadState.objects.filter(
        enrollment=OuterRef("pk"), user=membership.user
    ).values("last_read_at")[:1]
    last_message_sq = CourseChatMessage.objects.filter(enrollment=OuterRef("pk")).order_by(
        "-created_at", "-id"
    )
    enrollments = (
        get_staff_chat_enrollments(membership)
        .select_related("user")
        .annotate(
            last_message_at=Subquery(last_message_sq.values("created_at")[:1]),
            last_message_body=Subquery(last_message_sq.values("body")[:1]),
            last_message_sender_id=Subquery(last_message_sq.values("sender_id")[:1]),
        )
        .annotate(
            # The learner wrote last, read or not; a deleted sender stays on the school's side.
            awaiting_reply=Case(
                When(last_message_sender_id=F("user_id"), then=Value(True)),
                default=Value(False),
                output_field=BooleanField(),
            ),
            unread_count=Count(
                "chat_messages",
                filter=unread_messages_q(
                    student_id=F("user_id"),
                    reader_is_student=False,
                    last_read_at=Coalesce(Subquery(read_state_sq), Value(_EPOCH)),
                    prefix="chat_messages__",
                ),
            ),
        )
        .filter(last_message_at__isnull=False)
        .order_by("-awaiting_reply", "-last_message_at")
    )
    return [
        {
            "enrollmentUuid": e.uuid,
            "studentName": get_user_display_name(e.user),
            "courseLabel": e.course_label,
            "category": e.category,
            "lastMessageBody": e.last_message_body,
            "lastMessageAt": e.last_message_at,
            "lastMessageIsOwn": e.last_message_sender_id == membership.user_id,
            "unreadCount": e.unread_count,
            "awaitingReply": e.awaiting_reply,
        }
        for e in enrollments
    ]
