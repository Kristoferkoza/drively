"""Formats a content report's generic target for the moderation queue."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from apps.common.db_scope import operator_scope

from ..models import CourseChatMessage, SchoolReview, SchoolReviewStatus
from .users import get_public_author_name, get_user_display_name


@dataclass(frozen=True)
class ReportTargetKind:
    type: str
    label: str
    preview: Callable[[Any], str]
    author_name: Callable[[Any], str]
    school_name: Callable[[Any], str]
    # The status a founded report gives the content, None where it is never hidden.
    hidden_status: str | None = None


_REPORT_TARGET_KINDS: dict[type, ReportTargetKind] = {
    SchoolReview: ReportTargetKind(
        type="review",
        label="Opinia",
        preview=lambda review: review.comment or "(brak komentarza)",
        author_name=lambda review: get_public_author_name(review.author) or review.author_name,
        school_name=lambda review: review.school.name,
        hidden_status=SchoolReviewStatus.HIDDEN,
    ),
    # A chat message report resolves against the account, not the message, since
    # messages are never edited or hidden.
    CourseChatMessage: ReportTargetKind(
        type="chat_message",
        label="Wiadomość czatu",
        preview=lambda message: message.body,
        author_name=lambda message: get_user_display_name(message.sender) or "Konto usunięte",
        school_name=lambda message: message.enrollment.school.name,
    ),
}


def report_target_kind(target) -> ReportTargetKind | None:
    return _REPORT_TARGET_KINDS.get(type(target))


def describe_content_report_target(report) -> dict:
    # The moderation queue is platform-wide while a chat message sits under row-level security
    # with no school in scope, so the target resolves to None unless read inside
    # ``operator_scope``, together with every lazy lookup it hangs off.
    with operator_scope():
        target = report.content_object
        kind = report_target_kind(target)
        if kind is None:
            return {
                "targetType": "unknown",
                "targetTypeLabel": "Treść usunięta",
                "targetPreview": "",
                "targetAuthorName": "",
                "schoolName": "",
            }
        return {
            "targetType": kind.type,
            "targetTypeLabel": kind.label,
            "targetPreview": kind.preview(target),
            "targetAuthorName": kind.author_name(target),
            "schoolName": kind.school_name(target),
        }
