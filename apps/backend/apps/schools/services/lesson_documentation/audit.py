from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from ...models import DrivingLesson, LessonDocumentationAuditLog
from ...models.choices import LessonDocumentationAuditAction
from .access import can_view_lesson_documentation_audit_log


def is_lesson_documentation_destroyed(lesson) -> bool:
    """True once the lesson's card was destroyed under the retention rules.

    The lesson row itself survives destruction - it is an operational record -
    so the audit log is the only thing left saying the card once existed and
    was lawfully destroyed. That makes it the guard against rebuilding the
    entry from the surviving lesson.
    """

    return LessonDocumentationAuditLog.objects.filter(
        lesson=lesson,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED,
    ).exists()


def record_lesson_documentation_audit_event(
    *,
    action,
    membership,
    lesson,
    actor,
    official_entry=None,
    teaching_note=None,
    metadata=None,
    ip_address=None,
    user_agent="",
):
    """Persist a metadata-only documentation audit event.

    Do not pass full note contents, student contact data, PKK, PESEL or other
    sensitive values in metadata. Store field names and workflow facts only.
    """

    return LessonDocumentationAuditLog.objects.create(
        school=lesson.school,
        lesson=lesson,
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
        raise PermissionDenied("Nie masz dostępu do audytu dokumentacji tej lekcji.")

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
