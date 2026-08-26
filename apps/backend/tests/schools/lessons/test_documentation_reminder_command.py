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
    # (QA-TESTS-001), so the count has to be exact, not just present.
    assert capsys.readouterr().out.strip() == "Created 1 lesson documentation reminder(s)."


@pytest.mark.django_db
def test_command_sends_a_manager_escalation_past_its_threshold(capsys):
    """An entry past the 168-hour manager-escalation threshold produces a
    `MANAGER_ESCALATION` reminder (QA-TESTS-001's other gap: no test ever
    exercised this level at all). The single membership this fixture builds
    is the lesson's own instructor, who also holds `canSignLessonDocumentation`
    and so qualifies through the office branch of `escalation_recipients`
    too; a second membership, an office role that is not the instructor, is
    covered by `test_tenant_scope_guard.py`, which also proves a revoked one
    does not qualify. This runs under the suite's ambient `global_scope()`
    (`conftest.py`), so it does not exercise the tenant-scope guard itself;
    that file does, the way it does for every other out-of-request command.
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
    """QA-MOBILE-006: per-entry isolation in the service must not turn into
    per-entry silence at the command boundary. `run_scheduled_tasks._run()`
    only logs `scheduled_task.failed` when `call_command` raises, so a pass
    that absorbed a real failure still has to raise here, or the daily
    scheduler would treat a broken pass exactly like an ordinary empty one.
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
