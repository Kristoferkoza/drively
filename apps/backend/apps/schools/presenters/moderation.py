"""Formats a content report's generic target for the moderation queue."""

from apps.common.db_scope import operator_scope

from ..models import CourseChatMessage, SchoolReview
from .users import get_public_author_name, get_user_display_name


def describe_content_report_target(report) -> dict:
    # The moderation queue is Drively-staff-only and platform-wide by design
    # (L26-SEC-09): a chat message carries the same row-level-security policy
    # as every other course-scoped table, and a moderator's request has no
    # school in scope to satisfy it. Without lifting the role here, the
    # GenericForeignKey silently resolves to None under Postgres (invisible,
    # not denied) and every chat report would read as "content deleted".
    # Everything the generic relation touches - the target itself and the
    # enrollment/school/sender it hangs off - has to be read inside the same
    # block, or the lazy lookups run back under the restricted role.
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
