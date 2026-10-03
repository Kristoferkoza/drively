from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from ...models import DrivingLesson, LessonDocumentationAuditAction, LessonDocumentationAuditLog
from .access import can_view_lesson_documentation_audit_log


def is_lesson_documentation_destroyed(lesson) -> bool:
    """True once the lesson's card was destroyed under the retention rules.

    The lesson survives, so this log is all that says the card existed, and it guards against rebuilding the entry from that surviving lesson.
    """

    return LessonDocumentationAuditLog.objects.filter(
        lesson=lesson,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED,
    ).exists()


def record_lesson_documentation_audit_event(
    *,
    action,
    membership,
    actor,
    lesson=None,
    enrollment=None,
    official_entry=None,
    teaching_note=None,
    metadata=None,
    ip_address=None,
    user_agent="",
):
    """Persist a metadata-only documentation audit event.

    Field names and workflow facts only: never note contents, contact data or PESEL.
    """

    return LessonDocumentationAuditLog.objects.create(
        school=(lesson or enrollment).school,
        lesson=lesson,
        enrollment=enrollment,
        official_entry=official_entry,
        teaching_note=teaching_note,
        membership=membership,
        actor=actor,
        action=action,
        metadata=metadata or {},
        ip_address=ip_address or None,
        user_agent=(user_agent or "")[:512],
    )


def get_lesson_documentation_audit_log_queryset(*, membership, lesson_uuid):
    lesson = get_object_or_404(
        DrivingLesson.objects.select_related(
            "school",
            "instructor",
            "official_entry",
            "teaching_note",
        ).filter(school=membership.school),
        uuid=lesson_uuid,
    )
    if not can_view_lesson_documentation_audit_log(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do audytu dokumentacji tej lekcji.", code="audit_forbidden"
        )

    return (
        LessonDocumentationAuditLog.objects.select_related(
            "actor",
            "membership",
            "lesson",
            "official_entry",
            "teaching_note",
        )
        .filter(school=membership.school, lesson=lesson)
        .order_by("-created_at", "-id")
    )
