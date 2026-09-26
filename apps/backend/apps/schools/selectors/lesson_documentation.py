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
    """Entries still needing work, never a lesson corrected away from completed.

    A status amendment breaks the invariant that an entry's lesson is COMPLETED, so the status is checked explicitly, or the inbox nags for documentation of a drive that did not happen.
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

    The one-to-one relation keeps a lesson from appearing twice after an amendment, and the status filter defends against legacy rows.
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

    A blocking gap for the completeness validator, except a card destroyed under the retention rules: that entry is missing lawfully and cannot be rebuilt.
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


def entry_reminder_due_at(entry):
    return entry.ended_at + timedelta(hours=entry.school.documentation_reminder_hours)


def entry_due_level(entry, *, now=None):
    now = now or timezone.now()
    reminder_after = entry_reminder_due_at(entry)
    escalation_after = entry.ended_at + timedelta(hours=entry.school.documentation_escalation_hours)
    if now >= escalation_after:
        return LessonDocumentationReminderLevel.MANAGER_ESCALATION
    if now >= reminder_after:
        # Once the instructor has signed, only the learner can finish the card.
        if entry.instructor_signed_at and not entry.student_signed_at:
            return LessonDocumentationReminderLevel.STUDENT_SIGNATURE
        return LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    return None
