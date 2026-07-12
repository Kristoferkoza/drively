from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.schools.models import LessonOfficialEntry
from apps.schools.models.choices import (
    DrivingLessonStatus,
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)

OUTSTANDING_STATUSES = (
    LessonOfficialEntryStatus.DRAFT,
    LessonOfficialEntryStatus.COMPLETED,
)


def outstanding_official_entries(*, now=None):
    return (
        LessonOfficialEntry.objects.filter(
            status__in=OUTSTANDING_STATUSES,
            school__documentation_workflow_enabled=True,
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


def entry_due_level(entry, *, now=None):
    now = now or timezone.now()
    reminder_after = entry.ended_at + timedelta(hours=entry.school.documentation_reminder_hours)
    escalation_after = entry.ended_at + timedelta(hours=entry.school.documentation_escalation_hours)
    if now >= escalation_after:
        return LessonDocumentationReminderLevel.MANAGER_ESCALATION
    if now >= reminder_after:
        return LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    return None
