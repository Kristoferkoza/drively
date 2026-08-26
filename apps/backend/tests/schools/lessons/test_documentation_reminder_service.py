from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import LessonOfficialEntryStatus
from apps.schools.services import lesson_documentation_reminders as service
from apps.schools.services.lesson_documentation_reminders import (
    notify_lesson_documentation_reminders,
)
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_overdue_entry_notifies_instructor_once():
    now = timezone.now()
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    assert notify_lesson_documentation_reminders(now=now) == 1
    # Idempotent: second run sends nothing.
    assert notify_lesson_documentation_reminders(now=now) == 0
    assert LessonDocumentationReminder.objects.count() == 1


@pytest.mark.django_db
def test_one_failing_entry_does_not_stop_the_rest_of_the_pass(monkeypatch):
    """QA-MOBILE-006: the loop iterates every school's outstanding entries in
    one pass with no per-school filter. Before this fix, an unhandled
    exception on one entry (`TenantScopeMissing` was the one QA-TESTS-001
    hit, but nothing stopped a different failure from doing the same) aborted
    the whole pass, so every entry queued behind it, however healthy, never
    got a reminder. Two entries from two different schools (the factory
    builds a fresh school per call) prove the failing one no longer takes the
    other down with it. The pass still has to fail loudly overall, so a
    silent `TenantScopeMissing`-style regression could not hide behind a
    "Created 0 ..." line indistinguishable from a healthy, empty day.
    """
    now = timezone.now()
    # Processed first: `outstanding_official_entries()` orders by `ended_at`
    # ascending, and this one ended longest ago.
    failing_entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=200),
    )
    healthy_entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    assert failing_entry.school_id != healthy_entry.school_id

    original_send = service.send_documentation_reminder

    def send_or_raise(*, entry, level, now):
        if entry.pk == failing_entry.pk:
            raise RuntimeError("simulated per-entry failure")
        return original_send(entry=entry, level=level, now=now)

    monkeypatch.setattr(service, "send_documentation_reminder", send_or_raise)

    with pytest.raises(service.DocumentationReminderPassIncomplete):
        service.notify_lesson_documentation_reminders(now=now)

    assert not LessonDocumentationReminder.objects.filter(official_entry=failing_entry).exists()
    assert LessonDocumentationReminder.objects.filter(official_entry=healthy_entry).exists()
