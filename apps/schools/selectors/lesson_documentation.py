from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.schools.models import LessonOfficialEntry
from apps.schools.models.choices import (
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


def entry_due_level(entry, *, now=None):
    now = now or timezone.now()
    reminder_after = entry.ended_at + timedelta(hours=entry.school.documentation_reminder_hours)
    escalation_after = entry.ended_at + timedelta(hours=entry.school.documentation_escalation_hours)
    if now >= escalation_after:
        return LessonDocumentationReminderLevel.MANAGER_ESCALATION
    if now >= reminder_after:
        return LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    return None
