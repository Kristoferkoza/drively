from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.schools.models import DrivingLesson, LessonEntryAmendment, LessonOfficialEntry
from apps.schools.models.choices import (
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationReminderLevel,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
)

OUTSTANDING_STATUSES = (
    LessonOfficialEntryStatus.DRAFT,
    LessonOfficialEntryStatus.COMPLETED,
)


def outstanding_official_entries(*, now=None):
    """Entries still needing work: signed and drafted, never a lesson that
    was corrected away from completed (QA-WEB-019).

    Before lesson status amendments existed, every entry's lesson was
    COMPLETED by construction: only `ensure_lesson_completion_documentation`
    creates one, and only for a COMPLETED lesson, and a lesson could never
    leave COMPLETED afterwards. A status amendment breaks that invariant on
    purpose, so this selector - unlike `enrollment_official_entries`, which
    already filtered on the same field - has to check it explicitly now, or
    a lesson corrected to cancelled/no-show keeps nagging the reminder queue
    and the operations inbox for documentation of a drive that did not
    happen.
    """
    return (
        LessonOfficialEntry.objects.filter(
            status__in=OUTSTANDING_STATUSES,
            school__documentation_workflow_enabled=True,
            lesson__status=DrivingLessonStatus.COMPLETED,
        )
        .select_related("school", "lesson", "enrollment")
        .order_by("ended_at")
    )


def enrollment_official_entries(*, enrollment):
    """Return qualifying ``LessonOfficialEntry`` rows for one enrollment's card.

    Each entry has a one-to-one relation with its lesson, so a lesson is never
    represented twice even after an amendment mutates the entry's fields in
    place. Filtering on ``lesson__status=COMPLETED`` defends against legacy or
    inconsistent data; cancelled/expired/no-show lessons never reach
    ``ensure_lesson_completion_documentation`` in normal operation.
    """

    return (
        LessonOfficialEntry.objects.filter(
            enrollment=enrollment,
            school_id=enrollment.school_id,
            lesson__status=DrivingLessonStatus.COMPLETED,
        )
        .select_related("lesson", "locked_by")
        .order_by("lesson_date", "started_at", "id")
    )


def enrollment_lessons_missing_official_entry(*, enrollment):
    """Completed lessons of one enrollment that have no ``LessonOfficialEntry`` yet.

    DOC-002: the completeness validator treats these as a blocking gap.

    A lesson whose card was destroyed under the retention rules is not such a
    gap. Its entry is missing lawfully and cannot be recreated, so counting it
    here would report the whole course as blocked and ask the office to rebuild
    exactly what was just destroyed.
    """

    return (
        DrivingLesson.objects.filter(
            enrollment=enrollment,
            status=DrivingLessonStatus.COMPLETED,
            official_entry__isnull=True,
        )
        .exclude(
            documentation_audit_logs__action=(
                LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED
            )
        )
        .select_related("school")
        .order_by("starts_at")
    )


def entry_uuids_with_pending_amendment(*, entries):
    """UUIDs of official entries (from ``entries``) with an unresolved amendment."""

    entry_ids = [entry.id for entry in entries]
    if not entry_ids:
        return frozenset()
    pending_uuids = LessonEntryAmendment.objects.filter(
        official_entry_id__in=entry_ids,
        status=LessonEntryAmendmentStatus.PENDING,
    ).values_list("official_entry__uuid", flat=True)
    return frozenset(pending_uuids)


def entry_due_level(entry, *, now=None):
    now = now or timezone.now()
    reminder_after = entry.ended_at + timedelta(hours=entry.school.documentation_reminder_hours)
    escalation_after = entry.ended_at + timedelta(hours=entry.school.documentation_escalation_hours)
    if now >= escalation_after:
        return LessonDocumentationReminderLevel.MANAGER_ESCALATION
    if now >= reminder_after:
        return LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    return None
