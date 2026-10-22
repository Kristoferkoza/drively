"""Formats a course chat message for the thread and the send response."""

from .users import get_user_display_name


def is_student_message(message, enrollment):
    # Anything the learner did not write came from the school's side, a deleted account included.
    return message.sender_id == enrollment.user_id


def build_course_chat_message_payload(message, enrollment, user):
    return {
        "uuid": message.uuid,
        "body": message.body,
        "senderName": (
            get_user_display_name(message.sender)
            if message.sender is not None
            else "Konto usunięte"
        ),
        "senderRole": "student" if is_student_message(message, enrollment) else "staff",
        "isOwn": message.sender_id == (user.pk if user else None),
        "createdAt": message.created_at,
    }
