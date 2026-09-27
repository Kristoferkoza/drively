from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from apps.schools.services import lesson_documentation_reminders as service
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_command_runs_and_sends(capsys):
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=80),
    )
    call_command("notify_lesson_documentation_reminders")

    # `Created 0 ...` also contains "reminder" and used to pass this test
    # so the count has to be exact, not just present.
    assert capsys.readouterr().out.strip() == "Created 1 lesson documentation reminder(s)."


@pytest.mark.django_db
def test_command_sends_a_manager_escalation_past_its_threshold(capsys):
    """An entry past the 168-hour threshold produces a MANAGER_ESCALATION reminder. The single
    membership here is the lesson's instructor, who also qualifies as office; other recipients
    and the tenant-scope guard are covered by `test_tenant_scope_guard.py`.
    """
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=200),
    )

    call_command("notify_lesson_documentation_reminders")

    assert capsys.readouterr().out.strip() == "Created 1 lesson documentation reminder(s)."
    assert LessonDocumentationReminder.objects.filter(
        official_entry=entry,
        level=LessonDocumentationReminderLevel.MANAGER_ESCALATION,
    ).exists()


@pytest.mark.django_db
def test_command_fails_loudly_when_an_entry_cannot_be_processed(monkeypatch, capsys):
    """A pass that absorbed a real failure must still raise at the command boundary: the scheduler
    logs `scheduled_task.failed` only when `call_command` raises.
    """
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=80),
    )

    def always_raise(*, entry, level, now):
        raise RuntimeError("simulated failure")

    monkeypatch.setattr(service, "send_documentation_reminder", always_raise)

    with pytest.raises(service.DocumentationReminderPassIncomplete):
        call_command("notify_lesson_documentation_reminders")

    # No success line: the command must not claim a count on a failed pass.
    assert "Created" not in capsys.readouterr().out
