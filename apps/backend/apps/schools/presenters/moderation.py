"""Formats a content report's generic target for the moderation queue."""

from apps.common.db_scope import operator_scope

from ..models import CourseChatMessage, SchoolReview
from .users import get_public_author_name, get_user_display_name


def describe_content_report_target(report) -> dict:
    # The moderation queue is platform-wide while a chat message sits under row-level security
    # with no school in scope, so the target resolves to None unless read inside
    # ``operator_scope``, together with every lazy lookup it hangs off.
    with operator_scope():
        target = report.content_object
        if isinstance(target, SchoolReview):
            return {
                "targetType": "review",
                "targetTypeLabel": "Opinia",
                "targetPreview": target.comment or "(brak komentarza)",
                "targetAuthorName": get_public_author_name(target.author) or target.author_name,
                "schoolName": target.school.name,
            }
        if isinstance(target, CourseChatMessage):
            return {
                "targetType": "chat_message",
                "targetTypeLabel": "Wiadomość czatu",
                "targetPreview": target.body,
                "targetAuthorName": get_user_display_name(target.sender) or "Konto usunięte",
                "schoolName": target.enrollment.school.name,
            }
        return {
            "targetType": "unknown",
            "targetTypeLabel": "Treść usunięta",
            "targetPreview": "",
            "targetAuthorName": "",
            "schoolName": "",
        }
