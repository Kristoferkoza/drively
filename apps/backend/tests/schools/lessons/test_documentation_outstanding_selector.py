from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from apps.schools.selectors.lesson_documentation import (
    entry_due_level,
    outstanding_official_entries,
)
from apps.schools.services.lesson_documentation_reminders import reminder_level_for
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_signed_entries_are_not_outstanding():
    LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.SIGNED)
    LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.LOCKED)
    assert outstanding_official_entries().count() == 0


@pytest.mark.django_db
def test_due_level_thresholds():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    entry.school.documentation_reminder_hours = 72
    entry.school.documentation_escalation_hours = 168
    entry.school.save()
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE

    entry.ended_at = now - timedelta(hours=200)
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.MANAGER_ESCALATION

    entry.ended_at = now - timedelta(hours=10)
    assert entry_due_level(entry, now=now) is None

    # Exact boundary: >= 72 h → INSTRUCTOR_OVERDUE
    entry.ended_at = now - timedelta(hours=72)
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE

    # Exact boundary: >= 168 h → MANAGER_ESCALATION
    entry.ended_at = now - timedelta(hours=168)
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.MANAGER_ESCALATION


@pytest.mark.django_db
def test_disabled_school_excluded():
    entry = LessonOfficialEntryFactory(status=LessonOfficialEntryStatus.COMPLETED)
    entry.school.documentation_workflow_enabled = False
    entry.school.save()
    assert outstanding_official_entries().count() == 0


@pytest.mark.django_db
def test_a_card_the_instructor_signed_stays_overdue_and_reminds_the_learner():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    entry.school.documentation_reminder_hours = 72
    entry.school.documentation_escalation_hours = 168
    entry.school.save()
    entry.instructor_signed_at = now - timedelta(hours=70)

    # The lateness the inbox, the outstanding list and both apps read keeps its
    # values; who gets reminded is the reminder service's question alone.
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE
    assert reminder_level_for(entry, now=now) == LessonDocumentationReminderLevel.STUDENT_SIGNATURE

    entry.ended_at = now - timedelta(hours=200)
    assert entry_due_level(entry, now=now) == LessonDocumentationReminderLevel.MANAGER_ESCALATION
    assert reminder_level_for(entry, now=now) == LessonDocumentationReminderLevel.MANAGER_ESCALATION
