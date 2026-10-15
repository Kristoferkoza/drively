from __future__ import annotations

from collections import defaultdict
from datetime import timedelta

from django.db.models import F
from django.utils import timezone

from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationReminderLevel,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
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


def lesson_awaits_signature(lesson) -> bool:
    # The rule of outstanding_official_entries for one lesson, so a history row and the list agree.
    if lesson.status != DrivingLessonStatus.COMPLETED:
        return False
    if not lesson.school.documentation_workflow_enabled:
        return False
    entry = getattr(lesson, "official_entry", None)
    return entry is not None and entry.status in OUTSTANDING_STATUSES


def _official_entries(**filters):
    """Qualifying ``LessonOfficialEntry`` rows for the card.

    The one-to-one relation keeps a lesson from appearing twice after an amendment, and the status filter defends against legacy rows.
    """

    return (
        LessonOfficialEntry.objects.filter(lesson__status=DrivingLessonStatus.COMPLETED, **filters)
        .select_related("lesson", "locked_by")
        .order_by("lesson_date", "started_at", "id")
    )


def enrollment_official_entries(*, enrollment):
    return _official_entries(enrollment=enrollment, school_id=enrollment.school_id)


def official_entries_by_enrollment(enrollment_ids) -> dict[int, list]:
    """``enrollment_official_entries`` for many enrollments in one query, keyed by enrollment id."""

    grouped = defaultdict(list)
    for entry in _official_entries(
        enrollment_id__in=enrollment_ids, school_id=F("enrollment__school_id")
    ):
        grouped[entry.enrollment_id].append(entry)
    return grouped


def _lessons_missing_official_entry(**filters):
    """Completed lessons that have no ``LessonOfficialEntry`` yet.

    A blocking gap for the completeness validator, except a card destroyed under the retention rules: that entry is missing lawfully and cannot be rebuilt.
    """

    return (
        DrivingLesson.objects.filter(
            status=DrivingLessonStatus.COMPLETED,
            official_entry__isnull=True,
            **filters,
        )
        .exclude(
            documentation_audit_logs__action=(
                LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED
            )
        )
        .select_related("school")
        .order_by("starts_at")
    )


def enrollment_lessons_missing_official_entry(*, enrollment):
    return _lessons_missing_official_entry(enrollment=enrollment)


def lessons_missing_official_entry_by_enrollment(enrollment_ids) -> dict[int, list]:
    """``enrollment_lessons_missing_official_entry`` for many enrollments in one query."""

    grouped = defaultdict(list)
    for lesson in _lessons_missing_official_entry(enrollment_id__in=enrollment_ids):
        grouped[lesson.enrollment_id].append(lesson)
    return grouped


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


def entry_awaits_learner(entry):
    """The instructor signed, so the card waits for the learner's signature, not for the instructor."""
    return entry.instructor_signed_at is not None and entry.student_signed_at is None


def entry_due_level(entry, *, now=None):
    """How late an entry is and on whose side: the list, the inbox, the work day and the reminders read it."""
    now = now or timezone.now()
    reminder_after = entry_reminder_due_at(entry)
    escalation_after = entry.ended_at + timedelta(hours=entry.school.documentation_escalation_hours)
    if now >= escalation_after:
        return LessonDocumentationReminderLevel.MANAGER_ESCALATION
    if now >= reminder_after:
        if entry_awaits_learner(entry):
            return LessonDocumentationReminderLevel.STUDENT_SIGNATURE
        return LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    return None


# A list filter, not a stored level: everything the work day counts as late.
OVERDUE_DUE_FILTER = "OVERDUE"


def entry_is_overdue(entry, *, now=None):
    """Late on the school's side: past the reminder and not waiting only for the learner."""
    return entry_due_level(entry, now=now) is not None and not entry_awaits_learner(entry)
