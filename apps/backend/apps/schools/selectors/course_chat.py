"""Course chat reads: a thread, its unread count and the school's list of threads."""

from datetime import UTC, datetime

from django.db.models import BooleanField, Case, Count, F, OuterRef, Q, Subquery, Value, When
from django.db.models.functions import Coalesce

from ..models import CourseChatMessage, CourseChatReadState, CourseEnrollment
from ..presenters.course_chat import build_course_chat_message_payload
from ..presenters.users import get_user_display_name
from ..services.course_chat import can_write_course_chat
from .object_scope import visible_to
from .staff_counts import taught_students_q

COURSE_CHAT_HISTORY_LIMIT = 200
_EPOCH = datetime(1970, 1, 1, tzinfo=UTC)


def _get_last_read_at(enrollment, user):
    state = CourseChatReadState.objects.filter(enrollment=enrollment, user=user).first()
    return state.last_read_at if state else _EPOCH


def unread_messages_q(*, student_id, reader_is_student, last_read_at):
    # The student side counts staff messages (sender != student, NULL included);
    # the staff side counts student messages.
    base = Q(created_at__gt=last_read_at)
    from_student = Q(sender_id=student_id)
    return base & ~from_student if reader_is_student else base & from_student


def chat_unread_count(reader, *, reader_is_student):
    """Each course's unread messages for ``reader``, annotated as a subquery so a list stays one row per course."""
    last_read_at = CourseChatReadState.objects.filter(
        enrollment=OuterRef(OuterRef("pk")), user=reader
    ).values("last_read_at")[:1]
    unread = (
        CourseChatMessage.objects.filter(
            unread_messages_q(
                student_id=OuterRef("user_id"),
                reader_is_student=reader_is_student,
                last_read_at=Coalesce(Subquery(last_read_at), Value(_EPOCH)),
            ),
            enrollment=OuterRef("pk"),
        )
        .order_by()
        .values("enrollment")
        .annotate(count=Count("pk"))
        .values("count")
    )
    return Coalesce(Subquery(unread), Value(0))


def get_course_chat_payload(*, enrollment, user):
    recent = list(
        enrollment.chat_messages.select_related("sender").order_by("-created_at", "-id")[
            :COURSE_CHAT_HISTORY_LIMIT
        ]
    )[::-1]
    unread_count = enrollment.chat_messages.filter(
        unread_messages_q(
            student_id=enrollment.user_id,
            reader_is_student=user.pk == enrollment.user_id,
            last_read_at=_get_last_read_at(enrollment, user),
        )
    ).count()
    return {
        "messages": [build_course_chat_message_payload(m, enrollment, user) for m in recent],
        "unreadCount": unread_count,
        "canSend": can_write_course_chat(enrollment),
        "courseLabel": enrollment.course_label,
        "category": enrollment.category,
        "schoolName": enrollment.school.name,
        "studentName": get_user_display_name(enrollment.user),
    }


def get_staff_chat_enrollments(membership):
    """Courses this membership may hold a conversation about.

    Through the shared engine, because a second scope ladder written out of one key gave a branch-scoped secretary the whole school's threads.
    """
    queryset = CourseEnrollment.objects.filter(school=membership.school)
    return visible_to(
        queryset,
        membership,
        owner_field="assigned_instructor",
        also_own=taught_students_q(membership),
    )


def get_school_chat_threads(membership):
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
            unread_count=chat_unread_count(membership.user, reader_is_student=False),
        )
        .annotate(
            # The learner wrote last, read or not; a deleted sender stays on the school's side.
            awaiting_reply=Case(
                When(last_message_sender_id=F("user_id"), then=Value(True)),
                default=Value(False),
                output_field=BooleanField(),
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
